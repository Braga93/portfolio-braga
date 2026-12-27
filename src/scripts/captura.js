// Captura de quadros do render, só com ?debug: pede ao worker a imagem final
// (já com a lente) e a grava pelo servidor de medição (tools/servidor_medicao.py)
// em material/medicao/, para medir os painéis do mesmo jeito que na gravação
// do site original.
//
// No console da página:
//   await __medicao.irPara(1, 0.3333)        // seção 1, progresso 0,3333
//   await __medicao.capturar('nosso-01.png')  // grava material/medicao/nosso-01.png
//   await __medicao.capturar('nosso-01.png', { largura: 1920, altura: 1080, parado: true })
//
// O fim da queda anda sozinho, para as pílulas. Para medi-lo parado: __medicao.opcao('pilulas', { instante: 0 })
// antes, e { instante: null } depois.

const SERVIDOR = 'http://127.0.0.1:8766';

const proximoQuadro = () => new Promise((ok) => requestAnimationFrame(() => ok()));

// Linear para sRGB, por tabela (os pixels chegam em 8 bits lineares).
const PARA_SRGB = new Uint8ClampedArray(256).map((_, i) => {
  const c = i / 255;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
});

export function ligarCaptura(worker, { irPara, irParaTransicao }) {
  const pendentes = new Map();
  let proximoId = 1;

  // Um envio por vez: num filme, centenas de uma só vez estouravam o tempo do servidor, e os
  // quadros perdidos deixavam o banco esperando para sempre.
  let fila = Promise.resolve();
  const enviar = (nome, png) => {
    fila = fila.then(async () => {
      for (let tentativa = 0; tentativa < 3; tentativa += 1) {
        try {
          const resposta = await fetch(`${SERVIDOR}/salvar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: png });
          return resposta.ok ? await resposta.text() : `erro ${resposta.status}`;
        } catch {
          // O servidor não respondeu: tenta de novo.
        }
      }
      return `erro: ${nome} não foi salvo`;
    });
    return fila;
  };

  worker.addEventListener('message', async ({ data }) => {
    if (data.tipo === 'custo') {
      pendentes.get(data.id)?.ok(data);
      pendentes.delete(data.id);
    }
    // O banco acabou: um quadro que ele não chegou a desenhar (fora da trilha, ou depois de um erro) não vem mais.
    if (data.tipo === 'banco-fim') {
      for (const id of data.ids) {
        const pedido = pendentes.get(id);
        pendentes.delete(id);
        pedido?.ok(`erro: ${pedido.nome} não foi desenhado`);
      }
    }
    if (data.tipo !== 'captura') return;
    const pedido = pendentes.get(data.id);
    if (!pedido) return;
    pendentes.delete(data.id);

    const { largura, altura, deBaixoParaCima } = data;
    const pixels = new Uint8ClampedArray(data.pixels.buffer);
    const imagem = new ImageData(largura, altura);
    const linha = largura * 4;
    for (let y = 0; y < altura; y += 1) {
      const origem = deBaixoParaCima ? altura - 1 - y : y;
      imagem.data.set(pixels.subarray(origem * linha, origem * linha + linha), y * linha);
    }
    if (data.linear) {
      for (let i = 0; i < imagem.data.length; i += 4) {
        imagem.data[i] = PARA_SRGB[imagem.data[i]];
        imagem.data[i + 1] = PARA_SRGB[imagem.data[i + 1]];
        imagem.data[i + 2] = PARA_SRGB[imagem.data[i + 2]];
        imagem.data[i + 3] = 255;
      }
    }
    let tela = new OffscreenCanvas(largura, altura);
    tela.getContext('2d').putImageData(imagem, 0, 0);
    // recorte: [x, y, largura, altura] em pixels da captura.
    if (pedido.recorte) {
      const [x, y, w, h] = pedido.recorte;
      const parte = new OffscreenCanvas(w, h);
      parte.getContext('2d').drawImage(tela, x, y, w, h, 0, 0, w, h);
      tela = parte;
    }
    const png = await tela.convertToBlob({ type: 'image/png' });
    pedido.ok(await enviar(pedido.nome, png));
  });

  // Espera dois quadros para o estado novo chegar ao worker antes de capturar.
  // opcoes: { largura, altura } desenha nesse tamanho em vez do da janela;
  // { parado: true } tira a oscilação da câmera; { intro: 0.9 } desenha o hero
  // nesse instante da introdução (precisa de largura e altura); { instante: 12.5 }
  // desenha nesse instante do relógio do render.
  async function capturar(nome, opcoes = {}) {
    await proximoQuadro();
    await proximoQuadro();
    const id = proximoId;
    proximoId += 1;
    return new Promise((ok) => {
      pendentes.set(id, { nome, ok });
      worker.postMessage({ tipo: 'capturar', id, ...opcoes });
    });
  }

  // Os dois lados de uma opção de teste, no mesmo instante: grava <nome>-a.png (com as
  // opções "a") e <nome>-b.png (com as "b"). Para provar que uma economia não muda a
  // imagem:
  //   await __medicao.comparar('cidade', 'queda', { cidade: 'antes' }, { cidade: 'leve' })
  async function comparar(nome, cena, a, b, opcoes = {}) {
    worker.postMessage({ tipo: 'opcoes', cena, opcoes: a });
    await proximoQuadro();
    await proximoQuadro();
    const ids = [proximoId, proximoId + 1];
    proximoId += 2;
    const salvos = ids.map((id, i) => new Promise((ok) => pendentes.set(id, { nome: `${nome}-${'ab'[i]}.png`, ok })));
    worker.postMessage({ tipo: 'capturar', id: ids[0], largura: 1920, altura: 1080, ...opcoes, lado: [ids[1], cena, b] });
    return Promise.all(salvos);
  }

  // Banco de comparação do mouse (B4): repete uma trilha do cursor no hero,
  // com o relógio andando 1/60 s por ponto, e grava os quadros pedidos como
  // <prefixo>-<quadro>.png. pontos: [x, y] da tela visível, de 0 a 1 (y para
  // baixo), ou null com o cursor fora; capturas: índices em pontos.
  // Ex.: await __medicao.banco('b4', { pontos, capturas: [60, 64], recorte: [480, 0, 960, 960] })
  // Com trilha ([secao, progresso] por quadro) no lugar de pontos, grava o
  // scroll de uma seção: await __medicao.banco('ensaio', { trilha, capturas }). Um terceiro
  // número no ponto da trilha é a passagem para a seção seguinte (0 a 1). instante: o
  // relógio, em segundos, em que a trilha começa.
  function banco(prefixo, { pontos, trilha, capturas, largura = 1920, altura = 960, recorte = null, instante = null, calmo = false }) {
    const pedidos = capturas.map((quadro) => {
      const id = proximoId;
      proximoId += 1;
      const nome = `${prefixo}-${String(quadro).padStart(4, '0')}.png`;
      return { quadro, id, salvo: new Promise((ok) => pendentes.set(id, { nome, ok, recorte })) };
    });
    worker.postMessage({ tipo: 'banco', pontos, trilha, capturas: pedidos.map(({ quadro, id }) => ({ quadro, id })), largura, altura, instante, calmo });
    return Promise.all(pedidos.map(({ salvo }) => salvo));
  }

  // Quanto custa um quadro agora, medido por uns segundos: os quadros por segundo, os
  // quadros perdidos (mais de 1,5 vez o normal), o tempo do worker e o da placa (o do
  // meio e o dos 5% piores, em ms), os desenhos e os triângulos. Serve para comparar
  // antes e depois na mesma máquina e na mesma janela.
  //   await __medicao.custo(3)
  async function custo(segundos = 3) {
    const id = proximoId;
    proximoId += 1;
    const r = await new Promise((ok) => {
      pendentes.set(id, { ok });
      worker.postMessage({ tipo: 'custo', id, segundos });
    });
    const fatia = (lista, f) => [...lista].sort((a, b) => a - b)[Math.floor((lista.length - 1) * f)] ?? 0;
    const meio = fatia(r.intervalos, 0.5);
    const curto = (x) => Number(x.toFixed(2));
    // "melhor": o tempo dos 10% mais rápidos. É o que se compara: o do meio sobe e desce
    // com o que os outros programas fazem na placa na mesma hora.
    return {
      qps: Math.round((r.intervalos.length * 1000) / r.intervalos.reduce((a, b) => a + b, 0)),
      perdidos: r.intervalos.filter((x) => x > meio * 1.5).length,
      pior: curto(Math.max(...r.intervalos)),
      // Cada quadro de mais de 60 ms: [segundos desde o começo da medida, ms].
      travadas: r.intervalos.reduce(({ soma, lista }, x) => ({ soma: soma + x, lista: x > 60 ? [...lista, [curto((soma + x) / 1000), Math.round(x)]] : lista }), { soma: 0, lista: [] }).lista,
      melhor: { worker: curto(fatia(r.worker, 0.1)), placa: curto(fatia(r.placa, 0.1)) },
      worker: [curto(fatia(r.worker, 0.5)), curto(fatia(r.worker, 0.95))],
      placa: [curto(fatia(r.placa, 0.5)), curto(fatia(r.placa, 0.95))],
      desenhos: r.chamadas,
      triangulos: Math.round(r.triangulos),
      ritmo: `${curto(r.ritmo.periodo)} ms x ${r.ritmo.passo}`,
      pixels: r.pixels,
    };
  }

  window.__medicao = {
    capturar,
    comparar,
    custo,
    banco,
    // Liga ou desliga um passo do pós (os mesmos botões do painel).
    ligarPasso: (nome, ligado) => worker.postMessage({ tipo: 'pos', nome, ligado }),
    // Começa de novo a introdução do hero.
    repetirIntro: () => worker.postMessage({ tipo: 'intro' }),
    // Finge que a placa de vídeo caiu: a página tem de voltar sozinha ao mesmo ponto.
    perderPlaca: () => worker.postMessage({ tipo: 'perder' }),
    // Troca uma opção de teste de uma cena (as mesmas do painel), como prender
    // o clarão da queda no pico antes de capturar:
    //   await __medicao.opcao('queda', { clarao: 'preso' })
    opcao: async (cena, opcoes) => {
      worker.postMessage({ tipo: 'opcoes', cena, opcoes });
      await proximoQuadro();
      await proximoQuadro();
    },
    irPara: async (indice, progresso) => {
      irPara(indice, progresso);
      await proximoQuadro();
    },
    irParaTransicao: async (indice, progresso) => {
      irParaTransicao(indice, progresso);
      await proximoQuadro();
    },
    // Câmera livre de uma seção, para casar com um quadro do original:
    //   await __medicao.camera(2, { posicao: [0, 2, 4], inclinacao: 0.42, fov: 50 })
    //   await __medicao.camera(2, null)   // volta ao trilho
    camera: async (indice, opcoes) => {
      worker.postMessage({ tipo: 'camera', indice, opcoes });
      await proximoQuadro();
      await proximoQuadro();
    },
    // Todos os braços do corredor parados num instante do clipe do original
    // (segundos, de 0 a 5), ou null para voltar ao ciclo:
    //   await __medicao.pose(2, 2.6)
    pose: async (indice, angulos, opcoes = {}) => {
      worker.postMessage({ tipo: 'pose', indice, angulos, opcoes });
      await proximoQuadro();
      await proximoQuadro();
    },
  };
}

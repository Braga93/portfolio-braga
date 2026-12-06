// Captura de quadros do render, só com ?debug: pede ao worker a imagem final
// (já com a lente) e a grava pelo servidor de medição (tools/servidor_medicao.py)
// em material/medicao/, para medir os painéis do mesmo jeito que na gravação
// do site original.
//
// No console da página:
//   await __medicao.irPara(1, 0.3333)        // seção 1, progresso 0,3333
//   await __medicao.capturar('nosso-01.png')  // grava material/medicao/nosso-01.png
//   await __medicao.capturar('nosso-01.png', { largura: 1920, altura: 1080, parado: true })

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

  worker.addEventListener('message', async ({ data }) => {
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
    const resposta = await fetch(`${SERVIDOR}/salvar?nome=${encodeURIComponent(pedido.nome)}`, { method: 'POST', body: png });
    pedido.ok(resposta.ok ? await resposta.text() : `erro ${resposta.status}`);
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

  // Banco de comparação do mouse (B4): repete uma trilha do cursor no hero,
  // com o relógio andando 1/60 s por ponto, e grava os quadros pedidos como
  // <prefixo>-<quadro>.png. pontos: [x, y] da tela visível, de 0 a 1 (y para
  // baixo), ou null com o cursor fora; capturas: índices em pontos.
  // Ex.: await __medicao.banco('b4', { pontos, capturas: [60, 64], recorte: [480, 0, 960, 960] })
  // Com trilha ([secao, progresso] por quadro) no lugar de pontos, grava o
  // scroll de uma seção: await __medicao.banco('ensaio', { trilha, capturas }).
  function banco(prefixo, { pontos, trilha, capturas, largura = 1920, altura = 960, recorte = null }) {
    const pedidos = capturas.map((quadro) => {
      const id = proximoId;
      proximoId += 1;
      const nome = `${prefixo}-${String(quadro).padStart(4, '0')}.png`;
      return { quadro, id, salvo: new Promise((ok) => pendentes.set(id, { nome, ok, recorte })) };
    });
    worker.postMessage({ tipo: 'banco', pontos, trilha, capturas: pedidos.map(({ quadro, id }) => ({ quadro, id })), largura, altura });
    return Promise.all(pedidos.map(({ salvo }) => salvo));
  }

  window.__medicao = {
    capturar,
    banco,
    // Liga ou desliga um passo do pós (os mesmos botões do painel).
    ligarPasso: (nome, ligado) => worker.postMessage({ tipo: 'pos', nome, ligado }),
    // Começa de novo a introdução do hero.
    repetirIntro: () => worker.postMessage({ tipo: 'intro' }),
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

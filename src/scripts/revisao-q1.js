// Revisão da Q1 de "A última luz" (docs/portfolio/queda/A última luz.md), só no
// npm run dev, com ?debug: os três quadros parados da Q1 por cima do site, no
// ponto deles da queda, em fusão com a cena enquanto se rola (como o animatic
// da F1, testes/queda/animatic.html), e as quatro perguntas da Q1, com as
// respostas guardadas neste navegador.
//
// debug.js carrega este módulo por import dinâmico dentro de
// import.meta.env.DEV: no build ele e os PNG de testes/queda não entram.
// As imagens ficam abaixo dos textos da seção e acima do canvas.

// Os três PNG ficam fora do Git: num clone sem eles, a lista sai vazia.
const PNG = import.meta.glob('../../testes/queda/ultima-luz-q1-0*.png', { query: '?url', import: 'default', eager: true });
const png = (n) => PNG[`../../testes/queda/ultima-luz-q1-${n}.png`];

const QUADROS = [
  { ponto: 0.45, url: png('045'), rotulo: '0,45 · a primeira mão' },
  { ponto: 0.65, url: png('065'), rotulo: '0,65 · o cerco' },
  { ponto: 0.85, url: png('085'), rotulo: '0,85 · o apagar' },
].filter((q) => q.url);
// Inteira até PLENA do ponto; some de PLENA a SOME (em progresso da queda).
const PLENA = 0.012;
const SOME = 0.045;

const PERGUNTAS = [
  '0,45: é isso?',
  '0,65: é isso?',
  '0,85: é isso?',
  'Em ordem, os três contam o cerco?',
];
const CHAVE = 'revisao-q1';

function lerRespostas() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) ?? { respostas: [], notas: '' };
  } catch {
    return { respostas: [], notas: '' };
  }
}

function guardar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch {
    // Sem armazenamento: vale até recarregar.
  }
}

function botao(texto, aoClicar) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', aoClicar);
  return b;
}

function linha(...filhos) {
  const l = document.createElement('div');
  l.className = 'debug-botoes';
  l.append(...filhos);
  return l;
}

export function criarRevisaoQ1({ painel, nomes, irPara }) {
  const indice = nomes.indexOf('queda');
  if (indice < 0) return null;
  const dados = lerRespostas();
  // Desligadas ao abrir (2026-12-13, Plano da sessão 4, E0): ligadas, cobriam o
  // site perto de 0,45, 0,65 e 0,85, e quem rolava com ?debug via as pranchas,
  // não o site. O botão liga, para comparar o site com cada prancha.
  let ligadas = false;

  // As imagens: uma por quadro, presas à tela, cobrindo como o canvas.
  const camada = document.createElement('div');
  camada.id = 'revisao-q1';
  Object.assign(camada.style, { position: 'fixed', inset: '0', zIndex: '0', pointerEvents: 'none' });
  const imagens = QUADROS.map(({ url, rotulo }) => {
    const img = document.createElement('img');
    img.src = url;
    img.alt = rotulo;
    Object.assign(img.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', opacity: '0',
    });
    camada.append(img);
    return img;
  });
  // Logo depois do canvas: acima dele e abaixo do conteúdo (os textos).
  const canvas = document.getElementById('cena');
  canvas?.after(camada);

  // O bloco no painel.
  const bloco = document.createElement('div');
  bloco.className = 'debug-controles';
  const titulo = document.createElement('span');
  titulo.textContent = 'Q1 · a última luz (só no dev)';
  const ir = QUADROS.map(({ ponto, rotulo }) => botao(`ir a ${rotulo}`, () => irPara(indice, ponto)));
  const alternar = botao('imagens: desligadas (só o site)', () => {
    ligadas = !ligadas;
    alternar.textContent = ligadas ? 'imagens: ligadas' : 'imagens: desligadas (só o site)';
    alternar.setAttribute('aria-pressed', String(!ligadas));
  });
  alternar.setAttribute('aria-pressed', String(!ligadas));
  bloco.append(titulo, linha(...ir), linha(alternar));

  const botoesResposta = PERGUNTAS.map((pergunta, i) => {
    const rotulo = document.createElement('span');
    rotulo.textContent = `${i + 1}. ${pergunta}`;
    const par = ['sim', 'não'].map((valor) =>
      botao(valor, () => {
        dados.respostas[i] = valor;
        guardar(dados);
        marcar();
      }),
    );
    bloco.append(linha(rotulo, ...par));
    return par;
  });

  const notas = document.createElement('textarea');
  notas.rows = 3;
  notas.placeholder = 'notas (opcional)';
  notas.value = dados.notas ?? '';
  Object.assign(notas.style, { width: '100%', font: 'inherit', background: 'transparent', color: 'inherit' });
  notas.addEventListener('input', () => {
    dados.notas = notas.value;
    guardar(dados);
  });
  const copiar = botao('copiar respostas', async () => {
    const texto = [
      'Q1 · A última luz: respostas',
      ...PERGUNTAS.map((p, i) => `${i + 1}. ${p} ${dados.respostas[i] ?? '(sem resposta)'}`),
      dados.notas ? `Notas: ${dados.notas}` : '',
    ].filter(Boolean).join('\n');
    console.log(texto);
    try {
      await navigator.clipboard.writeText(texto);
      copiar.textContent = 'copiado';
    } catch {
      copiar.textContent = 'veja no console';
    }
    setTimeout(() => {
      copiar.textContent = 'copiar respostas';
    }, 1500);
  });
  bloco.append(notas, linha(copiar));
  painel.append(bloco);

  function marcar() {
    botoesResposta.forEach((par, i) =>
      par.forEach((b) => b.setAttribute('aria-pressed', String(dados.respostas[i] === b.textContent))),
    );
  }
  marcar();

  return {
    // A cada quadro do painel: a força de cada imagem pelo progresso da queda.
    atualizar(estado) {
      const s = estado.scroll;
      const progresso = s.progressoSecoes?.[indice] ?? 0;
      const naQueda = s.secao === indice;
      QUADROS.forEach(({ ponto }, i) => {
        const d = Math.abs(progresso - ponto);
        const forca = d <= PLENA ? 1 : Math.max(0, 1 - (d - PLENA) / (SOME - PLENA));
        imagens[i].style.opacity = String(ligadas && naQueda ? forca : 0);
      });
    },
  };
}

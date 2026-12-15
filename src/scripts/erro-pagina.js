// O Erro na página (docs/queda/Perseguidores.md, P5 e P6): o Devorador também
// come as letras do topo. Enquanto ele persegue o escolhido, o nome e o "Vamos
// conversar" descolam, letra por letra, e são puxados para a boca; no fim, a
// frase da queda se monta com as letras que ele comeu, e o resto dela fica
// apagado.
//
// O que nunca muda:
// - o MENU não é comido e sempre funciona;
// - os links continuam no lugar e funcionando: o que voa são cópias das letras,
//   numa camada só de imagem; o leitor de tela lê o texto de sempre;
// - as letras voltam com o mouse em cima, com o foco do teclado, com o menu
//   aberto e fora do trecho. Rolando para cima, ele as cospe de volta: tudo é
//   função da rolagem;
// - com reduzir movimento, a página não é comida, e a frase aparece inteira.

import { estado } from './store.js';

// O que ele come, na ordem: de onde a onde da seção (cada letra leva "leva" de
// rolagem para chegar à boca) e quem.
const COMIDA = [
  { seletor: '.cabecalho__nome', de: 0.63, ate: 0.69, leva: 0.034 },
  { seletor: '.cabecalho__contato', de: 0.7, ate: 0.806, leva: 0.036 },
];
// Onde fica a boca na tela (frações da largura e da altura).
const BOCA = [0.47, 0.43];
const VOLTA = 0.11; // segundos para as letras voltarem ao passar o mouse
// A frase do fim: as letras roubadas saem de onde a luz apagou e chegam aqui.
const FRASE = { de: 0.9, ate: 0.94, leva: 0.026 };

const limitar = (x) => Math.min(Math.max(x, 0), 1);
// Um valor fixo de 0 a 1 para a letra n.
const sorte = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

let indice = -1;
let menu = null;
let camada = null;
let alvos = [];
let frase = null;
let largura = 0;
let altura = 0;
let antes = null;

// As posições de cada letra de um texto na tela, e uma cópia de cada uma na
// camada de cima.
function copiarLetras(alvo) {
  const no = alvo.texto.firstChild;
  alvo.letras.forEach(({ copia }) => copia.remove());
  alvo.letras = [];
  // (Escondido, como o "Vamos conversar" no celular, não tem tamanho.)
  if (!no || no.nodeType !== Node.TEXT_NODE || alvo.link.getBoundingClientRect().width === 0) return;
  const estilo = getComputedStyle(alvo.link);
  const faixa = document.createRange();
  for (let i = 0; i < no.length; i += 1) {
    if (no.data[i] === ' ') continue;
    faixa.setStart(no, i);
    faixa.setEnd(no, i + 1);
    const caixa = faixa.getBoundingClientRect();
    if (caixa.width === 0) continue;
    const copia = document.createElement('span');
    copia.textContent = no.data[i];
    copia.style.cssText = `left:${caixa.left}px;top:${caixa.top}px;width:${caixa.width}px;height:${caixa.height}px;line-height:${caixa.height}px;font-family:${estilo.fontFamily};font-size:${estilo.fontSize};font-weight:${estilo.fontWeight};text-transform:${estilo.textTransform}`;
    camada.append(copia);
    alvo.letras.push({ copia, x: caixa.left + caixa.width / 2, y: caixa.top + caixa.height / 2, sorte: sorte(i + alvo.semente), u: -1 });
  }
  // As mais perto da boca vão primeiro.
  const longe = ({ x, y }) => Math.hypot(x - BOCA[0] * innerWidth, y - BOCA[1] * innerHeight);
  const ordem = [...alvo.letras].sort((a, b) => longe(a) - longe(b));
  ordem.forEach((letra, k) => {
    letra.de = alvo.de + ((alvo.ate - alvo.leva - alvo.de) * k) / Math.max(ordem.length - 1, 1);
  });
}

// A frase do fim em letras: as que ele comeu, roubadas do topo, e as outras.
function montarFrase(texto) {
  const comidas = {};
  alvos.forEach(({ texto: t }) => {
    [...(t.textContent ?? '').toUpperCase()].forEach((l) => {
      if (l !== ' ') comidas[l] = (comidas[l] ?? 0) + 1;
    });
  });
  const caixa = document.createElement('span');
  caixa.className = 'frase-roubada';
  caixa.setAttribute('aria-hidden', 'true');
  const letras = [];
  let n = 0;
  (texto.textContent ?? '').split(' ').forEach((palavra, i) => {
    if (i > 0) caixa.append(' ');
    const grupo = document.createElement('span');
    grupo.className = 'frase-roubada__palavra';
    [...palavra.toUpperCase()].forEach((l) => {
      const letra = document.createElement('span');
      letra.textContent = l;
      n += 1;
      if (comidas[l] > 0) {
        comidas[l] -= 1;
        letra.dataset.roubada = '';
        letras.push({ letra, sorte: sorte(n + 40), x: 0, y: 0, u: -1 });
      }
      grupo.append(letra);
    });
    caixa.append(grupo);
  });
  texto.after(caixa);
  return { texto, caixa, letras, medida: false, roubada: null };
}

// A cada troca de página.
export function iniciarErroDaPagina() {
  const secoes = [...document.querySelectorAll('[data-secao]')];
  indice = secoes.findIndex((secao) => secao.dataset.secao === 'queda');
  menu = document.getElementById('menu');
  alvos.forEach((alvo) => soltar(alvo));
  camada?.remove();
  camada = null;
  alvos = [];
  frase = null;
  antes = null;
  if (indice < 0) return;
  camada = document.createElement('div');
  camada.className = 'letras-comidas';
  camada.setAttribute('aria-hidden', 'true');
  document.body.append(camada);
  alvos = COMIDA.map((item, i) => {
    const link = document.querySelector(item.seletor);
    const texto = link?.querySelector('[data-embaralhar]');
    return link && texto ? { ...item, link, texto, letras: [], semente: i * 31, ativo: false, volta: 0 } : null;
  }).filter(Boolean);
  const blocos = secoes[indice].querySelectorAll('.bloco');
  const textoDaFrase = blocos[blocos.length - 1]?.querySelector('[data-embaralhar]');
  if (textoDaFrase) {
    secoes[indice].querySelectorAll('.frase-roubada').forEach((velha) => velha.remove());
    frase = montarFrase(textoDaFrase);
  }
}

// O link volta a ser só ele.
function soltar(alvo) {
  if (!alvo.ativo) return;
  alvo.ativo = false;
  delete alvo.link.dataset.comido;
  alvo.letras.forEach(({ copia }) => copia.remove());
  alvo.letras = [];
}

// Uma letra no caminho dela, de 0 (no lugar) a 1 (na boca): treme, descola e é
// puxada, cada vez mais depressa, num arco, girando e encolhendo.
function porLetra(letra, u) {
  if (u === letra.u) return;
  letra.u = u;
  const { copia, x, y, sorte: s } = letra;
  const lado = s > 0.5 ? 1 : -1;
  const treme = limitar(u / 0.3) * (1 - limitar((u - 0.3) / 0.2));
  const k = limitar((u - 0.16) / 0.84) ** 2.3;
  const ax = BOCA[0] * largura - x;
  const ay = BOCA[1] * altura - y;
  const arco = Math.sin(Math.PI * k) * (0.1 + 0.16 * s) * lado;
  const dx = ax * k - ay * arco + treme * 3 * Math.sin(u * 90 + s * 9);
  const dy = ay * k + ax * arco + treme * 5 * limitar(u / 0.3);
  const giro = lado * (treme * 14 + k * (200 + 260 * s));
  copia.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${giro.toFixed(1)}deg) scale(${(1 + 0.25 * treme - 0.9 * k).toFixed(3)})`;
  copia.style.opacity = u >= 1 ? '0' : (1 - limitar((k - 0.75) / 0.25)).toFixed(2);
}

// A cada quadro (render-bridge.js). Fora do trecho, só compara dois números.
export function atualizarErroDaPagina(dt = 0) {
  if (indice < 0) return;
  const p = estado.scroll.progressoSecoes?.[indice] ?? 0;
  const come = !estado.reduzirMovimento;
  const comFrase = come && p > FRASE.de - 0.02;
  const parado = p === antes && frase?.roubada === come && !alvos.some(({ ativo }) => ativo) && !comFrase;
  antes = p;
  if (parado) return;
  if (largura !== innerWidth || altura !== innerHeight) {
    largura = innerWidth;
    altura = innerHeight;
    alvos.forEach(soltar);
    if (frase) frase.medida = false;
  }
  const menuAberto = Boolean(menu && !menu.hidden);

  for (let i = 0; i < alvos.length; i += 1) {
    const alvo = alvos[i];
    if (!come || p <= alvo.de) {
      soltar(alvo);
      continue;
    }
    if (!alvo.ativo) {
      alvo.ativo = true;
      alvo.volta = 0;
      copiarLetras(alvo);
      alvo.link.dataset.comido = '';
    }
    // O mouse em cima, o foco do teclado ou o menu aberto: ele devolve.
    const devolve = menuAberto || alvo.link.matches(':hover, :focus-visible');
    alvo.volta += ((devolve ? 1 : 0) - alvo.volta) * (1 - Math.exp(-Math.min(dt, 0.1) / VOLTA));
    if (Math.abs(alvo.volta - (devolve ? 1 : 0)) < 0.002) alvo.volta = devolve ? 1 : 0;
    // Devolvidas todas, quem aparece é o link de verdade (ele se embaralha com
    // o mouse, como sempre).
    const inteiro = alvo.volta === 1;
    if (inteiro === 'comido' in alvo.link.dataset) {
      if (inteiro) delete alvo.link.dataset.comido;
      else alvo.link.dataset.comido = '';
    }
    for (let k = 0; k < alvo.letras.length; k += 1) {
      const letra = alvo.letras[k];
      letra.copia.style.visibility = inteiro ? 'hidden' : '';
      porLetra(letra, limitar((p - letra.de) / alvo.leva) * (1 - alvo.volta));
    }
  }

  if (!frase) return;
  if (frase.roubada !== come) {
    frase.roubada = come;
    frase.caixa.hidden = !come;
    frase.texto.hidden = come;
  }
  if (!comFrase) return;
  if (!frase.medida) {
    frase.letras.forEach(({ letra }) => {
      letra.style.transform = '';
    });
    frase.letras.forEach((item) => {
      const caixa = item.letra.getBoundingClientRect();
      item.x = BOCA[0] * largura - caixa.left - caixa.width / 2;
      item.y = 0.52 * altura - caixa.top - caixa.height / 2;
      item.u = -1;
    });
    frase.medida = true;
  }
  const ultimo = FRASE.ate - FRASE.leva;
  for (let k = 0; k < frase.letras.length; k += 1) {
    const item = frase.letras[k];
    const de = FRASE.de + (ultimo - FRASE.de) * item.sorte;
    const u = limitar((p - de) / FRASE.leva);
    if (u === item.u) continue;
    item.u = u;
    // Chega devagar e fica torta, fora da linha: não era dali.
    const falta = (1 - u) ** 3;
    const torto = (item.sorte - 0.5) * 2;
    const x = item.x * falta;
    const y = item.y * falta - Math.sin(Math.PI * falta) * 40 * torto + torto * 2.2;
    item.letra.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(falta * 300 * torto + torto * 9).toFixed(1)}deg) scale(${(1 - 0.7 * falta).toFixed(3)})`;
    item.letra.style.opacity = limitar(u * 4).toFixed(2);
  }
}

// As fotos dos projetos que não vêm na carga (lá só vem a primeira de cada um, a capa: render/recursos.js). Chegam depois
// do site aberto, uma de cada vez, para não pesar na entrada: são as do carrossel da sala. Num aparelho leve, só as da
// sala que se abre e as do projeto cuja capa mudou.
import { PROJETOS, versao } from '../../data/projetos.js';
import { APARELHO } from '../aparelho.js';

const PRAZO = 20000; // ms: uma que não responde não segura as outras
let fila = []; // { projeto, i, entregar }
let baixando = null;

async function baixar(url) {
  const resposta = await fetch(url, { signal: AbortSignal.timeout(PRAZO) });
  if (!resposta.ok) throw new Error(String(resposta.status));
  return createImageBitmap(await resposta.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

async function seguir() {
  while (!baixando && fila.length) {
    baixando = fila.shift();
    const foto = PROJETOS[baixando.projeto].fotos[baixando.i];
    try {
      baixando.entregar(baixando.i, await baixar(APARELHO.leve ? versao(foto, 'leve') : foto.url));
    } catch (erro) {
      console.warn(`[projetos] ${foto.url} não carregou: ${erro?.message ?? erro}`);
    }
    baixando = null;
  }
}

// As que faltam do projeto (os números delas), e "entregar(i, imagem)" a cada uma. "antes": passam à frente das que já
// esperam, porque é a sala que se abriu. Uma que falhou volta a faltar, e a sala a pede de novo ao abrir.
export function pedirFotos(projeto, faltam, entregar, { antes = false } = {}) {
  if (antes) fila = fila.filter((pedido) => pedido.projeto !== projeto);
  const pedida = (i) => [baixando, ...fila].some((pedido) => pedido?.projeto === projeto && pedido.i === i);
  const novas = faltam.filter((i) => !pedida(i)).map((i) => ({ projeto, i, entregar }));
  fila = antes ? [...novas, ...fila] : [...fila, ...novas];
  seguir();
}

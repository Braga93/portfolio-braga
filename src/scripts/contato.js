// O contato (components/Contato.astro): a pílula vermelha o abre por trás do preto, e, sem a seção das pílulas (ou no site
// simples do celular), "Contato" e "Vamos conversar" também. Quem veio da pílula, ao fechar, volta ao começo do site com a
// abertura; os outros voltam para onde estavam.

import { entrarEmbaralhando } from './embaralhar.js';

const FUSAO = 500; // ms (o mesmo do CSS, .contato)

let janela = null;
let aoFechar = null;
let fechando = false;

function fechar(trocaDePagina = false) {
  if (!janela?.open || fechando) return;
  fechando = true;
  delete janela.dataset.aberto;
  const depois = aoFechar;
  aoFechar = null;
  depois?.(FUSAO, trocaDePagina);
  setTimeout(() => {
    fechando = false;
    janela.close();
  }, FUSAO + 40);
}

// quandoFechar(ms, trocaDePagina): chamado no começo da saída, que dura "ms". veioDaPilula: a tela já está preta, e o fundo não se funde.
export function abrirContato({ quandoFechar = null, veioDaPilula = false } = {}) {
  janela = document.getElementById('contato');
  if (!janela || janela.open) return;
  aoFechar = quandoFechar;
  janela.toggleAttribute('data-da-pilula', veioDaPilula);
  janela.querySelector('.contato__fechar').textContent = veioDaPilula ? '> Voltar ao início <' : '> Fechar <';
  janela.showModal();
  janela.offsetHeight; // (sem isto, ela surge sem a fusão)
  janela.dataset.aberto = '';
  entrarEmbaralhando([...janela.querySelectorAll('[data-embaralhar]')]);
}

export function iniciarContato() {
  // (O Esc do navegador a fecharia de estalo. O gesto de voltar do celular ainda fecha: aí vale o "close".)
  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || !janela?.open) return;
    evento.preventDefault();
    fechar();
  }, true);
  document.addEventListener('close', ({ target }) => {
    if (target !== janela || fechando) return;
    delete janela.dataset.aberto;
    aoFechar?.(0);
    aoFechar = null;
  }, true);
  document.addEventListener('click', async ({ target }) => {
    if (!(target instanceof Element)) return;
    if (target.closest('.contato__fechar')) fechar();
    const copiar = target.closest('.contato__copiar');
    if (!copiar) return;
    const copiou = await navigator.clipboard?.writeText(copiar.dataset.copiar).then(() => true, () => false);
    copiar.textContent = copiou ? 'Copiado' : 'Copie ao lado';
    setTimeout(() => (copiar.textContent = 'Copiar'), 2000);
  });
  // O botão de voltar do navegador troca a página com ela aberta.
  document.addEventListener('astro:before-preparation', () => fechar(true));
}

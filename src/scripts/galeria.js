// As fotos da página de um projeto passam para o lado, no gesto do próprio navegador (scroll-snap, em global.css). A foto
// em que se para vira a capa dele: no painel da cena (estado.capas, como na sala) e no cartão do celular.
import { estado } from './store.js';

const PAROU = 120; // ms

function ligarGaleria(galeria) {
  if ('ligada' in galeria.dataset) return;
  galeria.dataset.ligada = '';
  const indice = Number(galeria.dataset.galeria);
  const miniaturas = [...(galeria.nextElementSibling?.children ?? [])];
  const quantas = galeria.children.length;
  const daVez = () => ((Math.round(estado.capas[indice] ?? 0) % quantas) + quantas) % quantas;
  const de = daVez();
  let espera = 0;
  const marcar = () => {
    const n = Math.min(Math.max(Math.round(galeria.scrollLeft / (galeria.clientWidth || 1)), 0), quantas - 1);
    miniaturas.forEach((miniatura, i) => miniatura.setAttribute('aria-current', String(i === n)));
    return n;
  };
  // (Pelo lado mais curto: na sala, o número não volta a 0 depois da última foto.)
  const guardar = (n) => {
    const d = n - daVez();
    estado.capas[indice] = Math.round(estado.capas[indice] ?? 0) + (Math.abs(d) > quantas / 2 ? d - Math.sign(d) * quantas : d);
  };
  if (de) galeria.scrollTo({ left: de * galeria.clientWidth, behavior: 'instant' });
  marcar();
  // Sem touchpad nem dedo, o mouse passa as fotos nas miniaturas e na própria foto (que vai à seguinte, e volta à primeira).
  const irPara = (n) => galeria.scrollTo({ left: n * galeria.clientWidth, behavior: estado.reduzirMovimento ? 'instant' : 'smooth' });
  miniaturas.forEach((miniatura, i) => miniatura.addEventListener('click', () => irPara(i)));
  galeria.addEventListener('click', () => irPara((marcar() + 1) % quantas));
  galeria.addEventListener(
    'scroll',
    () => {
      marcar();
      clearTimeout(espera);
      // (Quem sai da página com a fila andando não muda a capa: fora dela, a galeria não tem largura.)
      espera = setTimeout(() => galeria.isConnected && guardar(marcar()), PAROU);
    },
    { passive: true },
  );
}

// Os cartões do celular mostram a capa de agora.
function vestirCartoes() {
  document.querySelectorAll('[data-projeto] img[data-capas]').forEach((img) => {
    const capas = img.dataset.capas.split(' ');
    const n = Math.round(estado.capas[Number(img.closest('[data-projeto]').dataset.projeto)] ?? 0);
    const capa = capas[((n % capas.length) + capas.length) % capas.length];
    if (img.getAttribute('src') !== capa) img.src = capa;
  });
}

export function ligarGalerias() {
  const procurar = () => {
    document.querySelectorAll('[data-galeria]').forEach(ligarGaleria);
    vestirCartoes();
  };
  procurar();
  document.addEventListener('astro:page-load', procurar);
}

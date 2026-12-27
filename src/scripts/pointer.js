// Posição e velocidade do mouse ou do toque, normalizadas para a tela.

import { estado } from './store.js';
import { alturaDaTela } from './scroll.js';

// Constante de tempo da suavização da velocidade, em segundos: 0,058 s dá os
// 25% por quadro de antes a 60 Hz e o mesmo resultado em qualquer taxa de
// quadros (docs/animation/examples.md, exemplo 2).
const SUAVIZAR_VELOCIDADE = 0.058;

let alvoX = 0;
let alvoY = 0;
let anteriorX = 0;
let anteriorY = 0;

function registrar(evento) {
  alvoX = (evento.clientX / window.innerWidth) * 2 - 1;
  alvoY = -((evento.clientY / alturaDaTela()) * 2 - 1);
  estado.ponteiro.toque = evento.pointerType === 'touch';
  estado.ponteiro.dentro = true;
}

export function iniciarPonteiro() {
  window.addEventListener('pointermove', registrar, { passive: true });

  window.addEventListener(
    'pointerdown',
    (evento) => {
      registrar(evento);
      // Sem isso, o primeiro toque contaria como um salto enorme de velocidade.
      if (evento.pointerType === 'touch') {
        anteriorX = alvoX;
        anteriorY = alvoY;
      }
      estado.ponteiro.pressionado = true;
    },
    { passive: true },
  );

  window.addEventListener('pointerup', (evento) => {
    estado.ponteiro.pressionado = false;
    if (evento.pointerType === 'touch') estado.ponteiro.dentro = false;
  });

  window.addEventListener('pointercancel', () => {
    estado.ponteiro.pressionado = false;
    estado.ponteiro.dentro = false;
  });

  document.documentElement.addEventListener('pointerleave', () => {
    estado.ponteiro.dentro = false;
  });
}

export function atualizarPonteiro(dtSegundos) {
  const p = estado.ponteiro;
  const dt = Math.max(dtSegundos, 1 / 240);

  const vxAgora = (alvoX - anteriorX) / dt;
  const vyAgora = (alvoY - anteriorY) / dt;
  const k = 1 - Math.exp(-dt / SUAVIZAR_VELOCIDADE);
  p.vx += (vxAgora - p.vx) * k;
  p.vy += (vyAgora - p.vy) * k;
  p.velocidade = Math.hypot(p.vx, p.vy);

  p.x = alvoX;
  p.y = alvoY;
  anteriorX = alvoX;
  anteriorY = alvoY;
}

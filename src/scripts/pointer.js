// Posição e velocidade do mouse ou do toque, normalizadas para a tela.

import { estado } from './store.js';

// Quanto da velocidade nova entra a cada quadro (0 a 1). Menor = mais suave.
const SUAVIZACAO_VELOCIDADE = 0.25;

let alvoX = 0;
let alvoY = 0;
let anteriorX = 0;
let anteriorY = 0;

function registrar(evento) {
  alvoX = (evento.clientX / window.innerWidth) * 2 - 1;
  alvoY = -((evento.clientY / window.innerHeight) * 2 - 1);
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
  p.vx += (vxAgora - p.vx) * SUAVIZACAO_VELOCIDADE;
  p.vy += (vyAgora - p.vy) * SUAVIZACAO_VELOCIDADE;
  p.velocidade = Math.hypot(p.vx, p.vy);

  p.x = alvoX;
  p.y = alvoY;
  anteriorX = alvoX;
  anteriorY = alvoY;
}

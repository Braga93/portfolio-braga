// Câmera que chega depois e reage: persegue a meta que o trilho deixou nela
// (posição e olhar com constantes de tempo próprias) e soma uma mola de
// impacto ao longo de um eixo. Nunca copia micro movimentos.
// Ver docs/animation/camera-language.md.

import { Vector3 } from 'three/webgpu';
import { Mola, amortecerVetor } from './amortecer.js';

export function criarSeguidor({ tauPosicao = 0.4, tauOlhar = 0.25, impacto = { frequencia: 2.5, amortecimento: 0.85 } } = {}) {
  const posicao = new Vector3();
  const alvo = new Vector3();
  const metaPosicao = new Vector3();
  const metaAlvo = new Vector3();
  const frente = new Vector3();
  const eixo = new Vector3(0, 1, 0);
  const mola = new Mola({ frequencia: impacto.frequencia, amortecimento: impacto.amortecimento });
  let iniciado = false;

  return {
    // Um empurrão de "quanto" (unidades da cena por segundo) no eixo dado
    // (ou no último). Chamar uma vez por impacto, não por quadro.
    impulso(quanto, direcao = null) {
      if (direcao) eixo.copy(direcao).normalize();
      mola.impulso(quanto);
    },

    // A câmera chega com a meta já posta (pelo trilho e pelo que a cena fez);
    // o seguidor guarda a meta, põe no lugar a posição mostrada e soma a
    // reação. "alvo" (Vector3) é o ponto olhado; sem ele, o que a câmera já
    // olha. Com reduzir movimento, copia a meta e zera a mola. Um giro em Z
    // (o rolo do trilho) deve ser aplicado depois desta chamada.
    passo(camera, { dt = 0, reduzirMovimento = false, alvo: alvoMeta = null } = {}) {
      metaPosicao.copy(camera.position);
      if (alvoMeta) metaAlvo.copy(alvoMeta);
      else {
        camera.getWorldDirection(frente);
        metaAlvo.copy(camera.position).add(frente);
      }
      if (!iniciado || reduzirMovimento) {
        posicao.copy(metaPosicao);
        alvo.copy(metaAlvo);
        mola.fixar(0);
        iniciado = true;
      } else {
        amortecerVetor(posicao, metaPosicao, tauPosicao, dt);
        amortecerVetor(alvo, metaAlvo, tauOlhar, dt);
        mola.passo(0, dt);
      }
      camera.position.copy(posicao).addScaledVector(eixo, mola.valor);
      camera.lookAt(alvo);
    },

    // Esquece o passado (um salto de scroll, a troca de página): a próxima
    // chamada começa na meta.
    zerar() {
      iniciado = false;
    },
  };
}

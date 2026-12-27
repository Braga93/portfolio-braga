// O site simples do celular (pedido do Braga, 2026-12-23: "pode deixar o mobile mais simples possivel para apenas rodar",
// com o foco na experiência do computador). Lá não há cena 3D: cada seção é uma tela presa com imagens tiradas das nossas
// cenas, que se fundem uma na outra enquanto se rola (scripts/simples.js e styles/simples.css). Os textos e os projetos são
// os mesmos do computador (secoes.js e projetos.js).
//
// As imagens ficam em public/simples/, cada uma em pé (828 × 1740) e deitada (1280 × 720, com "-deitado" no nome). Se uma
// cena mudar no computador, a imagem dela é tirada de novo (docs/portfolio/Desempenho.md, "Quinta volta").

import { noSite } from './base.js';

const imagem = (nome) => ({ emPe: noSite(`/simples/${nome}.webp`), deitado: noSite(`/simples/${nome}-deitado.webp`) });

// O rosto é uma imagem animada, de 7,7 s, que fecha em laço; "rosto-parado" é o primeiro quadro dela, que chega antes.
export const QUADROS = {
  hero: { juntos: true, imagens: [{ emPe: noSite('/simples/rosto-parado.webp'), deitado: noSite('/simples/rosto-deitado-parado.webp') }, imagem('rosto')] },
  corredor: { imagens: ['bracos', 'esteira'].map(imagem) },
  queda: { imagens: ['rua', 'caindo', 'criatura', 'mordida', 'dentro', 'brasa'].map(imagem) },
};

// Quanto se rola em cada imagem, em telas.
export const PASSO = 0.7;
export const telasSimples = ({ juntos, imagens }) => (juntos ? 1 : 1 + PASSO * imagens.length);

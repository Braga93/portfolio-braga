// Os projetos do portfólio, num lugar só: a lista da página inicial, as
// páginas de projeto (src/pages/projetos/[slug].astro) e a cena dos projetos no
// worker (quantos painéis e a imagem de cada um) leem daqui. Textos e imagens
// provisórios; os de verdade entram quando o Braga mandar (B5 e B9).
//
// imagem: o que o painel mostra (como no original, o print da página inicial
// do projeto), em public/, na proporção do painel: 1,58 por 1 (1600 × 1012).
// As de agora são neutras (cor lisa, número e título).
// Cada uma tem um par para o celular, com o mesmo nome e "-leve" no fim (render/recursos.js): em
// pé, a tela só mostra o meio do painel. Sem o par, o painel fica vazio no celular.
// funcao: o que o Braga fez no projeto (aparece na sala do projeto).

import { noSite } from './base.js';

export const PROJETOS = [
  { slug: 'projeto-um', titulo: 'Projeto um', resumo: 'Texto provisório do primeiro projeto.', imagem: noSite('/projetos/projeto-um.webp'), funcao: 'Design e desenvolvimento' },
  { slug: 'projeto-dois', titulo: 'Projeto dois', resumo: 'Texto provisório do segundo projeto.', imagem: noSite('/projetos/projeto-dois.webp'), funcao: 'Desenvolvimento' },
  { slug: 'projeto-tres', titulo: 'Projeto três', resumo: 'Texto provisório do terceiro projeto.', imagem: noSite('/projetos/projeto-tres.webp'), funcao: 'Design, desenvolvimento e movimento' },
  { slug: 'projeto-quatro', titulo: 'Projeto quatro', resumo: 'Texto provisório do quarto projeto.', imagem: noSite('/projetos/projeto-quatro.webp'), funcao: 'Movimento' },
];

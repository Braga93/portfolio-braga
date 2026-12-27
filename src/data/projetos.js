// Os projetos do portfólio, num lugar só: a lista da página inicial, a sala de cada um (scripts/sala.js), as
// páginas de projeto (src/pages/projetos/[slug].astro) e a cena dos projetos no worker leem daqui.
//
// fotos: as do carrossel da sala, em public/projetos/, na proporção do painel (1,58 por 1): quatro imagens de clima e, entre
// elas, as telas de dentro do projeto, para quem rola ver logo o projeto de verdade ("telas": o nome de cada uma e a luz
// dela na sala, porque o brilho da TV estoura as claras e apaga as escuras). A
// primeira é a capa de quem chega; depois, a capa é a foto em que se parou. Cada uma são três arquivos
// (material/projetos/prepara.py e prints/prepara.py): "<slug>-1.webp" (ou "-p1", a tela), o par do celular "-leve"
// (render/recursos.js) e a miniatura "-mini".
// funcao: o que o Braga fez no projeto. links: onde ver.

import { noSite } from './base.js';

const FOTOS = 4;
function fotosDe({ slug, telas }) {
  const foto = (qual, largura, [tela, luz = 1] = []) => ({ url: noSite(`/projetos/${slug}-${qual}.webp`), largura, tela, luz });
  return Array.from({ length: FOTOS }, (_, i) => [foto(i + 1, 1195), ...(telas[i] ? [foto(`p${i + 1}`, 1600, telas[i])] : [])]).flat();
}
export const versao = ({ url }, qual) => url.replace('.webp', `-${qual}.webp`); // 'leve' ou 'mini'
// O que se lê de uma foto: "Foto 3 de 7" ou "Tela 4 de 7: a comanda".
export const legenda = (fotos, i) => `${fotos[i].tela ? 'Tela' : 'Foto'} ${i + 1} de ${fotos.length}${fotos[i].tela ? `: ${fotos[i].tela}` : ''}`;

export const PROJETOS = [
  {
    slug: 'agente-de-campanhas',
    titulo: 'Agente de Campanhas',
    resumo: 'O dono do negócio conversa com um bot no Telegram e manda a foto do produto. O bot devolve textos, carrossel e anúncio para aprovar. A IA escreve. O código confere. Quem decide é o dono.',
    funcao: 'Produto, back-end em Python e agentes de IA',
    telas: [['campanha de exemplo', 0.86], ['a conversa', 0.94], ['outros estilos', 0.84]],
    links: [{ texto: 'Código', url: 'https://github.com/Braga93/agente-campanhas' }],
  },
  {
    slug: 'habit-tracker',
    titulo: 'Habit Tracker',
    resumo: 'Todo hábito tem um gatilho, uma rotina e uma recompensa. Aqui ele também tem XP, medalhas e um coach que mostra quais hábitos estão em risco.',
    funcao: 'Full stack: telas em React, servidor em FastAPI e testes',
    telas: [['o painel do dia', 1.15], ['o coach', 1.15], ['as medalhas', 1.15]],
    links: [
      { texto: 'Ver a demonstração', url: 'https://braga93.github.io/habit-tracker/' },
      { texto: 'Código', url: 'https://github.com/Braga93/habit-tracker' },
    ],
  },
  {
    slug: 'fenda-do-burguer',
    titulo: 'Fenda do Burguer',
    resumo: 'Uma hamburgueria no fundo do mar. O cliente monta a comanda, e o pedido sai pronto para o WhatsApp. O cardápio se edita num painel. A loja é fictícia. A fome é real.',
    funcao: 'Design e front-end em React',
    telas: [['a loja', 0.9], ['a comanda', 0.8], ['no celular', 0.86]],
    links: [
      { texto: 'Ver no ar', url: 'https://braga93.github.io/SAS-HAMBURGUERIA/' },
      { texto: 'Código', url: 'https://github.com/Braga93/SAS-HAMBURGUERIA' },
    ],
  },
  {
    slug: 'braga-effects',
    titulo: 'Braga Effects',
    resumo: 'Os 26 efeitos visuais para sites que eu queria ter encontrado quando comecei, perdido e sem rota. Copie, misture e faça o seu.',
    funcao: 'Criação, CSS e documentação',
    telas: [['as duas pílulas', 1.1], ['os efeitos', 1.1], ['os cards']],
    links: [{ texto: 'Código', url: 'https://github.com/Braga93/braga_effects_library' }],
  },
].map((projeto) => ({ ...projeto, fotos: fotosDe(projeto) }));

// O endereço-base do site. No computador o site fica na raiz ("/"); no GitHub
// Pages ele fica numa subpasta ("/portfolio-braga"), definida em astro.config.mjs
// pela variável BASE_SITE. Todo caminho que começa com "/" (arquivos de
// public/ e links entre páginas) passa por aqui.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export const noSite = (caminho) => BASE + caminho;

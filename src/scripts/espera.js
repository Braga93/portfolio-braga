// O relógio que mostraria o site só em texto (layouts/Base.astro) para só no fim do começo: se algo quebrar no meio dele,
// os textos ainda aparecem.
export function pararEspera() {
  if (!window.__espera) return;
  clearTimeout(window.__espera.relogio);
  window.removeEventListener('error', window.__espera.falhou, true);
}

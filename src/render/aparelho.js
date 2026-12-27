// O que muda num aparelho leve (um celular ou um tablet; quem diz é a página, scripts/aparelho.js). Lá o site caía: eram
// uns 450 MB entre a placa e a memória, que são a mesma, e mais 35 a 70 a cada vez que a barra do endereço andava
// (docs/portfolio/Desempenho.md, 2026-12-23).
// "leve" se escreve uma vez, antes de as cenas nascerem (app.js), e cada uma lê aqui o que lhe cabe.
export const APARELHO = { leve: false };

// A imagem decodificada fica na memória do aparelho mesmo depois de copiada para a placa. Quem não a lê mais a entrega
// aqui, e ela se solta no fim da carga. (Duas texturas podem dividir a mesma imagem: espera as duas.)
const imagens = new Map(); // imagem → quantas texturas ainda não subiram
export function soltarDepoisDeSubir(textura) {
  if (!APARELHO.leve || !textura?.image?.close || textura.onUpdate) return;
  const { image: imagem } = textura;
  imagens.set(imagem, (imagens.get(imagem) ?? 0) + 1);
  textura.onUpdate = () => {
    textura.onUpdate = null;
    imagens.set(imagem, imagens.get(imagem) - 1);
  };
}
export function soltarImagens() {
  for (const [imagem, faltam] of imagens) {
    if (faltam > 0) continue;
    imagem.close();
    imagens.delete(imagem);
  }
}

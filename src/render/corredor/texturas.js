// Os desenhos das peças pequenas do corredor: o tampo dos chips da esteira e a
// placa verde de cada braço. No original (Dominik Fojcik, lido com a permissão
// do autor; material/medicao/b6-original-dados.md) esses detalhes estão na
// textura do modelo, não na malha. Aqui são desenhados num canvas, a partir do
// que os quadros da gravação mostram (videos bracos.mp4, 45 s e 72 s;
// material/medicao/b6-chips-comparacao.png). São peças pequenas na tela, então
// o desenho fica em textura (com mipmaps e filtro anisotrópico), que não
// cintila de longe como cortes finos na malha.

import * as THREE from 'three/webgpu';

function textura(tela, { cor = true } = {}) {
  const t = new THREE.CanvasTexture(tela);
  t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// O tampo do chip da esteira (de 0,075 × 0,07 no original): moldura clara com a
// beirada chanfrada, um vão escuro e a almofada do meio, onde fica o miolo
// (a pastilha escura, que é malha). Em tons de cinza: a cor vem da paleta e o
// verde da almofada vem da luz (a máscara).
// Frações do lado: moldura (até o vão), vão (até a almofada).
export const TAMPO_CHIP = { chanfro: 0.05, moldura: 0.15, vao: 0.22 };

export function desenharTampoChip(lado = 128) {
  const { chanfro, moldura, vao } = TAMPO_CHIP;
  const albedo = new OffscreenCanvas(lado, lado);
  const g = albedo.getContext('2d');
  const quadro = (fracao, cor) => {
    const m = fracao * lado;
    g.fillStyle = cor;
    g.fillRect(m, m, lado - 2 * m, lado - 2 * m);
  };
  quadro(0, '#80878a');
  quadro(chanfro, '#eef1f2');
  quadro(moldura, '#1b1e1f');
  quadro(vao, '#3a3f3d');

  // A máscara da luz: a almofada acende, mais forte no meio que na beirada.
  const mascara = new OffscreenCanvas(lado, lado);
  const h = mascara.getContext('2d');
  h.fillStyle = '#000000';
  h.fillRect(0, 0, lado, lado);
  const m = vao * lado;
  const brilho = h.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2 - m);
  brilho.addColorStop(0, '#ffffff');
  brilho.addColorStop(1, '#a8a8a8');
  h.fillStyle = brilho;
  h.fillRect(m, m, lado - 2 * m, lado - 2 * m);
  return { albedo: textura(albedo), mascara: textura(mascara, { cor: false }) };
}

// A placa verde (a chapa de cima, 0,11 × 0,14 no original). Nas medidas, x vai
// da beirada do lado da parede (0) à do lado da esteira (1) e z da beirada de
// perto da câmera (0) à de longe (1), as duas em fração da placa. O que é malha
// (os dois chips, o conector branco e os capacitores) fica em cima; aqui vão as
// pernas dos chips, as trilhas, os furos dos cantos, a ilha dourada no meio,
// onde o pino entra, e os componentes miúdos.
// pecas: os chips em cima, como [x0, z0, x1, z1] em fração da placa, para
// desenhar as pernas em volta deles; pino: [x, z] da ilha dourada.
export function desenharPlaca({ largura = 352, fundura = 448, pecas = [], pino = [0.5, 0.5] } = {}) {
  const tela = new OffscreenCanvas(largura, fundura);
  const g = tela.getContext('2d');
  // x e z em fração da placa para pixels (a linha de cima do canvas é a
  // beirada de perto; quem usa a textura acerta o v).
  const px = (x) => x * largura;
  const pz = (z) => z * fundura;

  // A máscara de solda, verde, com um degradê leve e a beirada mais escura.
  const fundo = g.createLinearGradient(0, 0, largura, fundura);
  fundo.addColorStop(0, '#3f9c55');
  fundo.addColorStop(1, '#358a49');
  g.fillStyle = fundo;
  g.fillRect(0, 0, largura, fundura);
  g.strokeStyle = '#256a35';
  g.lineWidth = 6;
  g.strokeRect(3, 3, largura - 6, fundura - 6);

  // As trilhas: linhas finas, um pouco mais claras, em ângulos retos e de 45°.
  g.strokeStyle = 'rgba(120, 200, 130, 0.35)';
  g.lineWidth = 2;
  const trilhas = [
    [[0.08, 0.12], [0.3, 0.12], [0.38, 0.2]],
    [[0.08, 0.2], [0.24, 0.2], [0.3, 0.26]],
    [[0.55, 0.08], [0.55, 0.3], [0.62, 0.37]],
    [[0.92, 0.42], [0.75, 0.42], [0.6, 0.5]],
    [[0.1, 0.55], [0.35, 0.55], [0.42, 0.5]],
    [[0.1, 0.62], [0.3, 0.62], [0.4, 0.72], [0.4, 0.82]],
    [[0.9, 0.9], [0.9, 0.62], [0.82, 0.55]],
  ];
  trilhas.forEach((pontos) => {
    g.beginPath();
    pontos.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
    g.stroke();
  });

  // As pernas dos chips: fileiras prateadas dos dois lados (ao longo de x).
  g.fillStyle = '#d7dcdd';
  pecas.forEach(([x0, z0, x1, z1]) => {
    const pernas = 6;
    const passo = (z1 - z0) / pernas;
    const comprimento = 0.025;
    for (let k = 0; k < pernas; k += 1) {
      const z = z0 + (k + 0.25) * passo;
      g.fillRect(px(x0 - comprimento), pz(z), px(comprimento), pz(passo * 0.5));
      g.fillRect(px(x1), pz(z), px(comprimento), pz(passo * 0.5));
    }
  });

  // Os furos de fixação nos cantos: anel dourado, furo escuro.
  const furo = (x, z) => {
    g.fillStyle = '#b99a4e';
    g.beginPath();
    g.arc(px(x), pz(z), largura * 0.035, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0d0f0e';
    g.beginPath();
    g.arc(px(x), pz(z), largura * 0.018, 0, Math.PI * 2);
    g.fill();
  };
  [0.06, 0.94].forEach((x) => [0.05, 0.95].forEach((z) => furo(x, z)));

  // A ilha dourada onde o pino entra, com o anel e o furo do meio.
  const [xp, zp] = pino;
  g.fillStyle = '#7b6a35';
  g.beginPath();
  g.arc(px(xp), pz(zp), largura * 0.06, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c9a957';
  g.beginPath();
  g.arc(px(xp), pz(zp), largura * 0.042, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2a2414';
  g.beginPath();
  g.arc(px(xp), pz(zp), largura * 0.016, 0, Math.PI * 2);
  g.fill();

  // Componentes miúdos: um prateado (como o do quadro, perto do canto do lado
  // da esteira) e uns resistores escuros com pontas claras.
  g.fillStyle = '#c8ced0';
  g.fillRect(px(0.78), pz(0.22), px(0.08), pz(0.05));
  [[0.2, 0.42], [0.28, 0.42], [0.72, 0.6]].forEach(([x, z]) => {
    g.fillStyle = '#d0d4d2';
    g.fillRect(px(x), pz(z), px(0.05), pz(0.03));
    g.fillStyle = '#1a1c1b';
    g.fillRect(px(x + 0.012), pz(z), px(0.026), pz(0.03));
  });

  // As marcas brancas da serigrafia, perto dos chips e do conector.
  g.strokeStyle = 'rgba(235, 240, 235, 0.7)';
  g.lineWidth = 1.5;
  pecas.forEach(([x0, z0, x1, z1]) => {
    g.strokeRect(px(x0 - 0.04), pz(z0 - 0.02), px(x1 - x0 + 0.08), pz(z1 - z0 + 0.04));
    g.beginPath();
    g.arc(px(x0 - 0.015), pz(z0 - 0.005), 2.5, 0, Math.PI * 2);
    g.stroke();
  });

  // A faixa dourada na beirada de perto (como no quadro de 45 s).
  g.fillStyle = 'rgba(190, 160, 80, 0.55)';
  g.fillRect(px(0.15), pz(0.0) + 4, px(0.7), pz(0.025));
  return textura(tela);
}

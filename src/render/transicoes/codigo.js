// A chuva de código da Matrix, comum ao portal da cidade (cidade/cidade.js) e
// ao despertar (despertar.js). Os dois usam os mesmos números e o mesmo
// relógio: o portal abre mostrando a chuva, a câmera o atravessa e o despertar
// continua a mesma chuva, sem emenda.
//
// Os caracteres são katakana de meia largura (espelhados), algarismos e alguns
// símbolos, desenhados com a fonte do sistema numa textura (um atlas de 8 × 8).
// Cada coluna tem gotas que descem num ritmo próprio (nem apressado nem
// arrastado: de 0,3 a 0,5 tela por segundo), com a cabeça clara e um rastro
// que apaga; os caracteres trocam de vez em quando. Tudo é calculado nas
// coordenadas da tela (o ponto que a lente vai mostrar), para as colunas não
// pegarem a curva da lente.

import * as THREE from 'three/webgpu';
import { texture, uniform, vec2, vec3, float, floor, fract, hash, step, max, mix, clamp } from 'three/tsl';
import { VERDE_CODIGO } from '../../data/cores.js';

const LINHAS = 36; // linhas de caracteres na altura da tela
const PROPORCAO_CELULA = 0.62; // largura ÷ altura de cada caractere
const RASTRO = 0.35; // comprimento do rastro de cada gota, em alturas de tela
const VELOCIDADE = [0.3, 0.5]; // alturas de tela por segundo

// Os caracteres do atlas: katakana de meia largura (desenhados espelhados),
// algarismos e símbolos. São 64, um por casa do atlas de 8 × 8.
const KATAKANA = 'ｦｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ';
const OUTROS = '0123456789:.=*+-<>¦|Z';
const CASA = 64; // pixels de cada casa do atlas
const LADO = 8; // casas por lado

// Desenha o atlas numa tela fora da página (o worker não tem DOM). Branco no
// transparente: o shader usa só o alfa, como máscara.
function criarAtlas() {
  const tela = new OffscreenCanvas(CASA * LADO, CASA * LADO);
  const g = tela.getContext('2d');
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${Math.round(CASA * 0.78)}px "MS Gothic", "Yu Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans Mono CJK JP", monospace`;
  const caracteres = [...KATAKANA, ...OUTROS].slice(0, LADO * LADO);
  caracteres.forEach((caractere, i) => {
    const x = (i % LADO) * CASA + CASA / 2;
    const y = Math.floor(i / LADO) * CASA + CASA / 2;
    g.save();
    g.translate(x, y);
    // O katakana espelhado; algarismos e símbolos como são.
    if (i < KATAKANA.length) g.scale(-1, 1);
    g.fillText(caractere, 0, 0);
    g.restore();
  });
  const textura = new THREE.CanvasTexture(tela);
  textura.flipY = false; // a linha de cima da tela é v = 0, como as coordenadas da tela aqui
  textura.generateMipmaps = false;
  textura.minFilter = THREE.LinearFilter;
  textura.magFilter = THREE.LinearFilter;
  return { textura, quantidade: caracteres.length };
}

let atlas = null;

// O relógio e as colunas, os mesmos para quem desenha a chuva. A densidade e
// a força são de cada um (o portal e o despertar desenham no mesmo quadro).
export const CODIGO = {
  tempo: uniform(0),
  colunas: uniform(80),
};

// O quanto de código o portal mostra quando cobre a tela (é de onde o
// despertar continua).
export const DENSIDADE_DO_PORTAL = 0.35;

// As colunas acompanham a proporção da tela.
export function ajustarCodigo(aspecto) {
  CODIGO.colunas.value = Math.round((LINHAS * aspecto) / PROPORCAO_CELULA);
}

// O relógio da chuva. Quem desenha chama a cada quadro; o mesmo instante não
// conta duas vezes. Com reduzir movimento, fica parada.
let anterior = null;
export function avancarCodigo(segundos, reduzirMovimento) {
  if (anterior !== null && segundos > anterior && !reduzirMovimento) {
    CODIGO.tempo.value += Math.min(segundos - anterior, 0.1);
  }
  if (anterior === null || segundos > anterior) anterior = segundos;
}

// A cor da chuva no ponto "tela" (uv da tela, y para baixo), sobre o preto.
// densidade: fração das colunas com código; forca: de 0 a 1.
export function corDoCodigo(tela, { densidade, forca }) {
  atlas ??= criarAtlas();
  const u = CODIGO;
  const grade = vec2(tela.x.mul(u.colunas), tela.y.mul(LINHAS));
  const celula = floor(grade);
  const dentro = fract(grade);
  const coluna = celula.x;
  const gota = (semente) => {
    const velocidade = mix(float(VELOCIDADE[0]), float(VELOCIDADE[1]), hash(coluna.mul(7).add(semente)));
    const fase = hash(coluna.mul(13).add(semente).add(5));
    const cabeca = fract(u.tempo.mul(velocidade).add(fase)).mul(1.0 + RASTRO * 2).sub(RASTRO);
    const y = celula.y.add(0.5).div(LINHAS);
    const d = cabeca.sub(y); // > 0: acima da cabeça, no rastro
    return {
      rastro: step(0, d).mul(clamp(float(1).sub(d.div(RASTRO)), 0, 1)),
      ponta: step(0, d).mul(step(d, 1 / LINHAS)),
    };
  };
  const g1 = gota(1);
  const g2 = gota(101);
  const rastro = max(g1.rastro, g2.rastro);
  const ponta = max(g1.ponta, g2.ponta);

  // O caractere, sorteado no atlas. Troca de vez em quando, cada célula no seu
  // ritmo. A célula é mais estreita que a casa quadrada do atlas: pega só o
  // miolo dela, na largura do caractere.
  const ritmo = mix(float(1.2), float(5), hash(celula.x.mul(31).add(celula.y.mul(17))));
  const sorteio = hash(celula.x.mul(53).add(celula.y.mul(97)).add(floor(u.tempo.mul(ritmo)).mul(7919)));
  const indice = floor(sorteio.mul(atlas.quantidade - 0.001));
  const casa = vec2(indice.mod(LADO), floor(indice.div(LADO)));
  const meiaLargura = PROPORCAO_CELULA / 2;
  const noAtlas = vec2(float(0.5 - meiaLargura).add(dentro.x.mul(PROPORCAO_CELULA)), dentro.y);
  const aceso = texture(atlas.textura, casa.add(noAtlas).div(LADO)).a;
  const ativa = step(hash(coluna.mul(3).add(77)), densidade);
  const caractere = aceso.mul(ativa);
  const verde = vec3(...new THREE.Color(VERDE_CODIGO).toArray());
  // A cabeça de cada gota quase branca e acima de 1 (vaza em bloom).
  return verde
    .mul(rastro.mul(1.3))
    .add(vec3(0.75, 1, 0.82).mul(ponta.mul(1.8)))
    .mul(caractere)
    .mul(forca);
}

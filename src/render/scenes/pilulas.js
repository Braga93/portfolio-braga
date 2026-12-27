// As pílulas: o gigante no escuro, a última seção (docs/portfolio/pilulas/Plano das pílulas.md e Roteiro da
// entrada.md). Enquanto está em teste, só entra com ?pilulas no endereço (scripts/scroll.js): no site,
// a queda é a última seção.
//
// E5: a entrada aprovada na E4 (a cabeça que recua e sobe, os punhos que chegam do fundo
// e tombam, os dedos que abrem e as pílulas que rolam para a palma), tocada no site como saiu do
// Blender, desenhada na textura C, a varredura, e com a luz que conta a história: a brasa, o rosto que
// se revela aos poucos e a luz das pílulas na mão. O ar entre quem olha e a cabeça está em
// render/pilulas/ar.js, e o escuro que passa por ele na espera, em render/pilulas/escuro.js. O gigante e a
// animação vêm de public/pilulas/gigante.glb (tools/gigante_exportar.py e tools/gerar_gigante.mjs), e a
// câmera é a da cena no Blender.
//
// A entrada anda no relógio e toca uma vez: quem a começa é o gatilho (render/pilulas/gatilho.js), quando da
// queda só resta a brasa, role a pessoa ou não. Quem já viu as pílulas nas mãos abertas, nesta visita, e entra
// de novo não a vê outra vez: a luz volta, e ele já está ali (render/pilulas/volta.js). Rolando para cima, o
// escuro o leva (render/pilulas/saida.js). Com reduzir movimento, mostra direto o fim da entrada, parado.
//
// A passagem da queda não se vê (o Braga, 2026-12-21): a brasa da queda é o olho do gigante. No começo
// da entrada a imagem é a do fim da queda, conta por conta (scenes/queda.js, brasaDoFim): o preto, a
// cor da queda, e a brasa com o mesmo desenho, a mesma vida e o mesmo balanço, no mesmo lugar. Para
// isso a imagem anda (na projeção da câmera) até a lente cair debaixo dela. A frase do fim some (scripts/
// textos.js) com os óculos já acesos; antes deles, a brasa acalma (o balanço e a vida param, e o preto da queda
// vira o vazio das pranchas); os óculos acendem com ela, e a imagem volta ao meio enquanto a cabeça anda.
//
// A varredura é a das pranchas aprovadas, conta por conta (tools/gigante_folha.py, compor e varredura;
// tools/gigante_poses.py, as luzes e a profundidade): a forma é desenhada por linhas horizontais, uma a
// cada 6 pontos de um quadro de 1080, que sobem até 34 pontos com a proximidade e engrossam com a luz.
// Lá ela era feita na imagem pronta, com um passe para cada parte; aqui, no material de cada parte,
// com a luz e a profundidade de verdade daquele ponto. Como lá:
// - cada parte tem as suas luzes: o rosto, a de baixo e a de contorno (e, só aqui, a do alto); as
//   mãos, a da frente; as pílulas fazem a sua própria conta (render/pilulas/gel.js);
// - o brilho de cada parte é igualado (o rosto pelo ponto 98% mais claro, as mãos pelo 90%); aqui com
//   um ganho fixo, medido uma vez (GANHO);
// - o busto some logo abaixo do queixo, e o pulso, a parte mais longe da mão, some no escuro;
// - as pílulas não entram na varredura: são lisas e coloridas. Só levam, de leve, as linhas da mão
//   por cima (18% mais escuras entre elas), como nas pranchas: assim parecem estar no mesmo quadro.
//
// A luz da história, também conta por conta das pranchas (material/pilulas/provas/pranchas_folha.py e
// tools/gigante_folha.py, compor), no tempo aprovado na E2 (a duração média):
// - a brasa (o olho do gigante) fica 4,5 cm adiante da lente direita dele e anda com ela. Sozinha até
//   0,6 s do clipe; de 0,6 a 1,5 s clareia, e a luz dela revela a lente e a armação (as linhas saem
//   verdes); o rosto, quase nada;
// - a revelação anda junto do movimento da cabeça: a luz fria nasce na lente e se espalha pelo rosto,
//   com a boca por último; o rosto fica inteiro quando a cabeça para. A brasa segue a lente e apaga
//   enquanto ele abaixa o rosto. Os óculos só brilham na luz fria no fim do giro da cabeça;
// - as pílulas acendem a mão: fechada, um rubor fraco atravessa os dedos (mais fraco com o punho em
//   pé); abrindo, a luz delas toca os dedos e a palma; abertas, um halo tinge as linhas em volta, e a
//   pílula faz uma sombra leve na palma.
//
// A pílula é de gel, uma peça só, translúcida (render/pilulas/gel.js; escolhida pelo Braga em 2026-12-23), e por
// cima da animação do Blender vai a vida do gigante (render/pilulas/vida.js; 2026-12-21): o olhar que se ergue e
// abaixa, a respiração, a pílula que flutua, os tempos da luz e os gestos mínimos da espera.
//
// Com o mouse numa mão, a pílula dela se ergue; escolhida, larga a mão e toma a tela, enquanto a outra mão se fecha e
// o escuro leva o resto (render/pilulas/escolha.js e flutua.js). A página volta ao começo por trás do preto. O mouse já
// vale com a mão ainda abrindo (APONTA), e o clique cedo fica guardado até ela abrir (ESCOLHE).
//
// A medida nova (escolhida pelo Braga em 2026-12-21, na "Revisão da seção" do roteiro, com a câmera de
// sempre): a cabeça cresce enquanto recua e depois abaixa para olhar quem está na tela, a pílula é menor (e a
// mão, por ela, maior), as linhas do rosto sobem em arco, e as sombras e os vincos que as luzes daqui
// não fazem vêm assados do Blender (tools/gigante_assar.py). Os números estão em MEDIDA, ROSTO e MAO.
//
// A luz que vem de muito alto (aprovada pelo Braga em 2026-12-21, com a boca visível): a sala é quase
// preta, com um resto de luz cinza que desce de cima, e o rosto, as mãos e o que está entre as linhas
// fazem a mesma conta (render/pilulas/sala.js, SALA). Ela acende enquanto a cabeça recua: antes disso só
// há a brasa no preto, e a passagem da queda continua sem se ver.

import * as THREE from 'three/webgpu';
import {
  Fn,
  abs,
  attribute,
  cameraViewMatrix,
  clamp,
  cross,
  dot,
  exp,
  float,
  fract,
  fwidth,
  length,
  lights,
  luminance,
  max,
  min,
  mix,
  normalWorld,
  normalize,
  output,
  positionView,
  positionWorld,
  pow,
  select,
  smoothstep,
  sRGBTransferEOTF,
  sRGBTransferOETF,
  step,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { criarCamera } from './trilho.js';
import { GEL, criarCapsula } from '../pilulas/gel.js';
import { arNoFundo, relogioDoAr, veuDoAr } from '../pilulas/ar.js';
import {
  cobrirDe,
  criarEsperaDoEscuro,
  levarAoEscuro,
  luzNaMao,
  passarOEscuro,
  restaDaLuz,
  restaDoCorpo,
  restaDoPreto,
  restaNaArmacao,
  trazerALuz,
} from '../pilulas/escuro.js';
import { criarSaida } from '../pilulas/saida.js';
import { ESCOLHA, caminhoDosDedos, criarEscolha, repartirClipe } from '../pilulas/escolha.js';
import { criarFlutuacao } from '../pilulas/flutua.js';
import { ELE_INTEIRO, VOLTA, aVolta, daPalma, daPilula } from '../pilulas/volta.js';
import { criarGatilho } from '../pilulas/gatilho.js';
import { Mola, criarRelogio } from '../animacao/amortecer.js';
import { SALA, emVoltaDaBoca, focoDoRosto, luzDaSala, reflexoNaLente, sombraDoAlto } from '../pilulas/sala.js';
import { VIDA, daCabeca, daImagem, daMao, brilhoDoRosto, contaDosGestos, gestoDaEspera, olhar as olharDele } from '../pilulas/vida.js';
import { ampliacaoNoCentro, ondeApareceNaTela } from '../pos/lente.js';
import { APARELHO, soltarDepoisDeSubir } from '../aparelho.js';
import { PASSAGEM_PARA_AS_PILULAS } from '../../data/secoes.js';

// As cores da varredura, como na tela das pranchas (em gama): o vazio e o tom frio das linhas; o verde
// da brasa; o vermelho e o azul das pílulas.
const VAZIO = [0.014, 0.02, 0.019];
const FRIO = [0.9, 0.97, 1.0];
const VERDE = [0.36, 1.0, 0.5];
const VERMELHA = [0.82, 0.08, 0.09]; // #d11417
const AZUL = [0.122, 0.31, 0.847]; // #1f4fd8

// A régua: uma linha a cada "passo" pontos de um quadro de "altura" pontos; a linha sobe até "sobe"
// pontos com a proximidade. A distância entre as linhas é um ângulo do olhar, fixo: o gigante tem
// sempre o mesmo número de linhas, em qualquer tela.
const VARREDURA = { passo: 6, altura: 1080, sobe: 34 };

// O brilho de cada parte, igualado como nas pranchas: o rosto leva o ponto 98% mais claro dele a
// 0,80 × 0,62, e as mãos levam o 90% a 0,46 (a 0,60 abertas, com a luz das pílulas: "abrindo", abaixo).
// Os ganhos foram medidos no site em 2026-12-21, com o modo "cinza" (ajustar({ ver: 'cinza' }), sem o
// brilho, a cor e a TV), com as luzes em placas: o ponto 98% do rosto estava em 0,62 (aos 5 s e aos
// 12 s), e o 90% das mãos abertas, em 0,753 (aos 12 s). Mexeu nas luzes, mede de novo. Na medida nova
// os ganhos ficam: as mãos saem mais escuras do que isso de propósito, porque as sombras entre os dedos
// (MAO) e a luz perto da pílula (SALA.maos) só tiram. Foram medidos com as luzes das pranchas, antes da
// luz do alto: os ganhos dela (SALA.rosto.ganho e SALA.maos.ganho) vão por cima.
const GANHO = { cabeca: 0.496 / 0.62, maos: 0.46 / 0.753 };

// As luzes das pranchas (tools/gigante_poses.py), em coordenadas do site (o y para cima). As do rosto
// andam com ele: a de baixo vem da frente e de baixo, a de contorno de trás, da direita e de cima; as
// duas cedem enquanto a do alto acende (SALA.rosto: alto, baixo e contorno). As outras não andam: a da
// frente, nas mãos, vem de cima (o lugar está em SALA.maos.luz; aqui, para onde ela olha). As forças são
// relativas (o brilho é igualado depois); a de baixo e a de contorno guardam a proporção das de lá, 7,5 para 5.
// Lá eram placas (de 50 cm a de baixo, 40 a de contorno, 60 a da frente), que dão sombra macia; aqui
// cada placa é feita de quatro pontos nos cantos dela, virada para o que acende ("lado", em metros).
const LUZES = {
  baixo: { aoRosto: [0, -0.6, 0.5], forca: 1.0, lado: 0.5 },
  contorno: { aoRosto: [0.45, 0.45, -0.35], forca: 0.67, lado: 0.4 },
  frente: { mira: [0, -0.5, 0.5], forca: 1.0, lado: 0.6 },
};

// O meio da cabeça, no corpo do gigante parado (o mesmo ponto de tools/gigante_poses.py), e a medida
// dela: 23,5 cm de altura. O busto some numa elipse em volta desse ponto, logo abaixo do queixo.
const CABECA = { meio: [0, 0.0575, -0.055], alto: 0.235, some: [0.795, 0.885] };

// A medida nova. O tamanho e a altura entram com o recuo da cabeça (de 0 a 1): colada à câmera, no começo,
// nada muda, e a passagem da queda continua sem se ver. O abaixar do rosto é um gesto à parte, no relógio
// (VIDA.olhar, em render/pilulas/vida.js).
// - cabeca: quanto ela cresce, quanto sobe (m) e quanto abaixa o rosto (graus) quando está de pé;
// - pilula: o tamanho dela sobre o de antes (31 mm: maior que uma cápsula de verdade, e a mão parecia
//   pequena); menor, ela desce "pousa" vezes o raio que perdeu, para guardar a folga da palma;
// - larga: das telas mais largas que isto para cima, a altura do quadro não encolhe mais (o cabelo era
//   cortado no topo);
// - empe: o mesmo na tela em pé (o celular): lá a cabeça cabe maior, o campo abre "campo" vezes e cada
//   mão vai "dentro" metros para o meio, para as duas caberem inteiras. Entra aos poucos entre as duas
//   proporções de "aspecto", para girar ou esticar a janela não dar um salto.
const MEDIDA = {
  cabeca: { escala: 1.2, sobe: -0.012, abaixa: 6 },
  pilula: 0.62,
  pousa: 0.9,
  larga: 16 / 9,
  empe: { aspecto: [1, 0.7], escala: 1.4, sobe: 0.12, campo: 1.22, dentro: 0.034 },
};

// O desenho do rosto na medida nova. As sombras vêm assadas em cada ponto (_ao): no x, a que o rosto faz
// em si mesmo; no y, o quanto uma luz do alto chega ali.
// - dobra: as linhas sobem em arco, este tanto de pontos por metro de profundidade a partir do meio da
//   cabeça (antes desciam com ela, e o rosto parecia uma placa);
// - sombra: a força, o piso e a curva da sombra assada;
// - queixo: da boca ("de", em metros do meio da cabeça, na medida de antes) para baixo, onde a luz do
//   alto não chega, o pescoço escurece e some: o maxilar volta a ter contorno.
const ROSTO = {
  dobra: 150,
  sombra: { forca: 0.6, piso: 0.4, curva: 1.3, ganho: 1.12 },
  queixo: { de: -0.122, borda: 0.014, luz: 1.7, escurece: 0.93, some: [0.45, 0.95] },
};

// O desenho das mãos na medida nova.
// - sombra: a que os dedos fazem entre si, assada em quatro aberturas;
// - vincos: o mapa das linhas da palma e das juntas (o vermelho, os vincos finos; o verde, as covas
//   largas), que escurecem e abaixam um pouco as linhas da varredura.
// A queda da luz em volta da pílula e o escuro do pulso são da luz do alto (SALA.maos).
const MAO = {
  sombra: { forca: 0.65, curva: 1.5, ganho: 1.12 },
  vincos: { fino: 0.5, largo: 0.9, escurece: 0.25, abaixa: 1 },
};

// A TV da casa realça as beiradas, e em volta das mãos isso virava um contorno preto: aqui ela realça
// menos (pos/cadeia.js, FITA.nitidez, é 1,2). Entra com a cor da seção (heranca, no fim do arquivo).
const NITIDEZ = 0.35;

// A brasa (pranchas_folha.py, so_a_brasa e prancha; gigante_folha.py, compor; gigante_poses.py,
// l_brasa). As medidas de lá são pontos de um quadro de 1080, com a cabeça baixa; aqui também: as
// distâncias da brasa se medem na tela, em pontos do quadro do Blender, e encolhem na medida em que a
// cabeça se afasta (o "brasa_escala" de lá: a altura da cabeça na tela sobre a do começo).
// - adiante: a brasa fica 4,5 cm adiante da lente, para o lado da câmera;
// - bolhas: o ponto e o brilho em volta dele, (raio em pontos, força);
// - clareia e ganho: o tempo em que a lente aparece e a brasa clareia (de 1 a 1,35 vezes), em segundos
//   do clipe;
//   Ela segue a lente enquanto a cabeça anda (de 2,3 a 5,5 s do clipe, CABECA_ANDA, medida no site em
//   2026-12-21) e apaga enquanto ele abaixa o rosto (o tempo está em VIDA.olhar.apaga, em
//   render/pilulas/vida.js);
// - rosto: o quanto ela acende o rosto (quase nada: aceso, ele parecia sorrir); raio: o que ela alcança
//   na tela, em pontos;
// - especular: o reflexo dela nos óculos é discreto (lá, 30% do especular da luz);
// - aspera: lá a brasa era uma esfera de 6 mm, não um ponto, e o reflexo dela nos óculos se espalhava;
//   aqui, a aspereza deles sobe na medida dela (a 5 a 8 cm, uma esfera de 6 mm alarga o brilho como uma
//   aspereza de uns 0,22 na lente e 0,33 na armação);
// - forca: a força da luz dela (relativa: o ganho iguala), e luz, o ganho que leva a 0,62 o ponto 99,5%
//   mais claro dos óculos: medido no site em 2026-12-21 com ajustar({ ver: 'brasa' }), sem o brilho, a
//   cor e a TV, ele estava em 0,1412 aos 1 s.
const BRASA = {
  adiante: 0.045,
  bolhas: [
    [11, 1.9],
    [48, 0.36],
    [210, 0.06],
  ],
  clareia: [0.6, 1.5],
  ganho: 1.35,
  rosto: 0.16,
  raio: { rosto: 190, presenca: 260, oculos: 430 },
  especular: 0.3,
  aspera: { lente: 0.22, armacao: 0.33 },
  forca: 0.006,
  luz: 0.62 / 0.1412,
};

// O tempo da entrada, desde que o gatilho a começa (data/secoes.js, PASSAGEM_PARA_AS_PILULAS). A brasa
// da queda acalma até OLHO, com a frase do fim ainda na tela; em OLHO os óculos começam a acender,
// no instante BRASA.clareia[0] do clipe: o clipe anda ATRASO segundos atrás do relógio da entrada. A
// cabeça anda no clipe de CABECA_ANDA[0] a CABECA_ANDA[1]; a imagem volta ao meio nesse tempo.
const OLHO = PASSAGEM_PARA_AS_PILULAS.olho - PASSAGEM_PARA_AS_PILULAS.entra;
const ATRASO = OLHO - BRASA.clareia[0];
const CABECA_ANDA = [2.3, 5.5];

// A luz fria que revela o rosto (gigante_folha.py, cabeca_revela): nasce na lente e se espalha; para
// baixo a distância conta 1,7 vezes, e a boca fica por último. A revelação anda com a cabeça: 60% pelo
// recuo e 40% pela subida (o que melhor casa com as três pranchas do meio: lá, com 50% do recuo, 33%
// revelado; com 92% do recuo e 40% da subida, 66%; com tudo, 100%). Metade da parte do recuo segue o
// tamanho dele na tela (VIDA.revela.tela), e o rosto se revela um pouco antes do que lá. A luz fria chega aos poucos
// (revelação^1,2) e os óculos só brilham nela no fim do giro da cabeça (de 75% a 100% dele).
const REVELA = { recuo: 0.6, subida: 0.4, abaixo: 1.7, especular: [0.75, 1.0] };

// A luz das pílulas na mão (pranchas_folha.py, do_modelo e aprovada; gigante_folha.py, compor):
// - dentro: com a mão fechada, um rubor de 20 mm de raio (lá, 70 pontos) em volta da pílula atravessa
//   os dedos; com o punho em pé, 35% dele. Lá ele sumia até a mão abrir 50%, e o halo só vinha com a
//   pílula à vista: nas pranchas paradas não se via, mas no filme a cor da mão caía a menos de um
//   décimo no meio da abertura e voltava (2026-12-21). Aqui ele some cruzado com o halo (os
//   tempos dos dois estão em VIDA.cor, render/pilulas/vida.js), e a luz não apaga enquanto a mão abre;
// - luz: a luz da pílula (lá, um ponto de 12 mm de raio) acende os dedos e a palma que olham para ela.
//   Lá o ganho levava o ponto 99,5% mais claro dela, com a mão abrindo a 45%, a 0,36 (aqui, aos 10,4 s,
//   esse ponto estava em 1.020, sem ganho: ajustar({ ver: 'pilula' })). Só que lá os dedos faziam
//   sombra uns nos outros, e aqui a luz não faz sombra: com aquele ganho, a mão da oferta saía com o
//   dobro da cor da prancha. Medido em 2026-12-21: o halo sozinho já dá a cor da prancha da oferta, e a
//   luz que casa o resto é 15% daquela (0,10 a 0,20 vezes, nas duas mãos);
// - halo: em volta da pílula à vista, as linhas da mão tingem; o perfil foi medido na prancha da oferta
//   (duas gaussianas pela distância ao eixo da pílula na tela, em mm). Lá ele saía da parte da pílula
//   que se via, e com a mão abrindo a 45% só se viam pedaços dela entre os dedos: aqui ele cresce com a
//   abertura (VIDA.cor);
// - sombra: a pílula escurece a palma logo abaixo dela (5,3 mm para baixo na tela), até a metade, de
//   30% a 60% da abertura;
// - cede: perto da pílula, a luz fria da mão cede um quarto: a dona da luz ali é ela;
// - junta: a luz de cima, que o gel junta (gel.js), cai na palma do outro lado da pílula, num traço curto. "longe" e
//   "sobe" contam em raios e em alturas do repouso: quanto mais alto ela paira, mais longe ele cai, mais largo e mais
//   fraco; "aparece", com a abertura da mão;
// - abrindo: o brilho da mão sobe de 0,46 a 0,60 com a abertura.
const PILULA = {
  dentro: { raio: 0.02, em_pe: 0.35, forca: 0.9 },
  luz: { raio: 0.012, ganho: (0.36 / 1020) * 0.15 },
  halo: { gaussianas: [
    [0.389, 7.45],
    [0.383, 20.06],
  ] },
  cede: { raio: 0.014, quanto: 0.25 },
  junta: { forca: 1.7, longe: 1.5, raio: 0.0011, sobe: [0.3, 1], aparece: [0.6, 0.9] },
  sombra: { abaixo: 0.0053, forca: 0.5, aparece: [0.3, 0.6] },
  abrindo: (0.6 - 0.46) / 0.46,
};

// A profundidade das linhas, como lá: no rosto, de "perto" a "longe" (em metros, ao longo do olhar)
// as linhas descem de 34 pontos a zero; a faixa acompanha a cabeça, da cabeça baixa (colada à câmera)
// até ela de pé. Nas mãos, a faixa da cena de pé.
const PROFUNDIDADE = { baixa: [0.04, 0.6], de_pe: [0.25, 1.35], maos: [0.25, 1.35] };

// A névoa das pranchas: o punho escurece entre 74 e 47 cm da câmera, medidos ao longo do olhar até o
// meio dele, e não se desenha além disso; a pílula vai junto.
const NEVOA = { fechada: 0.74, limpa: 0.47, some: 0.002 };

// Os instantes da entrada que servem de régua: os punhos parados em pé, antes de tombar (o tombo é
// medido a partir daí). E o tombo, em graus, em que o fundo da palma já se perdeu.
const EM_PE = 7.2;
const TOMBADA = 78;

// O que o modo de medida (?debug, ajustar({ ver })) mostra.
const VER = { varredura: 0, cinza: 1, brasa: 2, pilula: 3 };

const degrau = (a, b, x) => {
  const q = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};

const pelaPeca = (modelo, nome) => modelo.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(nome));

const malhasDe = (peca) => {
  const malhas = [];
  peca.traverse((objeto) => {
    if (objeto.isMesh) malhas.push(objeto);
  });
  return malhas;
};

// O material de uma parte, com a cor, a aspereza, o metal e o verniz do arquivo.
function copiarMaterial(original) {
  const material = new THREE.MeshPhysicalNodeMaterial();
  material.color.copy(original.color);
  material.roughness = original.roughness;
  material.metalness = original.metalness;
  material.clearcoat = original.clearcoat ?? 0;
  material.clearcoatRoughness = original.clearcoatRoughness ?? 0;
  return material;
}

// As normais da mão, refeitas da forma de cada alvo (o arquivo não as traz: tools/gerar_gigante.mjs). Os
// pontos que a costura da textura repete contam como um só, para ela não aparecer na luz.
function refazerNormais(geometria) {
  const { position } = geometria.attributes;
  const indices = geometria.index.array;
  const total = position.count;
  const mesmo = new Int32Array(total);
  const vistos = new Map();
  for (let i = 0; i < total; i += 1) {
    const chave = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    if (!vistos.has(chave)) vistos.set(chave, i);
    mesmo[i] = vistos.get(chave);
  }
  const lugares = new Float32Array(total * 3);
  const normaisDe = (alvo) => {
    for (let i = 0; i < total; i += 1) {
      lugares[i * 3] = position.getX(i) + (alvo ? alvo.getX(i) : 0);
      lugares[i * 3 + 1] = position.getY(i) + (alvo ? alvo.getY(i) : 0);
      lugares[i * 3 + 2] = position.getZ(i) + (alvo ? alvo.getZ(i) : 0);
    }
    const soma = new Float32Array(total * 3);
    for (let k = 0; k < indices.length; k += 3) {
      const [a, b, c] = [indices[k] * 3, indices[k + 1] * 3, indices[k + 2] * 3];
      const [ux, uy, uz] = [lugares[b] - lugares[a], lugares[b + 1] - lugares[a + 1], lugares[b + 2] - lugares[a + 2]];
      const [vx, vy, vz] = [lugares[c] - lugares[a], lugares[c + 1] - lugares[a + 1], lugares[c + 2] - lugares[a + 2]];
      const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let q = 0; q < 3; q += 1) {
        const m = mesmo[indices[k + q]] * 3;
        soma[m] += x;
        soma[m + 1] += y;
        soma[m + 2] += z;
      }
    }
    const normais = new Float32Array(total * 3);
    for (let i = 0; i < total; i += 1) {
      const m = mesmo[i] * 3;
      const tamanho = Math.hypot(soma[m], soma[m + 1], soma[m + 2]) || 1;
      for (let q = 0; q < 3; q += 1) normais[i * 3 + q] = soma[m + q] / tamanho;
    }
    return normais;
  };
  const base = normaisDe(null);
  geometria.setAttribute('normal', new THREE.BufferAttribute(base, 3));
  // Os alvos somam à forma de base: a normal de cada um é a diferença.
  geometria.morphAttributes.normal = geometria.morphAttributes.position.map((alvo) => {
    const normais = normaisDe(alvo);
    for (let i = 0; i < normais.length; i += 1) normais[i] -= base[i];
    return new THREE.BufferAttribute(normais, 3);
  });
}

const ehDosOculos = (material) => /armacao|lente/.test(material.name ?? '');

export function criarPilulas({ recursos }) {
  const cena = new THREE.Scene();
  // (O fundo de verdade é a sala, abaixo; este só aparece se o gigante não chegar.)
  cena.background = new THREE.Color().setRGB(...VAZIO, THREE.SRGBColorSpace);
  const camera = criarCamera();
  const modelo = recursos['pilulas-gigante'];
  if (!modelo) {
    console.warn('[pilulas] sem o gigante (public/pilulas/gigante.glb): a cena fica no escuro');
    return { cena, camera, posicionar() {}, atualizar() {} };
  }

  const gigante = modelo.scene;
  cena.add(gigante);
  const osso = pelaPeca(gigante, 'Cabeca_osso');
  // A cabeça cresce, sobe e abaixa em volta do meio dela, por fora do movimento do Blender (MEDIDA).
  const medidaDaCabeca = new THREE.Group();
  medidaDaCabeca.matrixAutoUpdate = false;
  osso.parent.add(medidaDaCabeca);
  medidaDaCabeca.add(osso);
  // As duas mãos são a mesma malha (a esquerda, espelhada): as normais se refazem uma vez.
  refazerNormais(malhasDe(pelaPeca(gigante, 'Punho.R'))[0].geometry);
  const vincos = new THREE.Texture(recursos['pilulas-vincos']);
  vincos.flipY = false;
  vincos.minFilter = THREE.LinearMipmapLinearFilter;
  vincos.generateMipmaps = true;
  vincos.anisotropy = 8;
  if (APARELHO.leve) vincos.format = THREE.RGFormat; // (só o vermelho e o verde se leem)
  vincos.needsUpdate = true;
  soltarDepoisDeSubir(vincos);

  // As luzes. Cada uma só acende a parte dela (lightsNode, no material).
  const luz = (forca) => new THREE.PointLight(0xffffff, forca, 0, 2);
  // Uma placa: quatro pontos nos cantos de um quadrado de "lado" metros em volta de "onde", de frente
  // para "alvo". Num aparelho leve, as da cabeça têm um só, no meio, com a luz que os quatro somam no alvo: são três
  // placas, e cada ponto se calcula de novo em cada pixel dela.
  const placa = ({ forca, lado }, umSo = APARELHO.leve) => {
    const pontos = (umSo ? [0] : [0, 1, 2, 3]).map(() => luz(forca / 4));
    let cada = 1 / pontos.length;
    const olhar = new THREE.Vector3();
    const eixoA = new THREE.Vector3();
    const eixoB = new THREE.Vector3();
    const acima = new THREE.Vector3(0, 1, 0);
    return {
      pontos,
      por(onde, alvo) {
        olhar.subVectors(alvo, onde);
        if (pontos.length === 1) {
          const longe = olhar.lengthSq();
          cada = longe / (longe + 2 * (0.35 * lado) ** 2);
          pontos[0].position.copy(onde);
          return;
        }
        olhar.normalize();
        eixoA.crossVectors(olhar, acima).normalize();
        eixoB.crossVectors(eixoA, olhar);
        pontos.forEach((ponto, i) => {
          ponto.position.copy(onde).addScaledVector(eixoA, (i % 2 ? 0.5 : -0.5) * lado * 0.7).addScaledVector(eixoB, (i < 2 ? 0.5 : -0.5) * lado * 0.7);
        });
      },
      acender(quanto) {
        for (const ponto of pontos) ponto.intensity = quanto * cada;
      },
    };
  };
  const baixo = placa(LUZES.baixo);
  const contorno = placa(LUZES.contorno);
  const frente = placa(LUZES.frente, false);
  const doAlto = placa(SALA.rosto.alto);
  frente.por(new THREE.Vector3().fromArray(SALA.maos.luz), new THREE.Vector3().fromArray(LUZES.frente.mira));
  const daBrasa = luz(BRASA.forca);
  cena.add(...baixo.pontos, ...contorno.pontos, ...frente.pontos, ...doAlto.pontos, daBrasa);

  // A câmera do Blender (o lugar e o giro; a lente está em "posicionar", abaixo).
  const doBlender = modelo.cameras[0];
  gigante.updateMatrixWorld(true);
  const lugarDaCamera = new THREE.Vector3();
  const giroDaCamera = new THREE.Quaternion();
  doBlender.matrixWorld.decompose(lugarDaCamera, giroDaCamera, new THREE.Vector3());
  const frenteDaCamera = new THREE.Vector3(0, 0, -1).applyQuaternion(giroDaCamera);
  const cimaDaCamera = new THREE.Vector3(0, 1, 0).applyQuaternion(giroDaCamera);
  const direitaDaCamera = new THREE.Vector3(1, 0, 0).applyQuaternion(giroDaCamera);
  // O palco: a câmera do Blender, que mede a história (o recuo da cabeça e a névoa das mãos) mesmo
  // quando o ?debug põe outra câmera para olhar (ajustar({ camera })). Sem ela, as duas são a mesma.
  const lugarDoPalco = lugarDaCamera.clone();
  const giroDoPalco = giroDaCamera.clone();
  const frenteDoPalco = frenteDaCamera.clone();
  let cameraDeTeste = null;

  // Os números que mudam a cada quadro.
  const u = {
    periodo: uniform(1), // a distância entre duas linhas, em tangente do olhar
    meio: uniform(new THREE.Vector3()), // o meio da cabeça, no mundo
    direita: uniform(new THREE.Vector3(1, 0, 0)), // os eixos da cabeça, no mundo
    cima: uniform(new THREE.Vector3(0, 1, 0)),
    perto: uniform(PROFUNDIDADE.de_pe[0]),
    longe: uniform(PROFUNDIDADE.de_pe[1]),
    maosPerto: uniform(PROFUNDIDADE.maos[0]), // a faixa da profundidade das mãos (muda só com outra câmera)
    maosLonge: uniform(PROFUNDIDADE.maos[1]),
    direitaDaTela: uniform(direitaDaCamera.clone()),
    cimaDaTela: uniform(cimaDaCamera.clone()), // o "para cima" da imagem, no mundo
    ganhoCabeca: uniform(GANHO.cabeca),
    cedeORosto: uniform(1), // o brilho do rosto enquanto as mãos agem (1 é o de sempre)
    ganhoMaos: uniform(GANHO.maos),
    // a luz da história
    lente: uniform(new THREE.Vector3()), // o meio da lente direita dele, no mundo
    brasa: uniform(new THREE.Vector3()), // a brasa, no mundo
    brasaNaTela: uniform(new THREE.Vector2()), // a brasa na tela (em tangente do olhar)
    escala: uniform(1), // a altura da cabeça na tela, sobre a do começo
    tamanho: uniform(1), // o quanto a cabeça cresceu (MEDIDA)
    encara: uniform(0), // o quanto as linhas do rosto já sobem em arco (0 a 1, com o recuo)
    fundoDoRosto: uniform(1), // a distância do meio da cabeça, ao longo do olhar
    olho: uniform(0), // a lente aparecendo (0 a 1)
    ganhoDaBrasa: uniform(1), // o quanto a brasa clareia (1 a 1,35)
    acesa: uniform(1), // o quanto da brasa resta (1 a 0)
    ganhoLuzDaBrasa: uniform(BRASA.luz),
    revela: uniform(0), // a revelação do rosto (0 a 1)
    fria: uniform(0), // a luz fria no rosto (0 a 1)
    brilhoDosOculos: uniform(0), // os óculos na luz fria (0 a 1)
    ganhoLuzDaPilula: uniform(PILULA.luz.ganho),
    ver: uniform(VER.varredura), // ?debug: o que se mede (VER)
    // a brasa da queda, no começo (brasaDoFim, em scenes/queda.js)
    vazio: uniform(new THREE.Vector3(...VAZIO)), // o vazio das pranchas, em gama; no começo, o preto da queda
    daQueda: uniform(0), // o quanto a brasa ainda é a da queda (1 a 0)
    corDaQueda: uniform(new THREE.Vector3()), // a cor dela, em luz linear, com a vida
    raioDaQueda: uniform(1), // o raio dela, nos pontos do quadro da brasa
    // a luz que vem de muito alto (render/pilulas/sala.js)
    sala: uniform(0), // o quanto a sala já acendeu (0 a 1, com o recuo da cabeça)
    tela: uniform(new THREE.Vector2(16 / 9, 1)), // meia tela, em alturas do quadro do Blender
  };
  const cor = (rgb) => vec3(...rgb);
  const vendo = (modo) => u.ver.equal(modo);

  // O brilho de um ponto na tela das pranchas (em gama), da luz que o material recebeu: de 0 a 1, e,
  // para medir, sem teto.
  // ("mais" é luz que se soma à dele, antes da gama.)
  const brilhoCru = (mais = 0) => clamp(luminance(clamp(sRGBTransferOETF(output.rgb.add(mais)), 0, 1)), 0, 1);
  const brilhoSemTeto = () => luminance(sRGBTransferOETF(max(output.rgb, 0)));

  // A conta da varredura (gigante_folha.py, varredura), para um ponto com o brilho "cinza", a
  // profundidade "relevo" (de 0 a 1, 1 = perto) e a presença (o quanto a parte está ali): o quanto de
  // linha há naquele ponto, de 0 a 1.
  const corridaDasLinhas = (relevo) => positionView.y.div(positionView.z).div(u.periodo).sub(relevo.mul(VARREDURA.sobe / VARREDURA.passo));
  const linhaDaVarredura = (cinza, relevo, presenca) => {
    const corrida = corridaDasLinhas(relevo);
    const fase = fract(corrida);
    const meia = pow(clamp(cinza.mul(1.7), 0, 1), 0.8).mul(0.46);
    // A borda da linha suavizada em um ponto da imagem, como lá (fwidth: quantas linhas cabem num ponto).
    const linha = clamp(meia.sub(abs(fase.sub(0.5))).div(max(fwidth(corrida), 1e-4)).add(0.5), 0, 1);
    return linha.mul(clamp(cinza.mul(1.35), 0, 1).mul(0.78).add(0.22)).mul(step(0.006, cinza)).mul(presenca);
  };
  const naTela = (rgb) => vec4(sRGBTransferEOTF(min(rgb, 1)), 1);
  // O ponto da tela, em alturas do quadro do Blender (o "p" de render/pilulas/sala.js e ar.js).
  const pontoDaTela = () => positionView.xy.div(positionView.z.negate()).div(u.periodo.mul(VARREDURA.altura / VARREDURA.passo / 2));
  // A sala atrás de um ponto (em gama): o vazio mais o resto de luz do alto, com o ar. O fundo e o que está
  // entre as linhas do gigante fazem a mesma conta, e o que some, some sem emenda.
  const salaAqui = () => {
    const p = pontoDaTela();
    const t = p.div(u.tela);
    return u.vazio.add(luzDaSala(p, t).mul(arNoFundo(p)).mul(restaDaLuz(t, 'sala')).mul(u.sala));
  };
  cena.backgroundNode = Fn(() => naTela(salaAqui()))();
  // A média de uma linha e do vão dela: o mesmo tanto de luz, sem o risco.
  const mediaDaLinha = (cinza, presenca) =>
    pow(clamp(cinza.mul(1.7), 0, 1), 0.8).mul(0.92).mul(clamp(cinza.mul(1.35), 0, 1).mul(0.78).add(0.22)).mul(presenca);
  const relevoEntre = (perto, longe) => clamp(longe.sub(positionView.z.negate()).div(longe.sub(perto)), 0, 1);
  // O vão entre duas linhas, de 0 a 1 (gigante_folha.py, pilulas_linhas: onde a fase passa de 0,31 do
  // meio), com a borda suavizada em um ponto da imagem.
  const vaoEntreLinhas = (relevo) => {
    const corrida = corridaDasLinhas(relevo);
    const meioPonto = max(fwidth(corrida), 1e-4).mul(0.5);
    return smoothstep(float(0.31).sub(meioPonto), float(0.31).add(meioPonto), abs(fract(corrida).sub(0.5)));
  };
  const paraMedir = (brilho, parte) => vec4(sRGBTransferEOTF(vec3(brilho, parte, 0)), 1);
  // Uma bolha das pranchas (exp(−d²/r²)). Nas mãos, a distância se mede no plano de frente para o
  // olhar, em metros; na brasa, na tela, em pontos do quadro do Blender (aquiNaTela), com o raio
  // encolhendo com a cabeça.
  const bolha = (d, raio) => exp(d.mul(d).div(raio * raio).negate());
  const naTelaLonge = (d, olhar) => length(cross(d, olhar));
  const pontosDaBrasa = () => length(positionView.xy.div(positionView.z.negate()).sub(u.brasaNaTela)).div(u.periodo.div(VARREDURA.passo));
  const bolhaDaBrasa = (pontos, raio) => {
    const q = pontos.div(u.escala.mul(raio));
    return exp(q.mul(q).negate());
  };

  // O rosto (a pele, o cabelo e os óculos). O busto some logo abaixo do queixo: numa elipse em volta do
  // meio da cabeça, nos eixos dela; acima do meio, nada some. Onde sumiu, nem se desenha: o que passa
  // atrás dele (os punhos subindo) continua à vista, como nas pranchas.
  const noRosto = (() => {
    const d = positionWorld.sub(u.meio);
    const ao_lado = dot(d, u.direita).div(u.tamanho.mul(CABECA.alto * 0.64));
    const acima = dot(d, u.cima);
    const em_volta = length(vec2(ao_lado, acima.div(u.tamanho.mul(CABECA.alto * 0.93))));
    return select(acima.greaterThan(0), float(1), float(1).sub(smoothstep(CABECA.some[0], CABECA.some[1], em_volta)));
  })();
  // A luz fria nasce na lente e se espalha: o quanto dela já chegou a este ponto.
  const revelado = (() => {
    const d = positionWorld.sub(u.lente);
    const ao_lado = dot(d, u.direita);
    const acima = dot(d, u.cima);
    const longe = length(vec2(ao_lado, acima.mul(select(acima.lessThan(0), float(REVELA.abaixo), float(1))))).div(u.tamanho.mul(CABECA.alto));
    const ate = u.revela.mul(1.95);
    return float(1).sub(smoothstep(ate.sub(0.55), ate, longe));
  })();
  // As linhas do rosto: no começo descem com a profundidade, como as das mãos; com o recuo, sobem em
  // arco em volta do meio da cabeça (ROSTO.dobra). "presenca": onde o rosto some, a linha volta à régua.
  const relevoDoRosto = (presenca) => {
    const reto = relevoEntre(u.perto, u.longe).mul(presenca);
    const noMeio = clamp(u.longe.sub(u.fundoDoRosto).div(u.longe.sub(u.perto)), 0, 1);
    const emArco = noMeio.sub(u.fundoDoRosto.add(positionView.z).mul(ROSTO.dobra / VARREDURA.sobe));
    return mix(reto, emArco, u.encara);
  };
  // As sombras assadas do rosto: quanto resta do brilho, e o quanto o pescoço some debaixo do queixo.
  const sombraDoRosto = () => {
    const assada = attribute('_ao', 'vec4');
    const { forca, piso, curva, ganho } = ROSTO.sombra;
    const propria = mix(float(1), pow(clamp(assada.x.mul(ganho), 0, 1), curva).mul(1 - piso).add(piso), forca);
    const { de, borda, luz: doAlto, escurece, some } = ROSTO.queixo;
    const altura = dot(positionWorld.sub(u.meio), u.cima).div(u.tamanho);
    const embaixo = float(1).sub(smoothstep(de - borda, de, altura));
    const pescoco = embaixo.mul(float(1).sub(clamp(assada.y.mul(doAlto), 0, 1)));
    return { brilho: propria.mul(float(1).sub(pescoco.mul(escurece))), resta: float(1).sub(smoothstep(some[0], some[1], pescoco)) };
  };
  // O quanto resta de um ponto da cabeça atrás do ar (render/pilulas/ar.js). O ar vem com a sala.
  const restaNoAr = ({ oculos, lente }) => {
    const doMeio = positionWorld.sub(u.meio).div(u.tamanho.mul(CABECA.alto));
    const lado = dot(doMeio, u.direita);
    const acima = dot(doMeio, u.cima);
    const atras = positionView.z.negate().sub(u.fundoDoRosto).div(u.tamanho);
    const parte = lente ? 'lente' : oculos ? 'armacao' : null;
    return float(1).sub(veuDoAr(pontoDaTela(), { atras, lado, acima, naBoca: emVoltaDaBoca(lado, acima), parte }).mul(u.sala));
  };
  const doRosto = (original) => {
    const material = copiarMaterial(original);
    const oculos = ehDosOculos(original);
    const cabelo = /cabelo/.test(original.name ?? '');
    const lente = /lente/.test(original.name ?? '');
    material.lightsNode = lights([...baixo.pontos, ...contorno.pontos, ...doAlto.pontos]);
    material.maskNode = noRosto.greaterThan(0.002);
    material.outputNode = Fn(() => {
      const cru = brilhoCru();
      const sombra = oculos ? { brilho: u.brilhoDosOculos, resta: float(1) } : sombraDoRosto();
      // A luz do alto: o que ela pega do rosto, e o que a distância come (render/pilulas/sala.js).
      const R = SALA.rosto;
      const doMeio = positionWorld.sub(u.meio).div(u.tamanho.mul(CABECA.alto));
      const aoLado = dot(doMeio, u.direita);
      const acima = dot(doMeio, u.cima);
      const pega = focoDoRosto(aoLado, acima, { pele: !oculos && !cabelo }).mul(oculos ? 1 : sombraDoAlto(attribute('_ao', 'vec4').y, aoLado, acima));
      const atras = positionView.z.negate().sub(u.fundoDoRosto);
      const perde = smoothstep(R.perde.de, R.perde.ate, atras).mul(R.perde.quanto);
      const daSala = mix(float(1), pega.mul(float(1).sub(perde)).mul(R.ganho * (cabelo ? R.cabelo : lente ? R.lente : oculos ? R.armacao : 1)), u.sala);
      const naTelaDeVerdade = pontoDaTela().div(u.tela);
      const luz = oculos && !lente ? restaNaArmacao(naTelaDeVerdade, aoLado, acima) : restaDaLuz(naTelaDeVerdade, lente ? 'lente' : 'rosto');
      const brilho = cru.mul(sombra.brilho).mul(u.ganhoCabeca).mul(u.cedeORosto).mul(noRosto).mul(revelado).mul(daSala);
      const presenca = noRosto.mul(sombra.resta);
      const linha = linhaDaVarredura(brilho, relevoDoRosto(noRosto), presenca);
      const valor = mix(linha, mediaDaLinha(brilho, presenca), u.sala.mul(R.linhas));
      const corpo = presenca.mul(float(1).sub(perde)).mul(revelado).mul(u.sala).mul(lente ? restaDoPreto(naTelaDeVerdade).mul(SALA.corpo.lente) : restaDoCorpo(naTelaDeVerdade, 'rosto').mul(SALA.corpo.rosto));
      const reflexoDela = lente ? reflexoNaLente(aoLado, acima).mul(u.sala).mul(u.brilhoDosOculos).mul(u.cedeORosto).mul(luz) : float(0);
      const resta = restaNoAr({ oculos, lente });
      const desenho = naTela(salaAqui().mul(float(1).sub(corpo.mul(resta))).add(cor(FRIO).mul(valor.mul(u.fria).mul(luz).add(reflexoDela)).mul(resta)));
      return select(vendo(VER.cinza), paraMedir(cru, 0.5), select(u.ver.greaterThan(1.5), vec4(0, 0, 0, 1), desenho));
    })();
    return material;
  };
  // A cabeça na luz da brasa: as mesmas malhas, desenhadas de novo por cima, somando a luz verde.
  const naBrasa = (original) => {
    const material = copiarMaterial(original);
    const oculos = ehDosOculos(original);
    const lente = /lente/.test(original.name ?? '');
    if (oculos) {
      const aspera = lente ? BRASA.aspera.lente : BRASA.aspera.armacao;
      material.roughness = Math.max(material.roughness, aspera);
      material.clearcoatRoughness = Math.max(material.clearcoatRoughness, aspera);
    }
    material.lightsNode = lights([daBrasa]);
    material.transparent = true;
    material.depthWrite = false;
    material.blending = THREE.AdditiveBlending;
    material.outputNode = Fn(() => {
      const longe = pontosDaBrasa();
      const cru = brilhoSemTeto().mul(oculos ? BRASA.especular : 1);
      const luzDela = min(cru.mul(u.ganhoLuzDaBrasa), 1);
      const brilho = oculos
        ? luzDela.mul(bolhaDaBrasa(longe, BRASA.raio.oculos).mul(0.98).add(0.02))
        : luzDela.mul(noRosto).mul(BRASA.rosto).mul(bolhaDaBrasa(longe, BRASA.raio.rosto));
      const presenca = oculos ? float(1) : noRosto.mul(bolhaDaBrasa(longe, BRASA.raio.presenca));
      const valor = linhaDaVarredura(brilho, relevoDoRosto(presenca), presenca);
      const verde = cor(VERDE).mul(0.85).add(0.15);
      const soma = sRGBTransferEOTF(min(u.vazio.add(verde.mul(valor).mul(restaNoAr({ oculos, lente }))), 1)).sub(sRGBTransferEOTF(u.vazio));
      const medida = vec4(sRGBTransferEOTF(vec3(cru.div(4), oculos ? 0.75 : 0.25, 0)), 1);
      return select(vendo(VER.brasa), medida, select(u.ver.greaterThan(0.5), vec4(0, 0, 0, 1), vec4(soma.mul(u.acesa).mul(u.olho).mul(restaDoCorpo(pontoDaTela().div(u.tela), 'rosto')), 1)));
    })();
    return material;
  };
  const fantasmas = [];
  for (const malha of malhasDe(osso)) {
    const original = malha.material;
    malha.material = doRosto(original);
    const fantasma = new THREE.Mesh(malha.geometry, naBrasa(original));
    fantasma.position.copy(malha.position);
    fantasma.quaternion.copy(malha.quaternion);
    fantasma.scale.copy(malha.scale);
    fantasma.renderOrder = 1;
    malha.parent.add(fantasma);
    fantasmas.push(fantasma);
  }

  // O meio da lente direita dele (a da brasa), no osso da cabeça.
  const lenteNoOsso = new THREE.Vector3();
  {
    const lente = pelaPeca(gigante, 'Oculos.03');
    const [malha] = malhasDe(lente);
    const pontos = malha.geometry.getAttribute('position');
    const ponto = new THREE.Vector3();
    for (let i = 0; i < pontos.count; i += 1) lenteNoOsso.add(ponto.fromBufferAttribute(pontos, i).applyMatrix4(malha.matrixWorld));
    lenteNoOsso.divideScalar(pontos.count).applyMatrix4(osso.matrixWorld.clone().invert());
  }

  // A brasa: um ponto verde e o brilho em volta, de frente para a câmera, somado por cima de tudo. O
  // quadro tem 1 m de lado, e a cada instante ganha o tamanho certo na tela ("ladoDaBrasa" pontos). No
  // começo ela é a da queda (scenes/queda.js, criarBrasa: um disco que some em (1 − r/R)³, na cor dela
  // em luz linear), e passa a esta enquanto os óculos acendem.
  const ladoDaBrasa = 2 * 2.2 * BRASA.bolhas[2][0];
  const brasa = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    (() => {
      const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
      material.outputNode = Fn(() => {
        const d = length(uv().sub(0.5)).mul(ladoDaBrasa);
        const forca = BRASA.bolhas.reduce((soma, [raio, peso]) => soma.add(bolha(d, raio).mul(peso)), float(0));
        const verde = cor(VERDE).mul(forca.mul(u.ganhoDaBrasa).mul(u.acesa));
        const soma = sRGBTransferEOTF(min(u.vazio.add(verde), 1)).sub(sRGBTransferEOTF(u.vazio));
        const daQueda = u.corDaQueda.mul(pow(clamp(float(1).sub(d.div(u.raioDaQueda)), 0, 1), 3));
        const brasaAgora = daQueda.mul(u.daQueda).add(soma.mul(float(1).sub(u.daQueda)));
        return select(u.ver.greaterThan(0.5), vec4(0, 0, 0, 1), vec4(brasaAgora, 1));
      })();
      return material;
    })(),
  );
  brasa.quaternion.copy(giroDaCamera);
  brasa.renderOrder = 2;
  cena.add(brasa);

  // Cada lado: o punho (a malha é filha do nó animado, por causa da compressão), a pílula e a linha.
  // O pulso some no escuro (SALA.maos.pulso): ao longo da mão, do fim dela (o corte, logo depois do pulso)
  // para os dedos.
  // O eixo da mão vai da origem do punho (no pulso) ao meio do punho fechado.
  const lados = ['R', 'L'].map((lado) => {
    const punho = pelaPeca(gigante, `Punho.${lado}`);
    const capsula = pelaPeca(gigante, `Capsula.${lado}`);
    const risco = pelaPeca(gigante, `Risco.${lado}`);
    const [malha] = malhasDe(punho);
    const daLinha = malhasDe(risco);
    const doCorpo = malhasDe(capsula).filter((objeto) => !daLinha.includes(objeto));
    const tom = lado === 'R' ? VERMELHA : AZUL; // a mão direita dele, à esquerda na tela, leva a vermelha

    punho.updateMatrixWorld(true);
    const daMalhaAoPunho = new THREE.Matrix4().copy(punho.matrixWorld).invert().multiply(malha.matrixWorld);
    const pontos = malha.geometry.getAttribute('position');
    const ponto = new THREE.Vector3();
    const meio = new THREE.Vector3();
    for (let i = 0; i < pontos.count; i += 1) meio.add(ponto.fromBufferAttribute(pontos, i).applyMatrix4(daMalhaAoPunho));
    meio.divideScalar(pontos.count);
    const eixoNoPunho = meio.clone().normalize();
    let fundo = Infinity;
    for (let i = 0; i < pontos.count; i += 1) fundo = Math.min(fundo, ponto.fromBufferAttribute(pontos, i).applyMatrix4(daMalhaAoPunho).dot(eixoNoPunho));

    // A pílula do Blender é o molde: dá a grossura aqui, e o lugar e o eixo à cápsula, abaixo. Não se
    // desenha.
    const corpo = doCorpo[0];
    corpo.geometry.computeBoundingBox();
    const medidas = corpo.geometry.boundingBox.getSize(new THREE.Vector3());
    const finos = [medidas.x, medidas.y, medidas.z].sort((a, b) => a - b).slice(0, 2);
    // (A malha está em coordenadas comprimidas: o raio, em metros, sai pela escala dela no mundo.)
    corpo.updateMatrixWorld(true);
    const raioInteiro = (Math.min(...finos) / 2) * corpo.matrixWorld.getMaxScaleOnAxis();
    const raioDaPilula = raioInteiro * MEDIDA.pilula;
    // Por fora do movimento do Blender: a mão, que na tela em pé vem para o meio, e a pílula menor.
    const lugarDaMao = new THREE.Group();
    punho.parent.add(lugarDaMao);
    const lugarDaPilula = new THREE.Group();
    lugarDaPilula.position.y = -(1 - MEDIDA.pilula) * raioInteiro * MEDIDA.pousa;
    lugarDaMao.add(punho, lugarDaPilula);
    lugarDaPilula.add(capsula);
    capsula.scale.setScalar(MEDIDA.pilula);

    const deste = {
      pulso: uniform(new THREE.Vector3()),
      eixo: uniform(new THREE.Vector3()),
      fundo: uniform(fundo),
      limpa: uniform(1),
      pilula: uniform(new THREE.Vector3()), // o meio da pílula, no mundo
      nucleo: uniform(new THREE.Vector3()), // meio núcleo da pílula, no plano da tela, no mundo
      olhar: uniform(new THREE.Vector3(0, 0, -1)), // da câmera para a pílula
      abertura: uniform(0), // a mão abrindo (0 a 1)
      recolhe: uniform(0), // a luz se juntando em volta da pílula, com a abertura (0 a 1)
      tomba: uniform(0), // o fundo da palma se perdendo, com o tombo (0 a 1)
      vira: uniform(0), // a virada macia da luz nas costas da mão (SALA.maos.vira)
      dentro: uniform(0), // o rubor da mão fechada
      halo: uniform(0), // o halo da pílula à vista
      sombra: uniform(0), // a sombra da pílula na palma
      altura: uniform(1), // a altura dela sobre a palma (1 é a do repouso)
      acesa: uniform(1), // o quanto dela resta aceso (cai na saída e na volta; na escolha, cai na outra mão e passa de 1 no clique)
      alcance: uniform(1), // o inverso de quanto a cor dela se alarga na mão (escolha.js)
      cede: uniform(PILULA.cede.quanto), // o quanto o cinza cede debaixo dela
      frio: uniform(1), // o quanto resta do cinza da mão
      troca: uniform(0), // o quanto a cor dela na palma toma o lugar do cinza (sem isso, as pontas saem rosadas)
      fresta: uniform(0), // a luz dela vazando por entre os dedos fechados
      cedeDentro: uniform(0), // o quanto o cinza cede à cor presa na mão fechada (sem isso, o vermelho sai rosado)
      junta: uniform(new THREE.Vector3(PILULA.junta.forca, PILULA.junta.longe, PILULA.junta.raio)), // a luz que ela junta na palma
      saiu: uniform(new THREE.Vector3()), // o quanto ela saiu do lugar da espera, no mundo: a cor e a sombra ficam na palma
      acima: uniform(0), // e a altura que isso soma à do repouso
      meia: uniform(1), // meia pílula, em metros
      some: uniform(-1), // o escuro que passa por ela no fim, de um lado ao outro (de -1 a 1)
      deOnde: uniform(1), // e de que lado ele vem
      naPalma: uniform(1), // e da cor dela na palma: ao apagar, sai antes da pílula; ao voltar, chega antes
    };
    // A distância de um ponto ao núcleo da pílula, na tela (no plano de frente para o olhar), em metros.
    const aoNucleo = (deslocado) => {
      const q0 = positionWorld.sub(deste.pilula).add(deslocado);
      const q = q0.sub(deste.olhar.mul(dot(q0, deste.olhar)));
      const t = clamp(dot(q, deste.nucleo).div(max(dot(deste.nucleo, deste.nucleo), 1e-10)), -1, 1);
      return length(q.sub(deste.nucleo.mul(t)));
    };
    const cimaNaTela = u.cimaDaTela;

    const mao = copiarMaterial(malha.material);
    mao.lightsNode = lights(frente.pontos);
    const claraDaMao = malha.material.color.r * 0.2126 + malha.material.color.g * 0.7152 + malha.material.color.b * 0.0722;
    mao.outputNode = Fn(() => {
      const M = SALA.maos;
      // A virada macia: o que uma quina arredondada (uma parábola, de -macio a macio) dá a mais que o corte
      // seco da luz em zero, na mesma conta do material (a cor sobre π e a queda com a distância).
      const ateALuz = vec3(...M.luz).sub(positionWorld);
      const deFrente = dot(normalWorld, normalize(ateALuz));
      const quina = clamp(deFrente.add(M.vira.macio), 0, M.vira.macio * 2);
      const passaDaQuina = max(quina.mul(quina).div(M.vira.macio * 4).sub(max(deFrente, 0)), 0);
      const cru = brilhoCru(passaDaQuina.mul(deste.vira).mul((LUZES.frente.forca * claraDaMao) / Math.PI).div(dot(ateALuz, ateALuz)));
      const aoLongo = dot(positionWorld.sub(deste.pulso), deste.eixo).sub(deste.fundo);
      const noPulso = smoothstep(M.pulso[0], M.pulso[1], aoLongo);
      const abrindo = deste.abertura.mul(PILULA.abrindo).add(1);
      // A sombra entre os dedos, na abertura de agora (assada fechada, a um terço, a dois e aberta).
      const assada = attribute('_ao', 'vec4');
      const passo = deste.abertura.mul(3);
      const aberto = mix(mix(assada.x, assada.y, clamp(passo, 0, 1)), mix(assada.z, assada.w, clamp(passo.sub(2), 0, 1)), clamp(passo.sub(1), 0, 1));
      const sombraDosDedos = mix(float(1), pow(clamp(aberto.mul(MAO.sombra.ganho), 0, 1), MAO.sombra.curva), MAO.sombra.forca);
      // Os vincos da palma e das juntas.
      const marca = texture(vincos, uv());
      const vinco = float(1).sub(clamp(marca.r.mul(MAO.vincos.fino).add(marca.g.mul(MAO.vincos.largo)), 0, 0.95).mul(MAO.vincos.escurece));
      // Com a mão aberta, a luz mora em volta da pílula. O fundo da palma, longe de quem olha, já se perdeu
      // no tombo.
      const emVoltaDela = bolha(length(positionWorld.sub(deste.pilula)), M.raio).mul(1 - M.piso).add(M.piso);
      const aoFundo = cameraViewMatrix.mul(vec4(deste.pilula.sub(deste.saiu), 1)).z.sub(positionView.z);
      const longeDeQuemOlha = float(1).sub(smoothstep(M.some[0], M.some[1], aoFundo));
      const pertoDela = mix(float(1), longeDeQuemOlha, deste.tomba).mul(mix(float(1), emVoltaDela.mul(M.ganho * M.lados[lado]), deste.recolhe));
      const brilho = cru.mul(u.ganhoMaos).mul(abrindo).mul(sombraDosDedos).mul(vinco).mul(pertoDela);
      const cinza = min(brilho, 1).mul(noPulso.mul(0.95).add(0.05)).mul(deste.limpa);
      const presenca = pow(noPulso, 1.3).mul(deste.limpa);
      const relevo = relevoEntre(u.maosPerto, u.maosLonge).sub(marca.g.mul(MAO.vincos.abaixa / VARREDURA.sobe));
      const linha = linhaDaVarredura(cinza, relevo, presenca);
      // A luz fria cede perto da pílula.
      const presaNaMao = bolha(naTelaLonge(positionWorld.sub(deste.pilula), deste.olhar), PILULA.dentro.raio);
      const cede = float(1).sub(bolha(aoNucleo(deste.saiu).mul(deste.alcance), PILULA.cede.raio).mul(deste.cede).mul(deste.halo)).mul(deste.frio).mul(float(1).sub(presaNaMao.mul(deste.cedeDentro)));
      // A sombra da pílula na palma, logo abaixo dela na tela.
      const naSombra = float(1).sub(smoothstep(raioDaPilula - 0.002, deste.altura.add(deste.acima).mul(0.004).add(raioDaPilula), aoNucleo(cimaNaTela.mul(deste.altura.mul(PILULA.sombra.abaixo)).add(deste.saiu))));
      const valor = linha.mul(float(1).sub(naSombra.mul(deste.sombra)));
      // O halo em volta da pílula à vista (em mm, pela distância ao núcleo dela na tela).
      const mm = aoNucleo(deste.saiu).mul(deste.alcance.mul(1000));
      const halo = PILULA.halo.gaussianas.reduce((soma, [peso, raio]) => soma.add(bolha(mm, raio).mul(peso)), float(0)).mul(deste.halo);
      // A luz da pílula nos dedos e na palma que olham para ela.
      const paraEla = deste.pilula.sub(positionWorld);
      const chega = max(dot(normalWorld, normalize(paraEla)), 0).div(dot(paraEla, paraEla).add(PILULA.luz.raio * PILULA.luz.raio));
      const luzDela = clamp(chega.mul(u.ganhoLuzDaPilula), 0, 1).mul(deste.limpa);
      // O rubor que atravessa a mão fechada.
      const rubor = presaNaMao.mul(deste.dentro).mul(presenca);
      const tinta = halo
        .mul(valor.mul(1.2).add(0.03))
        .add(luzDela.mul(valor.mul(1.1).add(0.22)))
        .add(rubor.mul(valor.mul(0.9).add(0.05)))
        .add(presaNaMao.mul(smoothstep(0.15, 0.7, aberto).oneMinus()).mul(deste.fresta).mul(valor.mul(0.5).add(0.35)))
        .mul(deste.naPalma);
      // A luz de cima, que o gel juntou, cai na palma do outro lado dela: um traço curto e aceso.
      const doOutroLado = u.direitaDaTela.mul(GEL.luz[lado][0]).add(cimaNaTela.mul(GEL.luz[lado][1])).mul(deste.junta.y.mul(raioDaPilula));
      const traco = bolha(aoNucleo(doOutroLado.add(deste.saiu)).div(deste.junta.z), 1).mul(deste.junta.x).mul(deste.halo).mul(deste.naPalma);
      const naTelaDeVerdade = pontoDaTela().div(u.tela);
      const atrasDela = salaAqui().mul(float(1).sub(presenca.mul(SALA.corpo.maos).mul(restaDoCorpo(naTelaDeVerdade, 'maos'))));
      const desenho = naTela(atrasDela.add(cor(FRIO).mul(valor.mul(cede).mul(float(1).sub(clamp(halo, 0, 1).mul(deste.troca))).mul(restaDaLuz(naTelaDeVerdade, 'maos')))).add(cor(tom).mul(tinta.add(traco.mul(valor.mul(0.7).add(0.3))))));
      const medida = paraMedir(clamp(chega.mul(u.ganhoLuzDaPilula).div(4), 0, 1), 1);
      return select(vendo(VER.cinza), paraMedir(cru, 1), select(vendo(VER.pilula), medida, select(vendo(VER.brasa), vec4(0, 0, 0, 1), desenho)));
    })();
    malha.material = mao;

    // A pílula: lisa, sem passar do branco (o brilho do site não espalha halo nela; o halo dela está na mão, acima).
    // No fim da escolha o escuro passa pela pílula, do lado de onde levou o resto.
    const restaDela = () => {
      const aoLongo = dot(positionWorld.sub(deste.pilula), u.direitaDaTela).div(deste.meia).mul(deste.deOnde);
      return smoothstep(-0.7, 0.7, aoLongo.sub(deste.some.mul(1.75)));
    };
    const pilula = criarCapsula({
      capsula,
      corpo,
      lado,
      cimaDaTela: u.cimaDaTela,
      direitaDaTela: u.direitaDaTela,
      finalizar(rgb) {
        const linhas = float(1).sub(vaoEntreLinhas(relevoEntre(u.maosPerto, u.maosLonge)).mul(0.18));
        const tomDela = sRGBTransferOETF(clamp(rgb, 0, 1)).mul(linhas).mul(deste.limpa).mul(deste.acesa).mul(restaDela());
        return select(u.ver.greaterThan(0.5), vec4(0, 0, 0, 1), naTela(u.vazio.add(tomDela)));
      },
    });
    deste.meia.value = pilula.tamanho / 2;
    for (const molde of [...doCorpo, ...daLinha]) {
      molde.visible = false;
      molde.userData.molde = true; // (nunca se desenha: nem compila)
    }

    // Para que lado é o meio da tela, para esta mão.
    const paraOMeio = -Math.sign(new THREE.Vector3().setFromMatrixPosition(punho.matrixWorld).x);
    return { punho, capsula, malha, meio, eixoNoPunho, deste, pilula, lado, lugarDaMao, lugarDaPilula, pousada: lugarDaPilula.position.clone(), paraOMeio, emPe: new THREE.Quaternion(), eixoEmPe: 0 };
  });

  // A entrada inteira num clipe só, levado ao instante certo a cada quadro. Não toca "uma vez" pelo
  // three (LoopOnce): ao chegar ao fim, a ação fica pausada e setTime não a move mais. O fim é preso
  // aqui, um pouco antes do último quadro.
  const clipe = modelo.animations[0];
  const NO_CLIPE = { R: 'pilulaR', L: 'pilulaL' };
  const partido = repartirClipe(gigante, clipe, Object.fromEntries(lados.flatMap(({ lado, punho, capsula }) => [[lado, [punho]], [NO_CLIPE[lado], [capsula]]])));
  const FIM = clipe.duration - 1e-4;

  // A lente da câmera. O Blender encaixa o filme de 36 mm no lado maior da imagem: na tela deitada, o
  // campo na horizontal fica o mesmo, e o da vertical sai do aspecto. A lente do site (pos/lente.js)
  // amplia o meio da imagem em 1,32: a câmera abre na mesma medida, e o meio fica do tamanho do Blender
  // (as beiradas, que a lente encurva, mostram um pouco mais).
  const meiaLente = Math.tan(THREE.MathUtils.degToRad(doBlender.fov) / 2) * doBlender.aspect;
  camera.near = doBlender.near;
  camera.far = doBlender.far;
  // A distância entre as linhas: o quadro do Blender tem "altura" pontos na vertical.
  const periodoDoPalco = (2 * Math.tan(THREE.MathUtils.degToRad(doBlender.fov) / 2) * VARREDURA.passo) / VARREDURA.altura;
  u.periodo.value = periodoDoPalco;

  // ?debug, ajustar({ camera: { posicao, alvo, lente, de, cabeca } }): outra câmera olha a mesma
  // história. Ela sai da do Blender e chega ao lugar pedido entre os segundos "de" da entrada, na curva
  // de peso da receita (velocidade u²(1−u)³: arranca devagar e assenta mais devagar ainda), e o começo
  // (a brasa na lente) fica o mesmo. Lente em mm (filme de 36 mm no lado maior, como no Blender), com
  // as linhas do mesmo tamanho na tela. "cabeca" [x, y, z] multiplica o caminho da cabeça em cada eixo
  // (o mesmo movimento, maior).
  const alvoDoPalco = lugarDoPalco.clone().add(frenteDoPalco);
  const alvoAgora = new THREE.Vector3();
  const pedido = new THREE.Vector3();
  let meia = meiaLente;
  let ampliacao = 1;
  const pesoDoCaminho = (x) => {
    const v = Math.min(Math.max(x, 0), 1);
    return v * v * v * (20 - 45 * v + 36 * v * v - 10 * v * v * v);
  };

  // Quanto a tela está em pé (0 deitada, 1 no celular), e as medidas que mudam com isso (MEDIDA.empe).
  const medida = { escala: 1, sobe: 0, campo: 1, dentro: 0 };
  function medir(aspecto) {
    const { cabeca, empe } = MEDIDA;
    const q = degrau(0, 1, (empe.aspecto[0] - aspecto) / (empe.aspecto[0] - empe.aspecto[1]));
    medida.escala = cabeca.escala + (empe.escala - cabeca.escala) * q;
    medida.sobe = cabeca.sobe + (empe.sobe - cabeca.sobe) * q;
    medida.campo = 1 + (empe.campo - 1) * q;
    medida.dentro = empe.dentro * q;
  }

  function posicionar(cam, _progresso, { celular = false } = {}) {
    ampliacao = ampliacaoNoCentro(celular);
    medir(cam.aspect);
    olhar(cam, 0);
  }

  function olhar(cam, w) {
    meia = meiaLente;
    if (cameraDeTeste && w > 0) {
      lugarDaCamera.lerpVectors(lugarDoPalco, pedido.fromArray(cameraDeTeste.posicao), w);
      alvoAgora.lerpVectors(alvoDoPalco, pedido.fromArray(cameraDeTeste.alvo), w);
      cam.position.copy(lugarDaCamera);
      cam.up.set(0, 1, 0);
      cam.lookAt(alvoAgora);
      giroDaCamera.copy(cam.quaternion);
      meia = meiaLente + (18 / cameraDeTeste.lente - meiaLente) * w;
    } else {
      lugarDaCamera.copy(lugarDoPalco);
      giroDaCamera.copy(giroDoPalco);
      cam.position.copy(lugarDaCamera);
      cam.quaternion.copy(giroDaCamera);
    }
    frenteDaCamera.set(0, 0, -1).applyQuaternion(giroDaCamera);
    cimaDaCamera.set(0, 1, 0).applyQuaternion(giroDaCamera);
    direitaDaCamera.set(1, 0, 0).applyQuaternion(giroDaCamera);
    u.cimaDaTela.value.copy(cimaDaCamera);
    u.direitaDaTela.value.copy(direitaDaCamera);
    u.periodo.value = periodoDoPalco * (meia / meiaLente);
    const naVertical = cam.aspect >= 1 ? meia / Math.min(cam.aspect, MEDIDA.larga) : meia;
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(naVertical * ampliacao * medida.campo));
    // Meia tela, já sem a ampliação da lente, em alturas do quadro do Blender.
    const meiaAltura = (naVertical * medida.campo) / (u.periodo.value * (VARREDURA.altura / VARREDURA.passo / 2));
    u.tela.value.set(meiaAltura * cam.aspect, meiaAltura);
    if (Math.abs(cam.fov - fov) > 1e-6 || cam.near !== doBlender.near) {
      cam.fov = fov;
      cam.near = doBlender.near;
      cam.far = doBlender.far;
      cam.updateProjectionMatrix();
    }
  }

  // Quanto um ponto está adiante da câmera, ao longo do olhar.
  const daCamera = new THREE.Vector3();
  const adiante = (ponto) => daCamera.subVectors(ponto, lugarDaCamera).dot(frenteDaCamera);
  const doPalco = new THREE.Vector3();
  const adianteNoPalco = (ponto) => doPalco.subVectors(ponto, lugarDoPalco).dot(frenteDoPalco);

  // O meio da cabeça e os eixos dela, no mundo, no instante em que o clipe está.
  const meioDaCabeca = new THREE.Vector3().fromArray(CABECA.meio);
  const eixosDaCabeca = new THREE.Matrix4();
  function lerCabeca() {
    u.meio.value.copy(meioDaCabeca).applyMatrix4(osso.matrixWorld);
    eixosDaCabeca.extractRotation(osso.matrixWorld);
    u.direita.value.set(1, 0, 0).applyMatrix4(eixosDaCabeca).normalize();
    u.cima.value.set(0, 1, 0).applyMatrix4(eixosDaCabeca).normalize();
    return u.meio.value.distanceTo(lugarDoPalco);
  }
  // A medida nova da cabeça: cresce e sobe com o recuo, e abaixa "graus" o rosto em volta do meio (o lugar
  // dela no clipe, em u.meio).
  const passoDaMedida = new THREE.Matrix4();
  function medirCabeca(recuo, graus, ar) {
    const { x, y, z } = u.meio.value;
    const tamanho = 1 + (medida.escala - 1) * recuo;
    u.tamanho.value = tamanho;
    medidaDaCabeca.matrix
      .makeTranslation(x + (ar?.lado ?? 0), y + medida.sobe * recuo + (ar?.sobe ?? 0), z)
      .multiply(passoDaMedida.makeRotationZ(ar?.roda ?? 0))
      .multiply(passoDaMedida.makeRotationY(ar?.vira ?? 0))
      .multiply(passoDaMedida.makeRotationX(THREE.MathUtils.degToRad(graus) + (ar?.abaixa ?? 0)))
      .multiply(passoDaMedida.makeScale(tamanho, tamanho, tamanho))
      .multiply(passoDaMedida.makeTranslation(-x, -y, -z));
    medidaDaCabeca.updateMatrixWorld(true);
  }
  // A faixa da profundidade do rosto e a revelação acompanham a cabeça: da distância, da altura e do
  // giro dela no começo da entrada (baixa, colada à câmera) aos do fim (de pé).
  partido.ir(0);
  gigante.updateMatrixWorld(true);
  const cabecaNoInicio = new THREE.Vector3().setFromMatrixPosition(osso.matrixWorld);
  // (O misturador do three só regrava a posição do osso quando ela muda: com o instante parado, o que a
  // cabeça esticada escreveu ficaria. Guarda-se a do clipe e o que se escreveu por cima dela.)
  const ossoDoClipe = new THREE.Vector3();
  const ossoEscrito = new THREE.Vector3();
  let escreveuNoOsso = false;
  const distanciaBaixa = lerCabeca();
  const alturaBaixa = u.meio.value.y;
  const adianteBaixa = adiante(u.meio.value);
  const giroBaixo = osso.quaternion.clone();
  partido.ir(EM_PE);
  gigante.updateMatrixWorld(true);
  for (const lado of lados) {
    lado.emPe.copy(lado.punho.quaternion);
    lado.eixoEmPe = lado.eixoNoPunho.clone().transformDirection(lado.punho.matrixWorld).z;
  }
  partido.ir(FIM);
  gigante.updateMatrixWorld(true);
  const distanciaDePe = lerCabeca();
  const alturaDePe = u.meio.value.y;
  const escalaDePe = adianteBaixa / adiante(u.meio.value);
  const giroDePe = osso.quaternion.clone();
  const giroTodo = Math.max(giroBaixo.angleTo(giroDePe), 1e-4);

  let inicio = null;
  let preso = null; // ?debug: o instante da entrada preso, no relógio dela (__medicao.opcao('pilulas', { instante: 13.2 }))
  const ar = {};
  const daMaoAgora = {};
  const imagem = { balanco: 1, faixa: 1, falhas: 1, vinheta: 1 };
  const eixoDoTombo = new THREE.Vector3(1, 0, 0);
  const giroDaMao = new THREE.Quaternion();
  const rodaDaMao = new THREE.Quaternion();
  const eixoDaRoda = new THREE.Vector3(0, 0, 1);
  let contar = false; // ?debug: escreve no console, uma vez, os números da luz deste quadro
  const meioNoMundo = new THREE.Vector3();
  const aoRosto = new THREE.Vector3();
  const ponta = new THREE.Vector3();
  // A brasa da queda (scenes/queda.js, brasaDoFim), que a passagem entrega (gerenciador.js); a cor
  // herdada da queda, para a fila do pós (gerenciador.js, heranca.cor); onde ela está na tela.
  let brasaDaQueda = null;
  const heranca = { cor: 1 };
  const ondeNaQueda = new THREE.Vector2();
  const FIM_DA_ENTRADA = ATRASO + FIM;
  // A saída, para quem rola para cima (render/pilulas/saida.js).
  const saida = criarSaida();
  // (A entrada pode começar ainda dentro da queda: os óculos têm freio e apagam no caminho até a ponta dela.)
  const NA_ENTRADA = [0, ATRASO + CABECA_ANDA[0], 3, -0.97];
  // O gatilho: quem começa a entrada, ainda na queda (render/pilulas/gatilho.js).
  const gatilho = criarGatilho();
  const dtDoGatilho = criarRelogio();
  let entraEm = 0; // de onde o relógio da entrada parte
  // A volta, para quem já o viu de mãos abertas nesta visita (render/pilulas/volta.js): um trecho do relógio da
  // entrada, bem depois da oferta, em que a luz dela vem por cima da espera.
  const DE_VOLTA = FIM_DA_ENTRADA + VOLTA.descansado;
  const NA_VOLTA = [DE_VOLTA, DE_VOLTA + ELE_INTEIRO, VOLTA.corre, VOLTA.ate];
  const ABERTAS = ATRASO + 12;
  // O mouse já conta quando os dedos começam a abrir, e o clique, com eles abertos o bastante para a pílula sair. Na
  // volta, quando a luz já chegou às duas mãos; o clique, quando ela acabou de passar.
  const APONTA = { naEntrada: ATRASO + 9.6, naVolta: NA_VOLTA[0] + 5 };
  const ESCOLHE = { naEntrada: ATRASO + 11.4, naVolta: NA_VOLTA[1] };
  const DEIXA = [0.45, 0.85]; // de quanto a quanto aberta a mão deixa a pílula subir
  let jaViu = false;
  let entraPelaVolta = false;
  let deVolta = false; // foi por ela que ele chegou desta vez
  // A escolha (render/pilulas/escolha.js), e onde as mãos estão na tela, para os links da página.
  const caminhoDeles = caminhoDosDedos(lados[0].malha.geometry, ESCOLHA.sobra);
  const escolha = criarEscolha(caminhoDeles);
  const esperaDoEscuro = criarEsperaDoEscuro();
  const flutuacao = criarFlutuacao({ frente: frenteDaCamera, cima: cimaDaCamera, direita: direitaDaCamera, camera: lugarDaCamera });
  const noAr = { ergue: 0, vem: null, t: 0, meiaLargura: 1, empe: 0 };
  let reduzia = false;
  const deCada = {};
  const deixa = { R: 1, L: 1 };
  // Os gestos da espera se acalmam quando alguém aponta, e só voltam no começo do gesto seguinte.
  const valem = new Mola({ frequencia: 0.5, amortecimento: 1, valor: 1 });
  let calmoNo = null;
  let presa = null; // ?debug: { lado, e }, um momento dela
  let podeEscolher = false;
  let segundosAntes = null;
  let segura = false; // a história espera, com os óculos por acender (gatilho.js)
  let relogioAntes = 0; // o relógio da entrada, no último quadro
  const imagemAntes = { balanco: 1, faixa: 1, falhas: 1, vinheta: 1 };

  function atualizar(segundos, progresso, estado, transicao = {}) {
    const reduzir = estado.reduzirMovimento;
    // O relógio da entrada começa no primeiro quadro em que ela aparece (onde o gatilho mandar) e recomeça
    // quando ela sai da tela (saiuDaTela). Com a aba escondida, ele espera.
    const andou = segundosAntes === null ? 0 : segundos - segundosAntes;
    const dt = Math.min(Math.max(andou, 0), 0.1);
    segundosAntes = segundos;
    if (inicio === null) {
      inicio = segundos - entraEm;
      deVolta = entraPelaVolta;
    } else inicio += andou - dt;
    if (segura && !deVolta) inicio = Math.max(inicio, segundos - OLHO);
    // A saída anda pela rolagem: a passagem e a seção têm uma tela cada uma (data/secoes.js).
    const temBrasa = brasaDaQueda !== null && brasaDaQueda.acesa > 0;
    const daCaptura = reduzir && estado.captura; // ?debug: um quadro parado não mexe na cena que está viva
    if (reduzir && !daCaptura) {
      saida.zerar();
      if (!reduzia && escolha.fase !== 'preto') escolha.zerar(); // e quem a liga no meio da escolha volta às duas mãos
      inicio = segundos - FIM_DA_ENTRADA; // quem desliga a opção com ele na tela não o vê voltar atrás
      deVolta = false;
    }
    if (!daCaptura) reduzia = reduzir;
    // (Com a escolha feita, quem manda é ela, e a página já não rola.)
    const feita = escolha.fase === 'firme' || escolha.fase === 'preto';
    const s = reduzir || feita ? null : saida.andar(dt, (transicao.entrada ?? 1) + progresso, preso ?? segundos - inicio, deVolta && segundos - inicio < NA_VOLTA[1] ? NA_VOLTA : NA_ENTRADA, temBrasa);
    if (s?.recomeca) inicio = segundos - s.relogio;
    if (!daCaptura) relogioAntes = reduzir ? Infinity : (preso ?? segundos - inicio);
    const relogio = preso ?? s?.relogio ?? segundos - inicio;
    if (!reduzir && preso === null && !saida.saindo && relogio >= ABERTAS) jaViu = true;
    // Na volta, a brasa apaga pelo mesmo caminho, e o resto espera por ela no preto. (Se o escuro da saída já vem,
    // o fim da volta dá o lugar a ele: só faltava a luz do canto da sala.)
    const v = deVolta && !reduzir && preso === null && !(s?.cobre > 0) ? aVolta(relogio - DE_VOLTA) : null;
    const naBrasa = s?.brasa ?? v?.brasa ?? null;
    // Com a brasa da queda na tela, no fim da saída e no começo da volta, o relógio da entrada é o dela: vai da
    // brasa sozinha (OLHO) até a da queda (0), e na volta faz o caminho contrário.
    const correu = naBrasa !== null ? OLHO - OLHO * naBrasa : relogio;
    const naTela = !daCaptura && preso === null && transicao.entrada === undefined && transicao.saida === undefined && (reduzir || !saida.saindo);
    const deQual = deVolta ? 'naVolta' : 'naEntrada';
    podeEscolher = naTela && (reduzir || relogio >= APONTA[deQual]);
    if (s && saida.saindo && escolha.fase === 'indo') escolha.desistir(); // quem o faz sair desistiu
    const x = presa ? escolha.prender(presa.lado, presa.e) : escolha.andar(dt, podeEscolher, naTela && (reduzir || relogio >= ESCOLHE[deQual]), deixa);
    levarAoEscuro(s?.cobre ?? 0, s?.resto ?? 1);
    trazerALuz(v?.luz ?? null);
    if (x?.escuro > 0) cobrirDe(x.recusada, x.escuro, x.resto);
    let t = reduzir ? (preso ?? FIM_DA_ENTRADA) : correu;
    t = Math.min(Math.max(t, 0), FIM_DA_ENTRADA);
    const tClipe = Math.min(Math.max(t - ATRASO, 0), FIM);
    // O mesmo relógio, sem parar no fim da entrada: a vida que segue na espera. Com reduzir movimento,
    // nada respira: só a pose e a luz do fim.
    const tSolto = Math.max((reduzir ? (preso ?? Infinity) : correu) - ATRASO, 0);
    // A mão apontada fica quieta debaixo do mouse.
    const conta = contaDosGestos(tSolto);
    if (!daCaptura) {
      if (escolha.ocupada) calmoNo = conta;
      if (calmoNo === conta) valem.passo(0, dt);
      else valem.fixar(1);
    }
    const gesto = gestoDaEspera(reduzir || presa ? -1 : tSolto, valem.valor);
    relogioDoAr.value = Number.isFinite(tSolto) ? tSolto : FIM;
    if (reduzir) imagem.balanco = imagem.faixa = 1;
    else daImagem(tSolto, imagem);
    // (Sozinha no escuro, a pílula não se rasga com a fita.)
    if (x?.vem) imagem.faixa *= 0.2 + 0.8 * x.fundo;
    passarOEscuro(reduzir || presa ? Infinity : esperaDoEscuro.em(tSolto - FIM, dt, escolha.ocupada));
    // Na escolha, a mão recusada anda para trás no gesto dela, no tempo da escolha.
    // (A pílula, que no clipe ainda se assenta depois de os dedos abrirem, passa ao tempo deles aos poucos: de uma vez,
    // dava um tranco. A da mão escolhida fica onde está.)
    deCada.R = deCada.L = deCada.pilulaR = deCada.pilulaL = tClipe;
    if (x?.fecha > 0) {
      deCada[x.recusada] = Math.min(partido.abertaEm(x.recusada, 1 - x.fecha), tClipe);
      deCada[NO_CLIPE[x.recusada]] += (deCada[x.recusada] - tClipe) * x.solta;
    }
    for (const { lado } of lados) if (gesto[lado].fecha > 0) deCada[lado] = Math.min(partido.abertaEm(lado, caminhoDeles(gesto[lado].fecha)), deCada[lado]);
    if (x?.vazia > 0) deCada[x.escolhida] = Math.min(partido.abertaEm(x.escolhida, 1 - ESCOLHA.vazia.dedos * x.vazia), deCada[x.escolhida]);
    partido.ir(tClipe, deCada);
    if (escreveuNoOsso && osso.position.equals(ossoEscrito)) osso.position.copy(ossoDoClipe);
    ossoDoClipe.copy(osso.position);
    escreveuNoOsso = false;
    medidaDaCabeca.matrix.identity();
    medidaDaCabeca.matrixWorldNeedsUpdate = true;
    for (const { lado, punho, lugarDaMao, lugarDaPilula, pousada, paraOMeio, deste } of lados) {
      lugarDaMao.position.set(paraOMeio * medida.dentro, 0, 0);
      lugarDaMao.quaternion.identity();
      lugarDaPilula.position.copy(pousada);
      lugarDaPilula.quaternion.identity();
      deste.saiu.value.set(0, 0, 0);
      deste.acima.value = 0;
      deste.altura.value = 1;
      if (reduzir) continue;
      // A mão gira em volta do pulso (a origem do punho), e a pílula vai com ela, um pouco atrasada.
      const m = daMao(tSolto, lado, daMaoAgora);
      m.sobe += gesto[lado].sobe;
      m.tomba += THREE.MathUtils.degToRad(gesto[lado].tomba);
      m.roda += THREE.MathUtils.degToRad(gesto[lado].roda);
      if (x && lado === x.recusada) {
        // Presa entre os dedos, a pílula não flutua; e a mão se recolhe.
        m.flutua *= 1 - x.parada;
        m.altura = 1 + (m.altura - 1) * (1 - x.parada);
        const vai = x.recolhe - x.antes;
        m.tomba += THREE.MathUtils.degToRad(ESCOLHA.pulso.tomba) * vai;
        m.sobe -= ESCOLHA.pulso.desce * vai;
        // (Na tela em pé as duas estão perto: a que se fecha dá lugar.)
        lugarDaMao.position.x *= 1 - x.recolhe;
        lugarDaMao.position.addScaledVector(frenteDaCamera, ESCOLHA.pulso.recua * vai);
      }
      if (x?.vem && lado === x.escolhida) {
        m.tomba += THREE.MathUtils.degToRad(ESCOLHA.vazia.tomba * x.vazia - ESCOLHA.vazia.ergue * x.impulso);
        m.sobe += ESCOLHA.vazia.impulso * x.impulso - ESCOLHA.vazia.desce * x.vazia;
        lugarDaMao.position.addScaledVector(frenteDaCamera, ESCOLHA.vazia.recua * x.vazia);
      }
      giroDaMao.setFromAxisAngle(eixoDoTombo, -m.tomba).multiply(rodaDaMao.setFromAxisAngle(eixoDaRoda, m.roda));
      lugarDaMao.quaternion.copy(giroDaMao);
      lugarDaMao.position.add(punho.position).sub(ponta.copy(punho.position).applyQuaternion(giroDaMao));
      lugarDaMao.position.x += m.lado;
      lugarDaMao.position.y += m.sobe;
      lugarDaPilula.position.y += 0.84 * m.flutua;
      lugarDaPilula.position.z += 0.542 * m.flutua;
      deste.altura.value = m.altura;
    }
    // (Já de volta à brasa da queda, as mãos estão no fundo, apagadas: a pílula não pode ficar acesa na frente.)
    if (!reduzir && naBrasa === null && x) {
      noAr.t = tSolto;
      noAr.meiaLargura = meia * medida.campo * Math.min(camera.aspect, 1);
      noAr.empe = medida.dentro / MEDIDA.empe.dentro;
      for (const lado of lados) {
        noAr.vem = lado.lado === x.escolhida ? x.vem : null;
        noAr.ergue = x[lado.lado].ergue;
        if (noAr.vem || noAr.ergue !== 0) flutuacao.por(lado, noAr);
      }
    }
    gigante.updateMatrixWorld(true);

    // O rosto: a faixa da profundidade e as luzes, que andam com ele. O recuo e a subida se medem no
    // clipe, e só depois a cabeça ganha a medida nova.
    // (Com outra câmera, a faixa anda o quanto o rosto ficou mais perto ou mais longe dela.)
    const recuo = THREE.MathUtils.clamp((lerCabeca() - distanciaBaixa) / (distanciaDePe - distanciaBaixa), 0, 1);
    const subida = THREE.MathUtils.clamp((u.meio.value.y - alturaBaixa) / (alturaDePe - alturaBaixa), 0, 1);
    // O quanto a cabeça já encolheu na tela, da brasa à pose de pé.
    const encolheu = THREE.MathUtils.clamp((1 - adianteBaixa / adiante(u.meio.value)) / (1 - escalaDePe), 0, 1);
    const daVida = reduzir ? null : daCabeca(tSolto, ar);
    if (daVida) {
      daVida.vira = THREE.MathUtils.degToRad(gesto.cabeca.vira);
      daVida.abaixa += THREE.MathUtils.degToRad(gesto.cabeca.abaixa);
      daVida.roda += THREE.MathUtils.degToRad(gesto.cabeca.pende);
    }
    if (x && daVida) {
      const { abaixa, pende, pilula: aPilula } = ESCOLHA.rosto;
      const paraARecusada = x.recusada === 'L' ? -1 : 1;
      daVida.abaixa += THREE.MathUtils.degToRad(abaixa * x.rosto + aPilula.abaixa * x.olha);
      daVida.roda += THREE.MathUtils.degToRad(pende * x.rosto - aPilula.pende * x.olha) * paraARecusada;
    }
    medirCabeca(recuo, olharDele(tSolto, recuo, MEDIDA.cabeca.abaixa), daVida);
    lerCabeca();
    u.encara.value = recuo;
    // A sala acende enquanto a cabeça recua: no começo só há a brasa, e a passagem da queda não se vê.
    const sala = degrau(SALA.acende[0], SALA.acende[1], recuo);
    u.sala.value = sala;
    imagem.falhas = 1 + (SALA.tv.falhas - 1) * sala;
    imagem.vinheta = 1 + (SALA.tv.vinheta - 1) * sala;
    // Com a brasa acendendo, a TV volta aos poucos a ser a da queda; apagando, na volta, vira a da espera.
    if (v && v.brasa !== null) {
      daImagem(relogio - ATRASO, imagemAntes);
      imagemAntes.falhas = SALA.tv.falhas;
      imagemAntes.vinheta = SALA.tv.vinheta;
    }
    for (const qual in imagem) {
      if (naBrasa === null) imagemAntes[qual] = imagem[qual];
      else imagem[qual] = imagemAntes[qual] + (1 - imagemAntes[qual]) * degrau(0, 1, naBrasa);
    }
    const rostoNoPalco = adianteNoPalco(u.meio.value);
    if (cameraDeTeste) {
      if (cameraDeTeste.cabeca) {
        pedido.setFromMatrixPosition(osso.matrixWorld).sub(cabecaNoInicio).multiply(alvoAgora.fromArray(cameraDeTeste.cabeca)).add(cabecaNoInicio);
        osso.position.copy(pedido.applyMatrix4(eixosDaCabeca.copy(osso.parent.matrixWorld).invert()));
        ossoEscrito.copy(osso.position);
        escreveuNoOsso = true;
        gigante.updateMatrixWorld(true);
        lerCabeca();
      }
      const [de, ate] = cameraDeTeste.de;
      olhar(camera, pesoDoCaminho((t - de) / (ate - de)));
    }
    u.fundoDoRosto.value = adiante(u.meio.value);
    const desvioDoRosto = u.fundoDoRosto.value - rostoNoPalco;
    u.perto.value = PROFUNDIDADE.baixa[0] + (PROFUNDIDADE.de_pe[0] - PROFUNDIDADE.baixa[0]) * recuo + desvioDoRosto;
    u.longe.value = PROFUNDIDADE.baixa[1] + (PROFUNDIDADE.de_pe[1] - PROFUNDIDADE.baixa[1]) * recuo + desvioDoRosto;
    baixo.por(aoRosto.fromArray(LUZES.baixo.aoRosto).add(u.meio.value), u.meio.value);
    contorno.por(aoRosto.fromArray(LUZES.contorno.aoRosto).add(u.meio.value), u.meio.value);
    doAlto.por(aoRosto.fromArray(SALA.rosto.alto.aoRosto).add(u.meio.value), u.meio.value);
    baixo.acender(LUZES.baixo.forca * (1 + (SALA.rosto.baixo - 1) * sala));
    contorno.acender(LUZES.contorno.forca * (1 + (SALA.rosto.contorno - 1) * sala));
    doAlto.acender(SALA.rosto.alto.forca * sala);

    // A luz da história no rosto: a brasa, que anda com a lente, e a revelação, que anda com a cabeça.
    const giro = THREE.MathUtils.clamp(1 - osso.quaternion.angleTo(giroDePe) / giroTodo, 0, 1);
    const revela = REVELA.recuo * (recuo + (encolheu - recuo) * VIDA.revela.tela) + REVELA.subida * subida;
    u.lente.value.copy(lenteNoOsso).applyMatrix4(osso.matrixWorld);
    u.brasa.value.copy(u.lente.value).addScaledVector(frenteDaCamera, -BRASA.adiante);
    daBrasa.position.copy(u.brasa.value);
    brasa.position.copy(u.brasa.value);
    const fundoDaBrasa = adiante(u.brasa.value);
    u.brasaNaTela.value.set(daCamera.dot(direitaDaCamera) / fundoDaBrasa, daCamera.dot(cimaDaCamera) / fundoDaBrasa);
    u.escala.value = (adianteBaixa / adiante(u.meio.value)) * (meiaLente / meia);
    brasa.scale.setScalar(ladoDaBrasa * u.escala.value * (u.periodo.value / VARREDURA.passo) * fundoDaBrasa);
    const olho = degrau(BRASA.clareia[0], BRASA.clareia[1], tClipe);
    u.olho.value = olho;
    u.ganhoDaBrasa.value = 1 + (BRASA.ganho - 1) * olho;
    u.acesa.value = (1 - degrau(...VIDA.olhar.apaga, tClipe)) * (s?.resto ?? 1);
    u.cedeORosto.value = brilhoDoRosto(tSolto);
    u.revela.value = revela;
    u.fria.value = revela ** 1.2;
    u.brilhoDosOculos.value = degrau(REVELA.especular[0], REVELA.especular[1], giro);
    // Apagada a brasa, nem ela nem a cabeça na luz dela se desenham.
    brasa.visible = u.acesa.value > 1e-3;
    for (const fantasma of fantasmas) fantasma.visible = brasa.visible && olho > 1e-3;

    // A brasa da queda, no começo. Sozinha, ela acalma: o balanço e a vida param ("calma"); o preto e a
    // cor da queda viram os daqui, até os óculos acenderem ("resto"); e o desenho dela vira o daqui
    // enquanto eles acendem. A imagem anda até a lente cair debaixo dela, e volta ao meio enquanto a
    // cabeça anda ("volta").
    const daQueda = temBrasa && !reduzir;
    const calma = degrau(0, OLHO, t);
    const resto = daQueda ? 1 - degrau(0, naBrasa === null ? OLHO + BRASA.clareia[1] - BRASA.clareia[0] : OLHO, t) : 0;
    heranca.cor = resto;
    u.vazio.value.fromArray(VAZIO).multiplyScalar((1 - resto) * (s?.fundo ?? 1) * (v?.fundo ?? 1) * (x?.fundo ?? 1));
    u.daQueda.value = daQueda ? 1 - olho : 0;
    // (A pílula escolhida chega mais perto do que a câmera corta.)
    camera.near = doBlender.near * (x?.vem ? 0.15 : 1);
    camera.updateProjectionMatrix();
    if (daQueda) {
      const p = camera.projectionMatrix.elements;
      const vida = 1 - (1 - brasaDaQueda.vida(segundos, reduzir)) * (1 - calma);
      const { r, g, b } = brasaDaQueda.cor;
      // Na saída, ela acende: clareia e cresce até a de lá. Na volta, apaga pelo mesmo caminho.
      const acende = naBrasa === null ? 1 : degrau(0, 0.85, naBrasa);
      u.corDaQueda.value.set(r, g, b).multiplyScalar(vida * acende);
      u.raioDaQueda.value = (0.55 + 0.45 * acende) * brasaDaQueda.raio / p[5] / (u.periodo.value / VARREDURA.passo) / u.escala.value;
      // Onde a brasa daqui cai na tela sem andar a imagem, e onde a da queda está: a imagem anda a
      // diferença (no termo da projeção que desloca a tela).
      brasaDaQueda.onde(segundos, ondeNaQueda, 1 - calma);
      const volta = 1 - degrau(CABECA_ANDA[0], CABECA_ANDA[1], tClipe);
      p[8] -= (ondeNaQueda.x - (p[0] * u.brasaNaTela.value.x - p[8])) * volta;
      p[9] -= (ondeNaQueda.y - (p[5] * u.brasaNaTela.value.y - p[9])) * volta;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    // As mãos: o pulso e o eixo delas, a névoa e a luz das pílulas.
    let desvioDasMaos = 0;
    for (const { punho, capsula, malha, meio, eixoNoPunho, deste, pilula, lado, emPe, eixoEmPe } of lados) {
      deste.pulso.value.setFromMatrixPosition(punho.matrixWorld);
      deste.eixo.value.copy(eixoNoPunho).transformDirection(punho.matrixWorld);
      meioNoMundo.copy(meio).applyMatrix4(punho.matrixWorld);
      const fundoNoPalco = adianteNoPalco(meioNoMundo);
      desvioDasMaos += (adiante(meioNoMundo) - fundoNoPalco) / lados.length;
      const n = THREE.MathUtils.clamp((fundoNoPalco - NEVOA.limpa) / (NEVOA.fechada - NEVOA.limpa), 0, 1);
      const limpa = (1 - n * n * (3 - 2 * n)) ** 2;
      deste.limpa.value = limpa;
      const aparece = limpa >= NEVOA.some;
      malha.visible = aparece;
      capsula.visible = aparece;

      // A abertura: os dedos abrem por 60 formas, uma depois da outra, no tempo do gesto.
      const pesos = malha.morphTargetInfluences ?? [];
      let abertura = 0;
      for (let k = 0; k < pesos.length; k += 1) abertura += pesos[k] * (k + 1);
      abertura = pesos.length ? THREE.MathUtils.clamp(abertura / pesos.length, 0, 1) : 0;
      const tombo = THREE.MathUtils.radToDeg(punho.quaternion.angleTo(emPe));
      deste.abertura.value = abertura;
      deixa[lado] = degrau(DEIXA[0], DEIXA[1], abertura);
      deste.recolhe.value = degrau(0, 1, abertura);
      deste.tomba.value = degrau(0, TOMBADA, tombo);
      const { forca, entra, sai } = SALA.maos.vira;
      deste.vira.value = forca * degrau(entra[0], entra[1], deste.eixo.value.z - eixoEmPe) * (1 - degrau(sai[0], sai[1], abertura));
      deste.dentro.value = PILULA.dentro.forca * (1 - degrau(...VIDA.cor.some, abertura)) * (PILULA.dentro.em_pe + (1 - PILULA.dentro.em_pe) * degrau(0, 60, tombo));
      deste.halo.value = degrau(...VIDA.cor.aparece, abertura);
      deste.sombra.value = (PILULA.sombra.forca * degrau(PILULA.sombra.aparece[0], PILULA.sombra.aparece[1], abertura)) / Math.max(deste.altura.value + deste.acima.value, 0.6);
      deste.halo.value *= flutuacao.naPalma(deste.saiu.value);
      // O traço na palma: quanto mais alto ela paira, mais longe ele cai, mais largo e mais fraco.
      const { forca: aceso, longe, raio, sobe } = PILULA.junta;
      const noAlto = Math.max(deste.altura.value - 1 + deste.acima.value, 0);
      const largo = 1 + noAlto * sobe[1];
      deste.junta.value.set((aceso * degrau(...PILULA.junta.aparece, abertura)) / largo ** 2, longe * (1 + noAlto * sobe[0]), raio * largo);

      // A pílula: onde está, para onde a câmera olha, e o núcleo dela no plano da tela.
      pilula.andar();
      deste.pilula.value.copy(pilula.meio).applyMatrix4(capsula.matrixWorld);
      deste.olhar.value.subVectors(deste.pilula.value, lugarDaCamera).normalize();
      // O quanto ela está acesa, e a cor dela na palma.
      const acesa = s?.pilulas[lado] ?? 1;
      deste.acesa.value = acesa;
      deste.some.value = -1;
      deste.naPalma.value = acesa * acesa;
      const parte = x?.[lado];
      deste.alcance.value = 1 / (parte?.alcance ?? 1);
      deste.cede.value = PILULA.cede.quanto + (parte?.cede ?? 0);
      deste.troca.value = parte?.troca ?? 0;
      deste.frio.value = parte?.frio ?? 1;
      deste.cedeDentro.value = parte?.cedeDentro ?? 0;
      deste.fresta.value = parte?.fresta ?? 0;
      if (parte) {
        deste.acesa.value *= parte.pilula;
        if (lado === x.escolhida) {
          deste.deOnde.value = x.recusada === 'L' ? -1 : 1;
          deste.some.value = 2 * x.apaga - 1;
        }
        deste.naPalma.value *= parte.palma;
        deste.vira.value += parte.vira;
        deste.dentro.value = Math.max(deste.dentro.value, parte.dentro * PILULA.dentro.forca) * parte.rubor;
      }
      if (v && !(x?.escuro > 0)) {
        const emAlturas = adiante(deste.pilula.value) * u.periodo.value * (VARREDURA.altura / VARREDURA.passo / 2);
        const chegou = luzNaMao(daCamera.dot(direitaDaCamera) / emAlturas / u.tela.value.x, daCamera.dot(cimaDaCamera) / emAlturas / u.tela.value.y);
        deste.acesa.value *= daPilula(chegou);
        deste.naPalma.value *= daPalma(chegou);
      }
      ponta.copy(pilula.meio).add(pilula.nucleo).applyMatrix4(capsula.matrixWorld).sub(deste.pilula.value);
      deste.nucleo.value.copy(ponta).addScaledVector(deste.olhar.value, -ponta.dot(deste.olhar.value));
    }
    u.maosPerto.value = PROFUNDIDADE.maos[0] + desvioDasMaos;
    u.maosLonge.value = PROFUNDIDADE.maos[1] + desvioDasMaos;

    if (contar) {
      contar = false;
      const n = (x) => Math.round(x * 1000) / 1000;
      console.log(
        '[pilulas] luz',
        JSON.stringify({
          t: n(t),
          clipe: n(tClipe),
          calma: n(calma),
          resto: n(resto),
          daQueda,
          tela: [n(camera.projectionMatrix.elements[8]), n(camera.projectionMatrix.elements[9])],
          recuo: n(recuo),
          subida: n(subida),
          giro: n(giro),
          revela: n(revela),
          acesa: n(u.acesa.value),
          fria: n(u.fria.value),
          olho: n(olho),
          escala: n(u.escala.value),
          camera: lugarDaCamera.toArray().map(n),
          cabeca: u.meio.value.toArray().map(n),
          lente: u.lente.value.toArray().map(n),
          maos: lados.map(({ deste, punho, emPe }) => ({
            pulso: deste.pulso.value.toArray().map(n),
            pilula: deste.pilula.value.toArray().map(n),
            abertura: n(deste.abertura.value),
            tombo: n(THREE.MathUtils.radToDeg(punho.quaternion.angleTo(emPe))),
            dentro: n(deste.dentro.value),
            halo: n(deste.halo.value),
            sombra: n(deste.sombra.value),
            limpa: n(deste.limpa.value),
          })),
        }),
      );
    }
  }

  // Os cantos de cada mão aberta na tela, por alguns pontos da malha dela.
  const pontosDaMao = lados.map(({ malha }) => {
    const { position } = malha.geometry.attributes;
    const abre = malha.geometry.morphAttributes.position.at(-1);
    const passo = Math.floor(position.count / 120);
    return Array.from({ length: 120 }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i * passo).add(ponta.fromBufferAttribute(abre, i * passo)));
  });
  const naTelaAgora = new THREE.Vector2();
  const cantos = { R: [0, 0, 0, 0], L: [0, 0, 0, 0] };
  function ondeEstaoAsMaos() {
    const p = camera.projectionMatrix.elements;
    lados.forEach(({ lado, malha }, i) => {
      const canto = cantos[lado];
      canto[0] = canto[1] = 1;
      canto[2] = canto[3] = 0;
      for (const ponto of pontosDaMao[i]) {
        const fundo = adiante(meioNoMundo.copy(ponto).applyMatrix4(malha.matrixWorld));
        const x = (p[0] * daCamera.dot(direitaDaCamera)) / fundo - p[8];
        const y = (p[5] * daCamera.dot(cimaDaCamera)) / fundo - p[9];
        ondeApareceNaTela(x, -y, naTelaAgora);
        canto[0] = Math.min(canto[0], naTelaAgora.x / 2 + 0.5);
        canto[1] = Math.min(canto[1], naTelaAgora.y / 2 + 0.5);
        canto[2] = Math.max(canto[2], naTelaAgora.x / 2 + 0.5);
        canto[3] = Math.max(canto[3], naTelaAgora.y / 2 + 0.5);
      }
    });
    return cantos;
  }

  return {
    cena,
    camera,
    posicionar,
    atualizar,
    heranca,
    nitidez: NITIDEZ,
    imagem,
    receberBrasa(daQueda) {
      brasaDaQueda = daQueda;
    },
    // Na saída, a brasa da queda tem de estar viva, no lugar dela, para acender (gerenciador.js).
    querBrasa() {
      return saida.saindo || inicio === null; // (e no primeiro quadro, para quem chega de um salto)
    },
    // Sem a brasa, nada aqui passa do branco: o halo somaria zero (pos/cadeia.js, tirarHalo).
    semHalo: () => !brasa.visible,
    // Na entrada, a imagem se apoia no lugar da brasa da queda até a cabeça acabar de andar: se a queda parasse
    // antes, com a descida ainda rápida, a brasa dava um pulo quando ela voltasse a andar.
    seguraNaBrasa() {
      return relogioAntes < ATRASO + CABECA_ANDA[1] || (deVolta && relogioAntes < DE_VOLTA + VOLTA.brasa);
    },
    // A história no relógio, a cada quadro, mesmo com a queda ainda na tela (gerenciador.js). null: quem
    // conduz é a rolagem. Um instante preso do ?debug a dispensa.
    conduzir(segundos, onde, real) {
      const dt = dtDoGatilho(segundos);
      if (preso !== null) gatilho.zerar();
      const diz = preso !== null ? null : gatilho.andar(dt, onde, real, saida, jaViu);
      segura = Boolean(diz?.segura);
      entraPelaVolta = Boolean(diz?.gigante && diz.volta);
      entraEm = diz?.gigante ? diz.relogio + (diz.volta ? DE_VOLTA : 0) : 0;
      return diz;
    },
    // A rolagem volta a conduzir. jaEsta: com ele já na tela.
    soltar(jaEsta) {
      gatilho.zerar(jaEsta);
      entraEm = 0;
      entraPelaVolta = false;
    },
    // Os óculos acesos, a oferta e a escolha de cada mão: tudo o que a cena mostra (percorrer, em gerenciador.js).
    pecas: [{ instante: OLHO + 1 }, { instante: FIM_DA_ENTRADA }, { escolha: { lado: 'R', e: 3 } }, { escolha: { lado: 'L', e: 3 } }],
    // A escolha de uma pílula: a página a comanda (scripts/escolha.js, pelo gerenciador.js), e a cena diz onde estão
    // as mãos (de 0 a 1 na tela, [esquerda, alto, direita, baixo]) e se já se pode escolher.
    escolha,
    maosProntas: () => podeEscolher && escolha.fase === null,
    maosNaTela: ondeEstaoAsMaos,
    saiuDaTela() {
      escolha.zerar();
      esperaDoEscuro.zerar();
      podeEscolher = false;
      inicio = null;
      relogioAntes = 0;
      valem.fixar(1);
      calmoNo = null;
      saida.zerar();
      heranca.cor = 1;
      imagem.balanco = imagem.faixa = imagem.falhas = imagem.vinheta = 1;
    },
    reiniciarIntro() {
      escolha.esquecer();
      esperaDoEscuro.zerar();
      inicio = null;
      jaViu = false;
      gatilho.zerar();
      saida.zerar();
    },
    // ?debug: { instante } prende a entrada num instante do relógio dela (o do clipe é ATRASO, 0,4 s,
    // antes; null solta); { ver } mostra o que se mede:
    // 'cinza', o brilho cru de cada parte na luz fria (o vermelho; o verde diz a parte: 0,5 o rosto, 1
    // as mãos); 'brasa', o brilho cru da cabeça na luz da brasa, dividido por 4 (o verde: 0,25 o rosto,
    // 0,75 os óculos); 'pilula', a luz da pílula nas mãos, com o ganho, dividida por 4; 'varredura',
    // a cena. { ganhos: { cabeca, maos, brasa, pilula } } troca os ganhos sem recarregar; { numeros: true }
    // escreve no console os números da luz do próximo quadro; { camera: { posicao, alvo, lente, de, cabeca } }
    // põe outra câmera para olhar (no mundo do three; ver "olhar", acima; null volta à do Blender);
    // { escolha: { lado, e } } prende a escolha, "e" segundos depois do clique (null solta).
    ajustar({ instante, ver, ganhos, numeros, camera: outra, escolha: momento } = {}) {
      if (momento !== undefined) {
        presa = momento;
        escolha.zerar();
      }
      if (outra !== undefined) cameraDeTeste = outra ? { lente: 18 / meiaLente, de: [6, 10.5], ...outra } : null;
      if (numeros) contar = true;
      if (instante !== undefined) {
        preso = typeof instante === 'number' ? instante : null;
        esperaDoEscuro.zerar();
      }
      if (ver !== undefined) u.ver.value = VER[ver] ?? VER.varredura;
      if (ganhos?.cabeca !== undefined) u.ganhoCabeca.value = ganhos.cabeca;
      if (ganhos?.maos !== undefined) u.ganhoMaos.value = ganhos.maos;
      if (ganhos?.brasa !== undefined) u.ganhoLuzDaBrasa.value = ganhos.brasa;
      if (ganhos?.pilula !== undefined) u.ganhoLuzDaPilula.value = ganhos.pilula;
    },
  };
}

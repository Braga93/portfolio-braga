// Um braço robótico do corredor (B6): o mesmo modelo do original (o "6 Axis
// Industrial Robot Arm" de Jayson Stauffer, CC BY 4.0, crédito na página de
// créditos), cortado nos elos e com a ferramenta modelada no Blender
// (tools/braco_original.py), convertido por tools/gerar_braco.mjs
// (public/corredor/braco.glb).
//
// O arquivo traz os elos encadeados como no robô; cada elo com junta guarda o
// eixo e o índice dela, e a raiz guarda o alcance e a pose de descanso. Aqui
// cada braço é uma cópia, na escala da cena (ESCALA), com as cores da cena (os
// materiais "corpo", "junta" e "preto" e, na ferramenta, "placa", "ripa",
// "pino", "etiqueta", "laranja" e os cabos "cabo0" a "cabo3").
//
// Como no original (B6, fase 4): o braço não gira para mirar a esteira, as
// juntas que dobram ficam de frente para o corredor (a ponta sai deslocada ao
// longo dele, pelas juntas deslocadas para o lado), e um dos lados é o espelho
// do outro.
//
// A ferramenta vem no arquivo, com um nó "fimFerramenta" na ponta do espigão.

import * as THREE from 'three/webgpu';

// Unidades da cena do corredor por metro do modelo. Medido no original (B6,
// fase 3, material/medicao/b6-resumo.md): do eixo do ombro ao do cotovelo, de
// pé, ~2,56 da cena, os 0,613 m do braço. O braço do original vem reduzido
// (tools/braco_original.py, provisório até a câmera casada).
export const ESCALA = 4.18;

// Uma malha com os triângulos ao contrário (depois de refletida, para a face
// de fora continuar sendo a da frente).
function virarTriangulos(geometria) {
  const indice = geometria.index;
  if (indice) {
    for (let i = 0; i < indice.count; i += 3) {
      const b = indice.getX(i + 1);
      indice.setX(i + 1, indice.getX(i + 2));
      indice.setX(i + 2, b);
    }
    indice.needsUpdate = true;
    return;
  }
  for (const atributo of Object.values(geometria.attributes)) {
    for (let i = 0; i < atributo.count; i += 3) {
      for (let c = 0; c < atributo.itemSize; c += 1) {
        const b = atributo.getComponent(i + 1, c);
        atributo.setComponent(i + 1, c, atributo.getComponent(i + 2, c));
        atributo.setComponent(i + 2, c, b);
      }
    }
    atributo.needsUpdate = true;
  }
}

// Um atributo quantizado (inteiros normalizados do glTF) em float: refletido
// num eixo qualquer, ele pode sair da faixa dos inteiros.
function emFloat(atributo) {
  const dados = new Float32Array(atributo.count * atributo.itemSize);
  for (let i = 0; i < atributo.count; i += 1) {
    for (let c = 0; c < atributo.itemSize; c += 1) dados[i * atributo.itemSize + c] = atributo.getComponent(i, c);
  }
  return new THREE.BufferAttribute(dados, atributo.itemSize);
}

// Espelha o braço inteiro (com a ferramenta) pelo plano que corta os eixos das
// juntas que dobram, passando pela base. Cada nó abaixo da cópia vira S·M·S e
// cada malha S·G, com S a reflexão: o braço sai refletido sem nenhuma matriz
// de determinante negativo (as cópias da fileira desenham as faces certas). Os
// eixos viram −S·eixo, para o mesmo ângulo dar o movimento espelhado.
function espelhar(copia, juntas) {
  copia.updateMatrixWorld(true);
  const paraCopia = new THREE.Matrix4().copy(copia.matrixWorld).invert();
  const n = juntas[1].eixo.clone().transformDirection(juntas[1].no.matrixWorld).transformDirection(paraCopia);
  // prettier-ignore
  const reflexao = new THREE.Matrix4().set(
    1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 0,
    -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 0,
    -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, 0,
    0, 0, 0, 1,
  );
  const matriz = new THREE.Matrix4();
  copia.traverse((objeto) => {
    if (objeto === copia) return;
    objeto.updateMatrix();
    matriz.multiplyMatrices(reflexao, objeto.matrix).multiply(reflexao);
    matriz.decompose(objeto.position, objeto.quaternion, objeto.scale);
    if (!objeto.isMesh) return;
    const geometria = objeto.geometry.clone();
    for (const nome of ['position', 'normal']) {
      if (geometria.attributes[nome]) geometria.setAttribute(nome, emFloat(geometria.attributes[nome]));
    }
    geometria.deleteAttribute('tangent');
    geometria.applyMatrix4(reflexao);
    virarTriangulos(geometria);
    objeto.geometry = geometria;
  });
  const reflexao3 = new THREE.Matrix3().setFromMatrix4(reflexao);
  juntas.forEach((junta) => {
    junta.repouso.copy(junta.no.quaternion);
    junta.eixo.applyMatrix3(reflexao3).negate();
  });
}

// modelo: o glTF carregado; materiais: { corpo, junta, preto } e, para a
// ferramenta na ponta, { placa, ripa, pino, etiqueta, laranja, cabos: [...] };
// espelho: o braço refletido
// (o do outro lado do corredor). Devolve: grupo (pôr na cena), posar(ângulos
// por junta; sem nada, a de descanso), virarPara(ângulo em volta de y; 0 = +x),
// juntas, descanso (os ângulos da pose de descanso) e fimFerramenta (a ponta
// do pino, ou null).
export function criarBraco(modelo, materiais, { espelho = false } = {}) {
  const copia = modelo.scene.clone(true);
  const raiz = copia.getObjectByName('braco') ?? copia;
  const { pose = [] } = raiz.userData;
  // Os cabos do arquivo (cabo0, cabo1...) com as cores de materiais.cabos.
  const material = (nome) => {
    const cabo = /^cabo(\d+)$/.exec(nome);
    if (cabo && materiais.cabos?.length) return materiais.cabos[Number(cabo[1]) % materiais.cabos.length];
    return materiais[nome] ?? materiais.corpo;
  };
  copia.traverse((objeto) => {
    if (objeto.isMesh) objeto.material = material(objeto.material.name);
  });

  const juntas = [];
  copia.traverse((objeto) => {
    if (objeto.userData.junta === undefined) return;
    juntas[objeto.userData.junta] = {
      no: objeto,
      repouso: objeto.quaternion.clone(),
      eixo: new THREE.Vector3().fromArray(objeto.userData.eixo),
    };
  });
  const fimFerramenta = copia.getObjectByName('fimFerramenta');
  if (espelho && juntas.length > 1) espelhar(copia, juntas);
  copia.scale.setScalar(ESCALA);

  // O grupo de fora gira o braço inteiro em volta da base.
  const grupo = new THREE.Group();
  grupo.add(copia);

  const giro = new THREE.Quaternion();
  function posar(angulos = pose) {
    juntas.forEach(({ no, repouso, eixo }, k) => {
      giro.setFromAxisAngle(eixo, angulos[k] ?? 0);
      no.quaternion.copy(repouso).multiply(giro);
    });
  }

  // Para onde o braço aponta (no plano do chão), sem girar: perpendicular ao
  // eixo do ombro, para o lado da ponta na pose de descanso.
  function acharFrente() {
    posar();
    grupo.updateMatrixWorld(true);
    const eixo = juntas[1].eixo.clone().transformDirection(juntas[1].no.matrixWorld);
    const ponta = (fimFerramenta ?? juntas[juntas.length - 1].no).getWorldPosition(new THREE.Vector3());
    ponta.y = 0;
    ponta.addScaledVector(eixo, -ponta.dot(eixo));
    return Math.atan2(-ponta.z, ponta.x);
  }
  const frente = juntas.length > 1 ? acharFrente() : 0;

  // Gira o braço inteiro para apontar para o ângulo pedido.
  function virarPara(angulo) {
    grupo.rotation.y = angulo - frente;
  }

  posar();
  return { grupo, juntas, posar, virarPara, descanso: pose, fimFerramenta };
}

// Uma fileira de braços desenhada com cópias (InstancedMesh): uma malha de
// cópias para cada peça do modelo, todos os braços numa chamada por peça (e
// outra por peça para os espelhados). lugares: [{ x, y, z, angulo, espelho }]
// (angulo como em virarPara; z é lido a cada vez, a cena pode acertá-lo depois).
// atualizar(angulosDe) refaz as matrizes (a cada quadro, quando os braços se
// mexem); angulosDe(i) devolve os ângulos das juntas do braço i (sem nada, a de
// descanso). pontaDe(i, angulos) diz onde fica a ponta do pino do braço i com
// esses ângulos, em coordenadas da cena (null sem ferramenta).
export function criarFileira(modelo, materiais, lugares) {
  const grupo = new THREE.Group();
  const qual = [];
  const moldes = [false, true]
    .map((espelho) => {
      const indices = lugares.map((lugar, i) => (Boolean(lugar.espelho) === espelho ? i : -1)).filter((i) => i >= 0);
      if (!indices.length) return null;
      const molde = criarBraco(modelo, materiais, { espelho });
      const pecas = [];
      molde.grupo.traverse((objeto) => {
        if (objeto.isMesh) pecas.push(objeto);
      });
      const copias = pecas.map((peca) => {
        const malha = new THREE.InstancedMesh(peca.geometry, peca.material, indices.length);
        malha.frustumCulled = false;
        grupo.add(malha);
        return malha;
      });
      const conjunto = { molde, indices, pecas, copias };
      indices.forEach((i) => {
        qual[i] = conjunto;
      });
      return conjunto;
    })
    .filter(Boolean);

  function colocar(i, angulos) {
    const lugar = lugares[i];
    const { molde } = qual[i];
    molde.grupo.position.set(lugar.x, lugar.y, lugar.z);
    molde.virarPara(lugar.angulo);
    molde.posar(angulos);
    molde.grupo.updateMatrixWorld(true);
    return molde;
  }

  function atualizar(angulosDe = () => undefined) {
    moldes.forEach(({ indices, pecas, copias }) => {
      indices.forEach((i, k) => {
        colocar(i, angulosDe(i));
        pecas.forEach((peca, p) => copias[p].setMatrixAt(k, peca.matrixWorld));
      });
      copias.forEach((copia) => {
        copia.instanceMatrix.needsUpdate = true;
      });
    });
  }

  function pontaDe(i, angulos) {
    const molde = colocar(i, angulos);
    return molde.fimFerramenta ? molde.fimFerramenta.getWorldPosition(new THREE.Vector3()) : null;
  }

  atualizar();
  return { grupo, atualizar, pontaDe, quantidade: lugares.length, descanso: moldes[0]?.molde.descanso ?? [] };
}

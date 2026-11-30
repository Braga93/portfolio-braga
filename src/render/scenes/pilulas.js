// Cena provisória das pílulas: duas mãos (placas) abertas, uma com a pílula
// vermelha e outra com a azul. As mãos de verdade entram na B8.
//
// Cores do roteiro (data/cores.js): a esperança está morta, e a cor some quase
// toda; o mundo fica frio e cinza. Sobram as duas pílulas, as únicas cores
// fortes, que acendem de leve (PILULA_VERMELHA e PILULA_AZUL, iguais em
// qualquer roteiro).

import * as THREE from 'three/webgpu';
import { criarCamera, criarTrilho } from './trilho.js';
import { PILULA_VERMELHA, PILULA_AZUL } from '../../data/cores.js';

// Quanto as pílulas acendem por conta própria: passa um pouco do branco e
// vaza em bloom (pos/cadeia.js).
const BRILHO_PILULA = 2;

export function criarPilulas() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  cena.fog = new THREE.Fog(new THREE.Color(), 7, 20);
  // Pouca luz em volta: só uma luz fria de cima recorta as mãos no escuro.
  const ambiente = new THREE.HemisphereLight('#ffffff', '#000000', 0.55);
  const chave = new THREE.DirectionalLight('#ffffff', 1.6);
  chave.position.set(-1, 4, 2);
  cena.add(ambiente, chave);

  const pele = new THREE.MeshLambertNodeMaterial();
  const palma = new THREE.BoxGeometry(1.6, 0.3, 1.8);
  const pilula = new THREE.CapsuleGeometry(0.22, 0.5, 6, 12);

  function mao(lado, cor) {
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(palma, pele));
    const comprimido = new THREE.Mesh(
      pilula,
      new THREE.MeshLambertNodeMaterial({ color: cor, emissive: cor, emissiveIntensity: BRILHO_PILULA }),
    );
    comprimido.rotation.z = Math.PI / 2;
    comprimido.position.y = 0.38;
    grupo.add(comprimido);
    grupo.position.set(lado * 1.6, -0.8, 0);
    grupo.rotation.z = lado * -0.15;
    cena.add(grupo);
    return comprimido;
  }

  const vermelha = mao(-1, PILULA_VERMELHA);
  const azul = mao(1, PILULA_AZUL);

  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [[0, 1.5, 9], [0, 1, 7], [0, 0.8, 5.5]],
    alvos: [[0, -0.4, 0], [0, -0.4, 0], [0, -0.4, 0]],
  });

  function atualizar(segundos, progresso, estado) {
    const movimento = estado.reduzirMovimento ? 0 : 1;
    vermelha.position.y = 0.38 + Math.sin(segundos * 1.5) * 0.05 * movimento;
    azul.position.y = 0.38 + Math.sin(segundos * 1.5 + Math.PI) * 0.05 * movimento;
  }

  function pintar({ cores }) {
    const sombra = new THREE.Color(cores.sombra);
    const fundo = sombra.clone().lerp(new THREE.Color(cores.atmosfera), 0.5);
    cena.background.copy(fundo);
    cena.fog.color.copy(fundo);
    ambiente.color.set(cores.recorte);
    ambiente.groundColor.copy(sombra);
    chave.color.set(cores.brilho);
    pele.color.set(cores.atmosfera).lerp(new THREE.Color(cores.recorte), 0.5);
  }

  return { cena, camera, posicionar, atualizar, pintar };
}

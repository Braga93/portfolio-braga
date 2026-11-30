// Gera os arquivos de teste do carregamento (A6) em public/teste-carga/:
// - cabeca-draco.glb:  a cabeça do busto provisório do hero, com Draco;
// - corpo-meshopt.glb: pescoço e ombros, com Meshopt;
// - padrao.ktx2:       textura 128 × 128 com uma grade fina, em KTX2 sem
//                      compressão Basis (para isso falta o codificador, que
//                      entra quando chegarem as texturas de verdade).
// São as mesmas formas que a cena do hero desenhava em código, então nada muda
// na tela: o teste é o caminho de carga. Saem quando o retrato entrar (B2).
//
// Uso: node tools/gerar-teste-carga.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createDefaultContainer,
  write as escreverKtx2,
  VK_FORMAT_R8G8B8A8_SRGB,
  KHR_DF_MODEL_RGBSDA,
  KHR_DF_PRIMARIES_BT709,
  KHR_DF_TRANSFER_SRGB,
  KHR_DF_FLAG_ALPHA_STRAIGHT,
  KHR_DF_CHANNEL_RGBSDA_RED,
  KHR_DF_CHANNEL_RGBSDA_GREEN,
  KHR_DF_CHANNEL_RGBSDA_BLUE,
  KHR_DF_CHANNEL_RGBSDA_ALPHA,
} from 'three/addons/libs/ktx-parse.module.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { draco, meshopt } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const destino = join(raiz, 'public', 'teste-carga');
mkdirSync(destino, { recursive: true });

// Uma geometria do three.js vira um glTF de uma malha só.
function documentoDe(geometria, nome) {
  const documento = new Document();
  const buffer = documento.createBuffer();
  const acessor = (array, tipo) => documento.createAccessor().setArray(array).setType(tipo).setBuffer(buffer);
  const primitiva = documento
    .createPrimitive()
    .setAttribute('POSITION', acessor(new Float32Array(geometria.attributes.position.array), 'VEC3'))
    .setAttribute('NORMAL', acessor(new Float32Array(geometria.attributes.normal.array), 'VEC3'))
    .setAttribute('TEXCOORD_0', acessor(new Float32Array(geometria.attributes.uv.array), 'VEC2'));
  if (geometria.index) primitiva.setIndices(acessor(new Uint32Array(geometria.index.array), 'SCALAR'));
  const malha = documento.createMesh(nome).addPrimitive(primitiva);
  documento.createScene().addChild(documento.createNode(nome).setMesh(malha));
  return documento;
}

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression, EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({
    'draco3d.encoder': await draco3d.createEncoderModule(),
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });
await MeshoptEncoder.ready;

// Cabeça (Draco). Mesmas medidas da cena provisória do hero.
const cabeca = new THREE.IcosahedronGeometry(1.1, 1);
const docCabeca = documentoDe(cabeca, 'cabeca');
await docCabeca.transform(draco());
writeFileSync(join(destino, 'cabeca-draco.glb'), await io.writeBinary(docCabeca));

// Pescoço e ombros (Meshopt), já nas posições da cena.
const pescoco = new THREE.CylinderGeometry(0.45, 0.6, 1, 8).translate(0, -0.9, 0);
const ombros = new THREE.BoxGeometry(3.2, 0.7, 1).translate(0, -1.6, 0);
const corpo = mergeGeometries([pescoco, ombros]);
const docCorpo = documentoDe(corpo, 'corpo');
await docCorpo.transform(meshopt({ encoder: MeshoptEncoder }));
writeFileSync(join(destino, 'corpo-meshopt.glb'), await io.writeBinary(docCorpo));

// Textura: grade fina mais escura sobre o verde do busto, em sRGB.
const LADO = 128;
const pixels = new Uint8Array(LADO * LADO * 4);
for (let y = 0; y < LADO; y += 1) {
  for (let x = 0; x < LADO; x += 1) {
    const linha = x % 16 < 2 || y % 16 < 2;
    const i = (y * LADO + x) * 4;
    pixels.set(linha ? [0x7f, 0xa0, 0x80, 0xff] : [0x9c, 0xbb, 0x9d, 0xff], i);
  }
}
const ktx = createDefaultContainer();
ktx.vkFormat = VK_FORMAT_R8G8B8A8_SRGB;
ktx.typeSize = 1;
ktx.pixelWidth = LADO;
ktx.pixelHeight = LADO;
ktx.levelCount = 1;
ktx.levels = [{ levelData: pixels, uncompressedByteLength: pixels.byteLength }];
const dfd = ktx.dataFormatDescriptor[0];
dfd.colorModel = KHR_DF_MODEL_RGBSDA;
dfd.colorPrimaries = KHR_DF_PRIMARIES_BT709;
dfd.transferFunction = KHR_DF_TRANSFER_SRGB;
dfd.flags = KHR_DF_FLAG_ALPHA_STRAIGHT;
dfd.texelBlockDimension = [0, 0, 0, 0];
dfd.bytesPlane = [4, 0, 0, 0, 0, 0, 0, 0];
dfd.samples = [KHR_DF_CHANNEL_RGBSDA_RED, KHR_DF_CHANNEL_RGBSDA_GREEN, KHR_DF_CHANNEL_RGBSDA_BLUE, KHR_DF_CHANNEL_RGBSDA_ALPHA].map(
  (canal, k) => ({
    bitOffset: k * 8,
    bitLength: 7,
    channelType: canal,
    samplePosition: [0, 0, 0, 0],
    sampleLower: 0,
    sampleUpper: 255,
  }),
);
writeFileSync(join(destino, 'padrao.ktx2'), escreverKtx2(ktx));

console.log('arquivos de teste gerados em public/teste-carga/');

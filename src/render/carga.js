// Carregamento real dos arquivos das cenas, dentro do worker.
//
// Cada arquivo é baixado aqui mesmo, em pedaços, para o progresso contar os
// bytes que chegaram de verdade (a barra do preloader anda com a rede, não com
// a quantidade de arquivos). Os bytes prontos vão para os leitores do three.js:
// - glTF (.glb), com geometria comprimida por Meshopt;
// - KTX2, texturas comprimidas (Basis) ou não;
// - imagens comuns (WebP, PNG), que viram ImageBitmap sem mexer nas cores nem
//   no alfa (o retrato do hero lê os pixels de cada quadro);
// - HDR (RGBE), pelo leitor do three.js, que viram uma textura de dados em
//   meio float, como no original (a sonda de luz do corredor; os pixels ficam
//   em texture.image.data);
// - JSON.
// O decodificador de Basis vem de public/decodificadores/
// (tools/copiar-decodificadores.mjs); o de Meshopt é um módulo. (O de Draco saiu em
// 2026-12-15: nenhum modelo do site usa, e eram 345 KB a baixar.)
//
// Opções de teste (vindas da URL, com ?debug): "lento" limita a velocidade a
// tantos KB/s, para ver a barra andar; "semCache" pede tudo de novo à rede.

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { DataTexture, ImageBitmapLoader } from 'three/webgpu';
import { noSite } from '../data/base.js';

const DECODIFICADORES = noSite('/decodificadores/');

// Os leitores baixam seus decodificadores sozinhos, na primeira vez que
// precisam. Baixados antes por aqui, contam na barra; depois os leitores os
// pegam do cache do navegador. (O de Basis é usado pelas texturas KTX2
// comprimidas: as de verdade e as de dentro do glTF do corredor do original.)
const DECODIFICADORES_POR_TIPO = {
  gltf: ['basis/basis_transcoder.js', 'basis/basis_transcoder.wasm'],
  ktx2: ['basis/basis_transcoder.js', 'basis/basis_transcoder.wasm'],
};

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

function criarLeitores(renderer) {
  const ktx2 = new KTX2Loader().setTranscoderPath(`${DECODIFICADORES}basis/`).detectSupport(renderer);
  // No Chrome, no Firefox e no Edge do iPhone o three se engana de navegador (procura "Version/", que só o Safari escreve) e
  // lê as imagens de dentro do glTF com <img>, que não existe num worker: os prédios da queda ficavam lisos e sem janelas.
  const imagensNoWorker = (leitor) => {
    if (!leitor.textureLoader.isImageBitmapLoader) leitor.textureLoader = new ImageBitmapLoader(leitor.options.manager);
    return { name: 'imagens-no-worker' };
  };
  const gltf = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder).register(imagensNoWorker);
  const hdr = new HDRLoader();
  return {
    gltf: (bytes, url) => gltf.parseAsync(bytes, url.slice(0, url.lastIndexOf('/') + 1)),
    ktx2: (bytes) => new Promise((ok, erro) => ktx2.parse(bytes, ok, erro)),
    // largura: a imagem já nasce menor, na mesma proporção (recursos.js, num aparelho leve).
    imagem: (bytes, url, { largura }) =>
      createImageBitmap(new Blob([bytes]), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
        ...(largura && { resizeWidth: largura, resizeQuality: 'high' }),
      }),
    json: (bytes) => JSON.parse(new TextDecoder().decode(bytes)),
    hdr: (bytes) => {
      const { data, width, height, type, colorSpace, flipY, minFilter, magFilter, generateMipmaps } = hdr.parse(bytes);
      const textura = new DataTexture(data, width, height);
      Object.assign(textura, { type, colorSpace, flipY, minFilter, magFilter, generateMipmaps });
      textura.needsUpdate = true;
      return textura;
    },
    liberar() {
      ktx2.dispose();
    },
  };
}

// Baixa um arquivo em pedaços, avisando quantos bytes já chegaram.
async function baixar(url, { aoReceber, lento, semCache }) {
  const resposta = await fetch(url, { cache: semCache ? 'no-store' : 'default' });
  if (!resposta.ok) throw new Error(`${url}: ${resposta.status}`);
  const total = Number(resposta.headers.get('content-length')) || 0;
  aoReceber(0, total);
  const leitor = resposta.body.getReader();
  const pedacos = [];
  let recebidos = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    pedacos.push(value);
    if (lento) {
      // Rede lenta simulada: o pedaço "chega" aos poucos, um décimo de segundo
      // por vez, e a barra anda junto.
      const porPasso = lento * 1024 * 0.1;
      for (let feito = 0; feito < value.byteLength; feito += porPasso) {
        await esperar(100);
        aoReceber(recebidos + Math.min(feito + porPasso, value.byteLength), Math.max(total, recebidos + value.byteLength));
      }
    }
    recebidos += value.byteLength;
    aoReceber(recebidos, Math.max(total, recebidos));
  }
  const bytes = new Uint8Array(recebidos);
  let posicao = 0;
  for (const pedaco of pedacos) {
    bytes.set(pedaco, posicao);
    posicao += pedaco.byteLength;
  }
  return bytes.buffer;
}

// lista: [{ nome, url, tipo: 'gltf' | 'ktx2' | 'imagem' | 'hdr' | 'json', largura (só imagem) }]
// aoProgredir(fração de 0 a 1, dos bytes de todos os arquivos)
// Devolve { [nome]: resultado }. Um arquivo que falha vira null e um aviso:
// a cena usa a forma provisória no lugar, em vez de o site não abrir.
export async function carregarRecursos(arquivos, { renderer, aoProgredir = () => {}, lento = 0, semCache = false }) {
  const leitores = criarLeitores(renderer);
  // Os decodificadores que os tipos da lista vão pedir entram primeiro.
  const tipos = new Set(arquivos.map(({ tipo }) => tipo));
  const decodificadores = [...new Set([...tipos].flatMap((tipo) => DECODIFICADORES_POR_TIPO[tipo] ?? []))].map((caminho) => ({
    nome: null,
    url: `${DECODIFICADORES}${caminho}`,
    tipo: 'bruto',
  }));
  const lista = [...decodificadores, ...arquivos];
  const recebidos = new Array(lista.length).fill(0);
  const totais = new Array(lista.length).fill(0);
  const avisar = () => {
    const total = totais.reduce((s, v) => s + v, 0);
    // Antes de saber os tamanhos, conta pela quantidade de arquivos prontos.
    aoProgredir(total > 0 ? recebidos.reduce((s, v) => s + v, 0) / total : 0);
  };
  aoProgredir(0);

  const resultados = await Promise.all(
    lista.map(async (recurso, i) => {
      const { nome, url, tipo } = recurso;
      try {
        const bytes = await baixar(url, {
          lento,
          semCache,
          aoReceber: (r, t) => {
            recebidos[i] = r;
            totais[i] = t;
            avisar();
          },
        });
        return [nome, tipo === 'bruto' ? null : await leitores[tipo](bytes, url, recurso)];
      } catch (erro) {
        console.warn(`[carga] ${nome} (${url}) não carregou: ${erro?.message ?? erro}`);
        return [nome, null];
      }
    }),
  );
  leitores.liberar();
  aoProgredir(1);
  return Object.fromEntries(resultados.filter(([nome]) => nome !== null));
}

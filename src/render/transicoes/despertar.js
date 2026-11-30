// Despertar (queda → pílulas): a saída do sistema. A cidade termina como no
// original: um portal se abre na rua e a câmera avança até ele cobrir a tela
// (cidade/cidade.js). No original ele mostra a cena seguinte; aqui mostra a
// chuva de código da Matrix (codigo.js), e o despertar continua dali, pelo
// progresso t da transição (data/secoes.js):
// 1. a imagem da cidade (o portal já cobrindo a tela) dá lugar à chuva, que é
//    a mesma: sem emenda, mesmo se a câmera ainda não tiver alcançado o portal
//    (ela segue a rolagem com atraso);
// 2. a chuva fica cada vez mais densa;
// 3. as pílulas surgem do escuro, por baixo do código, que vai sumindo.
// Antes do portal, a primeira fase era um preto fechando das bordas para o
// centro; o portal ficou no lugar dele (pedido do Braga, 2026-11-29).

import { uniform, uv, mix, texture } from 'three/tsl';
import { suave, trecho, criarQuadro, desenharAmbas } from './comum.js';
import { telaDaBusca } from '../pos/lente.js';
import { corDoCodigo, ajustarCodigo, avancarCodigo, DENSIDADE_DO_PORTAL } from './codigo.js';

const paraUv = (p) => p.mul(0.5).add(0.5);
const doUv = (p) => p.sub(0.5).mul(2);

export function criarDespertar({ texA, texB }) {
  const u = {
    saida: uniform(0), // 0 = a imagem da cidade, 1 = só a chuva
    densidade: uniform(DENSIDADE_DO_PORTAL),
    codigo: uniform(1), // força do código
    revelarB: uniform(0), // as pílulas saindo do escuro
  };

  // O ponto da tela que a lente vai mostrar neste pixel (uv com y para baixo).
  const tela = paraUv(telaDaBusca(doUv(uv())));
  const corCodigo = corDoCodigo(tela, { densidade: u.densidade, forca: u.codigo });
  const corA = texture(texA, uv()).rgb;
  const corB = texture(texB, uv()).rgb.mul(u.revelarB);
  const quadro = criarQuadro(mix(corA, corB.add(corCodigo), u.saida));

  return {
    redimensionar(aspecto) {
      ajustarCodigo(aspecto);
    },
    compor(renderer, t, contexto) {
      // O código anda no tempo (está vivo); com reduzir movimento, fica parado.
      avancarCodigo(contexto.segundos ?? 0, contexto.reduzirMovimento);

      u.saida.value = suave(trecho(t, 0, 0.08));
      u.densidade.value = DENSIDADE_DO_PORTAL + (1 - DENSIDADE_DO_PORTAL) * suave(trecho(t, 0, 0.23));
      u.codigo.value = 1 - suave(trecho(t, 0.66, 0.97));
      u.revelarB.value = suave(trecho(t, 0.38, 0.92));

      desenharAmbas(contexto);
      quadro.render(renderer);
    },
  };
}

// Desintegração do retrato pelo mouse (B4): o buraco que o cursor abre.
//
// O que a gravação da referência mostra (material/medicao/ini-resumo.md e as
// folhas cmp-*.jpg, medidas com o cursor seguido quadro a quadro):
// - o buraco abre com qualquer movimento, até um curto e lento, e fica
//   inteiro em ~0,1 s; o raio quase não muda com a velocidade;
// - a borda tem 2 a 3 blocos de espessura, de blocos inclinados;
// - com o mouse andando, o escuro é só uma meia-lua na frente do cursor:
//   atrás dele, a área fica coberta pelos blocos voltando, inclinados;
// - passando rápido, vira um canal atrás do cursor que dura ~0,3 s, e blocos
//   são lançados na direção do movimento, para fora da cabeça;
// - os blocos empurrados se inclinam para o lado em que o mouse ia (os traços
//   ficam oblíquos, não retos do centro); girando o mouse, vira uma espiral;
// - a beirada de dentro do buraco tem uma linha fina, lisa e brilhante;
// - quando o mouse para, o anel encolhe em direção ao cursor e some em
//   ~0,3 s; os blocos ainda ficam inclinados, voltando, até ~0,9 s.
//
// Como: o mouse deixa um rastro, guardado bloco a bloco: a força dele (1 no
// caminho, caindo até 0 a RAIO blocos), que se apaga com o tempo, e de que
// lado do caminho o bloco está. Onde o rastro passa do LIMIAR, é buraco: os
// blocos dali vão para a beirada (os do meio mais longe, e a borda engrossa)
// e, quando o rastro apaga, voltam ao lugar, devagar. O rastro mais novo
// (perto do cursor) é o mais forte, então ao parar o buraco fecha em direção
// a ele. Quanto mais rápido o mouse, mais forte o rastro (dura mais: o canal)
// e mais longe os blocos são lançados para a frente.
//
// Tudo em blocos do retrato e segundos. As texturas ficam na placa de vídeo;
// o processador só passa o mouse e o tempo.

import * as THREE from 'three/webgpu';
import { texture, uniform, uv, vec2, vec4, float, clamp, dot, length, exp, max, step, hash, floor, mix, normalize, sin, cos, smoothstep, log } from 'three/tsl';

const RAIO = 14; // alcance do rastro, em blocos
const LIMIAR = 0.32; // buraco onde o rastro passa disto: raio de RAIO × (1 − LIMIAR) ≈ 9,5 blocos
// Segundos: o rastro cai com exp(−t / DURACAO). Devagar, o buraco atrás do
// cursor fecha logo (~0,1 s); rápido, o rastro nasce mais forte, 1 + (v /
// VELOCIDADE_CANAL)² (v em blocos por segundo), até REFORCO_MAXIMO, e o canal
// dura mais (até ~0,3 s). Sem o teto, uma chicotada deixava o rastro até 16
// vezes mais forte, e os canais ficavam abertos e se ramificando.
const DURACAO = 0.22;
const VELOCIDADE_CANAL = 60;
const REFORCO_MAXIMO = 1.6;
// Segundos: a direção do mouse e a forma do buraco (meia-lua ou anel) mudam
// com esta suavidade, para movimentos pequenos não fazerem o buraco tremer.
const SUAVIZAR_DIRECAO = 0.08;
const SUAVIZAR_FORMA = 0.12;
// Por onde o mouse passou, os blocos ficam agitados (inclinados, mesmo já de
// volta ao lugar) por até AGITACAO segundos: a massa de blocos inclinados atrás
// do cursor, na referência.
const AGITACAO = 1.1;
// Blocos lançados na direção do movimento, em blocos, com o mouse a
// VELOCIDADE_CANAL (até 1,5 vez isso mais rápido).
const LANCAR = 5;
// Arrasto: além de ir para a beirada, cada bloco anda na direção em que o
// mouse ia quando passou por ele, esta fração do quanto ele sai do lugar (os
// traços se inclinam ~35°; girando o mouse, o redemoinho).
const ARRASTAR = 1;
const COMPRIMIR = 0.4; // os blocos do meio do buraco param esta fração do raio além da beirada
// Na referência a borda é irregular e há blocos soltos dentro do buraco: o
// alcance de cada bloco vai de 1 − ESPALHAR a 1 (a maioria perto de 1).
const ESPALHAR = 0.3;
// E a borda da frente (para onde o mouse vai) é a mais grossa: os blocos à
// frente vão até 1 + FRENTE vezes mais longe.
const FRENTE = 0.3;
const ABRIR = 14; // rad/s: a mola que leva os blocos para a borda (~0,2 s, devagar: líquido)
const VOLTAR = 18; // rad/s: a mola que traz de volta (rápida: fechado o rastro, o retrato se recompõe logo)
// O miolo do buraco não fica vazio: esta fração dos blocos fica solta dentro
// dele, cada um indo só até SOLTO_ALCANCE (sorteado) do caminho até a borda;
// a cena os desenha mais escuros (como o miolo da referência, 52,5–53,9 s).
const SOLTOS = 0.4;
const SOLTO_ALCANCE = 0.6;
const VARIACAO_VOLTA = 0.6; // parte dos blocos volta mais devagar
const AMORTECIMENTO = 0.85; // fração do amortecimento crítico

// Quadro de tela cheia que grava os quatro canais exatamente como estão,
// negativos inclusive (deslocamentos e direções para cima e para a esquerda).
// Pelo colorNode de um material comum, os negativos chegavam como zero (só a
// direita e para baixo funcionavam); o fragmentNode grava o valor direto.
function criarQuadro(saida) {
  const material = new THREE.NodeMaterial();
  material.depthTest = false;
  material.depthWrite = false;
  material.blending = THREE.NoBlending;
  material.fragmentNode = saida;
  return new THREE.QuadMesh(material);
}

// Agitação de um bloco (0 a 1) a partir da força do rastro nele: a força cai
// com exp(−t / DURACAO), então dela sai há quanto tempo o mouse passou ali.
export function agitacaoDoRastro(forca) {
  const idade = log(max(forca, 1e-7)).negate().mul(DURACAO);
  return float(1).sub(smoothstep(0.05, AGITACAO, idade)).mul(step(1e-7, forca));
}

// 1 para os blocos que ficam soltos dentro do buraco (ij: coluna e linha do
// bloco no retrato). A cena usa o mesmo sorteio para escurecê-los.
export function soltoDoBloco(ij) {
  return step(hash(ij.x.mul(53).add(ij.y.mul(4513)).add(0.25)), float(SOLTOS));
}

function criarAlvo(largura, altura, filtro = THREE.NearestFilter) {
  return new THREE.RenderTarget(largura, altura, {
    type: THREE.HalfFloatType,
    minFilter: filtro,
    magFilter: filtro,
    depthBuffer: false,
  });
}

export function criarBuraco({ BX, BY }) {
  // rastro: r = força (apagando), g = distância ao caminho, ba = de que lado.
  const rastros = [criarAlvo(BX, BY), criarAlvo(BX, BY)];
  // arrasto: rg = para onde o mouse ia quando passou pelo bloco.
  const arrastos = [criarAlvo(BX, BY), criarAlvo(BX, BY)];
  // estado: rg = deslocamento do bloco, ba = velocidade dele.
  const estados = [criarAlvo(BX, BY), criarAlvo(BX, BY)];
  // abertura: r = quantos blocos para dentro da beirada do buraco (negativo
  // fora dele), g = 1 onde o buraco vale (0 atrás do cursor andando), b = raio
  // do buraco ali (o rastro fechando tem raio pequeno), com
  // filtro linear: a cena desenha a linha da beirada a partir dela.
  const abertura = criarAlvo(BX, BY, THREE.LinearFilter);
  let ras = 0;
  let est = 0;

  const u = {
    dt: uniform(0),
    manter: uniform(1), // quanto do rastro sobra neste passo
    a: uniform(new THREE.Vector2()), // trecho do mouse neste quadro, em blocos do retrato
    b: uniform(new THREE.Vector2()),
    ativo: uniform(0), // 0 a 1: o mouse está abrindo buraco
    direcao: uniform(new THREE.Vector2()), // para onde o mouse vai (suavizada, × ativo; até 1)
    reforco: uniform(1), // força do rastro de agora: mais rápido, mais forte
    lancar: uniform(0), // blocos lançados para a frente, em blocos
    soFrente: uniform(0), // 0 a 1: andando sem pressa, o buraco é só a meia-lua da frente
  };

  // Uma leitura de textura cujo valor (qual alvo) o passo troca a cada quadro.
  const leitura = () => texture(new THREE.Texture(), uv());
  const centro = uv().mul(vec2(BX, BY)); // centro do bloco no lugar dele
  const ij = floor(centro);
  const sorteio = hash(ij.x.mul(7919).add(ij.y.mul(31)));

  // 1. Rastro: o antigo apagando, ou o trecho de agora, o que for mais forte.
  const rastroAntes = leitura();
  const forcaAntes = rastroAntes.r.mul(u.manter);
  const antes = forcaAntes.mul(clamp(float(1).sub(rastroAntes.g.div(RAIO)), 0, 1));
  const ba = u.b.sub(u.a);
  const h = clamp(dot(centro.sub(u.a), ba).div(max(dot(ba, ba), 1e-6)), 0, 1);
  const doCaminho = centro.sub(u.a.add(ba.mul(h)));
  const distancia = length(doCaminho);
  // Bem em cima do caminho, o lado é sorteado (os blocos se espalham).
  const angulo = sorteio.mul(6.2832);
  const lado = mix(vec2(cos(angulo), sin(angulo)), normalize(doCaminho.add(vec2(1e-5, 0))), smoothstep(0.05, 0.5, distancia));
  const forcaAgora = u.ativo.mul(u.reforco);
  const agora = forcaAgora.mul(clamp(float(1).sub(distancia.div(RAIO)), 0, 1));
  // Qual traço o bloco guarda. Onde algum dos dois abre buraco, fica o que abre
  // mais fundo: um traço novo ao lado não reescreve o buraco anterior, que fecha
  // sozinho, no tempo dele. Fora de buraco, fica o mais forte ali (a agitação).
  const fundoAntes = float(RAIO).mul(float(1).sub(float(LIMIAR).div(clamp(forcaAntes, 1e-3, 1)))).sub(rastroAntes.g);
  const fundoAgora = float(RAIO).mul(float(1).sub(float(LIMIAR).div(clamp(forcaAgora, 1e-3, 1)))).sub(distancia);
  const algumBuraco = step(0, max(fundoAntes, fundoAgora));
  const trocar = mix(step(antes, agora), step(fundoAntes, fundoAgora), algumBuraco).mul(step(1e-4, agora));
  const passoRastro = criarQuadro(mix(vec4(forcaAntes, rastroAntes.g, rastroAntes.b, rastroAntes.a), vec4(forcaAgora, distancia, lado), trocar));
  // O arrasto guarda, de cada bloco, o mouse de quando o traço dele foi
  // escrito: a direção (rg) e quanto lançar (b). Assim um movimento novo não
  // mexe nos buracos que ficaram para trás.
  const arrastoAntes = leitura();
  const passoArrasto = criarQuadro(mix(vec4(arrastoAntes.xy, arrastoAntes.z, 1), vec4(u.direcao, u.lancar, 1), trocar));

  // 2. Blocos: cada um vai para onde o rastro manda, com uma mola.
  const rastro = leitura();
  const estadoAntes = leitura();
  const desloc = estadoAntes.xy;
  const vel = estadoAntes.zw;
  // Raio do buraco com a força de agora (negativo = sem buraco). Força acima
  // de 1 não aumenta o buraco, só o faz durar mais.
  const raioBuraco = float(RAIO).mul(float(1).sub(float(LIMIAR).div(clamp(rastro.r, 1e-3, 1))));
  // Andando sem pressa, atrás do cursor não abre: os blocos dali voltam. Só
  // perto do cursor (os buracos que ficaram para trás fecham no tempo deles).
  const arrasto = leitura();
  const paraFrente = u.direcao.div(max(length(u.direcao), 1e-3));
  const naFrente = smoothstep(float(-0.3 * RAIO), float(0.1 * RAIO), dot(centro.sub(u.b), paraFrente));
  const pertoDoCursor = float(1).sub(smoothstep(RAIO * 1.3, RAIO * 2.2, length(centro.sub(u.b))));
  const soNaFrente = mix(float(1), naFrente, u.soFrente.mul(pertoDoCursor));
  const dentro = max(raioBuraco.sub(rastro.g), 0).mul(soNaFrente);
  const alcance = float(1).sub(hash(ij.x.mul(13).add(ij.y.mul(7919)).add(0.5)).pow(3).mul(ESPALHAR));
  const frente = float(1).add(max(dot(rastro.ba, arrasto.xy), 0).mul(FRENTE));
  // Lançados: os do meio do buraco vão mais para a frente.
  const lancado = arrasto.xy.mul(arrasto.z).mul(dentro.div(max(raioBuraco, 1e-3)));
  const arrastado = arrasto.xy.mul(dentro.mul(ARRASTAR));
  const ficar = mix(float(1), hash(ij.x.mul(97).add(ij.y.mul(331)).add(0.75)).mul(SOLTO_ALCANCE), soltoDoBloco(ij));
  const alvo = rastro.ba
    .mul(dentro.mul(1 + COMPRIMIR).mul(alcance).mul(frente))
    .add(lancado.add(arrastado).mul(alcance))
    .mul(ficar);
  // Saindo, a mola é forte; voltando, mais fraca, e mais ainda em uns poucos.
  const saindo = step(length(desloc), length(alvo));
  const omega = mix(float(VOLTAR).mul(float(1).sub(sorteio.pow(3).mul(VARIACAO_VOLTA))), float(ABRIR), saindo);
  const aceleracao = alvo.sub(desloc).mul(omega.mul(omega)).sub(vel.mul(omega.mul(2 * AMORTECIMENTO)));
  const novaVel = vel.add(aceleracao.mul(u.dt));
  const novoDesloc = desloc.add(novaVel.mul(u.dt));
  // Quase parado e quase no lugar: volta exatamente ao lugar.
  const parado = step(length(novoDesloc), 0.02).mul(step(length(novaVel), 0.1)).mul(step(length(alvo), 1e-3));
  const passoBlocos = criarQuadro(vec4(novoDesloc, novaVel).mul(float(1).sub(parado)));
  const passoAbertura = criarQuadro(vec4(max(raioBuraco.sub(rastro.g), -2), soNaFrente, max(raioBuraco, 0), 1));

  const passoZerar = criarQuadro(vec4(0, 0, 0, 0));
  let zerarNoProximo = true;
  // A direção do mouse suavizada (não unitária: tremendo para todo lado, ela
  // encolhe, e o buraco fica redondo e parado, em vez de pular de forma).
  const direcaoSuave = new THREE.Vector2();

  const desenhar = (renderer, quadro, alvoDesenho) => {
    renderer.setRenderTarget(alvoDesenho);
    quadro.render(renderer);
  };

  return {
    // Textura com o estado mais novo dos blocos: rg = deslocamento, ba = velocidade.
    get estado() {
      return estados[est].texture;
    },

    // Textura com o rastro mais novo: r = força, g = distância, ba = lado.
    get rastro() {
      return rastros[ras].texture;
    },

    // Quantos blocos o buraco está aberto em cada ponto (filtro linear).
    get abertura() {
      return abertura.texture;
    },

    zerar() {
      zerarNoProximo = true;
    },

    // mouse: { a, b } (o trecho percorrido neste quadro, em blocos do retrato),
    // ativo (0 a 1: abrindo buraco), rapidez (blocos por segundo). dt em segundos.
    passo(renderer, dt, mouse) {
      if (zerarNoProximo) {
        [...rastros, ...arrastos, ...estados, abertura].forEach((alvoZerar) => desenhar(renderer, passoZerar, alvoZerar));
        direcaoSuave.set(0, 0);
        u.soFrente.value = 0;
        zerarNoProximo = false;
      }
      if (dt <= 0) return;
      u.dt.value = dt;
      u.manter.value = Math.exp(-dt / DURACAO);
      u.a.value.copy(mouse.a);
      u.b.value.copy(mouse.b);
      u.ativo.value = mouse.ativo;
      const relativa = (mouse.rapidez ?? 0) / VELOCIDADE_CANAL;
      u.reforco.value = Math.min(1 + relativa * relativa, REFORCO_MAXIMO);
      u.lancar.value = LANCAR * Math.min(relativa, 1.5);
      const dx = mouse.b.x - mouse.a.x;
      const dy = mouse.b.y - mouse.a.y;
      const passo = Math.hypot(dx, dy);
      if (passo > 0.05) direcaoSuave.lerp({ x: dx / passo, y: dy / passo }, 1 - Math.exp(-dt / SUAVIZAR_DIRECAO));
      else direcaoSuave.multiplyScalar(Math.exp(-dt / 0.15));
      u.direcao.value.copy(direcaoSuave).multiplyScalar(mouse.ativo);
      // Só a meia-lua andando devagar ou médio; rápido, abre o canal; parando
      // ou tremendo (a direção encolhendo), o anel inteiro. Muda devagar.
      const devagar = 1 - Math.min(Math.max((relativa - 0.8) / 0.6, 0), 1);
      const alvoSoFrente = Math.min(u.direcao.value.length(), 1) * devagar;
      u.soFrente.value += (alvoSoFrente - u.soFrente.value) * (1 - Math.exp(-dt / SUAVIZAR_FORMA));

      // O rastro e o arrasto trocam juntos (a mesma condição, do rastro antigo).
      rastroAntes.value = rastros[ras].texture;
      arrastoAntes.value = arrastos[ras].texture;
      desenhar(renderer, passoRastro, rastros[1 - ras]);
      desenhar(renderer, passoArrasto, arrastos[1 - ras]);
      ras = 1 - ras;

      rastro.value = rastros[ras].texture;
      arrasto.value = arrastos[ras].texture;
      estadoAntes.value = estados[est].texture;
      desenhar(renderer, passoBlocos, estados[1 - est]);
      est = 1 - est;
      desenhar(renderer, passoAbertura, abertura);
    },
  };
}

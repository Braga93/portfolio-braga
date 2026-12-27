// A sala de um projeto, desenhada no próprio painel dele: fechada, ele mostra a capa; abrindo, ela encolhe até o lugar
// dela no alto do centro, e aparecem as vizinhas, em fila e um pouco viradas, como na sala do original
// (material/medicao/b5-resumo.md). Em volta, o escuro com a cor da foto do meio, e embaixo o reflexo delas no chão.
//
// As contas são em larguras de foto, com a do meio em 0: cada foto é um plano num arco que se afasta para os lados, e
// cada ponto do painel é um raio de uma câmera a CAMERA dela. Elas dão a volta: a que sai de um lado entra do outro,
// sempre fora da tela.
import * as THREE from 'three/webgpu';
import { Fn, If, clamp, dFdx, dFdy, exp, float, length, max, min, mix, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { Mola, amortecer } from '../animacao/amortecer.js';
import { soltarDepoisDeSubir } from '../aparelho.js';

export const PROPORCAO_FOTO = 1600 / 1012;
const CAMERA = 2.4; // distância até a foto do meio
const ARCO = { angulo: THREE.MathUtils.degToRad(13), distancia: 1.16 }; // de uma foto à seguinte
const RAIO = ARCO.distancia / Math.sin(ARCO.angulo);
const VIZINHA = 0.34; // a luz de uma foto que não é a do meio
const MOLA = { frequencia: 1.45, amortecimento: 0.94 }; // passa um nada do ponto e volta
const CHEGA = 0.18; // segundos de uma foto que acaba de baixar até aparecer
const MOUSE = { quanto: 0.045, tau: 0.35 }; // o quanto a fila cede ao mouse, em fotos
const CHAO = 0.03; // da beirada de baixo da foto ao chão
const REFLEXO = { luz: 0.2, some: 0.19, daTela: 0.45 }; // (some antes do texto, que fica embaixo; o de uma tela, mais fraco: as letras dela viravam sujeira no chão)
const FIO = 0.1; // o fio de luz na beirada: solta do escuro uma foto escura
// A luz no escuro em volta: quase a mesma para uma foto clara e para uma escura ("meio": de onde ela começa a segurar).
// (De uma tela de dentro do projeto vem só um resto da cor: o roxo ou o vermelho de um aplicativo tingiam a sala.)
const AMBIENTE = { luz: 0.075, meio: 0.22, nivel: 5, corDaTela: 0.2 };

// A volta mais curta entre n.
const volta = (d, n) => d - n * Math.round(d / n);

function texturaDe(imagem) {
  const textura = new THREE.Texture(imagem);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.flipY = false;
  textura.anisotropy = 8;
  if (imagem) textura.needsUpdate = true;
  soltarDepoisDeSubir(textura);
  return textura;
}

// alvo: o retângulo da foto na sala, no uv do painel (centro e meia medida); fundo: a cor da sala; lista: as fotos, de
// data/projetos.js.
export function criarSala({ capa, lista, alvo, fundo }) {
  const quantas = lista.length;
  const aberta = uniform(0);
  const chao = uniform(1); // o reflexo, que some com a foto ampliada
  const fotos = Array.from({ length: quantas }, (_, i) => {
    const textura = texturaDe(i === 0 ? capa : null);
    return {
      textura,
      node: texture(textura),
      chegou: i === 0 && Boolean(capa),
      tem: uniform(i === 0 && capa ? 1 : 0),
      // O plano dela: seno e cosseno do giro, e o centro (x, e o quanto se afasta).
      plano: uniform(new THREE.Vector4(0, 1, 0, 0)),
      luz: uniform(1),
      noMeio: uniform(i === 0 ? 1 : 0),
      claro: lista[i].luz,
      corDaLuz: lista[i].tela ? AMBIENTE.corDaTela : 1,
      reflete: lista[i].tela ? REFLEXO.daTela : 1,
    };
  });

  // Onde o raio pelo ponto (x, y) cai na foto: de 0 a 1, com o y para baixo, como na imagem.
  const naFoto = ({ plano }, x, y) => {
    const { x: s, y: c, z: cx, w: longe } = plano;
    const t = c.mul(longe.add(CAMERA)).sub(cx.mul(s)).div(c.mul(CAMERA).sub(x.mul(s)));
    const u = x.mul(t).sub(cx).mul(c).sub(t.oneMinus().mul(CAMERA).add(longe).mul(s));
    return vec2(u.add(0.5), float(0.5).sub(y.mul(t).mul(PROPORCAO_FOTO)));
  };
  // 1 dentro da foto, com a beirada da largura de "borda".
  const dentroDe = (p, borda) => {
    const q = min(p, p.oneMinus());
    return smoothstep(0, borda.x, q.x).mul(smoothstep(0, borda.y, q.y));
  };

  const cor = Fn(() => {
    const retangulo = mix(vec4(0.5, 0.5, 0.5, 0.5), alvo, aberta);
    const local = uv().sub(retangulo.xy).div(retangulo.zw.mul(2));
    const x = local.x;
    const y = local.y.div(PROPORCAO_FOTO);
    const saida = vec3(fundo).toVar();
    const lugares = fotos.map((foto) => naFoto(foto, x, y).toVar());
    const bordas = lugares.map((p) => max(vec2(dFdx(p.x).abs().add(dFdy(p.x).abs()), dFdx(p.y).abs().add(dFdy(p.y).abs())).mul(1.2).mul(aberta), 1e-5).toVar());

    If(aberta.greaterThan(0), () => {
      // A luz da foto do meio no escuro em volta: ela mesma, tão borrada que só sobra a cor.
      const longe = length(vec2(x.mul(0.62), y.mul(1.05)));
      const halo = exp(longe.mul(longe).mul(-1.9)).mul(AMBIENTE.luz).mul(aberta);
      const luzEmVolta = vec3(0).toVar();
      // (Colhida perto do lado de cada vão: do miolo, a luz de uma foto escura na beirada acendia os vãos mais que ela.)
      const p = clamp(vec2(x.mul(0.75).add(0.5), float(0.5).sub(y.mul(0.42))), 0.12, 0.88);
      const d = 0.09;
      for (const { node, tem, noMeio, corDaLuz } of fotos) If(noMeio.greaterThan(0), () => {
        const media = [vec2(d, d), vec2(-d, d), vec2(d, -d), vec2(-d, -d), vec2(d * 1.7, 0), vec2(-d * 1.7, 0), vec2(0, d * 1.7), vec2(0, -d * 1.7)].map((v) => node.sample(p.add(v)).level(AMBIENTE.nivel).rgb).reduce((a, b) => a.add(b));
        const cinza = media.dot(vec3(0.2126, 0.7152, 0.0722));
        luzEmVolta.addAssign(mix(vec3(cinza), media, corDaLuz).mul(0.125).mul(noMeio).mul(tem));
      });
      saida.addAssign(luzEmVolta.mul(halo).div(luzEmVolta.dot(vec3(0.2126, 0.7152, 0.0722)).add(AMBIENTE.meio)));
      // O chão: as fotos de cabeça para baixo, mais borradas e mais fracas quanto mais longe do pé delas.
      const pe = float(-0.5 / PROPORCAO_FOTO - CHAO);
      const abaixo = pe.sub(y).toVar();
      If(abaixo.greaterThan(0), () => {
        const some = smoothstep(REFLEXO.some, 0, abaixo).mul(REFLEXO.luz).mul(aberta).mul(chao);
        for (const foto of fotos) {
          const q = naFoto(foto, x, pe.add(abaixo)).toVar();
          const borrao = abaixo.mul(9).add(1.5);
          const beirada = vec2(abaixo.mul(0.16).add(0.012));
          saida.addAssign(foto.node.sample(clamp(q, 0, 1)).level(borrao).rgb.mul(dentroDe(q, beirada)).mul(foto.luz).mul(some).mul(foto.reflete).mul(foto.tem));
        }
      });
    });

    fotos.forEach(({ node, tem, luz, claro }, i) => {
      const imagem = node.sample(clamp(lugares[i], 0, 1)).rgb.mul(claro);
      const vazia = mix(vec3(0.5), vec3(fundo).mul(2.2), aberta); // ainda sem a foto
      const dentro = dentroDe(lugares[i], bordas[i]);
      const fio = dentroDe(lugares[i], bordas[i].mul(2.6)).oneMinus().mul(FIO).mul(aberta);
      saida.assign(mix(saida, mix(vazia, imagem, tem).add(fio).mul(luz), dentro));
    });
    return saida;
  })();

  const mola = new Mola(MOLA);
  let lado = 0;
  let mostrada = 0; // a foto pedida, ou, com o painel fechado, a última pedida que já tinha chegado
  let chegada = 0;
  const naVez = (meta) => fotos[(((Math.round(meta) % quantas) + quantas) % quantas)];
  return {
    cor,
    aberta,
    chao,
    faltam: () => fotos.flatMap(({ chegou }, i) => (chegou ? [] : i)),
    falta: (meta) => Number.isFinite(meta) && !naVez(meta).chegou,
    // Uma foto que chegou depois da carga. Sobe já ("subir"): esperando a cena, iam todas no mesmo quadro, e a rolagem
    // até os projetos dava um tranco.
    receber(i, imagem, subir) {
      const foto = fotos[i];
      foto.textura.image = imagem;
      foto.textura.needsUpdate = true;
      // (A imagem decodificada sai da memória assim que está na placa: as do carrossel somavam 120 MB. Se a placa cai, a
      // página refaz a cena inteira e as baixa de novo.)
      foto.textura.onUpdate = () => {
        foto.textura.onUpdate = null;
        imagem.close();
      };
      subir?.(foto.textura);
      foto.chegou = true;
    },
    // meta: a foto pedida (contínua, e sem parar na última); mouse: de −1 a 1; pula: sem o caminho até lá.
    atualizar(meta, mouse, dt, pula) {
      const { value: abriu } = aberta;
      // Fechado, o painel espera a foto chegar com a de antes.
      if (Number.isFinite(meta)) {
        if (naVez(meta).chegou) chegada = Math.round(meta);
        mostrada = abriu > 0 ? meta : chegada;
      }
      if (pula || abriu === 0) mola.fixar(mostrada);
      else mola.passo(mostrada, dt);
      lado = pula || abriu === 0 ? 0 : amortecer(lado, mouse * MOUSE.quanto, MOUSE.tau, dt);
      // (O que falta do caminho, e o que a fila cede ao mouse, somem com a sala: fechado, a capa cobre o painel inteiro.)
      const lugar = mostrada + (mola.valor - mostrada + lado) * abriu;
      fotos.forEach((foto, i) => {
        const d = volta(i - lugar, quantas);
        const giro = d * ARCO.angulo;
        foto.plano.value.set(Math.sin(giro), Math.cos(giro), RAIO * Math.sin(giro), RAIO * (1 - Math.cos(giro)));
        const perto = Math.max(1 - Math.abs(d), 0);
        const meio = perto * perto * (3 - 2 * perto);
        foto.noMeio.value = meio;
        foto.luz.value = VIZINHA + (1 - VIZINHA) * meio;
        if (foto.chegou && foto.tem.value < 1) foto.tem.value = pula ? 1 : Math.min(foto.tem.value + dt / CHEGA, 1);
      });
    },
  };
}

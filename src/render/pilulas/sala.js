// A sala do gigante: a luz que vem de muito alto, a luz da seção das pílulas desde 2026-12-21 (docs/
// pilulas/Pesquisa do gigante no mar.md, "A correção do Braga: é uma sala, sem água", e Roteiro da
// entrada.md, "A luz que vem de muito alto"). Quem a usa é render/scenes/pilulas.js.
//
// O defeito que ela ataca: o gigante era um recorte claro num fundo preto, com o contorno inteiro à vista,
// e o que se destaca do fundo parece perto. Aqui:
// - a sala é quase preta, com um resto de luz que vem de muito acima da tela, largo e sem miolo, e morre
//   antes das mãos. (Um facho estreito foi testado: parecia um refletor numa parede logo atrás dele.)
// - o rosto fica perto do tom da sala. A luz do alto pega a testa, os óculos e o nariz, a boca se lê
//   (rosto.boca), e o resto quase se perde; o cabelo e as orelhas somem no tom do fundo. (Com massa
//   escura entre as linhas, o contorno só se invertia: era claro no preto, virava preto no cinza.)
// - as mãos, perto, ficam mais claras que ele. A ponta do queixo se apaga de propósito (rosto.foco.queixo).
//
// Tudo é conta na placa, sem textura e sem ruído. "p" é um ponto da tela em alturas do quadro do Blender
// (de -1 a 1 na vertical, no computador); "t", o mesmo ponto na tela de verdade (de -1 a 1 nos dois lados).

import { clamp, exp, float, max, mix, pow, smoothstep, vec3 } from 'three/tsl';

export const SALA = {
  // Ela acende com o recuo da cabeça (de 0, colada à câmera, a 1): deste ponto a este.
  acende: [0.15, 1],
  // O resto de luz (em gama, no ponto mais claro, que fica fora da tela), cinza neutro como a seção.
  luz: [0.186, 0.19, 0.188],
  // Na vertical (em t): a altura em que ela já morreu, a altura de onde ela vem, e a curva da queda.
  // (Desde o ar da sala, 2026-12-22, ela vem de mais alto e é mais larga: antes havia um clarão no canto
  // da direita, que parecia uma lâmpada numa parede perto.)
  morre: -0.45,
  vem: 2,
  curva: 1.35,
  // Na horizontal (em t): o lado de onde ela vem, na altura do alto da tela, o quanto isso anda para o
  // meio ao descer, e a largura.
  lado: 0.36,
  inclina: 0.24,
  largura: 0.95,
  // O escuro mais fundo atrás das mãos: em volta de "meio" (em p), muito mais largo que ombros.
  fundo: { meio: -0.55, largo: 1.8, alto: 0.6, quanto: 0.6 },
  // O corpo entre as linhas: o quanto ele é mais escuro que a sala atrás dele. As lentes são o preto dele.
  corpo: { rosto: 0.14, lente: 0.85, maos: 0.3 },
  // As luzes do rosto: o quanto resta da de baixo e da de contorno (LUZES, em scenes/pilulas.js) com a
  // sala acesa, e a do alto (em metros do meio do rosto).
  rosto: {
    baixo: 0.26,
    contorno: 0.3,
    alto: { aoRosto: [0.4, 0.5, 0.52], forca: 1, lado: 0.2 },
    ganho: 0.72,
    // A sombra assada da luz do alto (_ao.y): o piso, o ganho e a curva.
    sombra: { piso: 0.34, ganho: 1.25, curva: 1 },
    // As alturas são em cabeças, do meio do osso, que cai na linha do cabelo: óculos de -0.18 a -0.32,
    // ponta do nariz em -0.4, boca em -0.55, queixo em -0.71.
    // O que ela pega: cai ao longo do rosto, da testa ao queixo ("cai", em cabeças, do meio dela), e
    // some para os lados: mais cedo do lado que está de costas para ela ("esquerda"). Na pele, debaixo
    // do cabelo, a sombra dele ("franja": onde começa, onde acaba e o quanto escurece). Embaixo, os
    // lados somem mais cedo ("afina") e a ponta do queixo se apaga ("queixo"): o contorno não se fecha.
    foco: { cai: [-0.1, -0.62], piso: 0.48, direita: [0.3, 0.52], esquerda: [0.06, 0.4], beira: 0.06, afina: 0.3, queixo: [-0.57, -0.73], franja: [-0.13, 0.03, 0.68] },
    // O dorso do nariz é o terceiro ponto que pega a luz (largura e alturas em cabeças).
    nariz: { largo: 0.05, alturas: [-0.42, -0.37, -0.24, -0.17], forca: 0.4 },
    // A boca se vê (o Braga, 2026-12-21: "Deixar a boca visível"). Em volta dela (centro e larguras, em
    // cabeças) a sombra assada da luz do alto vale inteira, do "escuro" ao "claro": a linha entre os
    // lábios e a sombra debaixo do de baixo. Sem isso, subir a luz só clareava o lugar, sem desenho. A
    // luz sobe junto ("forca"), larga, para não virar uma boca solta no escuro, e o "ganho" e a "franja"
    // deixam a testa um pouco mais clara que a boca: ao contrário, parecia luz de baixo.
    boca: { meio: -0.57, largo: 0.19, alto: 0.11, forca: 0.34, sombra: [0.2, 0.95], escuro: 0, claro: 1.32 },
    cabelo: 0.62,
    armacao: 2.1,
    lente: 0.35,
    // As lentes são pretas, com um resto da luz do alto refletido na parte de cima.
    reflexo: { alturas: [-0.28, -0.18], forca: 0.085 },
    // As linhas do rosto perdem força: um tanto vira a média delas.
    linhas: 0.3,
    // A distância come o que está atrás do meio da cabeça (em metros).
    perde: { de: 0.0, ate: 0.12, quanto: 0.8 },
  },
  // As mãos também recebem a luz de cima ("luz", no mundo). Com a mão aberta, ela cai em "raio" metros em
  // volta da pílula até o "piso". O pulso some no escuro entre estas distâncias do fim da mão (em metros):
  // mais perto, o corte aparecia como uma bola clara atrás da palma.
  // A mão do lado da luz (a esquerda dele, à direita na tela) recebe mais; o fundo da palma, longe de
  // quem olha, se perde ("some", em metros atrás da pílula), enquanto a mão tomba. (Até 2026-12-22 ele se
  // perdia com os dedos abrindo, com a mão já quase parada: a base da palma apagava sozinha.)
  // A luz vem quase reta de cima, e as costas da mão são quase planas: com 10 graus de tombo elas viravam
  // todas de costas para a luz ao mesmo tempo, e o pulso apagava em seis quadros, com a mão ainda de pé.
  // "vira" soma a luz que passaria de uma quina macia ("macio", o quanto passa, no cosseno; "forca"): as
  // costas clareiam junto com os dedos no começo do tombo, e só depois o pulso cai, aos poucos. Ela entra
  // com a inclinação da mão ("entra", no z do eixo dela, a partir da mão em pé) e sai com os dedos abrindo
  // ("sai", na abertura): em pé e de mão aberta, nada muda.
  maos: {
    ganho: 0.84,
    piso: 0.32,
    raio: 0.074,
    pulso: [0.05, 0.145],
    some: [0.012, 0.062],
    luz: [0.1, 0.32, 0.44],
    lados: { R: 0.84, L: 1.04 },
    vira: { macio: 1.3, forca: 0.4, entra: [0, 0.16], sai: [0.45, 1] },
  },
  // A TV, só aqui: os riscos claros saem, e o escuro das bordas baixa um pouco (ele comia a luz do alto).
  tv: { falhas: 0, vinheta: 0.6 },
};

const gauss = (x) => exp(x.mul(x).negate());

// A sala vista num ponto da tela: a luz que se soma ao vazio (em gama).
export function luzDaSala(p, t) {
  const S = SALA;
  const chega = pow(smoothstep(S.morre, S.vem, t.y), S.curva);
  const meio = float(S.lado).sub(float(1).sub(t.y).mul(S.inclina));
  const facho = gauss(t.x.sub(meio).div(S.largura));
  const { fundo } = S;
  const maisFundo = gauss(p.x.div(fundo.largo)).mul(gauss(p.y.sub(fundo.meio).div(fundo.alto))).mul(fundo.quanto);
  return vec3(...S.luz).mul(chega).mul(facho).mul(float(1).sub(maisFundo));
}

// O quanto a luz do alto pega um ponto do rosto: "lado" e "acima" em alturas da cabeça, do meio dela.
export function focoDoRosto(lado, acima, { pele = false } = {}) {
  const { cai, piso, direita, esquerda, beira, franja, afina, queixo } = SALA.rosto.foco;
  const desce = mix(float(1), float(piso), smoothstep(-cai[0], -cai[1], acima.negate()));
  const aoLado = lado.div(float(1).sub(smoothstep(0.32, 0.72, acima.negate()).mul(afina)));
  const pontaDoQueixo = smoothstep(-queixo[0], -queixo[1], acima.negate());
  const some = max(max(smoothstep(direita[0], direita[1], aoLado), smoothstep(esquerda[0], esquerda[1], aoLado.negate())), pontaDoQueixo);
  const pega = desce.mul(mix(float(1), float(beira), some));
  if (!pele) return pega;
  const N = SALA.rosto.nariz;
  const dorso = gauss(lado.div(N.largo)).mul(smoothstep(N.alturas[0], N.alturas[1], acima)).mul(float(1).sub(smoothstep(N.alturas[2], N.alturas[3], acima)));
  return pega.mul(float(1).sub(smoothstep(franja[0], franja[1], acima).mul(franja[2])))
    .add(dorso.mul(N.forca))
    .add(emVoltaDaBoca(lado, acima).mul(SALA.rosto.boca.forca).mul(float(1).sub(pontaDoQueixo)));
}

// O resto da luz do alto refletido nas lentes: na parte de cima, e mais do lado dela.
export function reflexoNaLente(lado, acima) {
  const { alturas, forca } = SALA.rosto.reflexo;
  return smoothstep(alturas[0], alturas[1], acima).mul(smoothstep(-0.4, 0.35, lado)).mul(forca);
}

// O quanto um ponto está em volta da boca (de 0 a 1).
export function emVoltaDaBoca(lado, acima) {
  const { meio, largo, alto } = SALA.rosto.boca;
  return gauss(lado.div(largo)).mul(gauss(acima.sub(meio).div(alto)));
}

// A sombra da luz do alto, assada no modelo. Em volta da boca ela vale inteira.
export function sombraDoAlto(assada, lado, acima) {
  const { piso, ganho, curva } = SALA.rosto.sombra;
  const { sombra, escuro, claro } = SALA.rosto.boca;
  const noRosto = mix(float(piso), float(1), pow(clamp(assada.mul(ganho), 0, 1), curva));
  return mix(noRosto, mix(float(escuro), float(claro), smoothstep(sombra[0], sombra[1], assada)), emVoltaDaBoca(lado, acima));
}

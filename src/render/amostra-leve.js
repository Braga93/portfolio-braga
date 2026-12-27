// A rolagem no instante do quadro, num celular (no computador é amostra.js). Quem rola é o navegador, com o dedo: a posição
// muda de velocidade de repente, e no iPhone com pouca bateria a página só a lê 30 vezes por segundo. Prever até 34 ms à
// frente, como no computador, fazia a cena passar do ponto e voltar quando o dedo pousava sobre o embalo, e parar e pular
// na arrancada. Aqui não se prevê nada: a cena anda um recado atrás do dedo (uns 40 ms com a página a 30 por segundo, 20 a
// 60), sempre entre dois lugares por onde ele já passou. Só quando um recado atrasa ela segue no mesmo passo, por no
// máximo uma atualização da tela.
const GUARDA = 6; // recados
const FOLGA = 5; // ms a mais que um recado: ele também atrasa
const ATRASO = { minimo: 12, maximo: 60 }; // ms
const SEGUE = 0.1; // o quanto cada recado muda a conta do intervalo entre eles
const TOLERA = 17; // ms
const SALTO = 0.025; // telas por ms: acima disso a página saltou (o menu, "Braga"), e não se passa pelo meio
const SALTO_MAXIMO = 0.85; // telas: depois de uma pausa da página (a troca de página), o limite não cresce com ela

export function criarAmostraLeve() {
  const recados = []; // { quando, recado }, do mais velho ao mais novo
  let intervalo = 1000 / 60;
  const scroll = { progressoSecoes: [], transicoes: [] };
  const estado = {};

  return {
    receber(recado, quando) {
      const antes = recados.at(-1);
      const passou = antes ? quando - antes.quando : 0;
      if (passou > 4 && passou < 100) intervalo += (passou - intervalo) * SEGUE;
      if (recados.length === GUARDA) recados.shift();
      recados.push({ quando, recado });
    },
    // O estado para desenhar em "quando" (ms, no relógio do computador).
    em(quando) {
      const novo = recados.at(-1);
      if (!novo) return null;
      const hora = quando - Math.min(Math.max(intervalo + FOLGA, ATRASO.minimo), ATRASO.maximo);
      let i = recados.length - 1;
      while (i > 0 && recados[i].quando > hora) i -= 1;
      if (i > 0 && i === recados.length - 1) i -= 1; // (o recado atrasou)
      const de = recados[i];
      const ate = recados[i + 1];
      // (O ponteiro, a sala e o resto valem os de agora; só a rolagem vem de trás.)
      const ficar = (r) => {
        if (r === novo) return novo.recado;
        Object.assign(estado, novo.recado);
        estado.scroll = r.recado.scroll;
        return estado;
      };
      if (!ate || hora <= de.quando) return ficar(de);
      const a = de.recado.scroll;
      const b = ate.recado.scroll;
      const passo = ate.quando - de.quando;
      if (a.telas === b.telas) return ficar(ate);
      if (a.progressoSecoes.length !== b.progressoSecoes.length || Math.abs(b.telas - a.telas) > Math.min(SALTO * passo, SALTO_MAXIMO)) return ficar(hora < ate.quando ? de : ate);
      const k = Math.min(hora - de.quando, passo + TOLERA) / passo;
      const entre = (x, y) => x + (y - x) * k;
      const ate1 = (x, y) => Math.min(Math.max(entre(x, y), 0), 1);
      const { progressoSecoes, transicoes } = scroll;
      Object.assign(scroll, k < 0.5 ? a : b);
      scroll.telas = Math.max(entre(a.telas, b.telas), 0);
      scroll.posicao = Math.max(entre(a.posicao, b.posicao), 0);
      scroll.progresso = ate1(a.progresso, b.progresso);
      progressoSecoes.length = b.progressoSecoes.length;
      transicoes.length = b.transicoes.length;
      for (let j = 0; j < progressoSecoes.length; j += 1) progressoSecoes[j] = ate1(a.progressoSecoes[j], b.progressoSecoes[j]);
      for (let j = 0; j < transicoes.length; j += 1) transicoes[j] = ate1(a.transicoes[j], b.transicoes[j]);
      scroll.progressoSecoes = progressoSecoes;
      scroll.transicoes = transicoes;
      if (scroll.secao >= 0) scroll.progressoSecao = progressoSecoes[scroll.secao];
      Object.assign(estado, novo.recado);
      estado.scroll = scroll;
      return estado;
    },
  };
}

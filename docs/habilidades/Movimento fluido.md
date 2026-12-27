---
tags:
  - habilidade
  - animacao
  - interface
aliases:
  - Fluidez
  - Easing
  - Curvas de animação
  - Pausa viva
  - Antecipação e overshoot
  - Microinterações
  - Mola e amortecimento
---

# Movimento fluido

## Quando usar

Ao animar qualquer coisa que se move na tela: um personagem, uma câmera, um painel, um botão que reage ao mouse.
Também quando alguém o acha "robótico", "brusco" ou "parado".

## O essencial

- **Devagar, rápido, devagar.** A velocidade forma um sino, com o pico perto de 40% e a freada mais longa que a arrancada. Foi assim em 23 alcances de braço captados de gente. É a freada longa que dá peso.
- **Nada começa nem para junto.** Em gente, o centro vai antes e as pontas depois.
- **A pausa é viva.** Entre duas ações a velocidade cai, mas não zera: a primeira acaba numa cauda longa, e a segunda começa dentro dela. Pausa morta seguida de ação rápida foi reprovada na hora, mesmo com as medidas passando.
- **A ação se anuncia.** Um movimento pequeno no sentido contrário arma a energia e avisa o olho. Sem ele, o gesto nasce do nada.
- **O valor mostrado persegue a meta.** Ele nunca pula para ela.
- **O tempo diz o tamanho.** O tempo natural de um corpo cresce com a raiz do tamanho. Pela conta, algo 9 vezes maior leva 3 vezes mais: um gesto de 0,7 s vira uns 2,1 s. Acelerar um gigante o encolhe.
- **Vida não é uma senoide.** O olho reconhece o relógio em dois ciclos. Use assimetria, período que varia e ruído lento.

## Receitas

### Qual ferramenta usar

- **Começo e fim conhecidos** (um painel que abre, um gesto): curva com duração fixa.
- **A meta muda no meio** (mouse, arrasto, rolagem): amortecimento, que persegue a meta.
- **Já está em movimento, ou tem de passar do ponto:** mola.

### A curva de peso

Vai de 0 a 1, com velocidade e aceleração zeradas nas pontas e o pico a 40%:

```js
const peso = (x) => x ** 3 * (20 - 45 * x + 36 * x ** 2 - 10 * x ** 3); // x de 0 a 1
```

### Amortecimento igual em qualquer monitor

```js
atual += (meta - atual) * (1 - Math.exp(-dt / tau)); // dt: segundos desde o último quadro
```

`tau` é o tempo, em segundos, para andar 63% do caminho. Limite o `dt` (aqui, 0,1 s), para uma aba que volta não saltar.

| Uso | tau |
| --- | --- |
| Resposta quase imediata de interface | 0,05 s |
| Painel que abre conforme a rolagem | 0,125 s |
| Câmera que segue o mouse | 0,2 s |
| Movimento lento, de cinema | 0,5 a 1 s |

As linhas do meio estão em uso; as outras são orientação do projeto.

### Mola

O amortecimento parte na velocidade máxima; a mola sai do zero. Ela se calcula em passos pequenos, senão explode quando o `dt` é grande:

```js
const w = 2 * Math.PI * hz; // hz: frequência; z: 1 não oscila, menos que 1 passa do ponto
const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
for (let i = 0; i < n; i++) {
  vel += (w * w * (meta - atual) - 2 * z * w * vel) * h;
  atual += vel * h;
}
```

- **Luz que responde ao mouse:** `z` de 1, 3 Hz ao entrar e 1,2 Hz ao sair. Apagando de uma vez, parecia que a sala acendia.
- **Objeto que se ergue ao mouse:** 1,5 Hz, `z` de 0,7. Passa um nada do ponto e assenta.

### Passar do ponto com uma curva

Some uma onda lisa, que nasce quando a ação já freia e some um pouco depois do fim:

```js
const w = (x - 0.5) / 0.72; // x segue até 1,22
const onda = w > 0 && w < 1 ? 256 * (w * (1 - w)) ** 4 : 0;
valor = peso(Math.min(x, 1)) + quanto * onda;
```

Num personagem enorme, foram escolhidos `quanto` de 0,08 na cabeça e 0,04 nas mãos. Parada no alto, a onda vira pausa morta.

### Emendar duas ações

O caso medido: mãos que chegam, esperam e tombam.

| | Reprovado | Aprovado |
| --- | --- | --- |
| Entre as ações | 0,62 s com tudo em zero | Nada parado; 0,46 s abaixo de um quarto do pico |
| Antecipação | Nenhuma | 7° para trás, em 0,4 s |
| Tombo | 0,7 s, pico de 218°/s | 1,3 s, pico de 134°/s |
| Quem puxa | Tudo quase junto | O pulso sai 0,25 s antes do punho |

A duração total ficou igual.

### Tempos de um gesto humano

- Alcance: 0,6 a 0,7 s. Antecipação: de um terço à metade disso.
- Atraso em relação à mão: antebraço, 110 a 175 ms; punho, 240 a 310 ms.
- Dedos: começam a fechar uns 100 ms antes do contato e fecham mais rápido nele.

### Vida em repouso

- **Respiração:** ciclo de 6,8 s, enchendo em 42% dele. Cada mão responde com o seu atraso; iguais, pareciam uma foto que boia.
- **Gestos mínimos:** oito, um a cada 8,4 s, todos antes de repetir algum.
- **Sorteio:** com semente, e não `Math.random()` por quadro. O mesmo instante dá a mesma imagem.

### Interface: abrir e fechar um painel

O caso do projeto é um painel que cresce até cobrir a tela:

- **Moldura:** 0,5 s para abrir e para fechar.
- **Conteúdo:** espera 0,375 s e entra em 0,5 s, com `cubic-bezier(0.25, 1, 0.5, 1)`. Ao fechar, some primeiro, em 0,15 s.
- **Interrupção:** guarde um progresso só. Fechar no meio volta de onde está, sem salto:

```js
p = alvo > p ? Math.min(p + dt / 0.5, alvo) : Math.max(p - dt / 0.5, alvo);
const abertura = p * p * (3 - 2 * p);
```

- **Reduzir movimento:** 0,15 s.

(Conhecimento geral, não testado no projeto.) Um painel pequeno pede menos: 0,2 a 0,3 s para abrir, um pouco menos para fechar, nascendo do botão que o abriu (`transform-origin`). Em CSS, prefira `transition`, que muda de rumo a partir do valor atual; `@keyframes` recomeça do início.

A viagem pela rolagem até uma seção está em [[Interação e página]].

### Conferir a curva de velocidade (a "mesa de fluidez")

O script é do projeto de origem. Para refazer: grave a posição de cada parte a cada quadro, divida a diferença por `dt`, desenhe as curvas uma sobre a outra e reprove:

1. partes que começam ou param juntas;
2. pico fora de 35% a 65% do trecho;
3. mais de 0,2 s com tudo parado, ou uma pausa que não se lê (menos de 0,15 s abaixo de um quarto do pico);
4. laço com salto de velocidade na emenda.

Ela aponta defeitos, não aprova: um gesto reprovado nela foi escolhido pelo olho.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Estalo no meio do gesto | Uma curva que só freia, logo depois de um trecho que parou | O excesso é o fim da mesma curva |
| Parada seca | Acelera até o fim, ou a freada cresce no último instante | Velocidade e aceleração chegam juntas a zero |
| Movimento muda com o monitor | Fração fixa por quadro | A fórmula com `dt` |
| Objeto dá a volta longa | Interpolar ângulos soltos | Quaternions (giros sem ângulos soltos), pelo caminho curto |
| A medida passa e a pose é feia | Mediu-se antes de olhar | Olhar a pose do ângulo final, depois medir |

Com "reduzir movimento" ligado, mostre a pose final ou uma fusão lenta. Tire tremor, clarão e balanço, não a informação.

## De onde veio (notas do projeto de origem)

- [[receita-da-fluidez]]: as regras medidas, a mesa e as fontes da pesquisa.
- [[principles]], [[organic-motion]] e [[dramatic-timing]]: camadas, molas e tempos.
- [[Roteiro da entrada]]: as duas versões das mãos, a mola, a respiração e os gestos.
- [[Tentativas]] e [[Erros que não se repetem]]: o que falhou.

Ver também: [[Física e corpo solto]], [[Rolagem, relógio e gatilhos]], [[Interação e página]], [[Medir e testar]].

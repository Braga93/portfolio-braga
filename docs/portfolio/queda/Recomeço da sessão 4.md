---
tags:
  - queda
  - plano
aliases:
  - Recomeço
  - Sessão 4 do zero
criado: 2026-12-13
---

# Recomeço da sessão 4

> [!info] Estado
> 2026-12-13: o Braga decidiu refazer a sessão 4 (a queda) do zero. Esta nota é o ponto de partida do plano novo e vale sobre o [[Plano da queda]], sobre o documento externo "A Queda — direção criativa e workflow da Sessão 04" (A última luz) e sobre a aba "Coreografia de 0 a 1". O plano novo é o [[Plano da sessão 4]], escrito e aprovado em 2026-12-13: daqui em diante, o estado da queda está nele.

## Objetivo

A sessão mais importante do site: drama, impacto e retenção de atenção nas 10 telas de rolagem.

## O que o Braga decidiu em 2026-12-13

- Refazer do zero, sem descartar por completo A última luz: ficam o que é importante e as lições. Motivo: a sensação era de bagunça e falta de rumo, "montando pilhas de areia".
- A animação do escolhido foi bem feita, mas ainda está um pouco falha. Ela pode ter mais detalhe e seguir mais o rumo da câmera e do cenário, com efeito de câmera lenta, mudança e acompanhamento de câmera e uma física mais realista.
- O cenário pode ser adaptado. A câmera e o conjunto inteiro podem melhorar.
- Sem prazo. Sem ferramenta paga. Sem som.
- O plano precisa dizer: requisitos, ferramentas, o que baixar, o que será usado e, acima de tudo, o workflow; o que melhora, muda, sai e entra. Cobre processo criativo, design, cinematografia, site, UI e UX.
- Antes do plano, quem trabalha lista as próprias limitações e pede de uma vez as permissões, os aplicativos e as ferramentas que as contornam.

## O que a análise de 13/12 achou

Leitura da Alice sobre o código, o cofre, as capturas de 12/12 e as prévias em vídeo. O site não foi rodado. O plano confere cada item antes de usar.

1. **Luz.** O site está claro por igual, ele fica pequeno e um ponto branco disputa a atenção. As pranchas aprovadas (Q1 e F2c) são escuras, com contraste duro. Comparar `material/queda/ultima-luz/q4/contexto/capturas/ctx-0650.png` e `ctx-0850.png` com `testes/queda/ultima-luz-q1-prancha.png`.
2. **Câmera.** Parada na origem, com a lente fixa em 60,655°. Só gira 90° de 0,24 a 1. Nenhum enquadramento muda em 10 telas.
3. **O escolhido no clímax.** Nas prévias da v7 ele termina em pé, com os braços à frente. No site, de 0,80 a 0,89, aparece em pé no quadro. O Braga não confirmou se é essa a falha que ele vê.
4. **Ritmo e UX.** De 0,10 a 0,42 são 3,2 telas só com ele. Os dois textos ficam na tela a seção inteira, e "E esta esperança está morta" entrega o fim. O site acaba sem portal nem pílulas.
5. **Três planos sobrepostos.** O [[Plano da queda]] (clarões, F0 a F6, parado em 05/12), A última luz (Q0 a Q8, fora do cofre) e a Coreografia de 0 a 1 (P0 a P10, com seis decisões pendentes).
6. **Peso.** `public/queda` leva arquivos que o site não usa: `enxame.glb` (11,4 MB, só o `?ensaio` baixa), `escolhido-anterior.glb` e `escolhido-v4.glb`.

## O que existe e pode ser reaproveitado

- A cidade, a chuva e o giro da câmera (`src/render/cidade/cidade.js`).
- O escolhido 3D v7: `public/queda/escolhido.glb`, `material/blender/ultima-luz-q3.blend`, `tools/ultima_luz_q3_queda.py`.
- A coreografia em funções puras (`src/render/scenes/queda-coreografia.js`) e a checagem de fluidez (`tools/medicao/fluidez.mjs`).
- A luz dele nas paredes, os raios e o clarão de 0,80 com a máscara aprovada (`src/render/scenes/queda.js`, `src/render/pos/cadeia.js`).
- As imagens aprovadas: o clarão de 0,80 (F2c) e as três da Q1.
- Os quadros-chave da Q4 (fiel e sino) e o teste de beleza, em `material/queda/ultima-luz/q4/`.
- A bancada de tempo (Theatre.js, só no `npm run dev`).
- As lições: [[Aprendizado]], [[Erros que não se repetem]] e [[Tentativas]].

## Pendências antes do plano

- [x] Guardar o estado atual: commit e a tag `queda-antes-do-zero`, só com o pedido do Braga. O último commit é de 06/12, no ramo `queda/f0-linha-de-base`, e o `queda.js` foi alterado em 08/12. Feito em 2026-12-13, no ramo `queda/do-zero`.
- [x] Copiar `material/` para fora do projeto: a pasta está fora do Git e guarda os `.blend` e a gravação v7. Feito em 2026-12-13: `D:\new_portifolio-copia-2026-12-13`.
- [ ] Atualizar ou aposentar `regras/queda.md`, o trecho da queda no arquivo de regras e o "Agora" de [[Início]]: ainda apontam para as direções antigas ("só nos clarões", "escolhido em atlas").
- [ ] Linhas novas em [[Decisões]] com as decisões de 2026-12-13.
- [ ] Blender 5.3 aberto com o servidor do MCP ligado, e `npm run dev` rodando.

## Limites que não mudam com a ferramenta

- O assistente não assiste movimento em tempo real: julga tiras de quadros e curvas. Câmera lenta, peso e impacto são portão do olho do Braga.
- Qps só vale pelo medidor, no PC do Braga, com uma aba ([[Medição e testes]]).
- Nada se baixa nem se instala sem o sim do Braga, com a licença conferida.
- O assistente não guarda a conversa entre sessões: o que vale fica escrito aqui no cofre.

## Pedido para abrir a sessão no assistente

```text
Leia o arquivo de regras e depois docs/portfolio/queda/Recomeço da sessão 4.md. Essa nota vale sobre o
Plano da queda, sobre A última luz e sobre regras/queda.md.

Primeiro, sem mexer em código:
1. Mostre o git status, proponha o commit e a tag queda-antes-do-zero e espere o meu sim.
2. Liste as limitações que você tem nesta sessão (Blender pelo MCP, servidor de
   desenvolvimento, navegador) e peça as permissões de uma vez.

Depois, escreva do zero o plano novo da sessão 4, em docs/portfolio/queda/, com tudo o que a
nota pede. Mostre o plano e pare para eu aprovar antes de qualquer etapa.
```

---
tags:
  - queda
  - direcao
origem: rascunho do Manus, revisado em 2026-12-02
---

# Fichas das sequências

> [!info] Origem
> Rascunho do Manus, revisado contra as [[Decisões]] e o [[Plano da queda]]. As folhas visuais que vieram com ele ficaram fora; as poses de referência estão em [[Referências]].

Cada sequência é renderizada no Blender a 15 qps e tocada no site como atlas, com fundo transparente (canal A). O vento no sobretudo e na gravata já vem no render. Os quadros indicados são os pontos de aprovação; as intermediárias completam o gesto.

> [!note] Vaivém
> "Flutuando", "preso" e "segura" tocam para frente e depois de trás para frente. Duas consequências: o primeiro e o último quadro precisam de velocidade quase zero, senão a volta parece um quique; e todo atraso de movimento secundário vira adiantamento na volta. Nessas três, o atraso fica em no máximo 1 quadro.

## escolhido · flutuando (60 quadros, vaivém)

- **Intenção:** ele cai de costas, sereno, e só o vento o move.
- **Chaves:** 0 `desfalecido-a` (membros no alto) · 20 e 40 intermediárias (descendo) · 59 `desfalecido-b` (membros baixos). A volta é a mesma sequência de trás para frente.
- **Espaçamento:** sai devagar do quadro 0, ganha velocidade no meio e chega devagar ao 59.
- **Secundário:** sobretudo e cabelo atrasam 1 quadro; braços e pernas acompanham sem atraso.
- **Silhueta:** costas para baixo, membros soltos acima da linha do corpo.
- **Aprovação:** lê sem rosto? · a volta não quica? · continua passivo, sem nenhum esforço?

## escolhido · preso (8 quadros, vaivém)

- **Intenção:** o corpo recolhido, sem reação própria.
- **Chaves:** 0 `fechado` · 7 extremo de uma respiração leve.
- **Espaçamento:** movimento mínimo, com velocidade quase zero nas duas pontas.
- **Secundário:** o sobretudo quase parado.
- **Silhueta:** joelhos e braços fechados formam um bloco diferente do clone.
- **Aprovação:** a respiração é discreta? · parece capturado, não ativo? · a volta é contínua?

## clone · nado (18 quadros, loop)

Os dois braços se alternam, 9 quadros cada (0,6 s por braçada, perto do alcance real medido de 0,7 s).

- **Intenção:** o clone avança como máquina.
- **Chaves:** 0 braço direito `estica`, esquerdo junto à coxa · 3 direito `agarra` · 6 direito `puxa` até o peito, esquerdo começa a subir · 9 esquerdo `estica` (espelho do 0) · 12 esquerdo `agarra` · 15 esquerdo `puxa` · o 18 é o 0.
- **Espaçamento:** a subida do braço acelera rápido e desacelera mais devagar; segura 1 quadro no `agarra`. Os dedos começam a fechar de 1 a 2 quadros antes. O tronco fica quase parado.
- **Secundário:** gravata atrasa 1 quadro.
- **Silhueta:** corpo reto e um braço sempre esticado à frente da cabeça.
- **Aprovação:** os braços alternam sem salto do 17 para o 0? · parece máquina, não natação? · lê sem rosto?

## clone · segura (8 quadros, vaivém)

- **Intenção:** quem tem alguém por cima fica parado e sustenta.
- **Chaves:** 0 `segura` · 7 extremo de uma respiração mínima.
- **Espaçamento:** quase parado, com velocidade quase zero nas pontas.
- **Secundário:** gravata atrasa no máximo 1 quadro; o ombro cede de leve.
- **Silhueta:** mão de cima fechada como num tornozelo, mão de baixo de lado, como num ombro.
- **Aprovação:** parece apoio, não abraço? · a pose fica estável? · lê preenchida de preto?

## clone · escala (12 quadros, loop)

- **Intenção:** quem está por cima procura vaga na superfície da torre.
- **Chaves:** 0 pé procurando · 4 apoio · 8 transferência do peso · 11 nova vaga · o 12 é o 0.
- **Espaçamento:** o passo acelera entre os apoios e segura 2 quadros ao encontrar outro corpo.
- **Secundário:** gravata atrasa 1 quadro.
- **Silhueta:** um joelho acima da linha dos outros corpos.
- **Aprovação:** a subida é clara? · há uma pausa ao achar vaga? · o loop não salta?

## clone · arremessado A (12 quadros, loop)

O loop é só a agitação dos membros; a trajetória para fora e o giro do corpo vêm da posição e da rotação do plano no código. Serve ao quase de 0,65 e, espelhado, ao de 0,77.

- **Intenção:** um erro quebra a ponta sem quebrar a massa.
- **Chaves:** 0 contato perdido · 4 braços abrindo · 8 costas abertas · 11 volta ao 0.
- **Espaçamento:** abre rápido, segura 2 quadros no mais aberto e fecha devagar.
- **Secundário:** gravata atrasa 1 quadro; braços e pernas seguem o tronco com 2.
- **Silhueta:** costas e pernas dizem "caindo para fora".
- **Aprovação:** parece arremesso, não salto? · o erro lê no plano aberto? · o loop não chama atenção?

## clone · arremessado B (12 quadros, loop)

Serve ao erro de 0,71: o arremesso acontece durante o corte, e o corpo aparece caindo quando a cena volta ao plano aberto, em 0,75. Mesma regra do A: o loop é a agitação; trajetória e giro vêm do código.

- **Intenção:** o erro do meio é mais violento e de cabeça para baixo.
- **Chaves:** 0 ponta falha · 4 cabeça desce · 8 corpo invertido · 11 volta ao 0.
- **Espaçamento:** aceleração curta, segura 1 quadro no ápice e cai devagar.
- **Secundário:** gravata e braços atrasam de 1 a 2 quadros.
- **Silhueta:** cabeça para baixo e pernas separadas.
- **Aprovação:** é diferente do A? · a inversão lê sem detalhe? · não vira acrobacia?

## corte · quase (12 quadros, pelo progresso de 0,71 a 0,75)

- **Intenção:** chegar perto do toque sem entregar o contato.
- **Chaves:** 0 clone `estica` · 4 o mais perto possível · 8 a mão passa · 11 o clone se afasta.
- **Espaçamento:** a mão acelera até uns 40% do trajeto e desacelera por mais tempo; segura 2 quadros no mais perto.
- **Secundário:** o escolhido fica inerte; a gravata do clone atrasa 1 quadro.
- **Silhueta:** o vão entre a mão escura e a luz verde é a leitura principal.
- **Aprovação:** o vão lê no clarão? · o escolhido continua sereno? · fica claro que não houve toque?

## corte · alcance (24 quadros, pelo progresso de 0,80 a 0,86; segura o último até 0,90)

- **Intenção:** o alcance parece inevitável.
- **Chaves:** 0 `puxado` · 8 tronco dos clones começa · 12 braço · 16 antebraço e punho · 18 dedos fecham · 23 `fechado`.
- **Espaçamento:** a cascata ocupa os quadros 8 a 18. Como o corte anda pelo progresso, os 0,7 s medidos só valem numa rolagem média; o que conta é a ordem e o espaçamento em quadros. O pico de velocidade fica perto de 40% do trajeto, e a desaceleração é mais longa que a aceleração.
- **Secundário:** o sobretudo atrasa 2 quadros; os braços do escolhido seguem quem o recolhe.
- **Silhueta:** quatro mãos e um corpo verde que passam de distância a bloco.
- **Aprovação:** a cascata aparece? · as mãos fecham antes do contato? · a inevitabilidade vem do tempo, não da força?

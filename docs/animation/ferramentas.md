---
tags:
  - animacao
aliases:
  - Ferramentas avaliadas
---

# Ferramentas de animação

Ferramentas de fora avaliadas para chegar ao nível de fluidez do braço do corredor, com as nossas limitações: RTX 3050, Blender, o site em three.js com os orçamentos do [[Plano da queda]], licença que sirva a um portfólio e a aparência dos clones sem mudança. Antes de instalar, vale a regra do arquivo de regras: código e licença revisados e o sim do Braga. Uma técnica por vez, com portão.

## Avaliadas

| Data | Ferramenta | Para quê | Custo e licença | Situação |
| --- | --- | --- | --- | --- |
| 2026-12-05 | Mixamo (autorrig) | Esqueleto padrão nos nossos bonecos (mesma malha, mesma aparência), para as outras ferramentas encaixarem sem mapear osso por osso | Grátis com conta Adobe; uso sem royalties em projetos pessoais e comerciais; não se redistribuem os arquivos brutos | Aprovada, para gestos fora da queda |
| 2026-12-05 | Rokoko Vision e o plugin da Rokoko para Blender | Vídeo do Braga vira dado de movimento, processado na nuvem (a placa não limita); o plugin redireciona o movimento para o nosso boneco | Câmera única grátis: 30 s de processamento por mês, exportação FBX; redirecionar no Blender é grátis. Os termos sobre o que se exporta ainda precisam ser lidos | Aprovada, para gestos fora da queda |
| 2026-12-05 | Cascadeur | Poses-chave viram movimento com física (física automática e quadros intermediários); quem anima é o Braga | Plano grátis para quem fatura menos de 100 mil dólares por ano | Aprovada; na queda, só a pose automática |
| 2026-12-05 | Theatre.js | Linha do tempo visual dentro do site, para o Braga acertar o tempo da câmera, dos clarões e das luzes com o olho | `@theatre/core` e `@theatre/dataverse` são Apache 2.0; o editor (`@theatre/studio`) é AGPL 3.0 e só roda no desenvolvimento. Nenhum dos três vai para o site publicado | Em teste na F3: a bancada de tempo (revisão abaixo) |
| 2026-12-05 | VAT (OpenVAT no Blender, three-vat no site) | Animação ou simulação do Blender gravada numa textura e tocada na GPU: fluida como clipe e leve para muitas cópias ou corpo mole | Código aberto | Se a massa voltar |
| 2026-12-05 | KTX2/Basis | Atlas com várias vezes menos memória de vídeo | Já suportado pelo three.js | Quando o orçamento apertar |
| 2026-12-05 | HY-Motion (Tencent) | Texto vira movimento de um corpo | Pede de 24 a 26 GB de memória de vídeo; não faz interação entre pessoas | Fora |
| 2026-12-02 | RGB MoCap | Vídeo vira movimento, local | Modelos de corpo com licença só para pesquisa; redireciona só para Mixamo, VRM e PMX | Fora |

## Para a queda, depois da F2c

> [!warning] Anterior
> Desde 2026-12-13 as ferramentas da queda estão em [[Plano da sessão 4#Ferramentas]]: sem som e sem ferramenta paga. O Theatre.js não estava instalado nesse dia; a instalação é a decisão D8 do plano.

A F2c passou em 2026-12-05: a história da queda é contada em quadros parados nos clarões. Ali não há movimento de corpo, então o que serve agora é:

- **Theatre.js,** para o Braga acertar com o olho o tempo de cada clarão (subida, pico, tempo parado e saída) com a rolagem andando, que é o risco da F3. Em teste desde 2026-12-05, como a bancada de tempo da F3 ([[Plano da queda#F3 · Um clarão no site]]).
- **KTX2/Basis,** para os quadros grandes dos clarões caberem na memória de vídeo.
- **Cascadeur,** só pela pose automática, para as silhuetas dos quadros de 0,30 e 0,71 saírem naturais.

A cadeia de movimento (Mixamo, Rokoko Vision e Cascadeur animando) serve aos gestos do resto do site, não à queda atual.

## Revisão do Theatre.js (2026-12-05)

Revisado pelo assistente na versão 0.7.2, antes do sim do Braga ao teste:

- **Licenças:** `@theatre/core` e `@theatre/dataverse`, Apache 2.0; `lodash-es`, a única dependência de fora, MIT; `@theatre/studio`, AGPL 3.0. A AGPL só cobra o código de quem distribui o programa ou o oferece a outros pela rede, e o editor fica fora do site publicado.
- **Instalação:** nenhum script roda ao instalar, e nenhum `eval` no código.
- **Rede:** o `core` só busca arquivo quando se pede áudio. O `studio` consulta `updates.theatrejs.com` de tempos em tempos, só com o número da versão, e não há opção para desligar; como só roda no desenvolvimento, fica aceito. Não há telemetria.
- **Peso:** o `core` com o `dataverse` dá uns 58 KB comprimidos; o `studio`, uns 238 KB. Nenhum dos dois entra no site publicado, que lê as curvas com um avaliador próprio, de umas 50 linhas.
- **Manutenção:** a versão pública está parada desde maio de 2024; a 1.0 é feita num repositório fechado. É mais um motivo para o site publicado não depender dele: se o Theatre.js parar de funcionar, perde-se só a bancada, não o site.
- **O formato das curvas:** cada chave tem posição, valor e quatro alças; entre duas chaves, a curva é a bézier das alças da direita da primeira e da esquerda da segunda, e uma chave sem ligação à direita segura o valor. É isso que o avaliador próprio repete.

# Portfólio Braga

> Condenado à perfeição.

Portfólio pessoal com tema glitch/Matrix, feito com Astro e Three.js (WebGPU, com WebGL 2 como reserva). Uma história contada pela rolagem, com uma cena 3D por seção:

1. **Início:** o retrato em blocos, que se desintegra com o mouse.
2. **Projetos:** um carrossel de telas no branco.
3. **Sobre:** o corredor das máquinas.
4. **A queda:** a cidade, o escolhido e quem o persegue.
5. **As pílulas:** o gigante no escuro oferece duas. A azul volta ao início; a vermelha mostra até onde vai a toca do coelho: o contato. Em teste: esta seção só aparece com `?pilulas` no endereço.

O nome e os itens do menu não mostram a página rolando: a tela apaga e acende na seção pedida.

**Situação:** em construção. Os textos e as imagens dos projetos ainda são provisórios. Os [créditos](#créditos) estão no fim desta página.

## Como rodar

```bash
npm install
npm run dev       # servidor de desenvolvimento em http://localhost:4321
npm run build     # gera o site em dist/
npm run preview   # serve o que foi gerado
```

Acrescente `?debug` ao endereço (por exemplo `http://localhost:4321/?debug`) para abrir o painel de depuração: ele mostra o scroll, o mouse, a cena ativa e os quadros por segundo como o worker de render os recebe. Os botões de seção pulam para o começo dela, e os de transição para o meio dela; cada deslizador move dentro da seção ou da transição escolhida. O botão "repetir a introdução" toca de novo a entrada do hero (o brilho e o retrato aparecendo). Os botões "mouse: fluido" e "mouse: repulsão" trocam como o mouse desintegra o retrato. Os botões "pós" ligam e desligam os passos de pós-processamento: o brilho (bloom), a correção de cor, o filtro de TV e o rastro do mouse visto como uma mancha verde. As linhas "cor" mostram a paleta de cada seção (`src/data/cores.js`); com mais de uma opção numa seção, escolhem entre elas, e a escolha fica guardada no navegador.

Acrescente também `?webgl` (`/?debug&webgl`) para forçar o renderizador de reserva, WebGL, mesmo onde há WebGPU.

Para testar o preloader: `?lento=200` limita a carga dos arquivos a 200 KB/s (por arquivo) e `?semcache` baixa tudo de novo da rede, por exemplo `/?lento=200&semcache`.

Num aparelho lento (menos de 40 quadros por segundo por alguns segundos), o site baixa sozinho a densidade do desenho, em dois degraus (`src/render/nivel.js`). `?nivel=0`, `1` ou `2` prende um degrau, para ver ou medir. Com `?debug` a descida sozinha fica desligada.

Num celular ou tablet o site é uma página simples, sem a cena 3D: imagens das cenas que se fundem enquanto se rola, e os projetos em cartões (`src/scripts/simples.js`, `src/data/simples.js`). `?simples` mostra essa página no computador, e `?simples=0`, num celular, a versão dele com o 3D.

Nessa versão com o 3D a cena é mais leve desde o começo: imagens menores, menos pontos e quatro degraus próprios (`src/scripts/aparelho.js` decide; `docs/portfolio/Desempenho.md`). `?leve` testa isso no computador, e `?leve=0` tira. Um celular vai sempre pelo WebGL (`?webgpu` testa o outro). `node tools/medicao/servidor_celular.mjs` abre o `dist/` na rede de casa e anota a velocidade no aparelho.

No `npm run dev`, `?bancada` abre a bancada de tempo da queda (Theatre.js, só no desenvolvimento).

## Pastas

```
src/                  o site
  layouts/Base.astro  página base: canvas da cena 3D, preloader, menu e conteúdo por cima; a troca
                      de página não recarrega (ClientRouter) e o canvas fica (transition:persist)
  components/Menu.astro botão MENU e o menu sobreposto, com os itens numerados
  components/Cabecalho.astro o nome no topo à esquerda e o link de contato à direita
  components/Contato.astro o contato, a janela que a pílula vermelha abre
  components/Embaralhado.astro texto que se embaralha até formar a palavra
  data/               listas usadas pela página e pelo worker
    secoes.js         as seções de scroll da página inicial (uma cena para cada) e os textos de cada uma
    projetos.js       os projetos (lista, páginas de projeto e painéis da cena)
    contato.js        os textos e os meios de contato que a pílula vermelha mostra
    cores.js          roteiro de cor (decidido na B1): a paleta de cada seção, em camadas de
                      luz (sombra, atmosfera, recorte, brilho, pico), e a correção de cor de cada uma
  pages/index.astro   página inicial: uma seção [data-secao] por cena, com os blocos de texto nos cantos
  pages/projetos/[slug].astro  uma página por projeto (provisória até a B9)
  scripts/            código que roda na página
    render-bridge.js  cria o worker de render e envia o estado a ele a cada quadro
    store.js          o estado compartilhado (scroll, mouse, reduzir movimento)
    scroll.js         scroll suave com Lenis, o progresso de cada seção [data-secao],
                      o encaixe em cada painel das seções com data-encaixes e a posição
                      guardada ao sair da página inicial (volta a ela ao retornar)
    pointer.js        posição e velocidade do mouse ou do toque
    debug.js          painel ?debug
    projetos.js       marca na lista de projetos o painel que está de frente
    sala.js           a sala do projeto: o clique no painel do centro abre o portal (desenhado em
                      scenes/projetos.js); rolar, FECHAR ou Esc fecha. Provisória até a B9
    preloader.js      barra do preloader (progresso vindo do worker) e o fade de 0,3 s
    menu.js           abre e fecha o menu, leva às seções e marca o item ativo
    recomeco.js       a passagem pelo preto: a volta ao começo e os itens do menu
    escolha.js        o clique numa pílula: a azul volta ao começo, a vermelha abre o contato
    contato.js        abre e fecha o contato
    embaralhar.js     o texto embaralhado: as letras trocam até formar a palavra ao entrar na tela
    tema.js           põe no <html> o nome da seção na tela; o CSS troca as cores dos textos por ela
  render/             código que roda no worker: renderer, cena e laço de desenho
    carga.js          baixa os arquivos das cenas contando os bytes e os passa aos leitores
                      (glTF com Meshopt, KTX2, imagens e JSON)
    recursos.js       lista dos arquivos que as cenas usam (os quadros e os dados do retrato)
    nivel.js          a qualidade do desenho: baixa a densidade de pixels num aparelho lento
    aparelho.js       o que o worker sabe do aparelho leve, e as imagens soltas depois de subir
    ritmo.js          de quantas em quantas atualizações da tela se desenha (docs/portfolio/Desempenho.md)
    amostra.js        a rolagem levada até a hora de cada quadro
    cidade/cidade.js  a cidade da queda: os prédios em laço, o giro da rua, a noite, as janelas, a
                      luz do escolhido nas fachadas
    queda/roteiro.js  o roteiro da queda, em funções puras do progresso: a câmera, as câmeras
                      lentas, o Devorador e o que ele come, os clarões, o apagar e a brasa; e os números
                      do que anda no relógio (a cidade passando, a chuva, o corpo dele)
    queda/devorador.js  quem o persegue: um bicho de prédios em instâncias, ao longo de uma espinha
    animacao/         utilitários de movimento: eases, amortecimento, ruído, quaternion
    retrato/analise.js silhueta de cada quadro do retrato, e o mapa da aura (a grade que se
                      subdivide perto da silhueta)
    retrato/buraco.js a desintegração pelo mouse: o cursor deixa um rastro que apaga logo
                      (mais devagar quanto mais rápido o mouse); onde ele está forte é buraco
                      (andando, só a meia-lua da frente), e os blocos do retrato (pinos 3D que
                      inclinam e ficam furta-cor) vão para a beirada, arrastados um pouco na
                      direção do mouse (girando, o redemoinho), são lançados para a frente no
                      movimento rápido e voltam, ainda inclinados por ~1 s; a beirada de
                      dentro do buraco tem uma linha fina e brilhante. Numa chicotada (mais de
                      3 alturas de tela por segundo), uma faixa de riscos horizontais atravessa
                      a tela na altura do cursor (scenes/hero.js) e some em ~0,7 s
    scenes/           uma cena por arquivo
      gerenciador.js  liga cada seção da página à sua cena pelo nome e desenha as transições
      queda.js        a queda: põe na tela o que o roteiro pede (ele, o Devorador, os clarões, o tom)
      queda-coreografia.js  o corpo dele na tela: de onde cai, o tombo e o giro
      trilho.js       trilho da câmera (posição, alvo, giro e zoom), percorrido pelo progresso da seção
      particulas.js   partículas no ar (a chuva da queda, a poeira do corredor), calculadas na placa de vídeo
    pos/              pós-processamento
      cadeia.js       fila de passos da imagem da cena até a tela; liga e desliga cada passo
                      (brilho/bloom, correção de cor, filtro de TV, rastro); o filtro de TV
                      tem a faixa de interferência que atravessa a tela (só no hero e nos
                      projetos, scenes/gerenciador.js) e a ondulação, uma faixa que ondula
                      como água e desce pela tela enquanto os braços do corredor estão de pé
      erro.js         a engolida: o que resta da imagem corre para a boca do Devorador
      lente.js        lente de TV antiga sobre a tela inteira (sempre o primeiro passo)
      rastro.js       textura do rastro do mouse: por onde o cursor passou, apagando com o tempo
    transicoes/       peças das passagens entre seções: na cena (hero e corredor como painéis dos projetos), chão
                      (corredor → queda), despertar (queda → pílulas: chuva de código e branco) e mistura
  styles/global.css   estilos globais
  styles/simples.css  a página simples do celular

public/
  retrato/            o retrato do hero: quadros.webp (os quadros do vídeo da cabeça, com
                      transparência) e retrato.json (roteiro do loop e medidas da cabeça)
  corredor/braco.glb  o braço robótico do corredor (o do original, Jayson Stauffer, CC BY 4.0, com a
                      ferramenta), montado por tools/braco_original.py e gerado por tools/gerar_braco.mjs
  queda/              a queda: escolhido.glb (a queda dele por física, gravada no Blender, em laço),
                      escolhido-agarrado.glb (só o movimento dele ao ser agarrado), escolhido.webp
                      (a reserva dele em imagem), quadros.json (onde fica cada quadro dela) e
                      devorador.glb (os pedaços de prédio de quem o persegue, com a textura da cidade;
                      devorador-leve.glb é o do celular)
  simples/            as imagens das cenas na página simples do celular (src/data/simples.js)
  projetos/           a imagem de cada painel dos projetos (src/data/projetos.js), 1600 × 1012
                      (proporção do painel, 1,58:1); as de agora são provisórias e neutras
  decodificadores/    Basis copiado do three.js a cada dev/build (fora do Git)

testes/retrato/       protótipo da introdução e do retrato (abre direto no navegador)
  teste-retrato.html  página do teste
  retrato-dados.js    textura e medidas da cabeça, gerado por tools/gerar_retrato.py
  previa-retrato.png  captura do estado normal

tools/
  copiar-decodificadores.mjs  copia o Basis do three.js para public/ (roda sozinho, via
                      astro.config.mjs)
  gerar-teste-carga.mjs gera arquivos de teste do carregamento (glTF com Draco e Meshopt, KTX2),
                      usados na A6   uso: node tools/gerar-teste-carga.mjs
  gerar_lod_bloco.mjs  põe em public/cidade/bloco.glb as versões leves do prédio, para os de longe
  gerar_corredor_leve.mjs  o mesmo no corredor do original, a partir de material/corredor-original/
  gerar_braco.mjs     converte um braço do MuJoCo Menagerie (baixado em material/modelos) em
                      public/corredor/braco.glb: simplifica, engrossa e acha a pose; uso: node tools/gerar_braco.mjs
  gerar_retrato.py    converte o vídeo da cabeça nos quadros e dados do retrato (e no
                      retrato-dados.js do protótipo)
                      uso: python tools/gerar_retrato.py material/videos/cabeca-180.mov public/retrato
  queda_corpo_solto.py  a queda dele no Blender (física), sem abrir janela, com a coluna solta por
                      cima da gravação de queda_e3_ele.py; gerar_escolhido.mjs a
                      comprime para o site (o laço, ou um trecho com --trecho e --so-movimento)
  devorador_pecas.py  as peças do Devorador no Blender, sem abrir janela; gerar_devorador.mjs as
                      comprime em public/queda/devorador.glb e devorador-leve.glb
  servidor_medicao.py servidor local da medição (porta 8766): serve vídeos com Range e grava
                      resultados em material/medicao/   uso: python tools/servidor_medicao.py
  medicao/            mede painéis quadro a quadro (bordas, giros, cantos) em vídeos de referência
                      e em capturas do nosso render; abrir http://127.0.0.1:8766/tools/medicao/
                      As capturas do render saem do site com ?debug: __medicao.irPara(...) e
                      __medicao.capturar('nome.png') no console. Para comparar com a referência,
                      capturar('nome.png', { largura: 1920, altura: 1080, parado: true }) desenha
                      nesse tamanho, sem depender da janela, e sem a oscilação da câmera;
                      com { instante: 521.2 }, desenha nesse instante do relógio do render
                      (para fotografar um momento exato da onda dos braços do corredor).
                      Banco do mouse (B4): __medicao.banco('prefixo', { pontos, capturas, recorte })
                      repete uma trilha do cursor no hero, com o relógio andando 1/60 s por ponto,
                      e grava os quadros pedidos. A trilha do cursor do original e as medidas
                      estão em material/medicao/ini-cursor.json e ini-resumo.md.
                      Da queda: fluidez.mjs confere as curvas do roteiro e do corpo, emenda-do-laco.mjs
                      a emenda da gravação dele, qps-queda.mjs mede os quadros por segundo e
                      gravar-queda.mjs grava a tela (os dois só com a máquina parada).
                      ajustar.py ajusta o modelo dos projetos aos números medidos (só passagens de
                      projetos escuros: conteúdo claro some no fundo e desloca a medida).
                      A cena dos projetos muda com a proporção da janela (AJUSTE_PROPORCAO em
                      scenes/projetos.js), medida ao vivo no original em 1440×1080 a 1920×880.

material/             fora do Git (pesado)
  videos/             vídeo da cabeça girando 180°
  referencia/         gravação do site de referência e folhas de comparação
```

`_to_delete/` guarda arquivos que não são mais usados. Pode apagar a pasta inteira.

## Créditos

**[Dominik Fojcik](https://www.fojcikdominik.com/):** este site é baseado no portfólio dele. O código, a direção e os números das cenas foram estudados e copiados com a permissão do autor, e os arquivos do corredor (`public/corredor/original/`) são os dele, usados com o mesmo consentimento.

### Modelos 3D

| Modelo | Autor | Uso | Licença |
| --- | --- | --- | --- |
| [6 Axis Industrial Robot Arm](https://sketchfab.com/3d-models/3ecc74c22c584b2b8295f17dedcdb89f) | Jayson Stauffer | O braço robótico em `public/corredor/braco.glb`. Alterado: sem texturas, separado em peças com juntas, reduzido, e com ferramenta, conectores e cabos nossos | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [LOW POLY - ASIAN TOWER BLOCK](https://sketchfab.com/3d-models/low-poly-asian-tower-block-694adf5094fa41f99a245ed822293f47) | Colin.Greenall | Os prédios da queda. Alterado: sem os letreiros, deitado e repetido em grade, com as cores da cena | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Low Poly Male Character](https://sketchfab.com/3d-models/low-poly-male-character-free-download-634469944b1f4778940da77b72deb439) | alicewithalex | Os clones de versões anteriores da queda. Alterado: esqueleto refeito, partes do corpo juntas numa malha, e animado | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Fists (2025) \| First Person Animations](https://sketchfab.com/3d-models/fists-2025-first-person-animations-c7e8f959c4094be991b02213d4e66c20) | 1Matzh | As mãos fechadas do gigante. Alterado: ajustada à mão do gigante, na pose fechada e com o pulso girado, e animada | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Human Base Meshes | Blender Studio | A cabeça e as mãos abertas do gigante. Alterados | CC0 |

### Fontes

| Fonte | Autor | Licença |
| --- | --- | --- |
| [Doto](https://github.com/oliverlalan/Doto) | The Doto Project Authors | SIL Open Font License 1.1. As maiúsculas acentuadas foram redesenhadas num arquivo à parte, com a mesma licença (`src/fontes/doto-acentos-LICENSE.txt`) |
| OffBit | Power Type Foundry | Grátis para uso pessoal; o uso comercial pede a licença paga |

### Programas

| Programa | Licença |
| --- | --- |
| [Astro](https://astro.build/) | MIT |
| [three.js](https://threejs.org/) | MIT |
| Basis Universal (texturas KTX2, com o three.js) | Apache-2.0 |
| meshoptimizer (geometria comprimida, com o three.js) | MIT |
| [Lenis](https://github.com/darkroomengineering/lenis) | MIT |

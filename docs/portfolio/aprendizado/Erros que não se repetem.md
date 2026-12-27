---
tags:
  - aprendizado
  - erros
aliases:
  - Lições
  - Não repetir
criado: 2026-12-13
---

# Erros que não se repetem

A lista curta, para ler antes de tentar de novo. Cada linha aponta a nota com o porquê. O registro completo, com datas, está em [[Tentativas]].

## Processo

- Código antes de uma imagem aprovada. A F2b tinha bom movimento e desenho feio ([[Processo e portões]]).
- Renderizar um movimento descrito só em palavras, mesmo com a leitura confirmada por escrito. Em 2026-12-20 o Braga confirmou a minha leitura do movimento das mãos do gigante e, ao ver a prancha, mandou um vídeo: a posição, o giro e o caminho estavam errados. Movimento se confirma com imagem ou referência ([[Roteiro da entrada]]).
- Medir antes de olhar. A v4 passou na fluidez e era feia ([[Medição e testes]]).
- Ajustar curvas em loop, somar ossos, mais clones, outro modelo. Mais complexidade sem melhorar a leitura ([[Modelagem e rig]]).
- Refazer pelo vídeo o que dá para ler no código. O corredor só ficou igual portado peça por peça ([[Porte do corredor]]).
- Seguir uma regra velha que a direção nova já derrubou ([[Processo e portões]]).
- Confiar numa prancha montada como se fosse o site ([[Luz, cor e pós]]).
- Deixar dois arquivos do mesmo rig se separarem ([[Modelagem e rig]]).
- Gravar a tela ou medir qps com alguém usando o PC: grava a tela dessa pessoa e abre uma janela por cima dela ([[Medição e testes]]).
- Prever pela conta o que a imagem responde. Em 2026-12-14 o assistente disse ao Braga que as figuras das mãos não casavam mais com o corpo (de 50° a 95° de diferença de ângulo em três pontos); postas lado a lado no site, elas serviam como estavam. Antes de dizer que uma peça precisa ser refeita, ligar e olhar ([[Plano da sessão 4]], andamento da E2).
- Prender ao grupo dele uma coisa que não é dele. A massa do clarão de 0,30 era filha do grupo do escolhido: quando ele passou a crescer 2,6 vezes na passagem, ela cresceu e saiu da tela sem ninguém ver, porque as mãos estavam desligadas. O que tem tamanho próprio na tela desconta a escala do grupo.
- Tratar como defeito do site o que só aparece na captura. Os "riscos de luz" de 2026-12-14 eram o brilho esticado por uma captura de forma diferente da janela; o visitante nunca os viu ([[Medição e testes]]).
- Afinar a curva de um movimento antes de olhar a pose do ângulo em que ela vai aparecer. Em 2026-12-14 a queda dos membros depois do agarrar passou em três rodadas de medida e, virada como na tela, mostrava braços esticados para trás e uma perna chutada: as juntas dobravam para onde um corpo não dobra ([[Tentativas]]).

## Movimento

- Atuação feita por fórmula: sai mecânica ([[Animação pela rolagem]]).
- Atlas para movimento: misturar imagem não interpola pose ([[receita-da-fluidez]]).
- Acelerar até parar de uma vez. Toda ação acaba com velocidade e aceleração indo juntas a zero ([[Animação pela rolagem]]).
- Pausa morta seguida de ação brusca. Em 2026-12-20 as mãos do gigante ficavam 0,62 s com tudo em zero e depois saíam a 218°/s; passavam na mesa e o Braga viu a falta de fluidez na hora. A pausa é viva, a ação seguinte começa antes de a anterior acabar, e tem antecipação ([[receita-da-fluidez]], "A pausa viva").
- Medir a animação por um caminho e mostrar por outro. Em 2026-12-21, ao exportar o gigante para o site, apareceu que a cabeça nunca inclinou nos quadros em barro das E3 e E4: `gigante_pose.zerar()` volta os ossos para XYZ depois de o modo ter sido posto em quaternion, e as chaves de giro ficavam sem efeito. As medidas vinham da pose logo depois de posta (certas) e os quadros, da linha do tempo (sem o giro). O Braga aprovou o que viu. Depois de chavear, ler de volta a linha do tempo num quadro do meio e comparar com o que se quis pôr ([[Roteiro da entrada]]).
- Entrada totalmente reta: parece dura ([[Corpo mole e a queda dele]]).
- Um corpo desacordado com as mãos rápidas: parece acordado ([[Corpo mole e a queda dele]]).
- A chuva endireitada até a prumo quando a câmera gira: ela gira com a câmera ([[Câmera do site e geometria]]).
- Movimento de câmera que cabe em menos de 0,14 de rolagem: vira balanço ([[Câmera do site e geometria]]).
- Sensação de queda feita só com a câmera, em função da rolagem: três rodadas sem o Braga sentir nada. Com a rolagem parada o mundo parava. A queda só se sentiu quando a cidade passou por ele no relógio, com a rolagem como acelerador ([[Plano da sessão 4]], E2, rodada 4).

## Mãos

- Mão espalmada parada: lê como "pare" ([[Mãos]]).
- Punho mole virado para o céu: lê como "mãos ao alto" ([[Mãos]]).
- Todos os dedos dobrando igual ([[Mãos]]).
- Mão de perfil: vira graveto. Mão curva de dorso: vira bolo ([[Mãos]]).
- Dobrar o dedo em volta de um eixo tirado do corpo: na mão esticada, isso torce em vez de dobrar ([[Mãos]]).
- Braço sem corpo entrando pela borda ([[Encenação e composição]]).

## Imagem

- Clones pequenos e separados: leem como cardume ([[Encenação e composição]]).
- Braços de todos os lados em volta dele: a estrela ([[Encenação e composição]]).
- Sombra física nas fachadas com a câmera do site: vira um tufo ([[Encenação e composição]]).
- Brilho em tudo: vaza em manchas e engole a forma ([[Luz, cor e pós]]).
- Raios fortes demais: um cone que engole o corpo ([[Luz, cor e pós]]).
- Contar com a ordem de desenho entre um corpo opaco e uma silhueta transparente: o opaco vem sempre antes, e a silhueta o apaga ([[Luz, cor e pós]]).
- Duas máscaras num arquivo com perda: uma vaza na outra, e o clarão mostra ([[Luz, cor e pós]]).
- Torres compridas e abertas em volta de uma boca: viram dedos de uma mão gigante ([[Tentativas]]).
- Trocar uma conta para ficar mais leve e medir antes de olhar: em 2026-12-15 a luz dele sumiu do Devorador e os números tinham melhorado ([[Luz, cor e pós]]).
- Imagem gerada com rosto publicada: os rostos derivam para personagens de filme ([[Encenação e composição]]).

## Página e interação

O registro está em [[Caça de bugs]].

- Ouvir o clique de um link no documento, na subida: o roteador do Astro ouve no mesmo lugar e chega antes. O nosso ouve na descida (captura).
- Começar um efeito de texto quando a cena fica pronta, sem olhar se alguém já o vê. Ele roda escondido, e as letras "apenas aparecem".
- Dizer "pronto" quando a cena acaba de ser montada: a placa ainda vai desenhar os primeiros quadros, e o site engasga na cara de quem chegou.
- Guardar a posição da rolagem em pixels: ao mudar o tamanho da janela, é outro ponto da história. Guardar em telas.
- Uma trava de rolagem só para o menu, a sala e a carga: quem fecha primeiro solta a dos outros. Cada um tem a sua.
- Perguntar à `window` dentro do worker: ela não existe, e o teste dá "não" calado. O tamanho chega pelo `redimensionar`.
- Copiar um tamanho do original medindo numa largura de tela só. A letra dele cresce com a tela: em 1280 era igual à nossa, em 1920 era 25% maior. Medir em várias larguras, e procurar a regra.
- Procurar o peso do site no pós-processamento. Medido em 2026-12-15, ele quase não pesa; quem entupia a placa era a geometria, com milhares de prédios inteiros a um pixel de tamanho ([[Desempenho]]).
- Desligar a profundidade da tela final do three.js: a compilação antecipada usa essa opção para todas as cenas, um shader da queda quebra, e os outros são refeitos no meio da rolagem (429 ms parados).
- Comparar duas capturas tiradas em momentos diferentes para dizer que "a imagem não mudou". A chuva e o corpo andam. Os dois jeitos se desenham no mesmo instante (`__medicao.comparar`).
- Medir quadros por segundo sem olhar o que mais está aberto. Havia um jogo usando metade da placa.
- Pôr mais uma borda suave (`smoothstep`) por ponto nos shaders do gigante sem abrir o site com `?webgl`. Com três em `escurosAqui`, a placa sem WebGPU não acabou de carregar em mais de 2 minutos; com duas, usando a da saída ao contrário, carrega em segundos. Mexeu no shader, testa a carga com `?webgl` ([[Roteiro da entrada]]).
- Medir a carga ou os quadros numa aba coberta: ela só desenha quando alguém tira uma foto da tela, e o site parece travado. Puxar quadros, ou deixar a aba à vista.
- Usar `sign()` do TSL para escolher um lado: na placa sem WebGPU o lado sai trocado. Comparar com `select`.
- Pôr um `get` no objeto que uma cena devolve: o gerenciador a copia com `...`, e o valor congela no da criação. O clique nas pílulas ficou morto na página, e o banco de quadros não viu, porque não passa por ela. Usar função, e conferir com mouse e teclado de verdade.
- Passar o módulo `THREE` inteiro como argumento: o empacotador deixa de cortar o que não se usa, e o pacote do site cresce 256 KB para todo visitante. Importar pelo nome, e procurar `TubeGeometry` no `app-*.js` depois do build.
- Dar à cena uma altura que muda com a barra do navegador do celular (`100dvh`, ou a da janela): a cada rolagem os alvos são refeitos, e o three.js 0.187 não apaga os antigos na versão sem WebGPU. A memória cresce até o navegador matar a página. Usar `lvh`, e apagar o alvo inteiro na troca ([[Desempenho]]).
- Desligar a profundidade da tela final (`depth: false`) com WebGPU: as peças que escrevem profundidade não compilam. Só na versão sem WebGPU.
- Acalmar um movimento com um amortecimento simples: ele parte com a velocidade máxima e dá um arranque. Usar a `Mola`, que sai do zero.
- Comparar a primeira rodada do banco de quadros com a segunda da mesma página: a queda e a abertura guardam estado, e a diferença parece um defeito. Primeira com primeira, com a página recém-aberta.
- Medir "a pessoa subiu a página" com `window.innerHeight`: no celular, a barra do endereço que some puxa o fim da página uns 56 px para cima, e parece gesto. Usar `alturaDaTela()`, que não muda com a barra.

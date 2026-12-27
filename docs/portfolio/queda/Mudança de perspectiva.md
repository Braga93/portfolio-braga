---
tags:
  - queda
  - pesquisa
criado: 2026-12-13
---

# Mudança de perspectiva

Pesquisa curta, pedida pelo Braga em 2026-12-13, no portão da E2 do [[Plano da sessão 4]]. O pedido: achar o termo técnico de quando alguém cai sem mudar a direção da queda, mas a câmera ou o cenário passam ao espectador uma sensação de mudança de perspectiva. Ele sente que o giro de 270° do escolhido não transmite movimento.

Não há um termo só. O que ele descreve tem nome na percepção (por que funciona) e é feito com alguns movimentos de câmera que têm nome no cinema.

## Na percepção

| Termo | O que é | Fonte |
| --- | --- | --- |
| Movimento induzido (efeito Duncker) | Um objeto parado parece se mexer porque o que está em volta dele se mexe. O exemplo de sempre: a lua parece correr atrás das nuvens. | [Wikipedia](https://en.wikipedia.org/wiki/Induced_movement) |
| Vecção | Quem assiste, parado, sente que é ele que se move, porque uma parte grande do campo de visão se move. O exemplo: o trem ao lado sai e parece que é o seu. | [Frontiers in Psychology, 2015](https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00193/full) |
| Paralaxe de movimento | O que está perto passa depressa e o que está longe quase não anda. É o que dá profundidade e velocidade. | [Universidade de Lancaster](https://www.lancaster.ac.uk/fas/psych/glossary/motion_parallax/) |
| Fluxo óptico | A cena inteira se abre a partir de um ponto, e esse ponto é para onde se vai. | [Nature, 1988](https://link.springer.com/article/10.1038/336162a0) |

## No cinema

| Termo | O que a câmera faz | O que se vê | Fonte |
| --- | --- | --- | --- |
| Dolly zoom (efeito Vertigo, contra-zoom, zolly) | Avança ou recua enquanto a lente faz o contrário | O personagem fica do mesmo tamanho e o fundo estica ou achata. Foi feito para dar vertigem | [StudioBinder](https://www.studiobinder.com/blog/what-is-the-vertigo-effect/), [Wikipedia](https://en.wikipedia.org/wiki/Dolly_zoom) |
| Plano em arco (órbita) | Dá a volta no personagem, que fica no quadro | O ponto de vista muda em volta dele; o fundo corre por trás | [StudioBinder](https://www.studiobinder.com/camera-shots/camera-movements/arc-shot/) |
| Bullet time | A órbita com o personagem congelado ou em câmera lenta extrema | O tempo para e o ponto de vista continua andando. É o efeito de Matrix | [Morphic](https://morphic.com/ai-glossary/arc-shot) |
| Rolagem de câmera (ângulo holandês) | Gira em volta do eixo da lente | O horizonte inclina; dá desorientação | [Wikipedia](https://en.wikipedia.org/wiki/Dutch_angle) |

Não achei glossário de cinema em português para confirmar as traduções; os nomes em inglês são os que as fontes usam.

## O que a queda já tem e o que falta

- **Já tem:** a rolagem de câmera (os 90° que a cidade gira), uma órbita curta (22°, na blocagem) e a câmera lenta. Na blocagem a órbita e a câmera lenta quase não acontecem juntas.
- **Não tem:** o dolly zoom (hoje a lente fecha e ele cresce junto, que é um zoom comum), o bullet time (órbita e câmera lenta no mesmo trecho), a paralaxe de coisas passando rente à câmera e uma troca grande de ponto de vista (vê-lo de cima e depois de baixo).

Qual destes é o que o Braga tinha em mente decide a nova D1 ([[Plano da sessão 4#Decisões do Braga (primeira rodada)]]).

## O teste no site (2026-12-13)

**Primeira leva: não funcionou.** Dolly zoom, bullet time, paralaxe e uma mistura, lado a lado no `?debug`. O Braga não sentiu nada com nenhum. Três só mexiam no fundo, que é quase preto de 0,40 em diante (mudavam de 6% a 14% da imagem), e os tamanhos eram pequenos, porque a cidade só existe à frente da câmera e as paredes ficam a 1,2 do meio da rua.

**O que a pesquisa não dizia e o teste mostrou:** nenhum desses efeitos dá sensação de queda sozinho. Ela vem de três coisas que a cena não tinha: o mundo passando depressa por ele, alguma coisa que continua andando quando a rolagem para, e o personagem mudando na tela (e não só o fundo).

**Segunda leva (a rodada 3 da E2):** na opção "efeito (com a blocagem)" do `?debug` e em `EFEITOS`, em `src/render/queda/roteiro.js`. A prancha é `testes/queda/sessao4-e2-efeitos.jpg`.

| Efeito | O que foi montado |
| --- | --- |
| Câmera acompanha | A câmera fica parada no ar e segue ele com o olhar: vê as costas quando ele vem de cima, o perfil quando passa e a frente quando se afasta para baixo. O corpo muda na tela |
| Chuva segue a queda | A chuva para no ar quando ele passa, sobe quando ele cai mais rápido que ela e volta a cair quando as mãos o agarram |
| Os dois | As duas coisas juntas |

O giro de 270° dele saiu (a D1): ele cai e termina de costas, de perfil.

O que continua faltando para uma queda de verdade, e é trabalho da E3: a cidade passar depressa (hoje um andar leva mais de uma tela de rolagem) e o corpo dele continuar vivo sem rolar (hoje a gravação congela).

**Terceira leva (a rodada 4 da E2, 2026-12-14): a queda no relógio.** A segunda leva também não passou sensação. O que as duas tinham em comum: tudo era função da rolagem, e com ela parada o mundo parava. A terceira parte do que a pesquisa acima chama de fluxo óptico e vecção: o cenário tem de passar por ele o tempo todo. A cidade virou uma esteira que anda no relógio, a rolagem acelera a queda, e a chuva, a lente, o quadro e o corpo dele respondem à velocidade. Está na opção "a cidade passa" do `?debug`; a prancha é `testes/queda/sessao4-e2-queda-viva.jpg` e o detalhe, no andamento da E2 do [[Plano da sessão 4]].

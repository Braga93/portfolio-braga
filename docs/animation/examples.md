# Exemplos: bom e ruim

Código deste projeto (ou do que já foi corrigido nele), com o porquê. Os utilitários citados estão em `src/render/animacao/`.

## 1. "Vida" com uma senoide

Ruim (`scenes/queda.js` de antes, com cápsulas no lugar dos corpos; já saiu do site e está na tag `queda-f1`):

```js
escolhido.rotation.z = Math.sin(segundos * 2) * 0.2 * movimento;
const balanco = Math.sin(segundos * 3 + i) * 0.08 * movimento;
```

Por quê: período fixo, amplitude fixa, simétrico. O olho reconhece o relógio em dois ciclos. Todos os clones balançam com a mesma frequência, só com fase diferente.

Bom (a física do vento em `tools/conceito_adao.py`, e como escrever o mesmo no site):

```js
const pendulo = new Mola({ frequencia: 1 / 1.2, amortecimento: 0.3, valor: 12 });
const rajada = new Rajada({ amplitude: 7, tau: 0.9, semente: i });
// por quadro
const angulo = pendulo.passo(12 + rajada.passo(dt), dt);
```

Por quê: um pêndulo amortecido em volta de um equilíbrio deslocado pelo vento, com rajadas lentas e determinísticas. Nenhum ciclo é igual ao anterior; cada clone tem a sua semente e o seu período.

## 2. Suavização por fração fixa por quadro

Ruim (como estava em `scripts/pointer.js`):

```js
p.vx += (vxAgora - p.vx) * 0.25; // por quadro
```

Por quê: a 120 Hz suaviza o dobro do que a 60 Hz. O mesmo gesto do mouse dá uma velocidade diferente conforme o monitor.

Bom (como ficou):

```js
const k = 1 - Math.exp(-dt / SUAVIZAR_VELOCIDADE); // SUAVIZAR_VELOCIDADE = 0,058 s
p.vx += (vxAgora - p.vx) * k;
```

Por quê: a constante de tempo é em segundos; 0,058 s dá exatamente os 25% por quadro a 60 Hz e o resultado certo em qualquer taxa.

## 3. Ruído por quadro

Ruim (como estava no tremor da introdução do hero):

```js
u.escurecer.value = estabilizando && Math.random() < 0.3 ? 0.82 : 1;
```

Por quê: não é determinístico (o banco de comparação não reproduz), e pisca mais vezes por segundo em telas mais rápidas.

Bom (como ficou):

```js
u.escurecer.value = estabilizando && sortearEm(Math.floor(s * 60), 17) < 0.3 ? 0.82 : 1;
```

Por quê: um sorteio por passo de 1/60 s do relógio da introdução, com semente. Pisca igual em qualquer máquina e a captura sai sempre igual.

## 4. Deslocamento por quadro

Ruim:

```js
objeto.position.y += 0.01;
```

Bom (`scenes/particulas.js`):

```js
const dt = anterior === null ? 0 : Math.min(segundos - anterior, 0.1);
if (!reduzirMovimento) tempo.value += dt * ritmo; // a posição é função do tempo acumulado (ritmo: a câmera lenta da queda)
```

Por quê: o tempo acumula em segundos, limitado a 0,1 s (uma aba que ficou escondida não salta), e respeita reduzir movimento.

## 5. Tudo junto

Ruim: três braços disparando no mesmo quadro com a mesma curva (foi a frente "robótica" da massa, nov/2026).

Bom (`tools/gestos_alcance.py`):

```python
atraso = {'Chest_04': -5, 'Spine_03': -6, 'Head_06': -4, 'Neck_05': -4,
          'Arm.R_021': -2, 'UpArm.R_022': 0, 'LowArm.R_023': 4, 'Palm.R_024': 8}
```

Por quê: a cascata medida nas capturas (tronco antes, antebraço +4 quadros, punho +8). E entre clones vizinhos, inícios deslocados, espelho e variante diferentes.

## 6. Começar um trecho em velocidade máxima

Ruim (a primeira versão do conceito recalibrado, 1/12/2026):

```python
chaves.append((T(28), pose_disparo, ease_sino_40))
chaves.append((T(31), pose_sobra, ease_out))   # reacelera: pico de 20 m/s² na mesa
```

Bom (como ficou):

```python
chaves.append((T(28), pose_sobra, ease_sino_40))   # o fim do sino já é a sobra
chaves.append((T(35), pose_assenta, ease_inout))
```

Por quê: `ease_out` parte com velocidade máxima; depois de um sino que terminou em zero isso é um estalo. A sobra é o fim da mesma curva.

## 7. Rotação por Euler que dá a volta

Ruim:

```js
objeto.rotation.y = anguloAlvo; // de 179° para −179° o objeto gira 358°
```

Bom (`scenes/ensaio-queda.js`, que saiu do site e está na tag `queda-e0`, e `animacao/quaternion.js`):

```js
rotacao.identity().slerp(deitado, t).premultiply(giroChato); // quaternions
amortecerGiro(objeto.quaternion, metaQ, 0.3, dt);           // hemisfério alinhado
```

Por quê: o slerp no mesmo hemisfério sempre toma o caminho curto e o amortecimento garante continuidade.

## 8. Alocar no laço

Ruim:

```js
function atualizar() {
  const p = new THREE.Vector3(x, y, z); // 60 por segundo, por objeto
}
```

Bom (`scenes/queda.js` de antes, na tag `queda-f1`; hoje o mesmo padrão está em `queda/devorador.js`):

```js
const matriz = new THREE.Matrix4();
const posicao = new THREE.Vector3();
function atualizar() {
  posicao.set(lx + relativa.x, ly + distancia + relativa.y, lz + relativa.z);
  enxame.setMatrixAt(i, matriz.compose(posicao, rotacao, escala));
}
```

Por quê: os objetos são criados uma vez; o laço só escreve neles. As cores da paleta só se leem em `pintar`, que roda ao trocar a paleta; no laço, a cor só é copiada para um objeto que já existe.

## 9. Câmera que copia

Ruim:

```js
camera.position.copy(personagem.position).add(offset); // copia cada tremor
camera.lookAt(personagem.position);
```

Bom (`animacao/camera.js`):

```js
seguidor.passo(camera, { dt, reduzirMovimento }); // a meta é a do trilho; a câmera chega depois
seguidor.impulso(0.04, eixoDoGolpe);              // reage ao impacto por mola e volta sozinha
```

Por quê: a câmera persegue com tau de 0,3 a 0,6 s e reage a impactos em vez de acompanhar micro movimentos.

## 10. Medir antes de afirmar

Ruim: "a animação tem peso" sem evidência.

Bom: a comparação `material/bonecos/conceito-v2/comparacao-fase2-v2-cmu.png`: a curva de rapidez da mão do gesto sobre as curvas das capturas reais; a tira de seis quadros; a cascata. O relatório diz PASSOU, FALHOU (o recuo ainda dá solavanco: 17 m/s²) e NÃO TESTADO (a variante cansada).

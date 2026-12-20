---
name: short-film-director
description: Dirige un short vertical en primera persona, "what if" (30–40 s) o de costumbres raras (40–45 s), a 1080x1920 y 30 fps, a partir del guion aprobado en videos/<nombre>/GUION.md (lo escribe la skill scriptforge). Decide qué pasa en pantalla, adónde mira el espectador, cuándo se corta y qué texto aparece. Abre con una pregunta y un golpe antes de 0,4 s, con Bug como culpable de lo que pasa, cierra en bucle con el fotograma 0 y usa el estilo visual que elija la persona (siempre se le pregunta; los estilos están en engine/styles/). Entrega dos aperturas, un storyboard, un animatic barato, shots.json y captions.json para el motor Three.js del repo. Úsala cuando ya hay un tema elegido y antes de escribir scene.js o tocar Three.js.
---

# short-film-director

> **Regla nº 1: primero storyboard y animatic barato; luego Three.js.**
> No escribas `scene.js` ni modeles nada hasta que la persona apruebe el animatic.

Cadena: la skill de ideas elige el tema → **esta skill dirige el corto** → `threejs-scene`, `threejs-lighting` y `threejs-animation` ayudan a ejecutarlo → `youtube-ficha` prepara lo que se pega en YouTube.

Todos los comandos se ejecutan desde la raíz del repo (donde están `render.js`, `vo.js`, `engine/` y `videos/`). Cada vídeo vive en `videos/<nombre>/`.

Las cuatro reglas de la casa (las mismas que en `scriptforge`):

1. **Abre con una pregunta y en movimiento.** Los 2 primeros segundos son la pregunta-gancho de la voz sobre una imagen que ya se está moviendo en el fotograma 0.
2. **Es un bucle.** El último plano acaba donde empieza el fotograma 0 y la última frase se completa con la pregunta del principio. Sin fundido a negro ni silencio al final.
3. **Un estilo por vídeo, elegido por la persona** (paso 1c). Su `engine/styles/<estilo>/STYLE.md` se lee antes de describir cualquier plano y manda sobre las elecciones estéticas de las skills `threejs-*`.
4. **Bug es el culpable, y se ve.** Lo que el guion dice que hace Bug (`bug` en la cabecera de `GUION.md`) está en pantalla en el fotograma 0, ya en marcha, y Bug vuelve en el último plano para cerrar el bucle (skill `mascota`).

## 0. Entrada

La entrada es `videos/<nombre>/GUION.md`, que escribe la skill `scriptforge` cuando la persona aprueba el guion (si te llaman con `args: videos/<nombre>`, léelo de ahí).

- Si no existe o su cabecera no dice `estado: aprobado`, para y pide el guion aprobado a `scriptforge`. No dirijas un guion sin aprobar.
- **La narración es exactamente** el texto de las líneas `[NARRACIÓN]`, en orden, sin lo que va entre paréntesis (son notas de tono). No la reescribas: si hay que cambiar una frase, propónlo y espera al sí.
- Las líneas `[VISUAL]` son sugerencias, no órdenes: tú decides los planos.
- Si la cabecera dice `modo: costumbres`, el vídeo dura 40–45 s. **La columna** no es "tu día sin la cosa", sino tú metido en la costumbre de principio a fin; Bug no borra nada, te ha colado allí. Ropa, casas, comida y objetos son los de **ese pueblo y esa época** (compruébalos; nada de cascos con cuernos), salvo tú, que vas vestido de americano de hoy: así se ve quién no encaja. La gente del lugar nunca sale ridícula.
- **Tope de duración, sin excepciones.** Cuenta las palabras de `VOZ.txt` (`wc -w`). Si pasa de 110 (126 con `modo: costumbres`), para y pide a `scriptforge` que recorte: no dirijas un guion largo. Pasa lo mismo con el render final: un what if de más de 40 s o unas costumbres de más de 45 s no se entregan. Black Death salió con 147 palabras y 48 s, y siete de los nueve shorts subidos duraban ~60 s; el único de 31 s es el que más porcentaje retiene. Solo se salta si la persona lo pide de forma explícita después de ver este dato.
- `gancho` y `bucle` en la cabecera son la primera y la última frase. Si faltan, o si `bucle + gancho` leídos seguidos no suenan como una sola frase, para y pídeselo a `scriptforge`.
- **Todo lo que se ve o se oye va en inglés**: voz, subtítulos, título, rótulos y contador. Voz provisional, rápida y sin silencios en los extremos para que el bucle no se note: `"voice": {"name": "Daniel", "rate": 180, "lead": 0.05, "tail": 0}`. Si un `GUION.md` dice `idioma: es`, para y pide a `scriptforge` la versión en inglés. Los documentos de trabajo (aperturas, storyboard) pueden ir en castellano; lo que citan de voz y rótulos, en inglés.
- La tabla `## Datos` es la de "Hechos aparte de decisiones creativas" del paso 1: cópiala, no la rehagas. Un dato que no está en esa tabla no sale en pantalla.
- `titulo` es el `title` de `script.json`.
- `VOZ.txt` es el texto limpio de la narración: los subtítulos dicen exactamente esas palabras. Lo que se pega en ElevenLabs es la sección **Voz para ElevenLabs** de `APERTURAS.md` (sección 1b): las mismas palabras más anotaciones. Si existe `vo/voz.mp3`, es la voz final (ver sección 4); si no, usa la voz provisional.

## 1. Lo único

Antes de dibujar nada, escribe en `videos/<nombre>/director/APERTURAS.md`:

- **Lo único**: la idea que el espectador tiene que entender, en una línea.
- **Lo que recordará**, en sus palabras, no en las del canal.
- **La columna**: un ejemplo concreto que viaja del hook al final, con "tú" como protagonista: tu día sin la cosa que Bug se ha llevado. Por ejemplo: tu lavabo sin jabón, el reloj de tu cocina. Como el vídeo es un bucle, la columna acaba en el mismo estado en que empieza.
- **El bucle**: cómo se une el último plano con el fotograma 0 (mismo encuadre, o el movimiento que lleva a él) y cómo vuelve el contador a su valor inicial sin que se note.
- **Hechos aparte de decisiones creativas.** Cada dato en pantalla sale del guion o de una fuente. Nunca inventes cifras; si algo es debatido, dilo.

## 1b. Voz para ElevenLabs

Si `GUION.md` ya trae `## Voz para ElevenLabs v3` (la escribe `scriptforge` desde el 19/12/2026 y la persona ya la ha visto), **cópiala tal cual** a `APERTURAS.md`. Solo se toca si el texto del guion ha cambiado desde entonces, o si incumple las reglas de abajo; en ese caso dilo. Si no la trae, escríbela tú.

Al final de `APERTURAS.md` añade la sección `## Voz para ElevenLabs`: un único bloque de código `text`, en inglés, que la persona copia tal cual en ElevenLabs. Encima del bloque, una línea con el ajuste: **modelo Eleven v3, estabilidad Natural, velocidad 1.1** (Creative exagera; Robust ignora casi todas las etiquetas; si el modelo no ofrece control de velocidad, el ritmo sale de las etiquetas y de pocas pausas).

**Voz rápida y viva**, la del "Cómplice" de `scriptforge`: cerca de 170 palabras por minuto, con cambios de energía.

- El gancho entra **sin pausa ni respiración delante**, con energía: `[curious, quick]` o `[excited]`.
- Cambia de tono cada 2–3 frases para que la voz no se aplane: sube en los re-ganchos, baja en el giro y acelera en las enumeraciones con `[quickly]` o `[rushed]`.
- Pausas con cuentagotas: `[short pause]` como mucho 3 veces y `[long pause]` una sola, antes del giro.
- **La última frase no cae**: acaba en `:` o `—`, con tono de suspense (`[leaning in]`, `[quietly, building]`), sin `[long pause]` ni silencio detrás. Así enlaza con la pregunta del principio cuando el vídeo vuelve a empezar.

**Las palabras no cambian.** Quitando etiquetas y signos, el texto tiene que decir palabra por palabra lo mismo que `VOZ.txt`, porque los subtítulos salen de ahí. Solo puedes añadir anotaciones.

Anotaciones que entiende Eleven v3 (entre corchetes):

| Para | Anotación | Uso |
|---|---|---|
| Pausa breve | `...` | peso o suspense dentro de una frase |
| Pausa marcada | `[short pause]` | donde el guion dice `(pausa)` |
| Silencio largo | `[long pause]` | antes del giro; como mucho 1 por vídeo |
| Velocidad | `[quickly]` `[rushed]` `[quick]` | enumeraciones y escalada; el vídeo va rápido por defecto |
| Corte brusco | `—` | frase que se interrumpe |
| Énfasis | MAYÚSCULAS en una palabra | la cifra o la palabra clave; como mucho una por frase |
| Entonación | `?` `!` `¿` `¡` | pregunta real o exclamación |
| Tono | `[curious]` `[excited]` `[sarcastic]` `[mischievously]` `[serious]` `[calm]` `[warm]` | al empezar la frase; dura hasta la siguiente etiqueta de tono |
| Volumen o ritmo | `[whispers]` `[quietly]` `[slowly]` `[slower, grave]` | frases íntimas o la caída final |
| Reacciones | `[sighs]` `[exhales]` `[laughs]` `[gulps]` | solo si el momento lo pide; como mucho 2–3 por vídeo |
| Libre | `[relieved, almost cheerful]`, `[quietly, with controlled fear]` | describe la voz, no un sonido |

Reglas:
- Traduce cada nota del guion: `(pausa)` → `[short pause]`; `(rápido)` → `[quickly]`; `(tono: más lento, grave)` → `[slower, grave]`; `*palabra*` → MAYÚSCULAS o una etiqueta de tono en esa frase.
- Una etiqueta de tono por frase como mucho; si el tono no cambia, no la repitas.
- Nada de efectos de sonido (`[applause]`, `[explosion]`…): el sonido va en `script.json`.
- Nada de SSML (`<break time="1s" />`, `<phoneme>`): Eleven v3 no lo admite y lo leería en voz alta. Solo si la persona usa Multilingual v2, cambia las pausas por `<break time="0.5s" />` (máximo 3 s, pocas por texto).
- Cifras en letra, como en `VOZ.txt`.
- Un párrafo por bloque del guion, separados por línea en blanco.

## 1c. Elige el estilo (pregunta siempre)

**Antes de las aperturas, pregunta a la persona qué estilo quiere y para hasta que conteste.** No elijas tú uno en silencio, ni siquiera el de la casa: aunque el vídeo anterior fuera en `riso`, se pregunta otra vez.

1. Lista los estilos disponibles leyendo el frontmatter (`label`, `description`, `bestFor`) de cada `engine/styles/*/STYLE.md`. No uses una lista de memoria: si alguien añadió un estilo, tiene que salir.
2. Recomienda uno según el tema, con el motivo en una cláusula, y ponlo primero. Si hay herramienta de preguntas con botones, úsala (un botón por estilo, el recomendado primero).
3. Con la respuesta, escribe `"style": "<nombre>"` en `script.json` (y `"styleOptions"` si el estilo las tiene, por ejemplo `{ "invert": true }` en `lineart`).
4. Lee su `STYLE.md` entero: paleta, color de foco (`palette.focus`), cómo aparecen las cosas, texto y prohibiciones. Todo lo que sigue (aperturas, storyboard, subtítulos, `scene.js`) se escribe en ese estilo.
5. Si la persona quiere comparar, renderiza el mismo plano en varios estilos con `node render.js videos/<nombre> --at 1.2 --style <otro>` (salen en `out/<nombre>-<otro>/stills/`).

## 2. Dos aperturas visuales

Para la misma idea, dos aperturas distintas de 2 segundos. En las dos **la voz dice la pregunta-gancho del guion** (`gancho`); lo que cambia es la imagen. No son dos títulos para la misma película: cada una usa un recurso visual distinto. Recursos:

- en plena acción (ya estás cayendo, corriendo o tocando algo cuando empieza)
- el resultado primero (la consecuencia ya ocurriendo mientras se pregunta "what if…?")
- un momento de tu día que se rompe
- Bug pillado en plena travesura (la cosa ya se encoge, se rompe o desaparece entre sus patas)
- el objeto es la explicación, y se transforma ante tus ojos
- un número que aterriza en algo físico y crece

**Los 2 segundos no se quedan quietos ni un fotograma:**

- En el fotograma 0 **ya hay movimiento**: la cámara está a mitad de un push, una caída o un giro, y algo del plano está cambiando (escala, posición, color). Nada de "quieta 0,5 s y luego…".
- **El primer golpe llega antes de 0,4 s**: la cosa ya se rompe, desaparece o sale volando, o hay un corte duro. vidIQ marcó como fallo los 0,8 s iniciales de coffee-never, que se movían pero sin golpe. Nunca se recorta el principio de la voz para conseguirlo: se cambia la imagen.
- **Bug está en el fotograma 0 haciéndolo**, pequeño pero legible, en la zona del foco.
- **Al menos dos cambios visuales** en esos 2 s: un corte duro, un cambio de escala grande, un objeto que entra con pop o un barrido de cámara. Lo ideal es un corte o un golpe justo en la palabra clave de la pregunta.
- Movimiento rápido al principio y frenando hacia los 2 s (ease out): el ojo llega al foco justo cuando acaba la pregunta.
- Lo que se mueve lleva el color de foco del estilo (`palette.focus` en su STYLE.md) y está en la zona segura del foco.

Cada apertura dice:

- **Fotograma 0 exacto.** Es la miniatura: nunca negro ni un logo. Ya se tiene que notar que algo se mueve.
- **Prueba sin sonido.** Escribe en una línea qué entiende alguien que ve el fotograma 0 con el móvil en silencio: qué pasa y por qué es raro. Si la respuesta necesita la voz, la apertura no vale: pon en el fotograma 0 la consecuencia más loca del vídeo, con Bug haciéndolo, y explícala después. En dino-fries, una patata que cae y una paloma que mira no se entendían sin voz, y fue el short con menos vistas y likes de los tres primeros.
- **Cámara y acción** en esos 2 s, con los dos cambios marcados en su segundo (p. ej. "0,0 s caída; 1,1 s corte a la bota").
- **Voz** (la pregunta) y el **rótulo** que hay en pantalla.
- **Cómo cierra el bucle**: qué plano final lleva a este fotograma 0.
- **Por qué para el scroll**, en una frase.

Pon primero tu recomendación con el motivo en una cláusula. Si la persona está, **para hasta que elija** (una mezcla cuenta como una). Si pidió que no pares, coge la recomendada y nombra la otra en una línea.

## 3. Storyboard: cada plano revela algo

Escribe `videos/<nombre>/director/STORYBOARD.md`, un bloque por plano:

```
## P03 · 0:06.5–0:09.0 · corte duro
- revela: que la mano no se aparta del mango
- acción: la mano se cierra sobre el mango al rojo y se queda
- cámara: push lento hacia la mano, mirada fija en el mango
- foco: la mano (x 0.55, y 0.45)
- voz: "You don't pull away. No reflex."
- rótulo: SECOND 3
- sonido: chisporroteo al tocar
- pasa al siguiente por: el humo sube y se corta a la calle
```

Reglas:

- **Cada plano revela una cosa nueva**: un dato, una escala o una consecuencia. Si un plano no revela nada, fúndelo con otro o quítalo.
- **Cada plano causa el siguiente**: "así que…", "lo que significa…". No son eslóganes en fila.
- **Ritmo vertical, rápido y dinámico** (que nunca se sienta un tostón): planos de 0,6–1,9 s, media de ~1,0 s; ninguno pasa de 2 s. En 35 s salen unos 32–36 planos (receta completa en 3b). Si una frase dura más de 2 s, córtala por dentro con un plano más cerrado del mismo decorado (un `P05b` con otra cámara y corte duro): la acción sigue su reloj, solo cambia el encuadre. Los planos de 0–2 s siguen las reglas de la apertura.
- **Re-ganchos**: donde el guion reabre la curiosidad (hacia 0:12 y en el dato real) hay un golpe visual: corte duro, cambio de escala o el color de foco entrando en plano.
- **Bucle**: el último plano acaba en el encuadre del fotograma 0 (misma pose de cámara o el movimiento que desemboca en ella) y el contador vuelve a su valor inicial. Comprueba la unión con `--at` en el último fotograma y en el 0: puestos uno detrás del otro, no se tiene que notar el salto.
- **Estilo**: cada plano dice de qué está hecha cada cosa, qué color lleva y qué único objeto va en el color de foco, según el `STYLE.md` del estilo elegido. Si el estilo usa ambientes por plano (`toon`), cada plano dice su `mood`.
- **Escenario completo, nunca vacío**: cada plano dice su atrezzo en tres capas: primer plano (un objeto de uso: cubo, barril, herramienta), medio (vallas, carros, animales, gente al fondo trabajando) y fondo (árboles, casas con humo, lomas, cielo). Todo con su color real y más quieto y menos saturado que el foco, para que el plano se vea vivo sin competir con lo que se cuenta.
- **Bug, la mascota del canal, es el culpable y sale en todos los vídeos**: sigue la skill `mascota` (`.claude/skills/mascota/SKILL.md`). Va en el fotograma 0 haciendo la travesura, en el plano donde la voz lo nombra, en el último plano (cierra el bucle) y de cameo pequeño en dos o tres planos del medio, mirando cómo sufres lo que ha hecho. Va con su diseño de dibujo y siempre tirando a pequeño. Cada plano donde sale lo dice: `- Bug: dónde, tamaño, cara`.
- **Un solo movimiento protagonista por plano**; lo demás quieto. No repitas el mismo movimiento plano tras plano.
- **Corta con la voz**: al empezar un grupo de captions o en la palabra acentuada, nunca a mitad de palabra.
- **Primera persona a 1,6 m.** Vocabulario de cámara:
  - push / pull: `pos` adelante o atrás
  - mirar arriba o abajo, girar la vista: `look`
  - caminar: `pos` + `bob`
  - corte duro: `from`
- **Foco y zonas seguras**: el protagonista va entre y 0.26 y 0.65 del alto (500–1250 px). Así queda entre el contador (hasta ~480 px) y la franja de subtítulos (1300–1480 px, pegada encima de la interfaz de Shorts; la fija `#caption` en `engine/index.html`, no la muevas por plano), y dentro de x 0.11–0.82, lejos de los botones de la derecha. Cuando un plano es la revelación, el protagonista ocupa al menos el 40 % del alto o del ancho.
- **Prohibido por defecto**:
  - un vacío oscuro con algo pequeño flotando
  - brillo, partículas o bloom de adorno
  - todo apareciendo con fundido a la vez
  - texto que se mueve mientras se lee
  - fotograma 0 negro o quieto
  - fundido a negro, despedida o silencio al final (rompen el bucle)

## 3b. Dinamismo (la receta aprobada)

El ritmo de referencia es `videos/coffee-never`: 57 planos en 62 s. La persona lo dio por perfecto y pidió repetirlo, así que **todos los vídeos se dirigen así**, con el arranque aún más rápido. Antes de escribir un storyboard, mira su tabla de planos (`director/build-timing.mjs`) y su `scene.js`.

**El gancho: cinco golpes en 3 s, uno por palabra clave.** Cambia el contenido, no la estructura:

| Cuándo | Imagen | Sonido |
|---|---|---|
| 0,0 s | Bug ya está haciéndolo y la cosa ya se mueve hacia cámara | el ritmo ya está sonando |
| ≤ 0,4 s | **primer golpe**: la cosa se rompe, encoge o desaparece de golpe | golpe seco |
| ~1,0 s | corte a otra escala u otro ángulo (cenital, macro de Bug) | redoble |
| ~1,6 s | la consecuencia aparece en tu mundo: la premisa, contada sin palabras | silencio de ~0,15 s y **golpe** grave |
| ~2,4 s | algo estalla hacia cámara, tapa la pantalla y se abre sobre tu día | entra la banda entera |

**Del segundo 3 al 12, el ritmo del gancho no baja.** Aquí es donde el canal pierde a la gente: en Dog Hacked Brain la retención cae del 120 % al 75 % entre los segundos 5 y 11. Hasta el re-gancho (~0:12), un corte cada ≤1,2 s, un golpe por plano y ningún plano de "contexto" (mapa, fecha, rótulo explicativo, cámara quieta sobre un decorado). Si un vídeo se quiere más calmado y explicativo (como pidió la persona para Pineapple), la calma empieza **después** del re-gancho, nunca antes.

**En el resto del vídeo:**

- **Un corte por idea, clavado en su palabra.** Cada sustantivo o verbo que se pueda ver tiene su plano, que empieza cuando la palabra suena (tiempos de whisper, nunca a ojo).
- **Cada plano tiene un golpe**: algo cae, brota, salta, se abre o se rompe en los primeros 0,1–0,4 s. Un plano donde solo se mueve la cámara no vale.
- **Entradas con rebote**: las cosas llegan rápido, se pasan y vuelven (`backOut`), y al chocar se aplastan y vibran (`spring`). Nada aparece con fundido ni a velocidad constante.
- **Los golpes se notan en la cámara**: temblor de ~0,3 s que se apaga, un tirón de zoom (4–13° de `fov`) y, solo en los más fuertes, un fotograma algo más claro (exposición ×1,3 como mucho). Resérvalo para 6–8 momentos: si todo tiembla, nada pega.
- **La cámara nunca está quieta** y cambia de escala en cada corte: general → cara → macro → cenital. Nunca dos planos seguidos con el mismo tamaño.
- **Enumeraciones a ráfaga**: "one…, one…, and another" son tres planos con el mismo encuadre y el mismo golpe, y el último rompe el patrón.
- **Contraste**: después de una ráfaga, un momento lento (la cara que se duerme, el dato real) para que la siguiente aceleración se note.
- **Golpes a 30 fps**: si el estilo va a saltos (`clay`, 12 fps), pon `"stepFps": 30` en el plano de `shots.json` para el gancho, las caídas y las explosiones. El resto se queda en el paso del estilo.
- **La música corta con la imagen** (ver 4b): cada sección empieza en su plano, con silencio antes del golpe grande.

**Comprobación antes del render completo:** renderiza el gancho con `--seconds 4` y mira un fotograma de cada tres. Si dos seguidos se ven casi iguales, ahí falta movimiento. Con el vídeo entero, mide:

```bash
node .claude/skills/short-film-director/motion.mjs out/<nombre>.mp4
```

Objetivo: movimiento medio 22–30 (los virales de animación que medimos dan 22–32; coffee-never, 19), primer segundo 30 o más y ningún segundo casi quieto. El número ayuda a encontrar huecos lentos, pero no sustituye a la idea: uno de los vídeos medidos daba 39 y se quedó en 63 K visitas.

## 3c. Montaje: cómo se pasa de un plano a otro

Un corte seco entre dos planos que no se tocan es el último recurso. Cada paso de plano usa una de estas uniones, y no la misma dos veces seguidas. En el storyboard, la línea `- pasa al siguiente por:` dice cuál.

| Unión | Cómo se hace en el motor | Cuándo |
|---|---|---|
| **Corte en movimiento** | el plano se corta mientras algo se mueve, y el siguiente empieza con un movimiento en la misma dirección de pantalla | la mayoría de cortes dentro de una escena |
| **Encadenado por forma** | la última forma de un plano (una taza redonda) ocupa el mismo sitio del encuadre que la primera del siguiente (un reloj redondo) | cambios de sitio o de momento del día |
| **Cortinilla con objeto** | algo pasa pegado a la cámara (espuma, una mano, Bug saltando) y tapa el encuadre; el corte se esconde detrás | 2–4 veces por vídeo, en los cambios de sección |
| **Empujón a negro de objeto** | la cámara se mete dentro de algo oscuro (una taza, una boca, un túnel) y sale en el plano siguiente | 1 vez, en el giro |
| **Corte a quietud** | tras una ráfaga ruidosa, un plano casi quieto y callado (la cara de "¿en serio?") | el remate cómico de un apaño que sale mal |
| **Rampa de velocidad** | la acción se frena al llegar al golpe (el tiempo del plano va a ~0,3×) y arranca de golpe; en `scene.js` se hace remapeando el tiempo del plano | 2–3 golpes grandes |

Además:

- **El sonido entra 2 fotogramas antes que la imagen** en los cortes con golpe: el oído anticipa y el corte se siente más fuerte.
- **La dirección se mantiene**: si algo viaja de izquierda a derecha, en el plano siguiente sigue de izquierda a derecha. Se cambia solo a propósito, en el giro.
- **Acelera hacia el giro**: los planos se acortan de ~1,3 s a ~0,6 s en la escalada de "tu día" y, justo antes del dato real, hay un plano de respiro de ≤ 2 s.
- **Cada momento del día abre con un plano de situación de ≤ 1 s** (el despertador, la puerta del trabajo, la mesa de la comida): el espectador sabe dónde está sin que lo diga la voz.
- **Bug es el hilo**: cuando la cosa que se llevó vuelve a hacer falta, un cameo de Bug reacciona (se ríe, silba, se esconde). Une las escenas igual que la voz.

## 3d. Pantalla limpia: pocos bordes

La imagen manda; lo que va encima se reduce al mínimo y sin cajas.

- **Nada de recuadros, cajas, marcos, bandas ni pegatinas** sobre la imagen. Ni viñeta oscura alrededor ni bordes de color.
- **El título lo pinta el estilo.** En `clay` son letras de plastilina en relieve, sin caja: "WHAT IF" pequeño en coral encima de la pregunta, grande durante el gancho y, a los 2,6 s, se encoge arriba para dejar sitio a la imagen. Vuelve a crecer en el último 0,4 s para que el bucle no salte. Se controla en `meta` del estilo (`titleKicker`, `titleHold`) y no se toca por vídeo.
- **El contador solo si cuenta algo** que el espectador necesita (la hora del día, los días que pasan). Si no aporta, se oculta (`show: false`).
- **Los rótulos de la historia van dentro de la escena** (un cartel, una pizarra, letras de plastilina con `engine/clay-letters.js`), no superpuestos.
- **Los subtítulos los pinta el estilo** con un contorno fino; nunca se cambian por vídeo.

## 4. Captions: voz y rótulos por separado (patrón de Remotion Captions)

Hay dos capas que no se mezclan:

- **Subtítulos de la voz** → `captions.json`. Solo lo que se dice, palabra a palabra, con los tiempos reales de la voz final.
  - **Agrupa en páginas de 1–5 palabras** (unos 22 caracteres como máximo), o lo que marque el estilo: si su `style.js` trae `meta.captionWords` (por ejemplo 2 en `stickman`), ese es el máximo. Corta en la puntuación y no dejes una palabra corta colgando al final de un grupo (the, a, an, of, to, in, on, and, for, with, that).
  - **Resalta solo lo necesario**: como mucho una palabra con `"em": true` por grupo (la cifra, el sustantivo clave, el giro). Muchos grupos no llevan ninguna.
- **Rótulos narrativos** → `script.json`: el título, el contador (`SECOND {v}`, `DAY {v}`, `YEAR {v}`) y nada más. Un rótulo nunca repite literalmente la frase que se oye.

**Tiempos**
- **Voz provisional:** `node vo.js videos/<nombre>` genera un clip por grupo con la voz del sistema y retemporiza grupos, planos, sonidos y claves del contador. Los grupos quedan exactos; las palabras se reparten por caracteres, es una estimación.
- **Voz final grabada** (ElevenLabs u otra): la persona pega en ElevenLabs el bloque de **Voz para ElevenLabs** de `APERTURAS.md` y deja el audio en `videos/<nombre>/vo/voz.mp3`. Antes de alinear, apriétala: deja los silencios en ~0,12 s y acelérala ×1,2 con ffmpeg (`silenceremove=…:stop_duration=0.15:stop_silence=0.12,atempo=1.2`, y quita el silencio del final); el original se guarda en `vo/original.mp3`. Saca los tiempos por palabra con un alineador (whisper.cpp con marcas por palabra) y escríbelos en `captions.json`. Nunca inventes tiempos. Añade la voz como sonido en `script.json` con `"vo": true`.

## 4b. Música temática (siempre)

Todo vídeo lleva música de fondo compuesta para su tema con `music.js` (sintetizada por código: sin descargas ni licencias).

1. Elige el **tema** que encaje con el vídeo. Los temas están documentados al principio de [music.js](../../../music.js) (`THEMES`: medieval, ancient, space, nature, body, tech, horror, piano como comodín).
2. Divide el vídeo en **secciones por ánimo** siguiendo el storyboard (`MOODS`: calm, dark, tense, bright, hopeful, epic). Lo normal son 2–4 secciones: el planteamiento, el golpe o giro, la resolución. Cada sección empieza en un plano.
3. Escríbelo en `script.json`:
   ```json
   "music": { "theme": "medieval", "volume": 0.13, "sections": [{ "from": "P01", "mood": "calm" }, { "from": "P11", "mood": "dark" }, { "from": "P15", "mood": "bright" }] }
   ```
4. Con la voz final ya puesta (después de `vo.js` o de alinear la voz de ElevenLabs, porque usa la duración y los planos): `node music.js videos/<nombre>`. Escribe `sfx/music.wav` y añade su sonido a `script.json`.

Reglas:
- **Efectos bajos: entre el 5 y el 12 % del volumen de la voz** (`volume` 0.05–0.12 con la voz a 1; los golpes clave arriba, las repeticiones abajo). Tope duro: ningún efecto, ambiente o música pasa del 25 % (`render.js` lo recorta al mezclar y avisa).
- **Intensidad fija: `volume: 0.13`.** `music.js` iguala el nivel medio de todos los temas, así que a 0.13 la música queda unos 17 dB por debajo de la voz: se nota, pero no tapa nada. No la subas salvo que la persona lo pida.
- La música acaba en la tónica para que el bucle no tenga salto, y va filtrada para que no tenga agudos que suenen a pitidos o pájaros.
- El ambiente (viento, lluvia, sala) va aparte y sin pájaros salvo que el plano los enseñe.
- **Música pegada al montaje**: `music.js` no hace paradas ni golpes, y el gancho los necesita (3b). Escribe `director/make-music.mjs` partiendo de `videos/coffee-never/director/make-music.mjs`: lee `shots.json`, ajusta el tempo de cada sección para que el compás caiga justo en los cortes, calla antes del golpe y hace que las colas del final entren por el principio para el bucle. Cambia instrumentos y melodía según el tema. Escribe `sfx/music.wav` con el mismo nivel medio (−15,8 dB RMS) y va a `volume: 0.13`; en ese caso no ejecutes `music.js`, que lo machacaría.
- Para probar otro tema sin tocar nada: `node music.js videos/<nombre> --theme space --out prueba.wav`.

## 5. Animatic barato

Con `script.json`, `shots.json` y `captions.json`, y **sin `scene.js`**, el motor dibuja un blockout gris. Lleva el suelo con rejilla y el horizonte (la cámara se ve moverse), una tarjeta con el plano, la acción y lo que revela, un círculo rojo en el foco, los subtítulos reales, el contador, la voz y los sonidos.

```bash
node vo.js videos/<nombre>                          # voz provisional + tiempos
node render.js videos/<nombre> --at 1.2,4.5,8.0     # una imagen por plano, en su momento de revelación
node render.js videos/<nombre>                      # animatic completo → out/<nombre>.mp4
```

Enseña las imágenes y el animatic y **para hasta tener el visto bueno**. Las notas cambian solo los planos que tocan.

## 6. Entrega al render

> **Regla de la persona (obligatoria): cada render completo que termina se le envía en el acto.**
> Nunca relances un render completo por tu cuenta para corregir algo que has visto tú: ella decide si está bien, no tú.
> Termina el render, envía el vídeo (SendUserFile), apunta en el mismo mensaje los fallos que hayas visto y espera su respuesta.
> Repetir renders sin enseñarlos le gasta tokens y tiempo. Si un render falla a medias (error técnico), díselo antes de relanzarlo.

Con el visto bueno, escribe `videos/<nombre>/scene.js` usando las skills `threejs-*`:

- **Planos separados**: `update(t, shot)` recibe `shot.id` y `shot.t`, el tiempo dentro del plano. Monta el contenido de cada plano según `shot.id`. Es el equivalente de `renderAt(t)`.
- **Todo depende solo de `t`**: un render puede empezar a mitad de plano y el motor comprueba que un fotograma vuelto a renderizar sea idéntico byte a byte.
  - Nada de estado entre fotogramas, `delta`, amortiguación acumulada ni `Math.random` sin semilla (usa `rng` de `engine/kit.js`).
  - Si usas `AnimationMixer`, llama a `mixer.setTime(shot.t)`, nunca a `update(delta)`. Esto manda sobre lo que diga `threejs-animation`.
- **El motor es dueño del renderer**: 1080×1920, pixelRatio 1, sin bucle de animación ni ResizeObserver. Ignora esas partes de `threejs-scene`.
- **Todo el aspecto sale del estilo**: `build({ THREE, scene, camera, style })` recibe el kit del estilo elegido. Materiales, contornos, fondo, luces, suelo, personas, tu mano y apariciones se crean con él (`style.mesh`, `style.backdrop()`, `style.lights()`, `style.ground()`, `style.person()`, `style.hands()`, `style.appear()`) y con los extras que documenta su `STYLE.md`. No crees `MeshStandardMaterial` ni `MeshPhysicalMaterial` a mano: `render.js` avisa si lo haces. El estilo manda sobre los materiales PBR, sombras y luces realistas que propongan `threejs-lighting` y `threejs-scene`. Contrato y ejemplos: [engine/styles/README.md](../../../engine/styles/README.md) y `videos/style-demo/scene.js`.
- **No copies la estética de canales concretos**: ni cielos de estudio azules con muñecos brillantes y onda roja, ni personajes de otros. Los estilos son géneros; el contenido se inventa.
- **Comprueba antes del render completo**: imágenes sueltas con `--at` en cada plano. Después, el render completo: la comprobación de determinismo tiene que pasar.

## Formatos (los dos usan el mismo reloj: frame / fps, fps = 30)

`shots.json`: los planos van seguidos desde el frame 0, sin huecos. `cut: "hard"` necesita `camera.from`; `"continuo"` sigue desde donde estaba la cámara. `stepFps` (opcional) cambia las imágenes por segundo de ese plano en los estilos que van a saltos.

```json
{
  "fps": 30,
  "shots": [
    {"id": "P01-gancho", "from": 0, "to": 60, "cut": "hard", "reveals": "despiertas y no sientes nada", "action": "miras tus manos al amanecer", "camera": {"from": {"pos": [0, 1.6, 1], "look": [0, 1.7, -2]}, "pos": [0, 1.6, 0.6], "ease": "inOut"}, "focus": {"what": "las manos", "x": 0.5, "y": 0.5}},
    {"id": "P02-sarten", "from": 60, "to": 150, "cut": "hard", "reveals": "la mano no se aparta", "action": "agarras el mango al rojo", "camera": {"from": {"pos": [-30, 1.6, 0], "look": [-29.9, 0.95, -1.2]}, "pos": [-30, 1.6, -0.3]}, "focus": {"what": "la mano", "x": 0.55, "y": 0.45}}
  ]
}
```

`captions.json`: `pause` (en segundos) es el silencio que `vo.js` deja después del grupo.

```json
{
  "fps": 30,
  "groups": [
    {"from": 9, "to": 51, "words": [{"text": "Imagine", "from": 9, "to": 24}, {"text": "waking", "from": 24, "to": 45}]},
    {"from": 51, "to": 96, "pause": 0.5, "words": [{"text": "without", "from": 51, "to": 60}, {"text": "pain.", "from": 60, "to": 90, "em": true}]}
  ]
}
```

`script.json` se queda con el estilo, los rótulos y el sonido: `style` (y `styleOptions` si hace falta), `title`, `duration` (la de la voz; 15 o más), `fov`, `fadeOut`, `voice`, `camera` (la pose inicial), `counter`, `music` (tema y secciones, ver 4b) y `sounds`. Cuando existe `captions.json`, no lleva `captions`.

Para el bucle: `"fadeOut": 0`, `voice.lead` ≤ 0.05 y `voice.tail` 0. Como `vo.js` redondea `duration` al segundo de arriba, el último plano sigue moviéndose hasta el final (nunca se congela esperando) y la música o el ambiente no se cortan en seco: siguen al mismo volumen hasta el último fotograma.

## Entregables, en orden

1. Estilo elegido por la persona → `"style"` en `script.json`
2. `director/APERTURAS.md` (lo único + dos aperturas + voz para ElevenLabs) → elección
3. `director/STORYBOARD.md` → `shots.json` + `captions.json` + `script.json`
4. Música: `director/make-music.mjs` pegada a los cortes, o `node music.js videos/<nombre>` si no hace falta (sección 4b)
5. Animatic: imágenes con `--at` y `out/<nombre>.mp4` → visto bueno
6. Solo entonces `scene.js` con las skills `threejs-*`, y el render final
7. **Con el vídeo final, siempre, la ficha de YouTube**: llama a la skill `youtube-ficha` con `args: videos/<nombre>` y entrega las dos cosas en el mismo mensaje

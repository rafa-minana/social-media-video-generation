---
name: short-film-director
description: Dirige un short vertical "what if" en primera persona (1080x1920, 30 fps, 60 s o más) a partir del guion aprobado en videos/<nombre>/GUION.md (lo escribe la skill scriptforge). Decide qué pasa en pantalla, adónde mira el espectador, cuándo se corta y qué texto aparece. Abre con una pregunta y 2 segundos en movimiento, cierra en bucle con el fotograma 0 y usa el estilo visual que elija la persona (siempre se le pregunta; los estilos están en engine/styles/). Entrega dos aperturas, un storyboard, un animatic barato, shots.json y captions.json para el motor Three.js del repo. Úsala cuando ya hay un tema elegido y antes de escribir scene.js o tocar Three.js.
---

# short-film-director

> **Regla nº 1: primero storyboard y animatic barato; luego Three.js.**
> No escribas `scene.js` ni modeles nada hasta que la persona apruebe el animatic.

Cadena: la skill de ideas elige el tema → **esta skill dirige el corto** → `threejs-scene`, `threejs-lighting` y `threejs-animation` ayudan a ejecutarlo.

Todos los comandos se ejecutan desde la raíz del repo (donde están `render.js`, `vo.js`, `engine/` y `videos/`). Cada vídeo vive en `videos/<nombre>/`.

Las tres reglas de la casa (las mismas que en `scriptforge`):

1. **Abre con una pregunta y en movimiento.** Los 2 primeros segundos son la pregunta-gancho de la voz sobre una imagen que ya se está moviendo en el fotograma 0.
2. **Es un bucle.** El último plano acaba donde empieza el fotograma 0 y la última frase se completa con la pregunta del principio. Sin fundido a negro ni silencio al final.
3. **Un estilo por vídeo, elegido por la persona** (paso 1c). Su `engine/styles/<estilo>/STYLE.md` se lee antes de describir cualquier plano y manda sobre las elecciones estéticas de las skills `threejs-*`.

## 0. Entrada

La entrada es `videos/<nombre>/GUION.md`, que escribe la skill `scriptforge` cuando la persona aprueba el guion (si te llaman con `args: videos/<nombre>`, léelo de ahí).

- Si no existe o su cabecera no dice `estado: aprobado`, para y pide el guion aprobado a `scriptforge`. No dirijas un guion sin aprobar.
- **La narración es exactamente** el texto de las líneas `[NARRACIÓN]`, en orden, sin lo que va entre paréntesis (son notas de tono). No la reescribas: si hay que cambiar una frase, propónlo y espera al sí.
- Las líneas `[VISUAL]` son sugerencias, no órdenes: tú decides los planos.
- `gancho` y `bucle` en la cabecera son la primera y la última frase. Si faltan, o si `bucle + gancho` leídos seguidos no suenan como una sola frase, para y pídeselo a `scriptforge`.
- **Todo lo que se ve o se oye va en inglés**: voz, subtítulos, título, rótulos y contador. Voz provisional, rápida y sin silencios en los extremos para que el bucle no se note: `"voice": {"name": "Daniel", "rate": 180, "lead": 0.05, "tail": 0}`. Si un `GUION.md` dice `idioma: es`, para y pide a `scriptforge` la versión en inglés. Los documentos de trabajo (aperturas, storyboard) pueden ir en castellano; lo que citan de voz y rótulos, en inglés.
- La tabla `## Datos` es la de "Hechos aparte de decisiones creativas" del paso 1: cópiala, no la rehagas. Un dato que no está en esa tabla no sale en pantalla.
- `titulo` es el `title` de `script.json`.
- `VOZ.txt` es el texto limpio de la narración: los subtítulos dicen exactamente esas palabras. Lo que se pega en ElevenLabs es la sección **Voz para ElevenLabs** de `APERTURAS.md` (sección 1b): las mismas palabras más anotaciones. Si existe `vo/voz.mp3`, es la voz final (ver sección 4); si no, usa la voz provisional.

## 1. Lo único

Antes de dibujar nada, escribe en `videos/<nombre>/director/APERTURAS.md`:

- **Lo único**: la idea que el espectador tiene que entender, en una línea.
- **Lo que recordará**, en sus palabras, no en las del canal.
- **La columna**: un ejemplo concreto que viaja del hook al final, con "tú" como protagonista. Por ejemplo: tu mano en la sartén, el contador DAY 3. Como el vídeo es un bucle, la columna acaba en el mismo estado en que empieza.
- **El bucle**: cómo se une el último plano con el fotograma 0 (mismo encuadre, o el movimiento que lleva a él) y cómo vuelve el contador a su valor inicial sin que se note.
- **Hechos aparte de decisiones creativas.** Cada dato en pantalla sale del guion o de una fuente. Nunca inventes cifras; si algo es debatido, dilo.

## 1b. Voz para ElevenLabs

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
- el objeto es la explicación, y se transforma ante tus ojos
- un número que aterriza en algo físico y crece

**Los 2 segundos no se quedan quietos ni un fotograma:**

- En el fotograma 0 **ya hay movimiento**: la cámara está a mitad de un push, una caída o un giro, y algo del plano está cambiando (escala, posición, color). Nada de "quieta 0,5 s y luego…".
- **Al menos dos cambios visuales** en esos 2 s: un corte duro, un cambio de escala grande, un objeto que entra con pop o un barrido de cámara. Lo ideal es un corte o un golpe justo en la palabra clave de la pregunta.
- Movimiento rápido al principio y frenando hacia los 2 s (ease out): el ojo llega al foco justo cuando acaba la pregunta.
- Lo que se mueve lleva el color de foco del estilo (`palette.focus` en su STYLE.md) y está en la zona segura del foco.

Cada apertura dice:

- **Fotograma 0 exacto.** Es la miniatura: nunca negro ni un logo. Tiene que funcionar sin sonido y ya se tiene que notar que algo se mueve.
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
- **Ritmo vertical**: algo nuevo cada 2–4 s y planos de 1,5–4 s. En 60 s salen unos 18–28 planos (la voz es rápida). Los planos de 0–2 s siguen las reglas de la apertura.
- **Re-ganchos**: donde el guion reabre la curiosidad (hacia 0:20 y 0:35) hay un golpe visual: corte duro, cambio de escala o el color de foco entrando en plano.
- **Bucle**: el último plano acaba en el encuadre del fotograma 0 (misma pose de cámara o el movimiento que desemboca en ella) y el contador vuelve a su valor inicial. Comprueba la unión con `--at` en el último fotograma y en el 0: puestos uno detrás del otro, no se tiene que notar el salto.
- **Estilo**: cada plano dice de qué está hecha cada cosa, qué color lleva y qué único objeto va en el color de foco, según el `STYLE.md` del estilo elegido. Si el estilo usa ambientes por plano (`toon`), cada plano dice su `mood`.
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

## 4. Captions: voz y rótulos por separado (patrón de Remotion Captions)

Hay dos capas que no se mezclan:

- **Subtítulos de la voz** → `captions.json`. Solo lo que se dice, palabra a palabra, con los tiempos reales de la voz final.
  - **Agrupa en páginas de 1–5 palabras** (unos 22 caracteres como máximo), o lo que marque el estilo: si su `style.js` trae `meta.captionWords` (por ejemplo 2 en `stickman`), ese es el máximo. Corta en la puntuación y no dejes una palabra corta colgando al final de un grupo (the, a, an, of, to, in, on, and, for, with, that).
  - **Resalta solo lo necesario**: como mucho una palabra con `"em": true` por grupo (la cifra, el sustantivo clave, el giro). Muchos grupos no llevan ninguna.
- **Rótulos narrativos** → `script.json`: el título, el contador (`SECOND {v}`, `DAY {v}`, `YEAR {v}`) y nada más. Un rótulo nunca repite literalmente la frase que se oye.

**Tiempos**
- **Voz provisional:** `node vo.js videos/<nombre>` genera un clip por grupo con la voz del sistema y retemporiza grupos, planos, sonidos y claves del contador. Los grupos quedan exactos; las palabras se reparten por caracteres, es una estimación.
- **Voz final grabada** (ElevenLabs u otra): la persona pega en ElevenLabs el bloque de **Voz para ElevenLabs** de `APERTURAS.md` y deja el audio en `videos/<nombre>/vo/voz.mp3`. Saca los tiempos por palabra con un alineador (whisper.cpp con marcas por palabra) y escríbelos en `captions.json`. Nunca inventes tiempos. Añade la voz como sonido en `script.json` con `"vo": true`.

## 5. Animatic barato

Con `script.json`, `shots.json` y `captions.json`, y **sin `scene.js`**, el motor dibuja un blockout gris. Lleva el suelo con rejilla y el horizonte (la cámara se ve moverse), una tarjeta con el plano, la acción y lo que revela, un círculo rojo en el foco, los subtítulos reales, el contador, la voz y los sonidos.

```bash
node vo.js videos/<nombre>                          # voz provisional + tiempos
node render.js videos/<nombre> --at 1.2,4.5,8.0     # una imagen por plano, en su momento de revelación
node render.js videos/<nombre>                      # animatic completo → out/<nombre>.mp4
```

Enseña las imágenes y el animatic y **para hasta tener el visto bueno**. Las notas cambian solo los planos que tocan.

## 6. Entrega al render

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

`shots.json`: los planos van seguidos desde el frame 0, sin huecos. `cut: "hard"` necesita `camera.from`; `"continuo"` sigue desde donde estaba la cámara.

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

`script.json` se queda con el estilo, los rótulos y el sonido: `style` (y `styleOptions` si hace falta), `title`, `duration` (60 o más), `fov`, `fadeOut`, `voice`, `camera` (la pose inicial), `counter` y `sounds`. Cuando existe `captions.json`, no lleva `captions`.

Para el bucle: `"fadeOut": 0`, `voice.lead` ≤ 0.05 y `voice.tail` 0. Como `vo.js` redondea `duration` al segundo de arriba, el último plano sigue moviéndose hasta el final (nunca se congela esperando) y la música o el ambiente no se cortan en seco: siguen al mismo volumen hasta el último fotograma.

## Entregables, en orden

1. Estilo elegido por la persona → `"style"` en `script.json`
2. `director/APERTURAS.md` (lo único + dos aperturas + voz para ElevenLabs) → elección
3. `director/STORYBOARD.md` → `shots.json` + `captions.json` + `script.json`
4. Animatic: imágenes con `--at` y `out/<nombre>.mp4` → visto bueno
5. Solo entonces `scene.js` con las skills `threejs-*`, y el render final

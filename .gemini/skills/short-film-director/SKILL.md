---
name: short-film-director
description: Dirige un short vertical "what if" en primera persona (1080x1920, 30 fps, 60 s o más) a partir del guion aprobado en videos/<nombre>/GUION.md (lo escribe la skill scriptforge). Decide qué pasa en pantalla, adónde mira el espectador, cuándo se corta y qué texto aparece. Entrega dos aperturas, un storyboard, un animatic barato, shots.json y captions.json para el motor Three.js de whatif/. Úsala cuando ya hay un tema elegido y antes de escribir scene.js o tocar Three.js.
---

# short-film-director

> **Regla nº 1: primero storyboard y animatic barato; luego Three.js.**
> No escribas `scene.js` ni modeles nada hasta que la persona apruebe el animatic.

Cadena: la skill de ideas elige el tema → **esta skill dirige el corto** → `threejs-scene`, `threejs-lighting` y `threejs-animation` ayudan a ejecutarlo.

Todos los comandos se ejecutan desde `whatif/`. Cada vídeo vive en `videos/<nombre>/`.

## 0. Entrada

La entrada es `videos/<nombre>/GUION.md`, que escribe la skill `scriptforge` cuando la persona aprueba el guion (si te llaman con `args: videos/<nombre>`, léelo de ahí).

- Si no existe o su cabecera no dice `estado: aprobado`, para y pide el guion aprobado a `scriptforge`. No dirijas un guion sin aprobar.
- **La narración es exactamente** el texto de las líneas `[NARRACIÓN]`, en orden, sin lo que va entre paréntesis (son notas de tono). No la reescribas: si hay que cambiar una frase, propónlo y espera al sí.
- Las líneas `[VISUAL]` son sugerencias, no órdenes: tú decides los planos.
- **Todo lo que se ve o se oye va en inglés**: voz, subtítulos, título, rótulos y contador. Voz provisional: `"voice": {"name": "Daniel", "rate": 160}`. Si un `GUION.md` dice `idioma: es`, para y pide a `scriptforge` la versión en inglés. Los documentos de trabajo (aperturas, storyboard) pueden ir en castellano; lo que citan de voz y rótulos, en inglés.
- La tabla `## Datos` es la de "Hechos aparte de decisiones creativas" del paso 1: cópiala, no la rehagas. Un dato que no está en esa tabla no sale en pantalla.
- `titulo` es el `title` de `script.json`.
- `VOZ.txt` es el texto limpio de la narración: los subtítulos dicen exactamente esas palabras. Lo que se pega en ElevenLabs es la sección **Voz para ElevenLabs** de `APERTURAS.md` (sección 1b): las mismas palabras más anotaciones. Si existe `vo/voz.mp3`, es la voz final (ver sección 4); si no, usa la voz provisional.

## 1. Lo único

Antes de dibujar nada, escribe en `videos/<nombre>/director/APERTURAS.md`:

- **Lo único**: la idea que el espectador tiene que entender, en una línea.
- **Lo que recordará**, en sus palabras, no en las del canal.
- **La columna**: un ejemplo concreto que viaja del hook al final, con "tú" como protagonista. Por ejemplo: tu mano en la sartén, el contador DAY 3.
- **Hechos aparte de decisiones creativas.** Cada dato en pantalla sale del guion o de una fuente. Nunca inventes cifras; si algo es debatido, dilo.

## 1b. Voz para ElevenLabs

Al final de `APERTURAS.md` añade la sección `## Voz para ElevenLabs`: un único bloque de código `text`, en inglés, que la persona copia tal cual en ElevenLabs. Encima del bloque, una línea con el ajuste: **modelo Eleven v3, estabilidad Natural** (Creative exagera; Robust ignora casi todas las etiquetas).

**Las palabras no cambian.** Quitando etiquetas y signos, el texto tiene que decir palabra por palabra lo mismo que `VOZ.txt`, porque los subtítulos salen de ahí. Solo puedes añadir anotaciones.

Anotaciones que entiende Eleven v3 (entre corchetes):

| Para | Anotación | Uso |
|---|---|---|
| Pausa breve | `...` | peso o suspense dentro de una frase |
| Pausa marcada | `[short pause]` | donde el guion dice `(pausa)` |
| Silencio largo | `[long pause]` | antes del giro; como mucho 1–2 por vídeo |
| Corte brusco | `—` | frase que se interrumpe |
| Énfasis | MAYÚSCULAS en una palabra | la cifra o la palabra clave; como mucho una por frase |
| Entonación | `?` `!` `¿` `¡` | pregunta real o exclamación |
| Tono | `[curious]` `[excited]` `[sarcastic]` `[mischievously]` `[serious]` `[calm]` `[warm]` | al empezar la frase; dura hasta la siguiente etiqueta de tono |
| Volumen o ritmo | `[whispers]` `[quietly]` `[slowly]` `[slower, grave]` | frases íntimas o la caída final |
| Reacciones | `[sighs]` `[exhales]` `[laughs]` `[gulps]` | solo si el momento lo pide; como mucho 2–3 por vídeo |
| Libre | `[relieved, almost cheerful]`, `[quietly, with controlled fear]` | describe la voz, no un sonido |

Reglas:
- Traduce cada nota del guion: `(pausa)` → `[short pause]`; `(tono: más lento, grave)` → `[slower, grave]`; `*palabra*` → MAYÚSCULAS o una etiqueta de tono en esa frase.
- Una etiqueta de tono por frase como mucho; si el tono no cambia, no la repitas.
- Nada de efectos de sonido (`[applause]`, `[explosion]`…): el sonido va en `script.json`.
- Nada de SSML (`<break time="1s" />`, `<phoneme>`): Eleven v3 no lo admite y lo leería en voz alta. Solo si la persona usa Multilingual v2, cambia las pausas por `<break time="0.5s" />` (máximo 3 s, pocas por texto).
- Cifras en letra, como en `VOZ.txt`.
- Un párrafo por bloque del guion, separados por línea en blanco.

## 2. Dos aperturas visuales

Para la misma idea, dos aperturas distintas de 2 segundos. No son dos títulos para la misma película: cada una usa un recurso distinto. Recursos:

- el resultado primero (la consecuencia ya ocurriendo y luego "¿cómo hemos llegado aquí?")
- un momento de tu día que crea la necesidad
- una pregunta con el dato dentro
- el objeto es la explicación
- un número que aterriza en algo físico

Cada apertura dice:

- **Fotograma 0 exacto.** Es la miniatura: nunca negro ni un logo. Tiene que funcionar sin sonido.
- **Cámara** en esos 2 s.
- **Primeras palabras de la voz** y el **rótulo** que hay en pantalla.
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
- **Ritmo vertical**: algo nuevo cada 2–4 s y planos de 1,5–4 s. En 60 s salen unos 15–25 planos.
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
  - fotograma 0 negro

## 4. Captions: voz y rótulos por separado (patrón de Remotion Captions)

Hay dos capas que no se mezclan:

- **Subtítulos de la voz** → `captions.json`. Solo lo que se dice, palabra a palabra, con los tiempos reales de la voz final.
  - **Agrupa en páginas de 1–5 palabras** (unos 22 caracteres como máximo). Corta en la puntuación y no dejes una palabra corta colgando al final de un grupo (the, a, an, of, to, in, on, and, for, with, that).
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

## 6. Entrega al render (patrón zach-d-films, sin su estética)

Con el visto bueno, escribe `videos/<nombre>/scene.js` usando las skills `threejs-*`:

- **Planos separados**: `update(t, shot)` recibe `shot.id` y `shot.t`, el tiempo dentro del plano. Monta el contenido de cada plano según `shot.id`. Es el equivalente de `renderAt(t)`.
- **Todo depende solo de `t`**: un render puede empezar a mitad de plano y el motor comprueba que un fotograma vuelto a renderizar sea idéntico byte a byte.
  - Nada de estado entre fotogramas, `delta`, amortiguación acumulada ni `Math.random` sin semilla (usa `rng` de `engine/kit.js`).
  - Si usas `AnimationMixer`, llama a `mixer.setTime(shot.t)`, nunca a `update(delta)`. Esto manda sobre lo que diga `threejs-animation`.
- **El motor es dueño del renderer**: 1080×1920, pixelRatio 1, sin bucle de animación ni ResizeObserver. Ignora esas partes de `threejs-scene`.
- **No copies la estética de zach-d-films**: ni su cielo azul de estudio, ni sus muñecos cartoon, ni la onda roja, ni sus captions blancas de 1–3 palabras.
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

`script.json` se queda con los rótulos y el sonido: `title`, `duration` (60 o más), `fov`, `fadeOut`, `voice`, `camera` (la pose inicial), `counter` y `sounds`. Cuando existe `captions.json`, no lleva `captions`.

## Entregables, en orden

1. `director/APERTURAS.md` (lo único + dos aperturas + voz para ElevenLabs) → elección
2. `director/STORYBOARD.md` → `shots.json` + `captions.json` + `script.json`
3. Animatic: imágenes con `--at` y `out/<nombre>.mp4` → visto bueno
4. Solo entonces `scene.js` con las skills `threejs-*`, y el render final

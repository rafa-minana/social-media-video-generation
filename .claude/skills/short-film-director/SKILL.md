---
name: short-film-director
description: Dirige un vídeo vertical "What If Stories" de 1:40–2:10, a 1080x1920 y 30 fps, a partir del guion aprobado en videos/<nombre>/GUION.md (lo escribe la skill scriptforge). La historia la narra Milo, el protagonista fijo del canal, con Bug en su capucha; siempre en estilo plastilina (clay). Decide qué pasa en pantalla, adónde mira el espectador, cuándo se corta y qué texto aparece. Abre con la regla del mundo sobre un plano general ya en marcha y un golpe antes de 0,4 s, sigue con tres ritmos de plano (gancho, mundo, historia) y cierra con un final que repite un encuadre del principio. Entrega dos aperturas, un storyboard, un animatic barato, shots.json y captions.json para el motor Three.js del repo. Úsala cuando ya hay un guion aprobado y antes de escribir scene.js o tocar Three.js.
---

# short-film-director

> **Regla nº 1: primero storyboard y animatic barato; luego Three.js.**
> No escribas `scene.js` ni modeles nada hasta que la persona apruebe el animatic.

Cadena: `scriptforge` escribe el guion → **esta skill dirige el vídeo** → `threejs-scene`, `threejs-lighting` y `threejs-animation` ayudan a ejecutarlo → `youtube-ficha` prepara lo que se pega en YouTube.

Todos los comandos se ejecutan desde la raíz del repo (donde están `render.js`, `vo.js`, `engine/` y `videos/`). Cada vídeo vive en `videos/<nombre>/`.

Las cuatro reglas de la casa (las mismas que en `scriptforge`):

1. **Abre con la regla del mundo y en movimiento.** Los primeros 3–4 s son la regla del mundo (`regla_mundo`) dicha sobre un plano general del mundo raro que ya se está moviendo en el fotograma 0.
2. **Final cerrado.** El último plano repite un encuadre del principio (normalmente el plano de Milo del tiempo 5), pero el mundo o Milo han cambiado. Cierra con un fundido corto (`fadeOut: 0.5`) sobre la música que acaba en la tónica.
3. **Siempre plastilina.** El estilo es `clay`: es el aspecto de la serie y se reconoce en el primer fotograma. Lee `engine/styles/clay/STYLE.md` antes de describir cualquier plano; manda sobre las elecciones estéticas de las skills `threejs-*`. Los demás estilos se quedan para pruebas y solo se usan si la persona lo pide.
4. **Milo protagoniza y Bug le acompaña.** Milo sale en todos los tiempos desde el 5, con primeros planos de su cara en los momentos de emoción. Bug va sobre su hombro en cada plano de Milo, con un macro propio en los momentos cómicos y en el clímax (skill `mascota`).

## 0. Entrada

La entrada es `videos/<nombre>/GUION.md`, que escribe la skill `scriptforge` cuando la persona aprueba el guion (si te llaman con `args: videos/<nombre>`, léelo de ahí).

- Si no existe o su cabecera no dice `estado: aprobado`, para y pide el guion aprobado a `scriptforge`. No dirijas un guion sin aprobar.
- Si la cabecera dice `formato: consejos absurdos`, dirígelo sin preguntar con el kit común `videos/_consejos/`; el ejemplo que se copia es `videos/bus-shoulder/`:
  - **Voz**: guarda el audio en `vo/original.mp3`. Procésalo quitando las pausas largas y con `asetrate` ×1,04 y `atempo` 1,08 a `vo/voz.mp3` (acelera menos que en otros formatos, porque habla un experto serio). Pásalo a 16 kHz mono y saca `vo/whisper.json` con whisper.cpp: `whisper-cli -m ggml-base.en.bin -f voz16k.wav -l en -ml 1 -sow -oj -of whisper`.
  - **Tiempos**: en `director/build-timing.mjs`, un plano por trozo de frase (unos 25); los textos juntos tienen que coincidir con `VOZ.txt`. Si whisper falla en una palabra, se clava a mano en `FIX`. `DUR0` es la duración del vídeo. Las cámaras van en `director/cams.mjs`.
  - **Orden**: `build-timing.mjs` → `make-music.mjs` → `build-timing.mjs` otra vez, para que entre la música.
  - **Escena**: `scene.js` usa `makeKit` de `_consejos/kit.js`, con una función por plano. El último plano repite el encuadre del fotograma 0.
  - **Revisión**: la de la sección 6b, sin saltarse ningún plano. Miniatura con `_consejos/thumb.js` y ficha con `youtube-ficha`.
- Si la cabecera dice `modo: japon`, es la serie actual del canal: dirígelo sin preguntar con la versión anterior de esta skill (`git show fc642c8:.claude/skills/short-film-director/SKILL.md`) y estos cambios: 45–50 s y tope de 145 palabras; `rareza` y `bucle` hacen de `gancho` y bucle; la rareza se ve entera antes del segundo 3; Bug sale en todos los tramos pero la voz no lo nombra; una cifra real grande en pantalla en la sección 5, subiendo o cayendo de golpe. De esta versión se mantienen las herramientas de revisión (`contacts.mjs`, `review.mjs`) y revisar un fotograma de cada plano antes del render completo.
- Si la cabecera dice `modo: costumbres` o no tiene `modo: historia`, es el formato anterior: díselo a la persona y, si quiere seguir, dirígelo con la versión anterior de esta skill (`git show fc642c8:.claude/skills/short-film-director/SKILL.md`).
- **La narración es exactamente** el texto de las líneas `[NARRACIÓN]`, en orden, sin lo que va entre paréntesis (notas de tono y `(SFX: …)`). No la reescribas: si hay que cambiar una frase, propónlo y espera al sí.
- Las líneas `[VISUAL]` son sugerencias, no órdenes: tú decides los planos.
- Los `(SFX: <sonido>)` marcan una onomatopeya: su efecto suena sobre esa palabra (sección 4b).
- **Tope de duración, sin excepciones.** Cuenta las palabras de `VOZ.txt` (`wc -w`). Si pasa de 380, para y pide a `scriptforge` que recorte. Pasa lo mismo con el render final: más de 2:15 no se entrega. Solo se salta si la persona lo pide de forma explícita.
- `regla_mundo`, `debilidad`, `mentor`, `bug` y `remate` en la cabecera son la columna del vídeo. Si falta alguno, para y pídeselo a `scriptforge`.
- **Todo lo que se ve o se oye va en inglés**: voz, subtítulos, título y rótulos. Voz provisional: `"voice": {"name": "Daniel", "rate": 180, "lead": 0.3, "tail": 0.6}`. Si un `GUION.md` dice `idioma: es`, para y pide a `scriptforge` la versión en inglés. Los documentos de trabajo (aperturas, storyboard) pueden ir en castellano; lo que citan de voz y rótulos, en inglés.
- La tabla `## Datos` es la de "Hechos aparte de decisiones creativas" del paso 1: cópiala, no la rehagas. Un dato real que no está en esa tabla no sale en pantalla.
- `titulo` es el `title` de `script.json` (sin el emoji, que solo va en YouTube).
- `VOZ.txt` es el texto limpio de la narración: los subtítulos dicen exactamente esas palabras. Lo que se pega en ElevenLabs es la sección **Voz para ElevenLabs** de `APERTURAS.md` (sección 1b): las mismas palabras más anotaciones. Si existe `vo/voz.mp3`, es la voz final (ver sección 4); si no, usa la voz provisional.

## 1. Lo único

Antes de dibujar nada, escribe en `videos/<nombre>/director/APERTURAS.md`:

- **Lo único**: la idea que el espectador tiene que entender, en una línea (la regla del mundo y lo que le cuesta a Milo).
- **Lo que recordará**, en sus palabras, no en las del canal.
- **La columna**: el objeto o el gesto que viaja del principio al final y cambia de sentido (la cuerda en la cintura de Milo, la caracola del abuelo). Sale en el tiempo 5 o 6, vuelve en el 9 y cierra en el 10.
- **El remate**: qué encuadre del principio repite el último plano y qué ha cambiado en él.
- **Los decorados**: qué mundo base de `engine/sets/` se usa y qué se le cambia (si aún no existe, qué decorado se construye y cómo se reutilizará).
- **Hechos aparte de decisiones creativas.** La regla del mundo es ficción; cualquier dato real sale del guion o de una fuente. Nunca inventes cifras.

## 1b. Voz para ElevenLabs

Si `GUION.md` ya trae `## Voz para ElevenLabs v3` (la escribe `scriptforge` y la persona ya la ha visto), **cópiala tal cual** a `APERTURAS.md`. Solo se toca si el texto del guion ha cambiado desde entonces, o si incumple las reglas de abajo; en ese caso dilo. Si no la trae, escríbela tú.

Al final de `APERTURAS.md` añade la sección `## Voz para ElevenLabs`: un único bloque de código `text`, en inglés, que la persona copia tal cual en ElevenLabs. Encima del bloque, una línea con el ajuste: **modelo Eleven v3, voz de Milo, estabilidad Natural, velocidad 1.1** (Creative exagera; Robust ignora casi todas las etiquetas).

**La voz de Milo** es una sola voz de niño, la misma en todos los vídeos (se elige una vez en ElevenLabs y se apunta su nombre en la skill `mascota`). Habla a unas 175 palabras por minuto y cuenta su mundo con naturalidad, como algo normal para él.

- La regla del mundo entra **sin pausa ni respiración delante**, tranquila y segura: `[calm]` o `[matter-of-fact]`.
- El tono sigue los tiempos: el mundo `[curious]`; el presagio `[quietly]`; la burla `[sad]` o `[embarrassed]`; el mentor `[warm, slowly]`; la catástrofe `[scared]`, `[quickly]`; los fuertes fallan `[rushed]`; el clímax `[determined]`; el guiño final `[warm]`.
- **Diálogos**: la misma voz cambia de registro con una etiqueta delante de la frase (`[old man voice]`, `[mocking]`, `[shouting]`) y vuelve a Milo en la frase siguiente.
- **Onomatopeyas**: se dicen con fuerza (`[loud]` o MAYÚSCULAS), sin el `(SFX: …)`, que no se lee.
- Pausas con cuentagotas: `[short pause]` donde el guion dice `(pausa)`, y `[long pause]` como mucho dos veces: antes de la repetición de la frase del mentor y antes del guiño final.
- **La última frase cae y cierra**, en `[warm]` o `[softly]`, con punto final.

**Las palabras no cambian.** Quitando etiquetas y signos, el texto tiene que decir palabra por palabra lo mismo que `VOZ.txt`, porque los subtítulos salen de ahí. Solo puedes añadir anotaciones.

Anotaciones que entiende Eleven v3 (entre corchetes):

| Para | Anotación | Uso |
|---|---|---|
| Pausa breve | `...` | peso o suspense dentro de una frase |
| Pausa marcada | `[short pause]` | donde el guion dice `(pausa)` |
| Silencio largo | `[long pause]` | como mucho 2 por vídeo (ver arriba) |
| Velocidad | `[quickly]` `[rushed]` `[slowly]` | catástrofe y fallos; mentor y final |
| Corte brusco | `—` | frase que se interrumpe |
| Énfasis | MAYÚSCULAS en una palabra | la onomatopeya o la palabra clave; como mucho una por frase |
| Entonación | `?` `!` | pregunta real o exclamación |
| Tono | `[curious]` `[excited]` `[sad]` `[scared]` `[determined]` `[calm]` `[warm]` | al empezar la frase; dura hasta la siguiente etiqueta de tono |
| Otro personaje | `[old man voice]` `[old woman voice]` `[mocking]` `[shouting]` | la frase de diálogo |
| Volumen o ritmo | `[whispers]` `[quietly]` `[softly]` | frases íntimas o la caída final |
| Reacciones | `[gasps]` `[sighs]` `[laughs]` `[gulps]` | solo si el momento lo pide; como mucho 3–4 por vídeo |
| Libre | `[relieved, almost laughing]`, `[quietly, with controlled fear]` | describe la voz, no un sonido |

Reglas:
- Traduce cada nota del guion: `(pausa)` → `[short pause]`; `(rápido)` → `[quickly]`; `(bajito, decidido)` → `[quietly, determined]`; `*palabra*` → MAYÚSCULAS o una etiqueta de tono en esa frase.
- Una etiqueta de tono por frase como mucho; si el tono no cambia, no la repitas.
- Nada de efectos de sonido (`[applause]`, `[explosion]`…): el sonido va en `script.json`.
- Nada de SSML (`<break time="1s" />`, `<phoneme>`): Eleven v3 no lo admite y lo leería en voz alta.
- Cifras en letra, como en `VOZ.txt`.
- Un párrafo por tiempo del guion, separados por línea en blanco.

## 2. Dos aperturas visuales

Para la misma idea, dos aperturas distintas de 3–4 s. En las dos **la voz dice la regla del mundo** (`regla_mundo`); lo que cambia es la imagen. Cada una usa un recurso visual distinto. Recursos:

- la regla en pleno efecto, en plano general (el mar subiendo hacia la Luna, el pueblo entero agarrado a algo)
- el detalle más raro del mundo, en macro, y abrir a general en el golpe
- alguien del pueblo haciendo lo normal de ese mundo (atarse las botas de hierro) mientras la regla actúa detrás
- cenital del pueblo con la regla actuando sobre todo a la vez

**Los 3–4 s no se quedan quietos ni un fotograma:**

- En el fotograma 0 **ya hay movimiento**: la cámara está a mitad de un push, una caída o un giro, y algo del plano está cambiando por la regla del mundo.
- **El primer golpe llega antes de 0,4 s**: algo se eleva, se rompe, se enciende o cae de golpe, o hay un corte duro. Nunca se recorta el principio de la voz para conseguirlo: se cambia la imagen.
- **Al menos tres cambios visuales** en esos 3–4 s (receta en 3b).
- Lo que se mueve lleva el color de foco de `clay` (`palette.focus` en su STYLE.md) y está en la zona segura del foco.
- Milo todavía no sale (llega en el tiempo 5); Bug tampoco, salvo un cameo diminuto que solo encuentre quien lo vuelva a ver.

Cada apertura dice:

- **Fotograma 0 exacto.** Es la miniatura: nunca negro ni un logo. Ya se tiene que notar que algo se mueve.
- **Prueba sin sonido.** Escribe en una línea qué entiende alguien que ve el fotograma 0 con el móvil en silencio: qué mundo es y qué tiene de raro. Si la respuesta necesita la voz, la apertura no vale.
- **Cámara y acción** en esos segundos, con los cambios marcados en su segundo (p. ej. "0,0 s el mar sube; 0,3 s las barcas se despegan; 1,4 s corte a cenital").
- **Voz** (la regla) y lo que hay en pantalla.
- **Por qué para el scroll**, en una frase.

Pon primero tu recomendación con el motivo en una cláusula. Si la persona está, **para hasta que elija** (una mezcla cuenta como una). Si pidió que no pares, coge la recomendada y nombra la otra en una línea.

## 3. Storyboard: cada plano revela algo

Escribe `videos/<nombre>/director/STORYBOARD.md`, agrupado por los 10 tiempos del guion, un bloque por plano:

```
## T5 · MILO
### P18 · 0:29.4–0:32.1 · corte duro
- revela: que Milo flota más que nadie
- acción: Milo se eleva medio metro mientras los demás niños siguen en el suelo
- cámara: general frontal a la altura de los niños, push lento
- foco: Milo (x 0.5, y 0.45)
- Milo: cara embarrassed, cuerda tensa en la cintura
- Bug: sobre su hombro, pequeño, cara scared
- voz: "I'm the lightest kid in town."
- sonido: crujido de la cuerda
- pasa al siguiente por: corte a quietud (las risas)
```

Reglas:

- **Cada plano revela una cosa nueva**: un detalle del mundo, una emoción de Milo o un paso de la historia. Si un plano no revela nada, fúndelo con otro o quítalo.
- **Cada plano causa el siguiente**: "así que…", "lo que significa…".
- **Tres ritmos** (receta en 3b): el gancho a golpes, el mundo a ráfaga y la historia con planos de 2–3,5 s. En 2 min salen unos 45–60 planos.
- **Re-ganchos**: en el presagio (~0:20) y en la catástrofe (~0:48) hay un golpe visual: corte duro, cambio de escala o el color de foco entrando en plano.
- **Remate**: el último plano repite el encuadre del plano que dice `remate` (normalmente el de Milo en el tiempo 5) con lo que ha cambiado a la vista. Compruébalo con `--at` en los dos momentos.
- **Estilo `clay`**: cada plano dice de qué está hecha cada cosa, qué color lleva y qué único objeto va en el color de foco, según `engine/styles/clay/STYLE.md`.
- **Escenario completo, nunca vacío**: cada plano dice su atrezzo en tres capas: primer plano (un objeto de uso), medio (vallas, barcas, gente del pueblo) y fondo (casas con humo, lomas, cielo). Todo más quieto y menos saturado que el foco. Parte de un decorado base de `engine/sets/` siempre que exista.
- **Milo** sigue la skill `mascota`: siempre el mismo diseño, una cara por plano (`happy`, `sad`, `scared`, `determined`, `wow`, `embarrassed`) y su gesto. Cada plano donde sale lo dice: `- Milo: cara, gesto`. Primer plano de su cara en: la burla, la frase del mentor, el momento en que entiende y el final.
- **Bug** sigue la skill `mascota`: sobre el hombro de Milo en cada plano de Milo, con un macro propio en 2–3 momentos cómicos y en su gesto del clímax (`bug` en la cabecera). Cada plano donde sale lo dice: `- Bug: dónde, tamaño, cara`.
- **Un solo movimiento protagonista por plano**; lo demás quieto. No repitas el mismo movimiento plano tras plano.
- **Corta con la voz**: al empezar un grupo de captions o en la palabra acentuada, nunca a mitad de palabra.
- **Escala de plano**, sin repetir dos seguidas: general del mundo → Milo de cuerpo entero → cara de Milo → macro (Bug, un detalle) → cenital → **cámara de Milo** (primera persona a su altura, ~1,3 m, con sus manos de `style.hands()`), que se reserva para la catástrofe y el clímax. Vocabulario de cámara:
  - push / pull: `pos` adelante o atrás
  - mirar arriba o abajo, girar la vista: `look`
  - caminar o correr (cámara de Milo): `pos` + `bob`
  - corte duro: `from`
- **Foco y zonas seguras**: lo que importa va entre y 0.26 y 0.65 del alto (500–1250 px), entre el título de arriba y la franja de subtítulos (1300–1480 px, pegada encima de la interfaz de Shorts; la fija `#caption` en `engine/index.html`, no la muevas por plano), y dentro de x 0.11–0.82, lejos de los botones de la derecha. En los primeros planos, la cara de Milo ocupa al menos el 40 % del ancho.
- **Prohibido por defecto**:
  - un vacío oscuro con algo pequeño flotando
  - brillo, partículas o bloom de adorno
  - todo apareciendo con fundido a la vez
  - texto que se mueve mientras se lee
  - fotograma 0 negro o quieto
  - despedidas, "subscribe" o pantalla final con logo

## 3b. Dinamismo: tres ritmos

El gancho mantiene la receta aprobada de `videos/coffee-never` (si la carpeta está, mira su `director/build-timing.mjs` y su `scene.js`). Después, el vídeo respira: es una historia, y SensBlox cuenta la suya con un plano por frase.

| Tramo | Tiempos del guion | Duración de plano | Qué hace la cámara |
|---|---|---|---|
| Gancho (0:00–0:04) | 1 | ≤ 0,8 s, 5 golpes | Primer golpe antes de 0,4 s |
| Mundo (0:04–0:20) | 2–3 | ≤ 1,5 s | Un plano por detalle; generales y cenitales que enseñan la regla |
| Historia (0:20 hasta el final) | 4–10 | 2–3,5 s (ráfagas de 0,6–1 s en el clímax) | Un plano por frase con un golpe cada uno; se alternan general del mundo, cara de Milo y cámara de Milo |

**El gancho: cinco golpes en 3–4 s.** Cambia el contenido, no la estructura:

| Cuándo | Imagen | Sonido |
|---|---|---|
| 0,0 s | la regla del mundo ya actúa en plano general y algo viene hacia cámara | la música ya está sonando |
| ≤ 0,4 s | **primer golpe**: algo se eleva, cae, se rompe o se enciende de golpe | golpe seco |
| ~1,0 s | corte a otra escala u otro ángulo (cenital, macro de un detalle) | redoble |
| ~2,0 s | la regla afecta a la gente del pueblo | silencio de ~0,15 s y **golpe** grave |
| ~3,0 s | vuelta al general, más abierto: se ve el mundo entero | entra la banda entera |

**Del segundo 4 al 20, el ritmo no baja.** Aquí es donde el canal perdía a la gente (en Dog Hacked Brain la retención cayó del 120 % al 75 % entre los segundos 5 y 11). Un corte cada ≤ 1,5 s, un golpe por plano y ningún plano de "contexto" (mapa, fecha, rótulo explicativo, cámara quieta sobre un decorado).

**En la historia:**

- **Un plano por frase**, que empieza cuando la frase suena (tiempos de whisper, nunca a ojo). Si una frase dura más de 3,5 s, córtala por dentro con otro encuadre del mismo decorado.
- **Cada plano tiene un golpe**: algo cae, se mueve, cambia la cara de Milo o se abre en los primeros 0,1–0,4 s. Un plano donde solo se mueve la cámara no vale.
- **Entradas con rebote**: las cosas llegan rápido, se pasan y vuelven (`backOut`), y al chocar se aplastan y vibran (`spring`).
- **Los golpes se notan en la cámara**: temblor de ~0,3 s que se apaga, un tirón de zoom (4–13° de `fov`) y, solo en los más fuertes, un fotograma algo más claro (exposición ×1,3 como mucho). Resérvalo para la catástrofe y el clímax: si todo tiembla, nada pega.
- **Clímax a ráfaga**: en el tiempo 9, cuando Milo entiende, los planos bajan a 0,6–1 s y se alternan cara de Milo, cámara de Milo y macro de Bug; justo después, un plano largo y lento de la salvación.
- **Contraste**: la burla y la frase del mentor van en planos más largos y casi quietos, para que la catástrofe se note.
- **Golpes a 30 fps**: `clay` va a saltos (12 fps); pon `"stepFps": 30` en el plano de `shots.json` para el gancho, las caídas y las explosiones. El resto se queda en el paso del estilo.
- **La música corta con la imagen** (ver 4b): cada sección empieza en su plano, con silencio antes del golpe grande.

**Comprobación antes del render completo:** renderiza el gancho con `--seconds 4` y mira un fotograma de cada tres. Si dos seguidos se ven casi iguales, ahí falta movimiento. Con el vídeo entero, mide:

```bash
node .claude/skills/short-film-director/motion.mjs out/<nombre>.mp4 --modo historia
```

Objetivo: primer segundo 30 o más; de 0:04 a 0:20, ningún segundo casi quieto; media del vídeo 18–26 (provisional: se ajusta con los 6 vídeos del piloto). Con `--modo historia` el medidor solo marca los segundos quietos del tramo 0:04–0:20; en la historia, mira a ojo que los tramos lentos sean la burla o el mentor.

## 3c. Montaje: cómo se pasa de un plano a otro

Un corte seco entre dos planos que no se tocan es el último recurso. Cada paso de plano usa una de estas uniones, y no la misma dos veces seguidas. En el storyboard, la línea `- pasa al siguiente por:` dice cuál.

| Unión | Cómo se hace en el motor | Cuándo |
|---|---|---|
| **Corte en movimiento** | el plano se corta mientras algo se mueve, y el siguiente empieza con un movimiento en la misma dirección de pantalla | la mayoría de cortes dentro de una escena |
| **Encadenado por forma** | la última forma de un plano (la Luna redonda) ocupa el mismo sitio del encuadre que la primera del siguiente (la campana) | cambios de sitio o de momento |
| **Cortinilla con objeto** | algo pasa pegado a la cámara (una ola, una mano, Bug saltando) y tapa el encuadre; el corte se esconde detrás | 3–5 veces por vídeo, en los cambios de tiempo |
| **Empujón a negro de objeto** | la cámara se mete dentro de algo oscuro y sale en el plano siguiente | 1 vez, al entrar en la catástrofe |
| **Corte a quietud** | tras un momento ruidoso, un plano casi quieto y callado | la burla (las risas y la cara de Milo) |
| **Empujón lento** | push muy lento sobre la cara de Milo | cuando se repite la frase del mentor |
| **Rampa de velocidad** | la acción se frena al llegar al golpe (~0,3×) y arranca de golpe; en `scene.js` se hace remapeando el tiempo del plano | 2–3 golpes grandes del clímax |

Además:

- **El sonido entra 2 fotogramas antes que la imagen** en los cortes con golpe.
- **La dirección se mantiene**: si algo viaja de izquierda a derecha, en el plano siguiente sigue igual. Se cambia solo a propósito, en el clímax.
- **Cada tiempo abre con un plano de situación de ≤ 1,5 s** (la casa del abuelo, la plaza, el muelle).
- **La columna es el hilo**: el objeto de la columna (paso 1) se ve en el tiempo 5 o 6, vuelve en el 9 y cierra en el 10.

## 3d. Pantalla limpia: pocos bordes

La imagen manda; lo que va encima se reduce al mínimo y sin cajas.

- **Nada de recuadros, cajas, marcos, bandas ni pegatinas** sobre la imagen. Ni viñeta oscura alrededor ni bordes de color.
- **El título lo pinta el estilo.** En `clay` son letras de plastilina en relieve, sin caja: "WHAT IF" pequeño en coral encima de la pregunta, grande durante el gancho y, a los 2,6 s, se encoge arriba para dejar sitio a la imagen. Se controla en `meta` del estilo (`titleKicker`, `titleHold`) y no se toca por vídeo.
- **Sin contador** (`show: false`), salvo que la historia cuente algo que el espectador necesita (los días hasta la luna llena).
- **Los rótulos de la historia van dentro de la escena** (un cartel, una pizarra, letras de plastilina con `engine/clay-letters.js`), no superpuestos.
- **Los subtítulos los pinta el estilo** con un contorno fino; nunca se cambian por vídeo.

## 4. Captions: voz y rótulos por separado (patrón de Remotion Captions)

Hay dos capas que no se mezclan:

- **Subtítulos de la voz** → `captions.json`. Solo lo que se dice, palabra a palabra, con los tiempos reales de la voz final.
  - **Agrupa en páginas de 1–2 palabras** (unos 14 caracteres como máximo): en un vídeo de 2 min el ojo sigue mejor palabra a palabra. Corta en la puntuación y no dejes una palabra corta colgando al final de un grupo (the, a, an, of, to, in, on, and, for, with, that).
  - **Resalta solo lo necesario**: `"em": true` en las onomatopeyas y, como mucho, en una palabra clave por frase.
  - **Diálogos entre comillas** en el subtítulo, para que se lea que habla otro.
- **Rótulos narrativos** → `script.json`: el título y nada más. Un rótulo nunca repite literalmente la frase que se oye.

**Tiempos**
- **Voz provisional:** `node vo.js videos/<nombre>` genera un clip por grupo con la voz del sistema y retemporiza grupos, planos, sonidos y claves del contador. Los grupos quedan exactos; las palabras se reparten por caracteres, es una estimación.
- **Voz final grabada** (ElevenLabs, voz de Milo): la persona pega en ElevenLabs el bloque de **Voz para ElevenLabs** de `APERTURAS.md` y deja el audio en `videos/<nombre>/vo/voz.mp3`. Antes de alinear, recorta los silencios largos a ~0,2 s sin acelerarla (`silenceremove=…:stop_duration=0.25:stop_silence=0.2`); el original se guarda en `vo/original.mp3`. Saca los tiempos por palabra con un alineador (whisper.cpp con marcas por palabra) y escríbelos en `captions.json`. Nunca inventes tiempos. Añade la voz como sonido en `script.json` con `"vo": true`.

## 4b. Música y efectos (siempre)

Todo vídeo lleva música de fondo compuesta para su mundo con `music.js` (sintetizada por código: sin descargas ni licencias).

1. Elige el **tema** que encaje con el mundo. Los temas están documentados al principio de [music.js](../../../music.js) (`THEMES`: medieval, ancient, space, nature, body, tech, horror, piano como comodín).
2. Divide el vídeo en **5–6 secciones por tiempos**, cada una empezando en un plano:

   | Tiempos | Ánimo (`MOODS`) |
   |---|---|
   | 1–3 Mundo | calm |
   | 4–6 Presagio, Milo y mentor | bright → tense |
   | 7–8 Catástrofe y fallos | dark |
   | 9 La debilidad salva | epic |
   | 10 Guiño final | hopeful |

3. Escríbelo en `script.json`:
   ```json
   "music": { "theme": "nature", "volume": 0.13, "sections": [{ "from": "P01", "mood": "calm" }, { "from": "P12", "mood": "bright" }, { "from": "P20", "mood": "tense" }, { "from": "P26", "mood": "dark" }, { "from": "P41", "mood": "epic" }, { "from": "P52", "mood": "hopeful" }] }
   ```
4. Con la voz final ya puesta (después de `vo.js` o de alinear la voz de ElevenLabs, porque usa la duración y los planos): `node music.js videos/<nombre>`. Escribe `sfx/music.wav` y añade su sonido a `script.json`.

Reglas:
- **Efectos bajos: entre el 5 y el 12 % del volumen de la voz** (`volume` 0.05–0.12 con la voz a 1; los golpes clave arriba, las repeticiones abajo). Tope duro: ningún efecto, ambiente o música pasa del 25 % (`render.js` lo recorta al mezclar y avisa).
- **Cada `(SFX: …)` del guion suena sobre su palabra**, con el archivo de `sounds/` que más se parezca: `alarm`, `bell` (campana), `boom`, `crack`, `crackle`, `drone`, `gasp` (coger aire del susto), `heartbeat`, `ice`, `rumble`, `sizzle`, `splash` (agua), `splat` (algo blando que cae), `thud` (golpe sordo), `tick`, `whoosh`, `wind`. Si falta uno, añádelo a `sounds/make-sfx.mjs` (sintetizado por código) en vez de descargarlo. Además, golpes en los cortes del gancho y de la catástrofe.
- **Intensidad fija: `volume: 0.13`.** `music.js` iguala el nivel medio de todos los temas, así que a 0.13 la música queda unos 17 dB por debajo de la voz. No la subas salvo que la persona lo pida.
- La música acaba en la tónica y se apaga con el fundido final; va filtrada para que no tenga agudos que suenen a pitidos o pájaros.
- El ambiente (mar, viento, pueblo) va aparte y sin pájaros salvo que el plano los enseñe.
- **Música pegada al montaje**: `music.js` no hace paradas ni golpes, y el gancho y el clímax los necesitan. Escribe `director/make-music.mjs` (si existe `videos/coffee-never/director/make-music.mjs`, parte de él): lee `shots.json`, ajusta el tempo de cada sección para que el compás caiga en los cortes, calla antes del golpe grande y **termina en la tónica, sin colas que vuelvan al principio**. Escribe `sfx/music.wav` con el mismo nivel medio (−15,8 dB RMS) y va a `volume: 0.13`; en ese caso no ejecutes `music.js`, que lo machacaría.
- Para probar otro tema sin tocar nada: `node music.js videos/<nombre> --theme space --out prueba.wav`.

## 5. Animatic barato

Con `script.json`, `shots.json` y `captions.json`, y **sin `scene.js`**, el motor dibuja un blockout gris. Lleva el suelo con rejilla y el horizonte (la cámara se ve moverse), una tarjeta con el plano, la acción y lo que revela, un círculo rojo en el foco, los subtítulos reales, la voz y los sonidos.

```bash
node vo.js videos/<nombre>                          # voz provisional + tiempos
node render.js videos/<nombre> --at 1.2,30,60,95    # una imagen por tiempo clave
node render.js videos/<nombre>                      # animatic completo → out/<nombre>.mp4
```

Enseña las imágenes y el animatic y **para hasta tener el visto bueno**. Las notas cambian solo los planos que tocan.

## 6. Entrega al render

> **Regla de la persona (obligatoria): cada render completo que termina se le envía en el acto.**
> Nunca relances un render completo por tu cuenta para corregir algo que has visto tú: ella decide si está bien, no tú.
> Termina el render, envía el vídeo (SendUserFile), apunta en el mismo mensaje los fallos que hayas visto y espera su respuesta.
> Repetir renders sin enseñarlos le gasta tokens y tiempo. Si un render falla a medias (error técnico), díselo antes de relanzarlo.
> Los renders largos van en segundo plano (`run_in_background`) y no se consultan mientras tanto: el aviso llega solo al terminar. `render.js` escribe una línea cada 10 %.

Con el visto bueno, escribe `videos/<nombre>/scene.js` usando las skills `threejs-*`:

- **Planos separados**: `update(t, shot)` recibe `shot.id` y `shot.t`, el tiempo dentro del plano. Monta el contenido de cada plano según `shot.id`. Es el equivalente de `renderAt(t)`.
- **Todo depende solo de `t`**: un render puede empezar a mitad de plano y el motor comprueba que un fotograma vuelto a renderizar sea idéntico byte a byte.
  - Nada de estado entre fotogramas, `delta`, amortiguación acumulada ni `Math.random` sin semilla (usa `rng` de `engine/kit.js`).
  - Si usas `AnimationMixer`, llama a `mixer.setTime(shot.t)`, nunca a `update(delta)`. Esto manda sobre lo que diga `threejs-animation`.
- **El motor es dueño del renderer**: 1080×1920, pixelRatio 1, sin bucle de animación ni ResizeObserver. Ignora esas partes de `threejs-scene`.
- **Todo el aspecto sale del estilo**: `build({ THREE, scene, camera, style })` recibe el kit de `clay`. Materiales, contornos, fondo, luces, suelo, gente del pueblo, las manos de Milo y apariciones se crean con él (`style.mesh`, `style.backdrop()`, `style.lights()`, `style.ground()`, `style.person()`, `style.hands()`, `style.appear()`) y con los extras que documenta su `STYLE.md`. No crees `MeshStandardMaterial` ni `MeshPhysicalMaterial` a mano: `render.js` avisa si lo haces. Contrato y ejemplos: [engine/styles/README.md](../../../engine/styles/README.md) y `videos/style-demo/scene.js`.
- **Milo y Bug salen de sus módulos**, nunca se modelan por vídeo: Bug de `engine/mascot.js` y Milo de `engine/hero.js` (skill `mascota`). Nunca improvises a Milo con `style.person()`: tiene que ser idéntico en todos los vídeos.
- **Piezas probadas antes que piezas nuevas** (`engine/props.js`): ya pasaron la revisión de contactos en un vídeo terminado. Lo que se arregla ahí queda arreglado en todos los vídeos.
  - Atrezzo: `bowl` (cuenco con sopa) y `plantPot` (maceta con tierra).
  - Colocar a Bug sobre Milo: `bugOnMilo(milo, bug, 'shoulder' | 'back')`. 'back' es para cuando Milo está tumbado.
  - Apoyar en el suelo: `standOn` y `groundY` dejan algo apoyado justo en la superficie de debajo.
  - Jinetes: `riderHipsY`.

  Cuando una pieza nueva de un vídeo sale bien en el render final, muévela a `engine/props.js` con sus reglas en el comentario.
- **Acciones que salen limpias**: caminar, mirar, señalar, cosas que caen o suben, personajes separados al menos 0,6 m. Los contactos difíciles van con pieza probada o con revisión de cerca en su plano:
  - montar a caballo;
  - sujetar o meter algo dentro de otra cosa;
  - Bug junto a la cara;
  - multitudes apretadas.
- **Decorados de `engine/sets/`**: se importan y se adaptan en `build`, no se copian. Hay tres mundos base, a escala de Milo (1,35 m), cada uno con sitios y cámaras con nombre:
  - `coastTown` (`coast.js`): plaza con campanario, casas, playa con barcas, muelle y mar con olas. Sitios `plaza`, `beach`, `pierEnd`, `towerDoor`, `home`; cámaras `wide`, `plaza`, `shore`, `pier`. `set.update(t, { sea: { amp, rise } })` mueve el mar (`rise` lo sube entero: inundaciones, mareas). La campana es `set.parts.tower.userData.bell` (gírala en z).
  - `forest` (`forest.js`): claro con cabaña y árbol enorme, camino, arroyo con puente, setas. Sitios `clearing`, `cabinDoor`, `bigTree`, `bridge`, `path`; cámaras `wide`, `clearing`, `path`, `bridge`.
  - `city` (`city.js`): calle con paso de cebra, el colegio de Milo con reloj, edificios con tiendas, coches, parada de bus. Sitios `street`, `crossing`, `schoolDoor`, `sidewalkN`, `sidewalkS`, `busStop`; cámaras `wide`, `street`, `school`, `crossing`.
  ```js
  import { coastTown } from '/engine/sets/coast.js';
  const set = coastTown({ style: S }); scene.add(set);        // en build; set.update(t, …) en update
  milo.position.set(...set.spots.plaza);                     // set.cams.plaza = { pos, look } para shots.json
  ```
  Las piezas sueltas (`house`, `tree`, `pine`, `rock`, `boat`, `car`, `lamp`, `fence`, `water`…) están en `engine/sets/parts.js` para añadir lo que pida el guion. Muestrario: `node render.js videos/set-coast --at 0.5,1.5,2.5,3.5` (igual `set-forest`, `set-city`).
- **No copies la estética de canales concretos**: ni Roblox ni personajes de otros. El contenido se inventa.
- **Antes del render completo, la revisión exhaustiva de la sección 6b. Es obligatoria y no se salta.** Unas pocas imágenes con `--at` no bastan. Después, el render completo: la comprobación de determinismo tiene que pasar.

## 6b. Revisión exhaustiva, plano a plano (obligatoria, antes de enseñar nada)

> **Regla de la persona:** el vídeo tiene que salir bien a la primera. Esta revisión la haces tú, sin que te la pidan, antes del primer render completo.
> Cada render malo le gasta créditos y tiempo, y los fallos de contacto le parecen "ultra chapuceros".
> Si un fallo de esta lista llega al vídeo que se le envía, la revisión no se hizo bien.

**0. Primero, el detector de choques** (mide la geometría; no depende de que algo se vea en una casilla pequeña):
```bash
node .claude/skills/short-film-director/contacts.mjs videos/<nombre> --zoom   # 3 momentos por plano + primeros planos de Milo y Bug
```
- Escribe `out/<nombre>/contacts/informe.txt` y avisa de:
  - Bug dentro de la cabeza de Milo, tapado por algo o demasiado pequeño;
  - personajes que se atraviesan;
  - pies que flotan o se hunden (solo los que se ven);
  - superficies planas a la misma altura que parpadean.
- Cada aviso trae su recorte (`aviso-N.png`): míralos todos. Si es un fallo, va a `REVISION.md`.
- Con `--zoom` saca también `zoom-N.png`: un primer plano de Milo y Bug en cada plano, a 360 px. Ahí se ve lo que en la hoja de 270 px no se ve: Bug metido en la cara, una sopa rara, una maceta.
- Para que lo reconozca, en `scene.js` marca con `userData.entity` todo lo que se mueve o se apoya (`'horse'`, `'wolf'`, `'eagle'`), `userData.air = true` lo que vuela y `userData.touch = ['horse']` el contacto que es a propósito. Milo, Bug y la gente de `style.person()` ya vienen marcados.
- Es un triaje: lo que no marca puede seguir fallando (manos, caras, lo que dice la voz). Por eso siguen los pasos 1 y 2.

**1. Saca un fotograma de cada plano**, sin excepción, desde `scene.js` y sin render completo:
```bash
node .claude/skills/short-film-director/review.mjs videos/<nombre>                   # mitad de cada plano
node .claude/skills/short-film-director/review.mjs videos/<nombre> --at 0.1,0.5,0.9   # planos con acción: principio, mitad y final
```
- Escribe `out/<nombre>/review/hoja-N.png` (18 planos por hoja) e `indice.txt` (qué plano es cada casilla).
- Lee **todas** las hojas con Read y **apunta los fallos plano a plano** en `director/REVISION.md`: `P41 · Milo de pie sobre la cama · arreglo: sentado, piernas bajo la manta`.
- No se arregla nada sin haberlo apuntado antes.

**2. Arregla y comprueba solo esos planos:**
```bash
node .claude/skills/short-film-director/review.mjs videos/<nombre> --only P41,P42,P44
```
Repite hasta que **ninguna casilla** tenga un fallo de la lista y `contacts.mjs --only …` no dé avisos nuevos. En `REVISION.md`, marca cada fallo como arreglado con el plano que lo comprueba.

**2b. Vista previa para la persona (unos 2 minutos):**
```bash
node render.js videos/<nombre> --preview        # vídeo entero a 540×960 y 15 fps → out/<nombre>-preview.mp4
```
- Envíasela (SendUserFile) antes del render final y pídele notas por segundo ("0:31 la sopa…").
- Con sus notas, arregla y vuelve al paso 0 con `--only`. El render final no se lanza hasta que dé el visto bueno a la vista previa.
- La vista previa no se sube nunca: es solo para revisar.

**3. Solo entonces, el render completo** (unos 6–8 min con 6 ventanas en paralelo; los píxeles son idénticos a los de una sola ventana). Cuando acabe, vuelve a pasar la revisión sobre el vídeo (`--video`), porque el paso a 12 fps y el tilt-shift cambian cosas. Envía el vídeo con una línea por cada fallo que quede, aunque sea pequeño.

### Lista de fallos (mira cada casilla contra todos)

**Contactos: lo que más se nota**
- Personajes con **los pies despegados** del suelo o hundidos en él. Ojo con las poses que doblan las rodillas (`ll`/`rl`): levantan los pies.
- Personajes o casas que **atraviesan** algo: una ladera, una pared, una mesa, otra persona, el cuerpo del gigante. Dos personas a menos de 0,6 m se atraviesan.
- **Gente dentro de una casa.** Antes de colocar a alguien, comprueba la huella de las casas del decorado (posición ± ancho/2 de `coastTown`, `city`…).
- Objetos **pegados a una superficie curva** (ojo, oreja, cueva, puerta en una colina). Tienen que sobresalir lo suficiente para leerse enteros, nunca medio hundidos. Sobre una ladera empinada nada se apoya: o va en el suelo al pie o se entierra la base.
- **Casas o atrezzo flotando** en laderas: ponlos en suelo plano.
- **Manos que empujan o agarran:** tocan la superficie, no entran en ella.
- **"Sentado":** cadera en el asiento o en el suelo (`crouch` ≈ `LL`, piernas hacia delante). Si se ve de pie, no vale. En la cama, piernas bajo la manta.
- Personajes que viajan en el aire (saltos, Bug saltando) solo durante el salto, nunca quietos flotando.

**Lo que dice la voz se ve**
- Si la voz nombra un sitio o un material ("grass", "sand", "snow", "the square"), **el suelo de ese plano es eso**.
- Revisa el suelo **entre** decorados: entre el pueblo y lo que se añade queda a menudo el suelo del mar o el vacío. Pinta el terreno que falta, con hierba, piedras o lo que toque.
- Lo que presenta la voz ("This is Bug", "the fingers", "the eye") está **en cuadro y legible** en ese plano. Si la cámara mira a otro sitio, se coloca el sujeto en el punto al que mira la cámara.

**Personajes**
- **Milo** con el pelo en su sitio: ningún mechón suelto en la cara o las sienes. Su sudadera se ve **amarilla** en todos los ambientes, también de noche. Si sale naranja o roja, algo comparte su material (siguiente punto).
- **Trampa del estilo `clay`:** convierte los materiales y **reutiliza uno por color**. Cualquier objeto que cambie de color en escena (un iris que enrojece, una luz que se apaga) necesita un color inicial propio, que no use ningún otro objeto, sobre todo el amarillo de Milo (`#f2c14e`). Si no, tiñe todo lo que comparte ese color.
- **Bug** visible en cada plano donde la voz o el storyboard lo ponen, con su cara legible.
- Nadie de espaldas **tapando el primer plano** de un diálogo: el que escucha va de lado o al fondo.
- Caras cortadas por el borde o cabezas pegadas unas a otras: abre el plano o separa a la gente.

**Decorado y encuadre**
- Farolas, postes, esquinas o torres **entre la cámara y el sujeto**: mueve la cámara, no el sujeto.
- Casas del decorado base que tapan lo importante: escóndelas (`visible = false`) o mueve la cámara.
- Objetos de relleno que parecen otra cosa: bolas que deberían ser polvo, manos de `style.hands()` que salen como una bola blanca. Si no se leen, fuera.
- Cielo o fondo con huecos, bandas negras o bordes duros.
- La escala se entiende: un "gigante" se ve enorme junto a algo de tamaño conocido.

**De un plano a otro**
- El mismo personaje lleva la misma ropa y los mismos accesorios (la cinta en la boca, la lana en la puerta) mientras la historia no los cambie.
- Lo que ya pasó sigue pasado: grietas abiertas, lana caída, dedos fuera.

## Formatos (los dos usan el mismo reloj: frame / fps, fps = 30)

`shots.json`: los planos van seguidos desde el frame 0, sin huecos. `cut: "hard"` necesita `camera.from`; `"continuo"` sigue desde donde estaba la cámara. `stepFps` (opcional) cambia las imágenes por segundo de ese plano en los estilos que van a saltos.

```json
{
  "fps": 30,
  "shots": [
    {"id": "P01-regla", "from": 0, "to": 24, "cut": "hard", "reveals": "la Luna enorme tira del mar", "action": "el mar sube hacia la Luna y las barcas se despegan", "camera": {"from": {"pos": [0, 8, 30], "look": [0, 6, 0]}, "pos": [0, 8, 26], "ease": "out"}, "focus": {"what": "el mar", "x": 0.5, "y": 0.45}, "stepFps": 30},
    {"id": "P18-milo", "from": 882, "to": 963, "cut": "hard", "reveals": "Milo flota más que nadie", "action": "Milo se eleva medio metro", "camera": {"from": {"pos": [0, 1.2, 4], "look": [0, 1.4, 0]}, "pos": [0, 1.2, 3.4]}, "focus": {"what": "Milo", "x": 0.5, "y": 0.45}}
  ]
}
```

`captions.json`: `pause` (en segundos) es el silencio que `vo.js` deja después del grupo.

```json
{
  "fps": 30,
  "groups": [
    {"from": 9, "to": 30, "words": [{"text": "In", "from": 9, "to": 15}, {"text": "this", "from": 15, "to": 30}]},
    {"from": 30, "to": 51, "words": [{"text": "world,", "from": 30, "to": 51}]},
    {"from": 2850, "to": 2868, "words": [{"text": "CLANG!", "from": 2850, "to": 2868, "em": true}]}
  ]
}
```

`script.json` se queda con el estilo, los rótulos y el sonido: `style` (`"clay"`), `title`, `duration` (la de la voz; 15 o más), `fov`, `fadeOut`, `voice`, `camera` (la pose inicial), `counter` (`show: false` casi siempre), `music` (tema y secciones, ver 4b) y `sounds`. Cuando existe `captions.json`, no lleva `captions`.

Para el final cerrado: `"fadeOut": 0.5`, `voice.lead` 0.3 y `voice.tail` 0.6. El último plano sigue moviéndose hasta el fundido (nunca se congela esperando).

## Entregables, en orden

1. `director/APERTURAS.md` (lo único + dos aperturas + voz para ElevenLabs) → elección
2. `director/STORYBOARD.md` → `shots.json` + `captions.json` + `script.json` (con `"style": "clay"`)
3. Música: `director/make-music.mjs` pegada a los cortes, o `node music.js videos/<nombre>` si no hace falta (sección 4b)
4. Animatic: imágenes con `--at` y `out/<nombre>.mp4` → visto bueno
5. Solo entonces `scene.js` con las skills `threejs-*` y la revisión exhaustiva (6b) hasta que no quede ningún fallo:
   - el detector de choques y los primeros planos;
   - las hojas plano a plano;
   - la **vista previa enviada a la persona**: no se salta ni cuando pide ir directa a la generación;
   - el render final.
6. **Con el vídeo final, siempre, la ficha de YouTube**: llama a la skill `youtube-ficha` con `args: videos/<nombre>` y entrega las dos cosas en el mismo mensaje

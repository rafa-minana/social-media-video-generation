---
name: youtube-ficha
description: Prepara todo lo que hay que rellenar en YouTube al subir un vídeo "What If Stories" del repo (título con emoji, descripción, hashtags, palabras clave de búsqueda, comentario fijado, miniatura de plastilina hecha a medida con Milo y Bug, portada, subtítulos, títulos traducidos para las 5 pistas de audio dobladas y casillas de YouTube Studio) y lo guarda en videos/<nombre>/YOUTUBE.md. Úsala SIEMPRE al entregar un vídeo final, sin que la persona lo pida, y cuando pida "la info de YouTube", título, descripción, etiquetas, palabras clave o cómo subir un vídeo.
---

# youtube-ficha: lo que se pega en YouTube

Cadena: `scriptforge` escribe → `short-film-director` dirige y renderiza → **esta skill entrega la ficha junto con el vídeo final**.

Todo lo que ve el público va **en inglés**. Las explicaciones a la persona, en castellano. Esta skill prepara la ficha; **no sube ni publica nada**.

**Si `GUION.md` dice `formato: consejos absurdos`**: el título es `What to Do If…` + 1 emoji; la descripción cuenta la situación y la burrada, y avisa de que es una broma; la miniatura es la del kit (`videos/_consejos/thumb.js`), con Bug y sin Milo. No se suben pistas de audio dobladas ni títulos traducidos: el canal va dirigido a Estados Unidos.

**Si `GUION.md` dice `modo: japon`** (la serie actual): el título es `Why Japanese…` + 1 emoji, y los alternativos también; la primera línea de la descripción es la rareza, con `Fact check:` y las fuentes por su nombre; la miniatura lleva a Bug con el objeto del vídeo, sin Milo; la lista es `Only in Japan`; categoría Educación; y a las 48 h se compara con 1.267 vistas de mediana y 66–69 % de "se quedaron a verlo". Lo demás sigue igual.

## 1. Lee el vídeo

- `videos/<nombre>/VOZ.txt`: lo que se dice de verdad. La ficha no promete nada que no salga en el vídeo.
- `videos/<nombre>/GUION.md`: `titulo`, `regla_mundo` y la tabla `## Datos`. Lo marcado como `ficción`, hipótesis o debate **no se repite como hecho** en la ficha. La ficha nunca destripa el final (`remate` ni cómo salva la debilidad de Milo).

## 2. Busca las palabras clave

Nunca de memoria: cada palabra clave principal sale de una búsqueda real.

1. Apunta 10–15 formas de buscar el tema: el what if tal cual ("what if the moon was closer"), el elemento ("moon tides") y el formato ("what if stories", "animated story").
2. Pásalas por el buscador de YouTube (gratis):
   ```bash
   node .claude/skills/youtube-ficha/youtube.mjs suggest "what if the moon was closer" "moon tides"
   ```
   Lo que sale es lo que la gente escribe. Si no sale nada, casi nadie lo busca así. Descarta lo que trae otra intención.
3. Si está conectado vidIQ, mira primero el saldo (`vidiq_balance`, gratis) y haz **una sola** consulta `vidiq_keyword_research` (5 créditos) con la palabra principal y `limit: 40`. Con menos de 5 créditos o sin vidIQ, sigue solo con las sugerencias y dilo. No gastes créditos en nada más sin permiso.
4. Elige **1 principal** (la que mejor describe el vídeo, con mucha búsqueda y competencia menor) y **3–5 secundarias**. Una muy buscada que no describe el vídeo no vale ("moon", "cartoon").

Las cifras de búsqueda se dan solo si las ha devuelto vidIQ, y como estimación.

## 3. Escribe `videos/<nombre>/YOUTUBE.md`

Usa exactamente estos encabezados, con un bloque `text` en los que se copian (el script los lee):

| Encabezado | Reglas |
|---|---|
| `## Título` | Uno, el recomendado: el `titulo` de `GUION.md`, "What If …?" + 1 emoji al final (regla 5 de `scriptforge`). 60 caracteres como mucho, con lo fuerte al principio: todos los títulos tienen que leerse como una serie. Sin hashtags ni MAYÚSCULAS enteras. |
| `## Títulos alternativos` | Dos, también "What If …?" + emoji: uno con la palabra clave principal o una secundaria y otro con el detalle más raro del mundo. Lista normal, sin bloque. |
| `## Descripción` | Primera línea: la regla del mundo con la palabra principal dentro. Luego 1–2 frases que presentan a Milo y el problema sin destripar el final, con las secundarias metidas con naturalidad. `Fact check:` solo si se dice un dato real. Al final, **3 hashtags**: formato, tema y categoría. Sin enlaces (en Shorts no se pueden pulsar) ni listas de palabras sueltas (YouTube lo trata como spam). |
| `## Palabras clave` | 8–15, separadas por comas, de más a menos importante. Van en el campo "Etiquetas". YouTube dice que influyen poco: lo que cuenta es el título y la descripción. |
| `## Comentario fijado` | Una pregunta sobre el mundo que cada uno conteste por sí mismo ("What would your power be?", "Would you float or stay down?"). 150 caracteres como mucho. |
| `## Casillas de YouTube Studio` | Tabla campo → valor (sección 4). |
| `## Búsquedas` | De dónde sale cada palabra principal y secundaria, con cifras y fecha si hay. |
| `## Doblaje` | Tabla idioma → título traducido → descripción traducida (primera línea) para español, portugués, hindi, indonesio y alemán. El título traducido conserva el emoji. Sin bloque. |
| `## Medición a las 48 h` | Una tabla vacía para rellenar después: impresiones en el feed de Shorts, % "Se quedaron a verlo", segundos vistos de media, % visto, comentarios, compartidos, suscriptores y vistas por idioma de audio. Objetivo debajo: >70 % se quedan, >45 s vistos de media, >1.300 impresiones y ≥5 comentarios (ver "Lo que dicen los datos" en `scriptforge`). |

## 4. Casillas

Valores por defecto; cámbialos si el vídeo lo pide y di por qué:

| Campo | Valor |
|---|---|
| Miniatura | `miniatura.jpg` (la hecha a medida, sección 5b). Se sube desde YouTube Studio en el ordenador y pide cuenta verificada. `portada.jpg` (fotograma 0) queda de reserva |
| Lista de reproducción | `What If Stories` (crearla si no existe) |
| Audiencia | No es contenido para niños: las historias se escriben para público general (mayores de 13). La declaración legal es de la persona: si un vídeo sí va dirigido a niños, avísala, porque marcarlo así quita comentarios y recomendaciones |
| Restricción de edad | No, salvo sangre, sexo o drogas |
| Uso de IA / contenido alterado | No: es animación que nadie confunde con la realidad. Si un vídeo parece real o imita la voz de una persona real, Sí |
| Promoción pagada | No |
| Idioma del vídeo | Inglés |
| Subtítulos | `subtitulos.srt`, en inglés, "con sincronización" |
| Categoría | Cine y animación |
| Remix de Shorts | Permitir vídeo y audio |
| Comentarios | Activados |
| Vídeo relacionado | Otro short del canal ya publicado del mismo tipo. No inventes cuál hay publicado: si no lo sabes, sugiere uno de `videos/` "si ya está subido" |
| Pistas de audio | Las 5 dobladas (español, portugués, hindi, indonesio, alemán) en Studio → Idiomas → Añadir audio, cada una con su título y descripción de `## Doblaje` |
| Música de YouTube | No añadir ninguna: el vídeo ya lleva la suya, y un short de más de 1 minuto con reclamación de derechos se bloquea |

No recomiendes una hora de publicación si no hay datos del canal.

## 5. Portada, subtítulos y comprobación

```bash
node .claude/skills/youtube-ficha/youtube.mjs files videos/<nombre> --at 0    # portada.jpg + subtitulos.srt en out/<nombre>-youtube/
node .claude/skills/youtube-ficha/youtube.mjs check videos/<nombre>           # límites; corrige hasta que diga "ficha correcta"
```

La portada es un fotograma del vídeo: por defecto el 0 (el mundo raro en plano general). **Mírala** antes de entregarla: la regla del mundo se entiende, nada cortado. Si otro momento del gancho se entiende mejor en pequeño, cambia `--at`.

## 5b. Miniatura a medida (siempre)

Con cada vídeo final se entrega **una miniatura propia**, no solo un fotograma: es lo que decide el clic. Se hace en un mini proyecto aparte, `videos/<nombre>-thumb/`, con el mismo motor y el estilo del vídeo.

1. Copia el patrón de `videos/glasses-never-thumb/` (o `videos/dino-fries-thumb/`): `script.json` (fov 22, cámara en `[0, 0, 49.4]`, sin contador ni subtítulos) y `scene.js`. A z = 0 el encuadre mide 10,8 × 19,2.
2. Composición fija del canal:
   - **Fondo**: la pared turquesa con rayos del canal (`0x2cc4be` / `0x17a0a6`), sin niebla ni desenfoque.
   - **Texto arriba**, en letras de plastilina (`engine/clay-letters.js`, `word()`): 2–3 palabras como mucho, una línea corta en crema (`0xfff6e4`) y la palabra fuerte grande en amarillo (`0xffc91f`). Sale de la línea "Miniatura" de `GUION.md` o de la pregunta del título, nunca repite el título entero. Si falta una letra, añádela a `GL` en `clay-letters.js`.
   - **En el centro, Milo** grande (≥ 40 % del ancho) con una expresión clara (`wow` o `scared`), metido en **la regla del mundo en el color de foco** (el mar subiendo, el fuego, la Luna enorme).
   - **Bug** asomando de su capucha, legible (escala ~2–3), con la misma emoción que Milo.
   - Abajo, un soporte con atrezzo (mesa, mesilla, acera); nada importante por debajo del 85 % del alto, que tapa la interfaz de Shorts.
   - Reutiliza las piezas del vídeo (`props.js`, `pieces.js`, `engine/hero.js`, `engine/mascot.js`): misma forma y color que en el vídeo.
3. Renderiza y conviértela:
   ```bash
   node render-still.mjs videos/<nombre>-thumb 1080 1920 out/<nombre>-thumb/check.png          # prueba rápida
   node render-still.mjs videos/<nombre>-thumb 2160 3840 out/<nombre>-thumb/miniatura.png      # final
   ffmpeg -y -loglevel error -i out/<nombre>-thumb/miniatura.png -q:v 2 out/<nombre>-youtube/miniatura.jpg
   ```
4. **Mírala reducida** (unos 540 px de ancho): el texto se lee, Milo y Bug se reconocen y nada queda cortado ni flotando raro. Corrige y repite hasta que funcione en pequeño.

## 5c. Doblaje a 5 idiomas (siempre)

SensBlox sube cada Short con 6 pistas de audio: es alcance sin producir otro vídeo. Aquí van 5: español (`es`), portugués (`pt`), hindi (`hi`), indonesio (`id`) y alemán (`de`).

1. La persona sube el vídeo final (`out/<nombre>.mp4`) a ElevenLabs Dubbing y pide los 5 idiomas con la voz de Milo clonada. Dubbing separa la voz de la música y los efectos, y los conserva en cada pista. Esta skill no genera ni sube los doblajes.
2. Los audios doblados se dejan en `out/<nombre>-youtube/audio-<idioma>.mp3`.
3. Comprueba que cada pista dura lo mismo que el vídeo (`ffprobe -v error -show_entries format=duration -of csv=p=0 <archivo>`) y pide a la persona que escuche el principio y el final: la regla del mundo empieza a la vez que la imagen y la última frase no se corta. Si algo falla, que lo pida otra vez a ElevenLabs.

## 6. Entrega

En el mismo mensaje que el vídeo final, **pega en el chat** (no solo el enlace al archivo) y en este orden: título, descripción, palabras clave y comentario fijado, cada uno en su bloque para copiar; luego los dos títulos alternativos y las casillas que no son evidentes. Envía también `miniatura.jpg` (la hecha a medida, siempre), `portada.jpg`, `subtitulos.srt` y las pistas dobladas que haya (`audio-<idioma>.mp3`).

Cierra con esta lista **Al subir**, tal cual:

1. En "Etiquetas", pega el bloque de palabras clave **sin añadir nada**. En YouTube, los shorts del canal tenían etiquetas de relleno ("miau", "yeah", "omg", "jaja", "her", "him") que no salían de la ficha y no describen el vídeo.
2. Nada más publicar, **escribe el comentario fijado y fíjalo**, y **añade las 5 pistas de audio** dobladas con sus títulos (`## Doblaje`). Los 9 primeros shorts tenían casi 0 comentarios.
3. **A las 48 h**, en Studio → Contenido → Shorts, apunta en `## Medición a las 48 h` las impresiones del feed, "Se quedaron a verlo", los segundos vistos de media y las vistas por idioma (también se pueden sacar con vidIQ, `vidiq_channel_analytics_extended` con `report: shorts_stayed_to_watch`, por 5 créditos y solo con permiso). Si supera 3 veces la mediana del canal, avisa: los 5 siguientes repiten su tipo de mundo (`scriptforge`, "Los éxitos vienen en rachas").

No prometas que un vídeo se va a hacer viral: di qué número tiene que mejorar y por qué.

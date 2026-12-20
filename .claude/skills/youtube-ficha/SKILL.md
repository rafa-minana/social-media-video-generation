---
name: youtube-ficha
description: Prepara todo lo que hay que rellenar en YouTube al subir un short del repo (título, descripción, hashtags, palabras clave de búsqueda, comentario fijado, miniatura de plastilina hecha a medida, portada, subtítulos y casillas de YouTube Studio) y lo guarda en videos/<nombre>/YOUTUBE.md. Úsala SIEMPRE al entregar un vídeo final, sin que la persona lo pida, y cuando pida "la info de YouTube", título, descripción, etiquetas, palabras clave o cómo subir un vídeo.
---

# youtube-ficha: lo que se pega en YouTube

Cadena: `scriptforge` escribe → `short-film-director` dirige y renderiza → **esta skill entrega la ficha junto con el vídeo final**.

Todo lo que ve el público va **en inglés**. Las explicaciones a la persona, en castellano. Esta skill prepara la ficha; **no sube ni publica nada**.

## 1. Lee el vídeo

- `videos/<nombre>/VOZ.txt`: lo que se dice de verdad. La ficha no promete nada que no salga en el vídeo.
- `videos/<nombre>/GUION.md`: `titulo` y la tabla `## Datos`. Lo marcado como mito, exageración, hipótesis o debate **no se repite como hecho** en la ficha; si es importante, se matiza en la descripción.

## 2. Busca las palabras clave

Nunca de memoria: cada palabra clave principal sale de una búsqueda real.

1. Apunta 10–15 formas de buscar el tema: el tema general ("history of coffee"), las partes concretas ("london coffee houses") y el formato ("what if history").
2. Pásalas por el buscador de YouTube (gratis):
   ```bash
   node .claude/skills/youtube-ficha/youtube.mjs suggest "history of coffee" "coffee facts"
   ```
   Lo que sale es lo que la gente escribe. Si no sale nada, casi nadie lo busca así. Descarta lo que trae otra intención ("coffeehouse" trae música y crímenes).
3. Si está conectado vidIQ, mira primero el saldo (`vidiq_balance`, gratis) y haz **una sola** consulta `vidiq_keyword_research` (5 créditos) con la palabra principal y `limit: 40`. Con menos de 5 créditos o sin vidIQ, sigue solo con las sugerencias y dilo. No gastes créditos en nada más sin permiso.
4. Elige **1 principal** (la que mejor describe el vídeo, con mucha búsqueda y competencia menor) y **3–5 secundarias**. Una muy buscada que no describe el vídeo no vale ("coffee", "history channel").

Las cifras de búsqueda se dan solo si las ha devuelto vidIQ, y como estimación.

## 3. Escribe `videos/<nombre>/YOUTUBE.md`

Usa exactamente estos encabezados, con un bloque `text` en los que se copian (el script los lee):

| Encabezado | Reglas |
|---|---|
| `## Título` | Uno, el recomendado. 60 caracteres como mucho, con lo fuerte al principio. Siempre la misma pregunta "What If…?" que sale en pantalla, con el patrón fijo del canal (regla 5 de `scriptforge`; en los vídeos con `modo: costumbres`, la pregunta "Why…?" del gancho): todos los títulos tienen que leerse como una serie. Sin hashtags ni MAYÚSCULAS enteras. |
| `## Títulos alternativos` | Dos, con otro ángulo: uno con la palabra clave principal o una secundaria y otro con el dato más raro del vídeo. Lista normal, sin bloque. |
| `## Descripción` | Primera línea: gancho con la palabra principal dentro. Luego 2–4 frases que cuentan la historia con las secundarias metidas con naturalidad. Después, `Fact check:` con los matices de la tabla de datos, si los hay. Al final, **3 hashtags**: formato, tema y categoría. Sin enlaces (en Shorts no se pueden pulsar) ni listas de palabras sueltas (YouTube lo trata como spam). |
| `## Palabras clave` | 8–15, separadas por comas, de más a menos importante. Van en el campo "Etiquetas". YouTube dice que influyen poco: lo que cuenta es el título y la descripción. |
| `## Comentario fijado` | Una pregunta fácil y divertida que se conteste en dos palabras, para abrir conversación. 150 caracteres como mucho. |
| `## Casillas de YouTube Studio` | Tabla campo → valor (sección 4). |
| `## Búsquedas` | De dónde sale cada palabra principal y secundaria, con cifras y fecha si hay. |
| `## Medición a las 48 h` | Una tabla vacía para rellenar después: impresiones en el feed de Shorts, % "Se quedaron a verlo", % visto, compartidos y suscriptores. Objetivo debajo: >75 % se quedan, >70 % visto, >1.300 impresiones (ver "Lo que dicen los datos" en `scriptforge`). |

## 4. Casillas

Valores por defecto; cámbialos si el vídeo lo pide y di por qué:

| Campo | Valor |
|---|---|
| Miniatura | `miniatura.jpg` (la hecha a medida, sección 5b). Se sube desde YouTube Studio en el ordenador y pide cuenta verificada. `portada.jpg` (fotograma 0) queda de reserva |
| Lista de reproducción | `What If`, o `Weird Customs` si `GUION.md` dice `modo: costumbres` (crearla si no existe) |
| Audiencia | No es contenido para niños. Parecen dibujos, pero el canal habla a adultos. La declaración legal es de la persona: si un vídeo sí va dirigido a niños, avísala |
| Restricción de edad | No, salvo sangre, sexo o drogas |
| Uso de IA / contenido alterado | No: es animación que nadie confunde con la realidad. Si un vídeo parece real o imita la voz de una persona real, Sí |
| Promoción pagada | No |
| Idioma del vídeo | Inglés |
| Subtítulos | `subtitulos.srt`, en inglés, "con sincronización" |
| Categoría | Educación |
| Remix de Shorts | Permitir vídeo y audio |
| Comentarios | Activados |
| Vídeo relacionado | Otro short del canal ya publicado del mismo tipo. No inventes cuál hay publicado: si no lo sabes, sugiere uno de `videos/` "si ya está subido" |
| Música de YouTube | No añadir ninguna: el vídeo ya lleva la suya, y un short de más de 1 minuto con reclamación de derechos se bloquea |

No recomiendes una hora de publicación si no hay datos del canal.

## 5. Portada, subtítulos y comprobación

```bash
node .claude/skills/youtube-ficha/youtube.mjs files videos/<nombre> --at 0    # portada.jpg + subtitulos.srt en out/<nombre>-youtube/
node .claude/skills/youtube-ficha/youtube.mjs check videos/<nombre>           # límites; corrige hasta que diga "ficha correcta"
```

La portada es un fotograma del vídeo: por defecto el 0. **Mírala** antes de entregarla: protagonista grande, Bug visible, nada cortado. Si otro momento del gancho se entiende mejor en pequeño, cambia `--at`.

## 5b. Miniatura a medida (siempre)

Con cada vídeo final se entrega **una miniatura propia**, no solo un fotograma: es lo que decide el clic. Se hace en un mini proyecto aparte, `videos/<nombre>-thumb/`, con el mismo motor y el estilo del vídeo.

1. Copia el patrón de `videos/glasses-never-thumb/` (o `videos/dino-fries-thumb/`): `script.json` (fov 22, cámara en `[0, 0, 49.4]`, sin contador ni subtítulos) y `scene.js`. A z = 0 el encuadre mide 10,8 × 19,2.
2. Composición fija del canal:
   - **Fondo**: la pared turquesa con rayos del canal (`0x2cc4be` / `0x17a0a6`), sin niebla ni desenfoque.
   - **Texto arriba**, en letras de plastilina (`engine/clay-letters.js`, `word()`): 2–3 palabras como mucho, una línea corta en crema (`0xfff6e4`) y la palabra fuerte grande en amarillo (`0xffc91f`). Sale de la línea "Miniatura" de `GUION.md` o de la pregunta del título, nunca repite el título entero. Si falta una letra, añádela a `GL` en `clay-letters.js`.
   - **En el centro**, el protagonista grande (la cara de "tú" o el objeto del vídeo, ≥ 40 % del ancho) con una expresión clara, y **el objeto del "what if" en el color de foco** roto, desapareciendo o transformándose.
   - **Bug** grande y legible (escala ~2–3), haciendo la travesura o con cara de "yo no he sido".
   - Abajo, un soporte con atrezzo (mesa, mesilla, acera); nada importante por debajo del 85 % del alto, que tapa la interfaz de Shorts.
   - Reutiliza las piezas del vídeo (`props.js`, `pieces.js`, `engine/mascot.js`): misma forma y color que en el vídeo.
3. Renderiza y conviértela:
   ```bash
   node render-still.mjs videos/<nombre>-thumb 1080 1920 out/<nombre>-thumb/check.png          # prueba rápida
   node render-still.mjs videos/<nombre>-thumb 2160 3840 out/<nombre>-thumb/miniatura.png      # final
   ffmpeg -y -loglevel error -i out/<nombre>-thumb/miniatura.png -q:v 2 out/<nombre>-youtube/miniatura.jpg
   ```
4. **Mírala reducida** (unos 540 px de ancho): el texto se lee, la cara y Bug se reconocen y nada queda cortado ni flotando raro. Corrige y repite hasta que funcione en pequeño.

## 6. Entrega

En el mismo mensaje que el vídeo final, **pega en el chat** (no solo el enlace al archivo) y en este orden: título, descripción, palabras clave y comentario fijado, cada uno en su bloque para copiar; luego los dos títulos alternativos y las casillas que no son evidentes. Envía también `miniatura.jpg` (la hecha a medida, siempre), `portada.jpg` y `subtitulos.srt`.

Cierra con esta lista **Al subir**, tal cual:

1. En "Etiquetas", pega el bloque de palabras clave **sin añadir nada**. En YouTube, los shorts del canal tenían etiquetas de relleno ("miau", "yeah", "omg", "jaja", "her", "him") que no salían de la ficha y no describen el vídeo.
2. Nada más publicar, **escribe el comentario fijado y fíjalo**. Los 9 primeros shorts tenían casi 0 comentarios.
3. **A las 48 h**, en Studio → Contenido → Shorts, apunta en `## Medición a las 48 h` las impresiones del feed y "Se quedaron a verlo" (también se pueden sacar con vidIQ, `vidiq_channel_analytics_extended` con `report: shorts_stayed_to_watch`, por 5 créditos y solo con permiso). Si pasa del objetivo y supera 3 veces la mediana del canal, avisa: los 5 siguientes repiten su tipo de idea (`scriptforge`, "Los éxitos vienen en rachas").

No prometas que un vídeo se va a hacer viral: di qué número tiene que mejorar y por qué.

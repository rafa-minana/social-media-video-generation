# Estilos visuales del motor

Cada vídeo elige **un estilo** y todo su aspecto sale de él: materiales, contornos, fondo, luz, cómo aparecen las cosas, subtítulos y fuentes. El estilo es código, no un texto que el modelo pueda ignorar.

```json
// videos/<nombre>/script.json
{ "style": "riso", ... }
```

```bash
node render.js videos/<nombre> --at 1,5,9            # con el estilo de script.json
node render.js videos/<nombre> --at 1,5,9 --style toon   # probar el mismo vídeo en otro estilo (sale en out/<nombre>-toon/)
node render.js videos/style-demo --at 1,5,9,13 --style lowpoly   # muestrario: la misma escena en cualquier estilo
```

Sin `"style"`, el motor funciona como antes (modo antiguo): los vídeos viejos no cambian.

## Estilos disponibles

| Estilo | Qué es | Cuándo |
|---|---|---|
| [`riso`](riso/STYLE.md) | Diorama de papel recortado en risografía: 4 tintas, sombreado plano, tinta que hierve, desregistro, grano | El de la casa; cualquier "what if" |
| [`toon`](toon/STYLE.md) | Personas planas con tinta gruesa en decorados 3D iluminados, con 7 ambientes de luz | Historia, oficios, experimentos, épocas |
| [`clay`](clay/STYLE.md) | Plastilina en stop-motion (12 fps), sin tinta, miniatura con desenfoque; mismo kit que toon | Historia y "what if" cercanos y nostálgicos |
| [`lowpoly`](lowpoly/STYLE.md) | PS1: 360×640 ampliado, vértices que tiemblan, tramado, niebla cálida | Nostalgia, historias tristes o raras |
| [`voxel`](voxel/STYLE.md) | Mundo de bloques de 16 px que se construye solo | Construcción, escala, "bloque a bloque" |
| [`flatvector`](flatvector/STYLE.md) | Vector plano en espacio violeta, planetas con media luna, etiquetas píldora | Ciencia, espacio, escalas cósmicas |
| [`lineart`](lineart/STYLE.md) | Negro puro y trazos blancos finos que se dibujan solos (`invert`: negro sobre blanco) | Ideas abstractas, hábitos, gráficas |
| [`stickman`](stickman/STYLE.md) | Mundo de dibujos saturado con tinta, monigotes de cabeza blanca | Explicaciones ligeras y con humor |

El director lista esta tabla a partir del frontmatter de cada `STYLE.md`.

## El contrato de un estilo

`engine/styles/<nombre>/style.js` exporta dos cosas:

```js
export const meta = {
  name: 'toon',
  resolution: [1080, 1920],   // opcional: resolución interna; menor = se amplía con píxel duro (lowpoly)
  antialias: true,            // opcional
  fov: 60,                    // opcional: fov por defecto si script.json no trae "fov"
  projection: 'perspective',  // opcional: 'orthographic' (+ orthoHeight) para 2D sin perspectiva
  css: '...',                 // opcional: aspecto de #caption, #title y #counter
  captionSize: 78,            // opcional: tamaño de los subtítulos en px
  captionWords: 5,            // opcional: máximo de palabras por grupo de subtítulos (lo lee el director)
  fonts: { Familia: { url: 'fonts/x.woff2', weight: 700 } }, // opcional: se cargan antes del primer fotograma
};

export function setup({ THREE, scene, camera, renderer, script, meta }) {
  // configura el renderer si hace falta (tone mapping, sombras) y devuelve el kit:
  return {
    name, palette,                 // palette: bg, ink, focus, light, shadow y base: [colores para el resto]
    mat(color, opts),              // material del estilo
    mesh(geo, color, opts),        // malla + material + contorno si el estilo lo lleva
    outline(mesh, opts),           // contorno (no-op si el estilo no tiene)
    backdrop(opts),                // cielo o fondo (se añade a la escena)
    lights(opts),                  // luces (se añaden a la escena)
    ground(opts),                  // suelo (lo devuelve; tú lo añades)
    appear(obj, tLocal, start, dur), // cómo entra algo: pop, encaje de bloque, muelle...
    person(opts),                  // una persona del estilo (Group; .update(t) si se anima)
    hands(opts),                   // tu mano en primera persona, pegada a la cámara
    frame(t, shot),                // opcional: lo llama el motor cada fotograma ANTES de update()
    render(renderer, scene, camera), // opcional: sustituye a renderer.render (post-procesado)
    ...extras,                     // lo propio del estilo (planet, blocks, lineGraph, mood...)
  };
}
```

El motor (`engine/engine.js`) carga el estilo, lo pasa a `scene.js` como `build({ ..., style })` y en cada fotograma llama a `style.frame(t, shot)`, luego a `world.update(t, shot)` y luego a `style.render` (o `renderer.render`).

**Una escena que solo usa la parte común** (`mesh`, `backdrop`, `lights`, `ground`, `appear`, `person`, `hands` y `palette.focus/base`) funciona en cualquier estilo: [`videos/style-demo/scene.js`](../../videos/style-demo/scene.js) es el ejemplo. Los extras se usan con `?.` (`style.planet?.(...)`) cuando un vídeo está pensado para un estilo concreto.

### Reglas para cualquier estilo

- **Todo depende solo de `t`.** Nada de `Math.random` (usa `rng` de `common.js`), relojes ni estado entre fotogramas. `frame(t)` se vuelve a aplicar entero en cada fotograma (por ejemplo, el ambiente del plano en `toon`), para que un render que empieza a mitad de vídeo dé lo mismo. `render.js` lo comprueba byte a byte.
- **El estilo manda sobre las skills `threejs-*`**: nada de PBR, bloom ni luces realistas que el estilo no traiga.
- `common.js` tiene lo compartido: curvas (`backOut`, `easeOut`...), `steps` (animación a pasos), `pop`, contornos de casco invertido (`outline`, `outlineMaterial`), sombras de contacto, texturas por código (`canvasTexture`, `pixelPainter`), grano, cúpula de degradado y `viewmodel` (grupo pegado a la cámara para las manos).

## Cómo añadir un estilo nuevo

1. Crea `engine/styles/<nombre>/` con `style.js` (el contrato de arriba) y `STYLE.md` (empieza con el frontmatter: `name`, `label`, `description`, `bestFor`).
2. Reutiliza `common.js` antes de escribir helpers nuevos. Las fuentes van en `<nombre>/fonts/` con su licencia.
3. Prueba con el muestrario: `node render.js videos/style-demo --at 1,5,9,13 --style <nombre>` y después `--seconds 14` para pasar la comprobación de determinismo.
4. Añádelo a la tabla de arriba. El motor y el director lo encuentran solos por la carpeta.

Si el estilo viene de código ajeno, deja la atribución en la cabecera del archivo y la licencia junto a las demás (`LICENSE-claude-animation-skills` es la del repo del que salen `toon`, `lowpoly`, `voxel`, `stickman` y la inspiración de `flatvector` y `lineart`).

## Lo que se quedó fuera y por qué

De [claude-animation-skills](https://github.com/MikelFR17/claude-animation-skills) (MIT):

- **zach-d-films**: es PBR casi realista (metal, piel, cielo de estudio azul, bloom), no dibujo, y su look está prohibido en la casa.
- **map-route** y **breakdown**: son formatos (ruta en un mapa, vista explosionada), no estilos. Se podrían traer como extras de un estilo.
- De los demás se trae **solo el estilo**: ni sus motores, ni la voz (Kokoro), ni los tiempos de palabra, ni el sonido sintetizado, ni HyperFrames/GSAP/Python. Los estilos 2D (kurzgesagt, dan-koe, minimalistic-graphics, graph, stick-figure) se rehicieron en Three.js para que usen el mismo motor, cámara y `shots.json`.

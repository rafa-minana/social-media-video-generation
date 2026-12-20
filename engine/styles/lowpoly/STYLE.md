---
name: lowpoly
label: Low-poly PS1
description: 3D de consola de los 90. Se renderiza a 360×640 y se amplía ×3 con píxel duro; vértices que tiemblan, color de 15 bits con tramado, sombreado plano, texturas diminutas y niebla cálida. Subtítulos amarillos pequeños con borde fino.
bestFor: nostalgia, historias tristes, raras o inquietantes, "lo que pasó después"
---

# Low-poly PS1

Un mundo de **pocas caras, píxeles gordos y niebla**, como un juego de PlayStation 1. La imperfección técnica (vértices que saltan, colores con tramado) es el encanto. Receta portada de `low-poly` (claude-animation-skills, MIT).

**Por qué funciona en Shorts:** la textura de "recuerdo de infancia" para el scroll y encaja con historias emotivas o extrañas.

## Las 5 reglas

1. **Baja resolución de verdad**: el motor renderiza a 360×640 y lo amplía ×3 con `image-rendering: pixelated` (lo pone `meta.resolution`). No compenses con más polígonos.
2. **Vértices que tiemblan y tramado**: todos los materiales pasan por `ps1()` (vértices ajustados a la rejilla de 360×640 y color de 5 bits por canal con Bayer 4×4). Si haces un material propio, envuélvelo: `style.ps1(new THREE.MeshLambertMaterial({...}))`.
3. **Pocas caras y sombreado plano**: cajas, conos y cilindros de 6–8 lados; `flatShading` siempre. Nada de esferas lisas.
4. **Texturas de 16–64 px dibujadas por código**, con filtro nearest: `style.textures.stone()`, `wood()`, `plaster()`, `grass()`, `gravel()`, `snow()`, o las tuyas con `style.pixelTex(w, h, (g, w, h, { px, noise, col, rnd }) => ...)`. Repite con `style.tiled(tex, rx, ry)`.
5. **Niebla cálida que se come el fondo** (`backdrop({ color, near, far })`), luz de atardecer (`lights()`), y los objetos se mueven a 12 fps (`style.motion(t)`, `style.appear`).

## Paleta

| Clave | Hex | Uso |
|---|---|---|
| `fog` = `bg` | `#4A3426` | niebla y fondo |
| `red` = `focus` | `#D7473A` | lo que importa |
| `yellow` | `#FFF21A` | subtítulos, luz |
| `cream`, `stone`, `wood`, `plaster`, `blue`, `grass`, `earth`, `snow` | | mundo |

## Texto

Subtítulos en Inter 700 amarillo `#FFF21A`, pequeños (50 px) con borde negro fino, en minúscula y sin punto final, como los rótulos de los vídeos de este género. El título va en un bloque amarillo con sombra dura.

## Prohibido

- Antialiasing, sombras suaves, reflejos, bloom.
- Texturas grandes o fotográficas.
- Modelos lisos o con muchos polígonos.
- Animaciones suaves a 30 fps en los objetos (la cámara sí puede ir fluida).

## Ejemplo mínimo

```js
export function build({ THREE, scene, style: S }) {
  S.backdrop({ near: 8, far: 30 }); S.lights(); scene.add(S.ground({ texture: 'gravel' }));
  const bench = S.mesh(new THREE.BoxGeometry(1.6, 0.12, 0.4), 0xffffff, { map: S.tiled(S.textures.wood(), 2, 1) });
  bench.position.set(0, 0.45, -2); scene.add(bench);
  return { update() {} };
}
```

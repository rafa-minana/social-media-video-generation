---
name: lineart
label: Line art minimalista
description: Gráficos mínimos en blanco y negro. Negro puro, trazos blancos finos de grosor constante, puntos blancos sólidos, anillos de pulso, líneas que se dibujan solas y una sola línea de texto en minúscula. Con invert, negro sobre blanco (aspecto de gráfica).
bestFor: ideas abstractas, hábitos, decisiones, crecimiento compuesto, una cifra que sube
---

# Line art minimalista

**Calma y vacío**: casi todo es negro, y lo que importa se dibuja con una línea blanca fina. Une las skills `dan-koe`, `minimalistic-graphics` y `graph` (claude-animation-skills, MIT) en un solo estilo 3D: cualquier objeto se ve como un dibujo de aristas.

**Por qué funciona en Shorts:** frente al ruido del feed, una pantalla negra con una línea que crece obliga a mirar.

## Las 5 reglas

1. **Negro puro y blanco**: fondo `#000000`, trazo `#F4F4F4`. Con `"styleOptions": { "invert": true }` en `script.json` (o `?invert` en la URL) se invierte a negro sobre blanco, el aspecto de las gráficas.
2. **Trazo fino de grosor constante**: 3 px a 1080 de ancho, de lejos o de cerca. `style.mesh(geo)` dibuja las aristas de cualquier geometría sobre un relleno negro que tapa lo de detrás.
3. **Lo sólido es el foco**: solo el foco va relleno de blanco (`style.mesh(geo, palette.focus)`, `style.dot(r)`). Todo lo demás es línea.
4. **Las líneas se dibujan, no aparecen**: `drawLine(points).update(t, t0, dur)`, `branchTree({ depth }).update(t)` (un punto que se divide en dos a cada paso), `steps({ n }).update(t)` (escalones que suben), `lineGraph({ values }).update(t)` (la curva con un número que cuenta en la punta), `ring(r).update(t, t0)` (un pulso que crece y se apaga).
5. **Una sola línea de texto, en minúscula**: tranquila, sin negrita, sin emojis ni exclamaciones. La palabra destacada va subrayada, no en color.

## Paleta

`bg` negro, `ink`/`fg` blanco roto, `focus` = relleno blanco sólido. No hay más colores.

## Prohibido

- Color. Rellenos que no sean el foco.
- Trazos gruesos, sombras, brillo.
- Más de una línea de texto a la vez; mayúsculas; negrita.
- Ruido: si un plano tiene más de 3–4 elementos, sobra algo.

## Ejemplo mínimo

```js
export function build({ scene, style: S }) {
  S.backdrop();
  const tree = S.branchTree({ depth: 6, len: 1.2 }); tree.position.set(0, 0.5, -5); scene.add(tree);
  return { update(t, shot) { tree.update(shot.t); } };
}
```

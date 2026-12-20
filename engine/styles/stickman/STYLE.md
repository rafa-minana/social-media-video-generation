---
name: stickman
label: Monigotes de dibujos
description: Un mundo de dibujos de colores saturados con contorno de tinta grueso, sombras de contacto suaves y monigotes de palo con cabeza blanca grande y cara expresiva, dibujados en tarjetas que miran a cámara. Subtítulos de 1–2 palabras en Poppins Bold.
bestFor: explicaciones ligeras, curiosidades con humor, "por qué los piratas llevaban parche"
---

# Monigotes de dibujos

**Dibujos animados brillantes**: todo tiene un contorno de tinta `#221C22`, colores saturados y una sola banda de sombra. Los personajes son monigotes de palo con una cabeza blanca enorme y cara expresiva, dibujados en 2D con el código de `stick-figure` (claude-animation-skills, MIT) sobre tarjetas que siempre miran a cámara.

**Por qué funciona en Shorts:** caras grandes y colores primarios se leen a cualquier tamaño, y el tono de dibujos permite humor.

## Las 5 reglas

1. **Tinta en todo**: `style.mesh(geo, color)` lleva contorno de casco invertido de grosor casi constante en pantalla, y toon de 2 pasos (color plano + una banda de sombra).
2. **Colores saturados**: rojo `#E0392F`, azul `#2F63C9`, amarillo `#F2B52A` (foco), verde `#3FA35B`, morado `#7A4BC4`, sobre cielo `#3EA6EE` → `#C9ECFB` y hierba `#6CC04A`.
3. **Monigotes que actúan**: `style.person({ color, stripes, pose, face })`. Poses: `idle`, `handsUp`, `hips`, `wave`, `think`, `point`, o `{ arms: { L: [a1, a2], R: [...] }, legs: {...} }`. Caras: `face: { eyes: 'wide' | 'happy' | 'squint' | 'x' | 'spiral', ... }`. Llama a `person.update(t)` en cada fotograma: mira a cámara, balancea los brazos y parpadea.
4. **Entradas con rebote elástico** (`appear`) y cámara siempre en movimiento.
5. **Subtítulos de 1–2 palabras**, Poppins Bold blanco con borde de tinta, en minúscula y sin puntuación; la palabra clave en amarillo. El director agrupa así (`meta.captionWords: 2`).

## Kit

| Función | Qué hace |
|---|---|
| `person(opts)` | monigote en tarjeta; `.update(t)` |
| `mesh`, `outline`, `mat` | objetos de dibujos con tinta |
| `shadow({ r, opacity })` | sombra de contacto suave |
| `drawStick(ctx, opts)` | el dibujo del monigote en un canvas propio |

## Prohibido

- Sombreado realista, texturas, PBR.
- Objetos sin contorno.
- Colores apagados o grises de fondo.
- Subtítulos largos.

## Ejemplo mínimo

```js
export function build({ THREE, scene, style: S }) {
  S.backdrop(); S.lights(); scene.add(S.ground());
  const pirate = S.person({ color: S.palette.red, stripes: S.palette.cream, pose: 'wave', face: { eyes: 'happy' } });
  pirate.position.set(0, 0, -3); scene.add(pirate);
  return { update(t) { pirate.update(t); } };
}
```

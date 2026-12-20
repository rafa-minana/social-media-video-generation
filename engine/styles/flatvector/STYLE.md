---
name: flatvector
label: Vector plano
description: Explicativo en vector plano. Espacio azul marino y violeta con estrellas que titilan, formas de color plano con un solo lado en sombra de borde duro, planetas iluminados de un lado con media luna oscura y halo suave, y etiquetas en forma de píldora.
bestFor: ciencia, espacio, escalas, biología, "cómo funciona" con autoridad
---

# Vector plano

Ilustración **vectorial plana** llevada a 3D: cada objeto tiene un color plano y una sola zona de sombra con borde duro, como un dibujo vectorial, pero con la cámara y el parallax del motor. Inspirado en la skill `kurzgesagt` (claude-animation-skills, MIT). No usa personajes ni ilustraciones de ningún canal.

**Por qué funciona en Shorts:** se lee al instante, transmite "esto es ciencia" y los colores saturados sobre violeta oscuro destacan en el feed.

## Las 5 reglas

1. **Color plano + una sombra dura**: `style.mesh(geo, color)` usa la dirección de luz fija `style.light` (arriba a la izquierda). Nada de degradados en los objetos; el único degradado es el del cielo.
2. **El fondo es espacio violeta**: `backdrop()` pone el degradado `#0C0830` → `#140C3F` → neblina `#3A1F86` y ~1400 estrellas que titilan con `t`.
3. **Planetas con media luna y halo**: `style.planet({ color, r, ring })`. El halo es la única luz "brillante" permitida.
4. **Etiquetas, no párrafos**: `style.label('JUPITER')`, una píldora amarilla en Poppins 600 que siempre mira a cámara. Una idea por plano.
5. **Movimiento suave con muelle**: `appear` entra con una ligera sobreoscilación; nada a pasos.

## Paleta

| Clave | Hex | Uso |
|---|---|---|
| `space` = `bg` | `#140C3F` | fondo |
| `haze` | `#3A1F86` | neblina, tono de las sombras |
| `orange` = `focus` | `#F08A4B` | lo que importa |
| `yellow` | `#FFC94A` | etiquetas, palabra destacada |
| `blue`, `teal`, `violet`, `sand`, `green`, `cream`, `red` | | el resto |

## Texto

Subtítulos en Poppins 600 blanco, sin borde, con una sombra suave violeta; la palabra destacada en amarillo `#FFC94A`. Título en píldora amarilla.

## Prohibido

- Texturas, contornos negros, PBR.
- Fondo negro puro.
- Personajes de un canal conocido (los pájaros, etc.) o copiar sus ilustraciones.
- Datos sin comprobar: este estilo parece una autoridad, así que un dato mal puesto se nota más.

## Ejemplo mínimo

```js
export function build({ scene, style: S }) {
  S.backdrop();
  const earth = S.planet({ color: S.palette.blue, r: 1.2 }); earth.position.set(0, 2, -6); scene.add(earth);
  const tag = S.label('EARTH'); tag.position.set(0, 3.8, -6); scene.add(tag);
  return { update(t, shot) { S.appear(tag, shot.t, 0.6); } };
}
```

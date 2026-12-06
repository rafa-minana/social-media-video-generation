---
name: riso
label: Papel Riso
description: Diorama de papel recortado impreso en risografía. Cuatro tintas planas, sombreado de 3 pasos, contorno de tinta que hierve, desregistro, grano de papel y animación a pasos.
bestFor: el estilo de la casa; cualquier "what if" en primera persona
---

# Papel Riso

El mundo del vídeo es **un diorama de papel recortado impreso en risografía**: capas de cartulina con grosor, bordes un poco irregulares, tinta de contorno que "hierve" y solo cuatro tintas planas, un poco desalineadas, como en una impresión riso. No es realista ni es el 3D cartoon redondeado de siempre: parece un libro desplegable hecho a mano que se mueve.

**Por qué funciona en Shorts:** entre vídeos realistas o de IA, un fotograma de colores planos y fluorescentes con textura de papel se reconoce al instante, y la imprecisión hecha a mano le da carácter.

## Las 5 reglas

1. **Cuatro tintas y el papel**, nada más (`style.palette`):

   | Tinta | Hex | Clave | Uso |
   |---|---|---|---|
   | Papel | `#F3EBDD` | `paper` | fondo, cielo de día, luces |
   | Azul riso | `#1F4BA8` | `blue` | sombras, noche, espacio, agua |
   | Rosa flúor | `#FF4F9A` | `pink` = `focus` | peligro, calor, lo que importa en el plano |
   | Amarillo | `#FFD23F` | `yellow` | luz, sol, la cifra del plano |
   | Tinta | `#22203A` | `ink` | contornos, texto, siluetas |

   Las mezclas salen de superponer tintas (`blueWash`, `yellowWash`, `violet` = azul + rosa, `orange` = rosa + amarillo, `mud`), nunca de colores nuevos. El rosa es el foco: en cada plano lo lleva **una sola cosa**, la que revela algo.
2. **Sombreado plano de 3 pasos** (`style.mesh`, `MeshToonMaterial`) y **contorno de tinta** grueso en todo lo que tiene volumen. Nada de reflejos, PBR ni degradados suaves.
3. **Desregistro**: la tinta rosa o la azul se desplaza respecto al contorno, como una impresión riso mal alineada: `style.mesh(geo, color, { offset: [0.01, -0.006, 0], offsetColor: palette.blue })`. Fijo dentro de un plano; puede cambiar en cada corte.
4. **Animación a pasos**: los objetos se mueven a 15 fps (`style.motion(t)`) mientras la cámara va fluida a 30 fps, como en stop-motion. Las apariciones son **pop con rebote y estiramiento** (`style.appear`), nunca fundidos.
5. **Papel siempre visible**: `style.backdrop()` pone el grano sobre toda la imagen y el contorno tiembla 12 veces por segundo (lo hace `frame(t)`). El espacio no es negro: es azul riso (`backdrop({ space: true })`) con estrellas amarillas.

## Formas

- Todo es **papel con grosor** (2–5 cm a escala humana): planetas como discos o esferas de pocas caras, terreno en capas de cartulina escalonadas, nubes recortadas planas (`style.cutout`).
- Bordes con un leve temblor: `style.paperBox(w, h, d, seed)` para que nada sea un cubo perfecto.
- Profundidad por **capas** de diorama: primer plano, plano medio y fondo, separados y con el fondo más claro (más papel en la mezcla).
- **Tú** tienes manos recortadas en papel tipo manopla, con contorno de tinta: `style.hands()`.
- El texto que forma parte del mundo (señales, pantallas) va en tinta, en mayúsculas, como un sello de goma.

## Luz y sombras

`style.lights()`: una direccional fuerte desde arriba a un lado y una ambiental suave; el sombreado de 3 pasos hace el resto. Sin mapas de sombra: las sombras de contacto son óvalos planos de tinta azul (`style.shadow(rx, rz)`).

## El kit

| Función | Qué hace |
|---|---|
| `mesh(geo, color, { width, outline:false, offset, offsetColor })` | malla toon de 3 pasos + casco de tinta (+ desregistro) |
| `inked(mesh, opts)` | añade el casco de tinta a una malla existente |
| `cutout(geo, color, border)` | recorte plano de papel con borde de tinta |
| `paperBox(w, h, d, seed, jit)` | caja de cartulina con los vértices un poco movidos |
| `shadow(rx, rz)` | sombra de contacto ovalada |
| `paint(group, color)` | recolorea todas las mallas toon de un grupo |
| `person({ color, seed })`, `hands()` | persona de papel y tu mano |
| `appear(obj, tl, start, dur)`, `motion(t)` | pop a pasos y tiempo a 15 fps |

## Prohibido

- Texturas fotográficas, PBR, reflejos, bloom, partículas brillantes.
- Negro puro de fondo (el espacio es azul riso) o blanco puro (es papel).
- Más de un objeto rosa por plano.
- Fundidos de aparición: todo entra con pop o se desliza como una pieza de papel.
- Copiar la estética de canales conocidos: ni cielos de estudio azules, ni muñecos cartoon brillantes, ni captions blancas de 1–3 palabras.

## Ejemplo mínimo

```js
export function build({ THREE, scene, style: S }) {
  S.backdrop(); S.lights(); scene.add(S.ground());
  const rat = S.mesh(new THREE.IcosahedronGeometry(0.3, 1), S.palette.focus, { offset: [0.01, -0.006, 0] });
  rat.position.set(0, 0.3, -2); rat.add(S.shadow(0.3, 0.2)); scene.add(rat);
  return { update(t, shot) { S.appear(rat, shot.t, 0.4); } };
}
```

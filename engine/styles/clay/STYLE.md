---
name: clay
label: Plastilina en stop-motion
description: Todo es plastilina mate con huellas de dedos y brillo suave de cera, sin contorno de tinta; la animación avanza a 12 imágenes por segundo como un stop-motion real, con un leve parpadeo de luz entre fotos y desenfoque de miniatura arriba y abajo. Usa el mismo reparto, poses, decorados y ambientes de luz que toon.
bestFor: historia y "what if" cercanos y nostálgicos, vida cotidiana de otras épocas, cualquier vídeo de toon que quiera verse hecho a mano
---

# Plastilina en stop-motion

Una maqueta de plastilina fotografiada imagen a imagen. Es **el kit de toon con otro acabado**: las mismas personas, animales, decorados y siete ambientes de luz, pero todo modelado en plastilina. Un `scene.js` escrito para `toon` funciona igual con `clay` (`node render.js videos/<nombre> --style clay`).

**Por qué funciona en Shorts:** la plastilina da nostalgia y se comparte mucho, no cae en el efecto raro de lo casi real, y casi ningún canal de "what if" o de historia la usa. Se reconoce al instante en el feed.

## 5 reglas

1. **Todo es plastilina.** Nada de metal brillante ni cristal realista: el hierro es plastilina gris oscura y el oro, plastilina amarilla con un poco de cera. Los colores siguen siendo los reales del objeto.
2. **Se mueve a saltos.** La imagen avanza a 12 fotos por segundo (`meta.stepFps`), así que el movimiento rápido y suave no existe: los gestos son claros y algo exagerados, y la cámara se mueve despacio (un movimiento rápido de cámara a 12 fps marea). Excepción: los planos de golpe (gancho, caídas, explosiones) llevan `"stepFps": 30` en `shots.json` y ahí la cámara sí puede ir rápida.
3. **Es una miniatura.** El desenfoque de arriba y abajo hace que todo parezca pequeño: el foco va en el centro de la imagen (entre y 0.35 y 0.65), nunca pegado al borde superior o inferior.
4. **Luz de mesa de animación.** Sombras suaves y cálidas; los ambientes de toon (`mood` por plano) siguen funcionando. Los personajes reciben la luz de verdad (no son planos como en toon): en planos oscuros, sube la luz de relleno o usa un farol cerca.
5. **Caras pintadas.** Ojos y boca dibujados sobre la cabeza de plastilina, como en el stop-motion clásico; actúan igual que en toon (`setFace`).

## Título y subtítulos

Sin cajas ni contornos negros. Letra redonda Nunito (licencia OFL, en `fonts/`) en crema con relieve de plastilina:

- **Título**: "WHAT IF" pequeño en coral encima de la pregunta, grande durante el gancho; a los 2,6 s (`meta.titleHold`) se encoge arriba. En los vídeos con bucle (`fadeOut: 0`) vuelve a crecer en el último 0,4 s; con final cerrado se queda pequeño.
- **Contador**: el mismo relieve, sin contorno.
- **Subtítulos**: crema con un contorno fino marrón oscuro y una sombra suave; la palabra resaltada, en amarillo.

## Paleta

La de toon (`palette`): crema, azul, amarillo, rojo, verde, madera y piedra, más el color real de cada objeto. El color de foco es `palette.focus` (rojo) y solo va en lo que de verdad es rojo.

## Cómo se anima

- Igual que toon: `person()`, `poses`, `mixPose`, `walkPose`, `rat()`, `cat()`, `world.*`, `appear()`.
- Los mundos base de What If Stories (pueblo costero, bosque, ciudad) están en `engine/sets/` y se construyen con `mesh(…, { set: true })`, así que salen en plastilina. Milo está en `engine/hero.js`.
- El paso a 12 fps lo hace el motor: `scene.js` no tiene que hacer nada. Subtítulos, contador y voz siguen el reloj real.
- `style.tilt.uAmt` (7 por defecto) cambia la fuerza del desenfoque de miniatura; `style.tilt.uFull` (0 por defecto, hasta 1) lo extiende a toda la imagen para planos de "no ves" (vuelve a ponerlo a 0 en cada fotograma); `style.grade` el color.

## Prohibido

- Movimientos de cámara rápidos o barridos (a 12 fps se ven a tirones).
- Brillos, partículas o reflejos de metal: rompen la plastilina.
- Poner el protagonista en la franja desenfocada (arriba o abajo).

## Ejemplo mínimo

```js
export function build({ THREE, scene, style: S }) {
  S.backdrop({ mood: 'golden' }); S.lights({ shadowSize: 6 });
  scene.add(S.ground({ color: 0x7da35a }));
  const farmer = S.person({ color: '#8a6a44', pose: 'wave', face: { mouth: 'grin' } }); scene.add(farmer);
  return { update(t) { farmer.update(t); } };
}
```

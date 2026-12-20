---
name: mascota
description: Bug, la mascota del canal: una pulga marrón rojiza (engine/mascot.js) que es la culpable de cada "what if" (borra, se come o cambia algo del mundo) y sale en TODOS los vídeos, en el fotograma 0 haciendo la travesura, en el último plano y en cameos pequeños. Úsala siempre que short-film-director escriba un storyboard o un scene.js, cuando la persona hable de "la mascota", "Bug" o "el bicho", o cuando haya que colocarla, animarla o cambiar su diseño.
---

# mascota: Bug, la pulga del canal

Bug es la firma del canal y **el culpable de cada vídeo**: una pulga traviesa que borra, se come, encoge o cambia una cosa del mundo, y tú sufres las consecuencias. El espectador lo busca en cada vídeo y sabe que, si algo va mal, ha sido Bug. En los vídeos de costumbres no borra nada: te mete en la costumbre cambiando una cosa tuya por la de allí. Nació como la pulga que trae la peste en `videos/black-death-never`.

**Carácter:** travieso, no malvado. Nunca hace daño de verdad a nadie; disfruta del caos y pone cara de inocente cuando lo pillan.

## Diseño (no lo cambies sin que la persona lo pida)

- **Forma:** cuerpo de alubia marrón rojizo, con la grupa alta, tres bandas de segmento y la tripa más clara. Cabeza grande y redonda delante (la mitad del personaje: es la que actúa), con dos antenas con bolita y tres pelillos en la coronilla. Seis patas: las traseras grandes y en zeta (las de saltar).
- **Cara de dibujo (la primera versión, la que eligió la persona):** ojos grandes blancos con pupila y brillo, cejas, boca y coloretes suaves. Las cejas y la boca hacen las caras. Una versión con cara de insecto (ojos negros, sin cejas) se probó y se descartó.
- **Colores reales de pulga:** marrón rojizo (`#7a3a1e`), cabeza `#8a4424`, patas marrón oscuro. No se pinta del color de foco del estilo.
- **Tamaño adaptado a cada vídeo, siempre tirando a pequeño.** La escala se elige según el plano y el tema, para que se lea sin dominar:
  - En un primer plano macro (cámara a un palmo del suelo): `scale` ~0.1 (≈10 cm), nunca más de 0.12.
  - En un cameo de fondo: lo justo para que se vea la cara (0.1–0.3 según la distancia), en una esquina del plano y sin tapar al protagonista.
  - En vídeos de escala grande (espacio, ciudades) sigue siendo pequeño en el plano: un detalle que el espectador encuentra.
- Hoja de diseño: `videos/mascot-sheet` (`node render.js videos/mascot-sheet --at 1,7.3,12`).

## Cómo se usa

```js
import { makeBug, hopArc } from '/engine/mascot.js';
const bug = makeBug({ style: S }); bug.scale.setScalar(0.1); scene.add(bug);
// cada fotograma, puro en t (después de colocarlo):
bug.bug.update(t, { face: 'grin', hop: k, crouch: 0..1, wave: 0..1, look: [x, y], seed: 0 });
bug.position.y = suelo + hopArc(k, alto);   // la altura del salto la pone la escena
```

- Funciona en cualquier estilo: sus piezas salen de `style.mesh` (contorno en toon, plastilina en clay…). La cara es una textura propia.
- **Caras:** `happy`, `grin`, `smug`, `wow`, `scared`, `sad`, `angry`, `wink`. Parpadea solo; `seed` desfasa el parpadeo entre copias.
- **Cuerpo:**
  - `hop` (0–1): fase del salto; se agacha al despegar y estira las patas en el aire.
  - `crouch`: se prepara para saltar.
  - `wave`: saluda con la pata delantera.
  - `look`: gira la cabeza.
- El origen está en sus pies y mira hacia +z. Para que mire a cámara: `obj.rotation.y = Math.atan2(camX - x, camZ - z)`.

## Dónde sale en cada vídeo (obligatorio)

1. **Fotograma 0: Bug haciendo la travesura** que dice el guion (`bug` en `GUION.md`): mordiendo, empujando o tirando de la cosa, que ya se rompe, encoge o desaparece. Pequeño pero legible, en la zona del foco.
2. **Cuando la voz lo nombra** ("Blame Bug."), un plano corto en el que se le ve claro: con la tripa llena, sonriendo, con la prueba en las patas.
3. **Último plano:** Bug, a punto de repetirlo (mirando la siguiente cosa), vuelve a la misma pose y sitio que en el fotograma 0, así que cierra también el bucle (misma cara, `crouch` que sube hasta el valor del fotograma 0).
4. **Dos o tres cameos en el medio:**
   - Pequeño, en segundo plano, mirando cómo sufres lo que ha hecho: se ríe cuando tu apaño sale mal, silba cuando lo buscas, se esconde tras un objeto.
   - Fuera de la franja de subtítulos y de la del título.
   - Reacciona a lo que pasa (guiño cuando el chiste lo pide, cara de inocente cuando lo pillan).
   - Los cameos sirven también de unión entre escenas (`short-film-director`, 3c).

En el storyboard (`short-film-director`, paso 3), cada plano donde sale lo dice en una línea: `- Bug: dónde, tamaño, cara`. Antes del render completo, comprueba con `--at` el fotograma 0, el último y cada cameo.

## Prohibido

- Hacerlo grande o protagonista de un plano que no lo pide.
- Añadirle manos, ropa u otros rasgos que no están en el diseño.
- Cambiar su forma o su color por estilo o por vídeo.

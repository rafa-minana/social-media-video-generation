---
name: mascota
description: Los dos personajes fijos del canal - Milo, el niño de ~11 años que protagoniza y narra cada "What If Story" en primera persona (engine/hero.js), y Bug, la pulga marrón rojiza que vive en su capucha y le ayuda en el clímax con un gesto diminuto (engine/mascot.js). Los dos salen en TODOS los vídeos con el mismo diseño. Úsala siempre que short-film-director escriba un storyboard o un scene.js, cuando la persona hable de "Milo", "el protagonista", "la mascota", "Bug" o "el bicho", o cuando haya que colocarlos, animarlos o cambiar su diseño.
---

# mascota: Milo y Bug

**En los consejos absurdos** (`formato: consejos absurdos`) Milo no sale. Bug es el mal consejero: pequeño, en casi todos los planos, metiendo la pata, y la voz no lo nombra.

**En Modo Japón** (`modo: japon`, la serie actual) Milo no narra ni protagoniza. Bug sale en todos los tramos con su diseño de siempre, pequeño, liándola con el objeto del vídeo, y la voz no lo nombra. Lo de abajo sobre dónde sale cada uno vale para What If Stories.

Los dos personajes son la firma del canal: el espectador vuelve por ellos. **Milo** protagoniza y narra; **Bug** le acompaña. En cada vídeo cambia el mundo, nunca ellos.

## Milo, el protagonista

Un niño de ~11 años que vive en un mundo distinto en cada vídeo y lo cuenta en primera persona ("My name is Milo."). Siempre se llama Milo y siempre es el mismo.

**Carácter:** curioso, algo torpe, buena gente. En cada mundo le toca la peor versión de la regla y se burlan de él por eso; no se enfada, se avergüenza. En el clímax entiende algo que los demás no ven y su debilidad salva a todos. Nunca presume después.

### Diseño (no lo cambies sin que la persona lo pida)

- **Plastilina** (`clay`), proporciones de niño de dibujo: cabeza grande (~1/4 de la altura), cuerpo corto, piernas finas.
- **Sudadera amarilla con capucha** (`#f2c14e`), con la capucha bajada por defecto: es donde vive Bug. Si la historia pide capucha subida (esconderse, frío, lluvia), usa **solo** `milo.milo.setHood(k)` (0 bajada, 1 subida; entre medias sube desde la nuca): enmarca la cara con un borde grueso, quita la bolsa de la espalda y el remolino, y Bug sigue en el hombro. Nunca hagas otra capucha a mano: un casquete esférico por encima de la cabeza queda como un casco y deja el bulto de la capucha bajada en la espalda (glow-mood, primera versión). Pantalón azul vaquero, **zapatillas rojas**.
- **Pelo castaño despeinado** con un remolino de punta en la coronilla; piel cálida; ojos grandes con brillo y cejas que hacen las caras, como Bug.
- El mundo puede añadirle **un accesorio de ese mundo** (las botas de hierro, una cuerda en la cintura) encima de su ropa, nunca en lugar de ella. El accesorio suele ser la columna del vídeo.
- Altura en escena: ~1,35 m. La cámara de Milo (primera persona) va a ~1,3 m.

### Cómo se usa

`engine/hero.js`, con el mismo contrato que `mascot.js`. Hoja de diseño: `node render.js videos/milo-sheet --at 0.5,4.5,10.5,18.5` (vueltas, 6 caras, hablar, 7 gestos y Bug en el hombro; `videos/` no está en git, así que la hoja solo existe en la copia donde se creó).

```js
import { makeMilo } from '/engine/hero.js';
const milo = makeMilo({ style: S }); scene.add(milo);      // ~1,35 m, origen en los pies, mira hacia +z
// cada fotograma, puro en t (todas las cantidades van de 0 a 1):
milo.milo.update(t, { face: 'determined', look: [x, y], talk, walk, run, climb, point, wave, armsUp, crouch, lean, seed: 0 });
milo.milo.hood.add(bug);                                   // Bug sobre el hombro derecho, junto a la capucha
milo.milo.setHood(1);                                      // capucha subida (pieza probada en glow-mood P63–P81); setHood(0) al cambiar de plano
```

- **Caras:** `happy`, `sad`, `scared`, `determined`, `wow`, `embarrassed`. Parpadea solo (nunca en t = 0, que es la miniatura).
- **Cuerpo:** `walk` y `run` andan o corren en el sitio con el ciclo sacado de `t` (la escena mueve `milo.position`); `climb` trepa con brazos arriba alternos; `point` señala con la mano derecha; `wave` saluda; `armsUp` levanta los dos brazos; `crouch` se agacha; `lean` inclina el tronco; `talk` mueve la boca a ritmo de sílabas; `look` gira la cabeza y los ojos (`[0, 1]` mira abajo).
- **Piezas sueltas** para poses a medida: `milo.milo.arms.l/r` (`sh`, `el`, `hand`), `legs.l/r` (`hp`, `kn`, `ft`), `head`, `neck`, `torso`, `hips`, `hands`. Si se tocan, se tocan después de `update()` en el mismo fotograma.

### Dónde sale en cada vídeo

1. **Desde el tiempo 5** ("My name is Milo.") en casi todos los planos de la historia. Antes no sale, salvo de espaldas o muy pequeño.
2. **Primeros planos de su cara** en: la burla, la frase del mentor, el momento en que entiende y el final.
3. **Cámara de Milo** (primera persona, con sus manos) en la catástrofe y el clímax.
4. **El último plano** repite un encuadre suyo del tiempo 5, con lo que ha cambiado a la vista.

### Voz

Una sola voz de niño en ElevenLabs, la misma en todos los vídeos. Cuando la persona la elija, apunta aquí su nombre y su ID: `Voz de Milo: <pendiente>`.

## Bug, el compañero

Una pulga marrón rojiza que **vive en la capucha de Milo** y va casi siempre asomada sobre su hombro derecho. Sale en todos los vídeos, nunca habla y nunca resuelve la historia: en el clímax hace un gesto diminuto que ayuda (morder un nudo, tocar una campana, picar a alguien para despertarlo). El espectador lo busca en cada plano. Nació como la pulga que trae la peste en `videos/black-death-never` y fue el culpable de cada what if en el formato anterior.

**Carácter:** travieso, no malvado. Reacciona a todo lo que le pasa a Milo: se asusta, se esconde, se ríe de los que se burlan, pone cara de orgullo al final.

### Diseño (no lo cambies sin que la persona lo pida)

- **Forma:** cuerpo de alubia marrón rojizo, con la grupa alta, tres bandas de segmento y la tripa más clara. Cabeza grande y redonda delante (la mitad del personaje: es la que actúa), con dos antenas con bolita y tres pelillos en la coronilla. Seis patas: las traseras grandes y en zeta (las de saltar).
- **Cara de dibujo:** ojos grandes blancos con pupila y brillo, cejas, boca y coloretes suaves. Las cejas y la boca hacen las caras.
- **Colores reales de pulga:** marrón rojizo (`#7a3a1e`), cabeza `#8a4424`, patas marrón oscuro. No se pinta del color de foco del estilo.
- **Siempre pequeño:**
  - Sobre el hombro de Milo: `scale` 0.08 (del tamaño de su puño), en `milo.milo.hood`.
  - En un macro (cámara a un palmo): `scale` ~0.1 (≈10 cm), nunca más de 0.12.
- Hoja de diseño: `videos/mascot-sheet` (`node render.js videos/mascot-sheet --at 1,7.3,12`), si está en esta copia del repo.

### Cómo se usa

```js
import { makeBug, hopArc } from '/engine/mascot.js';
const bug = makeBug({ style: S }); bug.scale.setScalar(0.1);
milo.milo.hood.add(bug);                 // sobre el hombro de Milo; o scene.add(bug) en un macro
// cada fotograma, puro en t:
bug.bug.update(t, { face: 'scared', hop: k, crouch: 0..1, wave: 0..1, look: [x, y], seed: 0 });
bug.position.y = suelo + hopArc(k, alto);   // solo fuera del hombro
```

- Funciona en cualquier estilo: sus piezas salen de `style.mesh`. La cara es una textura propia.
- **Caras:** `happy`, `grin`, `smug`, `wow`, `scared`, `sad`, `angry`, `wink`. Parpadea solo; `seed` desfasa el parpadeo entre copias.
- **Cuerpo:** `hop` (0–1, fase del salto), `crouch` (se prepara para saltar), `wave` (saluda con la pata delantera), `look` (gira la cabeza).
- El origen está en sus pies y mira hacia +z. Para que mire a cámara: `obj.rotation.y = Math.atan2(camX - x, camZ - z)`.

### Dónde sale en cada vídeo (obligatorio)

1. **Sobre el hombro de Milo** en cada plano de Milo, reaccionando con su cara a lo que pasa.
2. **Cuando la voz lo presenta** ("This is Bug. Bug lives in my hood."), un macro suyo asomando de la capucha.
3. **2–3 macros cómicos** en el medio: se ríe de los que se burlan de Milo, se esconde en la catástrofe, se tapa los ojos.
4. **Su gesto en el clímax** (`bug` en la cabecera de `GUION.md`): un macro claro, con `stepFps: 30`, en el momento justo.
5. **Último plano**: sobre su hombro, con cara de orgullo (`smug` o `wink`).

En el storyboard (`short-film-director`, paso 3), cada plano donde sale lo dice en una línea: `- Bug: dónde, tamaño, cara`. Antes del render completo, comprueba con `--at` el plano de su presentación, su gesto del clímax y el último plano.

## Prohibido

- Cambiar el diseño, la ropa o los colores de Milo o de Bug por estilo o por vídeo (el accesorio del mundo va encima).
- Que Bug hable, que se haga grande o que resuelva la historia.
- Que Milo presuma, dé lecciones o hable a cámara fuera de la narración.
- Añadir a Bug manos, ropa u otros rasgos que no están en su diseño.

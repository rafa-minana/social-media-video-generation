# Estilo de la casa: "Papel Riso"

El mundo del vídeo es **un diorama de papel recortado impreso en risografía**: capas de cartulina con grosor, bordes un poco irregulares, tinta de contorno que "hierve" y solo cuatro tintas planas, ligeramente desalineadas como en una impresión riso. No es realista ni es el 3D cartoon redondeado de siempre: parece un libro desplegable hecho a mano que se mueve.

Por qué funciona en Shorts: entre vídeos realistas o de IA, un fotograma de colores planos y fluorescentes con textura de papel se reconoce al instante, y la imprecisión hecha a mano le da carácter.

## Las 5 reglas

1. **Cuatro tintas y el papel**, nada más:

   | Tinta | Hex | Uso |
   |---|---|---|
   | Papel | `#F3EBDD` | fondo, cielo de día, luces |
   | Azul riso | `#1F4BA8` | sombras, noche, espacio, agua |
   | Rosa flúor | `#FF4F9A` | peligro, calor, lo que importa en el plano |
   | Amarillo | `#FFD23F` | luz, sol, la cifra del plano |
   | Tinta | `#22203A` | contornos, texto, siluetas |

   Las mezclas salen de superponer tintas (rosa + amarillo = naranja; azul + rosa = violeta), nunca de colores nuevos. El rosa es el foco: en cada plano lo lleva **una sola cosa**, la que revela algo.

2. **Sombreado plano de 3 pasos** (`MeshToonMaterial`) y **contorno de tinta** grueso en todo lo que tiene volumen. Nada de reflejos, PBR ni degradados suaves.

3. **Desregistro**: la tinta rosa o la azul se desplaza 4–8 px respecto al contorno, como una impresión riso mal alineada. Fijo dentro de un plano; puede cambiar en cada corte.

4. **Animación a pasos (on twos)**: los objetos se mueven a 15 fps (`tq = Math.floor(t * 15) / 15`) mientras la cámara va fluida a 30 fps. Da el tacto de stop-motion. Las apariciones son **pop con rebote y estiramiento** (squash & stretch), nunca fundidos.

5. **Papel siempre visible**: grano de papel sobre toda la imagen y contornos que tiemblan un poco a 12 fps ("boil"). El espacio no es negro: es azul riso con estrellas en semitono amarillo.

## Formas

- Todo es **papel con grosor** (2–5 cm a escala humana): planetas como discos o esferas facetadas de pocas caras, terreno en capas de cartulina escalonadas, nubes recortadas planas.
- Bordes con un leve temblor: vértices desplazados con `rng` de `engine/kit.js` (semilla fija por objeto) para que nada sea un cubo o una esfera perfecta.
- Profundidad por **capas** de diorama: primer plano, plano medio y fondo, separados y con el fondo más claro (más papel en la mezcla).
- **Tú** (la primera persona) tienes manos y botas recortadas en papel, simplificadas tipo manopla, con contorno de tinta.
- El texto que forma parte del mundo (señales, pantallas) va en tinta, en mayúsculas, como sello de goma.

## Recetas Three.js (todas deterministas)

Gradiente de 3 pasos para el sombreado:

```js
const steps = new Uint8Array([90, 170, 255]);
const gradientMap = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
gradientMap.needsUpdate = true;
const toon = color => new THREE.MeshToonMaterial({ color, gradientMap });
```

Contorno de tinta (casco invertido) y desregistro:

```js
function inked(mesh, { width = 0.03, ink = 0x22203a, offset = null, offsetColor = 0xff4f9a } = {}) {
  const hull = mat => {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { color: { value: new THREE.Color(mat) }, width: { value: width } },
      vertexShader: 'uniform float width; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * width, 1.); }',
      fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.); }',
    });
    return new THREE.Mesh(mesh.geometry, m);
  };
  mesh.add(hull(ink));
  if (offset) { const o = hull(offsetColor); o.position.set(...offset); mesh.add(o); } // desregistro
  return mesh;
}
```

Grano de papel y "boil" en un plano pegado a la cámara (el motor es dueño del renderer, así que nada de post-procesado: esto es un objeto más de la escena):

```js
const grain = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { seed: { value: 0 } },
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform float seed; varying vec2 uv0;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
      void main(){ float n = h(floor(uv0 * vec2(540., 960.))); gl_FragColor = vec4(vec3(0.13, 0.12, 0.23), n * 0.09); }`,
  }),
);
grain.frustumCulled = false; grain.renderOrder = 999;
scene.add(grain);
// en update(t): grain.material.uniforms.seed.value = Math.floor(t * 12); // cambia 12 veces por segundo, solo depende de t
```

Pop con rebote, a pasos:

```js
const on2s = t => Math.floor(t * 15) / 15;
const backOut = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
function pop(obj, tLocal, start, dur = 0.3) {
  const k = Math.min(1, Math.max(0, (on2s(tLocal) - start) / dur));
  const s = backOut(k);
  obj.scale.set(s * (1 + 0.15 * (1 - k)), s * (1 - 0.15 * (1 - k)), s); // estira y asienta
  obj.visible = k > 0;
}
```

Luz: una direccional fuerte desde arriba a un lado y una ambiental suave; el sombreado de 3 pasos hace el resto. Sin mapas de sombra: las sombras de contacto son óvalos planos de tinta azul con opacidad 0,35 bajo cada objeto.

## Prohibido en este estilo

- Texturas fotográficas, PBR, reflejos, bloom, partículas brillantes.
- Negro puro en el fondo (el espacio es azul riso) o blanco puro (es papel).
- Más de un objeto rosa por plano.
- Fundidos de aparición: todo entra con pop o se desliza como una pieza de papel.
- Copiar la estética de canales conocidos: ni cielos de estudio azules, ni muñecos cartoon brillantes, ni captions blancas de 1–3 palabras.

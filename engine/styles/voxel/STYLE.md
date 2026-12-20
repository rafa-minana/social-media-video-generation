---
name: voxel
label: Vóxel (bloques)
description: Un mundo hecho de bloques con texturas de 16 px dibujadas por código y píxel duro, cielo azul claro con nubes de bloque, sol con sombras suaves y cosas que se construyen solas bloque a bloque (caen, se aplastan y asientan).
bestFor: construcción, escala, "cuántos bloques hacen falta", procesos paso a paso
---

# Vóxel (bloques)

Todo está hecho de **cubos con texturas pixeladas**. El momento estrella es ver algo **construirse bloque a bloque**: cada bloque cae girando, se aplasta un poco al tocar y se asienta. Texturas y animación portadas de `minecraft` (claude-animation-skills, MIT), sin copiar personajes ni objetos de ningún juego.

**Por qué funciona en Shorts:** los bloques hacen visible la cantidad y la escala, y la construcción es hipnótica.

## Las 5 reglas

1. **Todo es bloque**: `style.mesh(geo, color)` convierte cualquier geometría en bloques de 0,2 m (`{ cell }` para cambiarlo); las esferas, conos y cilindros salen escalonados.
2. **Texturas de 16 px con píxel duro**: tipos `grass`, `dirt`, `stone`, `planks`, `roof`, `log`, `leaves`, `glass` (`style.mat('stone')`), o cualquier color con un moteado neutro (`style.mat(0x4b7bea)`).
3. **Se construye, no aparece**: `style.blocks([{ x, y, z, type, t0 }], { size })` hace caer cada bloque en su `t0`; `group.update(tPlano)` en cada fotograma. `style.appear(obj, ...)` hace lo mismo con un objeto entero.
4. **Cielo claro y sol**: `backdrop()` pone el degradado azul y las nubes de bloque; `lights({ target, shadowSize })`, el sol con sombras suaves.
5. **Escala clara**: 1 bloque = `size` metros (0,5 por defecto). Mantén la misma escala en todo el vídeo.

## Kit

| Función | Qué hace |
|---|---|
| `blocks(list, { size, drop, height })` | bloques que se construyen; `.update(t)` |
| `terrain({ r, seed, levels, scale, size })` | colinas en terrazas de hierba y tierra; `.heightAt(i, j)` |
| `tree({ x, z, base, h, size })` | un roble de bloques |
| `instanced(material, cells, { size })` | muchos bloques estáticos en una sola malla |
| `person()`, `hands()` | persona de bloques genérica y tu brazo |
| `textures.makeTex((x, y) => [r, g, b, a])` | una textura de 16×16 propia |

## Paleta

`bg` `#B9D3F8` (horizonte), `focus` `#D1202C`, `light` `#FFD66E`, `grass` `#65A443`, `dirt` `#866043`, `stone` `#8B8B8B`, `wood` `#B48C56`.

## Prohibido

- Superficies lisas o redondas.
- Texturas suavizadas.
- Personajes o bloques reconocibles de un juego concreto (la persona es genérica a propósito).
- Bloques que aparecen con fundido.

## Ejemplo mínimo

```js
export function build({ scene, style: S }) {
  S.backdrop(); S.lights(); scene.add(S.ground());
  const wall = S.blocks(Array.from({ length: 30 }, (_, i) => ({ x: i % 10, y: Math.floor(i / 10), z: 0, type: 'stone', t0: 0.5 + i * 0.06 })));
  wall.position.set(-2.5, 0, -4); scene.add(wall);
  return { update(t, shot) { wall.update(shot.t); } };
}
```

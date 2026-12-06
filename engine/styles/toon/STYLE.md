---
name: toon
label: Toon en decorados iluminados
description: Personas planas de dibujos (cabeza blanca redonda, cara dibujada, cuerpo de huevo, extremidades de palo y tinta negra gruesa) actuando en decorados 3D con luz de verdad, cielo pintado y siete ambientes (día, hora dorada, atardecer, noche, tormenta, interior, oscuro).
bestFor: historia, oficios antiguos, experimentos, "por qué la gente hacía X", cualquier cosa con personas y lugares
---

# Toon en decorados iluminados

Los personajes son **dibujos planos** y el mundo es **un decorado 3D iluminado como en cine**. El contraste es lo que hace el estilo: el reparto se lee siempre como 2D (sus colores no cambian con la luz) mientras el decorado tiene sombras, niebla y un cielo con nubes que cambia con el ambiente del plano.

**Por qué funciona en Shorts:** caras que actúan y se leen a un vistazo en el móvil, y una luz cuidada que da sensación de micro-documental. Código portado de `ricks-clips` (claude-animation-skills, MIT).

## Las 5 reglas

1. **El reparto es plano y con tinta**: cabeza blanca `#FBFAF6`, cara dibujada, contorno negro `#14100E` de grosor casi constante en pantalla. Sus colores se quedan entre el 72 % y el 100 % de su tono, haga la luz lo que haga (`shot.charLight: [lo, hi]` para cambiarlo en un plano).
2. **El decorado tiene luz de verdad**: sol con sombras suaves, luz de relleno del cielo, niebla y una luz ambiental hecha con el propio cielo. Los decorados usan `mesh(geo, color, { set: true })` (iluminados, con sombra); los objetos de dibujos, `mesh(geo, color)` (toon con tinta).
3. **Un ambiente por bloque de la historia**: cambia el ambiente entre bloques (cálido en el gancho → oscuro en el problema → rayo de luz fría → tormenta → cálido en la revelación). En `shots.json` pon `"mood": "golden"` en el plano; el estilo lo aplica en cada fotograma. Ambientes: `day`, `golden`, `sunset`, `night`, `storm`, `interior`, `dark`.
4. **Las caras actúan**: `person({ pose, face, talking })`. Parpadean solas (nunca en el fotograma 0) y hablan si `talking: true`. Poses: `stand`, `hips`, `wave`, `point`, `shrug`, `armsUp`, `think`, `pull`, `scared`, `stamp`, `pet`; mézclalas con `mixPose(a, b, k)` o camina con `walkPose(fase)`.
5. **Etalonaje suave y nada más**: un poco de contraste, saturación y viñeta (`style.grade.uVig/uSat/uCon/uTint`). Sin bloom ni desenfoque de adorno.

## Paleta

| Clave | Hex | Uso |
|---|---|---|
| `white` | `#FBFAF6` | cabezas, cosas que deben leerse siempre |
| `ink` | `#14100E` | contornos, extremidades, ojos |
| `blue` | `#3B6FB6` | ropa por defecto |
| `red` = `focus` | `#D2483C` | lo que importa en el plano |
| `yellow` | `#F2C14E` | luz, cifra |
| `wood`, `stone`, `cream`, `green`, `plum` | | decorados |

## Decorados y extras (`style.world`, `style.characters`)

- Texturas por código: `world.planks()`, `world.brick()`, `world.stone()`, `world.wallpaper()`, `world.canvasCloth()`; `world.tex(t, rx, ry)` para repetirlas.
- Piezas: `world.box`, `world.floor`, `world.barrel`, `world.crate`, `world.sack`, `world.ropeCoil`, `world.rope`, `world.lantern` (luz cálida real), `world.beam` (rayo de luz), `world.dust`, `world.rain`, `world.room` (habitación vista desde dentro), `world.grass` (hierba con viento: `.update(t)`), `world.pebbles`, `world.burst` (billetes, confeti o escombros lanzados al aire: `.update(t)`).
- Animales: `style.cat()`, `style.rat()`.
- `style.mood('night')` cambia el ambiente a mano (si no, manda `shot.mood` o el de `backdrop`).

## Prohibido

- Personajes realistas o con PBR; caras sin contorno.
- Bloom, desenfoque de adorno, partículas brillantes sin motivo.
- El mismo ambiente en todo el vídeo.
- Copiar personajes, lugares o chistes de un canal concreto: el look es un género, el reparto se inventa cada vez.

## Ejemplo mínimo

```js
export function build({ THREE, scene, style: S }) {
  S.backdrop({ mood: 'golden' }); S.lights({ shadowSize: 6 });
  scene.add(S.ground({ texture: S.world.planks() }));
  const sailor = S.person({ color: S.palette.blue, pose: 'point', talking: true, seed: 2 });
  scene.add(sailor);
  const crate = S.world.crate(0.6); crate.position.set(1, 0.3, -1); scene.add(crate);
  return { update(t) { sailor.update(t); } };
}
```

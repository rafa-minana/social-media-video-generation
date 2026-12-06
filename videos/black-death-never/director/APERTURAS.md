# What If the Black Death Never Happened? — Lo único y dos aperturas

La narración es exactamente la de `GUION.md` / `VOZ.txt` (inglés). Las notas de tono no se dicen ni salen en subtítulos.

## Lo único

**La peste negra, el peor desastre de Europa, pudo ser lo que acabó con tu servidumbre: sin ella, quizá seguirías atado a la tierra de un señor.**

**Lo que recordará, en sus palabras:** "Sin la peste negra yo sería un siervo." / "La peste subió los sueldos."

**La columna (tú eres el protagonista):** una sola moneda en tu mano de papel.
- Gancho: la rata pasa de largo por tu puerta; en tu mano, la moneda se dobla en un grillete rosa.
- Planteamiento: el mapa de Europa se queda sin peste; la factura se desenrolla.
- Cuerpo: la misma moneda, sola en tu palma (año 10), no se multiplica en tu línea temporal (año 50), mientras en la historia real se apila.
- Giro: la moneda se convierte en reloj de fichar ↔ grillete.
- Bucle: vuelves al umbral con la moneda en la mano; la rata vuelve a asomar por la esquina.

**El bucle:** el último plano es un pull desde el giro hasta el umbral de tu casa, mismo encuadre que el fotograma 0 (cámara en `[0, 1.6, 0]` mirando al callejón), con la rata ya entrando en plano: el fotograma 0 continúa ese movimiento. El contador `YEAR {v}` solo se ve en el cuerpo (0:08–0:42): entra con pop en "Year one" y sale con pop antes del giro, así que en la unión no hay contador que saltar.

## Hechos aparte de decisiones creativas

| Dato que se dice | Tipo | Fuente |
|---|---|---|
| La peste negra (1347–1351) mató entre un tercio y la mitad de Europa | observación | estimaciones demográficas con horquilla amplia (Benedictow llega a ~60 %; otras más bajas) |
| Los siervos no podían irse sin permiso y trabajaban parte de la semana para el señor | observación | régimen señorial en Europa occidental (villeins ingleses); variaba por región |
| Hacia 1300 Europa tenía más bocas que tierra | debate | tesis de la crisis malthusiana; Gran Hambruna de 1315–17 |
| Tras la peste subieron los salarios | observación | series de salarios reales en Inglaterra; Estatuto de Trabajadores (1351) intentó frenarlos |
| La mano de obra cara empujó hacia máquinas o la imprenta | hipótesis | argumentada por historiadores como David Herlihy |
| Sin peste, no hay salario por horas | hipótesis | contrafactual; en Europa del Este la servidumbre se endureció tras la peste ("segunda servidumbre") |

**Decisiones creativas (nunca se presentan como dato):** la rata como símbolo de la peste (la transmisión exacta por ratas y pulgas sigue en debate), la moneda-grillete, el reloj de fichar, el castillo, los años "1, 10, 50, 150" como marcas narrativas, no fechas.

## Apertura A — en plena acción (recomendada)

*Recomendada porque la rata se reconoce como "peste" en un fotograma, sin sonido.*

- **Fotograma 0:** primera persona en el umbral de una casa medieval de papel; callejón de cartulina en azul riso y papel; una rata recortada en tinta, a media zancada y ya a mitad del callejón, corriendo hacia ti. En tu mano, abajo a la derecha, una moneda amarilla. La cámara ya está a mitad de un push hacia el callejón.
- **Cámara y acción:**
  - 0,0 s: push rápido hacia la rata, que corre hacia la puerta (on twos).
  - 0,8 s: la rata gira en seco y desaparece por la esquina (cambio 1, sobre "lose").
  - 1,1 s: corte duro a tu mano: la moneda se dobla con pop y rebote hasta ser un grillete **rosa flúor** (cambio 2, sobre "plague"). Ease out hasta los 2 s, el grillete queda en el foco (x 0.5, y 0.5).
- **Voz:** "What would you lose without the plague?"
- **Rótulo:** ninguno (el título va fuera del vídeo en Shorts; el gancho lo hace la voz).
- **Cómo cierra el bucle:** el último plano retrocede hasta el umbral con la moneda en la mano y la rata asomando por la esquina: es el fotograma 0.
- **Por qué para el scroll:** una rata corriendo directa a ti es una amenaza instantánea, y que pase de largo es la trampa.

## Apertura B — el objeto es la explicación

- **Fotograma 0:** primerísimo plano de una moneda amarilla girando de canto sobre una mesa de madera de papel; ya está girando, con su sombra azul.
- **Cámara y acción:**
  - 0,0 s: la moneda gira, la cámara hace push hacia ella.
  - 0,7 s: sobre "lose", la moneda cae plana y salta con pop convertida en grillete **rosa** que se cierra sobre tu muñeca (cambio 1).
  - 1,3 s: pull rápido que revela que estás en un campo embarrado con un arado delante (cambio 2), ease out hacia los 2 s.
- **Voz:** "What would you lose without the plague?"
- **Rótulo:** ninguno.
- **Cómo cierra el bucle:** el último plano hace push hacia una moneda que vuelve a girar sobre la mesa.
- **Por qué para el scroll:** la transformación de dinero en cadena se entiende sin sonido y plantea la pregunta del vídeo.

## Voz para ElevenLabs

Modelo **Eleven v3**, estabilidad **Natural**, velocidad **1.1**. Copia el bloque tal cual.

```text
[curious, quick] What would you lose without the plague?

[mischievously] No Black Death. Nobody dies. Short answer? Your freedom. Maybe your paycheck. [short pause] Sounds backwards. Here's the bill.

[quick] Year one. You're a serf. You can't leave without your lord's say-so. Part of every week, you plow HIS fields for free. Mud to the ankles.

[curious] Year ten. Europe is packed. Too many mouths, not enough land. [quickly] Workers are cheap, so your pay stays flat. [leaning in] Why would your lord pay more?

[serious] Year fifty. In the real timeline, the plague killed a third of Europe... maybe HALF. Survivors got leverage. Wages climbed. [short pause] In yours? [rushed] Your grandkids plow the same mud for the same lord.

[excited] But wait. Year one-fifty. Some historians think pricey workers pushed Europe toward machines... maybe even the PRINTING press. Without the plague, that push could come late.

[long pause] [slower, grave] So the deadliest pandemic Europe ever saw might be why you're paid by the hour, not OWNED by a lord. [sarcastic] Grim trade. Pick your timeline below.

[quietly, building] Historians still fight over it today, which leaves history's strangest question hanging:
```

Guarda el audio en `videos/black-death-never/vo/voz.mp3`. No dejes silencio al final del archivo: la última frase tiene que enlazar con la primera.

# Storyboard — What If the Black Death Never Happened?

Apertura elegida: **A, en plena acción**. Primera persona a 1,6 m. Estilo Papel Riso (papel `#F3EBDD`, azul `#1F4BA8`, rosa `#FF4F9A`, amarillo `#FFD23F`, tinta `#22203A`). Un solo objeto rosa por plano.
Tiempos sobre la voz final `vo/voz.mp3` (ElevenLabs, pausas acortadas, ×1,08, 60,4 s). `shots.json`, `captions.json` y `script.json` los genera `director/build-timing.mjs`; los tramos de voz salen de `silencedetect` y las palabras se afinan con whisper (`node director/build-timing.mjs whisper.json`).

Los planos P04 y P05 del borrador pasan a ser P04 (precio) y P05 (factura), así que desde aquí la numeración de `shots.json` va un plano por delante de los encabezados de abajo (P05 aquí = P06 en `shots.json`, …, P22 aquí = P23).

| shots.json | inicio | voz |
|---|---|---|
| P01-rata | 0:00.0 | What would you lose |
| P02-grillete | 0:00.6 | without the plague? |
| P03-mapa-sin-peste | 0:01.8 | No Black Death. Nobody dies. |
| P04-el-precio | 0:04.1 | Short answer? … paycheck. |
| P05-la-factura | 0:07.5 | Sounds backwards. Here's the bill. |
| P06-siervo | 0:09.9 | Year one. You're a serf. |
| P07-barrera | 0:11.6 | You can't leave… |
| P08-semana | 0:13.8 | Part of every week… |
| P09-barro | 0:16.8 | Mud to the ankles. |
| P10-aldea-llena | 0:18.2 | Year ten. Europe is packed. |
| P11-franjas | 0:20.3 | Too many mouths… |
| P12-una-moneda | 0:22.5 | Workers are cheap… |
| P13-ventana | 0:25.1 | Why would your lord pay more? (re-gancho) |
| P14-un-tercio | 0:26.8 | Year fifty… maybe half. |
| P15-sueldos | 0:31.6 | Survivors got leverage. Wages climbed. |
| P16-tus-nietos | 0:34.4 | In yours? … same lord. |
| P17-but-wait | 0:38.1 | But wait. Year one-fifty. (re-gancho) |
| P18-imprenta | 0:40.1 | Some historians think… printing press. |
| P19-se-pliega | 0:45.4 | Without the plague… late. |
| P20-rata-gigante | 0:47.8 | So the deadliest pandemic Europe ever saw |
| P21-reloj-grillete | 0:49.8 | might be why… owned by a lord. |
| P22-elige | 0:53.6 | Grim trade. Pick your timeline below. |
| P23-bucle | 0:56.4 | Historians still fight… hanging: |

Mundos (zonas separadas en x para poder cortar en duro):
- **ALDEA** (x 0): callejón, umbral de tu casa, campo embarrado, castillo al fondo.
- **MAPA** (x 100): mesa con el mapa de Europa en cartulina, vista cenital.
- **PANEL** (x 200): dos dioramas lado a lado, "historia real" (izq.) y "tu línea" (der.).
- **TALLER** (x 300): la imprenta, el reloj de fichar.

## P01 · gancho · corte duro
- revela: la peste viene directa a ti… y pasa de largo
- acción: la rata de papel ya corre por el callejón hacia tu puerta; a 0,8 s gira en seco y desaparece por la esquina
- cámara: push rápido desde el umbral hacia el callejón, ease out
- foco: la rata (x 0.5, y 0.55)
- voz: "What would you lose…"
- rótulo: —
- tinta: callejón azul + papel; rata en tinta con desregistro rosa; **rosa: la rata**
- sonido: whoosh al girar
- pasa al siguiente por: la rata desaparece → corte a tu mano

## P02 · gancho · corte duro
- revela: lo que pierdes es libertad: tu moneda se vuelve grillete
- acción: la moneda amarilla en tu mano se dobla con pop y rebote hasta ser un grillete
- cámara: mirada baja a la mano, leve push
- foco: la mano (x 0.5, y 0.5)
- voz: "…without the plague?"
- tinta: mano de papel con contorno; **rosa: el grillete**
- sonido: crack
- pasa al siguiente por: el grillete se cierra → corte al mapa

## P03 · planteamiento · corte duro
- revela: en esta línea temporal nadie muere de peste
- acción: mapa de Europa en cartulina; los puntos rojos de la peste saltan fuera del mapa uno a uno (a pasos)
- cámara: cenital, push lento
- foco: el mapa (x 0.5, y 0.45)
- voz: "No Black Death. Nobody dies."
- tinta: mar azul, tierra papel; **rosa: los puntos de peste**
- pasa al siguiente por: el mapa queda limpio → sale la factura

## P04 · planteamiento · continuo
- revela: el precio: libertad y sueldo
- acción: sobre el mapa cae la moneda-grillete; un pergamino-factura se desenrolla hacia la cámara con dos sellos: grillete y moneda
- cámara: pull hasta encuadrar la factura
- foco: la factura (x 0.5, y 0.5)
- voz: "Short answer? Your freedom. Maybe your paycheck. Sounds backwards. Here's the bill."
- tinta: factura papel, sellos en tinta; **rosa: el sello de cera**
- sonido: tick en "bill"
- pasa al siguiente por: la factura tapa la cámara → corte al campo

## P05 · cuerpo, año 1 · corte duro
- revela: eres siervo: el campo y el castillo son de otro
- acción: miras al frente: campo embarrado, arado en tus manos, castillo al fondo
- cámara: pos + bob (caminas tras el arado)
- foco: el castillo (x 0.5, y 0.42)
- voz: "Year one. You're a serf."
- rótulo: YEAR 1 (contador entra con pop)
- tinta: campo amarillo-papel, castillo azul; **rosa: la bandera del castillo**
- sonido: wind de fondo empieza
- pasa al siguiente por: miras al camino

## P06 · cuerpo, año 1 · continuo
- revela: no puedes irte
- acción: giras la vista al camino: una barrera de madera baja y se cierra con pop
- cámara: look a la derecha
- foco: la barrera (x 0.55, y 0.5)
- voz: "You can't leave without your lord's say-so."
- **rosa: la barrera**
- sonido: crack al cerrarse
- pasa al siguiente por: vuelves la vista al arado

## P07 · cuerpo, año 1 · corte duro
- revela: parte de tu semana es suya, gratis
- acción: tira de 7 cartulinas-días en el suelo del campo; varias se dan la vuelta y muestran la bandera del señor
- cámara: mirada baja, push
- foco: la tira de días (x 0.5, y 0.5)
- voz: "Part of every week, you plow his fields for free."
- **rosa: los días del señor**
- pasa al siguiente por: miras más abajo, a tus botas

## P08 · cuerpo, año 1 · continuo
- revela: el trabajo te hunde, literal
- acción: tus botas de papel se hunden en el barro a pasos
- cámara: look abajo a las botas
- foco: las botas (x 0.5, y 0.58)
- voz: "Mud to the ankles."
- **rosa: —** (barro azul; el rosa entra en el siguiente)
- sonido: crackle (barro)
- pasa al siguiente por: corte duro a la aldea llena

## P09 · cuerpo, año 10 · corte duro
- revela: Europa está llena
- acción: casas y vecinos de papel brotan con pop alrededor hasta llenar la aldea
- cámara: pull hacia arriba, plano amplio
- foco: la aldea (x 0.5, y 0.5)
- voz: "Year ten. Europe is packed."
- rótulo: YEAR 10
- **rosa: tú (un vecino rosa entre la multitud)**
- pasa al siguiente por: el campo se trocea

## P10 · cuerpo, año 10 · continuo
- revela: no hay tierra para todos
- acción: el campo se corta en franjas cada vez más finas; tu franja (rosa) se estrecha
- cámara: cenital, push
- foco: tu franja (x 0.5, y 0.5)
- voz: "Too many mouths, not enough land."
- **rosa: tu franja**
- pasa al siguiente por: corte a tu mano abierta

## P11 · cuerpo, año 10 · corte duro
- revela: tu paga no sube
- acción: una sola moneda cae en tu palma; nada más cae
- cámara: mirada baja a la mano, quieta salvo push mínimo
- foco: la moneda (x 0.5, y 0.5)
- voz: "Workers are cheap, so your pay stays flat."
- **rosa: la moneda**
- sonido: tick al caer
- pasa al siguiente por: levantas la vista al castillo

## P12 · re-gancho ~0:20 · corte duro
- revela: el señor no tiene ningún motivo para pagarte más
- acción: el castillo en primer plano grande; en la ventana se enciende la silueta del señor
- cámara: look arriba rápido, cambio de escala grande
- foco: la ventana (x 0.5, y 0.4)
- voz: "Why would your lord pay more?"
- **rosa: la ventana encendida**
- sonido: whoosh
- pasa al siguiente por: corte al panel partido

## P13 · cuerpo, año 50 · corte duro
- revela: en la historia real murió de un tercio a la mitad
- acción: PANEL izquierdo: fila de 6 figuras de papel; 2 caen planas, una tercera se tambalea
- cámara: frente al panel izquierdo, push
- foco: las figuras (x 0.4, y 0.5)
- voz: "Year fifty. In the real timeline, the plague killed a third of Europe... maybe half."
- rótulo: YEAR 50
- **rosa: la figura que se tambalea**
- pasa al siguiente por: las que quedan en pie

## P14 · cuerpo, año 50 · continuo
- revela: los supervivientes cobraron más
- acción: delante de las figuras en pie, una pila de monedas sube a pasos
- cámara: push hacia la pila
- foco: la pila (x 0.4, y 0.5)
- voz: "Survivors got leverage. Wages climbed."
- **rosa: la pila de monedas**
- sonido: tick
- pasa al siguiente por: pan a la derecha

## P15 · cuerpo, año 50 · continuo
- revela: en tu línea nada cambia en tres generaciones
- acción: PANEL derecho: tres figuras (tú, hijo, nieto) en fila tras el mismo arado, mismo castillo
- cámara: look/pan a la derecha
- foco: el nieto (x 0.6, y 0.5)
- voz: "In yours? Your grandkids plow the same mud for the same lord."
- **rosa: el nieto**
- pasa al siguiente por: corte duro al taller

## P16 · re-gancho ~0:35 · corte duro
- revela: hay un giro
- acción: el contador salta a 150; la cámara cae en el taller con un golpe de escala
- cámara: push brusco
- foco: el banco del taller (x 0.5, y 0.5)
- voz: "But wait. Year one-fifty."
- rótulo: YEAR 150
- **rosa: el contador no; rosa: el banco vacío**
- sonido: boom suave
- pasa al siguiente por: piezas que llegan

## P17 · cuerpo, año 150 · continuo
- revela: mano de obra cara → máquinas → quizá la imprenta (hipótesis)
- acción: la imprenta se monta pieza a pieza con pop
- cámara: pull lento alrededor
- foco: la imprenta (x 0.5, y 0.5)
- voz: "Some historians think pricey workers pushed Europe toward machines... maybe even the printing press."
- **rosa: la imprenta**
- pasa al siguiente por: falta una pieza

## P18 · cuerpo, año 150 · continuo
- revela: sin peste, ese empujón llega tarde
- acción: la última pieza no llega; la imprenta se pliega como papel y se tumba
- cámara: quieta, leve push
- foco: la imprenta (x 0.5, y 0.5)
- voz: "Without the plague, that push could come late."
- **rosa: la imprenta**
- sonido: crack
- pasa al siguiente por: pausa larga → corte al mapa

## P19 · giro · corte duro
- revela: el peor desastre de Europa
- acción: MAPA de nuevo; la sombra de la rata cruza el mapa entero (cambio de escala: la rata es enorme)
- cámara: cenital, pull lento
- foco: la rata (x 0.5, y 0.45)
- voz: "So the deadliest pandemic Europe ever saw…"
- **rosa: la rata**
- sonido: rumble
- contador: sale con pop
- pasa al siguiente por: corte a la mano

## P20 · giro · corte duro
- revela: … puede ser por lo que cobras por horas y no eres de nadie
- acción: en tu mano, un reloj de fichar moderno se transforma en grillete y vuelve a reloj
- cámara: mano, push
- foco: el objeto (x 0.5, y 0.5)
- voz: "…might be why you're paid by the hour, not owned by a lord."
- **rosa: el reloj/grillete**
- sonido: tick
- pasa al siguiente por: el panel partido

## P21 · giro · corte duro
- revela: tú eliges línea
- acción: PANEL completo, las dos líneas lado a lado; dos flechas de papel bajan hacia la zona de comentarios
- cámara: pull ancho
- foco: las flechas (x 0.5, y 0.6)
- voz: "Grim trade. Pick your timeline below."
- **rosa: las flechas**
- pasa al siguiente por: corte a la aldea

## P22 · bucle · corte duro
- revela: la pregunta no está resuelta, y vuelve la rata
- acción: pull desde el callejón hasta el umbral de tu casa, moneda en la mano; al final la rata asoma por la esquina del callejón
- cámara: acaba exactamente en la pose de P01 al frame 0 (`pos [0,1.6,0.8]`, mirando al callejón) y ya empezando el push
- foco: la esquina del callejón (x 0.5, y 0.55)
- voz: "Historians still fight over it today, which leaves history's strangest question hanging:"
- **rosa: la rata**
- sonido: whoosh al final, enlaza con el del gancho
- pasa al siguiente por: el bucle → P01

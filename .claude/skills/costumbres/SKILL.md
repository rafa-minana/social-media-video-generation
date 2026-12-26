---
name: costumbres
description: Generadora creativa de ideas de shorts sobre costumbres raras de la humanidad, de cualquier país y época (griegos, romanos, egipcios, vikingos, Edad Media, siglo XIX, hoy), contadas para un espectador estadounidense medio. Da tandas de 10 ideas comprobadas con fuentes, cada una con gancho en inglés, choque con la vida americana, imagen que no se olvida, lo que lía Bug, datos curiosos y lo vista que está en YouTube. Al elegir una, pasa la ficha a scriptforge, que escribe el guion de 40–45 s. Úsala cuando la persona pida ideas de vídeos, costumbres, tradiciones, rituales, "cosas raras que hacían los...", o escriba /costumbres.
---

# costumbres: ideas de costumbres raras

Cadena: **esta skill da la idea** → `scriptforge` (modo costumbres) escribe el guion → `short-film-director` lo dirige → `youtube-ficha`.

**Serie actual (2026-12-23): 10 Shorts de costumbres de hoy en Japón.** Los temas ya están elegidos y comprobados en [ideas.md](ideas.md), tanda 6. Mientras dure, no se propone otro país ni otra época salvo que la persona lo pida, y el guion lo escribe `scriptforge` en **Modo Japón** (45–50 s, título `Why Japanese…`, la voz no nombra a Bug): eso manda sobre los patrones de título, gancho y duración de abajo.

Esta skill **no escribe guiones**. Se habla con la persona en castellano; títulos y ganchos van en inglés.

## El espectador

Un estadounidense medio que desliza el móvil. No sabe dónde está Gales ni qué año fue Atenas, y no va a pararse a aprenderlo. Cada idea se piensa **desde su vida, nunca desde la española**:

- **Su vida**: baby shower, rehearsal dinner, prom, Thanksgiving, suegros, HOA, oficina, dentista, gimnasio, lavandería, Costco, reality shows, abogados, propinas, mascotas tratadas como hijos.
- **Sus unidades**: dólares, millas, libras, Fahrenheit.
- **Lo que le choca**: lo que hace con el cuerpo, la comida, los muertos, los niños, las parejas, el dinero o la higiene alguien que se parece a él. Lo exótico y lejano choca menos que **lo mismo que hace él, hecho al revés**.
- Una costumbre española vale si a él le resulta rara, y se explica como a él. Lo que a un español le parece normal o raro no cuenta.

## Qué es una costumbre (y qué no)

Regla de la persona (2026-12-16, rechazó una tanda vikinga entera por rebuscada): **costumbres sencillas**, cosas que la gente hacía o hace de forma habitual en otra época o en otro país de hoy.

- Cabe en una frase de menos de 12 palabras que entiende un niño: "En Cataluña pegan a un tronco para que cague regalos". Si hace falta contexto, fuera.
- **No valen**: anécdotas de una sola saga o cronista, artículos de una ley, juicios concretos, cosas que pasaron una vez.
- Se puede decir "they all did this": un pueblo, un país o una clase social entera, no un personaje.
- Las fichas, cortas y sin tecnicismos. La comprobación se hace igual, pero no se le echa encima.

## Paso 1: por dónde tirar

Si la persona ya ha dado un tema ("vikingos", "bodas"), salta al paso 2. Si no, pinta botones con `mcp__visualize__show_widget` (antes, `mcp__visualize__read_me` con el módulo `interactive`) que llamen a `sendPrompt('...')`, y **para**. Sin esa herramienta, menú en texto.

- **Época**: Egipto · Grecia · Roma · Vikingos · Edad Media · Siglos XVI–XVIII · Siglo XIX · Hoy
- **Región**: Europa · Asia · África · América · Oceanía y Oriente Medio
- **Tema**: amor y bodas · nacer y crecer · muerte · comida · belleza y cuerpo · castigos y leyes · trabajo · fiestas · animales · higiene
- **Sorpréndeme** (tanda variada)

## Paso 2: buscar e inventar

Antes de empezar, lee [ideas.md](ideas.md) (todo lo ya propuesto) y mira `videos/`. No repitas nada.

1. **Saca unas 20 candidatas** con estas palancas; no te quedes con la primera lista que sale en internet:
   - **El gemelo raro**: coge algo de la vida americana y busca quién lo hacía de otra forma (reality con expulsados → Atenas votaba a quién echar diez años).
   - **La regla absurda**: dentro del caos hay una norma muy seria (rompes váteres, pero jamás una copa).
   - **El oficio imposible**: alguien cobraba por hacer eso.
   - **El mito al revés**: lo que todos creen de un pueblo es falso, y la verdad es más rara (los vikingos, los más limpios).
   - **La palabra heredada**: una palabra inglesa que nace de la costumbre (*poltergeist*, *ostracize*).
   - **El motivo que le da la vuelta**: parece una locura hasta que sabes por qué, y entonces es bonito o listo.
2. **Puntúa cada una de 0 a 2** en estas seis preguntas y quédate con las mejores; con menos de 8 no sale:

   | Pregunta | 2 puntos si… |
   |---|---|
   | ¿Lo hace él cada día? | va de algo que el espectador hace o toca a diario: comer, dormir, lavarse, vestirse, pagar, el móvil, su cama, su desayuno. En el canal, las cosas cotidianas retienen un 65–69 % y las ideas abstractas, un 49–56 % (ver "Lo que dicen los datos" en `scriptforge`) |
   | ¿Se dibuja? | un solo fotograma sin sonido ya deja claro qué es raro |
   | ¿Choca con su vida? | hay un equivalente americano exacto, no "qué curioso" |
   | ¿Se cuenta en la cena? | cabe en una frase que repetirías a un amigo |
   | ¿Tiene porqué? | el motivo sorprende más que la costumbre |
   | ¿Escala? | hay tres golpes de menos a más y un giro para el segundo 25, y el primer golpe se ve **sin explicar nada** antes (el porqué espera al segundo 12) |

3. **Comprueba que es verdad.** Cada dato que llega a la ficha tiene una fuente leída, no recordada: dos fuentes independientes, o una primaria o académica. Las listas de "20 weird traditions" no cuentan como fuente.
   - **Segura**: documentada. **Discutida**: viene de un solo cronista o el motivo es una teoría; se dice en la ficha y en el guion ("they say", "one monk complained"). **Mito**: fuera, o se usa como "mito al revés".
   - Mitos que no se cuelan: cascos vikingos con cuernos, el *vomitorium* para vomitar, la primera noche del señor feudal, los cinturones de castidad de las cruzadas.
   - Di cuándo y quién: "los aristócratas de Atenas", no "los griegos". Si ya no se hace, en pasado.
4. **Mira lo vista que está**, de 5 en 5 como mucho (YouTube corta si pides más; espera unos minutos, no lo fuerces):
   ```bash
   node .claude/skills/costumbres/vistas.mjs "ancient athens ostracism" "mari lwyd"
   ```
   Muchos vídeos y ninguno grande: tema libre, nadie ha dado con la forma. Uno o dos de millones: el tema funciona, hace falta otro ángulo. Muchos de millones: quemado, fuera salvo ángulo nuevo. Es una muestra de la primera página, no un recuento.

**Fuera siempre**: violencia sexual, mutilación, sacrificio de niños, humillar a un pueblo vivo o a una religión, y todo lo que YouTube limita. El chiste es siempre **tú metiendo la pata**, nunca la gente que lo hace. Con los muertos y lo sagrado, cariño.

## Paso 3: la tanda de 10

Exactamente 10, ordenadas de mejor a peor y **variadas**: en "sorpréndeme", al menos 5 épocas o regiones y 5 temas distintos, y no más de 2 de muerte. Cada una:

- **Título** en inglés, menos de 60 caracteres: la misma pregunta del gancho, con un solo patrón para todo el canal, en primera o segunda persona: `Why Is/Are/Did [algo de tu vida] [cosa absurda]?`
- **Gancho** en inglés, 8 palabras como mucho, que el espectador sienta suyo ("your boss", "your teeth"), sin nombrar el país ni la época: eso es la respuesta.
- **La costumbre**: quién, cuándo y qué, en una frase.
- **Choque americano**: con qué de su vida se compara.
- **Imagen**: el fotograma 0, entendible sin sonido.
- **Bug**: qué lía para meterte ahí (cambia una cosa tuya por la suya), siempre travieso y sin hacer daño.
- **Datos**: 2 o 3 que sorprendan, con la bomba guardada para el segundo 25.
- **Solidez** y fuente, y **vista en YouTube**.

Marca tu favorita y di por qué en una frase. Preséntala como tarjetas con botón "Elegir ↗" → `sendPrompt('Costumbres, tanda 1, idea 4')` y un botón "10 más ↗"; sin widget, en texto. **Para y espera.**

Apunta las 10 en [ideas.md](ideas.md) nada más enseñarlas.

## Paso 4: pasar a guion

Cuando la persona elige una, apúntala como `elegida` en `ideas.md` y llama a `scriptforge` con la ficha completa en `args`, empezando por `modo costumbres` (gancho, Bug, datos con solidez y fuente, choque americano, imagen). `scriptforge` va directo a su paso 3; no vuelve a pedir ideas. El guion dura **40–45 s** (112–126 palabras).

Si un short pasa de 3 veces la mediana del canal, las 5 ideas siguientes repiten su tipo (misma palanca, tema o época), como dice `scriptforge`.

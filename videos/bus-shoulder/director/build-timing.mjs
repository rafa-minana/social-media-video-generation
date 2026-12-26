// node videos/bus-shoulder/director/build-timing.mjs → shots.json, captions.json, script.json y STORYBOARD.md
import { buildTiming } from '../../_consejos/timing.mjs';
import { CAMS, ZX } from './cams.mjs';
const S = [ // [id, sección, voz, revela, acción, encuadre, bug]
['hombro',1,"If you wake up on a stranger's shoulder,","despiertas en un hombro ajeno","se te abren los ojos de golpe","frontal del asiento","en la cabeza del señor"],
['miran',1,"and the whole bus is watching...","todo el autobús mira","asoman todas las cabezas","general","asoma también"],
['siente',1,"sit up,","el consejo sensato","te enderezas","plano medio","se aparta"],
['perdon',1,"and say sorry.","pides perdón","os reís y salta el visto","frontal","aplaude"],
['no',2,"Do NOT keep your eyes shut,","la burrada","Bug te baja los párpados","plano medio","te baja los párpados"],
['finges',2,"and pretend you're still asleep.","te haces el dormido","roncas de mentira con un ojo abierto","acercamiento","hace zetas"],
['educado',2,"Because he's too polite to move.","no se mueve","tieso y sudando","acercamiento a él","en su cabeza"],
['parada',3,"He misses his stop.","pierde su parada","la parada pasa de largo por la ventana","exterior","saluda desde la parada"],
['trabajo',3,"Then his job.","pierde el trabajo","el móvil dice YOU'RE FIRED","plano medio","mira el móvil"],
['navidad',3,"Then Christmas.","llega Navidad","gorros, luces y nieve","frontal","con gorro"],
['chofer',3,"The driver retires.","se jubila el conductor","el conductor se va con globo y confeti","frontal","se despide"],
['museo',4,"They put the bus in a MUSEUM.","el autobús va a un museo","la grúa baja el autobús ante el museo","general","mira arriba"],
['dentro',4,"With you two in it.","con vosotros dentro","la vitrina con cuerda y placa","se acerca","saca una foto"],
['entradas',4,"Tickets are nineteen dollars.","cobran entrada","taquilla y cola","frontal","vende las entradas"],
['guia',4,"And the guide says,","habla la guía","la guía se gira al público","plano medio","con gorra de guía"],
['nadie',4,"\"Nobody knows who they are.\"","nadie sabe quiénes sois","la guía señala la placa con interrogaciones","plano medio","se encoge"],
['sesenta',5,"After sixty years,","60 años","telarañas y barbas blancas","acercamiento","con telaraña"],
['ojos',5,"you finally open your eyes.","abres los ojos","los ojos se abren poco a poco","primer plano","se asusta"],
['sientas',5,"You sit up.","te enderezas","cruje todo y salta polvo","plano medio","se sacude"],
['dices',5,"You say sorry.","pides perdón","le hablas","plano medio","asiente"],
['nocontesta',5,"But he doesn't answer.","no contesta","le miras de cerca","acercamiento","le mira"],
['dormido',5,"Because now HE'S asleep...","ahora duerme él","cabecea y ronca","acercamiento","con zetas"],
['tuhombro',5,"on YOUR shoulder.","en tu hombro","su cabeza cae en tu hombro","plano medio","salta del golpe"],
['museomira',5,"And the whole museum is watching.","todo el museo mira","asoma todo el público","se abre a general","mira también"],
['bucle',5,"So...","y vuelta a empezar","otra vez en el autobús","encuadre del fotograma 0","en la cabeza del señor"],
];
buildTiming({ slug: 'bus-shoulder', title: "What to Do If You Wake Up on a Stranger's Shoulder", hilo: 'El hilo es el hombro: sesenta años sin moverse, y se da la vuelta.', SECS: ['', 'EL CONSEJO', 'LA MENTIRA', 'LO QUE SE PIERDE', 'EL MUSEO', 'BUCLE'], S, CAMS, ZX, DUR0: 33.17,
  EMW: 'shoulder whole sit sorry not asleep polite stop job christmas retires museum two nineteen guide nobody sixty eyes up answer hes your watching', FIX: [['nineteen', 18.33], ['sixty', 22.11], ['So...', 32.56]],
  fx: ({ sfx, T }) => { const P = (n, d = 0) => T('P' + String(n).padStart(2, '0')) + d; return [
    sfx(0, 'engine', .04), sfx(0, 'snore', .06), sfx(.25, 'pop', .13), sfx(.27, '@thud', .11), sfx(.3, 'record', .06), sfx(1.0, 'gulp', .07), [.05, .3, .55, .8].map((d, i) => sfx(P(2, d), 'pop', .09)), sfx(P(2, 1.2), '@heartbeat', .11), sfx(P(3, .05), 'boing', .08), sfx(P(4, .1), 'giggle', .07), sfx(P(4, .5), 'ding', .09),
    sfx(P(5, .05), 'buzzer', .06), sfx(P(5, .2), '@thud', .11), sfx(P(5, .6), 'squeak', .07), sfx(P(6, .1), 'snore', .1), sfx(P(6, .8), 'whooshlow', .05), sfx(P(7, .15), 'creak', .08), sfx(P(7, .7), '@heartbeat', .11), sfx(P(7, 1.2), 'gulp', .06), sfx(P(8, .02), 'engine', .1), sfx(P(8, .3), '@whoosh', .11), sfx(P(9, .1), 'buzzer', .06), sfx(P(9, .15), 'pop', .1), sfx(P(10, .05), 'jingle', .1), sfx(P(10, .1), '@bell', .05),
    sfx(P(11, .05), 'crowd', .08), sfx(P(11, .4), 'steps', .06), sfx(P(12, .05), 'creak', .08), sfx(P(12, .62), '@boom', .13), sfx(P(12, .64), 'slam', .09), sfx(P(13, .1), 'shutter', .1), sfx(P(13, .5), 'shutter', .09), sfx(P(13, .8), 'crowd', .05), sfx(P(14, .15), 'register', .1), sfx(P(14, .7), 'coin', .08), sfx(P(14, 1.1), 'stamp', .09), sfx(P(15, .05), 'tap', .1), sfx(P(16, .1), 'tap', .1), sfx(P(16, .4), 'pop', .08),
    sfx(P(17, .05), '@wind', .08), sfx(P(17, .3), 'creak', .05), sfx(P(18, .3), 'creak', .07), sfx(P(18, .95), 'pop', .11), sfx(P(19, .1), 'crack', .1), sfx(P(19, .3), 'puff', .07), sfx(P(20, .15), 'squeak', .05), sfx(P(21, .1), 'tick', .09), sfx(P(21, .5), 'tick', .09), sfx(P(21, .9), 'tick', .09), sfx(P(22, .3), 'snore', .1), sfx(P(23, .12), 'pat', .13), sfx(P(23, .14), '@thud', .1),
    [.1, .35, .6, .85].map(d => sfx(P(24, d), 'pop', .08)), sfx(P(24, .3), '@gasp', .07), sfx(P(24, 1.2), 'gulp', .08), sfx(P(25), 'engine', .04)]; } });

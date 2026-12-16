/**
 * Perguntas do nivelamento de espanhol (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do A1 ao C2 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas),
 * cada uma ligada a um tópico do mapa. Critério: uma só resposta correta em espanhol padrão, sem pegadinha de uso regional
 * (onde a variante muda a resposta, o enunciado diz qual é), e as erradas são erros que quem fala português costuma cometer.
 * No C1 e no C2 o mapa tem poucos tópicos de gramática e vocabulário, então alguns aparecem mais de uma vez.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['A1', [
    ['ser-estar', 'Mi hermano ___ médico.', 'es', ['está', 'hay', 'tiene'], 'Para profissão usa-se ser: mi hermano es médico. Estar não serve para dizer o que alguém é.'],
    ['articulos', '___ problema es difícil.', 'El', ['La', 'Una', 'Los'], 'Problema é masculino e singular, então leva el.'],
    ['genero-numero', 'Las casas son ___.', 'grandes', ['grande', 'grandas', 'grandos'], 'O adjetivo concorda com casas, feminino plural: grandes. Grande tem uma forma só para os dois gêneros.'],
    ['presente-regular', 'Nosotros ___ en una oficina.', 'trabajamos', ['trabajan', 'trabajo', 'trabajáis'], 'Com nosotros, o verbo em -ar termina em -amos: trabajamos.'],
    ['presente-irregular', 'Yo ___ a la escuela todos los días.', 'voy', ['va', 'vas', 'vamos'], 'A primeira pessoa de ir é irregular: voy.'],
    ['gustar', 'A mí me ___ los libros de misterio.', 'gustan', ['gusta', 'gusto', 'gustas'], 'O verbo concorda com o que agrada, os libros (plural): gustan.'],
    ['reflexivos', 'Todos los días me ___ a las siete.', 'levanto', ['levanta', 'levantas', 'levantar'], 'Com me (eu), o verbo reflexivo vai para a primeira pessoa: me levanto.'],
    ['interrogativos', '¿___ cuesta este libro? Diez euros.', 'Cuánto', ['Cuál', 'Quién', 'Dónde'], 'A resposta é um preço, então a pergunta é cuánto cuesta.'],
    ['preposiciones-basicas', 'Soy ___ Brasil.', 'de', ['a', 'en', 'con'], 'Para dizer de onde se é, usa-se de: soy de Brasil.'],
    ['v-familia', 'La madre de mi madre es mi ___.', 'abuela', ['tía', 'prima', 'hermana'], 'Abuela é avó. Tía é tia, prima é prima e hermana é irmã.'],
    ['v-numeros', 'Después del martes viene el ___.', 'miércoles', ['lunes', 'jueves', 'viernes'], 'Miércoles é quarta-feira, o dia depois de terça.'],
    ['v-comida', 'Para beber, quiero un vaso de ___.', 'agua', ['pan', 'queso', 'arroz'], 'Agua é água. Pan, queso e arroz são alimentos que não se bebem.'],
  ]],
  ['A2', [
    ['indefinido', 'Ayer ___ al cine con mis amigos.', 'fui', ['voy', 'vaya', 'ir'], 'Ayer pede o passado concluído, o pretérito indefinido: fui.'],
    ['gerundio', 'Mi madre está ___ la comida.', 'preparando', ['preparar', 'prepara', 'preparado'], 'Estar + gerúndio (-ando): está preparando.'],
    ['imperfecto', 'Cuando éramos pequeños, todos los veranos ___ a casa de mis abuelos.', 'íbamos', ['fuimos', 'vamos', 'vayamos'], 'Todos los veranos descreve um hábito no passado, que pede o imperfeito: íbamos.'],
    ['perifrasis-basicas', 'Mañana ___ visitar a mi abuela.', 'voy a', ['voy', 'vengo a', 'estoy'], 'Para planos, usa-se ir a + infinitivo: voy a visitar.'],
    ['imperativo-afirmativo', 'Por favor, ___ la puerta.', 'cierra', ['cierras', 'cerrar', 'cerrando'], 'O imperativo afirmativo de tú usa a forma de él: cierra.'],
    ['od-oi', '¿Ves a María? No, no ___ veo.', 'la', ['le', 'lo', 'las'], 'María é o objeto direto, feminino singular: la.'],
    ['comparativos', 'Este coche es ___ rápido que ese.', 'más', ['tan', 'muy', 'mucho'], 'A comparação de superioridade é más + adjetivo + que.'],
    ['indefinidos', 'No hay ___ en la nevera.', 'nada', ['algo', 'alguien', 'ninguna'], 'Depois de no, usa-se o negativo: no hay nada. Algo não vem depois de no.'],
    ['muy-mucho', 'Tengo ___ hambre.', 'mucha', ['muy', 'mucho', 'muchas'], 'Hambre é substantivo feminino, então leva mucha. Muy acompanha adjetivos e advérbios.'],
    ['por-eso', 'Estaba cansado; ___, me fui a la cama.', 'por eso', ['porque', 'aunque', 'pero'], 'Por eso indica consequência: estava cansado, por isso fui dormir.'],
    ['v-viajes', 'El lugar donde esperas el tren es la ___.', 'estación', ['aduana', 'azafata', 'maleta'], 'Estación é a estação. Aduana é a alfândega, azafata é a aeromoça e maleta é a mala.'],
    ['v-falsos-amigos-basicos', 'En español, «embarazada» quiere decir ___.', 'que espera un bebé', ['que siente vergüenza', 'que tiene mucho trabajo', 'que está cansada'], 'Embarazada é grávida, não embaraçada. Quem sente vergüenza está avergonzada.'],
  ]],
  ['B1', [
    ['pluscuamperfecto', 'Cuando llegué, la película ya ___.', 'había empezado', ['ha empezado', 'empezó', 'empezaba'], 'A ação anterior a outra no passado pede o pretérito pluscuamperfecto: había empezado.'],
    ['futuro', 'Cuando termine la carrera, ___ un máster.', 'haré', ['hice', 'hacía', 'he hecho'], 'Uma ação futura usa o futuro: haré.'],
    ['condicional', 'Si tuviera dinero, ___ la vuelta al mundo.', 'daría', ['doy', 'di', 'daba'], 'Com si + imperfeito de subjuntivo, o resultado vai para o condicional: daría.'],
    ['subjuntivo-presente', 'Espero que tú ___ bien.', 'estés', ['estás', 'estarás', 'estar'], 'Depois de esperar que, usa-se o presente de subjuntivo: estés.'],
    ['cuando-subjuntivo', 'Cuando ___ a casa, te llamo.', 'llegue', ['llegaré', 'llegué', 'llegaba'], 'Cuando com ação futura pede subjuntivo: cuando llegue.'],
    ['imperativo-negativo', 'No ___ tan rápido, por favor.', 'hables', ['habla', 'hablas', 'hablar'], 'O imperativo negativo usa o subjuntivo: no hables.'],
    ['pronombres-combinados', '¿El libro? Ya ___ di a Pedro.', 'se lo', ['le lo', 'lo le', 'se la'], 'Le + lo vira se lo. El libro é masculino, então lo.'],
    ['por-para', 'Estudio español ___ trabajar en Argentina.', 'para', ['por', 'de', 'a'], 'Para indica finalidade: estudo para trabalhar na Argentina.'],
    ['relativos', 'La ciudad ___ nací es muy bonita.', 'donde', ['quien', 'lo que', 'cuyo'], 'Para lugar, usa-se donde: la ciudad donde nací.'],
    ['verbos-de-cambio', 'Con la edad, mi abuelo ___ sordo.', 'se quedó', ['se puso', 'se hizo', 'se convirtió'], 'Quedarse + adjetivo indica mudança por perda, como se quedó sordo.'],
    ['v-colocaciones', 'Voy a ___ una pregunta al profesor.', 'hacer', ['dar', 'tener', 'poner'], 'A combinação é hacer una pregunta.'],
    ['v-falsos-amigos', 'En español, «oficina» significa ___.', 'lugar de trabajo con escritorios', ['taller mecánico', 'tienda de ropa', 'escuela'], 'Oficina é escritório, diferente do português. A oficina mecânica é o taller.'],
  ]],
  ['B2', [
    ['subjuntivo-imperfecto', 'Si ___ más tiempo, viajaría más.', 'tuviera', ['tengo', 'tendré', 'tenía'], 'Com si em hipótese irreal, usa-se o imperfeito de subjuntivo: tuviera.'],
    ['subjuntivo-compuestos', 'Me alegré de que ___ aprobado el examen.', 'hubieras', ['has', 'habías', 'hayas'], 'Me alegré está no passado, então o verbo seguinte vai para o pluscuamperfecto de subjuntivo: hubieras aprobado.'],
    ['condicionales-irreales', 'Si lo ___ sabido, te lo habría dicho.', 'hubiera', ['había', 'habría', 'he'], 'Na condição irreal do passado, si pede hubiera + particípio.'],
    ['futuro-condicional-compuestos', 'Para el viernes ya ___ el informe.', 'habré terminado', ['terminé', 'terminaba', 'terminando'], 'Uma ação que estará concluída antes de um momento futuro usa o futuro perfeito: habré terminado.'],
    ['estilo-indirecto', 'Me preguntó si ___ cansado.', 'estaba', ['estoy', 'estuve', 'estés'], 'Na fala indireta, o presente de estás vai para o imperfeito: estaba.'],
    ['pasiva', 'La casa ___ por un arquitecto famoso.', 'fue diseñada', ['diseñó', 'es diseñar', 'estaba diseñando'], 'A casa recebe a ação, então é voz passiva: ser + particípio, fue diseñada.'],
    ['subjuntivo-conectores', 'Te lo explico para que lo ___.', 'entiendas', ['entiendes', 'entenderás', 'entender'], 'Para que sempre pede subjuntivo: entiendas.'],
    ['relativas-subjuntivo', 'No conozco a nadie que ___ chino.', 'hable', ['habla', 'hablará', 'hablaba'], 'Depois de nadie, a oração relativa usa subjuntivo: hable.'],
    ['relativas-explicativas', 'El director, ___ hablé ayer, está de acuerdo.', 'con quien', ['con que', 'quien con', 'cual con'], 'Com preposição e pessoa, usa-se con quien (ou con el que).'],
    ['v-modismos', '«Estar hasta las narices» significa ___.', 'estar harto', ['tener un resfriado', 'estar contento', 'tener hambre'], 'Estar hasta las narices é estar farto, de saco cheio.'],
    ['v-negocios', 'Una empresa que gana más de lo que gasta tiene ___.', 'beneficios', ['pérdidas', 'deudas', 'impuestos'], 'Beneficios é lucro. Pérdidas é prejuízo.'],
    ['v-formacion', 'El contrario de «legal» es ___.', 'ilegal', ['inlegal', 'deslegal', 'anlegal'], 'O prefixo que forma o contrário de legal é i-: ilegal.'],
  ]],
  ['C1', [
    ['modo-matices', 'Es evidente que ___ razón.', 'tiene', ['tenga', 'tuviera', 'tendría'], 'Depois de es evidente que, que afirma um fato, usa-se indicativo: tiene.'],
    ['modo-matices', 'No creo que ___ razón.', 'tenga', ['tiene', 'tuvo', 'tenía'], 'Depois de no creer que, usa-se subjuntivo: tenga.'],
    ['perifrasis-avanzadas', 'Al oír la noticia, de repente ___ llorar.', 'se echó a', ['dejó de', 'terminó de', 'tiene que'], 'Echarse a + infinitivo marca o início súbito de uma ação: se echó a llorar.'],
    ['se-valores', 'En esta tienda ___ habla inglés.', 'se', ['le', 'lo', 'es'], 'Se impessoal ou passiva reflexa: aqui se habla inglés, ou seja, fala-se inglês.'],
    ['conectores-discurso', 'El plan era bueno; ___, no tuvo éxito.', 'sin embargo', ['por tanto', 'además', 'es decir'], 'Sin embargo marca contraste. Por tanto marca consequência, además soma e es decir reformula.'],
    ['nominalizacion', 'Lo ___ de la película es el final.', 'mejor', ['buena', 'bien', 'mejores'], 'Lo + adjetivo transforma a qualidade num substantivo: lo mejor.'],
    ['enfasis', 'Lo que necesito ___ descansar.', 'es', ['son', 'hay', 'está'], 'Na estrutura enfática, lo que necesito es + infinitivo.'],
    ['condicion-concesion', '___ haberlo sabido, habría venido.', 'De', ['Si', 'Con', 'Por'], 'De + infinitivo composto equivale a si lo hubiera sabido: de haberlo sabido.'],
    ['v-academico', 'Los resultados ___ la hipótesis inicial.', 'confirman', ['ocultan', 'cantan', 'venden'], 'Confirmar a hipótese é o que um resultado costuma fazer; as outras opções não cabem no registro acadêmico.'],
    ['v-coloquial', 'En España, si alguien dice «¡Qué guay!», quiere decir que algo es ___.', 'genial', ['aburrido', 'caro', 'peligroso'], 'Guay é gíria espanhola para legal, ótimo.'],
    ['v-variantes', 'En muchos países de América, el «coche» se llama también ___.', 'carro', ['barco', 'moto', 'bici'], 'Em grande parte da América, coche é carro (ou auto).'],
    ['v-matices', '¿Cuál de estas palabras tiene un sentido más negativo para hablar de algo barato?', 'cutre', ['económico', 'asequible', 'razonable'], 'Cutre é pejorativo (de má qualidade). Económico, asequible e razonable são neutros ou elogiosos.'],
  ]],
  ['C2', [
    ['futuro-subjuntivo', 'En estilo jurídico, con futuro de subjuntivo: «Quien ___ esta norma será sancionado».', 'incumpliere', ['incumple', 'incumpliera', 'incumpla'], 'O futuro de subjuntivo, hoje só em textos jurídicos, termina em -are ou -iere: incumpliere.'],
    ['futuro-subjuntivo', 'La fórmula «Sea lo que ___» significa «pase lo que pase» y usa el futuro de subjuntivo.', 'fuere', ['fuera', 'sea', 'es'], 'Sea lo que fuere é uma fórmula fixa com o futuro de subjuntivo: fuere.'],
    ['futuro-subjuntivo', 'Pretérito anterior: «Apenas ___ salido el sol, empezaron a trabajar».', 'hubo', ['había', 'ha', 'habría'], 'O pretérito anterior usa hubo + particípio e vem depois de apenas, cuando ou en cuanto: hubo salido.'],
    ['variacion', 'En el voseo rioplatense, «tú tienes» se dice ___.', 'vos tenés', ['vos tienes', 'tú tenés', 'vos tengas'], 'No voseo rioplatense, vos tenés, com acento na última sílaba.'],
    ['variacion', 'El leísmo consiste en usar «le» en lugar de ___ como complemento directo.', 'lo', ['se', 'me', 'les'], 'Leísmo é usar le no lugar de lo ou la como objeto direto, como em le vi por lo vi.'],
    ['variacion', 'En gran parte de Hispanoamérica, el pronombre informal de segunda persona del plural es ___.', 'ustedes', ['vosotros', 'vosotras', 'ellos'], 'Na América, ustedes serve para o plural formal e o informal; vosotros é da Espanha.'],
    ['registro-control', '¿Cuál es la forma más formal de pedir algo?', 'Le agradecería que me enviara el documento.', ['Mándame el documento ya.', '¿Me pasas el documento?', 'Oye, el documento.'], 'O condicional com agradecer e o subjuntivo marcam o registro mais formal. As outras são diretas ou coloquiais.'],
    ['registro-control', 'Para despedirse en una carta formal, es más adecuado ___.', 'Atentamente', ['Un abrazo', 'Chao', 'Hasta luego'], 'Atentamente é o fecho de carta formal. As outras são informais.'],
    ['v-refranes', '«A caballo regalado, no le mires el ___».', 'diente', ['ojo', 'pie', 'pelo'], 'O ditado é a cavalo dado não se olham os dentes.'],
    ['v-refranes', '«Más vale pájaro en mano que ___ volando».', 'ciento', ['mil', 'diez', 'un'], 'O ditado é mais vale um pássaro na mão que cento voando.'],
    ['v-humor', 'Si alguien dice «¡Menudo día tan agradable!» bajo la lluvia, está usando ___.', 'ironía', ['rima', 'onomatopeya', 'pregunta'], 'Dizer o contrário do que se pensa é ironia.'],
    ['v-humor', 'Un chiste que juega con dos sentidos de una misma palabra se basa en la ___.', 'polisemia', ['onomatopeya', 'metonimia', 'sinécdoque'], 'Polisemia é a palavra com mais de um sentido, a base de muitos jogos de palavras.'],
  ]],
];

export const PERGUNTAS_DE_NIVEL_ESPANHOL = montarBanco('es', BLOCOS);

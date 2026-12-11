/**
 * Mapa do espanhol (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Os níveis são aproximados. Os tempos verbais, os pronomes e os tipos de oração foram comparados com os títulos do
 * inventário de gramática do Plano Curricular do Instituto Cervantes (A1 a C2). O resto da gramática, o vocabulário,
 * a pronúncia e as situações são proposta do app, sem essa comparação. Onde o app e a fonte divergem, `conferir` diz.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'cefr'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'cefr'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `es-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_ESPANHOL: MapaDeIdioma<'cefr'> = {
  idioma: 'es',
  nome: 'Espanhol',
  escala: 'cefr',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', 'A1', [
      ['pronombres-sujeto', 'Pronombres sujeto, tú y usted', 'Quem faz, e como tratar cada pessoa', '¿Usted es de aquí?'],
      ['articulos', 'Artículos: el, la, un, una, lo', 'O, a, um, uma, e o lo que o português não tem', 'Lo bueno es que hay tiempo.'],
      ['genero-numero', 'Género y número', 'Masculino e feminino que não batem com o português', 'la leche, el árbol, los lápices'],
      ['ser-estar', 'Ser y estar', 'O que é e como ou onde está', 'Soy médico. Estoy en casa.'],
      ['hay-estar', 'Hay y está', 'Existir não é estar em um lugar', 'Hay un banco. El banco está cerca.'],
      ['presente-regular', 'Presente de indicativo: regulares', 'Rotina e fatos, nas três conjugações', 'Vivo en Recife y trabajo aquí.'],
      ['presente-irregular', 'Presente: irregulares y cambios de vocal', 'E que vira ie, o que vira ue, e o go', 'Tengo, puedo, quiero.'],
      ['gustar', 'Gustar, encantar, doler', 'O que agrada vira o sujeito', 'Me gustan los perros.'],
      ['reflexivos', 'Verbos reflexivos', 'O que se faz consigo', 'Me levanto a las seis.'],
      ['posesivos-demostrativos', 'Posesivos y demostrativos', 'De quem é, e perto ou longe', 'Esta es mi casa.'],
      ['interrogativos', 'Interrogativos', 'Qué, quién, dónde, cuándo, cuánto', '¿Cuánto cuesta?'],
      ['preposiciones-basicas', 'Preposiciones: a, en, de, con, por, para', 'Lugar, direção e companhia', 'Voy en autobús a la oficina.'],
      ['conectores-basicos', 'Y, o, pero, porque', 'Juntar duas ideias simples', 'Quiero ir, pero no puedo.'],
    ]),
    ...bloco('gramatica', 'A2', [
      ['preterito-perfecto', 'Pretérito perfecto', 'O passado ligado a hoje, que o português diz diferente', 'Hoy he comido tarde.'],
      ['indefinido', 'Pretérito indefinido', 'O passado terminado, regular e irregular', 'Ayer fui al cine.'],
      ['imperfecto', 'Pretérito imperfecto', 'Como era e o que se fazia sempre', 'De niño jugaba en la calle.'],
      ['gerundio', 'Estar + gerundio', 'O que está acontecendo', 'Estoy estudiando.'],
      ['perifrasis-basicas', 'Ir a, tener que, hay que, acabar de', 'Planos, obrigação e o que acabou de acontecer', 'Voy a salir. Acabo de llegar.'],
      ['imperativo-afirmativo', 'Imperativo afirmativo', 'Instruções e ordens, com o pronome grudado', 'Siéntate y dime.'],
      ['od-oi', 'Pronombres de objeto: lo, la, le', 'Trocar a coisa e a pessoa por pronome', '¿El libro? Lo tengo yo.', 'O Plano Curricular já começa no A1.'],
      ['comparativos', 'Comparativos y superlativos', 'Mais que, tão quanto, o mais', 'Es el mejor de todos.'],
      ['indefinidos', 'Alguien, nada, ninguno, algún', 'Algo, ninguém, nenhum', 'No ha venido nadie.'],
      ['muy-mucho', 'Muy y mucho', 'Quando cada um cabe', 'Es muy caro y cuesta mucho.'],
      ['condicional-si', 'Si + presente', 'O que acontece se', 'Si llueve, me quedo.'],
      ['por-eso', 'Cuando, antes de, por eso', 'Ordenar e dizer a consequência', 'Estaba cansado, por eso me fui.'],
    ]),
    ...bloco('gramatica', 'B1', [
      ['pasados', 'Perfecto, indefinido e imperfecto', 'Misturar os passados numa história', 'Dormía cuando llamaste.'],
      ['pluscuamperfecto', 'Pretérito pluscuamperfecto', 'O passado antes do passado', 'Ya había salido.'],
      ['futuro', 'Futuro imperfecto', 'Previsão, promessa e dúvida', 'Serán las ocho.'],
      ['condicional', 'Condicional simple', 'Conselho, desejo e pedido educado', 'Yo no lo haría.'],
      ['subjuntivo-presente', 'Presente de subjuntivo', 'Desejo, dúvida e pedido', 'Quiero que vengas.'],
      ['cuando-subjuntivo', 'Cuando + subjuntivo', 'Falar do futuro: aqui não existe futuro do subjuntivo', 'Cuando llegues, avísame.'],
      ['imperativo-negativo', 'Imperativo negativo', 'Pedir para não fazer', 'No te preocupes.'],
      ['pronombres-combinados', 'Combinación de pronombres: se lo', 'Dois pronomes juntos', 'Se lo dije ayer.'],
      ['por-para', 'Por y para', 'Causa e finalidade', 'Lo hice por ti. Es para ti.'],
      ['relativos', 'Que, quien, donde, lo que', 'Ligar duas frases', 'Lo que quiero es dormir.'],
      ['verbos-de-cambio', 'Ponerse, quedarse, volverse, hacerse', 'Os vários jeitos de dizer ficar', 'Se puso rojo.'],
      ['perifrasis-aspectuales', 'Volver a, dejar de, llevar + gerundio', 'Repetir, parar e há quanto tempo', 'Llevo dos años viviendo aquí.'],
      ['concesivas', 'Aunque y sin embargo', 'Contrastar duas ideias', 'Aunque es tarde, salgo.'],
    ]),
    ...bloco('gramatica', 'B2', [
      ['subjuntivo-imperfecto', 'Imperfecto de subjuntivo', 'Desejo e hipótese no passado', 'Quería que vinieras.'],
      ['subjuntivo-compuestos', 'Perfecto y pluscuamperfecto de subjuntivo', 'O que talvez já tenha acontecido', 'Ojalá haya llegado.'],
      ['condicionales-irreales', 'Condicionales irreales', 'Se eu tivesse, se eu tivesse tido', 'Si tuviera tiempo, viajaría.'],
      ['futuro-condicional-compuestos', 'Futuro perfecto y condicional compuesto', 'Já terá feito, teria feito', 'Se habrá olvidado.'],
      ['estilo-indirecto', 'Estilo indirecto', 'Contar o que disseram, mudando os tempos', 'Dijo que vendría.'],
      ['pasiva', 'Voz pasiva y se impersonal', 'Foco no que sofreu a ação', 'Se venden pisos.'],
      ['subjuntivo-conectores', 'Para que, sin que, a no ser que', 'Conectores que pedem subjuntivo', 'Te lo explico para que lo entiendas.'],
      ['relativas-subjuntivo', 'Relativas: indicativo o subjuntivo', 'Algo que existe ou que se procura', 'Busco a alguien que sepa ruso.'],
      ['relativas-explicativas', 'Relativas con preposición y entre comas', 'El cual, en el que, cuyo', 'La casa en la que nací.'],
    ]),
    ...bloco('gramatica', 'C1', [
      ['modo-matices', 'Indicativo o subjuntivo: matices', 'A mesma frase com sentido diferente', 'Aunque llueve / aunque llueva.'],
      ['perifrasis-avanzadas', 'Perífrasis avanzadas', 'Venir a, andar + gerundio, dar por', 'Doy por terminado el tema.'],
      ['se-valores', 'Valores de se', 'Involuntário, de interesse e médio', 'Se me han roto las gafas.'],
      ['conectores-discurso', 'Marcadores del discurso', 'Costurar um texto longo', 'Ahora bien, no todo es así.'],
      ['nominalizacion', 'Nominalización', 'Verbo que vira substantivo no texto formal', 'La subida de los precios preocupa.'],
      ['enfasis', 'Estructuras enfáticas', 'Destacar uma parte da frase', 'Fue ella quien lo dijo.'],
      ['condicion-concesion', 'De haber, por más que, como no', 'Outras formas de condição e concessão', 'De haberlo sabido, habría ido.'],
    ]),
    ...bloco('gramatica', 'C2', [
      ['futuro-subjuntivo', 'Futuro de subjuntivo y pretérito anterior', 'Formas de textos jurídicos e antigos', 'Donde fueres, haz lo que vieres.'],
      ['variacion', 'Variación gramatical: voseo, leísmo', 'Reconhecer como se fala em cada região', 'Vos tenés razón.'],
      ['registro-control', 'Cambiar de registro', 'A mesma ideia em tons diferentes', 'Le ruego que disculpe… / Perdona, tío.'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', 'A1', [
      ['v-datos', 'Datos personales', 'Nome, idade, país, profissão', 'apellido, soltero, dirección'],
      ['v-numeros', 'Números, fechas y horas', 'Números, horas, dias e meses', 'las nueve y cuarto'],
      ['v-familia', 'Familia y personas', 'Família e aparência', 'sobrino, moreno, pelo rizado'],
      ['v-casa', 'La casa', 'Cômodos e móveis', 'cocina, estantería, arriba'],
      ['v-comida', 'Comida y bebida', 'Comida, bebida e refeições', 'desayuno, cuchara, sed'],
      ['v-rutina', 'La rutina diaria', 'O dia a dia', 'madrugar, acostarse'],
    ]),
    ...bloco('vocabulario', 'A2', [
      ['v-viajes', 'Viajes y transporte', 'Viagem, aeroporto e transporte', 'billete, andén, equipaje'],
      ['v-compras', 'Compras y dinero', 'Compras, preço e pagamento', 'rebajas, cambio, recibo'],
      ['v-salud', 'El cuerpo y la salud', 'Corpo, sintomas e remédios', 'resfriado, fiebre, pastilla'],
      ['v-trabajo', 'Trabajo y estudios', 'Profissões, escola e trabalho', 'sueldo, jefe, asignatura'],
      ['v-ciudad', 'La ciudad y el tiempo', 'A cidade, como chegar e o clima', 'esquina, tormenta'],
      ['v-falsos-amigos-basicos', 'Falsos amigos básicos', 'Parecem português e não são', 'exquisito, oficina, rato, apellido'],
    ]),
    ...bloco('vocabulario', 'B1', [
      ['v-sentimientos', 'Sentimientos y carácter', 'Emoções e jeito de ser', 'enfadado, vergüenza, majo'],
      ['v-tecnologia', 'Tecnología e internet', 'Aparelhos, aplicativos e redes', 'móvil, ordenador, subir'],
      ['v-medio-ambiente', 'Medio ambiente', 'Clima, poluição e energia', 'residuos, sequía, reciclar'],
      ['v-medios', 'Noticias, cine y series', 'Notícias, cinema e séries', 'titular, guion, temporada'],
      ['v-colocaciones', 'Dar, hacer, tener, poner', 'Que verbo anda com que palavra', 'dar un paseo, hacer caso'],
      ['v-falsos-amigos', 'Falsos amigos: segunda ronda', 'Os que enganam numa conversa', 'borrar, aún, embarazada, polvo'],
    ]),
    ...bloco('vocabulario', 'B2', [
      ['v-negocios', 'Economía y empresa', 'Negócios, reuniões e carreira', 'plantilla, beneficio, contratar'],
      ['v-sociedad', 'Sociedad y política', 'Governo, leis e questões sociais', 'ayuntamiento, paro, voto'],
      ['v-ciencia', 'Ciencia e investigación', 'Ciência e pesquisa', 'hallazgo, ensayo, prueba'],
      ['v-modismos', 'Modismos comunes', 'Expressões que todo mundo usa', 'estar en las nubes, tomar el pelo'],
      ['v-formacion', 'Formación de palabras', 'Prefixos, sufixos e diminutivos', 'golpazo, ahorita, imprevisible'],
    ]),
    ...bloco('vocabulario', 'C1', [
      ['v-academico', 'Vocabulario académico', 'Artigos, relatórios e ensaios', 'planteamiento, no obstante'],
      ['v-coloquial', 'Lenguaje coloquial', 'Conversa entre amigos e internet', 'guay, flipar, qué onda'],
      ['v-variantes', 'España y América', 'A mesma coisa com palavras diferentes', 'coche, carro, auto'],
      ['v-matices', 'Matices y connotación', 'Palavras próximas com peso diferente', 'delgado, flaco, esbelto'],
    ]),
    ...bloco('vocabulario', 'C2', [
      ['v-refranes', 'Refranes y referencias culturales', 'Provérbios e alusões conhecidas', 'A buenas horas, mangas verdes.'],
      ['v-humor', 'Humor, ironía y juegos de palabras', 'Duplo sentido e ironia', 'retintín, doble sentido'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', 'A1', [
      ['p-alfabeto', 'El alfabeto y deletrear', 'Soletrar nome e e-mail', 'hache, jota, equis, i griega'],
      ['p-vocales', 'Las cinco vocales', 'Sem vogal nasal nem aberta e fechada', 'cama, pero, solo'],
      ['p-j-g', 'La jota', 'O som raspado de j, ge e gi', 'jamón, gente'],
      ['p-r-rr', 'R y RR', 'O r vibrante, inclusive no começo', 'caro y carro, rosa'],
      ['p-final', 'Consonantes finales: l, m, d', 'O l no fim não vira "u"', 'sol, álbum, verdad'],
    ]),
    ...bloco('pronuncia', 'A2', [
      ['p-d-t', 'D y T sin chiar', 'Di e ti não viram "dji" e "tchi"', 'día, tiempo'],
      ['p-s-z', 'La S siempre sorda', 'O s entre vogais não vira z', 'casa, mesa'],
      ['p-ll-y', 'LL, Y y Ñ', 'Os sons e como mudam por região', 'calle, yo, año'],
      ['p-acento', 'Acentuación', 'Onde fica a sílaba forte e quando leva acento', 'teléfono, alergia, nivel'],
    ]),
    ...bloco('pronuncia', 'B1', [
      ['p-enlace', 'Enlace entre palabras', 'Uma palavra emenda na outra', 'los amigos, va a hablar'],
      ['p-entonacion', 'Entonación', 'Perguntar, afirmar e exclamar', '¿Vienes? Vienes. ¡Vienes!'],
      ['p-heterotonicos', 'Heterotónicos', 'Mesma palavra, sílaba forte diferente', 'academia, cerebro, héroe'],
    ]),
    ...bloco('pronuncia', 'B2', [
      ['p-acentos', 'Acentos del mundo hispano', 'Seseo, yeísmo e o som de cada país', 'cerveza, lluvia'],
      ['p-habla-rapida', 'Habla rápida', 'Sons que somem na fala solta', 'cansao, pa que veas'],
    ]),
    ...bloco('pronuncia', 'C1', [
      ['p-intencion', 'Entonación e intención', 'Mostrar ironia, dúvida ou surpresa', '¿Ah, sí? Ah, sí.'],
    ]),
    // Situações
    ...bloco('situacoes', 'A1', [
      ['s-presentarme', 'Me apresentar', 'Dizer quem é, de onde vem e o que faz', 'Hola, me llamo Leo. Soy de Brasil.'],
      ['s-pedir-comida', 'Pedir comida e bebida', 'Café, restaurante e conta', 'La cuenta, por favor.'],
      ['s-repetir', 'Pedir para repetir', 'Dizer que não entendeu', 'Perdona, ¿puedes repetir?'],
      ['s-comprar', 'Comprar e perguntar o preço', 'Loja e mercado', '¿Cuánto vale esto?'],
    ]),
    ...bloco('situacoes', 'A2', [
      ['s-direcciones', 'Pedir e dar direções', 'Achar um lugar na cidade', 'Sigue recto y gira a la derecha.'],
      ['s-viaje', 'Aeroporto e hotel', 'Embarque, imigração e quarto', 'Tengo una reserva.'],
      ['s-medico', 'Explicar um sintoma', 'Médico e farmácia', 'Me duele la garganta.'],
      ['s-planes', 'Combinar um programa', 'Convidar, aceitar e recusar', '¿Quedamos el sábado?'],
    ]),
    ...bloco('situacoes', 'B1', [
      ['s-historia', 'Contar uma história', 'O que aconteceu, em ordem', 'No sabes lo que me pasó.'],
      ['s-opinion', 'Dar opinião e discordar', 'Dizer o que pensa e por quê', 'Entiendo, pero no creo que sea así.'],
      ['s-telefono', 'Falar ao telefone', 'Sem ver quem está falando', '¿De parte de quién?'],
      ['s-reclamar', 'Reclamar e resolver', 'Produto com defeito, cobrança errada', 'Quisiera que me devolvieran el dinero.'],
      ['s-correo', 'E-mail formal', 'Pedir informação ou se candidatar', 'Le escribo para solicitar…'],
    ]),
    ...bloco('situacoes', 'B2', [
      ['s-entrevista', 'Entrevista de emprego', 'Falar da experiência e responder na hora', 'En mi último puesto…'],
      ['s-reunion', 'Reunião e apresentação', 'Apresentar, interromper e negociar', 'Si me permiten añadir algo…'],
      ['s-opinion-escrita', 'Texto de opinião', 'Argumentos dos dois lados e conclusão', 'En definitiva, considero que…'],
      ['s-series', 'Ver filme sem legenda', 'Acompanhar a fala em velocidade normal', '¿Qué ha dicho?'],
    ]),
    ...bloco('situacoes', 'C1', [
      ['s-debate', 'Debater um tema difícil', 'Defender, ceder e rebater', 'Te doy la razón en parte, sin embargo…'],
      ['s-informe', 'Escrever relatório ou artigo', 'Texto longo, claro e bem organizado', 'Los datos apuntan a que…'],
      ['s-conferencia', 'Acompanhar aula ou palestra', 'Entender sem roteiro e tomar notas', 'Lo que da a entender es…'],
    ]),
    ...bloco('situacoes', 'C2', [
      ['s-mediar', 'Resumir e mediar', 'Explicar a alguém o que outros disseram', 'Lo que quiere decir es…'],
      ['s-literatura', 'Ler literatura no original', 'Estilo, ironia e o que fica nas entrelinhas', 'El narrador no es de fiar.'],
    ]),
  ],
};

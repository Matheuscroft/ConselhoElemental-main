/**
 * Referência de vacinas (ADR-030, pedida por Matheus em 23/12/2026): quais existem e para quê, para a pessoa conversar com o
 * veterinário. O app não monta calendário, não diz o que falta e não preenche data: quem decide é o veterinário. Resumo das `FONTES`,
 * em palavras nossas; mudar uma linha pede reler a fonte. Puro.
 */
import { chaveDoNome, vacinasDe } from './saude';
import type { Especie, RegistroDoBestiario, Vacina } from './tipos';

export const FONTES_DAS_VACINAS = [
  { id: 'wsava', nome: 'WSAVA, diretrizes de vacinação de cães e gatos, 2024 (em inglês)', url: 'https://wsava.org/wp-content/uploads/2024/05/2024-Guidelines-for-the-Vaccination-of-Dogs-and-Cats.pdf' },
  { id: 'sp', nome: 'Prefeitura de São Paulo, vacinação contra a raiva', url: 'https://prefeitura.sp.gov.br/web/saude/w/vigilancia_em_saude/controle_de_zoonoses/vacinacao_raiva' },
] as const;

export interface VacinaDeReferencia {
  id: string; nome: string; protege: string; /** Para quem costuma ser. */ quem: string;
  /** Como costuma vir na carteirinha: sugestões para o formulário. */ nomes: readonly string[];
  /** Reconhece o nome que a pessoa anotou, já sem acento e em minúsculas. */ acha: RegExp;
}

const RAIVA: VacinaDeReferencia = { id: 'raiva', nome: 'Raiva', protege: 'Doença que também passa para gente.', quem: 'Essencial onde há raiva. Em São Paulo, a partir dos 3 meses e todo ano.', nomes: ['Antirrábica'], acha: /raiva|rabic/ };
/** Só cachorro e gato: das outras espécies não temos fonte. */
export const VACINAS: Partial<Record<Especie, readonly VacinaDeReferencia[]>> = {
  cachorro: [
    { id: 'polivalente', nome: 'Polivalente (V8, V10)', protege: 'Cinomose, parvovirose e hepatite infecciosa.', quem: 'Essencial para todo cachorro.', nomes: ['V8', 'V10'], acha: /\bv ?(6|8|10|11|12)\b|octupla|decupla|polivalente|multipla|cinomose|parvo/ },
    RAIVA,
    { id: 'lepto', nome: 'Leptospirose', protege: 'Doença que também passa para gente.', quem: 'Essencial onde a doença é comum. Pergunte se já vem na polivalente.', nomes: ['Leptospirose'], acha: /lepto/ },
  ],
  gato: [
    { id: 'polivalente', nome: 'Polivalente (V3, V4, V5)', protege: 'Panleucopenia, calicivírus e herpesvírus.', quem: 'Essencial para todo gato.', nomes: ['V3', 'V4', 'V5'], acha: /\bv ?[345]\b|triplice|quadrupla|quintupla|polivalente|multipla|panleuco/ },
    RAIVA,
    { id: 'felv', nome: 'Leucemia felina (FeLV)', protege: 'O vírus da leucemia felina.', quem: 'Onde o vírus circula, para gatos com menos de 1 ano e para os que saem ou moram com quem sai. Pergunte se já vem na polivalente.', nomes: ['FeLV'], acha: /felv|leucemia/ },
  ],
};
export const COMO_COSTUMA_SER: readonly { titulo: string; texto: string }[] = [
  { titulo: 'Filhote', texto: 'As essenciais vão em várias doses, a cada 2 a 4 semanas, e a última cai com 16 semanas ou mais. Outra dose vem a partir das 26 semanas.' },
  { titulo: 'Adulto', texto: 'Muitas das essenciais protegem por anos, e a maioria das outras, por cerca de um ano. O intervalo de cada uma é o veterinário quem diz.' },
];

/** A última dose anotada que parece ser desta vacina. Sem dose, não diz nada: o app não sabe o que falta. */
export const doseAnotada = (referencia: VacinaDeReferencia, registros: readonly RegistroDoBestiario[], bichoId: string): (Vacina & { dia: string }) | undefined =>
  vacinasDe(registros, bichoId).find((item): item is Vacina & { dia: string } => !!item.dia && referencia.acha.test(chaveDoNome(item.nome)));

/** Os nomes que o formulário oferece: os que o bicho já tem e os da espécie, sem repetir. */
export function nomesDeVacina(especie: Especie | undefined, registros: readonly RegistroDoBestiario[], bichoId: string): string[] {
  const vistos = new Set<string>(), nomes = [...vacinasDe(registros, bichoId).map(item => item.nome), ...((especie && VACINAS[especie]) ?? []).flatMap(item => item.nomes)];
  return nomes.filter(nome => { const chave = chaveDoNome(nome); return !vistos.has(chave) && !!vistos.add(chave); }).slice(0, 8);
}

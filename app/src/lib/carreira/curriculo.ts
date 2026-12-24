/**
 * Carreira, fase 2 (ADR-034): o currículo e o portfólio. O currículo não guarda cópia de nada: guarda os dados que a pessoa escreve e o
 * que ela deixou de fora; o resto é lido na hora da trajetória, do Liceu, dos Idiomas e do portfólio. Só sai do app quando a pessoa copia,
 * manda ou imprime. Puro.
 */
import { artesDe, type ItemDoAtelie } from '@/lib/atelie/tipos';
import { niveisDe, type Idioma } from '@/lib/idiomas/idiomas';
import { cursosDe, type ItemDoLiceu } from '@/lib/liceu/tipos';
import { LIMITES, type CurriculoGuardado, type ItemDeLista, type RegistroDasListas, type TrabalhoDoPortfolio } from '@/lib/listas/tipos';
import type { Oficio } from '@/lib/oficio/jornada';
import type { Project } from '@/types';
import { ROTA_DA_CARREIRA, TEXTO_MAX, conferirLink, conferirPeriodo, doTipo, feitosDa, linha, paragrafo, pedirNome, periodoFalado, quandoFalado, semVazios, trajetoriaDe, type Item } from './regras';

export const ID_DO_CURRICULO = 'carreira:curriculo';
export const ROTA_DO_CURRICULO = `${ROTA_DA_CARREIRA}?ver=curriculo`, ROTA_DO_PORTFOLIO = `${ROTA_DA_CARREIRA}?ver=portfolio`;
export const RESUMO_MAX = TEXTO_MAX * 2;

export type Curriculo = Item<CurriculoGuardado>;
export type Trabalho = Item<TrabalhoDoPortfolio>;
export const curriculoDe = (registros: readonly RegistroDasListas[]): Curriculo | undefined => doTipo<CurriculoGuardado>('curriculo')(registros).find(item => item.id === ID_DO_CURRICULO);
export const trabalhosDe = (registros: readonly RegistroDasListas[]): Trabalho[] => doTipo<TrabalhoDoPortfolio>('trabalho')(registros).sort((a, b) => (b.carreira.quando ?? '').localeCompare(a.carreira.quando ?? '') || b.cadastro.localeCompare(a.cadastro));

// ── portfólio ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface EntradaDeTrabalho { nome: string; texto?: string; link?: string; quando?: string }
export function conferirTrabalho(entrada: EntradaDeTrabalho, hoje: string, de?: TrabalhoDoPortfolio['de']): Pick<ItemDeLista, 'nome'> & { carreira: TrabalhoDoPortfolio } {
  return { nome: pedirNome(entrada.nome, 'Dê um nome ao trabalho.'), carreira: semVazios<TrabalhoDoPortfolio>({ tipo: 'trabalho', texto: paragrafo(entrada.texto), link: conferirLink(entrada.link), quando: conferirPeriodo(entrada.quando, undefined, hoje).de, de }) };
}
export interface Sugestao extends EntradaDeTrabalho { onde: string; de: NonNullable<TrabalhoDoPortfolio['de']> }
type ObraLida = Pick<Project, 'id' | 'title' | 'status'> & { description?: string | null };
/** O que já está pronto em outros módulos e ainda não entrou: Grandes Obras concluídas e obras do Ateliê prontas ou no repertório. */
export function sugestoesDoPortfolio(registros: readonly RegistroDasListas[], projetos: readonly ObraLida[], atelie: readonly ItemDoAtelie[]): Sugestao[] {
  const ja = new Set(trabalhosDe(registros).flatMap(item => item.carreira.de ? `${item.carreira.de.modulo}:${item.carreira.de.id}` : [])), artes = new Map(artesDe(atelie).map(arte => [arte.id, arte.nome]));
  const todas: Sugestao[] = [
    ...projetos.filter(obra => obra.status === 'completed').map((obra): Sugestao => ({ nome: obra.title.slice(0, LIMITES.nome), texto: paragrafo(obra.description ?? undefined), onde: 'Grandes Obras', de: { modulo: 'obra', id: obra.id } })),
    ...atelie.flatMap((item): Sugestao[] => item.kind === 'obra' && (item.situacao === 'pronto' || item.situacao === 'repertorio') ? [{ nome: item.titulo.slice(0, LIMITES.nome), link: item.links?.[0], onde: ['Ateliê', artes.get(item.paiId)].filter(Boolean).join(' · '), de: { modulo: 'atelie', id: item.id } }] : []),
  ];
  return todas.filter(item => !ja.has(`${item.de.modulo}:${item.de.id}`));
}

// ── currículo ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface EntradaDeCurriculo { nome: string; objetivo?: string; contato?: string; resumo?: string; habilidades?: string }
export function conferirCurriculo(entrada: EntradaDeCurriculo, fora?: string[]): Pick<ItemDeLista, 'nome'> & { carreira: CurriculoGuardado } {
  return { nome: pedirNome(entrada.nome, 'Escreva seu nome.'), carreira: semVazios<CurriculoGuardado>({ tipo: 'curriculo', objetivo: linha(entrada.objetivo), contato: linha(entrada.contato, 200), resumo: entrada.resumo?.trim().slice(0, RESUMO_MAX) || undefined, habilidades: linha(entrada.habilidades, 300), fora }) };
}
export interface EntradaDoPapel { /** O que se escolhe pôr ou tirar. */ id: string; titulo: string; apoio?: string; linhas: { id: string; texto: string }[] }
export interface SecaoDoPapel { id: 'experiencia' | 'formacao' | 'idiomas' | 'trabalhos'; titulo: string; entradas: EntradaDoPapel[] }
export interface FontesDoCurriculo { registros: readonly RegistroDasListas[]; oficios: readonly Oficio[]; liceu: readonly ItemDoLiceu[]; idiomas: readonly Idioma[] }

/** "B1 a B2": do nível mais baixo ao mais alto entre as habilidades avaliadas. */
export function nivelDoIdioma(idioma: Pick<Idioma, 'escala' | 'nivelPorHabilidade'>): string {
  const escala = niveisDe(idioma), notas = Object.values(idioma.nivelPorHabilidade ?? {}).filter((nota): nota is string => !!nota && escala.includes(nota)).sort((a, b) => escala.indexOf(a) - escala.indexOf(b));
  return !notas.length ? '' : notas[0] === notas.at(-1) ? notas[0] : `${notas[0]} a ${notas.at(-1)}`;
}
/** Tudo que pode entrar, antes das escolhas. Curso que a pessoa pretende, trancou ou largou não é oferecido. */
export function tudoDoCurriculo({ registros, oficios, liceu, idiomas }: FontesDoCurriculo, hoje: string): SecaoDoPapel[] {
  const cursos = cursosDe(liceu).filter(curso => curso.situacao === 'concluido' || curso.situacao === 'cursando').sort((a, b) => (b.situacao === 'cursando' ? '9999' : b.conclusao ?? '').localeCompare(a.situacao === 'cursando' ? '9999' : a.conclusao ?? ''));
  const secoes: SecaoDoPapel[] = [
    { id: 'experiencia', titulo: 'Experiência', entradas: trajetoriaDe(registros, oficios, hoje).map(etapa => ({
      id: etapa.id, titulo: [etapa.cargo, etapa.empresa].filter(Boolean).join(', '), apoio: etapa.de || etapa.ate || etapa.atual ? periodoFalado(etapa, hoje).split(' · ')[0] : undefined,
      linhas: [...(etapa.registro?.nota ? [{ id: `${etapa.id}:nota`, texto: etapa.registro.nota }] : []), ...feitosDa(registros, etapa.id).map(feito => ({ id: feito.id, texto: feito.carreira.texto }))],
    })) },
    { id: 'formacao', titulo: 'Formação', entradas: cursos.map(curso => ({ id: curso.id, titulo: curso.titulo || curso.nome, apoio: [curso.instituicao, curso.situacao === 'cursando' ? 'em andamento' : curso.conclusao?.slice(0, 4)].filter(Boolean).join(', ') || undefined, linhas: [] })) },
    { id: 'idiomas', titulo: 'Idiomas', entradas: idiomas.map(idioma => ({ id: idioma.id, titulo: idioma.nome, apoio: nivelDoIdioma(idioma) || undefined, linhas: [] })) },
    { id: 'trabalhos', titulo: 'Trabalhos', entradas: trabalhosDe(registros).map(trabalho => ({ id: trabalho.id, titulo: trabalho.nome, apoio: trabalho.carreira.quando && quandoFalado(trabalho.carreira.quando), linhas: [trabalho.carreira.texto, trabalho.carreira.link].flatMap((texto, i) => texto ? [{ id: `${trabalho.id}:${i}`, texto }] : []) })) },
  ];
  return secoes.filter(secao => secao.entradas.length);
}
export interface PapelDoCurriculo { nome: string; objetivo?: string; contato?: string; resumo?: string; habilidades?: string; secoes: SecaoDoPapel[] }
/** O currículo como vai sair, sem o que a pessoa deixou de fora. */
export function papelDoCurriculo(curriculo: Curriculo, fontes: FontesDoCurriculo, hoje: string): PapelDoCurriculo {
  const { objetivo, contato, resumo, habilidades } = curriculo.carreira, fora = new Set(curriculo.carreira.fora);
  const secoes = tudoDoCurriculo(fontes, hoje).map(secao => ({ ...secao, entradas: secao.entradas.filter(entrada => !fora.has(entrada.id)).map(entrada => ({ ...entrada, linhas: entrada.linhas.filter(item => !fora.has(item.id)) })) })).filter(secao => secao.entradas.length);
  return { nome: curriculo.nome, objetivo, contato, resumo, habilidades, secoes };
}
export function curriculoEmTexto({ nome, objetivo, contato, resumo, habilidades, secoes }: PapelDoCurriculo): string {
  const bloco = (titulo: string, corpo: string) => `${titulo.toUpperCase()}\n${corpo}`;
  return [
    [nome, objetivo, contato].filter(Boolean).join('\n'), resumo && bloco('Resumo', resumo),
    ...secoes.flatMap(secao => {
      const corpo = secao.entradas.map(entrada => [[entrada.titulo, entrada.apoio && `(${entrada.apoio})`].filter(Boolean).join(' '), ...entrada.linhas.map(item => `- ${item.texto.replace(/\s*\n\s*/g, ' ')}`)].join('\n')).join(secao.entradas.some(entrada => entrada.linhas.length) ? '\n\n' : '\n');
      return [bloco(secao.titulo, corpo)];
    }), habilidades && bloco('Habilidades', habilidades),
  ].filter(Boolean).join('\n\n');
}

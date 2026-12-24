/**
 * Os papéis do Bestiário (ADR-030): a folha para quem fica com os bichos e o resumo para a consulta. São texto montado na hora, com o
 * que a pessoa já anotou, para ela ler e mandar. Nada fica guardado, nada paga e nada é interpretado. Puro.
 */
import { cuidadosDe, plantasDe, type ItemDoJardim, type Planta, type RegistroDoJardim } from '../jardim/tipos';
import { intervaloDaRega, relogioDaRega, relogioDoCuidado as relogioDoCuidadoDaPlanta, umidaAte } from '../jardim/rega';
import { avisoPara, toxicidadeDaPlanta } from '../jardim/toxicas';
import { diaEMes } from '../lacos/datas';
import { diasEntre, somarDias } from '../temporal/ultima-vez';
import { emUso, rotinaAberta } from './rotina';
import { chaveDoNome, consultasDe, pesoFalado, pesosDe, relogioDoCuidado, vacinasAbertas, vacinasDe } from './saude';
import { cuidadosDoBicho, ESPECIES, type Bicho, type ItemDaRotina, type ItemDoBestiario, type RegistroDoBestiario } from './tipos';

export interface Secao { titulo: string; linhas: string[] }
export interface Papel { titulo: string; apoio?: string; secoes: Secao[] }
export interface FonteDosPapeis {
  itens: readonly ItemDoBestiario[]; registros: readonly RegistroDoBestiario[]; habits: Parameters<typeof relogioDoCuidado>[1];
  jardim: readonly ItemDoJardim[]; regas: readonly RegistroDoJardim[];
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const curta = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
const inteira = (dia: string) => dia.split('-').reverse().join('/');
const juntar = (partes: readonly string[]) => partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0] ?? '';
const linhasDe = (texto: string) => texto.split('\n').map(linha => linha.trim());
/** Uma seção sem linhas não aparece. */
const secao = (titulo: string, linhas: readonly (string | false | undefined)[]): Secao[] => {
  const cheias = linhas.filter((linha): linha is string => !!linha);
  return cheias.length ? [{ titulo, linhas: cheias }] : [];
};
const nomeDaEspecie = (bicho: Bicho) => ESPECIES.find(especie => especie.id === bicho.ficha?.especie && especie.id !== 'outro')?.nome;

/** Texto simples, para o mensageiro ou o e-mail. */
export const papelEmTexto = ({ titulo, apoio, secoes }: Papel): string =>
  [[titulo, apoio].filter(Boolean).join('\n'), ...secoes.map(({ titulo: nome, linhas }) => [`${nome}:`, ...linhas.map(linha => `• ${linha}`)].join('\n'))].join('\n\n');

/** "Comida, 2 vezes ao dia, todos os dias". As datas do remédio só aparecem quando caem dentro do período. */
export function linhaDaRotina({ titulo, vezes, dias, comeco, fim }: Pick<ItemDaRotina, 'titulo' | 'vezes' | 'dias' | 'comeco' | 'fim'>, de = '', ate = '9999'): string {
  return [titulo, vezes === 1 ? '1 vez ao dia' : `${vezes} vezes ao dia`, dias?.length ? juntar(dias.map(dia => DIAS[dia])) : 'todos os dias',
    comeco && comeco > de && `a partir de ${curta(comeco)}`, fim && fim < ate && `até ${curta(fim)}`].filter(Boolean).join(', ');
}

/** O item vale em ao menos um dia do período. */
function valeNoPeriodo(item: ItemDaRotina, de: string, ate: string): boolean {
  const inicio = item.comeco && item.comeco > de ? item.comeco : de, fim = item.fim && item.fim < ate ? item.fim : ate;
  for (let dia = inicio, passo = 0; dia <= fim && passo < 7; dia = somarDias(dia, 1), passo++) if (!item.dias || item.dias.includes(new Date(`${dia}T12:00:00Z`).getUTCDay())) return true;
  return false;
}

/** Os dias de regar dentro do período, no ritmo da planta. Até a ida, quem rega é a pessoa: o relógio anda até lá. */
export function diasDeRegar(planta: Planta, registros: readonly RegistroDoJardim[], hoje: string, de: string, ate: string): string[] {
  const seguinte = (dia: string) => somarDias(dia, Math.max(1, intervaloDaRega(planta.rega, dia))), dias: string[] = [];
  let dia = [relogioDaRega(planta, registros, hoje).proximo ?? hoje, umidaAte(planta.id, registros, hoje) ?? hoje, hoje].sort().at(-1) as string;
  while (dia < de) dia = seguinte(dia);
  for (; dia <= ate; dia = seguinte(dia)) dias.push(dia);
  return dias;
}

export const LIMITE_DE_DIAS = 90;
/** O que está errado no período, ou vazio. */
export function erroDoPeriodo(de: string, ate: string, hoje: string): string {
  if (!de || !ate) return 'Escolha o dia da ida e o da volta.';
  if (de < hoje) return 'A ida já passou.';
  if (ate < de) return 'A volta vem depois da ida.';
  return diasEntre(de, ate) > LIMITE_DE_DIAS ? `A folha cobre até ${LIMITE_DE_DIAS} dias.` : '';
}

export interface PedidoDaAusencia { /** Os que ficam. */ bichos: readonly Bicho[]; de: string; ate: string; hoje: string; plantas: boolean; veterinario: boolean; recado?: string }

/** A folha para quem fica com os bichos: a rotina, o que cai no período e, se a pessoa quiser, as plantas. */
export function folhaDaAusencia({ bichos, de, ate, hoje, plantas, veterinario, recado = '' }: PedidoDaAusencia, { itens, registros, habits, jardim, regas }: FonteDosPapeis): Papel {
  const noPeriodo = (dia: string | null | undefined): dia is string => !!dia && dia >= de && dia <= ate;
  const dosBichos = bichos.flatMap(bicho => secao([bicho.apelido, nomeDaEspecie(bicho)?.toLowerCase()].filter(Boolean).join(', '), [
    ...rotinaAberta(itens, bicho.id).filter(item => valeNoPeriodo(item, de, ate)).map(item => linhaDaRotina(item, de, ate)),
    ...cuidadosDoBicho(itens, bicho.id).flatMap(cuidado => { const { proximo } = relogioDoCuidado(cuidado, habits, hoje); return noPeriodo(proximo) ? [`${cuidado.titulo}: ${curta(proximo)}`] : []; }),
    ...vacinasAbertas(registros, bicho.id).filter(vacina => noPeriodo(vacina.proxima)).map(vacina => `Vacina ${vacina.nome}: ${curta(vacina.proxima)}`),
    ...consultasDe(registros, bicho.id).filter(item => item.situacao === 'marcada' && noPeriodo(item.dia)).map(item => `Consulta, ${item.motivo}: ${curta(item.dia)}`),
    bicho.ficha?.ondeFica && `Onde fica: ${bicho.ficha.ondeFica}`,
    ...bicho.lembrar.map(linha => `Para lembrar: ${linha}`),
    veterinario && bicho.ficha?.veterinario && `Veterinário: ${bicho.ficha.veterinario}`,
  ]));
  const especies = bichos.map(bicho => bicho.ficha?.especie ?? 'outro');
  const dasPlantas = !plantas ? [] : plantasDe(jardim).filter(planta => !planta.guardada).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).flatMap(planta => {
    const dias = diasDeRegar(planta, regas, hoje, de, ate), { toxica } = toxicidadeDaPlanta(planta), aviso = toxica && avisoPara(toxica, especies);
    const tarefas = [
      dias.length > 0 && `regar em ${juntar(dias.map(curta))}`,
      ...cuidadosDe(jardim, planta.id).flatMap(cuidado => { const { proximo } = relogioDoCuidadoDaPlanta(cuidado, regas, hoje); return noPeriodo(proximo) ? [`${cuidado.titulo.toLowerCase()} em ${curta(proximo)}`] : []; }),
      aviso && aviso.nivel !== 'sem-informacao' && 'deixar longe dos bichos, faz mal a eles',
    ].filter(Boolean);
    return tarefas.length ? [`${planta.nome}${planta.lugar ? ` (${planta.lugar})` : ''}: ${tarefas.join('; ')}`] : [];
  });
  return {
    titulo: bichos.length ? `Cuidar de ${juntar(bichos.map(bicho => bicho.apelido))}` : 'Cuidar das plantas', apoio: de === ate ? inteira(de) : `De ${inteira(de)} a ${inteira(ate)}`,
    secoes: [...secao('Recado', linhasDe(recado)), ...dosBichos, ...secao('Plantas', dasPlantas)],
  };
}

const ULTIMOS_PESOS = 6, ULTIMAS_CONSULTAS = 3;
/** O resumo para levar ao veterinário: só o que está anotado, sem dizer se está certo, em dia ou atrasado. */
export function resumoDaConsulta(bicho: Bicho, { itens, registros, habits }: Pick<FonteDosPapeis, 'itens' | 'registros' | 'habits'>, hoje: string, notei = ''): Papel {
  const { ficha, nascimento } = bicho, vistas = new Set<string>();
  const doses = vacinasDe(registros, bicho.id).filter(item => { const chave = chaveDoNome(item.nome); return !!item.dia && !vistas.has(chave) && !!vistas.add(chave); });
  const rotina = rotinaAberta(itens, bicho.id).filter(item => emUso(item, hoje));
  return {
    titulo: `${bicho.apelido}, resumo para a consulta`, apoio: `Anotado até ${inteira(hoje)}`,
    secoes: [
      ...secao('O que notei', linhasDe(notei)),
      ...secao('Ficha', [
        [nomeDaEspecie(bicho), ficha?.raca].filter(Boolean).join(', '),
        [ficha?.sexo && (ficha.sexo === 'femea' ? 'Fêmea' : 'Macho'), ficha?.castrado === true && (ficha.sexo === 'macho' ? 'castrado' : ficha.sexo === 'femea' ? 'castrada' : 'com castração')].filter(Boolean).join(', '),
        nascimento && `Nasceu em ${diaEMes(nascimento)}${nascimento.ano ? ` de ${nascimento.ano}` : ''}`,
        ...bicho.lembrar,
      ]),
      ...secao('Peso', pesosDe(registros, bicho.id).slice(0, ULTIMOS_PESOS).map(item => `${inteira(item.dia)}: ${pesoFalado(item.gramas)}`)),
      ...secao('Última dose de cada vacina', doses.map(item => `${item.nome}: ${inteira(item.dia as string)}${item.lote ? `, lote ${item.lote}` : ''}`)),
      ...secao('Remédios agora', rotina.filter(item => item.tipo === 'remedio').map(item => linhaDaRotina(item))),
      ...secao('Última vez de cada cuidado', cuidadosDoBicho(itens, bicho.id).flatMap(item => { const { ultimo } = relogioDoCuidado(item, habits, hoje); return ultimo ? [`${item.titulo}: ${inteira(ultimo)}`] : []; })),
      ...secao('Rotina', rotina.filter(item => item.tipo !== 'remedio').map(item => linhaDaRotina(item))),
      ...secao('Últimas consultas', consultasDe(registros, bicho.id).filter(item => item.situacao === 'aconteceu').slice(0, ULTIMAS_CONSULTAS).map(item => `${inteira(item.dia)}: ${item.motivo}${item.nota ? `. ${item.nota.replace(/\s*\n\s*/g, ' ')}` : ''}`)),
    ],
  };
}

/**
 * O momento sugere (ADR-031, seção 17): poucas ideias para agora, cada uma com o motivo. Vem primeiro o que tem data (festa observada, Lua,
 * dia da semana da tradição, objeto a renovar) e, por último, uma prática do caminho ou da hora. É convite: não paga, não cobra e não
 * guarda nada. Quem já praticou hoje só recebe o que tem data. Os dias da semana e as horas são rascunho. Puro.
 */
import { diasEntre, somarDias } from '@/lib/metas-do-ceu/periodos';
import { caminhoDoCatalogo } from './caminhos';
import { consagradosDe, perguntaRenovar } from './consagrados';
import { comPlanetas, grupoDe, praticasDosCaminhos } from './meus-caminhos';
import { modeloPorId } from './modelos';
import { planetaDoDia } from './momento';
import { praticaPorId } from './praticas';
import { FOLGA, distancia, festaAnotada, festasEntre } from './roda';
import { feitosNoDia, rodaDe, type Caminho, type ItemDoAltar, type RegistroDoAltar, type Ritual } from './tipos';

/** `ritual` é o que a pessoa já tem, feito a partir do modelo; `roda` abre a página da festa. */
export type AcaoDeAgora = { tipo: 'pratica' | 'modelo' | 'ritual' | 'objeto' | 'roda'; id: string };
export interface Sugestao { id: string; /** O motivo, em cima. */ porque: string; titulo: string; resumo: string; acao: AcaoDeAgora }
export interface Agora { hoje: string; /** De 0 a 23. */ hora: number; /** Os caminhos à vista. */ caminhos: readonly Caminho[]; itens: readonly ItemDoAltar[]; registros: readonly RegistroDoAltar[] }

export const QUANTAS = 4;
/** O planeta do dia começa ao nascer do sol: antes desta hora, a sugestão poderia dizer outro que o cartão "O momento". */
const PLANETA_DESDE = 8;
interface DiaDaSemana { semana: number; nomes: readonly string[]; porque: string; pratica: string }
/** Pelo nome da tradição: o grupo junta várias, e cada uma tem o seu dia. */
export const DIAS_DA_SEMANA: readonly DiaDaSemana[] = [
  { semana: 0, nomes: ['Cristianismo', 'Católica popular', 'Sacramentais', 'Via-sacra, adoração, romaria'], porque: 'Hoje é domingo', pratica: 'celebracao' },
  { semana: 5, nomes: ['Islã'], porque: 'Sexta é dia da oração em comunidade', pratica: 'celebracao' },
  { semana: 5, nomes: ['Judaísmo'], porque: 'O Shabat começa hoje, ao pôr do sol', pratica: 'oracao' },
];
/** Para quem não escolheu um caminho do catálogo. */
export function daHora(hora: number): { porque: string; pratica: string } {
  return hora >= 5 && hora < 10 ? { porque: 'O dia está começando', pratica: 'saudar-sol' }
    : hora >= 10 && hora < 17 ? { porque: 'Uma pausa no meio do dia', pratica: 'respiracao' }
      : hora >= 17 && hora < 22 ? { porque: 'O dia está acabando', pratica: 'gratidao' } : { porque: 'Antes de dormir', pratica: 'nidra' };
}
const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);
const numeroDoDia = (dia: string) => Math.floor(Date.parse(`${dia}T12:00:00Z`) / 86_400_000);

export function sugestoesDeAgora({ hoje, hora, caminhos, itens, registros }: Agora): Sugestao[] {
  const feitos = feitosNoDia(registros, hoje), roda = rodaDe(itens), achadas: Sugestao[] = [];
  const rituais = itens.filter((item): item is Ritual => item.kind === 'ritual'), semana = new Date(`${hoje}T12:00:00Z`).getUTCDay();
  const fez = (pratica: string) => feitos.some(feito => feito.pratica === pratica);
  const daPratica = (id: string, porque: string) => { const pratica = praticaPorId(id); if (pratica && !fez(id)) achadas.push({ id: `pratica:${id}`, porque, titulo: pratica.nome, resumo: pratica.descricao, acao: { tipo: 'pratica', id } }); };
  /** Quem já tem o ritual feito daquele modelo não copia outro. */
  const doModelo = (id: string, porque: string, resumo?: string) => {
    const modelo = modeloPorId(id), meus = rituais.filter(ritual => ritual.modelo === id), meu = meus.find(ritual => !ritual.guardado);
    if (!modelo || feitos.some(feito => meus.some(ritual => ritual.id === feito.paiId))) return;
    achadas.push({ id: `modelo:${id}`, porque, titulo: meu?.nome ?? modelo.nome, resumo: resumo ?? modelo.resumo, acao: meu ? { tipo: 'ritual', id: meu.id } : { tipo: 'modelo', id } });
  };

  const perto = festasEntre({ observa: ['sabas', 'cheia', 'nova'], hemisferio: roda?.hemisferio ?? 'south' }, somarDias(hoje, -FOLGA), somarDias(hoje, FOLGA)).filter(festa => !festaAnotada(registros, festa.chave));
  // As Luas são do dia; os sabás, só de quem observa, e valem também nos dias de folga.
  const observaSabas = !!roda?.observa.includes('sabas'), soAbraamicas = caminhos.length > 0 && caminhos.every(caminho => grupoDe(caminho) === 'crista');
  const sabas = observaSabas ? perto.filter(festa => !/^(cheia|nova):/.test(festa.chave)) : [];
  for (const festa of sabas.filter(item => item.dia === hoje)) doModelo(`saba-${festa.chave.split(':')[0]}`, `Hoje é ${festa.nome}`);
  for (const fase of ['cheia', 'nova'] as const) if (perto.some(festa => festa.chave.startsWith(`${fase}:`) && festa.dia === hoje) && (!soAbraamicas || roda?.observa.includes(fase))) doModelo(`lua-${fase}`, `Hoje é Lua ${fase}`);
  for (const dia of DIAS_DA_SEMANA) if (dia.semana === semana && caminhos.some(caminho => dia.nomes.includes(caminhoDoCatalogo(caminho.catalogo)?.nome ?? ''))) daPratica(dia.pratica, dia.porque);
  for (const festa of sabas.filter(item => item.dia !== hoje)) {
    const faltam = diasEntre(hoje, festa.dia), id = festa.chave.split(':')[0];
    if (faltam > 0) achadas.push({ id: `roda:${id}`, porque: faltam === 1 ? 'Falta 1 dia' : `Faltam ${faltam} dias`, titulo: `Preparar ${festa.nome}`, resumo: `${festa.detalhe}. Veja costumes e o que juntar.`, acao: { tipo: 'roda', id } });
    else doModelo(`saba-${id}`, `${festa.nome} foi ${distancia(hoje, festa.dia)}`, 'Ainda dá tempo de celebrar.');
  }
  for (const objeto of consagradosDe(itens).filter(item => perguntaRenovar(item, hoje)).slice(0, 1)) achadas.push({ id: `objeto:${objeto.id}`, porque: 'Chegou a data que você marcou', titulo: `Renovar: ${objeto.nome}`, resumo: 'Só se fizer sentido: ele continua valendo igual.', acao: { tipo: 'objeto', id: objeto.id } });
  if (hora >= PLANETA_DESDE && comPlanetas(caminhos) && caminhos.some(caminho => grupoDe(caminho) === 'hermetica')) { const planeta = planetaDoDia(hoje); doModelo('dia-do-planeta', `Hoje é dia ${planeta.de}`, `${maiuscula(planeta.temas)}.`); }

  if (!feitos.length) {
    // Só o que dá para fazer agora, sem depender de ninguém. Muda a cada dia.
    const praticas = praticasDosCaminhos(caminhos).filter(id => praticaPorId(id)?.quem === 'sozinho'), vez = numeroDoDia(hoje);
    if (praticas.length) for (let i = 0; i < 2; i++) { const id = praticas[(vez + i) % praticas.length], dele = caminhos.find(caminho => praticasDosCaminhos([caminho]).includes(id)); daPratica(id, `Do seu caminho: ${dele?.nome}`); }
    else { const { porque, pratica } = daHora(hora); daPratica(pratica, porque); }
  }
  return achadas.filter((item, ordem) => achadas.findIndex(outra => outra.id === item.id) === ordem).slice(0, QUANTAS);
}

/**
 * Vícios (ADR-041), dentro da Enfermaria. Desligado até a pessoa escolher o que acompanhar. Um deslize apaga só a luz daquele dia:
 * nada volta ao zero. Dia sem anotar não conta como "sem". Não paga, não tira ponto e não mexe no Prana. Puro.
 */
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import type { AjustesDoVicio, DiaDoVicio, MetaDoVicio, RegistroDaEnfermaria, TipoDeVicio } from './tipos';

export const ROTA_DOS_VICIOS = '/enfermaria/vicios';

export interface InfoDoVicio { id: TipoDeVicio; nome: string; /** O botão que anota. */ fiz: string; um: string; uns: string; /** Dá para contar dinheiro. */ preco?: true }
export const VICIOS: ReadonlyArray<InfoDoVicio> = [
  { id: 'cigarro', nome: 'Cigarro', fiz: 'Fumei', um: 'cigarro', uns: 'cigarros', preco: true },
  { id: 'vape', nome: 'Cigarro eletrônico', fiz: 'Usei', um: 'vez', uns: 'vezes' },
  { id: 'bebida', nome: 'Bebida', fiz: 'Bebi', um: 'dose', uns: 'doses', preco: true },
  { id: 'redes', nome: 'Redes sociais', fiz: 'Me perdi no feed', um: 'vez', uns: 'vezes' },
  { id: 'apostas', nome: 'Apostas', fiz: 'Apostei', um: 'aposta', uns: 'apostas', preco: true },
  { id: 'outro', nome: 'Outro', fiz: 'Usei', um: 'vez', uns: 'vezes', preco: true },
];
export const METAS: ReadonlyArray<{ id: MetaDoVicio; nome: string; diz: string }> = [
  { id: 'observar', nome: 'Só observar', diz: 'Anotar por uns dias e ver quando acontece. Sem meta.' },
  { id: 'diminuir', nome: 'Diminuir', diz: 'Você escolhe um limite por dia.' },
  { id: 'parar', nome: 'Parar', diz: 'Cada dia sem fica aceso, mesmo se outro apagar.' },
];
export const PUXA: ReadonlyArray<{ id: string; nome: string }> = [
  { id: 'estresse', nome: 'Estresse' }, { id: 'briga', nome: 'Briga' }, { id: 'tedio', nome: 'Tédio' }, { id: 'tristeza', nome: 'Tristeza' }, { id: 'festa', nome: 'Festa ou bar' },
  { id: 'companhia', nome: 'Gente usando perto' }, { id: 'cafe', nome: 'Café' }, { id: 'cansaco', nome: 'Cansaço' }, { id: 'nada', nome: 'Não sei' },
];
/** O que fazer da próxima vez. */
export const SAIDAS: ReadonlyArray<{ id: string; nome: string }> = [
  { id: 'sair', nome: 'Sair de perto' }, { id: 'ligar', nome: 'Ligar para alguém' }, { id: 'agua', nome: 'Beber água' }, { id: 'caminhar', nome: 'Caminhar um pouco' }, { id: 'banho', nome: 'Tomar banho' }, { id: 'sopro', nome: 'Respirar no Sopro' },
];
export const PARTES_DO_DIA = ['de madrugada', 'de manhã', 'à tarde', 'à noite'] as const;
export const parteDoDia = (hora: number) => hora < 5 ? 0 : hora < 12 ? 1 : hora < 18 ? 2 : 3;

/** Segundos da onda no guia. A cartilha antitabagismo diz que a vontade de fumar raramente passa disso. */
export const TEMPO_DA_ONDA = 300;
const FALAS: ReadonlyArray<[number, string]> = [
  [0, 'Ela está vindo. Você não precisa fazer nada.'], [.16, 'Repare onde ela aparece no corpo.'], [.33, 'Ela sobe. Fique no barco.'],
  [.5, 'Aqui é o alto. Daqui ela só desce.'], [.66, 'Está passando por baixo de você.'], [.83, 'O mar está baixando.'], [1, 'Passou?'],
];
export const falaDaOnda = (anda: number) => FALAS.reduce((fala, [de, texto]) => anda >= de ? texto : fala, FALAS[0][1]);
/** Quatro segundos entrando, seis saindo: nada se segura nem se apressa. */
export const arDaOnda = (segundos: number) => { const t = segundos % 10; return t < 4 ? { entra: true, cheio: t / 4 } : { entra: false, cheio: 1 - (t - 4) / 6 }; };

export const NOME_MAXIMO = 30, PORQUE_MAXIMO = 120, QUANTOS_MAXIMO = 200, PRECO_MAXIMO = 100_000, DIAS_DO_ARCO = 30;
export const nomeDoPuxao = (id: string) => PUXA.find(item => item.id === id)?.nome ?? '';
export const nomeDaSaida = (id: string | undefined) => SAIDAS.find(item => item.id === id)?.nome ?? '';
export const infoDoVicio = (vicio: Pick<AjustesDoVicio, 'tipo'>) => VICIOS.find(item => item.id === vicio.tipo) ?? VICIOS[VICIOS.length - 1];
export const nomeDoVicio = (vicio: Pick<AjustesDoVicio, 'tipo' | 'nome'>) => vicio.nome || infoDoVicio(vicio).nome;
export const contaDoVicio = (vicio: Pick<AjustesDoVicio, 'tipo'>, n: number) => `${n} ${n === 1 ? infoDoVicio(vicio).um : infoDoVicio(vicio).uns}`;

// ---------- O que está guardado ----------

export const ehDosVicios = (registro: RegistroDaEnfermaria): registro is AjustesDoVicio | DiaDoVicio => registro.kind === 'nota' && 'vicio' in registro;
export const idDoVicio = (chave: string) => `vicio:${chave}`;
export const idDoDiaDoVicio = (vicioId: string, dia: string) => `${vicioId}:${dia}`;
const ajustes = (registros: readonly RegistroDaEnfermaria[]) => registros.filter((r): r is AjustesDoVicio => ehDosVicios(r) && r.vicio === 'ajustes').sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || a.id.localeCompare(b.id));
export const vicioPorId = (registros: readonly RegistroDaEnfermaria[], id: string) => ajustes(registros).find(item => item.id === id);
/** Os que a pessoa acompanha agora. */
export const viciosDe = (registros: readonly RegistroDaEnfermaria[]) => ajustes(registros).filter(item => item.ligado);
/** Desligados, com o que foi anotado guardado. */
export const viciosGuardados = (registros: readonly RegistroDaEnfermaria[]) => ajustes(registros).filter(item => !item.ligado);
export const temVicioLigado = (registros: readonly RegistroDaEnfermaria[]) => registros.some(r => ehDosVicios(r) && r.vicio === 'ajustes' && r.ligado);
export const diasDoVicio = (registros: readonly RegistroDaEnfermaria[], id: string) => registros.filter((r): r is DiaDoVicio => ehDosVicios(r) && r.vicio === 'dia' && r.de === id).sort((a, b) => a.dia.localeCompare(b.dia));

// ---------- Conferir antes de guardar ----------

const inteiro = (n: number | undefined, maximo: number) => n !== undefined && Number.isInteger(n) && n >= 0 && n <= maximo;
export type EntradaDoVicio = Pick<AjustesDoVicio, 'meta' | 'limite' | 'costume' | 'preco' | 'porque' | 'nome'>;
export function conferirVicio(tipo: TipoDeVicio, entrada: EntradaDoVicio): EntradaDoVicio {
  const info = VICIOS.find(item => item.id === tipo), meta = METAS.find(item => item.id === entrada.meta)?.id;
  if (!info || !meta) throw new Error('Escolha o que acompanhar e o que você quer.');
  const nome = tipo === 'outro' ? entrada.nome?.trim().slice(0, NOME_MAXIMO) : undefined;
  if (tipo === 'outro' && !nome) throw new Error('Dê um nome, do jeito que você chama.');
  if (meta === 'diminuir' && !inteiro(entrada.limite, QUANTOS_MAXIMO)) throw new Error(`Escolha um limite de 0 a ${QUANTOS_MAXIMO} por dia.`);
  if (entrada.costume !== undefined && !(inteiro(entrada.costume, QUANTOS_MAXIMO) && entrada.costume > 0)) throw new Error(`Diga quantos por dia, de 1 a ${QUANTOS_MAXIMO}, ou deixe vazio.`);
  if (entrada.preco !== undefined && !(Number.isInteger(entrada.preco) && entrada.preco > 0 && entrada.preco <= PRECO_MAXIMO)) throw new Error('Confira o preço, ou deixe vazio.');
  return {
    nome, meta, limite: inteiro(entrada.limite, QUANTOS_MAXIMO) ? entrada.limite : undefined,
    costume: info.preco ? entrada.costume : undefined, preco: info.preco ? entrada.preco : undefined, porque: entrada.porque?.trim().slice(0, PORQUE_MAXIMO) || undefined,
  };
}

/** O que muda num dia. */
export type ConteudoDoDia = Omit<DiaDoVicio, 'id' | 'kind' | 'vicio' | 'de' | 'dia'>;
/** Um registro por dia. Sem nada anotado, devolve `null`: o dia sai. */
export function conferirDiaDoVicio(vicio: AjustesDoVicio, dia: string, { quantos, vontades = 0, passaram = 0, puxou = {}, horas }: ConteudoDoDia, hoje: string): DiaDoVicio | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia > hoje || dia < vicio.desde) throw new Error('Escolha um dia desde que você começou a acompanhar.');
  if (quantos !== undefined && !inteiro(quantos, QUANTOS_MAXIMO)) throw new Error(`Anote de 0 a ${QUANTOS_MAXIMO}.`);
  const certos = Object.fromEntries(PUXA.flatMap(({ id }) => puxou[id] > 0 ? [[id, Math.trunc(puxou[id])]] : [])), temPuxao = Object.keys(certos).length > 0;
  if (quantos === undefined && !vontades && !temPuxao) return null;
  return {
    id: idDoDiaDoVicio(vicio.id, dia), kind: 'nota', vicio: 'dia', de: vicio.id, dia, ...(quantos === undefined ? {} : { quantos }),
    ...(vontades ? { vontades, passaram: Math.min(vontades, passaram) } : {}), ...(temPuxao ? { puxou: certos } : {}), ...(horas?.some(Boolean) ? { horas } : {}),
  };
}

// ---------- Cada toque ----------

const maisUmaHora = (horas: number[] | undefined, hora: number) => PARTES_DO_DIA.map((_, i) => (horas?.[i] ?? 0) + (i === parteDoDia(hora) ? 1 : 0));
/** "Fumei", "Bebi". Dentro da onda, a vontade também conta, só que não passou. */
export const maisUm = (antes: ConteudoDoDia | undefined, hora: number, naOnda = false): ConteudoDoDia =>
  ({ ...antes, quantos: Math.min(QUANTOS_MAXIMO, (antes?.quantos ?? 0) + 1), vontades: (antes?.vontades ?? 0) + (naOnda ? 1 : 0), horas: maisUmaHora(antes?.horas, hora) });
export const vontadeQuePassou = (antes: ConteudoDoDia | undefined, hora: number): ConteudoDoDia =>
  ({ ...antes, vontades: (antes?.vontades ?? 0) + 1, passaram: (antes?.passaram ?? 0) + 1, horas: maisUmaHora(antes?.horas, hora) });
/** Troca o que puxou, sem contar duas vezes quem mudou de ideia. */
export function comPuxao(antes: ConteudoDoDia | undefined, novo: string, antigo?: string): ConteudoDoDia {
  const puxou = { ...antes?.puxou };
  if (antigo && puxou[antigo]) puxou[antigo] -= 1;
  puxou[novo] = (puxou[novo] ?? 0) + 1;
  return { ...antes, puxou };
}

// ---------- O que a página mostra ----------

export interface DiaNoArco { dia: string; /** `undefined` é dia sem anotar. */ quantos?: number }
export interface QuadroDoVicio {
  /** Os últimos 30 dias, ou desde que começou, do mais antigo até hoje. */
  dias: DiaNoArco[];
  anotados: number; sem: number;
  /** Os últimos sete, para as barras. */
  semana: DiaNoArco[]; anotadosNaSemana: number; dentro: number; media: number;
  hoje?: number; ontemVago: boolean;
  /** Em centavos, só dos dias anotados. */
  poupado: number;
  puxou: Array<{ id: string; n: number }>; parte?: string; vontades: number; passaram: number;
}
export function quadroDoVicio(vicio: AjustesDoVicio, dias: readonly DiaDoVicio[], hoje: string): QuadroDoVicio {
  const por = new Map(dias.map(d => [d.dia, d])), quantos = Math.min(DIAS_DO_ARCO, Math.max(1, diasEntre(vicio.desde, hoje) + 1));
  const arco = Array.from({ length: quantos }, (_, i): DiaNoArco => { const dia = somarDias(hoje, i - quantos + 1); return { dia, quantos: por.get(dia)?.quantos }; });
  const ditos = arco.flatMap(d => d.quantos ?? []), semana = arco.slice(-7), daSemana = semana.flatMap(d => d.quantos ?? []);
  const soma: Record<string, number> = {}, horas = [0, 0, 0, 0]; let vontades = 0, passaram = 0;
  for (const { dia } of arco) {
    const d = por.get(dia); if (!d) continue;
    vontades += d.vontades ?? 0; passaram += d.passaram ?? 0;
    for (const [id, n] of Object.entries(d.puxou ?? {})) soma[id] = (soma[id] ?? 0) + n;
    d.horas?.forEach((n, i) => { horas[i] += n; });
  }
  const cheia = Math.max(...horas), ontem = somarDias(hoje, -1), { limite, costume, preco } = vicio;
  return {
    dias: arco, anotados: ditos.length, sem: ditos.filter(n => n === 0).length,
    semana, anotadosNaSemana: daSemana.length, dentro: limite === undefined ? 0 : daSemana.filter(n => n <= limite).length, media: daSemana.length ? daSemana.reduce((s, n) => s + n, 0) / daSemana.length : 0,
    hoje: por.get(hoje)?.quantos, ontemVago: ontem >= vicio.desde && por.get(ontem)?.quantos === undefined,
    poupado: costume && preco ? Math.max(0, dias.reduce((s, d) => d.quantos === undefined ? s : s + costume - d.quantos, 0) * preco) : 0,
    puxou: Object.entries(soma).map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id)),
    // Pouca anotação ou empate não vira "mais à noite".
    parte: cheia >= 3 && horas.filter(n => n === cheia).length === 1 ? PARTES_DO_DIA[horas.indexOf(cheia)] : undefined, vontades, passaram,
  };
}
/** O plano que aparece na onda: o do que mais puxa, entre os que têm plano. */
export const planoDaOnda = (vicio: AjustesDoVicio, puxou: QuadroDoVicio['puxou']) => {
  const planos = vicio.planos ?? {};
  return nomeDaSaida(planos[puxou.find(({ id }) => planos[id])?.id ?? Object.keys(planos)[0]]);
};

// ---------- Ajuda ----------

export type AjudaId = 'fumo' | 'caps' | 'sos' | 'cvv';
export const AJUDA: Record<AjudaId, { titulo: string; texto: string; /** Para ligar com um toque. */ fone?: string }> = {
  fumo: { titulo: 'Quer ajuda para parar de fumar?', texto: 'O SUS trata de graça na unidade básica de saúde. Tem conversa em grupo ou só com você e, se precisar, adesivo, goma ou remédio.' },
  caps: { titulo: 'CAPS AD', texto: 'Atende de graça quem tem problema com álcool e outras drogas. É só chegar: a primeira conversa não precisa de consulta marcada. Onde não houver, a unidade básica encaminha.' },
  sos: { titulo: 'Emergência: SAMU', texto: 'Tremor forte, confusão, convulsão, ou ver e ouvir o que não está ali, depois de parar de beber.', fone: '192' },
  cvv: { titulo: 'Precisa conversar agora?', texto: 'O CVV escuta de graça, a qualquer hora, pelo telefone.', fone: '188' },
};
export const ajudaPara = (tipo: TipoDeVicio): AjudaId[] => tipo === 'bebida' ? ['sos', 'caps', 'cvv'] : tipo === 'redes' || tipo === 'apostas' ? ['cvv'] : tipo === 'outro' ? ['caps', 'cvv'] : ['fumo', 'cvv'];
export const AVISO_DA_BEBIDA = 'Quem bebe muito todos os dias não deve parar de uma vez e sem ajuda: pode dar tremor, confusão e convulsão. Procure antes uma unidade de saúde ou o CAPS AD.';
export const FONTES: ReadonlyArray<{ nome: string; url: string }> = [
  { nome: 'Ministério da Saúde: CAPS', url: 'https://www.gov.br/saude/pt-br/composicao/saes/desmad/raps/caps' },
  { nome: 'Agência Gov, 2026: parar de fumar no SUS', url: 'https://agenciagov.ebc.com.br/noticias/202605/mais-de-2-5-milhoes-de-brasileiros-buscaram-tratamento-para-parar-de-fumar-no-sus-em-2025' },
  { nome: 'Cartilha antitabagismo, Unifei, 2022', url: 'https://prgp.unifei.edu.br/wp-content/uploads/2022/08/CARTILHA-ANTITABAGISMO.pdf' },
  { nome: 'TelessaúdeRS: abstinência de álcool', url: 'https://www.ufrgs.br/telessauders/perguntas/como-realizar-o-manejo-ambulatorial-farmacologico-da-abstinencia-alcoolica/' },
  { nome: 'Larimer, Palmer e Marlatt, 1999: prevenção da recaída', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6760427' },
  { nome: 'Smokefree.gov: a vontade de fumar', url: 'https://smokefree.gov/challenges-when-quitting/cravings-triggers/how-manage-cravings' },
  { nome: 'CVV: relatório de 2026', url: 'https://cvv.org.br/wp-content/uploads/2026/08/RelatorioCVV_2Tri_2026.pdf' },
];

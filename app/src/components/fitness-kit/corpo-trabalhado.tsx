/**
 * Corpo trabalhado (ADR-021): o que cada músculo recebeu na semana ou no mês, separado por tipo, num mapa de frente e de
 * costas. O texto é o caminho principal: cada região tem foco e toque, e as listas dizem o mesmo que o desenho.
 * Mostra, não orienta. Não toca em pontuação.
 */
import { useId, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { SaudePainel } from './saude-painel';
import { useSaudeLuz } from './saude-luz';
import { ALTURA, LARGURA, regioes } from '@/lib/enfermaria/desenho';
import type { Vista } from '@/lib/enfermaria/corpo';
import { useWeekStartsOnPreference } from '@/lib/temporal';
import { MUSCLE_LABELS } from '@/lib/workout/workout-labels';
import {
  ABAS_DO_CORPO, DIAS_DA_ULTIMA_VEZ, ESFORCO_QUE_CONTA, corpoDoPeriodo, fatiaDoMusculo, nivelDoMusculo, totalDaAba,
  type AbaDoCorpo, type ContaDaAba, type NivelDoMusculo,
} from '@/lib/workout/corpo-trabalhado';
import { GRUPOS_DO_MAPA, regioesMusculares } from '@/lib/workout/mapa-musculos';
import { minutosDeDanca } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import type { MuscleGroupId } from '@/types/workout';
import './corpo-trabalhado.css';

type Periodo = 'week' | 'month';

const NOME_DA_ABA: Record<AbaDoCorpo, string> = { forca: 'Força', cardio: 'Cardio', alongamento: 'Alongamento' };
const NOME_LONGO_DA_ABA: Record<AbaDoCorpo, string> = { forca: 'da força', cardio: 'do cardio', alongamento: 'do alongamento' };
const COMO_CONTA: Record<AbaDoCorpo, string> = {
  forca: `Séries com esforço ${ESFORCO_QUE_CONTA}/10 ou mais. Série inteira no músculo treinado diretamente, meia série no treinado de forma indireta.`,
  cardio: 'Minutos ativos de corrida, ciclismo, natação, lutas e condicionamento. Minuto inteiro no músculo principal, meio minuto no que ajuda.',
  alongamento: 'Minutos nas posturas de yoga e nos exercícios de mobilidade. Minuto inteiro no que a postura mais alonga, meio minuto no que alonga também.',
};
const NOME_DO_NIVEL: Record<NivelDoMusculo, string> = { nada: 'não apareceu', pouco: 'pouco', medio: 'médio', muito: 'muito' };

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function quantidade(valor: number, aba: AbaDoCorpo): string {
  const unidade = aba === 'forca' ? (valor === 1 ? 'série' : 'séries') : (valor === 1 ? 'minuto' : 'minutos');
  return `${numero(aba === 'forca' ? valor : Math.round(valor * 10) / 10)} ${unidade}`;
}
const DIA = 86_400_000;
const meiaNoite = (momento: number) => { const d = new Date(momento); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const SEM_ULTIMA_VEZ = `Não apareceu nos últimos ${DIAS_DA_ULTIMA_VEZ} dias`;
function quando(momento: number, hoje: number): string {
  const dias = Math.round((meiaNoite(hoje) - meiaNoite(momento)) / DIA);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  const data = new Date(momento);
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  return `${semana}, ${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')} (há ${dias} dias)`;
}

/** As hachuras são horizontais, para não lembrar os pontos e as listras diagonais da Enfermaria. */
function Padroes({ prefixo, cor }: { prefixo: string; cor: string }) {
  return <defs>
    <pattern id={`${prefixo}-pouco`} width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill={cor} fillOpacity=".12" /><rect y="2.5" width="6" height="1.2" fill={cor} />
    </pattern>
    <pattern id={`${prefixo}-medio`} width="3" height="3" patternUnits="userSpaceOnUse">
      <rect width="3" height="3" fill={cor} fillOpacity=".25" /><rect y="0.8" width="3" height="1.4" fill={cor} />
    </pattern>
  </defs>;
}

function pintura(prefixo: string, nivel: NivelDoMusculo, cor: string) {
  switch (nivel) {
    case 'muito': return { fill: cor, stroke: cor, strokeWidth: 1 };
    case 'medio': return { fill: `url(#${prefixo}-medio)`, stroke: cor, strokeWidth: 1 };
    case 'pouco': return { fill: `url(#${prefixo}-pouco)`, stroke: cor, strokeWidth: 1 };
    default: return { fill: 'transparent', stroke: cor, strokeWidth: 1, strokeDasharray: '3 2.5', strokeOpacity: 0.7 };
  }
}

function Amostra({ nivel, cor }: { nivel: NivelDoMusculo; cor: string }) {
  const prefixo = useId().replace(/:/g, '');
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="ct-amostra">
    <Padroes prefixo={prefixo} cor={cor} />
    <rect x="2" y="2" width="16" height="16" rx="0" {...pintura(prefixo, nivel, cor)} />
  </svg>;
}

interface Leitura { musculo: MuscleGroupId; valor: number; fatia: number; nivel: NivelDoMusculo; ultima?: number }

const CHAVE_DA_DANCA = 'corpo-trabalhado-danca';

export function CorpoTrabalhado({ order = 3 }: { order?: number }) {
  const [periodo, setPeriodo] = useState<Periodo>('week');
  const [aba, setAba] = useState<AbaDoCorpo>('forca');
  const [escolhido, setEscolhido] = useState<MuscleGroupId | null>(null);
  const { weekStartsOn } = useWeekStartsOnPreference();
  const sessoes = useWorkoutStore((state) => state.nativeHistory);
  const catalogo = useWorkoutStore((state) => state.nativeCatalog);
  const itensDoAtelie = useAppStore((state) => state.atelieItens), registrosDoAtelie = useAppStore((state) => state.atelieRegistros);
  // Ligação opcional com o Ateliê (ADR-022): só neste aparelho, desligada até a pessoa pedir. Não paga nada.
  const [comDanca, setComDanca] = useState(() => { try { return window.localStorage.getItem(CHAVE_DA_DANCA) === '1'; } catch { return false; } });
  const danca = useMemo(() => minutosDeDanca(itensDoAtelie, registrosDoAtelie), [itensDoAtelie, registrosDoAtelie]);
  const luz = useSaudeLuz();
  const prefixo = useId().replace(/:/g, '');
  // O relógio de quando o painel abriu; volta a ler ao trocar o período ou chegar treino novo.
  const [agora, setAgora] = useState(() => new Date());
  const [base, setBase] = useState({ sessoes, periodo });
  if (base.sessoes !== sessoes || base.periodo !== periodo) { setBase({ sessoes, periodo }); setAgora(new Date()); }

  const dados = useMemo(() => corpoDoPeriodo(sessoes, catalogo, { granularity: periodo, now: agora, weekStartsOn: weekStartsOn === 1 ? 1 : 0, danca: comDanca ? danca : [] }),
    [sessoes, catalogo, periodo, agora, weekStartsOn, comDanca, danca]);
  const conta: ContaDaAba = dados.atual[aba];
  const maximo = Math.max(0, ...Object.values(conta.musculos).map((valor) => valor ?? 0));
  const leituras: Leitura[] = GRUPOS_DO_MAPA.map((musculo) => {
    const valor = conta.musculos[musculo] ?? 0;
    return { musculo, valor, fatia: fatiaDoMusculo(conta, musculo), nivel: nivelDoMusculo(valor, maximo), ultima: dados.ultimaVez[aba][musculo] };
  });
  const porMusculo = new Map(leituras.map((leitura) => [leitura.musculo, leitura]));
  const mais = leituras.filter((l) => l.valor > 0).sort((a, b) => b.valor - a.valor).slice(0, 5);
  const poucos = leituras.filter((l) => l.nivel === 'nada' || l.nivel === 'pouco').sort((a, b) => a.valor - b.valor || (a.ultima ?? 0) - (b.ultima ?? 0));
  const temAlgo = ABAS_DO_CORPO.some((a) => dados.atual[a].feito > 0 || dados.atual[a].semPerfil > 0) || dados.atual.relaxamentoMinutos > 0;
  const temHistorico = Object.values(dados.ultimaVez).some((porAba) => Object.keys(porAba).length > 0);
  const noPeriodo = periodo === 'week' ? 'na semana' : 'no mês';
  const anterior = periodo === 'week' ? { trecho: 'da semana passada', inteiro: 'na semana passada' } : { trecho: 'do mês passado', inteiro: 'no mês passado' };
  const hoje = agora.getTime();

  const descricao = (l: Leitura) => `${MUSCLE_LABELS[l.musculo]}: ${l.valor > 0 ? `${quantidade(l.valor, aba)} ${noPeriodo}, ${Math.round(l.fatia)}% ${NOME_LONGO_DA_ABA[aba]}` : `não apareceu ${noPeriodo}`}. ${l.ultima == null ? SEM_ULTIMA_VEZ : `Última vez: ${quando(l.ultima, hoje)}`}.`;
  const tocar = (musculo: MuscleGroupId) => setEscolhido((atual) => atual === musculo ? null : musculo);
  const teclar = (evento: KeyboardEvent, musculo: MuscleGroupId) => {
    if (evento.key === 'Enter' || evento.key === ' ') { evento.preventDefault(); tocar(musculo); }
  };

  const totalAtual = conta.feito, totalAnterior = dados.anterior[aba].feito;
  const comparacao = totalAtual === 0 && totalAnterior === 0 ? null
    : `${quantidade(totalAtual, aba)} ${dados.emAndamento ? 'até agora' : noPeriodo}; ${dados.emAndamento ? `no mesmo trecho ${anterior.trecho}` : anterior.inteiro}, ${quantidade(totalAnterior, aba)}.`;
  const escolhidoLeitura = escolhido ? porMusculo.get(escolhido) : undefined;
  const exerciciosDoEscolhido = escolhido ? Object.entries(conta.exercicios[escolhido] ?? {}).sort((a, b) => b[1] - a[1]) : [];

  const mapa = (vista: Vista) => <figure className="ct-vista">
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="group" aria-label={vista === 'frente' ? 'Músculos vistos de frente' : 'Músculos vistos de costas'}>
      <Padroes prefixo={`${prefixo}-${vista}`} cor={luz.acento} />
      {regioes(vista).map((r) => <path key={r.chave} d={r.d} className="ct-silhueta" aria-hidden="true" />)}
      {regioesMusculares(vista).map((r) => {
        const l = porMusculo.get(r.musculo);
        if (!l) return null;
        return <g key={`${vista}-${r.musculo}`} className="ct-regiao" role="button" tabIndex={0} aria-label={descricao(l)} aria-pressed={escolhido === r.musculo}
          data-nivel={l.nivel} onClick={() => tocar(r.musculo)} onKeyDown={(e) => teclar(e, r.musculo)}>
          <title>{descricao(l)}</title>
          {r.d.map((d, i) => <path key={i} d={d} {...pintura(`${prefixo}-${vista}`, l.nivel, luz.acento)} />)}
        </g>;
      })}
    </svg>
    <figcaption>{vista === 'frente' ? 'Frente' : 'Costas'}</figcaption>
  </figure>;

  return (
    <SaudePainel
      order={order}
      arrivalKey={`corpo-${periodo}-${aba}`}
      title="Corpo trabalhado"
      subtitle={`${NOME_DA_ABA[aba]} ${noPeriodo}, por músculo`}
      highlight={totalAtual > 0 ? { value: totalAtual, format: (v) => quantidade(v, aba) } : undefined}
      summary={mais.length ? `Mais trabalhados ${noPeriodo}: ${mais.map((l) => `${MUSCLE_LABELS[l.musculo]} ${quantidade(l.valor, aba)}`).join(', ')}.` : undefined}
      empty={temHistorico || temAlgo ? undefined : <p className="ct-nota">Conclua um treino e o mapa mostra os músculos que ele usou, semana a semana.</p>}
    >
      {() => (
        <div className="ct" style={{ '--ct-cor': luz.acento } as CSSProperties}>
          <div className="ct-controles">
            <div className="saude-alternador abas-guia-radio" role="radiogroup" aria-label="Período">
              {(['week', 'month'] as const).map((opcao) => <button key={opcao} type="button" role="radio" aria-checked={periodo === opcao} onClick={() => setPeriodo(opcao)}>{opcao === 'week' ? 'Semana' : 'Mês'}</button>)}
            </div>
            <div className="saude-alternador abas-guia-radio" role="radiogroup" aria-label="Tipo de treino">
              {ABAS_DO_CORPO.map((opcao) => <button key={opcao} type="button" role="radio" aria-checked={aba === opcao} onClick={() => { setAba(opcao); setEscolhido(null); }}>{NOME_DA_ABA[opcao]}</button>)}
            </div>
          </div>
          {danca.length > 0 && <label className="ct-nota"><input type="checkbox" checked={comDanca} onChange={(e) => {
            setComDanca(e.target.checked); try { window.localStorage.setItem(CHAVE_DA_DANCA, e.target.checked ? '1' : '0'); } catch { /* sem armazenamento: vale só nesta visita */ }
          }} /> Incluir a dança do Ateliê no cardio (não pontua)</label>}
          <p className="ct-nota">{COMO_CONTA[aba]}</p>
          {comparacao && <p className="ct-comparacao">{comparacao}</p>}

          <div className="ct-mapas">
            {mapa('frente')}
            {mapa('costas')}
          </div>
          <ul className="ct-legenda" aria-label="O que cada marca quer dizer">
            {(['nada', 'pouco', 'medio', 'muito'] as const).map((nivel) => <li key={nivel}><Amostra nivel={nivel} cor={luz.acento} />{NOME_DO_NIVEL[nivel]}</li>)}
          </ul>
          <p className="ct-nota ct-nota-legenda">Os níveis são relativos ao músculo mais trabalhado {noPeriodo}: até um terço dele é pouco, acima de dois terços é muito. Não é meta.</p>

          {escolhidoLeitura && <section className="ct-detalhe" aria-live="polite" aria-label={`Exercícios que contaram para ${MUSCLE_LABELS[escolhidoLeitura.musculo]}`}>
            <h3 className="ds-titulo-ornado">{MUSCLE_LABELS[escolhidoLeitura.musculo]}</h3>
            <p className="ct-nota">{descricao(escolhidoLeitura)}</p>
            {exerciciosDoEscolhido.length > 0 && <ul>
              {exerciciosDoEscolhido.map(([nome, valor]) => <li key={nome}><span>{nome}</span><span>{quantidade(valor, aba)}</span></li>)}
            </ul>}
          </section>}

          <div className="ct-listas">
            <section aria-label="Mais trabalhados">
              <h3 className="ds-titulo-ornado">Mais trabalhados</h3>
              {mais.length ? <ol>{mais.map((l) => <li key={l.musculo}>
                <button type="button" onClick={() => tocar(l.musculo)} aria-pressed={escolhido === l.musculo}>
                  <span>{MUSCLE_LABELS[l.musculo]}</span><span>{quantidade(l.valor, aba)} · {Math.round(l.fatia)}%</span>
                </button>
              </li>)}</ol> : <p className="ct-nota">Nada {noPeriodo} ainda.</p>}
            </section>
            <section aria-label="Pouco ou nada">
              <h3 className="ds-titulo-ornado">Pouco ou nada</h3>
              {poucos.length ? <ul>{poucos.map((l) => <li key={l.musculo}>
                <button type="button" onClick={() => tocar(l.musculo)} aria-pressed={escolhido === l.musculo}>
                  <span>{MUSCLE_LABELS[l.musculo]}</span><span>{l.valor > 0 ? quantidade(l.valor, aba) : l.ultima == null ? SEM_ULTIMA_VEZ.toLowerCase() : `última vez ${quando(l.ultima, hoje)}`}</span>
                </button>
              </li>)}</ul> : <p className="ct-nota">Todos os grupos receberam um volume médio ou alto.</p>}
            </section>
          </div>

          {conta.semPerfil > 0 && <p className="ct-nota">{quantidade(conta.semPerfil, aba)} de exercícios sem perfil muscular ficaram de fora do mapa.</p>}
          {dados.atual.relaxamentoMinutos > 0 && <p className="ct-nota">{numero(Math.round(dados.atual.relaxamentoMinutos))} minutos de relaxamento {noPeriodo}.</p>}
          {totalAtual === 0 && totalDaAba(conta) === 0 && aba === 'forca' && temAlgo && <p className="ct-nota">Nenhuma série com esforço {ESFORCO_QUE_CONTA}/10 ou mais {noPeriodo}.</p>}
        </div>
      )}
    </SaudePainel>
  );
}

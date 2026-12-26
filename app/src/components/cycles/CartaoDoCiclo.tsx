import type { CSSProperties, ReactNode } from 'react';
import { Check, ChevronDown, Clock, Minus, SkipForward } from 'lucide-react';
import { ELEMENTS, formatDuration } from '@/constants';
import { ACENTO, AURA, TINTA, type ElementoId } from '@/lib/design/palette';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { CycleSigil } from './CycleSigil';
import { CycleExecutionActions } from './CycleExecutionActions';
import { CorpoDaConta, FitaDaConta } from './ContaDoFio';
import type { PontoDaSemana } from './conta-do-fio';
import type { EstadoDaMarca, ModeloDoCartao } from './cycle-card-model';
import './cartao-do-ciclo.css';

/**
 * As três apresentações de um cartão da rotina. Só desenham a partir do modelo (`cycle-card-model.ts`) e chamam
 * os handlers que a página passa: concluir, desfazer, iniciar e somar continuam sendo os mesmos de sempre.
 */

/** As peças que a página monta uma vez por cartão (o mesmo menu, o mesmo contador, os mesmos subitens) e cada densidade só posiciona. */
export interface PecasDoCartao {
  menu?: ReactNode;
  contador?: ReactNode;
  compositor?: ReactNode;
  subitens?: ReactNode;
  /** Na Linha, o desenho que entra no lugar do ponto do elemento: diz de que módulo o ciclo veio. */
  selo?: ReactNode;
}

export interface AcoesDoCartao {
  onMarcar: () => void;
  onDesmarcar: () => void;
  onIniciar?: () => void;
  /** Somar um passo ao contador do dia (contador comum ou hidratação). */
  onSomar?: () => void;
  onPular?: () => void;
  onAlternarSubitens?: () => void;
}

interface Props { modelo: ModeloDoCartao; pecas: PecasDoCartao; acoes: AcoesDoCartao }

/** As variáveis de cor do elemento que o cartão e o fio leem. */
export const estiloDoElemento = (elemento: ElementoId) =>
  ({ '--cyc-acento': ACENTO[elemento], '--cyc-tinta': TINTA[elemento], '--cyc-aura': AURA[elemento], '--cycle-accent': 'var(--cyc-acento)' }) as CSSProperties;

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** O checkbox dos cartões novos: vazio, parcial (–) ou feito. 44 px de toque; o desenho é menor. */
export function MarcaDoCiclo({ estado, titulo, onMarcar, onDesmarcar, tamanho = 'cartao' }: {
  estado: EstadoDaMarca; titulo: string; onMarcar: () => void; onDesmarcar: () => void; tamanho?: 'cartao' | 'filho';
}) {
  const feito = estado === 'feito';
  return <button type="button" role="checkbox" aria-checked={feito ? true : estado === 'parcial' ? 'mixed' : false}
    aria-label={`${feito ? 'Desmarcar' : 'Concluir'} ${titulo}`} className="cyc-marca" data-estado={estado} data-tamanho={tamanho}
    onClick={(event) => { event.stopPropagation(); if (feito) onDesmarcar(); else onMarcar(); }}>
    <span className="cyc-marca-caixa" aria-hidden="true">
      {feito ? <Check size={tamanho === 'filho' ? 13 : 16} strokeWidth={2.6} /> : estado === 'parcial' ? <Minus size={tamanho === 'filho' ? 13 : 16} strokeWidth={2.6} /> : null}
    </span>
  </button>;
}

function Ofensiva({ dias }: { dias: number }) {
  if (dias <= 0) return null;
  return <span className="cycle-meta-streak"><b>{dias}</b> {dias === 1 ? 'dia seguido' : 'dias seguidos'}</span>;
}

/** Horário e duração juntos: "07:30 · 15 min". */
function HoraEDuracao({ modelo }: { modelo: ModeloDoCartao }) {
  const partes = [modelo.horario, modelo.duracaoMin > 0 ? formatDuration(modelo.duracaoMin) : null, modelo.mediaMin ? `média ${formatDuration(modelo.mediaMin)}` : null].filter(Boolean);
  if (!partes.length) return null;
  return <span className="cycle-meta-time"><Clock size={12} aria-hidden="true" />{partes.join(' · ')}</span>;
}

function OrdemDaSequencia({ modelo }: { modelo: ModeloDoCartao }) {
  const seq = modelo.sequencia;
  if (!seq) return null;
  return <ol aria-label={`Ordem dos itens da sequência ${seq.nome}`} className="cyc-seq-ordem">
    {seq.membros.map((membro, index) => <li key={membro.id} aria-current={membro.atual ? 'step' : undefined} data-atual={membro.atual || undefined}>
      {index > 0 && <span aria-hidden="true">→</span>}<span>{membro.titulo}</span>
    </li>)}
  </ol>;
}

/**
 * Detalhado: checkbox, símbolo do elemento, título, área · subárea, pontos, horário e duração, ofensiva, Iniciar,
 * o menu de sempre e os subitens à mostra (o primeiro nível aberto; os mais fundos seguem recolhidos).
 */
export function CartaoDetalhado({ modelo, pecas, acoes }: Props) {
  const m = modelo;
  const unicoPonto = m.subitens.total === 0 && m.pontos.length === 1;
  return <>
    {m.sequencia && <div className="cyc-det-seq">
      <span><ArcaneIcon name="ciclo" size={14} />{m.sequencia.nome}<small>Passo {m.sequencia.passo}</small></span>
      {acoes.onPular && <button type="button" className="cyc-det-pular" disabled={!m.sequencia.podePular} onClick={acoes.onPular}
        aria-label={`Pular a vez de ${m.sequencia.nome}`}><SkipForward size={15} aria-hidden="true" />Pular a vez</button>}
    </div>}
    <div className="cyc-det-topo">
      <MarcaDoCiclo estado={m.estado} titulo={m.titulo} onMarcar={acoes.onMarcar} onDesmarcar={acoes.onDesmarcar} />
      <div className="cyc-det-titulo">
        <p className="cyc-det-nome cycle-task-name"><CycleSigil element={m.elemento} size="card" filled={m.concluido} /><span>{m.titulo}</span></p>
        {(m.area || unicoPonto) && <p className="cyc-det-area">
          {/* Os pontos vêm antes: uma área de nome longo quebra ao lado deles, sem empurrá-los para outra linha. */}
          {unicoPonto && <span className="cycle-meta-points" title={m.pontos[0].titulo}>{m.area ? `+${numero(m.pontos[0].valor)}` : m.pontos[0].rotulo}</span>}
          {m.area && <span>{m.area}{m.subarea ? ` · ${m.subarea}` : ''}</span>}
        </p>}
      </div>
      {pecas.menu && <div className="cyc-det-menu">{pecas.menu}</div>}
    </div>
    <div className="cyc-det-corpo">
      {m.descricao && <p className="cyc-det-descricao">{m.descricao}</p>}
      {m.divisao && <p className="cyc-det-divisao">{m.divisao}</p>}
      <div className="cycle-card-metadata"><div className="cycle-meta-line">
        {!unicoPonto && m.pontos.map((p) => <span key={p.areaId} className="cycle-meta-points" title={p.titulo}>{p.rotulo}</span>)}
        <HoraEDuracao modelo={m} />
        <Ofensiva dias={m.ofensiva} />
        {m.subitens.acionaveis > 0 && <span className="cycle-meta-steps">{m.subitens.feitos} de {m.subitens.acionaveis} etapas</span>}
      </div>
      {/* O elo do módulo (Hidratação, Botica) e Executar dividem uma linha. */}
      {pecas.contador}
      {acoes.onIniciar && <CycleExecutionActions name={m.titulo} completed={m.concluido} onStart={acoes.onIniciar} />}
      </div>
      {pecas.compositor}
      {m.tempoGasto && <p className="cyc-det-tempo">Completado em {Math.round(m.tempoGasto)}min</p>}
    </div>
    {pecas.subitens && <div className="cycle-card-children">{pecas.subitens}</div>}
    <OrdemDaSequencia modelo={m} />
  </>;
}

/**
 * Linha compacta: checkbox, ponto do elemento, título e um só dado à direita. O título abre a linha (subitens recuados,
 * contador, Iniciar e o menu); o checkbox só conclui. Contadores ganham um "+passo" pequeno ao lado.
 */
export function CartaoLinha({ modelo, pecas, acoes, aberta, onAlternar, idCorpo }: Props & { aberta: boolean; onAlternar: () => void; idCorpo: string }) {
  const m = modelo;
  const somar = acoes.onSomar && m.contador && m.origem !== 'botica' ? acoes.onSomar : undefined;
  const pontos = m.pontos.reduce((total, p) => total + p.valor, 0);
  return <>
    <div className="cyc-linha-fila">
      <MarcaDoCiclo estado={m.estado} titulo={m.titulo} onMarcar={acoes.onMarcar} onDesmarcar={acoes.onDesmarcar} />
      <button type="button" className="cyc-linha-corpo" aria-expanded={aberta} aria-controls={idCorpo} onClick={onAlternar}>
        {pecas.selo ?? <i className="cyc-linha-ponto" aria-hidden="true" />}
        <span className="cyc-linha-titulo">{m.titulo}</span>
        {m.dado && <span className="cyc-linha-dado"><span aria-hidden="true">{m.dado.texto}</span><span className="sr-only">{m.dado.rotulo}</span></span>}
        {pontos > 0 && <span className="cyc-linha-pontos" title={m.pontos.map((p) => p.titulo).join(', ')}><span aria-hidden="true">+{numero(pontos)}</span><span className="sr-only">vale {numero(pontos)} {pontos === 1 ? 'ponto' : 'pontos'}</span></span>}
      </button>
      {somar && m.contador && <button type="button" className="cyc-linha-somar" onClick={(event) => { event.stopPropagation(); somar(); }}
        aria-label={`Somar ${numero(m.contador.passo)} ${m.contador.unidade} a ${m.titulo}`}><span aria-hidden="true">+{numero(m.contador.passo)}</span></button>}
    </div>
    {aberta && <div id={idCorpo} className="cyc-linha-aberta">
      {m.sequencia && <p className="cyc-linha-seq"><ArcaneIcon name="ciclo" size={14} />{m.sequencia.nome} · passo {m.sequencia.passo}</p>}
      {m.descricao && <p className="cyc-det-descricao">{m.descricao}</p>}
      {m.divisao && <p className="cyc-det-divisao">{m.divisao}</p>}
      {m.mediaMin && <p className="cyc-det-descricao">Tempo médio: {formatDuration(m.mediaMin)}</p>}
      {pecas.subitens && <div className="cyc-linha-subitens">{pecas.subitens}</div>}
      {pecas.compositor}
      {(pecas.contador || acoes.onIniciar || pecas.menu) && <div className="cyc-linha-acoes">
        {pecas.contador}
        {acoes.onIniciar && <CycleExecutionActions name={m.titulo} completed={m.concluido} onStart={acoes.onIniciar} />}
        {pecas.menu && <div className="cyc-det-menu">{pecas.menu}</div>}
      </div>}
    </div>}
  </>;
}

/**
 * Conta: a fita do Fábio (FitaDaConta/CorpoDaConta, sem mudança) e, aberta, o mesmo corpo de antes.
 * Uma sequência entra aqui como os outros ciclos: o selo conclui o passo de hoje; "Pular a vez" fica no corpo.
 */
export function ContaDoCiclo({ modelo, pecas, acoes, aberta, onAlternar, idCorpo, semana }: Props & { aberta: boolean; onAlternar: () => void; idCorpo: string; semana: readonly PontoDaSemana[] }) {
  const m = modelo, habit = m.habit, completed = m.concluido;
  return <>
    <FitaDaConta element={m.elemento} titulo={m.titulo} concluido={completed} aberta={aberta} idDoCorpo={idCorpo}
      semana={semana} ofensiva={m.ofensiva}
      onAlternar={onAlternar}
      onConcluir={acoes.onMarcar} onDesfazer={acoes.onDesmarcar} />
    {aberta && <CorpoDaConta id={idCorpo}>
    <div className="cycle-main-row">
      <div className="cycle-main-content flex-1 min-w-0">
        <div className="cyc-aberta-topo">
          {!completed && <button type="button" className="ds-botao cyc-concluir-agora" data-tipo="secundario" data-curto="" onClick={acoes.onMarcar}>Concluir agora</button>}
          {m.subitens.total > 0 && acoes.onAlternarSubitens && <button type="button" className="cycle-children-disclosure" aria-expanded={!!habit.isExpanded}
                aria-label={`${habit.isExpanded ? 'Recolher' : 'Mostrar'} subitens de ${habit.title}`}
                onClick={(event) => { event.stopPropagation(); acoes.onAlternarSubitens?.(); }}>
                <ChevronDown size={18} className={`transition-transform ${habit.isExpanded ? '' : '-rotate-90'}`} aria-hidden="true" />
              </button>}
          <div className="cyc-acoes flex items-center gap-1">
            {pecas.menu}
          </div>
        </div>
        {m.descricao && <p className="cyc-aberta-descricao">{m.descricao}</p>}
        {m.divisao && <p className="cyc-det-divisao">{m.divisao}</p>}

        <div className="cycle-card-metadata">
          <div className="cycle-meta-line">
            {m.elementosDosPontos.map((elementId) => {
              const badgeElement = ELEMENTS[elementId];
              if (!badgeElement) return null;
              return (
                <span key={elementId} className="cycle-element-badge" data-element={badgeElement.id} title={badgeElement.name}>
                  <CycleSigil element={badgeElement.id} size="trail" /><span>{badgeElement.name}</span>
                </span>
              );
            })}
            {m.pontos.map((p) => <span key={p.areaId} className="cycle-meta-points" title={p.titulo}>{p.rotulo}</span>)}
            {m.duracaoMin > 0 && (
              <span className="cycle-meta-time">
                <Clock size={12} aria-hidden="true" />
                {formatDuration(m.duracaoMin)}
              </span>
            )}
            {m.sequencia
              ? <span className="cycle-meta-sequence" title={`Sequência: ${m.sequencia.nome} (${m.sequencia.passo})`}><ArcaneIcon name="ciclo" size={14} />Sequência: {m.sequencia.nome} ({m.sequencia.passo})</span>
              : habit.controlledBySequenceId && <span className="cycle-meta-sequence"><ArcaneIcon name="ciclo" size={14} />Em sequência</span>}
            {m.subitens.acionaveis > 0 && (
              <span className="cycle-meta-steps">{m.subitens.feitos} de {m.subitens.acionaveis} etapas</span>
            )}
          </div>

          {pecas.contador}
          {acoes.onIniciar && <CycleExecutionActions name={m.titulo} completed={completed}
            onStart={acoes.onIniciar} />}
        </div>

      <div className="mt-2">
        {pecas.compositor}
      </div>

      {m.subitens.total > 0 && habit.isExpanded && pecas.subitens && (
        <div className="cycle-card-children mt-3 space-y-2">
          {pecas.subitens}
        </div>
      )}
      {m.sequencia && acoes.onPular && <button type="button" className="cyc-det-pular" disabled={!m.sequencia.podePular} onClick={acoes.onPular}
        aria-label={`Pular a vez de ${m.sequencia.nome}`}><SkipForward size={15} aria-hidden="true" />Pular a vez</button>}
      <OrdemDaSequencia modelo={m} />
    </div>
    </div>
    </CorpoDaConta>}
  </>;
}

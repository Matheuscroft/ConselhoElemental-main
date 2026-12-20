import { useId, useState, type KeyboardEvent } from 'react';
import { GRUPOS, PARTES, TODOS_OS_LOCAIS, chaveDoLocal, nomeDoLocal, type Local, type ParteId, type Vista } from '@/lib/enfermaria/corpo';
import { ausenciaDe, type Ausencia } from '@/lib/enfermaria/corpo-de-cada-um';
import { ALTURA, LARGURA, regioes, rotulosDosLados } from '@/lib/enfermaria/desenho';
import { PRIORIDADE, situacaoDaParte, type SituacaoDaParte } from '@/lib/enfermaria/regras';
import { nomeDaSituacao, type Problema, type SituacaoDoProblema } from '@/lib/enfermaria/tipos';
import { Seletor } from '@/components/ui/Seletor';
import { COR_DA_SITUACAO } from './comum';

/** As partes do corpo na ordem do boneco; o grupo vai no detalhe de cada opção. */
export const opcoesDeLocais = () => GRUPOS.flatMap(g => TODOS_OS_LOCAIS.filter(l => PARTES.find(p => p.id === l.parte)!.grupo === g.id)
  .map(l => { const rotulo = nomeDoLocal(l); return { valor: chaveDoLocal(l), rotulo, detalhe: rotulo === g.nome ? undefined : g.nome }; }));


/** De costas não há olhos, nariz e boca: o que houver neles pinta a nuca, mais claro. De frente, cada um se pinta. */
const SO_DE_FRENTE: ParteId[] = ['olhos', 'nariz-garganta', 'boca-dentes'];

function situacaoNoDesenho(problemas: readonly Problema[], local: Local, vista: Vista): SituacaoDaParte {
  const propria = situacaoDaParte(problemas, local);
  if (local.parte !== 'cabeca' || vista === 'frente') return propria;
  const rosto = SO_DE_FRENTE.map(parte => situacaoDaParte(problemas, { parte })).filter(s => s.situacao);
  if (!rosto.length) return propria;
  const quantos = propria.quantos + rosto.reduce((soma, s) => soma + s.quantos, 0);
  if (propria.situacao && !propria.afetada) return { ...propria, quantos };
  const melhor = [propria, ...rosto].filter(s => s.situacao).sort((a, b) => PRIORIDADE.indexOf(a.situacao!) - PRIORIDADE.indexOf(b.situacao!))[0];
  return { situacao: melhor.situacao, afetada: true, quantos };
}

const descricao = (local: Local, s: SituacaoDaParte, protese?: boolean) => `${nomeDoLocal(local)}${protese ? ', com prótese' : ''}: ${!s.situacao ? 'nada registrado'
  : `${nomeDaSituacao(s.situacao).toLowerCase()}${s.afetada ? ', afetado por outra parte' : ''}${s.quantos > 1 ? `, ${s.quantos} problemas` : ''}`}`;

export const LEGENDA: ReadonlyArray<{ situacao: SituacaoDoProblema; forma: string }> = [
  { situacao: 'ativo', forma: 'cheio' }, { situacao: 'investigando', forma: 'pontos' },
  { situacao: 'recuperacao', forma: 'listras' }, { situacao: 'acompanhando', forma: 'contorno' },
];

/** Uma amostra da forma de cada situação, para a legenda. */
export function Amostra({ situacao }: { situacao: SituacaoDoProblema }) {
  const id = useId().replace(/:/g, '');
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="enf-amostra">
    <Padroes prefixo={id} />
    <rect x="2" y="2" width="16" height="16" rx="5" {...pintura(id, { situacao, afetada: false, quantos: 1 })} />
  </svg>;
}

function Padroes({ prefixo }: { prefixo: string }) {
  return <defs>
    <pattern id={`${prefixo}-pontos`} width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill={`${COR_DA_SITUACAO.investigando}33`} /><circle cx="3" cy="3" r="1.4" fill={COR_DA_SITUACAO.investigando} />
    </pattern>
    <pattern id={`${prefixo}-listras`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" fill={`${COR_DA_SITUACAO.recuperacao}40`} /><rect width="3" height="6" fill={COR_DA_SITUACAO.recuperacao} />
    </pattern>
  </defs>;
}

function pintura(prefixo: string, s: SituacaoDaParte): { fill: string; stroke: string; strokeWidth: number; opacity: number } {
  const base = { stroke: 'rgb(var(--el-canvas))', strokeWidth: 1.5, opacity: s.afetada ? 0.55 : 1 };
  switch (s.situacao) {
    case 'ativo': return { ...base, fill: COR_DA_SITUACAO.ativo };
    case 'investigando': return { ...base, fill: `url(#${prefixo}-pontos)` };
    case 'recuperacao': return { ...base, fill: `url(#${prefixo}-listras)` };
    case 'acompanhando': return { ...base, fill: 'rgb(var(--el-muted) / .16)', stroke: COR_DA_SITUACAO.acompanhando, strokeWidth: 2.5 };
    default: return { ...base, fill: 'rgb(var(--el-muted) / .16)' };
  }
}

/**
 * O boneco de frente e de costas. Tocar uma parte abre o que há nela. O desenho não substitui a lista:
 * "Escolher na lista" leva às mesmas partes, para quem não usa o toque.
 * Parte ausente (fase 3) fica só no contorno tracejado e não se toca; com prótese, tem contorno tracejado e se toca.
 */
export function Boneco({ problemas, aoTocar, ausentes = new Map() }: { problemas: readonly Problema[]; aoTocar: (local: Local) => void; ausentes?: ReadonlyMap<string, Ausencia> }) {
  const [vista, setVista] = useState<Vista>('frente');
  const prefixo = useId().replace(/:/g, '');
  const lados = rotulosDosLados(vista);
  const teclar = (evento: KeyboardEvent, local: Local) => {
    if (evento.key === 'Enter' || evento.key === ' ') { evento.preventDefault(); aoTocar(local); }
  };
  const semPonto = PARTES.filter(p => p.grupo === 'geral');
  return <section className="ds-moldura enf-secao enf-corpo" aria-label="Mapa do corpo">
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Ver o corpo">
      {(['frente', 'costas'] as Vista[]).map(v => <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}>{v === 'frente' ? 'Frente' : 'Costas'}</button>)}
    </div>
    <figure className="enf-boneco">
      <div className="enf-lados" aria-hidden="true"><span>{lados.esquerda}</span><span>{lados.direita}</span></div>
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="group" aria-label={vista === 'frente' ? 'Corpo visto de frente' : 'Corpo visto de costas'}>
        <Padroes prefixo={prefixo} />
        <circle className="enf-vitruvio" cx="120" cy="262" r="116" />
        <rect className="enf-vitruvio" x="12" y="22" width="216" height="456" rx="4" />
        {regioes(vista).map(r => {
          const falta = ausenciaDe(ausentes, r.local);
          if (falta?.como === 'sem') return <path key={r.chave} d={r.d} className="enf-ausente" aria-hidden="true" />;
          const s = situacaoNoDesenho(problemas, r.local, vista);
          return <path key={r.chave} d={r.d} className="enf-parte" data-situacao={s.situacao} data-protese={falta ? '' : undefined} role="button" tabIndex={0}
            aria-label={descricao(r.local, s, Boolean(falta))} {...pintura(prefixo, s)}
            onClick={() => aoTocar(r.local)} onKeyDown={e => teclar(e, r.local)} />;
        })}
      </svg>
      <figcaption className="sr-only">De frente, a sua direita fica à esquerda da tela; de costas, à direita.</figcaption>
    </figure>
    <div className="ds-fichas ds-fichas--linha enf-fichas-corpo">{semPonto.map(p => {
      const local = { parte: p.id }, s = situacaoDaParte(problemas, local);
      return <button key={p.id} type="button" data-situacao={s.situacao} onClick={() => aoTocar(local)} aria-label={descricao(local, s)}>
        {s.situacao && <Amostra situacao={s.situacao} />}{p.nome}
      </button>;
    })}</div>
    <label className="enf-lista-de-partes ds-campo"><span>Escolher na lista</span>
      <Seletor rotulo="Escolher na lista" value="" vazio="Uma parte do corpo…" opcoes={opcoesDeLocais()}
        onChange={chave => { const local = TODOS_OS_LOCAIS.find(l => chaveDoLocal(l) === chave); if (local) aoTocar(local); }} />
    </label>
    <ul className="enf-legenda" aria-label="O que as marcas querem dizer">
      {LEGENDA.map(l => <li key={l.situacao}><Amostra situacao={l.situacao} /><span>{nomeDaSituacao(l.situacao)}<small>{l.forma}</small></span></li>)}
    </ul>
  </section>;
}

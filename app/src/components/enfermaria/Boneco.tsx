import { useCallback, useId, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ScanFace, SlidersHorizontal } from 'lucide-react';
import { GRUPOS, PARTES, TODOS_OS_LOCAIS, chaveDoLocal, nomeDoLocal, type Local, type ParteId, type Vista } from '@/lib/enfermaria/corpo';
import { ausenciaDe, type Ausencia } from '@/lib/enfermaria/corpo-de-cada-um';
import { ALTURA, LARGURA, PARTES_DO_ROSTO, regioes, rotulosDosLados } from '@/lib/enfermaria/desenho';
import { CABELOS, TONS, guardarAparencia, lerAparencia, type Aparencia } from '@/lib/enfermaria/aparencia';
import { CORPOS } from '@/lib/enfermaria/malha';
import { PRIORIDADE, emAberto, situacaoDaParte, type SituacaoDaParte } from '@/lib/enfermaria/regras';
import { nomeDaSituacao, type Problema, type SituacaoDoProblema } from '@/lib/enfermaria/tipos';
import { Seletor } from '@/components/ui/Seletor';
import { CorpoVivo, chavesDaEscolha, type PedidoDeVista } from './CorpoVivo';
import type { MarcasDoCorpo } from './corpo-cena';
import { COR_DA_SITUACAO, enderecoDoProblema } from './comum';

/** As partes do corpo na ordem do corpo; o grupo vai no detalhe de cada opção. */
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

/** Uma amostra da cor e da forma de cada situação. */
export function Amostra({ situacao }: { situacao: SituacaoDoProblema }) {
  const id = useId().replace(/:/g, '');
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="enf-amostra">
    <Padroes prefixo={id} />
    <rect x="2" y="2" width="16" height="16" rx="5" {...pintura(id, { situacao, afetada: false, quantos: 1 })} />
  </svg>;
}

export function Padroes({ prefixo }: { prefixo: string }) {
  return <defs>
    <pattern id={`${prefixo}-pontos`} width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill={`${COR_DA_SITUACAO.investigando}33`} /><circle cx="3" cy="3" r="1.4" fill={COR_DA_SITUACAO.investigando} />
    </pattern>
    <pattern id={`${prefixo}-listras`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" fill={`${COR_DA_SITUACAO.recuperacao}40`} /><rect width="3" height="6" fill={COR_DA_SITUACAO.recuperacao} />
    </pattern>
  </defs>;
}

export function pintura(prefixo: string, s: SituacaoDaParte): { fill: string; stroke: string; strokeWidth: number; opacity: number } {
  const base = { stroke: 'rgb(var(--el-canvas))', strokeWidth: 1.5, opacity: s.afetada ? 0.55 : 1 };
  switch (s.situacao) {
    case 'ativo': return { ...base, fill: COR_DA_SITUACAO.ativo };
    case 'investigando': return { ...base, fill: `url(#${prefixo}-pontos)` };
    case 'recuperacao': return { ...base, fill: `url(#${prefixo}-listras)` };
    case 'acompanhando': return { ...base, fill: 'rgb(var(--el-muted) / .16)', stroke: COR_DA_SITUACAO.acompanhando, strokeWidth: 2.5 };
    default: return { ...base, fill: 'rgb(var(--el-muted) / .16)' };
  }
}

const SEM_AUSENTES: ReadonlyMap<string, Ausencia> = new Map();

/** O corpo em desenho, para onde não há WebGL: as mesmas partes, com toque e teclado. */
function CorpoEmDesenho({ vista, problemas, ausentes, escolhida, aoTocar }: { vista: Vista; problemas: readonly Problema[]; ausentes: ReadonlyMap<string, Ausencia>; escolhida: Local | null; aoTocar: (local: Local) => void }) {
  const prefixo = useId().replace(/:/g, '');
  const teclar = (evento: KeyboardEvent, local: Local) => {
    if (evento.key === 'Enter' || evento.key === ' ') { evento.preventDefault(); aoTocar(local); }
  };
  return <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="group" aria-label={vista === 'frente' ? 'Corpo visto de frente' : 'Corpo visto de costas'}>
    <Padroes prefixo={prefixo} />
    <circle className="enf-vitruvio" cx="120" cy="262" r="116" />
    <rect className="enf-vitruvio" x="12" y="22" width="216" height="456" rx="4" />
    {regioes(vista).map(r => {
      const falta = ausenciaDe(ausentes, r.local);
      if (falta?.como === 'sem') return <path key={r.chave} d={r.d} className="enf-ausente" aria-hidden="true" />;
      const s = situacaoNoDesenho(problemas, r.local, vista);
      return <path key={r.chave} d={r.d} className="enf-parte" data-situacao={s.situacao} data-protese={falta ? '' : undefined} data-escolhida={escolhida && chaveDoLocal(escolhida) === chaveDoLocal(r.local) ? '' : undefined} role="button" tabIndex={0}
        aria-label={descricao(r.local, s, Boolean(falta))} {...pintura(prefixo, s)}
        onClick={() => aoTocar(r.local)} onKeyDown={e => teclar(e, r.local)} />;
    })}
  </svg>;
}

/** `parte` é a câmera perto do lugar de um problema; nenhum dos três botões fica marcado. */
type Quadro = 'frente' | 'costas' | 'rosto' | 'parte';
const QUADROS: ReadonlyArray<{ id: Exclude<Quadro, 'parte'>; nome: string }> = [{ id: 'frente', nome: 'Frente' }, { id: 'costas', nome: 'Costas' }, { id: 'rosto', nome: 'Rosto' }];
const DAS_COSTAS = new Set(PARTES.filter(p => p.grupo === 'costas').map(p => p.id)), DO_ROSTO = new Set<ParteId>(PARTES_DO_ROSTO), GERAIS = PARTES.filter(p => p.grupo === 'geral');
const NO_CORPO = TODOS_OS_LOCAIS.filter(l => !GERAIS.some(g => g.id === l.parte));
const quadroDa = (local: Local): Exclude<Quadro, 'parte'> => DO_ROSTO.has(local.parte) ? 'rosto' : DAS_COSTAS.has(local.parte) ? 'costas' : 'frente';

function marcasDe(problemas: readonly Problema[], ausentes: ReadonlyMap<string, Ausencia>): MarcasDoCorpo {
  const situacoes = new Map<string, SituacaoDoProblema>(), origens = new Set<string>(), proteses = new Set<string>(), semEla = new Set<string>();
  for (const local of NO_CORPO) {
    const chave = chaveDoLocal(local), s = situacaoDaParte(problemas, local), falta = ausenciaDe(ausentes, local);
    if (falta) (falta.como === 'sem' ? semEla : proteses).add(chave);
    if (s.situacao && falta?.como !== 'sem') { situacoes.set(chave, s.situacao); if (!s.afetada) origens.add(chave); }
  }
  return { situacoes, origens, proteses, ausentes: semEla };
}

const comecaGrande = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const NADA = () => {}, NENHUMA: readonly string[] = [];
/** No alto da página de um problema: o corpo aproximado no lugar dele. Só desenho; o nome da parte está no cabeçalho. */
export function CorpoDoProblema({ problema, ausentes }: { problema: Problema; ausentes: ReadonlyMap<string, Ausencia> }) {
  const [falhou, setFalhou] = useState(false), [aparencia] = useState(lerAparencia), marcas = useMemo(() => marcasDe([problema], ausentes), [problema, ausentes]);
  const chave = chaveDoLocal(problema.local), foco = useMemo(() => [chave], [chave]), vista: Vista = DAS_COSTAS.has(problema.local.parte) ? 'costas' : 'frente';
  const pedido = useMemo<PedidoDeVista>(() => ({ vista, enquadre: 'parte', n: 0 }), [vista]);
  if (falhou || GERAIS.some(g => g.id === problema.local.parte) || ausenciaDe(ausentes, problema.local)?.como === 'sem') return null;
  return <div className="enf-corpo-do-problema"><CorpoVivo marcas={marcas} escolhidas={NENHUMA} pedido={pedido} aparencia={aparencia} foco={foco} falhou={false} aoTocar={NADA} aoVirar={NADA} aoFalhar={() => setFalhou(true)} simples={null} /></div>;
}

/**
 * O corpo da pessoa: arrastar gira, tocar escolhe uma parte, e a ficha embaixo diz o que há nela e abre o resto. O desenho não
 * é o único caminho: há um botão por parte para o teclado e o leitor de tela, e "Escolher na lista" leva às mesmas partes.
 * Parte ausente fica só no contorno e não se toca; com prótese, aparece em metal e se toca.
 */
export function Boneco({ problemas, aoAbrir, aoRegistrar, ausentes = SEM_AUSENTES }: { problemas: readonly Problema[]; aoAbrir: (local: Local) => void; aoRegistrar: (local: Local) => void; ausentes?: ReadonlyMap<string, Ausencia> }) {
  const [quadro, setQuadro] = useState<Quadro>('frente'), [pedido, setPedido] = useState<PedidoDeVista>({ vista: 'frente', enquadre: 'corpo', n: 0 }), [visto, setVisto] = useState<Vista | 'perfil'>('frente');
  const [escolhida, setEscolhida] = useState<Local | null>(null), [falhou, setFalhou] = useState(false), [aparencia, setAparencia] = useState<Aparencia>(lerAparencia), [ajustando, setAjustando] = useState(false), [seguido, setSeguido] = useState<string | null>(null), [foco, setFoco] = useState<readonly string[]>(NENHUMA);
  const rosto = quadro === 'rosto', vista: Vista = quadro === 'costas' ? 'costas' : 'frente', lados = visto === 'perfil' ? null : rotulosDosLados(falhou ? vista : visto);
  const irPara = (q: Exclude<Quadro, 'parte'>) => { setSeguido(null); setQuadro(q); setPedido(antes => ({ vista: q === 'costas' ? 'costas' : 'frente', enquadre: q === 'rosto' ? 'rosto' : 'corpo', n: antes.n + 1 })); };
  const escolher = (local: Local, mostrar = false) => { setSeguido(null); setEscolhida(local); if (mostrar) { const q = quadroDa(local); if (q !== quadro) irPara(q); } };
  /** Do nome do problema para o lugar dele: a figura vira e a câmera chega perto. Tocar de novo volta ao corpo inteiro. */
  const seguir = (p: Problema) => {
    const q = quadroDa(p.local), noCorpo = !GERAIS.some(g => g.id === p.local.parte) && ausenciaDe(ausentes, p.local)?.como !== 'sem';
    if (seguido === p.id) { setEscolhida(null); irPara(q === 'costas' ? 'costas' : 'frente'); return; }
    if (!noCorpo || q === 'rosto' || falhou) irPara(noCorpo && !(falhou && q === 'rosto') ? q : 'frente');
    else { setQuadro('parte'); setFoco([chaveDoLocal(p.local)]); setPedido(antes => ({ vista: q === 'costas' ? 'costas' : 'frente', enquadre: 'parte', n: antes.n + 1 })); }
    setEscolhida(noCorpo ? p.local : null); setSeguido(p.id);
  };
  const mudar = (nova: Partial<Aparencia>) => { const junta = { ...aparencia, ...nova }; setAparencia(junta); guardarAparencia(junta); };

  const marcas = useMemo(() => marcasDe(problemas, ausentes), [problemas, ausentes]);
  const chaves = useMemo(() => chavesDaEscolha(escolhida, !rosto), [escolhida, rosto]);
  const aoVirar = useCallback((lado: Vista | 'perfil') => { setVisto(lado); if (lado !== 'perfil') setQuadro(q => q === 'parte' || (q === 'rosto' && lado === 'frente') ? q : lado); }, []);
  // De longe, olhos, nariz e boca são pequenos demais para o dedo: o toque vale para a cabeça, e o quadro "Rosto" os separa.
  const tocar = (local: Local | null) => { setSeguido(null); setEscolhida(local && !rosto && DO_ROSTO.has(local.parte) ? { parte: 'cabeca' } : local); };

  const doDaqui = escolhida ? situacaoDaParte(problemas, escolhida) : null, comProtese = Boolean(escolhida && ausenciaDe(ausentes, escolhida)?.como === 'protese');
  const abertos = useMemo(() => emAberto(problemas), [problemas]), problema = abertos.find(p => p.id === seguido);
  return <section className="ds-moldura enf-secao enf-corpo" aria-label="Mapa do corpo">
    <div className="enf-corpo-topo">
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Ver o corpo">
        {QUADROS.filter(q => !falhou || q.id !== 'rosto').map(q => <button key={q.id} type="button" aria-pressed={quadro === q.id} onClick={() => irPara(q.id)}>{q.nome}</button>)}
      </div>
    </div>
    {ajustando && !falhou && <div className="enf-aparencia">
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Corpo">{CORPOS.map(c => <button key={c.id} type="button" aria-pressed={aparencia.corpo === c.id} onClick={() => mudar({ corpo: c.id })}>{c.nome}</button>)}</div>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Cabelo">{CABELOS.map(c => <button key={c.id} type="button" aria-pressed={aparencia.cabelo === c.id} onClick={() => mudar({ cabelo: c.id })}>{c.nome}</button>)}</div>
      <div className="enf-tons" role="group" aria-label="Tom de pele">{TONS.map(t => <button key={t.id} type="button" aria-pressed={aparencia.tom === t.id} aria-label={t.nome} style={{ '--tom': t.cor } as CSSProperties} onClick={() => mudar({ tom: t.id })} />)}</div>
      <p className="enf-nota">Só muda o desenho, neste aparelho.</p>
    </div>}
    <figure className="enf-boneco" data-vivo={!falhou || undefined} data-quadro={quadro}>
      {lados && <div className="enf-lados" aria-hidden="true"><span>{lados.esquerda}</span><span>{lados.direita}</span></div>}
      <CorpoVivo marcas={marcas} escolhidas={chaves} pedido={pedido} aparencia={aparencia} foco={foco} falhou={falhou} aoTocar={tocar} aoVirar={aoVirar} aoFalhar={() => setFalhou(true)}
        simples={<CorpoEmDesenho vista={vista} problemas={problemas} ausentes={ausentes} escolhida={escolhida} aoTocar={escolher} />} />
      {!falhou && <button type="button" className="enf-corpo-ajuste" aria-expanded={ajustando} aria-label="Aparência do corpo" onClick={() => setAjustando(!ajustando)}><SlidersHorizontal size={18} aria-hidden="true" /></button>}
      {!falhou && <ul className="enf-partes" aria-label="Partes do corpo">{NO_CORPO.filter(l => ausenciaDe(ausentes, l)?.como !== 'sem').map(l => <li key={chaveDoLocal(l)}>
        <button type="button" aria-label={descricao(l, situacaoDaParte(problemas, l), Boolean(ausenciaDe(ausentes, l)))} onFocus={() => escolher(l, true)} onClick={() => aoAbrir(l)} />
      </li>)}</ul>}
      <figcaption className="sr-only">De frente, a sua direita fica à esquerda da tela; de costas, à direita.</figcaption>
    </figure>
    {abertos.length > 0 && <ul className="enf-no-corpo" aria-label="Mostrar no corpo">{abertos.map(p => <li key={p.id}>
      <button type="button" aria-pressed={seguido === p.id} aria-label={`${p.nome}, ${nomeDaSituacao(p.situacao).toLowerCase()}: mostrar no corpo`} onClick={e => { e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); seguir(p); }}><Amostra situacao={p.situacao} />{p.nome}</button>
    </li>)}</ul>}
    <div className="enf-ficha-da-parte" data-curto="" aria-live="polite" data-vazia={(!escolhida && !problema) || undefined}>
      {problema ? <>
        <p><strong>{problema.nome}</strong><small>{nomeDoLocal(problema.local)} · {nomeDaSituacao(problema.situacao).toLowerCase()}</small></p>
        <div><Link className="ds-botao" data-tipo="primario" to={enderecoDoProblema(problema.id)}>Abrir</Link></div>
      </> : escolhida && doDaqui ? <>
        <p><strong>{nomeDoLocal(escolhida)}</strong><small>{doDaqui.situacao && <Amostra situacao={doDaqui.situacao} />}{comecaGrande(descricao(escolhida, doDaqui, comProtese).split(': ').slice(1).join(': '))}{comProtese && ' · com prótese'}</small></p>
        <div>
          {escolhida.parte === 'cabeca' && !rosto && !falhou && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => irPara('rosto')}><ScanFace size={16} aria-hidden="true" />Rosto</button>}
          <button type="button" className="ds-botao" data-tipo={doDaqui.situacao ? 'primario' : 'secundario'} onClick={() => aoAbrir(escolhida)}>{doDaqui.situacao ? 'Ver' : 'Saber mais'}</button>
          {!doDaqui.situacao && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoRegistrar(escolhida)}>Registrar</button>}
        </div>
      </> : <p>{falhou ? 'Toque numa parte do corpo.' : abertos.length ? 'Toque numa parte ou num nome acima. Arraste para girar.' : 'Toque numa parte. Arraste para girar.'}</p>}
    </div>
    <div className="enf-outros">
      <div className="ds-fichas ds-fichas--linha enf-fichas-corpo" role="group" aria-label="Sem um ponto no corpo">{GERAIS.map(p => {
        const local = { parte: p.id }, s = situacaoDaParte(problemas, local);
        return <button key={p.id} type="button" data-situacao={s.situacao} onClick={() => aoAbrir(local)} aria-label={descricao(local, s)}>
          {s.situacao && <Amostra situacao={s.situacao} />}{p.nome}
        </button>;
      })}</div>
      <Seletor rotulo="Escolher na lista" value="" vazio="Escolher na lista…" opcoes={opcoesDeLocais()}
        onChange={chave => { const local = TODOS_OS_LOCAIS.find(l => chaveDoLocal(l) === chave); if (local) aoAbrir(local); }} />
    </div>
  </section>;
}

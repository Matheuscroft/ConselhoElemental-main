/** A magia popular brasileira (ADR-031, seção 35): uma vila é o desenho e o índice, e cada lugar dela abre uma sala, uma por vez. Mora em `/altar?popular=…`, com o nome de uma sala ou de uma cena. Ler e amarrar a fitinha não dão pontos, e nada do que se escreve aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { CORES_DA_FITA, FITA, NOS_DA_FITA, PARA_HOJE, SALAS_POPULARES, TEXTOS_POPULARES, fitaPronta, type SalaPopularId } from '@/lib/altar/guias/popular';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/popular/cenas/${id}.webp`;

export default function PaginaPopular({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo benzimento.
  const pedida = acharSala(SALAS_POPULARES, aberta), sala = pedida ?? acharSala(SALAS_POPULARES, 'benzimento')!;
  const abrir = (id: string) => setParams({ popular: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaPopularId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da magia popular"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Magia popular brasileira</h1><p>{TEXTOS_POPULARES.abertura}</p></header>

    <section aria-labelledby="popular-vila">
      <h2 id="popular-vila" className="ds-titulo-ornado">A vila</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da vila">
        <img src={cena('vila')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_POPULARES.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_POPULARES.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : sala.id === 'fita' ? <><Fita aoUsar={setUsar} /><ParaHoje aoUsar={setUsar} /></>
        : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="popular-sala" aoAbrir={abrir} aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="popular-cuidado">
      <h2 id="popular-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_POPULARES.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=tres-nos">Ritual dos três nós</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=sete-ondas">Ritual das sete ondas</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=novena">Novena</Link><Link className="ds-elo" to="/altar?bruxaria=">Bruxaria</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** A fita atravessa o desenho, e cada pedido escrito aperta um nó. */
function DesenhoDaFita({ cor, nos }: { cor: string; nos: readonly boolean[] }) {
  return <svg className="popular-fita" viewBox="0 0 300 84" aria-hidden="true" style={{ color: cor }}>
    <path d="M-6 46 C50 26 100 60 150 42 S250 30 306 44" />
    <path d="M-6 46 C50 26 100 60 150 42 S250 30 306 44" data-brilho="" />
    {[60, 150, 240].map((x, i) => <g key={x} data-dado={nos[i] || undefined} transform={`translate(${x} ${[42, 42, 38][i]})`}><path d="M-3 4 L-16 34 L-6 31 L2 38 L6 6 Z" /><path d="M3 4 L14 36 L20 29 L29 32 L10 2 Z" /><rect x="-13" y="-12" width="26" height="24" rx="9" /><path d="M-7 -7 Q0 0 -7 7 M6 -8 Q0 0 6 8" data-vinco="" /></g>)}
  </svg>;
}

function Fita({ aoUsar }: { aoUsar: (cena: CenaDeSala) => void }) {
  const sala = acharSala(SALAS_POPULARES, 'fita')!, [cor, setCor] = useState(CORES_DA_FITA[0]), [pedidos, setPedidos] = useState<readonly string[]>(['', '', '']), pronta = fitaPronta(pedidos);
  return <section className="ds-moldura" aria-labelledby="popular-sala">
    <h2 id="popular-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('fita')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <h3 id="popular-cor" className="popular-rotulo">A cor</h3>
    <div className="ds-fichas" data-colunas="3" role="group" aria-labelledby="popular-cor">{CORES_DA_FITA.map(item => <button key={item.nome} type="button" className="popular-cor" aria-pressed={item === cor} style={{ '--fita': item.cor } as CSSProperties} onClick={() => setCor(item)}><i aria-hidden="true" />{item.nome}</button>)}</div>
    <DesenhoDaFita cor={cor.cor} nos={pedidos.map(pedido => !!pedido.trim())} />
    <div className="popular-nos">{NOS_DA_FITA.map((no, i) => <label key={no.id} className="ds-campo"><span>{no.nome}</span><input maxLength={80} autoComplete="off" placeholder={no.dica} value={pedidos[i]} onChange={evento => setPedidos(antes => antes.map((pedido, j) => j === i ? evento.target.value : pedido))} /></label>)}</div>
    <div role="status" className="elemental-hoje">{pronta ? <>
      <p className="altar-frase">Os três nós estão dados.</p>
      <p>{TEXTOS_POPULARES.fita}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(FITA)}><Sparkles size={16} aria-hidden="true" />Escolher o meu passo</button></div>
    </> : <p className="liceu-nota">Escreva os três para fechar a fita.</p>}</div>
    <p className="liceu-nota">{TEXTOS_POPULARES.fitaHistoria}</p>
  </section>;
}

function ParaHoje({ aoUsar }: { aoUsar: (cena: CenaDeSala) => void }) {
  const [frase, setFrase] = useState(''), hoje = PARA_HOJE.find(item => item.frase === frase), gesto = hoje && acharSala(SALAS_POPULARES, hoje.cena)?.cenas.find(item => item.id === hoje.cena);
  return <section className="ds-moldura" aria-labelledby="popular-hoje">
    <h2 id="popular-hoje" className="ds-titulo-ornado">O que combina com hoje?</h2>
    <p>{TEXTOS_POPULARES.hoje}</p>
    <div className="cenas-gestos" role="group" aria-label="Como está o seu dia">{PARA_HOJE.map(item => <button key={item.frase} type="button" aria-pressed={item.frase === frase} onClick={() => setFrase(item.frase)}>{item.frase}</button>)}</div>
    <div role="status" className="elemental-hoje">{hoje && gesto && <>
      <img className="bruxaria-cena" src={cena(gesto.id)} alt="" width={960} height={720} decoding="async" />
      <p className="altar-frase">{gesto.nome}</p>
      <p>{hoje.porque}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(gesto)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </>}</div>
  </section>;
}

function Historia() {
  const sala = acharSala(SALAS_POPULARES, 'historia')!;
  return <section className="ds-moldura" aria-labelledby="popular-sala">
    <h2 id="popular-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('historia')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_POPULARES.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_POPULARES.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_POPULARES.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_POPULARES.deOnde}</p>
  </section>;
}

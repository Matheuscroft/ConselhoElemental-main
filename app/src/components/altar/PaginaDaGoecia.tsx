import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarPlus, ExternalLink, Lock } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { HORA_MARCADA, JEITOS, LENDA, TEXTOS_DA_GOECIA, cenaDaLenda, parteDe, rostoDe } from '@/lib/altar/guias/goecia';
import { CenasDaSala } from './CenasDaSala';
import { DesenhoNoChao, Mascara, VasoDeBronze } from './DesenhosDaGoecia';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/goecia/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, SECOES = ['hoje', 'vaso'];

/** A Goécia por dentro: `/altar?goecia=`, vazio, com uma cena da lenda, um dos seis rostos, uma parte do círculo, `hoje` ou `vaso`. É história: não ensina evocação, nada se guarda e nada vale pontos. */
export default function PaginaDaGoecia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lenda = useRef<HTMLDivElement>(null);
  const abrir = (id: string) => setParams({ goecia: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = rostoDe(aberta) ? 'antes' : parteDe(aberta) && aberta !== 'vaso' ? 'chao' : SECOES.includes(aberta) ? aberta : null, alvo = cenaDaLenda(aberta) ? lenda.current : secao && document.getElementById(`goecia-${secao}`);
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Goécia"><Link className="ds-elo" to="/altar?aba=caminhos"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Goécia</h1><p>{TEXTOS_DA_GOECIA.abertura}</p></header>
    <p className="altar-nota altar-aviso">{TEXTOS_DA_GOECIA.aviso}</p>

    <VasoDeBronze desenho={cena} />

    <div ref={lenda} className="alquimia-sala"><CenasDaSala sala={LENDA} aberta={cenaDaLenda(aberta)?.id ?? ''} desenho={cena} rotulo="goecia-lenda" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="goecia-antes">
      <h2 id="goecia-antes" className="ds-titulo-ornado">Quem eram antes</h2>
      <p>{TEXTOS_DA_GOECIA.rostos}</p>
      <Mascara aberta={aberta} desenho={cena} aoAbrir={abrir} />
      <p className="liceu-nota">{TEXTOS_DA_GOECIA.poucos}</p>
      <nav className="compendio-ligacoes" aria-label="Mais sobre os espíritos"><Link className="ds-elo" to="/altar?compendio=espiritos">Os 72, um por um</Link><Link className="ds-elo" to="/altar?compendio=guarda">Daimon não é demônio</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="goecia-chao">
      <h2 id="goecia-chao" className="ds-titulo-ornado">O círculo</h2>
      <DesenhoNoChao aberta={aberta} desenho={cena} aoAbrir={abrir} />
      <p className="liceu-nota">{TEXTOS_DA_GOECIA.doApp}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="goecia-hoje">
      <h2 id="goecia-hoje" className="ds-titulo-ornado">Hoje</h2>
      <img className="goe-cena" src={cena('hoje')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p>{TEXTOS_DA_GOECIA.hoje}</p>
      <dl>{JEITOS.map(item => <div key={item.id}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <p>{TEXTOS_DA_GOECIA.comum}</p>
      <p><strong>{TEXTOS_DA_GOECIA.fe}</strong></p>
      <h3>Três cuidados</h3>
      <dl>{TEXTOS_DA_GOECIA.cuidados.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <p className="liceu-nota">Para conversar, a qualquer hora: <a href="tel:188">188</a> (CVV).</p>
    </section>

    <SeuVaso aoMarcar={() => setUsar(HORA_MARCADA)} />

    <section className="ds-moldura" aria-labelledby="goecia-historia">
      <h2 id="goecia-historia" className="ds-titulo-ornado">De onde vem</h2>
      <dl>{TEXTOS_DA_GOECIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_GOECIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_GOECIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_GOECIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?teurgia=">A teurgia, o outro lado</Link><Link className="ds-elo" to="/altar?compendio=magia-salomonica">Os livros de Salomão</Link><Link className="ds-elo" to="/altar?cerimonial=">A magia cerimonial</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Uma preocupação guardada até a hora marcada. O texto vive só nesta tela. */
function SeuVaso({ aoMarcar }: { aoMarcar: () => void }) {
  const [texto, setTexto] = useState(''), [guardado, setGuardado] = useState(false);
  return <section className="ds-moldura" aria-labelledby="goecia-vaso">
    <h2 id="goecia-vaso" className="ds-titulo-ornado">O seu vaso</h2>
    <div className="goe-vaso goe-seu" data-aberto={!guardado || undefined}><img src={cena('vaso')} alt="" width={960} height={720} loading="lazy" decoding="async" /><img src={cena('vaso-aberto')} alt="" width={960} height={720} loading="lazy" decoding="async" />{guardado && <span aria-hidden="true">{texto}</span>}</div>
    {guardado ? <>
      <p role="status">{TEXTOS_DA_GOECIA.guardado}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoMarcar}><CalendarPlus size={16} aria-hidden="true" />Marcar a hora</button><button type="button" className="ds-botao" onClick={() => { setGuardado(false); setTexto(''); }}>Esvaziar o vaso</button></div>
    </> : <form noValidate onSubmit={evento => { evento.preventDefault(); if (texto.trim()) setGuardado(true); }}>
      <label className="ds-campo"><span>{TEXTOS_DA_GOECIA.seuVaso}</span><input value={texto} maxLength={120} autoComplete="off" onChange={evento => setTexto(evento.target.value)} placeholder="A conversa de amanhã" /></label>
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario" disabled={!texto.trim()}><Lock size={16} aria-hidden="true" />Fechar no vaso</button></div>
    </form>}
    <p className="liceu-nota">{TEXTOS_DA_GOECIA.soAqui}</p>
  </section>;
}

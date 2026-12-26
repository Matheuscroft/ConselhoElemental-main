/** A Magia do Caos (ADR-031, seção 25): a estrela é o desenho e o índice, e cada seta abre a sua parte, uma por vez. Os sigilos e os servidores da pessoa moram aqui. Fica em `/altar?caos=…`. Ler não dá pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Dices, ExternalLink, Shuffle, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/ui/Folha';
import { ESTADOS_DO_SIGILO, contaDosSigilos, sigilosDe } from '@/lib/altar/camada';
import { CAMINHOS_DA_GNOSE, CORES_DO_CAOS, FIGURAS, FRASES_DE_EXEMPLO, HIPERSIGILO, IDEIAS_DE_SERVIDOR, MAIOR_RECORTE, OLHARES, OUTROS_SIGILOS, PARENTES_DO_SERVIDOR, SETAS, TEXTOS_DO_CAOS, TEXTO_PARA_RECORTAR, recortar, setaDe, type SetaId } from '@/lib/altar/guias/caos';
import type { Cena } from '@/lib/altar/guias/tipos';
import { juntarLetras } from '@/lib/altar/letras-do-sigilo';
import { LIMITES, type EstadoDoSigilo, type Sigilo } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';
import { Tempo } from './FazerRitual';
import { FraseCortada, OficinaDoSigilo } from './OficinaDoSigilo';
import { Servidores, Sigilos } from './Sigilos';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/caos/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos' | 'atalho'>;
type AoUsar = (cena: ParaUsar) => void;
const no = (x: number, y: number) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;

export default function PaginaDoCaos({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null), hoje = dailyDateKey(new Date());
  const seta = setaDe(aberta) ?? SETAS[0];
  const abrir = (id: SetaId) => { if (id !== seta.id || !aberta) setParams({ caos: id }, { replace: true, state: MESMO_LUGAR }); lugar.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com uma seta pedida cai nela; sem pedido, começa na estrela.
  useEffect(() => { if (state?.mesmoLugar) return; if (setaDe(aberta)) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Magia do Caos"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Magia do Caos</h1><p>{TEXTOS_DO_CAOS.abertura}</p></header>

    <section aria-labelledby="caos-estrela">
      <h2 id="caos-estrela" className="ds-titulo-ornado">A estrela do caos</h2>
      <nav className="casa-bruxa" aria-label="Escolher a seta">
        <img src={cena('estrela')} alt="" width={960} height={1120} decoding="async" />
        {SETAS.map(item => <button key={item.id} type="button" aria-current={item.id === seta.id || undefined} aria-label={item.nome} style={no(item.x, item.y)} onClick={() => abrir(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_CAOS.estrela}</p>
    </section>

    <div ref={lugar} key={seta.id} className="alquimia-sala">
      <section className="cenas wicca-faces" aria-labelledby="caos-seta">
        <article>
          {seta.id !== 'cores' && <img className="bruxaria-cena" src={cena(seta.id)} alt="" width={960} height={720} decoding="async" />}
          <header><small>{SETAS.indexOf(seta) + 1} de {SETAS.length}</small><h3 id="caos-seta">{seta.nome}</h3><p>{seta.tema}</p></header>
          <dl>
            <div><dt>A ideia</dt><dd>{seta.ideia}</dd></div>
            <div><dt>Como se faz</dt><dd>{seta.comoSeFaz}</dd></div>
            <div><dt>Na vida real</dt><dd>{seta.naVida}</dd></div>
            <div><dt>Observe em você</dt><dd>{seta.observe}</dd></div>
            {seta.cuidado && <div><dt>Cuidado</dt><dd>{seta.cuidado}</dd></div>}
          </dl>
          <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(seta)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
          <nav className="compendio-ligacoes" aria-label={`Mais sobre ${seta.nome}`}><Link className="ds-elo" to={seta.atalho.para}>{seta.atalho.rotulo}</Link></nav>
        </article>
      </section>
      {seta.id === 'sigilos' ? <><DaFraseAoDesenho /><Sigilos /><OutrosSigilos /></>
        : seta.id === 'crenca' ? <Dado aoUsar={setUsar} />
          : seta.id === 'gnose' ? <Gnose />
            : seta.id === 'servidores' ? <><Servidores hoje={hoje} ideias={IDEIAS_DE_SERVIDOR} /><Parentes /></>
              : seta.id === 'cores' ? <Cores aoUsar={setUsar} />
                : seta.id === 'pop' ? <Figuras aoUsar={setUsar} />
                  : seta.id === 'acaso' ? <Recorte /> : <Resultados aoFazer={() => abrir('sigilos')} />}
    </div>

    <section className="ds-moldura" aria-labelledby="caos-historia">
      <h2 id="caos-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DO_CAOS.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_CAOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_CAOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_CAOS.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=magia-do-caos">A ficha da magia do caos</Link><Link className="ds-elo" to="/altar?compendio=discordianismo">Discordianismo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Três frases prontas, para ver o caminho antes de fazer o seu. */
function DaFraseAoDesenho() {
  const [frase, setFrase] = useState<string>(FRASES_DE_EXEMPLO[0]), [oficina, setOficina] = useState(false);
  return <section className="ds-moldura" aria-labelledby="caos-frase">
    <h2 id="caos-frase" className="ds-titulo-ornado">Da frase ao sinal</h2>
    <div className="ds-campo"><span>Veja com um exemplo</span><div className="cenas-gestos" role="group" aria-label="Escolher o exemplo">{FRASES_DE_EXEMPLO.map(item => <button key={item} type="button" aria-pressed={item === frase} onClick={() => setFrase(item)}>{item}</button>)}</div></div>
    <ol className="caos-passos" aria-live="polite">
      <li><small>As letras repetidas saem</small><FraseCortada frase={frase} /></li>
      <li><small>As que ficam se juntam</small><div className="caos-aceso"><DesenhoDoSigilo tracos={juntarLetras(frase, 'juntas')} nome={`O sigilo de "${frase}"`} /></div></li>
    </ol>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setOficina(true)}><Sparkles size={16} aria-hidden="true" />Fazer o meu</button></div>
    {oficina && <OficinaDoSigilo aoFechar={() => setOficina(false)} />}
  </section>;
}

function OutrosSigilos() {
  return <section className="ds-moldura" aria-labelledby="caos-outros">
    <h2 id="caos-outros" className="ds-titulo-ornado">Outros jeitos</h2>
    <dl>{OUTROS_SIGILOS.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
  </section>;
}

/** O dado sorteia um jeito de olhar. Nada fica guardado: a pessoa leva o que quiser para o dia. */
function Dado({ aoUsar }: { aoUsar: AoUsar }) {
  const [id, setId] = useState<string | null>(null), [vez, setVez] = useState(0), olhar = OLHARES.find(item => item.id === id), cartao = useRef<HTMLElement>(null);
  const rolar = () => { const outros = OLHARES.filter(item => item.id !== id); setId(outros[Math.floor(Math.random() * outros.length)].id); setVez(vez + 1); cartao.current?.scrollIntoView({ block: 'start' }); };
  return <section ref={cartao} className="cenas wicca-faces caos-dado" aria-labelledby="caos-dado">
    <h2 id="caos-dado" className="ds-titulo-ornado">O dado dos olhares</h2>
    <p className="cenas-abertura">{TEXTOS_DO_CAOS.dado}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={rolar}><Dices size={16} aria-hidden="true" />{olhar ? 'Rolar de novo' : 'Rolar o dado'}</button></div>
    <div className="wicca-cinco caos-seis" role="group" aria-label="Escolher o olhar">{OLHARES.map((item, i) => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={`Lado ${i + 1}: ${item.nome}`} onClick={() => setId(item.id)}><img src={cena(`olhar-${item.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" /></button>)}</div>
    <div role="status">{olhar && <article key={vez} className="caos-saiu">
      <img className="bruxaria-cena" src={cena(`olhar-${olhar.id}`)} alt="" width={600} height={600} decoding="async" />
      <header><small>Lado {OLHARES.indexOf(olhar) + 1}</small><h3>{olhar.nome}</h3><p>{olhar.tema}</p></header>
      <dl><div><dt>O olhar de hoje</dt><dd>{olhar.texto}</dd></div><div><dt>Para vestir</dt><dd>{olhar.faca}</dd></div><div><dt>À noite, pergunte</dt><dd>{olhar.observe}</dd></div></dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(olhar)}><Sparkles size={16} aria-hidden="true" />Levar um gesto para hoje</button></div>
    </article>}</div>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_CAOS.dadoDeOnde}</p>
  </section>;
}

function Gnose() {
  const [id, setId] = useState(CAMINHOS_DA_GNOSE[0].id), caminho = CAMINHOS_DA_GNOSE.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="caos-gnose">
    <h2 id="caos-gnose" className="ds-titulo-ornado">Os dois caminhos</h2>
    <div className="ds-fichas ds-fichas--linha caos-escolha" role="group" aria-label="Escolher o caminho">{CAMINHOS_DA_GNOSE.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <p className="altar-frase">{caminho.texto}</p>
    <dl>{caminho.jeitos.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <h3 className="wicca-sub">Experimente agora</h3>
    <p className="altar-quieto">{caminho.passo.texto}</p>
    <Tempo key={id} passo={caminho.passo} />
    <nav className="compendio-ligacoes" aria-label="Mais sobre a palavra gnose"><Link className="ds-elo" to="/altar?gnosticismo=gnoses">Uma palavra, várias gnoses</Link></nav>
  </section>;
}

function Parentes() {
  return <section className="ds-moldura" aria-labelledby="caos-parentes">
    <h2 id="caos-parentes" className="ds-titulo-ornado">Parecidos</h2>
    <dl>{PARENTES_DO_SERVIDOR.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <nav className="compendio-ligacoes" aria-label="No Compêndio"><Link className="ds-elo" to="/altar?compendio=tulpa">Tulpa</Link><Link className="ds-elo" to="/altar?compendio=egregora">Egrégora</Link></nav>
  </section>;
}

function Cores({ aoUsar }: { aoUsar: AoUsar }) {
  const [id, setId] = useState(CORES_DO_CAOS[0].id), cor = CORES_DO_CAOS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="caos-cores">
    <h2 id="caos-cores" className="ds-titulo-ornado">A roda das cores</h2>
    <p>{TEXTOS_DO_CAOS.cores}</p>
    <div className="wicca-circulo caos-cores" role="group" aria-label="Escolher a cor">
      <img src={cena('cores')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {CORES_DO_CAOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={`${item.nome}: ${item.tema}`} style={no(item.x, item.y)} onClick={() => setId(item.id)}><i aria-hidden="true" /></button>)}
    </div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{cor.nome}: {cor.tema.toLowerCase()}</strong><p>{cor.texto}</p><small>Pergunte: {cor.observe}</small>{cor.cuidado && <small>{cor.cuidado}</small>}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(cor)}><Sparkles size={16} aria-hidden="true" />Levar para o dia</button><Link className="ds-elo" to={cor.atalho.para}>{cor.atalho.rotulo}</Link></div>
    <p className="liceu-nota">{TEXTOS_DO_CAOS.coresDeOnde}</p>
  </section>;
}

function Figuras({ aoUsar }: { aoUsar: AoUsar }) {
  const [id, setId] = useState(FIGURAS[0].id), figura = FIGURAS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="caos-figuras">
    <h2 id="caos-figuras" className="ds-titulo-ornado">Quem chamar?</h2>
    <p>{TEXTOS_DO_CAOS.figuras}</p>
    <div className="ds-fichas ds-fichas--linha caos-escolha" role="group" aria-label="Escolher a figura">{FIGURAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{figura.nome}: {figura.tema.toLowerCase()}</strong><p>{figura.texto}</p><p className="altar-frase">{figura.pergunta}</p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(figura)}><Sparkles size={16} aria-hidden="true" />Levar para o dia</button></div>
    <h3 className="wicca-sub">O sigilo que dura meses</h3>
    <p>{HIPERSIGILO}</p>
    <nav className="compendio-ligacoes" aria-label="Onde fazer o seu"><Link className="ds-elo" to="/diario">Diário</Link><Link className="ds-elo" to="/atelie">Ateliê</Link></nav>
  </section>;
}

/** Corta um texto em tiras e mistura. Tocar numa tira a tira do caminho. */
function Recorte() {
  const [texto, setTexto] = useState(TEXTO_PARA_RECORTAR), [tiras, setTiras] = useState<string[]>([]), [vez, setVez] = useState(0), pronto = texto.trim();
  const cortar = () => { setTiras(recortar(texto, Math.random)); setVez(vez + 1); };
  return <section className="ds-moldura" aria-labelledby="caos-recorte">
    <h2 id="caos-recorte" className="ds-titulo-ornado">A cartola</h2>
    <p>{TEXTOS_DO_CAOS.recorte}</p>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); cortar(); }}>
      <label className="ds-campo"><span>O texto</span><textarea rows={4} maxLength={MAIOR_RECORTE} value={texto} onChange={e => setTexto(e.target.value)} /></label>
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="secundario" disabled={!pronto}><Shuffle size={16} aria-hidden="true" />{tiras.length ? 'Misturar de novo' : 'Recortar e misturar'}</button></div>
    </form>
    {tiras.length > 0 && <><ul key={vez} className="caos-tiras" aria-label="As tiras">{tiras.map((tira, i) => <li key={`${i}-${tira}`} style={{ '--i': i } as CSSProperties}><button type="button" aria-label={`Tirar "${tira}"`} onClick={() => setTiras(tiras.filter((_, j) => j !== i))}>{tira}</button></li>)}</ul><p className="liceu-nota altar-quieto">Toque nas que não dizem nada, até sobrar a sua frase.</p></>}
    <p className="liceu-nota">{TEXTOS_DO_CAOS.recorteDeOnde}</p>
  </section>;
}

function Resultados({ aoFazer }: { aoFazer: () => void }) {
  const sigilos = sigilosDe(useAppStore(state => state.altarItens)), conta = contaDosSigilos(sigilos), [aberto, setAberto] = useState<Sigilo | null>(null);
  return <section className="ds-moldura" aria-labelledby="caos-resultados">
    <h2 id="caos-resultados" className="ds-titulo-ornado">A conta honesta</h2>
    <p>{TEXTOS_DO_CAOS.resultados}</p>
    {conta.length > 0 && <p className="altar-frase altar-quieto">{conta.join(', ')}</p>}
    {sigilos.length ? <ul className="liceu-lista liceu-fios caos-resultados">{sigilos.map(sigilo => <li key={sigilo.id}><button type="button" className="altar-pratica" onClick={() => setAberto(sigilo)}><DesenhoDoSigilo tracos={sigilo.tracos} /><span><strong>{sigilo.nome}</strong><small>{sigilo.frase ?? 'A frase foi esquecida.'}</small><small>{sigilo.resultado ? `${ESTADOS_DO_SIGILO.find(item => item.id === sigilo.resultado!.estado)?.nome}, em ${dataCurta(sigilo.resultado.dia)}` : `Em aberto desde ${dataCurta(sigilo.cadastro)}`}</small></span></button></li>)}</ul>
      : <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoFazer}>Fazer o primeiro sigilo</button></div>}
    <p className="liceu-nota">{TEXTOS_DO_CAOS.apofenia}</p>
    {aberto && <FolhaDoResultado sigilo={aberto} aoFechar={() => setAberto(null)} />}
  </section>;
}

function FolhaDoResultado({ sigilo, aoFechar }: { sigilo: Sigilo; aoFechar: () => void }) {
  const [estado, setEstado] = useState<EstadoDoSigilo | undefined>(sigilo.resultado?.estado), [nota, setNota] = useState(sigilo.resultado?.nota ?? ''), [erro, setErro] = useState('');
  const salvar = (novo?: EstadoDoSigilo) => { const falha = tentar(() => useAppStore.getState().anotarSigilo(sigilo.id, novo, nota)); setErro(falha); if (!falha) { toast(novo ? 'Resultado anotado.' : 'O sigilo voltou a ficar em aberto.'); aoFechar(); } };
  return <Folha titulo={sigilo.nome} descricao={sigilo.frase ?? 'A frase foi esquecida.'} aoFechar={aoFechar} className="liceu modulo-altar">
    <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); if (estado) salvar(estado); else setErro('Escolha o que aconteceu.'); }}>
      <div className="caos-aceso"><DesenhoDoSigilo tracos={sigilo.tracos} /></div>
      <div className="ds-campo"><span>O que aconteceu?</span><div className="ds-fichas ds-fichas--linha caos-escolha" role="group" aria-label="O que aconteceu?">{ESTADOS_DO_SIGILO.map(item => <button key={item.id} type="button" aria-pressed={item.id === estado} onClick={() => setEstado(item.id)}>{item.nome}</button>)}</div></div>
      <label className="ds-campo"><span>O que você fez para isso? (opcional)</span><textarea rows={3} maxLength={LIMITES.texto} value={nota} onChange={e => setNota(e.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>{sigilo.resultado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => salvar()}>Deixar em aberto</button>}</div>
    </form>
  </Folha>;
}

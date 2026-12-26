/** O som, a voz e a palavra (ADR-031, seção 41): um vale com eco é o desenho e o índice, e cada canto abre uma sala, uma por vez. Mora em `/altar?som=…`, com o nome de uma sala ou de uma cena. Os sons são feitos na hora e só tocam com um toque. Nada daqui dá pontos, usa o microfone ou guarda o que se escreve. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Sparkles, Square, Volume2 } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { DIZEM, INSTRUMENTOS, LIMITE_DA_FRASE, LUGARES_DO_CORPO, PLACAS, PROVAS, RAZOES, SALAS_DO_SOM, SONS_DO_CORPO, TEXTOS_DO_SOM, TIPOS_DE_FRASE, TROCAS, VOZ_HOJE, ZUMBIDO, montarFrase, passoDaFrase, tremorDaPlaca, type SalaDoSomId } from '@/lib/altar/guias/som';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { DURACAO, criarInstrumentos, type Instrumentos } from './som-do-vale';
import { UsarNaVida } from './UsarNaVida';
import { TONS, criarVoz, duracaoDaSilaba, type TomDaVoz, type Voz } from './voz';

const cena = (id: string) => `/compendio/som/cenas/${id}.webp`;
type ParaUsar = Pick<CenaDeSala, 'nome' | 'observe' | 'gestos'>;
type Usar = (cena: ParaUsar) => void;

export default function PaginaDoSom({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  const pedida = acharSala(SALAS_DO_SOM, aberta), sala = pedida ?? acharSala(SALAS_DO_SOM, 'porque')!;
  const abrir = (id: string) => setParams({ som: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoSomId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  const irPara = (id: string) => { abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do som"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>O som, a voz e a palavra</h1><p>{TEXTOS_DO_SOM.abertura}</p></header>

    <section aria-labelledby="som-vale">
      <h2 id="som-vale" className="ds-titulo-ornado">O vale do eco</h2>
      <nav className="casa-bruxa" aria-label="Escolher o canto do vale">
        <img src={cena('vale')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_SOM.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_SOM.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'porque' ? <PorQue /> : sala.id === 'dizer' ? <Dizer aoUsar={setUsar} /> : sala.id === 'vibra' ? <OndeVibra /> : sala.id === 'instrumentos' ? <Tocar /> : sala.id === 'areia' ? <Areia /> : sala.id === 'voz-hoje' ? <VozHoje aoAbrir={irPara} aoUsar={setUsar} />
        : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="som-sala" aoAbrir={abrir} aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="som-cuidado">
      <h2 id="som-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DO_SOM.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?cerimonial=">Os nomes da magia cerimonial</Link><Link className="ds-elo" to="/altar?hinduismo=">Hinduísmo</Link><Link className="ds-elo" to="/chakras">Chakras</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=palavra-dita">O ritual "A palavra dita"</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O título, o desenho e a abertura que toda sala sem cenas tem. */
function Abertura({ id }: { id: SalaDoSomId }) {
  const sala = acharSala(SALAS_DO_SOM, id)!;
  return <><h2 id="som-sala" className="ds-titulo-ornado">{sala.nome}</h2><img className="bruxaria-cena" src={cena(id)} alt="" width={960} height={720} loading="lazy" decoding="async" />{sala.abertura && <p>{sala.abertura}</p>}</>;
}

function PorQue() {
  return <>
    <section className="ds-moldura" aria-labelledby="som-sala">
      <Abertura id="porque" />
      <p className="altar-frase">{TEXTOS_DO_SOM.frase}</p>
      <dl className="som-razoes">{RAZOES.map(item => <div key={item.id}><dt>{item.nome}<small data-prova={item.prova}>{PROVAS[item.prova]}</small></dt><dd>{item.texto}</dd></div>)}</dl>
      <p>{TEXTOS_DO_SOM.resposta}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="som-fontes">
      <h2 id="som-fontes" className="ds-titulo-ornado">De onde vem</h2>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_SOM.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_SOM.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_SOM.deOnde}</p>
    </section>
  </>;
}

/** Uma frase em duas partes, para dizer três vezes. */
function Dizer({ aoUsar }: { aoUsar: Usar }) {
  const [id, setId] = useState<string>(TIPOS_DE_FRASE[0].id), [partes, setPartes] = useState(['', '']), [vezes, setVezes] = useState(0), tipo = TIPOS_DE_FRASE.find(item => item.id === id)!, frase = montarFrase(tipo, partes[0], partes[1]);
  const escrever = (i: number, texto: string) => { setPartes(antes => antes.map((parte, n) => n === i ? texto : parte)); setVezes(0); };
  return <>
    <section className="ds-moldura som-dizer" aria-labelledby="som-sala">
      <Abertura id="dizer" />
      <div className="cenas-gestos" role="group" aria-label="O que você quer dizer">{TIPOS_DE_FRASE.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => { if (item.id !== id) { setId(item.id); setPartes(['', '']); setVezes(0); } }}>{item.nome}</button>)}</div>
      {tipo.campos.map((campo, i) => <label key={`${id}-${i}`} className="ds-campo"><span>{campo.rotulo}</span><input value={partes[i]} maxLength={LIMITE_DA_FRASE} placeholder={campo.exemplo} autoComplete="off" onChange={evento => escrever(i, evento.target.value)} /></label>)}
      <div role="status" className="elemental-hoje">{frase && <><p className="altar-frase">{frase}</p><p>{vezes === 0 ? 'Diga em voz alta, devagar, três vezes.' : vezes < 3 ? `Mais ${3 - vezes === 1 ? 'uma vez' : 'duas vezes'}. Agora ouvindo a sua voz.` : tipo.dica}</p></>}</div>
      {frase && <div className="liceu-acoes liceu-acoes-centro">{vezes < 3
        ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setVezes(vezes + 1)}>Eu disse ({vezes} de 3)</button>
        : <><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar({ nome: 'O que eu disse', observe: tipo.observe, gestos: [passoDaFrase(partes[1])] })}><Sparkles size={16} aria-hidden="true" />Levar o passo para o meu dia</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setPartes(['', '']); setVezes(0); }}>Dizer outra</button></>}</div>}
    </section>
    <section className="ds-moldura" aria-labelledby="som-positivas">
      <h2 id="som-positivas" className="ds-titulo-ornado">Palavras positivas</h2>
      <p>Uma frase boa ajuda quando você acredita nela. Quando não acredita, a cabeça responde "mentira", e a pessoa pode se sentir pior. O caminho é trocar a frase grande por uma verdadeira.</p>
      <ul className="som-trocas">{TROCAS.map(item => <li key={item.de}><span>{item.de}</span><ArrowRight size={16} aria-label="Troque por:" /><strong>{item.por}</strong></li>)}</ul>
    </section>
  </>;
}

/** Um som que a voz do app entoa, e a pessoa diz onde sentiu. */
function OndeVibra() {
  const [id, setId] = useState<string>(SONS_DO_CORPO[0].id), [tom, setTom] = useState<TomDaVoz>('media'), [senti, setSenti] = useState<Readonly<Record<string, string>>>({}), [soa, setSoa] = useState(0), voz = useRef<Voz | null>(null), relogio = useRef(0);
  const som = SONS_DO_CORPO.find(item => item.id === id)!, marcados = SONS_DO_CORPO.filter(item => senti[item.id]);
  const calar = () => { window.clearTimeout(relogio.current); voz.current?.calar(); setSoa(0); };
  useEffect(() => () => { window.clearTimeout(relogio.current); voz.current?.desmontar(); }, []);
  const ouvir = () => { calar(); voz.current ??= criarVoz(); voz.current.entoar(som.silabas, { hz: TONS[tom].hz }); setSoa(soa + 1); relogio.current = window.setTimeout(() => setSoa(0), (som.silabas.length * duracaoDaSilaba(som.silabas.length) + 1) * 1000); };
  return <>
    <section className="ds-moldura" aria-labelledby="som-sala">
      <Abertura id="vibra" />
      <div className="som-letras" role="group" aria-label="Escolher o som">{SONS_DO_CORPO.map(item => <button key={item.id} type="button" aria-label={item.nome} aria-pressed={item.id === id} onClick={() => { calar(); setId(item.id); }}>{item.letra}</button>)}</div>
      <p className="altar-frase">{som.boca}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={soa ? calar : ouvir}>{soa ? <><Square size={16} aria-hidden="true" />Parar</> : <><Volume2 size={16} aria-hidden="true" />Ouvir o som</>}</button></div>
      <div className="ds-campo"><span>A voz do app</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="A voz do app">{(Object.keys(TONS) as TomDaVoz[]).map(item => <button key={item} type="button" aria-pressed={item === tom} onClick={() => { calar(); setTom(item); }}>{TONS[item].nome}</button>)}</div></div>
      <div className="ds-campo"><span>Agora com a sua voz. Onde você sentiu?</span><div className="cenas-gestos som-lugares" role="group" aria-label="Onde você sentiu">{LUGARES_DO_CORPO.map(item => <button key={item} type="button" aria-pressed={senti[id] === item} onClick={() => setSenti({ ...senti, [id]: item })}>{item}</button>)}</div></div>
      <div role="status">{marcados.length > 0 && <dl className="som-mapa">{marcados.map(item => <div key={item.id}><dt>{item.letra}</dt><dd>{senti[item.id]}</dd></div>)}</dl>}</div>
      <p className="liceu-nota">Não há resposta certa. Cada corpo é uma caixa de som diferente. O mapa some quando você sai.</p>
    </section>
    <section className="ds-moldura" aria-labelledby="som-zumbido">
      <h2 id="som-zumbido" className="ds-titulo-ornado">Seis zumbidos</h2>
      <ol className="som-passos">{ZUMBIDO.passos.map(item => <li key={item}>{item}</li>)}</ol>
      <p>{ZUMBIDO.porque}</p>
      <p><strong>Cuidado.</strong> {ZUMBIDO.cuidado}</p>
    </section>
  </>;
}

/** O aparelho de som das salas que tocam: um por sala, desligado quando ela fecha. */
function useInstrumentos() {
  const aparelho = useRef<Instrumentos | null>(null), relogio = useRef(0), [tocando, setTocando] = useState('');
  useEffect(() => () => { window.clearTimeout(relogio.current); aparelho.current?.desmontar(); }, []);
  const parar = () => { window.clearTimeout(relogio.current); aparelho.current?.calar(); setTocando(''); };
  const tocar = (id: string, segundos: number, fazer: (som: Instrumentos) => void) => { window.clearTimeout(relogio.current); aparelho.current ??= criarInstrumentos(); fazer(aparelho.current); setTocando(id); relogio.current = window.setTimeout(() => setTocando(''), segundos * 1000); };
  return { tocando, tocar, parar };
}

function Tocar() {
  const [id, setId] = useState<string>(INSTRUMENTOS[0].id), { tocando, tocar, parar } = useInstrumentos(), item = INSTRUMENTOS.find(um => um.id === id)!, sala = acharSala(SALAS_DO_SOM, 'instrumentos')!;
  return <section className="ds-moldura" aria-labelledby="som-sala">
    <h2 id="som-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <p>{sala.abertura}</p>
    <div className="som-prateleira" role="group" aria-label="Escolher o instrumento">{INSTRUMENTOS.map(um => <button key={um.id} type="button" aria-pressed={um.id === id} onClick={() => { parar(); setId(um.id); }}><img src={cena(um.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><span>{um.nome}</span></button>)}</div>
    <article className="som-instrumento" data-toca={tocando === id || undefined}>
      <img className="bruxaria-cena" src={cena(id)} alt="" width={960} height={720} decoding="async" />
      <header><h3>{item.nome}</h3><p>{item.tema}</p></header>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => tocando === id ? parar() : tocar(id, DURACAO[item.id], som => som.tocar(item.id))}>{tocando === id ? <><Square size={16} aria-hidden="true" />Parar</> : <><Volume2 size={16} aria-hidden="true" />Tocar</>}</button></div>
      <p>{item.texto}</p>
      <dl><div><dt>No seu dia</dt><dd>{item.uso}</dd></div></dl>
    </article>
  </section>;
}

const GRAOS = 2400, PASSOS = 210, SEGUNDOS_DA_NOTA = 3.6;
/** A areia anda enquanto a placa treme debaixo dela, e para onde a placa está quieta. */
function Placa({ n, m, vez }: { n: number; m: number; /** Muda a cada toque, para a areia se espalhar de novo. */ vez: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const quadro = tela.current, g = quadro?.getContext('2d'); if (!quadro || !g) return;
    const lado = quadro.width, cor = getComputedStyle(quadro).color, x = Float32Array.from({ length: GRAOS }, Math.random), y = Float32Array.from({ length: GRAOS }, Math.random);
    const andar = () => { for (let i = 0; i < GRAOS; i++) { const forca = .004 + tremorDaPlaca(n, m, x[i], y[i]) * .062; x[i] += (Math.random() - .5) * forca; y[i] += (Math.random() - .5) * forca; if (x[i] < 0 || x[i] > 1) x[i] = Math.random(); if (y[i] < 0 || y[i] > 1) y[i] = Math.random(); } };
    const pintar = () => { g.clearRect(0, 0, lado, lado); g.fillStyle = cor; for (let i = 0; i < GRAOS; i++) g.fillRect(x[i] * (lado - 4) + 1, y[i] * (lado - 4) + 1, 2.4, 2.4); };
    if (!vez || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { for (let i = 0; i < (vez ? PASSOS : 0); i++) andar(); pintar(); return; }
    let passo = 0, pedido = 0; const rodar = () => { andar(); pintar(); if (++passo < PASSOS) pedido = requestAnimationFrame(rodar); }; rodar();
    return () => cancelAnimationFrame(pedido);
  }, [n, m, vez]);
  return <canvas ref={tela} width={560} height={560} className="som-placa" role="img" aria-label={vez ? 'A areia parou em linhas, onde a placa não treme' : 'Areia espalhada por uma placa quadrada'} />;
}

function Areia() {
  const [id, setId] = useState(''), [vez, setVez] = useState(0), { tocar } = useInstrumentos(), placa = PLACAS.find(item => item.id === id), sala = acharSala(SALAS_DO_SOM, 'areia')!;
  return <>
    <section className="ds-moldura" aria-labelledby="som-sala">
      <h2 id="som-sala" className="ds-titulo-ornado">{sala.nome}</h2>
      <p>{sala.abertura}</p>
      <Placa n={placa?.n ?? 1} m={placa?.m ?? 2} vez={vez} />
      <div className="som-letras" role="group" aria-label="Escolher a nota, da mais grave à mais aguda">{PLACAS.map(item => <button key={item.id} type="button" aria-label={`Nota ${item.nome}, ${item.hz} hertz`} aria-pressed={item.id === id} onClick={() => { setId(item.id); setVez(vez + 1); tocar(item.id, SEGUNDOS_DA_NOTA, som => som.soar(item.hz, SEGUNDOS_DA_NOTA)); }}>{item.nome}</button>)}</div>
      <p className="liceu-nota">{placa ? `${placa.hz} vibrações por segundo. ` : ''}Da mais grave à mais aguda: quanto mais aguda, mais linhas. Numa placa de verdade, as notas mudam com o tamanho e o metal.</p>
    </section>
    <section className="ds-moldura" aria-labelledby="som-dizem">
      <h2 id="som-dizem" className="ds-titulo-ornado">O que dizem por aí</h2>
      <p>Seis frases que circulam muito. Toque para ver o que se sustenta.</p>
      <div className="som-dizem">{DIZEM.map(item => <details key={item.id} className="altar-grupo"><summary>{item.frase} <small data-veredito={item.veredito}>{item.veredito === 'sim' ? 'É verdade' : item.veredito === 'em parte' ? 'Em parte' : 'Sem prova'}</small></summary><p>{item.texto}</p></details>)}</div>
    </section>
  </>;
}

/** Como a voz está leva a um gesto, a um canto do vale e a um lugar do app. */
function VozHoje({ aoAbrir, aoUsar }: { aoAbrir: (id: string) => void; aoUsar: Usar }) {
  const [escolha, setEscolha] = useState(''), voz = VOZ_HOJE.find(item => item.id === escolha), sala = voz && acharSala(SALAS_DO_SOM, voz.canto), canto = voz && (sala?.cenas.find(item => item.id === voz.canto) ?? sala);
  return <section className="ds-moldura" aria-labelledby="som-sala">
    <Abertura id="voz-hoje" />
    <div className="cenas-gestos" role="group" aria-label="Como está a sua voz">{VOZ_HOJE.map(item => <button key={item.id} type="button" aria-pressed={item.id === escolha} onClick={() => setEscolha(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="elemental-hoje">{voz && <><p className="altar-frase">{voz.frase}</p><p>{voz.faca}</p></>}</div>
    {voz && <>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(voz)}><Sparkles size={16} aria-hidden="true" />Usar no meu dia</button>
        {canto && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(voz.canto)}>Ver "{canto.nome}"</button>}
      </div>
      <nav className="compendio-ligacoes" aria-label="Outro lugar do app"><Link className="ds-elo" to={voz.para}>{voz.rotulo}</Link></nav>
    </>}
  </section>;
}

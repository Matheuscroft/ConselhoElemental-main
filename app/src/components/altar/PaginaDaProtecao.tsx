/** Proteção e limpeza (ADR-031, seção 59): um castelo é o desenho e o índice, e cada lugar dele abre uma sala, uma por vez. Mora em `/altar?protecao=…`, com o nome de uma sala ou de uma cena. A limpeza, as frases do portão, os quatro lados e os sinais de golpe não guardam nada. Ler e tocar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { COM_QUE, FECHAR_O_PORTAO, LADOS, O_QUE_PESA, SALAS_DA_PROTECAO, SINAIS_DE_GOLPE, TEMPOS, TEXTOS_DA_PROTECAO, lerSinais, montarLimpeza, type ComQue, type LadoId, type SalaDaProtecaoId, type TempoDaLimpeza } from '@/lib/altar/guias/protecao';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './protecao.css';

const cena = (id: string) => `/compendio/protecao/cenas/${id}.webp`;
const DEPOIS = { fosso: MinhaLimpeza, portao: FecharOPortao, muralha: QuatroLados, masmorra: SinaisDeGolpe } as const;
const NOTAS: Partial<Record<SalaDaProtecaoId, string>> = { fosso: 'Mais abaixo, monte a sua limpeza.', portao: 'Mais abaixo, frases para fechar o portão.', muralha: 'Mais abaixo, um círculo para fechar com o dedo.', masmorra: 'Mais abaixo, os sinais de golpe para marcar.' };
const FRASES = { titulo: TEXTOS_DA_PROTECAO.frases, itens: O_QUE_PESA };

export default function PaginaDaProtecao({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pela água: limpar vem antes de guardar.
  const pedida = acharSala(SALAS_DA_PROTECAO, aberta), sala = pedida ?? acharSala(SALAS_DA_PROTECAO, 'fosso')!;
  const abrir = (id: string) => setParams({ protecao: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDaProtecaoId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Proteção"><VoltaDaPagina pagina="protecao" /></nav>
    <header className="ds-topo-guia"><h1>Proteção e limpeza</h1><p>{TEXTOS_DA_PROTECAO.abertura}</p></header>

    <section aria-labelledby="protecao-castelo">
      <h2 id="protecao-castelo" className="ds-titulo-ornado">O castelo</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar do castelo">
        <img src={cena('castelo')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DA_PROTECAO.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_PROTECAO.mapa}</p>
      <nav className="compendio-ligacoes" aria-label="No resto do app"><Link className="ds-elo" to="/altar?popular=amuletos">Os amuletos do Brasil</Link><Link className="ds-elo" to="/altar?fengshui=guardioes">Os guardiões da casa</Link></nav>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'estante' ? <CasaDoGuarda /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="protecao-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'quarto' ? FRASES : undefined} nota={NOTAS[sala.id]} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="protecao-cuidado">
      <h2 id="protecao-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DA_PROTECAO.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=rituais&modelo=limpar-guardar-fechar">Ritual de limpar, guardar e fechar</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=fechar-o-portao">Ritual de fechar o portão</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=limpeza-casa">Ritual de limpeza da casa</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O tempo e o que se tem à mão viram três passos. */
function MinhaLimpeza() {
  const [tempo, setTempo] = useState<TempoDaLimpeza>(10), [com, setCom] = useState<ComQue | null>(null);
  return <section className="ds-moldura" aria-labelledby="protecao-limpeza">
    <h2 id="protecao-limpeza" className="ds-titulo-ornado">A minha limpeza</h2>
    <p>{TEXTOS_DA_PROTECAO.limpeza}</p>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quanto tempo">{TEMPOS.map(n => <button key={n} type="button" aria-pressed={n === tempo} onClick={() => setTempo(n)}>{n} min</button>)}</div>
    <div className="cenas-gestos protecao-dois" role="group" aria-label="O que você tem">{COM_QUE.map(item => <button key={item.id} type="button" aria-pressed={item.id === com} onClick={() => setCom(item.id)}>{item.nome}</button>)}</div>
    <div role="status">{com && <ol className="protecao-passos">{montarLimpeza(tempo, com).map(([nome, texto]) => <li key={nome}><strong>{nome}</strong><span>{texto}</span></li>)}</ol>}</div>
    <p className="liceu-nota">{TEXTOS_DA_PROTECAO.limpezaNota}</p>
  </section>;
}

/** Uma frase para a primeira vez e outra para quando não ouviram. */
function FecharOPortao() {
  const [qual, setQual] = useState<string | null>(null), item = FECHAR_O_PORTAO.find(opcao => opcao.id === qual);
  return <section className="ds-moldura" aria-labelledby="protecao-portao">
    <h2 id="protecao-portao" className="ds-titulo-ornado">Fechar o portão</h2>
    <p>{TEXTOS_DA_PROTECAO.recado}</p>
    <div className="cenas-gestos protecao-dois" role="group" aria-label="O que acontece">{FECHAR_O_PORTAO.map(opcao => <button key={opcao.id} type="button" aria-pressed={opcao.id === qual} onClick={() => setQual(opcao.id)}>{opcao.quando}</button>)}</div>
    <div role="status">{item && <dl className="protecao-frases"><div><dt>Na primeira vez</dt><dd>“{item.gentil}”</dd></div><div><dt>Se não ouviram</dt><dd>“{item.firme}”</dd></div></dl>}</div>
    <p className="liceu-nota">{TEXTOS_DA_PROTECAO.recadoNota}</p>
  </section>;
}

/** O arco de cada lado, na roda de 100 de raio. */
const arco = (i: number) => { const a = (i * 90 - 135 + 3) * Math.PI / 180, b = (i * 90 - 45 - 3) * Math.PI / 180, p = (t: number) => `${(Math.cos(t) * 92).toFixed(1)} ${(Math.sin(t) * 92).toFixed(1)}`; return `M${p(a)}A92 92 0 0 1 ${p(b)}`; };

/** Quatro toques fecham o círculo. */
function QuatroLados() {
  const [acesos, setAcesos] = useState<readonly LadoId[]>([]), fechado = acesos.length === LADOS.length, ultimo = LADOS.find(lado => lado.id === acesos.at(-1));
  return <section className="ds-moldura" aria-labelledby="protecao-lados">
    <h2 id="protecao-lados" className="ds-titulo-ornado">Os quatro lados</h2>
    <p>{TEXTOS_DA_PROTECAO.circulo}</p>
    <div className="protecao-roda" data-fechada={fechado || undefined} role="group" aria-label="Os quatro lados">
      <svg viewBox="-104 -104 208 208" aria-hidden="true"><circle className="protecao-meio" r={19} />{LADOS.map((lado, i) => <path key={lado.id} d={arco(i)} data-aceso={acesos.includes(lado.id) || undefined} />)}</svg>
      {LADOS.map(lado => <button key={lado.id} type="button" data-lado={lado.id} aria-pressed={acesos.includes(lado.id)} onClick={() => setAcesos(antes => antes.includes(lado.id) ? antes : [...antes, lado.id])}>{lado.nome}</button>)}
    </div>
    <div role="status" className="protecao-agora">{ultimo && <p className="altar-frase">{ultimo.frase}</p>}{fechado && <p>{TEXTOS_DA_PROTECAO.circuloFechado}</p>}</div>
    {acesos.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAcesos([])}>{fechado ? 'Abrir o círculo' : 'Recomeçar'}</button></div>}
    <p className="liceu-nota">{TEXTOS_DA_PROTECAO.circuloNota}</p>
  </section>;
}

/** Os sinais que se repetem em golpes. Não acusa ninguém. */
function SinaisDeGolpe() {
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set()), leitura = lerSinais(marcados);
  const trocar = (id: string) => setMarcados(antes => { const novo = new Set(antes); if (!novo.delete(id)) novo.add(id); return novo; });
  return <section className="ds-moldura" aria-labelledby="protecao-golpe">
    <h2 id="protecao-golpe" className="ds-titulo-ornado">Isso é golpe?</h2>
    <p>{TEXTOS_DA_PROTECAO.golpe}</p>
    <div className="cenas-gestos" role="group" aria-label="O que aconteceu">{SINAIS_DE_GOLPE.map(item => <button key={item.id} type="button" aria-pressed={marcados.has(item.id)} onClick={() => trocar(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="protecao-agora"><p className={leitura.nivel ? 'altar-frase' : 'liceu-nota'}>{leitura.texto}</p></div>
    <p className="liceu-nota">{TEXTOS_DA_PROTECAO.golpeNota}</p>
  </section>;
}

function CasaDoGuarda() {
  const sala = acharSala(SALAS_DA_PROTECAO, 'estante')!;
  return <section className="ds-moldura" aria-labelledby="protecao-sala">
    <h2 id="protecao-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('estante')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DA_PROTECAO.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_PROTECAO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_PROTECAO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DA_PROTECAO.deOnde}</p>
  </section>;
}

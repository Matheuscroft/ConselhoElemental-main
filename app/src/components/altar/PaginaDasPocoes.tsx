/** Poções (ADR-031, seção 68): uma estante é o desenho e o índice, e cada frasco abre uma prateleira. Mora em `/altar?pocoes=…`, com o nome de uma prateleira ou de uma cena. Não ensina nada para beber. A conferência do rótulo e o caldeirão não guardam nada, e ler, marcar e misturar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ANTES_DE_BEBER, MEDIDAS, PARTES_DA_POCAO, SALAS_DAS_POCOES, TEXTOS_DAS_POCOES, coresDaPocao, lerRotulo, preparar, type Escolha, type SalaDasPocoesId } from '@/lib/altar/guias/pocoes';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './pocoes.css';

const cena = (id: string) => `/compendio/pocoes/cenas/${id}.webp`;
type ParaUsar = Pick<CenaDeSala, 'nome' | 'observe' | 'gestos' | 'modelo' | 'atalho'>;

export default function PaginaDasPocoes({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  const pedida = acharSala(SALAS_DAS_POCOES, aberta), sala = pedida ?? SALAS_DAS_POCOES[0];
  const abrir = (id: string) => setParams({ pocoes: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDasPocoesId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação das Poções"><VoltaDaPagina pagina="pocoes" /></nav>
    <header className="ds-topo-guia"><h1>Poções</h1><p>{TEXTOS_DAS_POCOES.abertura}</p></header>

    <section aria-labelledby="pocoes-estante">
      <h2 id="pocoes-estante" className="ds-titulo-ornado">A estante</h2>
      <nav className="casa-bruxa pocoes-estante" aria-label="Escolher um frasco">
        <img src={cena('estante')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DAS_POCOES.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DAS_POCOES.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'caldeirao' ? <Caldeirao aoUsar={setUsar} /> : sala.id === 'livro' ? <LivroDaBoticaria /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="pocoes-sala" aoAbrir={abrir} aoUsar={setUsar}
        nota={sala.id === 'cura' ? 'Mais abaixo, o que conferir antes de beber.' : undefined} Depois={sala.id === 'cura' ? AntesDeBeber : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="pocoes-cuidado">
      <h2 id="pocoes-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DAS_POCOES.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=objetos">Os meus preparos</Link><Link className="ds-elo" to="/altar?alquimia=em-casa">Laboratório em casa</Link><Link className="ds-elo" to="/altar?compendio=ervas">As ervas, uma por uma</Link><Link className="ds-elo" to="/altar?ponte=pocoes">A bebida em cada tradição</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Cinco perguntas para fazer antes. Marcar tudo não vira aprovação. */
function AntesDeBeber() {
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set()), leitura = lerRotulo(marcados);
  const trocar = (id: string) => setMarcados(antes => { const novo = new Set(antes); if (!novo.delete(id)) novo.add(id); return novo; });
  return <section className="ds-moldura" aria-labelledby="pocoes-rotulo">
    <h2 id="pocoes-rotulo" className="ds-titulo-ornado">Antes de beber</h2>
    <p>{TEXTOS_DAS_POCOES.rotulo}</p>
    <div className="cenas-gestos" role="group" aria-label="O que você já sabe">{ANTES_DE_BEBER.map(item => <button key={item.id} type="button" aria-pressed={marcados.has(item.id)} onClick={() => trocar(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="pocoes-leitura"><p className={marcados.size ? 'altar-frase' : 'liceu-nota'}>{leitura.texto}</p></div>
    <p className="liceu-nota">{TEXTOS_DAS_POCOES.rotuloNota}</p>
  </section>;
}

/** Três medidas mudam a cor do caldeirão e viram três gestos. */
function Caldeirao({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [escolha, setEscolha] = useState<Escolha>({}), cores = coresDaPocao(escolha), pronta = preparar(escolha), sala = acharSala(SALAS_DAS_POCOES, 'caldeirao')!;
  const [a, b, c] = [cores[0] ?? 'rgb(var(--el-gold) / .25)', cores[1] ?? cores[0] ?? 'rgb(var(--el-gold) / .14)', cores[2] ?? cores[1] ?? cores[0] ?? 'rgb(var(--el-gold) / .25)'];
  return <section className="ds-moldura" aria-labelledby="pocoes-sala">
    <h2 id="pocoes-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <p>{sala.abertura}</p>
    <svg className="pocoes-caldeirao" viewBox="0 0 240 200" aria-hidden="true" data-pronta={!!pronta || undefined} style={{ '--a': a, '--b': b, '--c': c } as CSSProperties}>
      <defs>
        <linearGradient id="pocoes-liquido" x1="0" x2="1" y1="0" y2=".5"><stop offset="0" className="pocoes-a" /><stop offset=".5" className="pocoes-b" /><stop offset="1" className="pocoes-c" /></linearGradient>
        <linearGradient id="pocoes-ferro" x1="0" x2="1"><stop offset="0" stopColor="#6a6f94" /><stop offset=".45" stopColor="#333858" /><stop offset="1" stopColor="#15182e" /></linearGradient>
      </defs>
      <ellipse className="pocoes-luz" cx="120" cy="66" rx="104" ry="58" fill="url(#pocoes-liquido)" />
      <path d="M66 172l-10 22M174 172l10 22M120 184v12" stroke="#2a2e4c" strokeWidth="10" strokeLinecap="round" />
      <path d="M38 74c-18 62 20 114 82 114s100-52 82-114z" fill="url(#pocoes-ferro)" />
      <path d="M52 102c-4 30 8 54 28 68" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="120" cy="72" rx="92" ry="22" fill="#4a4f74" /><ellipse cx="120" cy="71" rx="82" ry="17" fill="#14172c" /><ellipse cx="120" cy="73" rx="78" ry="14" fill="url(#pocoes-liquido)" />
      <path className="pocoes-giro" d="M70 73c14-9 42-9 56-1s34 6 44-1M86 80c12-4 26-3 36 0" />
      {cores.length > 0 && [[84, 60, 6], [116, 52, 9], [148, 61, 5], [134, 34, 4], [98, 32, 5]].map(([x, y, r], i) => <circle key={i} className="pocoes-bolha" cx={x} cy={y} r={r} style={{ animationDelay: `${i * .5}s` }} />)}
    </svg>
    {PARTES_DA_POCAO.map(parte => <div key={parte} className="ds-campo"><span>{MEDIDAS[parte].pergunta}</span><div className="pocoes-medidas" role="group" aria-label={MEDIDAS[parte].pergunta}>{MEDIDAS[parte].itens.map(item => <button key={item.id} type="button" aria-pressed={escolha[parte] === item.id} style={{ '--cor': item.cor } as CSSProperties} onClick={() => setEscolha(antes => ({ ...antes, [parte]: item.id }))}><i aria-hidden="true" />{item.nome}</button>)}</div></div>)}
    <div role="status" className="pocoes-pronta">{pronta && <><h3>{pronta.nome}</h3><ol>{pronta.gestos.map((gesto, i) => <li key={gesto} style={{ '--cor': cores[i] } as CSSProperties}>{gesto}</li>)}</ol></>}</div>
    {pronta && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: pronta.nome, observe: 'Escolha a medida que cabe agora.', gestos: pronta.gestos })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEscolha({})}>Fazer outra</button></div>}
    <p className="liceu-nota">{TEXTOS_DAS_POCOES.misturaNota}</p>
  </section>;
}

function LivroDaBoticaria() {
  const sala = acharSala(SALAS_DAS_POCOES, 'livro')!, lista = (itens: readonly { nome: string; texto: string }[]) => <dl>{itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>;
  return <section className="ds-moldura" aria-labelledby="pocoes-sala">
    <h2 id="pocoes-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('livro')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <h3>O que é o quê</h3>{lista(TEXTOS_DAS_POCOES.palavras)}
    <h3>Pelo caminho</h3>{lista(TEXTOS_DAS_POCOES.historia)}
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DAS_POCOES.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DAS_POCOES.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DAS_POCOES.deOnde}</p>
  </section>;
}

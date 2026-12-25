/** A magia cerimonial (ADR-031, seção 31): o templo visto de cima é o desenho e o índice, e cada objeto abre uma sala. Mora em `/altar?cerimonial=…`, com o nome de uma sala ou de um ritual. Só o ritual feito e anotado vale ponto, como qualquer outro. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Bell, ExternalLink, Play, Volume2 } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { Folha } from '@/components/ui/Folha';
import { Seletor } from '@/components/ui/Seletor';
import { ARMAS, GESTOS_DO_RITUAL, GRAUS, LADOS_DO_TEMPLO, OUTROS_RITUAIS, PERGUNTAS_DO_DIARIO, SALAS_DO_TEMPLO, TEXTOS_DO_CERIMONIAL, VERTENTES, salaDoTemplo, type FichaDoTemplo, type SalaDoTemploId } from '@/lib/altar/guias/cerimonial';
import { ESCOLHAS, HORAS_DO_SOL, NIVEIS, NOMES, PLANETAS_DO_RITUAL, RITUAIS_GUIADOS, horaDoSol, ritualGuiado, segundosDe, type EscolhasDoRitual, type NomeId, type Quadro, type RitualGuiado } from '@/lib/altar/guias/cerimonial-rituais';
import type { SalaDeCenas } from '@/lib/altar/guias/salas';
import { PLANETAS_DOS_DIAS } from '@/lib/altar/momento';
import { CenasDaSala } from './CenasDaSala';
import { FazerCerimonial, NomeQueSoa, PalcoCerimonial, temCoro, useVoz } from './FazerCerimonial';
import { EstrelaDeCinco, EstrelaDeSeis } from './TracarEstrela';
import { UsarNaVida } from './UsarNaVida';
import { TONS, silabasDe, type TomDaVoz } from './voz';
import './cerimonial.css';

const cena = (id: string) => `/compendio/cerimonial/cenas/${id}.webp`;
const CHAVE_DO_TOM = 'altar-tom-da-voz';
const lerTom = (): TomDaVoz => { try { const tom = localStorage.getItem(CHAVE_DO_TOM); return tom && tom in TONS ? tom as TomDaVoz : 'grave'; } catch { return 'grave'; } };
const TONS_PARA_ESCOLHER = Object.entries(TONS).map(([valor, { nome }]) => ({ valor, rotulo: nome }));
const emCenas = (id: 'altar' | 'lampada', uma: string, cenas: readonly FichaDoTemplo[], abertura: string, deOnde: string): SalaDeCenas => { const { nome, curto, lugar, x, y } = salaDoTemplo(id)!; return { id, nome, curto, lugar, x, y, tema: '', abertura, uma, cenas, deOnde }; };
const SALA_DAS_ARMAS = emCenas('altar', 'arma', ARMAS, 'Cada uma cuida de uma parte de quem faz: a vontade, o sentir, o pensar e o corpo. Uma vara, um copo, uma faca sem fio e um prato servem.', 'As cores são as da Golden Dawn. Ali, cada um fazia as suas, com as próprias mãos.');
const SALA_DOS_LADOS = emCenas('lampada', 'lado', LADOS_DO_TEMPLO, 'Cada lado tem um elemento, uma hora e um guardião. É por eles que quase todo ritual dá a volta.', 'Os guardiões aparecem como luz, sem rosto. As cores são as descritas na Golden Dawn.');

export default function PaginaCerimonial({ aberta }: { aberta: string }) {
  const pedido = ritualGuiado(aberta), pedida = salaDoTemplo(aberta) ?? (pedido ? salaDoTemplo('circulo') : ARMAS.some(item => item.id === aberta) ? salaDoTemplo('altar') : LADOS_DO_TEMPLO.some(item => item.id === aberta) ? salaDoTemplo('lampada') : undefined), sala = pedida ?? SALAS_DO_TEMPLO[0];
  const [usar, setUsar] = useState<FichaDoTemplo | null>(null), [tom, setTom] = useState(lerTom), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState<RitualGuiado | null>(pedido ?? null), [escolhas, setEscolhas] = useState<EscolhasDoRitual>(() => ({ ...ESCOLHAS, planeta: PLANETAS_DOS_DIAS[new Date().getDay()].id, hora: horaDoSol(new Date().getHours()) })), [fazendo, setFazendo] = useState(false);
  const abrir = (id: string) => setParams({ cerimonial: id }, { replace: true, state: MESMO_LUGAR }), entrar = (id: SalaDoTemploId) => { if (id !== sala.id || !aberta) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  const trocarTom = (novo: TomDaVoz) => { setTom(novo); try { localStorage.setItem(CHAVE_DO_TOM, novo); } catch { /* fica só nesta tela */ } };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da magia cerimonial"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Magia cerimonial</h1><p>{TEXTOS_DO_CERIMONIAL.abertura}</p></header>

    <section aria-labelledby="cerimonial-templo">
      <h2 id="cerimonial-templo" className="ds-titulo-ornado">O templo</h2>
      <nav className="casa-bruxa" aria-label="Escolher um objeto do templo">
        <img src={cena('templo')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_TEMPLO.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_CERIMONIAL.templo}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      <p className="cerimonial-sentido"><strong>{sala.lugar}</strong>{sala.sentido}</p>
      {sala.id === 'circulo' ? <Rituais aoVer={setVisto} />
        : sala.id === 'estrela' ? <><EstrelaDeCinco /><EstrelaDeSeis /></>
          : sala.id === 'sino' ? <Sons tom={tom} aoTrocar={trocarTom} />
            : sala.id === 'veste' ? <Gestos />
              : sala.id === 'colunas' ? <Graus />
                : sala.id === 'livro' ? <DiarioDoMago />
                  : sala.id === 'porta' ? <Vertentes />
                    : <CenasDaSala key={sala.id} sala={sala.id === 'altar' ? SALA_DAS_ARMAS : SALA_DOS_LADOS} aberta={aberta} desenho={id => cena(sala.id === 'altar' ? `arma-${id}` : `lado-${id}`)} rotulo="cerimonial-sala" aoAbrir={abrir} aoUsar={item => setUsar(item as FichaDoTemplo)} />}
    </div>

    <section className="ds-moldura" aria-labelledby="cerimonial-historia">
      <h2 id="cerimonial-historia" className="ds-titulo-ornado">História sem mito</h2>
      <dl>{TEXTOS_DO_CERIMONIAL.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_CERIMONIAL.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_CERIMONIAL.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_CERIMONIAL.deOnde}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="cerimonial-cuidado">
      <h2 id="cerimonial-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <ul className="budismo-acertar">{TEXTOS_DO_CERIMONIAL.cuidados.map(item => <li key={item}>{item}</li>)}</ul>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=magia-cerimonial">A ficha</Link><Link className="ds-elo" to="/altar?compendio=cabala-hermetica">A Árvore da Vida</Link><Link className="ds-elo" to="/altar?compendio=planetas">Os selos dos planetas</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
    {visto && !fazendo && <FolhaDoRitualGuiado guiado={visto} escolhas={escolhas} aoEscolher={setEscolhas} tom={tom} aoTrocarTom={trocarTom} aoFazer={() => setFazendo(true)} aoFechar={() => setVisto(null)} />}
    {visto && fazendo && <FazerCerimonial guiado={visto} escolhas={escolhas} tom={tom} aoFechar={() => { setFazendo(false); setVisto(null); }} />}
  </div>;
}

function Rituais({ aoVer }: { aoVer: (guiado: RitualGuiado) => void }) {
  return <>
    <section className="ds-moldura" aria-labelledby="cerimonial-sala">
      <h2 id="cerimonial-sala" className="ds-titulo-ornado">Os rituais</h2>
      <p>{TEXTOS_DO_CERIMONIAL.rituais}</p>
      <p className="altar-frase">{TEXTOS_DO_CERIMONIAL.comece}</p>
      {([1, 2, 3] as const).map(nivel => <div key={nivel} className="ds-campo"><span>{NIVEIS[nivel]}</span><div className="cenas-gestos" role="group" aria-label={NIVEIS[nivel]}>{RITUAIS_GUIADOS.filter(item => item.nivel === nivel).map(item => <button key={item.id} type="button" onClick={() => aoVer(item)}><strong>{item.nome}</strong><small>{item.curto}</small></button>)}</div></div>)}
    </section>
    <section className="ds-moldura" aria-labelledby="cerimonial-outros">
      <h2 id="cerimonial-outros" className="ds-titulo-ornado">Para conhecer</h2>
      <p>{TEXTOS_DO_CERIMONIAL.outros}</p>
      {OUTROS_RITUAIS.map(item => <details key={item.id} className="altar-grupo"><summary>{item.nome}</summary>
        <dl>{item.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
        {item.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>}
      </details>)}
    </section>
  </>;
}

const NOMES_PARA_VIBRAR: readonly NomeId[] = ['eheieh', 'yhvh', 'adonai', 'agla', 'elohim', 'el', 'shaddai', 'yeheshuah', 'ararita', 'iao'];
/** O que é, do que precisa e as escolhas: banir ou invocar, planeta, hora, nome e o tom da voz. */
function FolhaDoRitualGuiado({ guiado, escolhas, aoEscolher, tom, aoTrocarTom, aoFazer, aoFechar }: { guiado: RitualGuiado; escolhas: EscolhasDoRitual; aoEscolher: (escolhas: EscolhasDoRitual) => void; tom: TomDaVoz; aoTrocarTom: (tom: TomDaVoz) => void; aoFazer: () => void; aoFechar: () => void }) {
  const passos = guiado.passos(escolhas), minutos = Math.max(1, Math.round(segundosDe(passos) / 60)), tem = (opcao: keyof EscolhasDoRitual) => guiado.opcoes.includes(opcao);
  return <Folha titulo={guiado.nome} descricao={`${passos.length} passos, ${minutos} min`} aoFechar={aoFechar} className="liceu modulo-altar"><div className="altar-folha-corpo">
    <p>{guiado.para}</p>
    {tem('modo') && <div className="ds-campo"><span>O que você quer</span><Seletor forma="trilho" rotulo="O que você quer" opcoes={[{ valor: 'banir', rotulo: 'Banir' }, { valor: 'invocar', rotulo: 'Invocar' }]} value={escolhas.modo} onChange={modo => aoEscolher({ ...escolhas, modo: modo as EscolhasDoRitual['modo'] })} /><small>{TEXTOS_DO_CERIMONIAL.paraQue}</small></div>}
    {tem('planeta') && <div className="ds-campo"><span>Planeta</span><Seletor rotulo="Planeta" opcoes={PLANETAS_DO_RITUAL.map(item => ({ valor: item.id, rotulo: item.nome }))} value={escolhas.planeta} onChange={planeta => aoEscolher({ ...escolhas, planeta: planeta as EscolhasDoRitual['planeta'] })} /><small>Já vem o de hoje.</small></div>}
    {tem('hora') && <div className="ds-campo"><span>Hora do Sol</span><Seletor rotulo="Hora do Sol" opcoes={HORAS_DO_SOL.map(item => ({ valor: item.id, rotulo: item.nome }))} value={escolhas.hora} onChange={hora => aoEscolher({ ...escolhas, hora })} /><small>Já vem a mais perto de agora.</small></div>}
    {tem('nome') && <div className="ds-campo"><span>Nome</span><Seletor rotulo="Nome" opcoes={NOMES_PARA_VIBRAR.map(id => ({ valor: id, rotulo: NOMES[id].nome }))} value={escolhas.nome} onChange={nome => aoEscolher({ ...escolhas, nome: nome as NomeId })} /><small>{NOMES[escolhas.nome].sentido}</small></div>}
    <div className="ds-campo"><span>Tom da voz</span><Seletor forma="trilho" rotulo="Tom da voz" opcoes={TONS_PARA_ESCOLHER} value={tom} onChange={valor => aoTrocarTom(valor as TomDaVoz)} /></div>
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoFazer}><Play size={16} aria-hidden="true" />Abrir o ritual</button></div>
    <dl className="cerimonial-texto"><div><dt>De onde vem</dt><dd>{guiado.quem}</dd></div><div><dt>Quando se faz</dt><dd>{guiado.quando}</dd></div><div><dt>Do que precisa</dt><dd>{guiado.precisa}</dd></div>{guiado.cuidado && <div><dt>Cuidado</dt><dd>{guiado.cuidado}</dd></div>}</dl>
  </div></Folha>;
}

const GRUPOS_DE_NOMES: readonly { nome: string; ids: readonly NomeId[] }[] = [
  { nome: 'Do pentagrama', ids: ['yhvh', 'adonai', 'eheieh', 'agla'] }, { nome: 'Os quatro guardiões', ids: ['rafael', 'miguel', 'gabriel', 'auriel'] }, { nome: 'Do Pilar do Meio', ids: ['yhvhElohim', 'eloah', 'shaddai', 'haaretz'] }, { nome: 'Do hexagrama e da Rosa-Cruz', ids: ['ararita', 'yeheshuah', 'yehovashah', 'iao'] },
];
function Sons({ tom, aoTrocar }: { tom: TomDaVoz; aoTrocar: (tom: TomDaVoz) => void }) {
  const voz = useVoz(), [soa, setSoa] = useState<{ id: NomeId; vez: number } | null>(null);
  const ouvir = (id: NomeId) => { const nome = NOMES[id], falar = voz(); falar.calar(); falar.entoar(silabasDe(nome.silabas), { hz: TONS[tom].hz, coro: temCoro(nome) }); setSoa({ id, vez: (soa?.vez ?? 0) + 1 }); };
  return <>
    <section className="ds-moldura" aria-labelledby="cerimonial-sala">
      <h2 id="cerimonial-sala" className="ds-titulo-ornado">Os nomes e os sons</h2>
      <p>{TEXTOS_DO_CERIMONIAL.sons}</p>
      <div className="cerimonial-soa" role="status">{soa ? <><NomeQueSoa key={soa.vez} nome={NOMES[soa.id]} espera={.05} /><p>{NOMES[soa.id].sentido}</p></> : <p className="liceu-nota">Toque num nome.</p>}</div>
      <div className="ds-campo"><span>Tom da voz</span><Seletor forma="trilho" rotulo="Tom da voz" opcoes={TONS_PARA_ESCOLHER} value={tom} onChange={valor => aoTrocar(valor as TomDaVoz)} /></div>
      {GRUPOS_DE_NOMES.map(grupo => <div key={grupo.nome} className="ds-campo"><span>{grupo.nome}</span><div className="taoismo-ordens cerimonial-vozes" role="group" aria-label={grupo.nome}>{grupo.ids.map(id => <button key={id} type="button" aria-pressed={soa?.id === id} onClick={() => ouvir(id)}><Volume2 size={14} aria-hidden="true" /> {NOMES[id].nome}</button>)}</div></div>)}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { voz().calar(); voz().sino(); }}><Bell size={16} aria-hidden="true" />Tocar o sino</button></div>
    </section>
    <section className="ds-moldura" aria-labelledby="cerimonial-vibrar">
      <h2 id="cerimonial-vibrar" className="ds-titulo-ornado">Como vibrar</h2>
      <ol className="wicca-passos">{TEXTOS_DO_CERIMONIAL.comoVibrar.map(item => <li key={item}><p>{item}</p></li>)}</ol>
      <dl><div><dt>Com respeito</dt><dd>{TEXTOS_DO_CERIMONIAL.respeito}</dd></div><div><dt>E os sons de anjos?</dt><dd>{TEXTOS_DO_CERIMONIAL.anjos}</dd></div></dl>
      <nav className="compendio-ligacoes" aria-label="Mais sobre sons"><Link className="ds-elo" to="/altar?compendio=sons">Sons e frequências</Link><Link className="ds-elo" to="/altar?compendio=anjos">Os anjos</Link></nav>
    </section>
  </>;
}

const parado = (gesto: typeof GESTOS_DO_RITUAL[number]): Quadro => ({ momento: { tipo: 'gesto', texto: '', seg: gesto.seguido ? 4 : 8, poses: gesto.seguido ? [gesto.pose, gesto.seguido] : [gesto.pose] }, de: 0, olhar: 0, estrelas: [], arcos: [], luzes: [], arcanjos: [] });
const QUADROS_DOS_GESTOS = new Map(GESTOS_DO_RITUAL.map(gesto => [gesto.id, parado(gesto)]));
function Gestos() {
  const [id, setId] = useState(GESTOS_DO_RITUAL[0].id), gesto = GESTOS_DO_RITUAL.find(item => item.id === id)!, grupos = [...new Set(GESTOS_DO_RITUAL.map(item => item.grupo))];
  return <section className="ds-moldura" aria-labelledby="cerimonial-sala">
    <h2 id="cerimonial-sala" className="ds-titulo-ornado">Os gestos</h2>
    <p>{TEXTOS_DO_CERIMONIAL.gestos}</p>
    <div className="cerimonial-figura"><PalcoCerimonial quadro={QUADROS_DOS_GESTOS.get(id)!} soCorpo nome={`${gesto.nome}. ${gesto.texto}`} /></div>
    <div className="cerimonial-gesto" role="status"><h3>{gesto.nome}</h3><p>{gesto.texto}</p><p className="liceu-nota">{gesto.onde}</p></div>
    {grupos.map(grupo => <div key={grupo} className="ds-campo"><span>{grupo}</span><div className="taoismo-ordens" role="group" aria-label={grupo}>{GESTOS_DO_RITUAL.filter(item => item.grupo === grupo).map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div></div>)}
  </section>;
}

const CAMINHOS_DA_SUBIDA = GRAUS.slice(1).map((grau, i) => [GRAUS[i], grau] as const);
function Graus() {
  const [id, setId] = useState('neophyte'), i = GRAUS.findIndex(item => item.id === id), grau = GRAUS[i];
  return <section className="ds-moldura" aria-labelledby="cerimonial-sala">
    <h2 id="cerimonial-sala" className="ds-titulo-ornado">Os graus</h2>
    <p>{TEXTOS_DO_CERIMONIAL.graus}</p>
    <div className="cerimonial-arvore">
      <svg viewBox="0 0 100 128" aria-hidden="true">{CAMINHOS_DA_SUBIDA.map(([de, ate], n) => <line key={ate.id} data-feito={n < i || undefined} x1={de.x} y1={de.y * 1.28} x2={ate.x} y2={ate.y * 1.28} />)}</svg>
      {GRAUS.map((item, n) => <button key={item.id} type="button" data-ordem={item.ordem} data-feito={n < i || undefined} aria-pressed={item.id === id} aria-label={`${item.nome}, ${item.numero.replace('=', ' igual a ')}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => setId(item.id)}>{item.numero}</button>)}
    </div>
    <div className="cerimonial-gesto" role="status"><small>{['Primeira ordem', 'Segunda ordem', 'Terceira ordem'][grau.ordem - 1]}</small><h3>{grau.nome}</h3><p className="liceu-nota">{grau.esfera}</p><p>{grau.texto}</p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" disabled={i === 0} onClick={() => setId(GRAUS[i - 1].id)}>Descer</button><button type="button" className="ds-botao" data-tipo="secundario" disabled={i === GRAUS.length - 1} onClick={() => setId(GRAUS[i + 1].id)}>Subir</button></div>
    <nav className="compendio-ligacoes" aria-label="Mais sobre a árvore"><Link className="ds-elo" to="/altar?compendio=cabala-hermetica">A Árvore da Vida por dentro</Link></nav>
  </section>;
}

function DiarioDoMago() {
  return <section className="ds-moldura" aria-labelledby="cerimonial-sala">
    <h2 id="cerimonial-sala" className="ds-titulo-ornado">O diário do mago</h2>
    <p>{TEXTOS_DO_CERIMONIAL.diario}</p>
    <dl>{PERGUNTAS_DO_DIARIO.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
    <p className="liceu-nota">Ao encerrar um ritual daqui, a última tela já pede a nota e como você ficou. O que aconteceu depois, você escreve no diário do Altar.</p>
    <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="primario" to="/altar?aba=diario">Abrir o meu diário</Link></div>
  </section>;
}

function Vertentes() {
  return <section className="ds-moldura" aria-labelledby="cerimonial-sala">
    <h2 id="cerimonial-sala" className="ds-titulo-ornado">As vertentes</h2>
    <ul className="budismo-escolas cerimonial-vias">{VERTENTES.map(item => <li key={item.id}><img className="bruxaria-cena" src={cena(`via-${item.id}`)} alt="" width={960} height={720} loading="lazy" decoding="async" /><h3>{item.nome}</h3><small>{item.quando}</small><p>{item.texto}</p><p>{item.hoje}</p><Link className="ds-elo" to={`/altar?compendio=${item.ficha}`}>Ler a ficha</Link></li>)}</ul>
  </section>;
}

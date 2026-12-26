/** A magia natural (ADR-031, seção 39): um horto murado é o desenho e o índice, e cada canto abre uma sala, uma por vez. Mora em `/altar?natural=…`, com o nome de uma sala, de uma cena ou de um teste. Ler, testar e peneirar não dão pontos, e nada do que se responde aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Check, ExternalLink, Sparkles, X } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { A_MAO, DESTINOS_DA_PENEIRA, EXPERIENCIAS, FRASES_DA_PENEIRA, SALAS_NATURAIS, TEXTOS_NATURAIS, contarAcertos, type DestinoDaPeneira, type Experiencia, type SalaNaturalId } from '@/lib/altar/guias/natural';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/natural/cenas/${id}.webp`;
type ParaUsar = Pick<CenaDeSala, 'nome' | 'observe' | 'gestos'>;
type Usar = (cena: ParaUsar) => void;

export default function PaginaNatural({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Um teste abre a bancada. Sem pedido, começa pelo que é.
  const pedida = acharSala(SALAS_NATURAIS, EXPERIENCIAS.some(item => item.id === aberta) ? 'experiencias' : aberta), sala = pedida ?? acharSala(SALAS_NATURAIS, 'historia')!;
  const abrir = (id: string) => setParams({ natural: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaNaturalId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  const irPara = (id: string) => { abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da magia natural"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Magia natural</h1><p>{TEXTOS_NATURAIS.abertura}</p></header>

    <section aria-labelledby="natural-horto">
      <h2 id="natural-horto" className="ds-titulo-ornado">O horto</h2>
      <nav className="casa-bruxa" aria-label="Escolher o canto do horto">
        <img src={cena('horto')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_NATURAIS.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_NATURAIS.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <OQueE /> : sala.id === 'experiencias' ? <Bancada aberta={aberta} aoAbrir={abrir} aoUsar={setUsar} /> : sala.id === 'peneira' ? <Peneira /> : sala.id === 'hoje' ? <TemAMao aoAbrir={irPara} aoUsar={setUsar} />
        : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="natural-sala" aoAbrir={abrir} aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="natural-cuidado">
      <h2 id="natural-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_NATURAIS.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=ervas">Lista de ervas</Link><Link className="ds-elo" to="/altar?compendio=pedras">Lista de pedras</Link><Link className="ds-elo" to="/altar?compendio=planetas">Os planetas</Link><Link className="ds-elo" to="/altar?bruxaria=bruxaria-verde">Bruxaria verde</Link><Link className="ds-elo" to="/altar?alquimia=espagiria">Espagíria</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

function OQueE() {
  const sala = acharSala(SALAS_NATURAIS, 'historia')!;
  return <>
    <section className="ds-moldura" aria-labelledby="natural-sala">
      <h2 id="natural-sala" className="ds-titulo-ornado">{sala.nome}</h2>
      <img className="bruxaria-cena" src={cena('historia')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p className="altar-frase">{TEXTOS_NATURAIS.frase}</p>
      <p className="liceu-nota altar-quieto">{TEXTOS_NATURAIS.deQuem}</p>
      <dl>{TEXTOS_NATURAIS.tres.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{item.para && <> <Link className="ds-elo" to={item.para}>{item.rotulo}</Link></>}</dd></div>)}</dl>
    </section>
    <section className="ds-moldura" aria-labelledby="natural-tempo">
      <h2 id="natural-tempo" className="ds-titulo-ornado">Do livro ao laboratório</h2>
      <ol className="natural-tempo">{TEXTOS_NATURAIS.historia.map(item => <li key={item.ano}><b>{item.ano}</b><h3>{item.nome}</h3><p>{item.texto}</p></li>)}</ol>
      <dl>{TEXTOS_NATURAIS.limites.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_NATURAIS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_NATURAIS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_NATURAIS.deOnde}</p>
    </section>
  </>;
}

/** Quatro testes de cozinha, um por vez. */
function Bancada({ aberta, aoAbrir, aoUsar }: { aberta: string; aoAbrir: (id: string) => void; aoUsar: Usar }) {
  const sala = acharSala(SALAS_NATURAIS, 'experiencias')!, teste = EXPERIENCIAS.find(item => item.id === aberta) ?? EXPERIENCIAS[0];
  return <section className="ds-moldura" aria-labelledby="natural-sala">
    <h2 id="natural-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <p>{sala.abertura}</p>
    <div className="cenas-gestos" role="group" aria-label="Escolher o teste">{EXPERIENCIAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === teste.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <Teste key={teste.id} teste={teste} aoUsar={aoUsar} />
  </section>;
}

/** O palpite vem antes da resposta. Trocar de teste recomeça. */
function Teste({ teste, aoUsar }: { teste: Experiencia; aoUsar: Usar }) {
  const [palpite, setPalpite] = useState<number | null>(null), certo = palpite !== null && !!teste.palpites[palpite].certo;
  return <div className="alquimia-receita natural-teste">
    <img className="bruxaria-cena" src={cena(teste.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <header><h3>{teste.nome}</h3><p>{teste.tema}</p></header>
    <p>{teste.dizia}</p>
    <h4>Você precisa de</h4><ul>{teste.precisa.map(item => <li key={item}>{item}</li>)}</ul>
    <h4>Como fazer</h4><ol>{teste.passos.map(item => <li key={item}>{item}</li>)}</ol>
    <p><strong>Cuidado.</strong> {teste.cuidado}</p>
    <h4 id="natural-palpite">{teste.pergunta}</h4>
    <div className="cenas-gestos" role="group" aria-labelledby="natural-palpite">{teste.palpites.map((item, i) => <button key={item.texto} type="button" aria-pressed={palpite === i} onClick={() => setPalpite(i)}>{item.texto}</button>)}</div>
    <div role="status" className="elemental-hoje">{palpite !== null && <><p className="altar-frase">{certo ? 'Isso mesmo.' : 'Não é o que acontece.'} {teste.acontece}</p><p>{teste.porque}</p></>}</div>
    {palpite !== null && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(teste)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>}
  </div>;
}

/** Nove frases, uma por vez, e três lugares onde cada uma pode cair. */
function Peneira() {
  const [respostas, setRespostas] = useState<readonly DestinoDaPeneira[]>([]), [vez, setVez] = useState(0), topo = useRef<HTMLHeadingElement>(null);
  const sala = acharSala(SALAS_NATURAIS, 'peneira')!, frase = FRASES_DA_PENEIRA[vez], resposta = respostas[vez], total = FRASES_DA_PENEIRA.length, acabou = vez >= total, nome = (id: DestinoDaPeneira) => DESTINOS_DA_PENEIRA.find(item => item.id === id)!.nome;
  const passar = (n: number) => { setVez(n); topo.current?.focus({ preventScroll: true }); topo.current?.scrollIntoView({ block: 'nearest' }); };
  return <section className="ds-moldura natural-peneira" aria-labelledby="natural-sala">
    <h2 id="natural-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('peneira')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{DESTINOS_DA_PENEIRA.map(item => <div key={item.id}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <h3 ref={topo} tabIndex={-1}>{acabou ? 'O que ficou em cada monte' : <><small>{vez + 1} de {total}</small>{frase.frase}</>}</h3>
    {!acabou && <div className="cenas-gestos" role="group" aria-label="Onde esta frase cai?">{DESTINOS_DA_PENEIRA.map(item => <button key={item.id} type="button" aria-pressed={resposta === item.id} disabled={!!resposta && resposta !== item.id} onClick={() => { if (!resposta) setRespostas(antes => [...antes, item.id]); }}>{item.nome}</button>)}</div>}
    <div role="status" className="elemental-hoje">
      {!acabou && resposta && <><p className="altar-frase">{resposta === frase.cai ? 'Isso.' : `Esta cai em "${nome(frase.cai)}".`}</p><p>{frase.porque}</p></>}
      {acabou && <p className="altar-frase">Você acertou {contarAcertos(respostas)} de {total}.</p>}
    </div>
    {!acabou && resposta && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => passar(vez + 1)}>{vez + 1 < total ? 'Próxima frase' : 'Ver tudo'}</button></div>}
    {acabou && <>
      {DESTINOS_DA_PENEIRA.map(grupo => <div key={grupo.id} className="natural-monte"><h4>{grupo.nome}</h4><ul>{FRASES_DA_PENEIRA.map((item, i) => item.cai === grupo.id && <li key={item.frase}>{respostas[i] === item.cai ? <Check size={16} aria-label="Acertou:" /> : <X size={16} aria-label="Errou:" />}<span>{item.frase}</span></li>)}</ul></div>)}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setRespostas([]); passar(0); }}>Peneirar de novo</button></div>
    </>}
  </section>;
}

/** O que a pessoa tem por perto leva a um gesto e a um lugar do app. */
function TemAMao({ aoAbrir, aoUsar }: { aoAbrir: (id: string) => void; aoUsar: Usar }) {
  const sala = acharSala(SALAS_NATURAIS, 'hoje')!, [escolha, setEscolha] = useState(''), coisa = A_MAO.find(item => item.id === escolha), ver = coisa && acharSala(SALAS_NATURAIS, coisa.cena)?.cenas.find(item => item.id === coisa.cena);
  return <section className="ds-moldura" aria-labelledby="natural-sala">
    <h2 id="natural-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('hoje')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <div className="cenas-gestos" role="group" aria-label="O que você tem à mão">{A_MAO.map(item => <button key={item.id} type="button" aria-pressed={item.id === escolha} onClick={() => setEscolha(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="elemental-hoje">{coisa && <><p className="altar-frase">{coisa.frase}</p><p>{coisa.faca}</p></>}</div>
    {coisa && <>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(coisa)}><Sparkles size={16} aria-hidden="true" />Usar no meu dia</button>
        {ver && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(ver.id)}>Ver "{ver.nome}"</button>}
      </div>
      <nav className="compendio-ligacoes" aria-label={`Mais sobre ${coisa.nome.toLowerCase()}`}><Link className="ds-elo" to={coisa.para}>{coisa.rotulo}</Link></nav>
    </>}
  </section>;
}

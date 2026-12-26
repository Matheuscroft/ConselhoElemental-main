/** O que se toca em Magia angelical: o viajante que abre as asas, os rostos do anjo, os jeitos de falar, o pedido que sobe e a peneira. Nada aqui se guarda nem toca sozinho. */
import { useState } from 'react';
import { Feather, Phone, RotateCcw, Sparkles } from 'lucide-react';
import { JEITOS_DE_FALAR, LIMITE_DO_PEDIDO, PARA_QUEM, PENEIRA, ROSTOS_DO_ANJO, TEXTOS_ANGELICOS, jeitoDeFalar, respostaDaPeneira, rostoDoAnjo } from '@/lib/altar/guias/angelica';

type Desenho = (id: string) => string;
interface Escolha { aberta: string; aoAbrir: (id: string) => void }

export function Viajante({ desenho }: { desenho: Desenho }) {
  const [alado, setAlado] = useState(false);
  return <section className="goe-abertura" aria-label="O viajante">
    <div className="ang-viajante" data-alado={alado || undefined}><img src={desenho('viajante')} alt="" width={960} height={720} decoding="async" /><img src={desenho('viajante-asas')} alt="" width={960} height={720} decoding="async" /></div>
    <p className="goe-fala" aria-live="polite">{alado ? TEXTOS_ANGELICOS.alado : TEXTOS_ANGELICOS.viajante}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={alado ? undefined : 'primario'} onClick={() => setAlado(!alado)}>{alado ? <><RotateCcw size={16} aria-hidden="true" />Voltar à estrada</> : <><Sparkles size={16} aria-hidden="true" />Olhar de novo</>}</button></div>
  </section>;
}

export function RostosDoAnjo({ aberta, desenho, aoAbrir }: Escolha & { desenho: Desenho }) {
  const rosto = rostoDoAnjo(aberta) ?? ROSTOS_DO_ANJO[0];
  return <>
    <div key={rosto.id} className="teu-luz ang-rosto"><img src={desenho(rosto.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="Os rostos do anjo">{ROSTOS_DO_ANJO.map(item => <button key={item.id} type="button" aria-pressed={item.id === rosto.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <div className="goe-conta" aria-live="polite"><h3>{rosto.nome}</h3><p className="goe-tema">{rosto.quando}</p><p>{rosto.texto}</p></div>
  </>;
}

export function JeitosDeFalar({ aberta, aoAbrir }: Escolha) {
  const jeito = jeitoDeFalar(aberta);
  return <>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="Tradições">{JEITOS_DE_FALAR.map(item => <button key={item.id} type="button" aria-pressed={item.id === jeito?.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <div className="goe-conta ang-jeito" aria-live="polite">{jeito && <><h3>{jeito.nome}</h3><dl><div><dt>Quem são</dt><dd>{jeito.quem}</dd></div><div><dt>Como se fala</dt><dd>{jeito.como}</dd></div></dl></>}</div>
  </>;
}

/** O texto vive só aqui: sobe com a folha e some. */
export function Pedido({ desenho, aoTerminar }: { desenho: Desenho; aoTerminar: () => void }) {
  const [quem, setQuem] = useState(PARA_QUEM[0].id), [texto, setTexto] = useState(''), [entregue, setEntregue] = useState(false), escolhido = PARA_QUEM.find(item => item.id === quem)!, escrito = texto.trim();
  return <>
    <div className="ang-janela" data-entregue={entregue || undefined}>
      <img src={desenho('janela')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <div className="ang-folha" aria-hidden="true"><i /><i /><span><b>{escrito}</b></span></div>
    </div>
    {entregue ? <>
      <div className="goe-conta" role="status"><h3>{TEXTOS_ANGELICOS.entregue}</h3><p>{TEXTOS_ANGELICOS.parte}</p><p className="goe-tema">{TEXTOS_ANGELICOS.sumiu}</p></div>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoTerminar}>A minha parte</button><button type="button" className="ds-botao" onClick={() => { setTexto(''); setEntregue(false); }}><RotateCcw size={16} aria-hidden="true" />Outro pedido</button></div>
    </> : <form className="ang-form" noValidate onSubmit={evento => { evento.preventDefault(); if (escrito) setEntregue(true); }}>
      <div className="ds-campo"><span>Com quem você quer falar?</span><div className="cenas-gestos goe-fichas ang-quem" role="group" aria-label="Com quem você quer falar?">{PARA_QUEM.map(item => <button key={item.id} type="button" aria-pressed={item.id === quem} onClick={() => setQuem(item.id)}>{item.nome}</button>)}</div></div>
      <p className="liceu-nota altar-quieto" role="status">{escolhido.costume}</p>
      <label className="ds-campo"><span>O seu pedido</span><textarea rows={3} value={texto} maxLength={LIMITE_DO_PEDIDO} onChange={evento => setTexto(evento.target.value)} placeholder="Quero coragem para…" autoComplete="off" /></label>
      <p className="liceu-nota">{TEXTOS_ANGELICOS.escrever}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario" disabled={!escrito}><Feather size={16} aria-hidden="true" />Entregar</button></div>
    </form>}
  </>;
}

export function Peneira() {
  const [marcados, setMarcados] = useState<readonly string[]>([]), resposta = respostaDaPeneira(marcados), mudar = (id: string) => setMarcados(marcados.includes(id) ? marcados.filter(item => item !== id) : [...marcados, id]);
  return <>
    <div className="cenas-gestos" role="group" aria-label="O que o recado faz">{PENEIRA.map(item => <button key={item.id} type="button" aria-pressed={marcados.includes(item.id)} onClick={() => mudar(item.id)}>{item.pergunta}</button>)}</div>
    <div className="ang-resposta" data-resposta={resposta} role="status"><p>{TEXTOS_ANGELICOS[resposta]}</p>{resposta === 'grave' && <a className="ds-botao" href="tel:188"><Phone size={16} aria-hidden="true" />Ligar 188</a>}</div>
    <p className="liceu-nota">{TEXTOS_ANGELICOS.vozes}</p>
  </>;
}

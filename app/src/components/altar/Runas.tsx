/** A página das runas (ADR-031, seção 18): as 24 gravadas em pedra, a escrita e a runa composta. Mora em `/altar?compendio=runas`. Não dá pontos. */
import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Link2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Abas } from '@/components/ui/Abas';
import {
  FONTES_DAS_RUNAS, FORMAS, GRUPOS_DE_RUNAS, HISTORIA_DAS_RUNAS, LIMITE_DA_ESCRITA, MAIOR_COMPOSTA, RUNAS, desenhoDaRuna, emSinais, escreverEmRunas, juntarRunas, nomeDaComposta, runaPorDentro, type Forma, type RunaPorDentro,
} from '@/lib/altar/runas';
import { LIMITES } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';

const ABAS = [{ id: 'todas', rotulo: 'As 24' }, { id: 'escrever', rotulo: 'Escrever' }, { id: 'juntar', rotulo: 'Juntar' }] as const;
type Aba = typeof ABAS[number]['id'];
const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);

export function Runas() {
  const pedida = useSearchParams()[0].get('item'), [aba, setAba] = useState<Aba>('todas'), [juntas, setJuntas] = useState<readonly string[]>([]);
  const levar = (id: string) => { setJuntas([id]); setAba('juntar'); window.scrollTo({ top: 0 }); };
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>Runas</h1><p>As 24 letras do futhark antigo, cada uma com o seu som e o seu sentido.</p></header>
    <Abas abas={ABAS} ativa={aba} aoMudar={setAba} rotulo="Seções das runas" base="runas" />
    <div role="tabpanel" id="runas-painel" className="runas-painel" aria-labelledby={`runas-aba-${aba}`}>
      {aba === 'todas' ? <AsVinteEQuatro pedida={pedida} aoJuntar={levar} /> : aba === 'escrever' ? <Escrever /> : <Juntar ids={juntas} aoMudar={setJuntas} />}
    </div>
  </article>;
}

function AsVinteEQuatro({ pedida, aoJuntar }: { pedida: string | null; aoJuntar: (id: string) => void }) {
  useEffect(() => { if (pedida) document.getElementById(`runa-${pedida}`)?.scrollIntoView({ block: 'center' }); }, [pedida]);
  return <>
    {GRUPOS_DE_RUNAS.map((grupo, i) => <section key={grupo.nome} className="ds-moldura" aria-labelledby={`runas-grupo-${i}`}>
      <h2 id={`runas-grupo-${i}`} className="ds-titulo-ornado">{grupo.nome}</h2>
      <div className="compendio-vitrine runas-vitrine">{grupo.runas.map(runa => <UmaRuna key={runa.id} runa={runa} aberta={runa.id === pedida} aoJuntar={aoJuntar} />)}</div>
    </section>)}
    <section className="ds-moldura" aria-labelledby="runas-historia"><h2 id="runas-historia" className="ds-titulo-ornado">De onde vêm</h2>
      <dl>{HISTORIA_DAS_RUNAS.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}
        <div><dt>Um cuidado</dt><dd>O nazismo usou algumas runas, e grupos de ódio ainda usam. Elas são muito mais antigas do que isso, mas numa tatuagem ou num objeto à vista outra pessoa pode entender outra coisa. As mais usadas têm um aviso na ficha.</dd></div>
        <div><dt>Fontes</dt><dd className="compendio-fontes">{FONTES_DAS_RUNAS.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div></dl>
    </section>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/oraculo?arte=runas">Tirar runas no Oráculo</Link><Link className="ds-elo" to="/altar?compendio=magia-runica">Magia rúnica</Link></nav>
  </>;
}

function UmaRuna({ runa, aberta, aoJuntar }: { runa: RunaPorDentro; aberta: boolean; aoJuntar: (id: string) => void }) {
  return <details id={`runa-${runa.id}`} open={aberta || undefined}>
    {/* O nome vem sempre ao lado: a imagem não precisa ser lida em voz alta. */}
    <summary><img src={desenhoDaRuna(runa.id)} alt="" width={320} height={320} loading="lazy" decoding="async" /><strong>{runa.nome}</strong> <small>{runa.sentido}</small></summary>
    <div>
      <dl>
        <div><dt>Som</dt><dd>{maiuscula(runa.som)}</dd></div>
        <div><dt>Nos poemas antigos</dt><dd>{runa.poemas}</dd></div>
        <div><dt>Na leitura de hoje</dt><dd>{runa.hoje}</dd></div>
        {runa.duvida && <div><dt>Em dúvida</dt><dd>{runa.duvida}</dd></div>}
      </dl>
      {runa.cuidado && <p className="altar-nota altar-aviso">{runa.cuidado}</p>}
      <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Juntar com outra: ${runa.nome}`} onClick={() => aoJuntar(runa.id)}><Link2 size={16} aria-hidden="true" />Juntar com outra</button></div>
    </div>
  </details>;
}

/** Em traço, e não em letra: assim aparece igual em qualquer aparelho. */
const Letra = ({ id }: { id: string }) => <svg className="runa-letra" viewBox="-0.85 -1.2 1.7 2.4" aria-hidden="true">{runaPorDentro(id)!.retas.map(([a, b, c, d], i) => <line key={i} x1={a} y1={-b} x2={c} y2={-d} />)}</svg>;

function Escrever() {
  const [texto, setTexto] = useState(''), palavras = escreverEmRunas(texto), nomes = [...new Set(palavras.flat())];
  const copiar = () => { void navigator.clipboard.writeText(emSinais(palavras)).then(() => toast('Runas copiadas.'), () => toast('Não deu para copiar.')); };
  return <section className="ds-moldura" aria-labelledby="runas-escrever">
    <h2 id="runas-escrever" className="ds-titulo-ornado">Escrever em runas</h2>
    <label className="ds-campo"><span>Um nome ou uma palavra</span><input value={texto} maxLength={LIMITE_DA_ESCRITA} autoComplete="off" onChange={evento => setTexto(evento.target.value)} placeholder="Seu nome" /></label>
    {palavras.length > 0 && <>
      <p className="runas-escrita" role="img" aria-label={`Em runas: ${palavras.map(runas => runas.map(id => runaPorDentro(id)!.nome).join(', ')).join('; ')}`}>{palavras.map((runas, i) => <span key={i}>{runas.map((id, j) => <Letra key={j} id={id} />)}</span>)}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={copiar}><Copy size={16} aria-hidden="true" />Copiar</button></div>
      <ul className="liceu-lista runas-usadas" aria-label="Runas usadas">{nomes.map(id => { const runa = runaPorDentro(id)!; return <li key={id}><Letra id={id} /><span><strong>{runa.nome}</strong><small>{maiuscula(runa.som)}</small></span></li>; })}</ul>
    </>}
    <p className="liceu-nota">A escrita segue o som, com a runa mais próxima do português. O "h" mudo não entra, e letra dobrada vira uma só. O que você escreve aqui não fica guardado.</p>
  </section>;
}

function Juntar({ ids, aoMudar }: { ids: readonly string[]; aoMudar: (ids: readonly string[]) => void }) {
  const [forma, setForma] = useState<Forma>('tronco'), [nome, setNome] = useState(''), [frase, setFrase] = useState(''), [erro, setErro] = useState(''), [guardada, setGuardada] = useState(false);
  const pronta = ids.length > 1, tracos = juntarRunas(ids, forma), sugerido = nomeDaComposta(ids).slice(0, LIMITES.nome), delicada = ids.some(id => runaPorDentro(id)?.cuidado);
  const mudar = (novas: readonly string[]) => { setGuardada(false); setErro(''); aoMudar(novas); };
  const alternar = (id: string) => mudar(ids.includes(id) ? ids.filter(outra => outra !== id) : ids.length < MAIOR_COMPOSTA ? [...ids, id] : ids);
  const guardar = () => {
    const falha = tentar(() => useAppStore.getState().guardarSigilo({ nome: nome.trim() || sugerido, frase, tracos }));
    setErro(falha);
    if (!falha) { setGuardada(true); setNome(''); setFrase(''); toast('Guardada nos seus sigilos.'); }
  };
  return <section className="ds-moldura" aria-labelledby="runas-juntar">
    <h2 id="runas-juntar" className="ds-titulo-ornado">Juntar runas</h2>
    <p className="liceu-nota">Uma runa composta une duas ou três num símbolo só. Escolha pelo sentido que você quer reunir.</p>
    {ids.length > 0 && <div className="runas-composta"><DesenhoDoSigilo tracos={tracos} nome={`Runa composta: ${nomeDaComposta(ids)}`} /><p role="status"><strong>{nomeDaComposta(ids)}</strong><small>{ids.map(id => runaPorDentro(id)!.hoje.replace(/\.$/, '')).join(' · ')}</small></p></div>}
    {pronta && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Como juntar">{FORMAS.map(item => <button key={item.id} type="button" aria-pressed={forma === item.id} onClick={() => { setForma(item.id); setGuardada(false); }}>{item.nome}</button>)}</div>}
    <div className="runas-grade" role="group" aria-label="Escolha duas ou três runas">{RUNAS.map(runa => <button key={runa.id} type="button" aria-pressed={ids.includes(runa.id)} disabled={!ids.includes(runa.id) && ids.length >= MAIOR_COMPOSTA} onClick={() => alternar(runa.id)}><Letra id={runa.id} /><small>{runa.nome}</small></button>)}</div>
    {ids.length >= MAIOR_COMPOSTA && <p className="liceu-nota">Três é o máximo. Toque numa escolhida para trocar.</p>}
    {delicada && <p className="altar-nota altar-aviso">Uma das escolhidas também foi usada pelo nazismo. Se for ficar à vista, vale pensar em quem vai ver.</p>}
    {pronta && !guardada && <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); guardar(); }}>
      <label className="ds-campo"><span>Nome (opcional)</span><input value={nome} maxLength={LIMITES.nome} placeholder={sugerido} onChange={evento => setNome(evento.target.value)} /></label>
      <label className="ds-campo"><span>A intenção (opcional)</span><input value={frase} maxLength={LIMITES.texto} onChange={evento => setFrase(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario">Guardar nos sigilos</button></div>
    </form>}
    {guardada && <p className="runas-guardada" role="status"><Check size={16} aria-hidden="true" /><span>Guardada. Ao criar um ritual ou um objeto, ela aparece em "Símbolo". <Link className="ds-elo" to="/altar?caos=sigilos">Ver os sigilos</Link></span></p>}
  </section>;
}

export default Runas;

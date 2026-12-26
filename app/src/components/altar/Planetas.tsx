/** Os planetas (ADR-031, seção 21): quadrados mágicos e selos de Agrippa, e a palavra que vira sigilo. Mora em `/altar?compendio=planetas`. Não dá pontos. */
import { useEffect, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import {
  FONTES_DOS_PLANETAS, HISTORIA_DOS_QUADRADOS, LIMITE_DA_PALAVRA, PLANETAS_DE_AGRIPPA, caminhoDosNumeros, desenhoDoPlaneta, numerosDaPalavra, planetaDeAgrippa, sigiloDaPalavra, somaDaLinha, tracarPalavra, type PlanetaDeAgrippa,
} from '@/lib/altar/planetas';
import { marcaDoSelo } from '@/lib/altar/simbolos';
import { LIMITES } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';
import { UsarSelo } from './UsarSelo';

export function Planetas() {
  const [params, setParams] = useSearchParams(), planeta = planetaDeAgrippa(params.get('item')) ?? PLANETAS_DE_AGRIPPA[0];
  // Quem vem da busca com um planeta escolhido começa no topo, como nas outras páginas.
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  return <article className="compendio-ficha planetas">
    <header className="ds-topo-guia"><h1>Planetas</h1><p>Os quadrados mágicos e os selos dos sete planetas.</p></header>
    <div className="planetas-escolha" role="group" aria-label="Escolha um planeta">{PLANETAS_DE_AGRIPPA.map(item => <button key={item.id} type="button" aria-pressed={item.id === planeta.id} onClick={() => setParams({ compendio: 'planetas', item: item.id }, { replace: true, preventScrollReset: true })}><img src={desenhoDoPlaneta(item.id)} alt="" decoding="async" /><span>{item.nome}</span></button>)}</div>
    <UmPlaneta key={planeta.id} planeta={planeta} />
    <section className="ds-moldura" aria-labelledby="planetas-historia"><h2 id="planetas-historia" className="ds-titulo-ornado">De onde vêm</h2>
      <dl>{HISTORIA_DOS_QUADRADOS.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}
        <div><dt>Fontes</dt><dd className="compendio-fontes">{FONTES_DOS_PLANETAS.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div></dl>
    </section>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?compendio=magia-planetaria">Magia planetária</Link><Link className="ds-elo" to="/altar?compendio=anjos&parte=selos">Anjos dos sete dias</Link></nav>
  </article>;
}

function UmPlaneta({ planeta }: { planeta: PlanetaDeAgrippa }) {
  const { nome, de, dia, placa, promessa, inteligencia, espirito, quadrado } = planeta, lado = quadrado.length, [palavra, setPalavra] = useState(''), [caminho, setCaminho] = useState(false);
  const daPalavra = tracarPalavra(palavra, quadrado), tracos = daPalavra.length ? daPalavra : caminho ? [caminhoDosNumeros(quadrado)] : [], usadas = new Set(daPalavra.length ? numerosDaPalavra(palavra, lado) : []);
  return <>
    <section className="ds-moldura" aria-labelledby="planeta-nome"><h2 id="planeta-nome" className="ds-titulo-ornado">{nome}</h2>
      <div className="planetas-selos">
        <figure><img src={desenhoDoPlaneta(planeta.id)} alt="" decoding="async" /><figcaption>Selo {de}</figcaption><UsarSelo marca={marcaDoSelo(`planeta:${planeta.id}`)} de={`o selo ${de}`} /></figure>
        <figure><img src={desenhoDoPlaneta(planeta.id, true)} alt="" decoding="async" /><figcaption>Selo da inteligência</figcaption><UsarSelo marca={marcaDoSelo(`inteligencia:${planeta.id}`)} de={`o selo da inteligência ${de}`} /></figure>
      </div>
      <dl>
        <div><dt>Dia</dt><dd>{dia}</dd></div>
        <div><dt>Gravado em</dt><dd>{placa}</dd></div>
        <div><dt>O que o livro promete</dt><dd>{promessa}</dd></div>
        <div><dt>Inteligência</dt><dd>{inteligencia}</dd></div>
        <div><dt>Espírito</dt><dd>{espirito}</dd></div>
      </dl></section>
    <section className="ds-moldura" aria-labelledby="planeta-quadrado"><h2 id="planeta-quadrado" className="ds-titulo-ornado">O quadrado {de}</h2>
      <p>São {lado * lado} números. Toda linha, coluna e diagonal soma {somaDaLinha(lado)}.</p>
      <div className="planetas-quadrado" data-casas={lado > 7 ? 'miudas' : lado > 5 ? 'medias' : undefined}>
        <table><caption className="sr-only">Quadrado mágico {de}</caption><tbody>{quadrado.map((linha, i) => <tr key={i}>{linha.map(numero => <td key={numero} data-usada={usadas.has(numero) || undefined}>{numero}</td>)}</tr>)}</tbody></table>
        {tracos.length > 0 && <DesenhoDoSigilo tracos={tracos} nome={daPalavra.length ? `A palavra ${palavra.trim()} traçada no quadrado` : 'O caminho dos números, do primeiro ao último'} />}
      </div>
      <button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={caminho && !daPalavra.length} disabled={daPalavra.length > 0} onClick={() => setCaminho(!caminho)}>{caminho ? 'Esconder o caminho' : 'Ver o caminho dos números'}</button>
      <Tracar planeta={planeta} palavra={palavra} aoMudar={setPalavra} pronta={daPalavra.length > 0} />
    </section>
  </>;
}

/** A palavra só sai daqui se a pessoa guardar, e o nome do sigilo é ela quem escolhe. */
function Tracar({ planeta, palavra, aoMudar, pronta }: { planeta: PlanetaDeAgrippa; palavra: string; aoMudar: (palavra: string) => void; pronta: boolean }) {
  const [nome, setNome] = useState(''), [erro, setErro] = useState(''), [guardado, setGuardado] = useState(false), sugerido = `Sigilo ${planeta.de}`;
  const guardar = () => {
    const falha = tentar(() => useAppStore.getState().guardarSigilo({ nome: nome.trim() || sugerido, tracos: sigiloDaPalavra(palavra, planeta.quadrado) }));
    setErro(falha);
    if (!falha) { setGuardado(true); setNome(''); toast('Guardado nos seus sigilos.'); }
  };
  return <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (pronta && !guardado) guardar(); }}>
    <label className="ds-campo"><span>Traçar uma palavra</span><input value={palavra} maxLength={LIMITE_DA_PALAVRA} autoComplete="off" onChange={evento => { setGuardado(false); setErro(''); aoMudar(evento.target.value); }} placeholder="Coragem" /></label>
    {!pronta && <p className="liceu-nota">{palavra.trim() ? 'Escreva pelo menos duas letras diferentes.' : 'Cada letra vira um número, e a linha passa por eles no quadrado. O desenho pode virar um sigilo seu.'}</p>}
    {pronta && !guardado && <>
      <label className="ds-campo"><span>Nome do sigilo (opcional)</span><input value={nome} maxLength={LIMITES.nome} placeholder={sugerido} onChange={evento => setNome(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario">Guardar nos sigilos</button></div>
    </>}
    {guardado && <p className="runas-guardada" role="status"><Check size={16} aria-hidden="true" /><span>Guardado. Ao criar um ritual ou um objeto, ele aparece em "Símbolo". <Link className="ds-elo" to="/altar?caos=sigilos">Ver os sigilos</Link></span></p>}
  </form>;
}

export default Planetas;

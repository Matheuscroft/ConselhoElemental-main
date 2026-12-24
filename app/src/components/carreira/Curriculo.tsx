import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Pencil, Printer, ScrollText, Send } from 'lucide-react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { RESUMO_MAX, curriculoDe, curriculoEmTexto, papelDoCurriculo, tudoDoCurriculo, type Curriculo as Guardado, type PapelDoCurriculo } from '@/lib/carreira/curriculo';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

const podeMandar = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/** Os dados escritos aqui e, lidos na hora, a trajetória, os cursos, os idiomas e o portfólio. A pessoa vê o papel inteiro antes de usar. */
export function Curriculo() {
  const registros = useAppStore(state => state.listasItens), oficios = useAppStore(state => state.workJobs), liceu = useAppStore(state => state.liceuItens), idiomas = useAppStore(state => state.idiomas), loja = useAppStore.getState;
  const hoje = dailyDateKey(new Date()), curriculo = curriculoDe(registros), fontes = { registros, oficios, liceu, idiomas }, [ajustando, setAjustando] = useState(false);
  const folha = ajustando && <FolhaDosDados curriculo={curriculo} aoFechar={() => setAjustando(false)} />;
  const titulo = <header className="ds-topo-guia"><h1>Currículo</h1><p>Montado com o que você já guardou aqui.</p></header>;
  if (!curriculo) return <>{titulo}<section className="ds-moldura" aria-label="Currículo"><div className="ds-convite">
    <i className="ds-convite-medalhao" aria-hidden="true"><ScrollText size={26} /></i><h2>Comece pelo seu nome</h2><p>Os trabalhos, os feitos, os cursos e os idiomas entram sozinhos. Depois você tira o que não quiser.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setAjustando(true)}>Montar meu currículo</button></div></section>{folha}</>;
  const papel = papelDoCurriculo(curriculo, fontes, hoje), tudo = tudoDoCurriculo(fontes, hoje), fora = new Set(curriculo.carreira.fora);
  const copiar = async () => { try { await navigator.clipboard.writeText(curriculoEmTexto(papel)); toast.success('Texto copiado.'); } catch { toast.error('Não deu para copiar.'); } };
  const mandar = async () => { try { await navigator.share({ title: `Currículo de ${papel.nome}`, text: curriculoEmTexto(papel) }); } catch (erro) { if (!(erro instanceof DOMException && erro.name === 'AbortError')) toast.error('Não deu para mandar.'); } };
  return <>
    {titulo}
    <article className="carr-papel" aria-label="Como vai ficar"><Papel papel={papel} /></article>
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Imprimir ou salvar em PDF</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => void copiar()}><Copy size={16} aria-hidden="true" />Copiar</button>
      {podeMandar() && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => void mandar()}><Send size={16} aria-hidden="true" />Mandar</button>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAjustando(true)}><Pencil size={16} aria-hidden="true" />Meus dados</button>
    </div>
    {tudo.length > 0 && <details className="ds-moldura carr-guardadas"><summary>Escolher o que entra</summary>{tudo.map(secao => <section key={secao.id} aria-labelledby={`carr-entra-${secao.id}`}>
      <h2 id={`carr-entra-${secao.id}`} className="carr-grupo">{secao.titulo}</h2>
      <ul className="liceu-lista liceu-fios">{secao.entradas.flatMap(entrada => [
        <LinhaDeMarcar key={entrada.id} nome={entrada.titulo} detalhe={entrada.apoio} marcado={!fora.has(entrada.id)} aoMarcar={() => loja().alternarNoCurriculo(entrada.id)} />,
        ...(fora.has(entrada.id) ? [] : entrada.linhas.map(item => <LinhaDeMarcar key={item.id} nome={item.texto} marcado={!fora.has(item.id)} aoMarcar={() => loja().alternarNoCurriculo(item.id)} />)),
      ])}</ul></section>)}</details>}
    {folha}
    {typeof document !== 'undefined' && createPortal(<div className="carr-impresso" aria-hidden="true"><Papel papel={papel} /></div>, document.body)}
  </>;
}

function Papel({ papel }: { papel: PapelDoCurriculo }) {
  return <>
    <header><h2>{papel.nome}</h2>{papel.objetivo && <p className="carr-papel-objetivo">{papel.objetivo}</p>}{papel.contato && <p>{papel.contato}</p>}</header>
    {papel.resumo && <section><h3>Resumo</h3><p className="carr-texto">{papel.resumo}</p></section>}
    {papel.secoes.map(secao => <section key={secao.id}><h3>{secao.titulo}</h3>{secao.entradas.map(entrada => <div key={entrada.id} className="carr-papel-entrada">
      <p><strong>{entrada.titulo}</strong>{entrada.apoio && <span>{entrada.apoio}</span>}</p>
      {entrada.linhas.length > 0 && <ul>{entrada.linhas.map(item => <li key={item.id}>{item.texto}</li>)}</ul>}</div>)}</section>)}
    {papel.habilidades && <section><h3>Habilidades</h3><p>{papel.habilidades}</p></section>}
  </>;
}

function FolhaDosDados({ curriculo, aoFechar }: { curriculo?: Guardado; aoFechar: () => void }) {
  const de = curriculo?.carreira, [nome, setNome] = useState(curriculo?.nome ?? ''), [objetivo, setObjetivo] = useState(de?.objetivo ?? ''), [contato, setContato] = useState(de?.contato ?? ''), [resumo, setResumo] = useState(de?.resumo ?? ''), [habilidades, setHabilidades] = useState(de?.habilidades ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarCurriculo({ nome, objetivo, contato, resumo, habilidades })); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo="Meus dados" descricao="Só o nome é obrigatório. Não precisa de documento, idade nem endereço completo." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Nome completo</span><input value={nome} maxLength={LIMITES.nome} autoComplete="name" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>O que faz ou procura (opcional)</span><input value={objetivo} maxLength={LIMITES.nome} autoComplete="off" placeholder="Analista de dados" onChange={evento => setObjetivo(evento.target.value)} /></label>
      <label className="ds-campo"><span>Contato (opcional)</span><input value={contato} maxLength={200} autoComplete="off" placeholder="Cidade, telefone, e-mail, perfil" onChange={evento => setContato(evento.target.value)} /></label>
      <label className="ds-campo"><span>Resumo (opcional)</span><textarea value={resumo} maxLength={RESUMO_MAX} rows={4} placeholder="Duas ou três frases sobre o que você faz bem" onChange={evento => setResumo(evento.target.value)} /></label>
      <label className="ds-campo"><span>Habilidades (opcional)</span><input value={habilidades} maxLength={300} autoComplete="off" placeholder="Planilhas, atendimento, direção" onChange={evento => setHabilidades(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

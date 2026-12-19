import { useState } from 'react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { mapaDe, mapasDoTipo, TRILHAS } from '@/lib/atelie/mapas';
import { ESTADOS_DO_TOPICO, paraRevisar, progressoPorNivel } from '@/lib/atelie/plano';
import { NIVEIS, topicosDe, type Arte, type EstadoDoTopico, type NivelDoTopico, type Topico } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

const nomeDaTrilha = (id?: string) => TRILHAS.find(trilha => trilha.id === id)?.nome;

/** O plano de ensino de uma arte (ADR-022, fase 2): o mapa por nível, o nivelamento e o plano próprio. Nada aqui paga. */
export function PlanoDeEnsino({ arte }: { arte: Arte }) {
  const itens = useAppStore(state => state.atelieItens);
  const [erro, setErro] = useState(''), [aviso, setAviso] = useState(''), [nivelando, setNivelando] = useState(false);
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set()), [escondidos, setEscondidos] = useState(false);
  const [titulo, setTitulo] = useState(''), [nivel, setNivel] = useState<NivelDoTopico>('base');
  const loja = useAppStore.getState();
  const todos = topicosDe(itens, arte.id), visiveis = todos.filter(item => !item.oculto), ocultos = todos.filter(item => item.oculto);
  const mapas = mapasDoTipo(arte.tipo), mapa = mapaDe(arte.mapaId);
  const progresso = progressoPorNivel(todos);
  const falhou = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); return !falha; };

  const alternar = (id: string) => setMarcados(antes => { const depois = new Set(antes); if (depois.has(id)) depois.delete(id); else depois.add(id); return depois; });

  return <div className="liceu atelie liceu-form">
    {mapa?.situacao === 'rascunho' && <p className="liceu-nota">O mapa de {mapa.nome} é um rascunho, em revisão: ainda pede a conferência de alguém da área.</p>}
    {mapas.length > 0 && <div className="liceu-acoes">
      {mapas.map(item => <button key={item.id} type="button" className="ds-botao" data-tipo="secundario"
        onClick={() => { if (falhou(() => setAviso(`${loja.carregarMapaDaArte(arte.id, item.id)} tópicos novos de ${item.nome}.`))) setErro(''); }}>
        {arte.mapaId === item.id ? `Trazer o que falta de ${item.nome}` : `Carregar o mapa de ${item.nome}`}</button>)}
    </div>}
    {!mapas.length && <p className="liceu-nota">Ainda não há mapa pronto para {arte.nome}: monte o seu plano abaixo.</p>}
    {aviso && <p className="liceu-nota" role="status">{aviso}</p>}

    {progresso.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{progresso.map(linha => <li key={linha.nivel} className="liceu-linha">
      <span>{NIVEIS.find(item => item.id === linha.nivel)!.nome}: domino {linha.domino} de {linha.total}</span>
      <button type="button" className="ds-elo" aria-label={`Marcar todo o nível ${linha.nivel} como domino`}
        onClick={() => { if (window.confirm('Marcar todos os tópicos desse nível como "domino"? Você corrige as exceções depois.')) falhou(() => loja.estadoDoNivelDaArte(arte.id, linha.nivel, 'domino')); }}>Domino todo o nível</button>
    </li>)}</ul>}

    {visiveis.length > 0 && <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-pressed={nivelando} onClick={() => { setNivelando(!nivelando); setMarcados(new Set()); }}>
        {nivelando ? 'Sair do nivelamento' : 'Nivelamento: marcar o que já sei'}</button>
      {nivelando && <button type="button" className="ds-botao" data-tipo="primario" disabled={!marcados.size}
        onClick={() => { if (falhou(() => setAviso(`${loja.nivelarArte(arte.id, [...marcados])} tópicos marcados como domino.`))) { setNivelando(false); setMarcados(new Set()); } }}>Salvar ({marcados.size})</button>}
    </div>}

    {NIVEIS.map(info => {
      const doNivel = visiveis.filter(item => item.nivel === info.id);
      if (!doNivel.length) return null;
      return <details key={info.id} open={info.id === 'base'}>
        <summary>{info.nome} ({doNivel.filter(item => item.estado === 'domino').length} de {doNivel.length})</summary>
        <div className="liceu-form">{doNivel.map(item => <Linha key={item.id} item={item} nivelando={nivelando} marcado={marcados.has(item.id)} aoMarcar={() => alternar(item.id)} />)}</div>
      </details>;
    })}

    {ocultos.length > 0 && <>
      <button type="button" className="ds-elo" onClick={() => setEscondidos(!escondidos)}>{escondidos ? 'Esconder' : `Mostrar escondidos (${ocultos.length})`}</button>
      {escondidos && ocultos.map(item => <div key={item.id} className="liceu-linha"><span>{item.titulo}</span>
        <button type="button" className="ds-elo" onClick={() => loja.mostrarTopicoDaArte(item.id)}>Voltar ao plano</button></div>)}
    </>}

    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); if (falhou(() => loja.addTopicoDaArte(arte.id, { titulo, nivel }))) setTitulo(''); }}>
      <label className="ds-campo"><span>Tópico próprio (da pessoa ou do professor)</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} placeholder="Escala de ré menor, cena do 2º ato…" /></label>
      <label className="ds-campo"><span>Nível</span><Seletor rotulo="Nível" value={nivel} onChange={valor => setNivel(valor as NivelDoTopico)} opcoes={NIVEIS.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario">Adicionar ao plano</button>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}

function Linha({ item, nivelando, marcado, aoMarcar }: { item: Topico; nivelando: boolean; marcado: boolean; aoMarcar: () => void }) {
  const loja = useAppStore.getState();
  const trilha = nomeDaTrilha(item.trilha);
  const detalhe = [trilha, item.proxima ? `revisão ${dataCurta(item.proxima)}` : null].filter(Boolean).join(' · ');
  if (nivelando) {
    return <label className="liceu-linha"><input type="checkbox" checked={marcado || item.estado === 'domino'} disabled={item.estado === 'domino'} onChange={aoMarcar} />
      <span>{item.titulo}{detalhe ? <small> · {detalhe}</small> : null}</span></label>;
  }
  return <div className="liceu-linha liceu-conteudo">
    <span>{item.titulo}{detalhe ? <small> · {detalhe}</small> : null}</span>
    <span className="liceu-acoes">
      <Seletor rotulo={`Estado de ${item.titulo}`} value={item.estado} onChange={valor => loja.estadoDoTopicoDaArte(item.id, valor as EstadoDoTopico)}
        opcoes={ESTADOS_DO_TOPICO.map(estado => ({ valor: estado.id, rotulo: estado.nome }))} />
      <button type="button" className="ds-elo" aria-label={`${item.origem === 'mapa' ? 'Esconder' : 'Apagar'} ${item.titulo}`} onClick={() => loja.removerTopicoDaArte(item.id)}>
        {item.origem === 'mapa' ? 'Esconder' : 'Apagar'}</button>
    </span>
  </div>;
}

/** O que a revisão espaçada pede hoje, nas artes pedidas. Sem nada vencido, não aparece. */
export function ParaRevisarNoAtelie({ artes }: { artes: readonly Arte[] }) {
  const itens = useAppStore(state => state.atelieItens);
  const nomes = new Map(artes.map(arte => [arte.id, arte.nome]));
  const vencidos = paraRevisar(itens, new Set(nomes.keys()), dailyDateKey(new Date()));
  if (!vencidos.length) return null;
  const responder = (id: string, lembrou: boolean) => useAppStore.getState().revisarTopicoDaArte(id, lembrou);
  return <section className="ds-moldura" aria-labelledby="atelie-revisar">
    <h2 id="atelie-revisar" className="ds-titulo-ornado">Para revisar ({vencidos.length})</h2>
    <ul className="liceu-lista">{vencidos.slice(0, 5).map(item => <li key={item.id} className="liceu-aula">
      <span>{item.titulo}<small> · {nomes.get(item.paiId)}</small></span>
      <div className="liceu-marcas" role="group" aria-label={`Revisão de ${item.titulo}`}>
        <button type="button" onClick={() => responder(item.id, true)}>Lembrei</button>
        <button type="button" onClick={() => responder(item.id, false)}>Não lembrei</button>
      </div>
    </li>)}</ul>
  </section>;
}

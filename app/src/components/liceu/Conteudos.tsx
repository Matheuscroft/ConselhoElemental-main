import { useState } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ESTADOS_DO_CONTEUDO, anotacoesDe, conteudosDe, paraRevisar } from '@/lib/liceu/conteudos';
import type { Anotacao, Disciplina, EstadoDoConteudo } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { Adicionar } from './Adicionar';
import { Colar } from './BlocoDaDisciplina';
import { dataCurta, tentar } from './comum';
import { Seletor } from '@/components/ui/Seletor';
import { useConfirmar } from '@/components/morada/useConfirmar';

/** Os tópicos da disciplina e em que pé está cada um. */
export function Conteudos({ disciplina }: { disciplina: Disciplina }) {
  const itens = useAppStore(state => state.liceuItens);
  const lista = conteudosDe(itens, disciplina.id);
  const loja = useAppStore.getState();
  return <details>
    <summary>Conteúdos{lista.length ? ` (domino ${lista.filter(item => item.estado === 'domino').length} de ${lista.length})` : ''}</summary>
    <div className="liceu-form">
      {lista.map(item => <div key={item.id} className="liceu-linha liceu-conteudo">
        <span>{item.titulo}{item.proxima ? <small> · revisão {dataCurta(item.proxima)}</small> : null}</span>
        <span className="liceu-acoes">
          <Seletor className="seletor-compacto" rotulo={`Estado de ${item.titulo}`} value={item.estado} onChange={valor => loja.estadoDoConteudo(item.id, valor as EstadoDoConteudo)}
            opcoes={ESTADOS_DO_CONTEUDO.map(estado => ({ valor: estado.id, rotulo: estado.nome }))} />
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.titulo}`} onClick={() => loja.removerConteudo(item.id)}>Apagar</button>
        </span>
      </div>)}
      <Adicionar rotulo="Adicionar conteúdos">{fechar => <Colar rotulo="Conteúdos, um por linha" botao="Adicionar conteúdos" aoColar={linhas => { loja.addConteudos(disciplina.id, linhas); fechar(); }} />}</Adicionar>
    </div>
  </details>;
}

/** As anotações da disciplina, com as das aulas, da mais nova para a mais antiga. */
export function Anotacoes({ disciplina }: { disciplina: Disciplina }) {
  const itens = useAppStore(state => state.liceuItens);
  const [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const lista = anotacoesDe(itens, disciplina.id);
  const loja = useAppStore.getState();
  const apagar = (item: Anotacao) => pedir({ titulo: 'Apagar esta anotação?', texto: 'Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja.updateAnotacao(item.id, ''); } });
  return <details>
    <summary>Anotações ({lista.length})</summary>
    <div className="liceu-form">
      <Adicionar rotulo="Adicionar anotação">{fechar => <form className="liceu-form" onSubmit={evento => {
        evento.preventDefault();
        const falha = tentar(() => loja.addAnotacao(disciplina.id, String(new FormData(evento.currentTarget).get('texto'))));
        setErro(falha); if (!falha) fechar();
      }}>
        <label className="ds-campo"><span>Nova anotação</span><textarea name="texto" maxLength={10000} required /></label>
        <button type="submit" className="ds-botao" data-tipo="primario">Guardar anotação</button>
      </form>}</Adicionar>
      {lista.map(item => <details key={item.id}>
        <summary>{dataCurta(item.dia)}{item.horarioId ? ' · aula' : ''} · {item.texto.length > 40 ? `${item.texto.slice(0, 40)}…` : item.texto}</summary>
        <div className="liceu-form">
          <label><span className="sr-only">Anotação de {dataCurta(item.dia)}</span>
            {/* Vazio não apaga ao sair do campo: apagar é pelo botão. */}
            <textarea key={item.texto} defaultValue={item.texto} maxLength={10000}
              onBlur={e => { const novo = e.target.value.trim(); if (!novo) e.target.value = item.texto; else if (novo !== item.texto) loja.updateAnotacao(item.id, novo); }} /></label>
          <button type="button" className="ds-elo" onClick={() => apagar(item)}>Apagar anotação</button>
        </div>
      </details>)}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {confirmacao}
    </div>
  </details>;
}

/** O que a revisão espaçada pede hoje. Sem nada vencido, não aparece. */
export function ParaRevisar({ disciplinas }: { disciplinas: readonly Disciplina[] }) {
  const itens = useAppStore(state => state.liceuItens);
  const porId = new Map(disciplinas.map(item => [item.id, item.nome]));
  const vencidos = paraRevisar(itens, new Set(porId.keys()), dailyDateKey(new Date()));
  if (!vencidos.length) return null;
  const responder = (id: string, lembrou: boolean) => useAppStore.getState().revisarConteudo(id, lembrou);
  return <section className="ds-moldura" aria-labelledby="liceu-revisar">
    <h2 id="liceu-revisar" className="ds-titulo-ornado">Para revisar ({vencidos.length})</h2>
    <ul className="liceu-lista">{vencidos.slice(0, 5).map(item => <li key={item.id} className="liceu-aula">
      <span>{item.titulo}<small> · {porId.get(item.paiId)}</small></span>
      <div className="liceu-par" data-curto="" role="group" aria-label={`Revisão de ${item.titulo}`}>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(item.id, false)}>Não lembrei</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(item.id, true)}>Lembrei</button>
      </div>
    </li>)}</ul>
  </section>;
}

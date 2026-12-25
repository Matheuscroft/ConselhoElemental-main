import { useState } from 'react';
import { Pencil, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { grupoDe, modelosDosCaminhos } from '@/lib/altar/meus-caminhos';
import { MODELOS, modelosPara } from '@/lib/altar/modelos';
import { caminhosDe, elementosDosPassos, rituaisDe } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { SelosDosElementos } from './comum';
import { Marca } from './Marca';
import { fazer } from './fazer';
import type { Rascunho } from './FolhaDoRitual';

/** Os rituais da pessoa e os modelos. Um modelo vira um ritual dela, que ela muda como quiser. */
export function Rituais({ aoFazer, aoEditar }: { aoFazer: (id: string) => void; aoEditar: (rascunho: Rascunho) => void }) {
  const itens = useAppStore(state => state.altarItens), [todos, setTodos] = useState(false);
  const rituais = rituaisDe(itens), ativos = rituais.filter(ritual => !ritual.guardado), guardados = rituais.filter(ritual => ritual.guardado);
  const caminhos = caminhosDe(itens), antes = modelosDosCaminhos(caminhos), vez = (id: string) => antes.includes(id) ? antes.indexOf(id) : antes.length;
  const sugeridos = modelosPara(caminhos.map(grupoDe)), modelos = [...(todos ? MODELOS : sugeridos)].sort((a, b) => vez(a.id) - vez(b.id));
  return <>
    <section className="ds-moldura" aria-labelledby="altar-meus">
      <h2 id="altar-meus" className="ds-titulo-ornado">Seus rituais</h2>
      {!ativos.length && <p className="liceu-nota altar-quieto">Nenhum ainda. Use um modelo abaixo ou crie do zero.</p>}
      {ativos.length > 0 && <ul className="liceu-lista liceu-fios">{ativos.map(ritual => <li key={ritual.id} className="altar-linha">
        <Marca marca={ritual.marca} /><div><strong>{ritual.nome}</strong><small>{[`${ritual.passos.length} ${ritual.passos.length === 1 ? 'passo' : 'passos'}`, ritual.intencao].filter(Boolean).join(' · ')}</small>{ritual.associacoes && <small>{ritual.associacoes.join(', ')}</small>}<SelosDosElementos elementos={elementosDosPassos(ritual.passos)} /></div>
        <div className="altar-botoes">
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Editar: ${ritual.nome}`} onClick={() => aoEditar({ ritual })}><Pencil size={16} aria-hidden="true" /></button>
          <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" aria-label={`Fazer: ${ritual.nome}`} onClick={() => aoFazer(ritual.id)}><Play size={16} aria-hidden="true" />Fazer</button>
        </div>
      </li>)}</ul>}
      {guardados.length > 0 && <details className="altar-grupo"><summary>Guardados <small>{guardados.length}</small></summary><ul className="liceu-lista liceu-fios">{guardados.map(ritual => <li key={ritual.id} className="altar-linha">
        <div><strong>{ritual.nome}</strong></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Trazer de volta: ${ritual.nome}`} onClick={() => fazer(() => useAppStore.getState().guardarRitual(ritual.id, false))}>Trazer de volta</button>
      </li>)}</ul></details>}
    </section>

    <section className="ds-moldura" aria-labelledby="altar-grupo">
      <h2 id="altar-grupo" className="ds-titulo-ornado">Em grupo</h2>
      <p className="liceu-nota altar-quieto">Num círculo, várias pessoas fazem o mesmo ritual na mesma hora, cada uma de onde estiver.</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?grupo=">Abrir os círculos</Link></div>
    </section>

    <section className="ds-moldura" aria-labelledby="altar-modelos">
      <h2 id="altar-modelos" className="ds-titulo-ornado">Modelos</h2>
      <ul className="liceu-lista liceu-fios">{modelos.map(modelo => <li key={modelo.id} className="altar-linha">
        <div><strong>{modelo.nome}</strong><small>{modelo.resumo}</small><SelosDosElementos elementos={elementosDosPassos(modelo.passos)} /></div>
        <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" aria-label={`Usar o modelo ${modelo.nome}`} onClick={() => aoEditar({ modelo })}>Usar</button>
      </li>)}</ul>
      {sugeridos.length < MODELOS.length && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => setTodos(!todos)}>{todos ? 'Só os dos seus caminhos' : 'Ver todos os modelos'}</button></div>}
    </section>
  </>;
}

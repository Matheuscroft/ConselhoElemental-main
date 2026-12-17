import { ArrowDown, ArrowUp, EyeOff, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Folha } from './Folha';
import { EscolhaDoEstado } from './pecas';
import { tocarPonto } from '@/lib/audio';
import { TRILHAS, estadoDe, type EstadoDoTopico, type Idioma, type TopicoDoIdioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

const NOTA: Record<EstadoDoTopico, number> = { 'nao-vi': 0, revisar: 1, estudando: 3, domino: 5 };

/** Um tópico: o que é, um exemplo, em que estado está e o atalho para estudar agora. Marcar não dá pontos. */
export function FolhaDoTopico({ idioma, topico, aoFechar, aoEstudar, aoRemover }: { idioma: Idioma; topico: TopicoDoIdioma | null; aoFechar: () => void; aoEstudar: (topicoId: string) => void; aoRemover: (topico: TopicoDoIdioma) => void }) {
  const { marcarTopicos, ocultarTopico, moverTopico } = useAppStore.getState(), marca = topico ? idioma.marcas[topico.id] : undefined;
  const esconder = () => { if (!topico) return; ocultarTopico(idioma.id, topico.id, true); aoFechar(); toast('Tópico escondido.', { action: { label: 'Desfazer', onClick: () => ocultarTopico(idioma.id, topico.id, false) } }); };
  return <Folha aberta={!!topico} aoFechar={aoFechar} lingua={topico?.proprio ? null : idioma.codigo} titulo={topico?.nome ?? ''} sobre={topico ? `${rotuloDoNivel(idioma.escala, topico.nivel)} · ${TRILHAS.find(item => item.id === topico.trilha)?.nome}${topico.proprio ? ' · seu' : ''}` : ''}
    descricao={topico?.resumo || 'Um tópico seu.'} mostrarDescricao={!!topico?.resumo}>
    {topico && <>
      {topico.exemplo && <p className="idi-exemplo" lang={idioma.codigo ?? undefined}>{topico.exemplo}</p>}
      <EscolhaDoEstado rotulo={`Estado de ${topico.nome}`} estado={estadoDe(idioma, topico.id)} aoMudar={estado => { marcarTopicos(idioma.id, [topico.id], estado); tocarPonto('ar', NOTA[estado]); }} />
      {marca && <p className="idi-nota">{marca.estado === 'domino' ? 'Domina' : marca.estado === 'estudando' ? 'Em estudo' : 'Para revisar'} desde {new Date(`${marca.desde}T12:00:00`).toLocaleDateString('pt-BR')}.</p>}
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoEstudar(topico.id)}>Estudar este agora</button>
      <div className="idi-arrumar" role="group" aria-label="Arrumar o andar">
        <button type="button" onClick={() => moverTopico(idioma.id, topico.id, -1)}><ArrowUp size={18} aria-hidden="true" />Subir</button>
        <button type="button" onClick={() => moverTopico(idioma.id, topico.id, 1)}><ArrowDown size={18} aria-hidden="true" />Descer</button>
        {topico.proprio ? <button type="button" onClick={() => aoRemover(topico)}><Trash2 size={18} aria-hidden="true" />Remover</button>
          : <button type="button" onClick={esconder}><EyeOff size={18} aria-hidden="true" />Esconder</button>}
      </div>
    </>}
  </Folha>;
}

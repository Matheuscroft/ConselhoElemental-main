import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { OBRA_RECOMPENSA_MAX, OBRA_TEXTO_MAX, OBRA_TITULO_MAX, conferirObra, diaDoPrazo, podeApagar, podeArquivar } from '@/lib/obra';
import type { QuestTrail } from '@/lib/quest-trails';
import { useAppStore } from '@/stores/appStore';
import type { Project } from '@/types';

/** No detalhe da Grande Obra: ajustar, arquivar e, se ainda estiver vazia, apagar. Nada aqui paga nem tira ponto. */
export function AjustarObra({ obra, trilha, aoApagar }: { obra: Project; trilha: QuestTrail; aoApagar: () => void }) {
  const [aberto, setAberto] = useState(false), [confirmar, janela] = useConfirmar(), loja = useAppStore.getState;
  if (aberto) return <FormDaObra obra={obra} aoFechar={() => setAberto(false)} />;
  return <>
    <div className="cq-ajustes">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberto(true)}>Ajustar</button>
      {podeArquivar(trilha) && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => confirmar({
        titulo: 'Arquivar esta obra?', acao: 'Arquivar', tipo: 'primario', texto: 'Ela sai das ativas e vai para Arquivadas. Os encargos e ciclos dela continuam onde estão, e você pode retomar quando quiser.',
        aoConfirmar: () => loja().updateProject(obra.id, { status: 'archived' }),
      })}>Arquivar</button>}
      {trilha.archived && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => loja().updateProject(obra.id, { status: 'active' })}>Retomar a obra</button>}
      {podeApagar(obra, trilha) && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => confirmar({
        titulo: 'Apagar esta obra?', acao: 'Apagar', texto: obra.missions.length ? 'Os capítulos vazios dela saem junto. Não dá para desfazer.' : 'Ela ainda não tem nada dentro. Não dá para desfazer.',
        aoConfirmar: () => { loja().deleteProject(obra.id); aoApagar(); },
      })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
    </div>
    {janela}
  </>;
}

function FormDaObra({ obra, aoFechar }: { obra: Project; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(obra.title), [descricao, setDescricao] = useState(obra.description ?? ''), [prazo, setPrazo] = useState(diaDoPrazo(obra.dueDate)), [recompensa, setRecompensa] = useState(obra.reward ?? ''), [erro, setErro] = useState('');
  return <form className="cq-ajustar" aria-label="Ajustar a obra" noValidate onSubmit={evento => {
    evento.preventDefault();
    try { useAppStore.getState().updateProject(obra.id, conferirObra({ titulo, descricao, prazo, recompensa })); } catch (falha) { return setErro(falha instanceof Error ? falha.message : 'Não deu para guardar.'); }
    aoFechar();
  }}>
    <label className="ds-campo"><span>Nome</span><input autoFocus value={titulo} maxLength={OBRA_TITULO_MAX} autoComplete="off" onChange={evento => { setTitulo(evento.target.value); setErro(''); }} /></label>
    <label className="ds-campo"><span>Para que ela existe (opcional)</span><textarea rows={3} value={descricao} maxLength={OBRA_TEXTO_MAX} onChange={evento => setDescricao(evento.target.value)} /></label>
    <div className="ds-campo"><span>Prazo (opcional)</span><CampoDeData rotulo="Prazo" value={prazo} onChange={valor => { setPrazo(valor); setErro(''); }} /></div>
    <label className="ds-campo"><span>Sua recompensa ao terminar (opcional)</span><input value={recompensa} maxLength={OBRA_RECOMPENSA_MAX} autoComplete="off" onChange={evento => setRecompensa(evento.target.value)} /></label>
    {erro && <p className="ds-nota" role="alert">{erro}</p>}
    <div className="cq-ajustes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button></div>
  </form>;
}

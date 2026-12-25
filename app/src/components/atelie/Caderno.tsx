/** O caderno de ideias da arte (ADR-022, 25/12/2026): folhas soltas que podem virar obra. Nada aqui paga. */
import { useState } from 'react';
import { Frame, Pencil, Pin, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cadernoDe, tituloDaIdeia, type NotaDoCaderno } from '@/lib/atelie/galeria';
import { palavrasDe } from '@/lib/atelie/palavras';
import { obrasDe, type Arte } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;
type Folha = { modo: 'editar' | 'obra'; id: string };

export function Caderno({ arte }: { arte: Arte }) {
  const itens = useAppStore(state => state.atelieItens), notas = cadernoDe(itens, arte.id), palavras = palavrasDe(arte.tipo);
  const [texto, setTexto] = useState(''), [erro, setErro] = useState(''), [folha, setFolha] = useState<Folha | null>(null), aberta = folha && notas.find(nota => nota.ideia.id === folha.id);
  return <div className="liceu-form">
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => loja().addIdeia(arte.id, texto)); setErro(falha); if (!falha) setTexto(''); }}>
      <label className="ds-campo"><span>Uma ideia para depois</span><textarea value={texto} onChange={e => setTexto(e.target.value)} maxLength={2000} rows={3} placeholder="Uma melodia, um traço, uma fala" /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="secundario">Guardar no caderno</button>
    </form>
    {notas.length > 0 ? <ul className="caderno-folhas">{notas.map(({ ideia, obra }) => <li key={ideia.id} className="caderno-folha" data-fixada={ideia.fixada || undefined}>
      <p>{ideia.texto}</p>
      <small>{[dataCurta(ideia.dia), obra && `em ${obra.titulo}`].filter(Boolean).join(' · ')}</small>
      <div className="caderno-acoes">
        <button type="button" aria-pressed={!!ideia.fixada} aria-label="Prender no alto" title="Prender no alto" onClick={() => loja().updateIdeia(ideia.id, { fixada: !ideia.fixada })}><Pin size={16} aria-hidden="true" /></button>
        <button type="button" aria-label="Editar a ideia" title="Editar" onClick={() => setFolha({ modo: 'editar', id: ideia.id })}><Pencil size={16} aria-hidden="true" /></button>
        {!obra && <button type="button" className="caderno-vira" onClick={() => setFolha({ modo: 'obra', id: ideia.id })}><Frame size={16} aria-hidden="true" />Virar obra</button>}
      </div>
    </li>)}</ul> : <p className="liceu-nota">Nenhuma ideia guardada. Quando uma amadurecer, ela vira um quadro em {palavras.obras}.</p>}
    {aberta && folha && <FolhaDaIdeia key={`${folha.modo}-${folha.id}`} arte={arte} nota={aberta} modo={folha.modo} aoFechar={() => setFolha(null)} />}
  </div>;
}

function FolhaDaIdeia({ arte, nota: { ideia, obra }, modo, aoFechar }: { arte: Arte; nota: NotaDoCaderno; modo: Folha['modo']; aoFechar: () => void }) {
  const itens = useAppStore(state => state.atelieItens), obras = obrasDe(itens, arte.id), palavras = palavrasDe(arte.tipo), [pedir, confirmacao] = useConfirmar();
  const [texto, setTexto] = useState(ideia.texto), [obraId, setObraId] = useState(obra?.id ?? ''), [titulo, setTitulo] = useState(tituloDaIdeia(ideia.texto)), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => { if (modo === 'obra') loja().ideiaViraObra(ideia.id, titulo); else loja().updateIdeia(ideia.id, { texto, obraId }); });
    setErro(falha);
    if (falha) return;
    if (modo === 'obra') toast(`"${titulo.trim()}" está em ${palavras.obras}.`);
    aoFechar();
  };
  return <Sheet open onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader><SheetTitle>{modo === 'obra' ? 'A ideia vira obra' : 'Editar a ideia'}</SheetTitle>
        <SheetDescription>{modo === 'obra' ? `Entra em ${palavras.obras} como algo que você quer fazer. A ideia continua no caderno, ligada a ela.` : `Anotada em ${dataCurta(ideia.dia)}.`}</SheetDescription></SheetHeader>
      <form className="liceu-form atelie-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {modo === 'obra' ? <label className="ds-campo"><span>Título</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} /></label> : <>
          <label className="ds-campo"><span>Ideia</span><textarea rows={5} value={texto} onChange={e => setTexto(e.target.value)} maxLength={2000} /></label>
          {obras.length > 0 && <label className="ds-campo"><span>Ligada a uma obra (opcional)</span><Seletor rotulo="Ligada a uma obra" value={obraId} onChange={setObraId} opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...obras.map(item => ({ valor: item.id, rotulo: item.titulo }))]} /></label>}
        </>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">{modo === 'obra' ? 'Criar a obra' : 'Salvar'}</button>
          {modo === 'editar' && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: 'Apagar a ideia?', texto: 'Ela sai do caderno e não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerIdeia(ideia.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

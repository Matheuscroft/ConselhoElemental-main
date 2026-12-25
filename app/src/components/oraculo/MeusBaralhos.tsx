import { useId, useState, type FormEvent } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { Leitura } from '@/lib/oraculo/leitura';
import { LIMITES_DO_BARALHO, montarBaralho, novoIdDeBaralho, type MeuBaralho } from '@/lib/oraculo/meus-baralhos';

const leiturasEmTexto = (n: number) => n === 0 ? 'Nenhuma leitura ainda' : n === 1 ? '1 leitura' : `${n} leituras`;

/**
 * Meus baralhos (ADR-014, fase 4): os baralhos físicos da pessoa, pelo nome. A leitura física e o cuidado dizem com
 * qual; as cartas na tela seguem com a arte de 1909, como referência. Não dá pontos.
 */
export function MeusBaralhos({ baralhos, leituras, aoSalvar, aoApagar }: { baralhos: readonly MeuBaralho[]; leituras: readonly Leitura[]; aoSalvar: (baralho: MeuBaralho) => void; aoApagar: (id: string) => void }) {
  const id = useId();
  const [editando, setEditando] = useState<MeuBaralho | 'novo' | null>(null), [nome, setNome] = useState(''), [nota, setNota] = useState('');
  const [erro, setErro] = useState(''), [aviso, setAviso] = useState(''), [apagando, setApagando] = useState<MeuBaralho | null>(null);
  const usos = (baralho: string) => leituras.filter(item => item.baralho?.id === baralho).length;

  const abrir = (alvo: MeuBaralho | 'novo') => { setEditando(alvo); setNome(alvo === 'novo' ? '' : alvo.nome); setNota(alvo === 'novo' ? '' : alvo.nota ?? ''); setErro(''); };
  const salvar = (event: FormEvent) => {
    event.preventDefault();
    const antes = editando === 'novo' || !editando ? undefined : editando;
    try {
      aoSalvar(montarBaralho({ nome, nota, guardado: !!antes?.guardado }, { id: antes?.id ?? novoIdDeBaralho(), anteriores: baralhos, agora: new Date(), antes }));
      setAviso(antes ? 'Baralho atualizado.' : 'Baralho cadastrado.'); setEditando(null);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para salvar.'); }
  };
  const guardar = (baralho: MeuBaralho) => {
    aoSalvar(montarBaralho({ nome: baralho.nome, nota: baralho.nota, guardado: !baralho.guardado }, { id: baralho.id, anteriores: baralhos, agora: new Date(), antes: baralho }));
    setAviso(baralho.guardado ? `${baralho.nome} voltou para as escolhas.` : `${baralho.nome} foi guardado.`);
  };

  const formulario = <form className="orac-baralho-form" onSubmit={salvar} aria-label={editando === 'novo' ? 'Cadastrar um baralho' : 'Editar o baralho'}>
    <label className="orac-campo ds-campo"><span>Nome do baralho</span>
      <input value={nome} maxLength={LIMITES_DO_BARALHO.nome} onChange={event => setNome(event.target.value)} placeholder="Por exemplo, Rider de bolso" autoFocus /></label>
    <label className="orac-campo ds-campo"><span>Nota (opcional)</span>
      <input value={nota} maxLength={LIMITES_DO_BARALHO.nota} onChange={event => setNota(event.target.value)} placeholder="De onde veio, com quem aprendeu" /></label>
    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <div className="orac-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">{editando === 'novo' ? 'Cadastrar' : 'Salvar'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(null)}>Cancelar</button>
    </div>
  </form>;

  return <section className="orac-baralhos" aria-labelledby={`${id}-titulo`}>
    <div className="ds-secao" data-nivel="2"><h2 id={`${id}-titulo`}>Meus baralhos</h2></div>
    <p className="orac-nota">Os baralhos com que você lê. Na leitura física e no cuidado, você diz com qual. As cartas na tela seguem com a arte de 1909, só como referência.</p>
    {baralhos.length > 0 && <ul className="orac-baralhos-lista" aria-label="Baralhos cadastrados">
      {baralhos.map(item => editando !== 'novo' && editando?.id === item.id ? <li key={item.id}>{formulario}</li> : <li key={item.id} data-guardado={item.guardado ? '' : undefined}>
        <div>
          <strong>{item.nome}</strong>{item.guardado && <span className="orac-nota"> · guardado</span>}
          {item.nota && <p className="orac-nota">{item.nota}</p>}
          <p className="orac-nota">{leiturasEmTexto(usos(item.id))}</p>
        </div>
        <div className="orac-acoes">
          <button type="button" className="ds-elo" onClick={() => abrir(item)} aria-label={`Editar ${item.nome}`}><Pencil size={16} aria-hidden="true" /></button>
          <button type="button" className="ds-elo" onClick={() => guardar(item)}>{item.guardado ? 'Voltar a usar' : 'Guardar'}</button>
          <button type="button" className="ds-elo" onClick={() => setApagando(item)} aria-label={`Apagar ${item.nome}`}><Trash2 size={16} aria-hidden="true" /></button>
        </div>
      </li>)}
    </ul>}
    {editando === 'novo' ? formulario : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir('novo')}>Cadastrar um baralho</button>}
    <p className="sr-only" role="status">{aviso}</p>

    <AlertDialog open={!!apagando} onOpenChange={aberto => { if (!aberto) setApagando(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar {apagando?.nome}?</AlertDialogTitle>
          <AlertDialogDescription>Ele sai das escolhas. As leituras e os cuidados feitos com ele continuam no diário, com o nome dele. Para só tirar das escolhas, use Guardar.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => { if (apagando) { aoApagar(apagando.id); setAviso(`${apagando.nome} foi apagado.`); } setApagando(null); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}

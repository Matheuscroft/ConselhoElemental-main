import { useId, useState, type FormEvent } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { TIRAGENS } from '@/lib/oraculo/tiragens';
import { LIMITES_DA_TIRAGEM, montarTiragem, novoIdDeTiragem, type RascunhoDaPosicao, type TiragemPropria } from '@/lib/oraculo/tiragens-proprias';

interface Linha extends RascunhoDaPosicao { chave: string }
const linha = (posicao?: Partial<RascunhoDaPosicao>): Linha => ({ chave: crypto.randomUUID(), id: posicao?.id, nome: posicao?.nome ?? '', pergunta: posicao?.pergunta ?? '' });

/**
 * O editor de tiragens (ADR-014, fase 2): nome, descrição e posições, cada uma com nome e pergunta. Dá para partir de uma
 * pronta. As leituras guardam a cópia das posições, por isso editar ou apagar não mexe no que já está no diário.
 */
export function EditorDeTiragem({ inicial, aoSalvar, aoApagar, aoFechar }: { inicial?: TiragemPropria; aoSalvar: (tiragem: TiragemPropria) => void; aoApagar?: () => void; aoFechar: () => void }) {
  const id = useId();
  const [nome, setNome] = useState(inicial?.nome ?? ''), [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [linhas, setLinhas] = useState<Linha[]>(() => inicial ? inicial.posicoes.map(linha) : [linha(), linha(), linha()]);
  const [erro, setErro] = useState(''), [confirmar, setConfirmar] = useState(false);
  const cheia = linhas.length >= LIMITES_DA_TIRAGEM.posicoes;

  const mudar = (chave: string, campo: 'nome' | 'pergunta', valor: string) => setLinhas(atual => atual.map(item => item.chave === chave ? { ...item, [campo]: valor } : item));
  const mover = (i: number, passo: -1 | 1) => setLinhas(atual => { const nova = [...atual]; [nova[i], nova[i + passo]] = [nova[i + passo], nova[i]]; return nova; });
  const partirDe = (tiragemId: string) => {
    const pronta = TIRAGENS.find(item => item.id === tiragemId);
    if (pronta) setLinhas(pronta.versoes[0].posicoes.map(posicao => linha(posicao)));
  };
  const salvar = (event: FormEvent) => {
    event.preventDefault();
    try {
      aoSalvar(montarTiragem({ nome, descricao, posicoes: linhas }, { id: inicial?.id ?? novoIdDeTiragem(), agora: new Date(), criadaEm: inicial?.criadaEm }));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para guardar a tiragem.'); }
  };

  return <form className="orac-editor" onSubmit={salvar} aria-labelledby={`${id}-titulo`}>
    <h3 id={`${id}-titulo`}>{inicial ? 'Editar a tiragem' : 'Criar uma tiragem'}</h3>
    <label className="orac-campo ds-campo"><span>Nome</span>
      <input value={nome} maxLength={LIMITES_DA_TIRAGEM.nome} onChange={event => setNome(event.target.value)} placeholder="Ex.: Fim de semana" /></label>
    <label className="orac-campo ds-campo"><span>Descrição (opcional)</span>
      <input value={descricao} maxLength={LIMITES_DA_TIRAGEM.descricao} onChange={event => setDescricao(event.target.value)} placeholder="Para que ela serve" /></label>
    {!inicial && <label className="orac-campo ds-campo"><span>Partir de uma tiragem pronta (opcional)</span>
      <Seletor rotulo="Partir de uma tiragem pronta" defaultValue="" onChange={partirDe} opcoes={[{ valor: '', rotulo: 'Começar do zero' }, ...TIRAGENS.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}

    <fieldset className="orac-editor-posicoes">
      <legend>Posições ({linhas.length} de até {LIMITES_DA_TIRAGEM.posicoes})</legend>
      <p className="orac-nota">A ordem é a ordem em que as cartas vão para a mesa. Perguntas abertas, como "o que preciso enxergar?", rendem mais que perguntas de sim ou não.</p>
      <ol>
        {linhas.map((item, i) => <li key={item.chave}>
          <div className="orac-editor-cabeca">
            <span className="orac-posicao"><span aria-hidden="true">{i + 1}</span>Posição {i + 1}</span>
            <span className="orac-editor-botoes">
              <button type="button" className="ds-elo" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir a posição ${i + 1}`}><ArrowUp size={16} aria-hidden="true" /></button>
              <button type="button" className="ds-elo" disabled={i === linhas.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer a posição ${i + 1}`}><ArrowDown size={16} aria-hidden="true" /></button>
              <button type="button" className="ds-elo" disabled={linhas.length === 1} onClick={() => setLinhas(atual => atual.filter(outra => outra.chave !== item.chave))} aria-label={`Tirar a posição ${i + 1}`}><Trash2 size={16} aria-hidden="true" /></button>
            </span>
          </div>
          <label className="orac-campo ds-campo"><span>Nome da posição</span>
            <input value={item.nome} maxLength={LIMITES_DA_TIRAGEM.nomeDaPosicao} onChange={event => mudar(item.chave, 'nome', event.target.value)} placeholder="Ex.: O que pede cuidado" /></label>
          <label className="orac-campo ds-campo"><span>Pergunta (opcional)</span>
            <textarea rows={2} value={item.pergunta} maxLength={LIMITES_DA_TIRAGEM.pergunta} onChange={event => mudar(item.chave, 'pergunta', event.target.value)} placeholder="O que preciso enxergar aqui?" /></label>
        </li>)}
      </ol>
      <button type="button" className="ds-elo" disabled={cheia} onClick={() => setLinhas(atual => [...atual, linha()])}><Plus size={16} aria-hidden="true" />Adicionar posição</button>
    </fieldset>

    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <div className="orac-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar a tiragem</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
      {aoApagar && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setConfirmar(true)}><Trash2 size={16} aria-hidden="true" />Apagar a tiragem</button>}
    </div>

    <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar esta tiragem?</AlertDialogTitle>
          <AlertDialogDescription>Ela sai da lista. As leituras já feitas com ela continuam no diário, com as posições de quando foram feitas.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={aoApagar}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </form>;
}

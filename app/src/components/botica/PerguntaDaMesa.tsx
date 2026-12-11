import { useNavigate } from 'react-router-dom';
import { useCaldeirao } from '@/components/caldeirao/useCaldeirao';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { previaDaMesa } from '@/lib/alimentacao/da-botica';
import { readBoticaSettings } from '@/lib/botica/itens';
import { useAppStore } from '@/stores/appStore';
import { useMesaStore, type PerguntaDaDose } from '@/stores/mesaStore';

/** Montada uma vez no app: a dose pode ser marcada na Botica, nos Ciclos ou no Santuário. */
export function PerguntaDaMesa() {
  const pergunta = useMesaStore(state => state.perguntas[0]);
  return pergunta ? <Pergunta key={pergunta.chave} pergunta={pergunta} /> : null;
}

function Pergunta({ pergunta }: { pergunta: PerguntaDaDose }) {
  const navegar = useNavigate();
  const user = useAppStore(state => state.user), despensa = useAppStore(state => state.pantryFoods);
  const { settings, refeicoes, metaPara } = useCaldeirao();
  const item = readBoticaSettings(user.botica).itens.find(entry => entry.id === pergunta.itemId);
  const ligacao = item?.mesa;
  const previa = ligacao ? previaDaMesa(ligacao, despensa, settings.salvas ?? []) : null;
  // O alimento arquivado ou a refeição salva apagada não geram pergunta.
  if (!item || !ligacao || !previa) return null;
  const refeicao = refeicoes.find(entry => entry.id === ligacao.refeicaoId) ?? refeicoes[0];
  const fechar = () => useMesaStore.getState().descartar(pergunta.chave);

  const lancar = () => {
    const store = useAppStore.getState();
    const destino = { dia: pergunta.dia, refeicaoId: refeicao.id, meta: metaPara(pergunta.dia), dose: pergunta.chave };
    if (ligacao.tipo === 'salva') store.addSavedMeal(ligacao.id, destino);
    else {
      const alimento = despensa.find(entry => entry.id === ligacao.id)!;
      store.addFood(destino, alimento, alimento.receita ? 'receita' : 'despensa', { quantidade: ligacao.gramas! });
    }
  };

  return <AlertDialog open onOpenChange={aberto => { if (!aberto) fechar(); }}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Lançar no Caldeirão?</AlertDialogTitle>
        <AlertDialogDescription>Você marcou {item.nome}. {previa.nome} ({previa.kcal.toLocaleString('pt-BR')} kcal) em {refeicao.nome}.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Só marcar</AlertDialogCancel>
        <Button variant="outline" onClick={() => { fechar(); navegar(`/caldeirao?dia=${pergunta.dia}&adicionar=${refeicao.id}`); }}>Foi diferente</Button>
        <AlertDialogAction onClick={lancar}>Lançar</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

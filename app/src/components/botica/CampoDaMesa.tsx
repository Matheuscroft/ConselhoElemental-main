import { useState } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { Plus } from 'lucide-react';
import { FormularioDeAlimento } from '@/components/caldeirao/FormularioDeAlimento';
import { FormularioDeReceita } from '@/components/caldeirao/FormularioDeReceita';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { Alimento } from '@/lib/alimentacao/alimentos';
import { lerAlimentacao, refeicoesDe } from '@/lib/alimentacao/dia';
import type { Rascunho } from '@/lib/botica/assistente';
import { useAppStore } from '@/stores/appStore';
import '@/pages/caldeirao.css';

/** "Ao tomar, lançar no Caldeirão": o que uma dose significa na mesa. Sem escolher nada, a dose só é marcada. */
export function CampoDaMesa({ valor, aoMudar }: { valor: Rascunho['mesa']; aoMudar: (mesa: Rascunho['mesa']) => void }) {
  const despensa = useAppStore(state => state.pantryFoods), user = useAppStore(state => state.user);
  const settings = lerAlimentacao(user.alimentacao), refeicoes = refeicoesDe(settings);
  const alimentos = despensa.filter(item => !item.arquivado || valor?.alvo === `alimento:${item.id}`);
  const salvas = settings.salvas ?? [];
  const [criando, setCriando] = useState<'alimento' | 'receita' | null>(null);
  const escolher = (alvo: string, novo?: Alimento) => {
    if (!alvo) { aoMudar(undefined); return; }
    const alimento = novo ?? despensa.find(item => alvo === `alimento:${item.id}`);
    // Receita já vem com a porção; alimento comum a pessoa informa.
    const porcao = alimento?.receita ? alimento.medidas[0]?.quantidade : undefined;
    aoMudar({
      alvo, gramas: porcao ? String(porcao).replace('.', ',') : '',
      refeicaoId: valor?.refeicaoId ?? (refeicoes.find(item => !item.principal) ?? refeicoes[0]).id,
    });
  };
  /** O que acabou de ser criado já fica escolhido. */
  const criado = (alimento: Alimento) => { setCriando(null); escolher(`alimento:${alimento.id}`, alimento); };

  return <fieldset className="botica-compostos"><legend>Caldeirão (opcional)</legend>
    {!alimentos.length && !salvas.length
      ? <p className="botica-limites">Para lançar no Caldeirão, crie o alimento ou a receita aqui mesmo.</p>
      : <label className="ds-campo"><span>Ao tomar, lançar</span><Seletor rotulo="Ao tomar, lançar" value={valor?.alvo ?? ''} onChange={escolher}
        opcoes={[{ valor: '', rotulo: 'Nada: só marcar a dose' },
          ...alimentos.map(item => ({ valor: `alimento:${item.id}`, rotulo: item.nome, detalhe: 'Alimentos e receitas' })),
          ...salvas.map(item => ({ valor: `salva:${item.id}`, rotulo: item.nome, detalhe: 'Refeições salvas' }))]} /></label>}
    <div className="botica-formatos">
      <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" onClick={() => setCriando('alimento')}><Plus size={16} aria-hidden="true" />Criar alimento</button>
      <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" onClick={() => setCriando('receita')}><Plus size={16} aria-hidden="true" />Criar receita</button>
    </div>
    {valor?.alvo.startsWith('alimento:') && <label className="ds-campo"><span>Quanto de cada vez (g ou ml)</span>
      <input inputMode="decimal" value={valor.gramas} onChange={event => aoMudar({ ...valor, gramas: event.target.value })} /></label>}
    {valor?.alvo && <>
      <label className="ds-campo"><span>Em qual refeição</span><Seletor rotulo="Em qual refeição" value={valor.refeicaoId} onChange={refeicaoId => aoMudar({ ...valor, refeicaoId })}
        opcoes={refeicoes.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <p className="botica-limites">Ao marcar a dose, o app pergunta antes de lançar.</p>
    </>}
    {criando && <Sheet open onOpenChange={aberta => { if (!aberta) setCriando(null); }}>
      {/* A folha sai da página, mas o envio do formulário dela subiria até o cadastro da Botica. */}
      <SheetContent side="bottom" className="elemental-system caldeirao caldeirao-folha botica-acima" onSubmit={event => event.stopPropagation()}>
        <SheetTitle>{criando === 'alimento' ? 'Novo alimento' : 'Nova receita'}</SheetTitle>
        <SheetDescription className="sr-only">Fica guardado na despensa do Caldeirão.</SheetDescription>
        {criando === 'alimento' ? <FormularioDeAlimento aoSalvar={criado} /> : <FormularioDeReceita aoSalvar={criado} />}
      </SheetContent>
    </Sheet>}
  </fieldset>;
}

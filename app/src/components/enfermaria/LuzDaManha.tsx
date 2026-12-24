import { Check, Sunrise, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { AVISO_DO_SOL, NOME_DA_LUZ, cicloDaLuz } from '@/lib/enfermaria/luz-da-manha';
import { foiNoDia, meioDia, type CicloLido } from '@/lib/enfermaria/regras';
import { estaLigado } from '@/lib/enfermaria/rotina-da-boca';
import { useAppStore } from '@/stores/appStore';
import { useEnfermaria } from './comum';

/** Luz da manhã (ADR-020): entra nos Ciclos num toque e se marca aqui ou lá. Não pede nem sugere minutos. */
export function LuzDaManha() {
  const { hoje } = useEnfermaria(), habit = useAppStore(state => cicloDaLuz(state.habits)), ligada = estaLigado(habit, hoje);
  const feita = !!habit && foiNoDia(habit as unknown as CicloLido, hoje), loja = () => useAppStore.getState();
  return <section className="ds-moldura enf-secao enf-luz" aria-labelledby="enf-luz">
    <h2 id="enf-luz" className="ds-titulo-ornado">{NOME_DA_LUZ}</h2>
    <p className="enf-nota">Sair um pouco ao ar livre de manhã acerta o relógio do corpo e ajuda a dormir à noite.</p>
    <p className="enf-nota" data-pontos>{AVISO_DO_SOL}</p>
    {ligada ? <>
      {feita ? <p className="enf-nota" role="status">Feito hoje.</p> : null}
      <button type="button" className="ds-botao enf-principal" data-tipo={feita ? 'secundario' : 'primario'} onClick={() => feita ? loja().uncompleteHabit(habit!.id, meioDia(hoje)) : loja().completeHabit(habit!.id, 0, meioDia(hoje))}>
        {feita ? <><Undo2 size={16} aria-hidden="true" />Desfazer</> : <><Check size={16} aria-hidden="true" />Fiz hoje</>}</button>
      <button type="button" className="ds-elo" onClick={() => { loja().desligarLuzDaManha(); toast('Saiu da rotina. O que você já fez continua valendo.'); }}>Tirar da rotina</button>
    </> : <button type="button" className="ds-botao enf-principal" data-tipo="secundario" onClick={() => { loja().ligarLuzDaManha(); toast('Está nos Ciclos.'); }}><Sunrise size={16} aria-hidden="true" />Pôr nos Ciclos</button>}
  </section>;
}

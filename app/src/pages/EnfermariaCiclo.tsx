import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AjustesDoCicloMenstrual, CiclosAnteriores, DiaDeHoje, EstadoDoCiclo, LigarCiclo, MesDoCiclo } from '@/components/enfermaria/CicloMenstrual';
import { Aviso, useLiberado } from '@/components/enfermaria/Entrada';
import { Janelas } from '@/components/enfermaria/Janelas';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { AppLayout } from '@/components/layout';
import { cicloLigado } from '@/lib/enfermaria/ciclo-menstrual';
import './enfermaria.css';

function Conteudo() {
  const { registros } = useEnfermaria(), liberado = useLiberado(), abrir = useAbrirJanela(), ligado = cicloLigado(registros);
  return <div className="elemental-system enf ciclo">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to="/enfermaria"><ArrowLeft size={16} aria-hidden="true" />Enfermaria</Link></nav>
    <header className="ds-topo-guia"><h1>Ciclo menstrual</h1><p>Seus dias, no seu ritmo.</p></header>
    {!liberado ? <Aviso sair="/enfermaria" /> : <div className="enf-painel">
      {!ligado ? <LigarCiclo /> : <>
        <EstadoDoCiclo />
        <DiaDeHoje />
        <MesDoCiclo />
        <CiclosAnteriores />
        <AjustesDoCicloMenstrual />
      </>}
      <p className="enf-nota" data-pontos>A previsão é só uma estimativa: não serve para evitar nem para planejar gravidez. Dor forte, sangramento muito maior que o seu normal ou uma mudança que preocupa: converse com quem cuida da sua saúde.</p>
      <button type="button" className="ds-elo enf-rodape" onClick={() => abrir({ tipo: 'privacidade' })}>Privacidade e dados</button>
    </div>}
  </div>;
}

/** Ciclo menstrual (ADR-037), dentro da Enfermaria. Desligado, a página só oferece ligar. O endereço não leva dado nenhum. */
export function EnfermariaCiclo() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default EnfermariaCiclo;

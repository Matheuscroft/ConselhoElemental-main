import { ArrowLeft, CalendarPlus, Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MapaDosDentes } from '@/components/enfermaria/Dentes';
import { Aviso, LinhaDeProblema, ListaAMarcar, Perguntas, useLiberado } from '@/components/enfermaria/Entrada';
import { Espelhinho, FiguraDoPlano } from '@/components/enfermaria/FiguraDoPlano';
import { Janelas } from '@/components/enfermaria/Janelas';
import { ItemDeAtendimento, Secao } from '@/components/enfermaria/Pecas';
import { SecaoDoAparelho, SecaoDosPlanos } from '@/components/enfermaria/Planos';
import { RotinaDaBoca } from '@/components/enfermaria/RotinaDaBoca';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { AppLayout } from '@/components/layout';
import { fotosDoSorrisoDe } from '@/lib/enfermaria/tipos';
import { ehDoDentista, seisMesesDepois, ultimaIdaAoDentista } from '@/lib/enfermaria/dentes';
import { aMarcar, emAberto, proximos, quando } from '@/lib/enfermaria/regras';
import { problemasDe } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import './enfermaria.css';
import './boca.css';

function Dentista() {
  const estado = useEnfermaria(), { hoje } = estado, abrir = useAbrirJanela();
  const ultima = ultimaIdaAoDentista(estado, hoje), vem = proximos(estado, hoje).filter(c => ehDoDentista(c.atendimento)), marcar = aMarcar(estado, hoje).filter(m => ehDoDentista(m.atendimento));
  const volta = ultima && seisMesesDepois(ultima), nada = !vem.length && !marcar.length;
  // A pessoa escolhe lembrar; o prazo é uma sugestão e dá para mudar em "Marcar".
  const lembrar = () => useAppStore.getState().guardarAtendimento({
    id: crypto.randomUUID(), kind: 'atendimento', tipo: 'consulta', situacao: 'a_marcar', especialidade: 'odontologia', problemas: [], prazo: volta && volta > hoje ? volta : undefined,
  });
  return <Secao titulo="Dentista" acao="Marcar dentista" aoAgir={() => abrir({ tipo: 'atendimento', especialidade: 'odontologia' })}>
    {!ultima && nada && <div className="enf-figura-vazia" aria-hidden="true"><Espelhinho /></div>}
    <p className="enf-nota enf-vazio-curto">{ultima ? `Última ida: ${quando(ultima, hoje)}.` : 'Nenhuma ida anotada. Se já foi antes, dá para anotar com “Já fui”: fica só no histórico.'}</p>
    {vem.length > 0 && <ul className="enf-lista">{vem.map(c => <ItemDeAtendimento key={c.atendimento.id} atendimento={c.atendimento} dia={c.dia} hora={c.hora} />)}</ul>}
    {marcar.length > 0 && <ListaAMarcar lista={marcar} />}
    {nada && ultima && <button type="button" className="ds-botao enf-somar" data-tipo="fantasma" onClick={lembrar}><CalendarPlus size={16} aria-hidden="true" />{volta! > hoje ? 'Lembrar de voltar em 6 meses' : 'Deixar uma volta para marcar'}</button>}
  </Secao>;
}

/** Diz quantas fotos há, sem mostrar nenhuma: quem abre a Boca para marcar a escovação pode ter alguém ao lado. */
function Fotos() {
  const { itens, hoje } = useEnfermaria(), abrir = useAbrirJanela(), dias = fotosDoSorrisoDe(itens).map(f => f.dia).sort(), total = dias.length;
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Fotos do sorriso</h2>
    <p className="enf-nota enf-vazio-curto">{total ? `${total === 1 ? 'Uma foto' : `${total} fotos`}, a mais nova de ${quando(dias[total - 1], hoje)}.` : 'Antes, durante e depois do aparelho ou de um tratamento: a mesma pose a cada vez, para comparar.'}</p>
    <button type="button" className="ds-botao enf-somar" data-tipo="secundario" onClick={() => abrir({ tipo: 'sorriso' })}><Images size={16} aria-hidden="true" />{total ? 'Ver e comparar' : 'Começar'}</button>
  </section>;
}

function Conteudo() {
  const abrir = useAbrirJanela(), { itens } = useEnfermaria(), liberado = useLiberado();
  const problemas = emAberto(problemasDe(itens).filter(p => p.local.parte === 'boca-dentes' || p.dentes?.length));
  return <div className="elemental-system enf">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to="/enfermaria"><ArrowLeft size={16} aria-hidden="true" />Enfermaria</Link></nav>
    <header className="ds-topo-guia"><h1>Boca</h1><p>Seus dentes, sua rotina e o dentista.</p></header>
    {!liberado ? <Aviso sair="/enfermaria" /> : <div className="enf-painel">
      <Perguntas so={ehDoDentista} />
      <RotinaDaBoca />
      <MapaDosDentes />
      <Secao titulo="Em aberto" acao="Novo problema" aoAgir={() => abrir({ tipo: 'problema', local: { parte: 'boca-dentes' }, especialidade: 'odontologia' })} figura={<FiguraDoPlano plano="saudavel" />} vazio={!problemas.length && 'Nada em aberto na boca. Cárie, sensibilidade, gengiva: anote quando aparecer.'}>
        <ul className="enf-lista">{problemas.map(p => <LinhaDeProblema key={p.id} problema={p} />)}</ul>
      </Secao>
      <SecaoDosPlanos />
      <SecaoDoAparelho />
      <Fotos />
      <Dentista />
      <button type="button" className="ds-elo enf-rodape" onClick={() => abrir({ tipo: 'privacidade' })}>Privacidade e dados</button>
    </div>}
  </div>;
}

/** A boca dente por dente e a rotina de todo dia (ADR-027). O endereço não leva dente nem problema. */
export function EnfermariaBoca() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default EnfermariaBoca;

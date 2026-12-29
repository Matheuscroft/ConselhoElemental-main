import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Guia, type SaidaDoGuia } from '@/components/sopro/Guia';
import { AntesDeDormir, Casa, Conhecer, DaPorta, DaPratica, DoMomento } from '@/components/sopro/Telas';
import { calarVoz, criarSons, dizer } from '@/components/sopro/sons';
import { lerDeOnde, origemDe } from '@/lib/sopro/ligacoes';
import { guardarPendente, lerPendente, type SoproPendente } from '@/lib/sopro/pendente';
import { MOMENTOS, portaDoSopro, praticaDoSopro, type PraticaDoSopro } from '@/lib/sopro/praticas';
import type { Escolhas } from '@/lib/sopro/sessao';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import '@/components/sopro/sopro.css';

/** Sopro (ADR-039): respirar, ouvir, meditar e imaginar, com guia. O que se faz aqui é uma prática do Altar: mesmo diário, mesmos pontos. */
export default function Sopro() {
  const [params] = useSearchParams(), ir = useNavigate(), veio = lerDeOnde((useLocation().state as { de?: unknown } | null)?.de), dono = useAppStore(state => state.user.id), [sons] = useState(criarSons), prova = useRef<number | undefined>(undefined);
  const [guia, setGuia] = useState<{ pratica: PraticaDoSopro; escolhas: Escolhas } | null>(null), [pendente, setPendente] = useState(() => lerPendente(dono));
  const pratica = praticaDoSopro(params.get('pratica')), porta = portaDoSopro(params.get('porta')), momento = MOMENTOS.find(item => item.id === params.get('momento')), grupo = params.get('grupo'), endereco = params.toString();
  // Trocar de tela cala o som que estava sendo provado; sair do Sopro fecha tudo.
  useEffect(() => () => { window.clearTimeout(prova.current); sons.calar(); }, [endereco, sons]);
  useEffect(() => () => { sons.fechar(); calarVoz(); }, [sons]);

  const comecar = (escolhas: Escolhas) => {
    if (!pratica) return;
    window.clearTimeout(prova.current); sons.calar();
    const som = pratica.hz ? 'nota' as const : escolhas.som;
    // O som e a voz se abrem aqui, dentro do toque: depois disso o iPhone não deixa mais.
    if (!pratica.mudo) sons.sino();
    if (som !== 'nenhum') sons.tocar(som, escolhas.hz);
    if (escolhas.voz) dizer('Acomode-se');
    setGuia({ pratica, escolhas: { ...escolhas, som } });
  };
  const provar = ({ som, hz }: Escolhas) => { window.clearTimeout(prova.current); sons.tocar(som, hz); prova.current = window.setTimeout(() => sons.calar(), 3500); };
  const mudarPendente = (novo: SoproPendente | null) => { guardarPendente(dono, novo); setPendente(novo); };
  const fechar = (saida: SaidaDoGuia) => {
    sons.calar(); calarVoz(); setGuia(null);
    if (saida === 'anotou' || saida === 'sem-anotar') mudarPendente(null);
    if (saida === 'anotou') toast('Anotado no diário do Altar.');
    // Quem veio de outro módulo volta para ele. Se fechou sem responder, fica no Sopro, onde está o convite para anotar.
    if (saida !== 'cedo') { const origem = origemDe(veio); ir(saida === 'depois' || !origem ? '/sopro' : origem.para, saida === 'depois' && origem ? { state: { de: origem } } : undefined); }
  };
  const anotar = () => { if (!pendente) return; useAppStore.getState().registrarSopro(pendente.pratica, { dia: pendente.dia, minutos: pendente.minutos }); mudarPendente(null); toast('Anotado no diário do Altar.'); };

  return <AppLayout>
    <div className="elemental-system liceu sopro" data-element="ar">
      {pratica ? <DaPratica key={pratica.id} pratica={pratica} aoComecar={comecar} aoProvar={provar} />
        : porta ? <DaPorta key={porta.id} id={porta.id} /> : momento ? <DoMomento key={momento.id} id={momento.id} /> : grupo === 'noite' ? <AntesDeDormir /> : grupo === 'conhecer' ? <Conhecer /> : <>
          <nav className="ds-trilha" aria-label="Navegação do Sopro"><Link className="ds-elo" to={veio?.para ?? areaHref('ar', 'area-respiracao')}><ArrowLeft size={16} aria-hidden="true" />{veio?.nome ?? 'Respiração'}</Link></nav>
          <header className="ds-topo-guia"><h1>Sopro</h1><p>Respirar, ouvir, meditar e imaginar.</p></header>
          <Casa pendente={pendente} aoAnotar={anotar} aoDispensar={() => mudarPendente(null)} />
        </>}
    </div>
    {guia && <Guia pratica={guia.pratica} escolhas={guia.escolhas} sons={sons} aoTerminar={(minutos, dia) => mudarPendente({ pratica: guia.pratica.id, minutos, dia, quando: Date.now() })} aoFechar={fechar} />}
  </AppLayout>;
}

import { useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { AjustesDoIdioma } from '@/components/idiomas/AjustesDoIdioma';
import { AndarAberto } from '@/components/idiomas/AndarAberto';
import { saudacaoDe } from '@/components/idiomas/Bandeira';
import { useEstudar, useEstudoDeHoje } from '@/components/idiomas/estudar';
import { HabilidadesDoIdioma } from '@/components/idiomas/HabilidadesDoIdioma';
import { JanelaDoCiclo } from '@/components/idiomas/JanelaDoCiclo';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { NivelamentoDoIdioma } from '@/components/idiomas/NivelamentoDoIdioma';
import { PalavrasDoIdioma } from '@/components/idiomas/PalavrasDoIdioma';
import { ProvasDoIdioma } from '@/components/idiomas/ProvasDoIdioma';
import { TorreDoIdioma } from '@/components/idiomas/TorreDoIdioma';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { palavrasParaRevisar } from '@/lib/idiomas/conveniencia';
import { niveisDe, type Idioma } from '@/lib/idiomas/idiomas';
import { temNivelamento } from '@/lib/idiomas/nivelamento';
import { useMapas } from '@/lib/idiomas/useMapas';
import { useAppStore } from '@/stores/appStore';
import '@/styles/folha-de-ajustes.css';
import './idiomas.css';

type Aba = 'torre' | 'palavras' | 'nivel';

/** A página de um idioma: a torre, as palavras e o nível; um andar aberto toma o lugar da página. Os ajustes ficam na engrenagem. */
export function IdiomaDetalhe() {
  const { idiomaId } = useParams<{ idiomaId: string }>(), idioma = useAppStore(state => state.idiomas.find(item => item.id === idiomaId)), mapaPronto = useMapas([idioma?.codigo ?? null]);
  // Preenchido junto com a remoção: o redirecionamento leva o aviso para a lista.
  const [saiu, setSaiu] = useState('');
  if (!idioma) return <Navigate to="/idiomas" replace state={{ aviso: saiu }} />;
  if (!mapaPronto) return <p className="p-8 text-white" data-abertura-espera="">Preparando a torre…</p>;
  return <AppLayout><Pagina key={idioma.id} idioma={idioma} aoRemover={setSaiu} /></AppLayout>;
}

function Pagina({ idioma, aoRemover }: { idioma: Idioma; aoRemover: (aviso: string) => void }) {
  const base = useId(), [busca, setBusca] = useSearchParams(), { sequencia } = useEstudoDeHoje(), estudar = useEstudar();
  const [ajustes, setAjustes] = useState(false), [editando, setEditando] = useState(false), [planejando, setPlanejando] = useState(false), [removendo, setRemovendo] = useState(false);
  const pedida = busca.get('aba'), aba: Aba = pedida === 'palavras' || pedida === 'nivel' ? pedida : 'torre', andar = busca.get('andar'), nivel = andar && niveisDe(idioma).includes(andar) ? andar : null;
  const noCiclo = sequencia.some(item => item.id === idioma.id), saudacao = saudacaoDe(idioma.codigo), vencidas = palavrasParaRevisar(idioma, dailyDateKey(new Date())).length;
  const abas = [{ id: 'torre' as const, rotulo: 'Torre' }, { id: 'palavras' as const, rotulo: vencidas ? `Palavras · ${vencidas}` : 'Palavras' }, { id: 'nivel' as const, rotulo: 'Nível' }];
  // Entrar e sair de um andar recomeça do alto; o voltar do aparelho fecha o andar.
  const antes = useRef(nivel);
  useEffect(() => { if (antes.current !== nivel) { antes.current = nivel; window.scrollTo({ top: 0 }); } }, [nivel]);
  const irAoAndar = (qual: string | null) => setBusca(qual ? { andar: qual } : {}, { replace: !!nivel && !!qual });
  const comecar = (topicoId?: string) => { if (!estudar(idioma, topicoId)) setPlanejando(true); };

  return <>
    <div className="elemental-system idiomas">
      {nivel ? <AndarAberto key={nivel} idioma={idioma} nivel={nivel} aoIr={irAoAndar} aoEstudar={comecar} /> : <>
        <nav className="ds-trilha" aria-label="Navegação de Idiomas"><Link className="ds-elo" to="/idiomas"><ArrowLeft size={16} aria-hidden="true" />Idiomas</Link>
          <button type="button" className="idi-engrenagem" aria-label={`Ajustes de ${idioma.nome}`} onClick={() => setAjustes(true)}><Settings2 size={20} aria-hidden="true" /></button></nav>
        <header className="ds-topo-guia idi-topo"><h1>{idioma.nome}</h1>{saudacao ? <p lang={idioma.codigo ?? undefined}>{saudacao.ola}</p> : idioma.motivo && <p>{idioma.motivo}</p>}</header>
        <Abas base={base} rotulo={`Seções de ${idioma.nome}`} abas={abas} ativa={aba} aoMudar={qual => setBusca(qual === 'torre' ? {} : { aba: qual }, { replace: true })} />
        <div role="tabpanel" aria-labelledby={`${base}-aba-${aba}`} className="idi-painel" key={aba}>
          {aba === 'torre' && <TorreDoIdioma idioma={idioma} aoAbrir={irAoAndar} aoEstudar={comecar} aoMontarCiclo={() => setPlanejando(true)} />}
          {aba === 'palavras' && <PalavrasDoIdioma idioma={idioma} abrirRevisao={busca.has('rever')} />}
          {aba === 'nivel' && <>{temNivelamento(idioma.codigo) && <NivelamentoDoIdioma idioma={idioma} />}<HabilidadesDoIdioma idioma={idioma} /><ProvasDoIdioma idioma={idioma} /></>}
        </div></>}
    </div>

    <AjustesDoIdioma idioma={idioma} aberta={ajustes} aoFechar={() => setAjustes(false)} aoEditar={() => { setAjustes(false); setEditando(true); }} aoEditarCiclo={() => { setAjustes(false); setPlanejando(true); }} aoRemover={() => { setAjustes(false); setRemovendo(true); }} />
    <JanelaDoIdioma aberta={editando} idioma={idioma} aoFechar={() => setEditando(false)} aoSalvar={salvo => { setEditando(false); toast(`${salvo.nome} atualizado.`); }} />
    <JanelaDoCiclo aberta={planejando} selecionados={noCiclo ? sequencia.map(item => item.id) : [...sequencia.map(item => item.id), idioma.id]} aoFechar={() => setPlanejando(false)} aoSalvar={() => { setPlanejando(false); toast('O ciclo de estudo está salvo.'); }} />

    <AlertDialog open={removendo} onOpenChange={setRemovendo}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {idioma.nome}?</AlertDialogTitle>
          <AlertDialogDescription>A torre, as palavras, as provas e os tópicos que você criou saem junto. As sessões feitas e os pontos ficam. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => { aoRemover(`${idioma.nome} saiu da lista.`); useAppStore.getState().removeIdioma(idioma.id); }}>Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}

export default IdiomaDetalhe;

import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MoreHorizontal, PencilLine, Plus, Settings2, Trash2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { useAvisosDoAparelho } from '@/components/botica/useAvisosDoAparelho';
import { AguaDoHumor } from '@/components/mare/AguaDoHumor';
import { AjustesDaMare } from '@/components/mare/AjustesDaMare';
import { CalendarioDaMare } from '@/components/mare/CalendarioDaMare';
import { DiasDaMare } from '@/components/mare/DiasDaMare';
import { PadroesDaMare } from '@/components/mare/PadroesDaMare';
import { RegistroDeMare } from '@/components/mare/RegistroDeMare';
import { Abas } from '@/components/ui/Abas';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CHAVE_DO_APOIO, DIAS_PARA_APOIO, mostrarApoio } from '@/lib/mare/apoio';
import { energiaPorExtenso } from '@/lib/mare/leituras';
import { energiaDoDia } from '@/lib/mare/padroes';
import { AREA_EMOCOES, EMOCOES, MOTIVOS, chaveDoDia, dataDaChave, degrauDe, registrosDoDia, valorDoDia, type RegistroMare } from '@/lib/mare/registros';
import { gravarHoraDaMare, lerHoraDaMare } from '@/lib/push/mare';
import { mareNosCiclos } from '@/stores/app/mare';
import { useAppStore } from '@/stores/appStore';
import './repouso.css';
import '@/styles/folha-de-ajustes.css';
import './mare.css';

type Aba = 'dia' | 'calendario' | 'padroes';
const ABAS = [{ id: 'dia', rotulo: 'Dia' }, { id: 'calendario', rotulo: 'Calendário' }, { id: 'padroes', rotulo: 'Padrões' }] as const;
/** O tempo do "Desfazer" depois de apagar: só depois dele o registro sai de verdade. */
const PARA_DESFAZER = 6000;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const nomes = (ids: readonly string[], catalogo: ReadonlyArray<{ id: string; nome: string }>) => ids.map(id => catalogo.find(item => item.id === id)?.nome ?? id).join(', ');

/** O módulo Maré (ADR-007): humor e emoções. O dia em flor, o calendário e os padrões; registrar abre em tela cheia. */
export function Mare() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const todos = useAppStore(state => state.mares), habits = useAppStore(state => state.habits);
  const { removeMare, removeAllMares, putMareInCycles, takeMareOutOfCycles } = useAppStore.getState();
  const hoje = chaveDoDia(new Date());
  const pedido = params.get('dia'), selecionado = pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) && pedido <= hoje ? pedido : hoje;
  const aba: Aba = ABAS.find(item => item.id === params.get('aba'))?.id ?? 'dia';
  const [registrando, setRegistrando] = useState(params.get('registrar') === '1'), [editando, setEditando] = useState<RegistroMare | undefined>();
  const [ajustes, setAjustes] = useState(false), [apagarTudo, setApagarTudo] = useState(false);
  const [lembrete, setLembrete] = useState(() => lerHoraDaMare()), avisos = useAvisosDoAparelho({ mare: lembrete });
  const [dispensadoEm, setDispensadoEm] = useState<string | null>(() => { try { return localStorage.getItem(CHAVE_DO_APOIO); } catch { return null; } });

  // Apagar espera o "Desfazer": o registro some da tela na hora e só sai da loja quando o aviso acaba ou a tela fecha.
  const [saindo, setSaindo] = useState<readonly string[]>([]), espera = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const apagarDeVez = (qual: string) => { clearTimeout(espera.current.get(qual)); espera.current.delete(qual); removeMare(qual); setSaindo(atual => atual.filter(item => item !== qual)); };
  const apagar = (registro: RegistroMare) => {
    setSaindo(atual => [...atual, registro.id]);
    espera.current.set(registro.id, setTimeout(() => apagarDeVez(registro.id), PARA_DESFAZER));
    toast('Registro apagado.', { duration: PARA_DESFAZER, action: { label: 'Desfazer', onClick: () => {
      clearTimeout(espera.current.get(registro.id)); espera.current.delete(registro.id); setSaindo(atual => atual.filter(item => item !== registro.id)); } } });
  };
  useEffect(() => { const fila = espera.current; return () => { for (const [qual, relogio] of fila) { clearTimeout(relogio); useAppStore.getState().removeMare(qual); } fila.clear(); }; }, []);

  const mares = saindo.length ? todos.filter(item => !saindo.includes(item.id)) : todos;
  const apoio = mostrarApoio(mares, hoje, dispensadoEm), ciclo = mareNosCiclos(habits);
  const doDia = registrosDoDia(mares, selecionado), valor = valorDoDia(mares, selecionado);

  const irPara = (dia: string, nova: Aba = 'dia') => setParams({ ...(dia === hoje ? {} : { dia }), ...(nova === 'dia' ? {} : { aba: nova }) }, { replace: true });
  const abrirDia = (dia: string) => { irPara(dia); window.scrollTo({ top: 0 }); };
  const fechar = () => { setRegistrando(false); setEditando(undefined); if (params.get('registrar')) irPara(selecionado, aba); };
  const aberto = registrando || !!editando;

  return <AppLayout>
    <div className="elemental-system mare">
      <nav aria-label="Navegação da Maré" className="ds-trilha mare-trilha">
        <Link className="ds-elo" to={areaHref('agua', AREA_EMOCOES)}><ArrowLeft size={16} aria-hidden="true" />Emoções &amp; Saúde Mental</Link>
        <button type="button" className="repouso-engrenagem" aria-label="Ajustes da Maré" onClick={() => setAjustes(true)}><Settings2 size={20} aria-hidden="true" /></button>
      </nav>
      <header className="ds-topo-guia"><h1>Maré</h1><p>Seus sentimentos, dia a dia.</p></header>
      <Abas base={id} rotulo="Seções da Maré" ativa={aba} aoMudar={nova => irPara(selecionado, nova)} abas={ABAS} />

      {aba === 'dia' && <div role="tabpanel" aria-labelledby={`${id}-aba-dia`}>
        <DiasDaMare registros={mares} hoje={hoje} selecionado={selecionado} pausada={aberto} energia={energiaDoDia(mares, selecionado)} aoEscolher={dia => irPara(dia)} aoTocar={() => setRegistrando(true)} />
        <div className="mare-resumo" key={`${selecionado}-${valor}`}>
          <p className="mare-degrau"><strong>{valor === null ? (selecionado === hoje ? 'Como você está?' : 'Sem registro') : degrauDe(valor).nome}</strong></p>
          <p className="mare-dica">{valor === null ? (selecionado === hoje ? 'Um gesto já basta.' : 'Dá para registrar este dia agora.') : doDia.length > 1 ? `Pela média de ${doDia.length} registros` : nomes(doDia[0]?.emocoes ?? [], EMOCOES) || 'O humor do dia'}</p>
          <button type="button" className="ds-botao" data-tipo={valor === null ? 'primario' : 'secundario'} data-element="agua" onClick={() => setRegistrando(true)}><Plus size={16} aria-hidden="true" />{valor === null ? 'Registrar' : 'Outro registro'}</button>
          {selecionado !== hoje && <button type="button" className="ds-elo" onClick={() => irPara(hoje)}>Ir para hoje</button>}
        </div>

        {doDia.length > 0 && <section className="ds-moldura mare-registros-moldura" aria-labelledby={`${id}-registros`}>
          <h2 id={`${id}-registros`} className="ds-titulo-ornado">Registros do dia</h2>
          <ul className="mare-registros">{doDia.map(registro => <li key={registro.id}>
          <AguaDoHumor valor={registro.valor} tamanho={52} titulo="" />
          <div><p><strong>{degrauDe(registro.valor).nome}</strong><small>{registro.tipo === 'dia' && registro.dia !== hoje && hora(registro.registradoEm) === '12:00' ? 'depois' : hora(registro.registradoEm)}</small></p>
            {registro.emocoes.length > 0 && <p>{nomes(registro.emocoes, EMOCOES)}</p>}
            {(registro.motivos.length > 0 || registro.energia !== null && registro.energia !== undefined) && <p className="mare-motivos">{nomes(registro.motivos, MOTIVOS)}
              {registro.energia !== null && registro.energia !== undefined && <span><Zap size={14} aria-hidden="true" />{energiaPorExtenso(registro.energia)}</span>}</p>}
            {registro.nota && <p className="mare-nota-lida">{registro.nota}</p>}</div>
          <DropdownMenu><DropdownMenuTrigger className="mare-redondo" data-quieto="" aria-label={`Opções do registro de ${degrauDe(registro.valor).nome}`}><MoreHorizontal size={20} aria-hidden="true" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="mare-menu"><DropdownMenuItem onSelect={() => setEditando(registro)}><PencilLine aria-hidden="true" />Editar</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => apagar(registro)}><Trash2 aria-hidden="true" />Apagar</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        </li>)}</ul></section>}

        {apoio && <aside className="mare-apoio" aria-label="Um cuidado">
          <p><strong>Tem sido um período difícil.</strong> Os últimos {DIAS_PARA_APOIO} dias ou mais foram pesados. Conversar com alguém pode ajudar, e você não precisa passar por isso sozinho.</p>
          <p>O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a> ou pelo chat em <a href="https://cvv.org.br" target="_blank" rel="noreferrer">cvv.org.br</a>. Em risco imediato, ligue 192 (SAMU).</p>
          <button type="button" className="ds-elo" onClick={() => { try { localStorage.setItem(CHAVE_DO_APOIO, hoje); } catch { /* sem armazenamento: o cartão só some nesta visita */ } setDispensadoEm(hoje); }}>Agora não</button>
        </aside>}
      </div>}
      {aba === 'calendario' && <div role="tabpanel" aria-labelledby={`${id}-aba-calendario`}><CalendarioDaMare registros={mares} selecionado={selecionado} aoEscolher={abrirDia} /></div>}
      {aba === 'padroes' && <div role="tabpanel" aria-labelledby={`${id}-aba-padroes`}><PadroesDaMare registros={mares} aoAbrir={abrirDia} aoRegistrar={() => { irPara(hoje); setRegistrando(true); }} /></div>}

      {aberto && <RegistroDeMare dia={dataDaChave(editando?.dia ?? selecionado)} editando={editando} aoFechar={fechar} />}
      {/* Sempre montado: desligar o lembrete ou registrar também precisa chegar ao servidor; remonta ao fechar os ajustes para reler se os avisos foram ligados. */}
      <AvisosDePush key={String(ajustes)} avisos={avisos} oculto aoAvisar={texto => toast(texto)} />
      <AjustesDaMare aberta={ajustes} aoFechar={() => setAjustes(false)} registros={mares} hoje={hoje} noCiclo={!!ciclo}
        lembrete={lembrete} aoMudarLembrete={hora => { gravarHoraDaMare(hora); setLembrete(hora); }} avisos={avisos} aoAvisar={texto => toast(texto)} aoApagarTudo={() => setApagarTudo(true)}
        aoMudarCiclo={() => { if (ciclo) takeMareOutOfCycles(); else putMareInCycles(); }} />
    </div>

    <AlertDialog open={apagarTudo} onOpenChange={setApagarTudo}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Apagar todos os registros da Maré?</AlertDialogTitle>
          <AlertDialogDescription>Todos os registros de humor, emoções, motivos e notas saem deste aparelho e da sua conta, e os pontos desses dias saem junto. Não dá para desfazer.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => { removeAllMares(); setAjustes(false); toast('Todos os registros foram apagados.'); }}>Apagar</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Mare;

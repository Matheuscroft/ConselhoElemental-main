import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import { Digitos } from '@/components/foco/Digitos';
import { useGiro } from '@/components/foco/PecaViva';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { formatTime } from '@/constants';
import { horaDoFim } from '@/lib/foco/ampulheta';
import { luzDoComodo, minutosDaUltima, tipoDoComodo } from '@/lib/morada/casa';
import { MINUTOS_POR_ITEM, pontosDaFaxina } from '@/lib/morada/pontos';
import { diaDeLista } from '@/lib/morada/registros';
import { MINUTOS_DA_RAPIDA, itensDaFaxina, type ItemGuardado } from '@/lib/morada/ritmo';
import type { ItemDaLista, Lista } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { Cena } from './Cena';
import { listasDaAtiva, pausarOuVoltar, useDecorridos, type Ativa } from './faxina-ativa';
import { LampiaoVivo } from './LampiaoVivo';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';
import '@/components/liceu/carteirinha.css';
import './casa-viva.css';

/** O que ficou de uma faxina encerrada, para o resumo e para reabrir de onde parou. */
export interface Resumo { titulo: string; listas: Lista[]; faxinaIds: string[]; itens: number; minutos: number; pontos: number; travados: number; faltaram: string[]; antes: Ativa }

/** Sem uma faxina anterior para comparar, uma vela dura isto e outra é acesa. */
const VELA_LIVRE = 1800;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const pontosDoDia = (listas: readonly Lista[], dia: string) => listas.reduce((soma, lista) => soma + (diaDeLista(useAppStore.getState().moradaRegistros, lista, dia)?.pontos ?? 0), 0);

/** A janela da faxina: em andamento ou, depois de encerrar, o resumo. Fechar só guarda a faxina; quem apaga é "Descartar". */
export function EmCurso({ ativa, resumo, listas, aoMudar, aoGuardar, aoEncerrar, aoReabrir }: {
  ativa: Ativa | null; resumo: Resumo | null; listas: Lista[]; aoMudar: (ativa: Ativa | null) => void; aoGuardar: () => void; aoEncerrar: (resumo: Resumo) => void; aoReabrir: (resumo: Resumo) => void;
}) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoGuardar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva morada ds-folha mv-janela" data-resumo={resumo ? '' : undefined}>
      {resumo ? <NoFim resumo={resumo} aoFechar={aoGuardar} aoReabrir={() => aoReabrir(resumo)} />
        : ativa && <NaFaxina ativa={ativa} listas={listas} aoMudar={aoMudar} aoEncerrar={aoEncerrar} />}
    </DialogContent>
  </Dialog>;
}

function Cenas({ listas, marcados }: { listas: Lista[]; marcados: readonly string[] }) {
  const registros = useAppStore(state => state.moradaRegistros), hoje = dailyDateKey(new Date());
  return <div className="mv-cenas" aria-hidden="true">{listas.slice(0, 3).map(lista => <Cena key={lista.id} tipo={tipoDoComodo(lista)} luz={luzDoComodo(lista, registros, hoje, marcados)} />)}</div>;
}

function NaFaxina({ ativa, listas, aoMudar, aoEncerrar }: { ativa: Ativa; listas: Lista[]; aoMudar: (ativa: Ativa | null) => void; aoEncerrar: (resumo: Resumo) => void }) {
  const registros = useAppStore(state => state.moradaRegistros), hoje = dailyDateKey(new Date());
  const [mostrarTudo, setMostrarTudo] = useState(false), [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const envolvidas = useMemo(() => listasDaAtiva(ativa, listas), [ativa, listas]);
  const grupos = useMemo<{ lista: Lista; itens: ItemDaLista[]; guardados: ItemGuardado[] }[]>(() => envolvidas.map(lista => {
    if (!ativa.rapida) return { lista, ...itensDaFaxina(lista, registros, hoje) };
    const pedidos = ativa.rapida.filter(par => par.listaId === lista.id).map(par => par.itemId);
    return { lista, itens: lista.itens.filter(item => pedidos.includes(item.id)), guardados: [] };
  }), [envolvidas, ativa.rapida, registros, hoje]);
  const guardados = grupos.flatMap(grupo => grupo.guardados), cronometrada = ativa.inicio !== null;
  const segundos = useDecorridos(ativa), minutos = cronometrada ? Math.max(1, Math.round(segundos / 60)) : 0;
  // Um item já marcado continua à vista, mesmo que tenha vindo dos guardados.
  const visiveis = grupos.map(grupo => ({ lista: grupo.lista, itens: [...grupo.itens, ...grupo.guardados.filter(guardado => mostrarTudo || ativa.marcados.includes(guardado.item.id)).map(guardado => guardado.item)] }));
  const total = visiveis.reduce((soma, grupo) => soma + grupo.itens.length, 0), feitos = ativa.marcados.length;
  const titulo = ativa.rapida ? 'Faxina rápida' : envolvidas[0].titulo;
  const previa = ativa.rapida ? null : pontosDaFaxina(feitos, minutos, envolvidas[0].esforco);
  const alternar = (id: string) => { setErro(''); aoMudar({ ...ativa, marcados: ativa.marcados.includes(id) ? ativa.marcados.filter(outro => outro !== id) : [...ativa.marcados, id] }); };

  const encerrar = () => {
    const antes = pontosDoDia(envolvidas, hoje);
    let faxinaIds: string[] = [];
    const falha = tentar(() => {
      const loja = useAppStore.getState();
      faxinaIds = ativa.rapida
        ? loja.registrarFaxinaRapida({ dia: hoje, minutos, marcados: ativa.rapida.filter(par => ativa.marcados.includes(par.itemId)) }).map(faxina => faxina.id)
        : [loja.registrarFaxina(envolvidas[0].id, { dia: hoje, minutos, marcados: ativa.marcados }).id];
    });
    if (falha) return setErro(falha);
    aoEncerrar({
      titulo, listas: envolvidas, faxinaIds, itens: feitos, minutos, pontos: Math.max(0, pontosDoDia(envolvidas, hoje) - antes), travados: cronometrada ? Math.max(0, feitos - Math.floor(minutos / MINUTOS_POR_ITEM)) : 0,
      faltaram: visiveis.flatMap(grupo => grupo.itens).filter(item => !ativa.marcados.includes(item.id)).map(item => item.titulo), antes: ativa,
    });
  };
  const descartar = () => {
    if (!feitos && segundos < 60) return aoMudar(null);
    pedir({ titulo: 'Descartar esta faxina?', texto: `${feitos ? `${plural(feitos, 'item marcado', 'itens marcados')}${cronometrada ? ` e ${relogio(segundos)} de cronômetro` : ''}` : `${relogio(segundos)} de cronômetro`} se perdem. Para guardar e voltar depois, é só fechar a janela.`, acao: 'Descartar', aoConfirmar: () => aoMudar(null) });
  };

  return <>
    {cronometrada
      ? <Lampiao ativa={ativa} listas={envolvidas} titulo={titulo} segundos={segundos} feito={total ? feitos / total : 0} minutosPrevistos={ativa.rapida ? MINUTOS_DA_RAPIDA : minutosDaUltima(envolvidas[0].id, registros)} aoAlternar={() => aoMudar(pausarOuVoltar(ativa))} />
      : <><Cenas listas={envolvidas} marcados={ativa.marcados} /><DialogHeader><DialogTitle>{titulo}</DialogTitle><DialogDescription>Marque o que fez. Sem cronômetro, só os itens pagam.</DialogDescription></DialogHeader></>}
    <div className="mv-progresso">
      <span aria-hidden="true"><i style={{ inlineSize: `${total ? feitos / total * 100 : 0}%` }} /></span>
      <p aria-live="polite">{feitos} de {total}{previa && previa.total > 0 ? `, cerca de ${plural(Math.round(previa.total), 'ponto', 'pontos')}` : ''}</p>
    </div>
    {visiveis.map(({ lista, itens }) => <section key={lista.id} aria-label={lista.titulo}>
      {ativa.rapida && <h3 className="mv-grupo">{lista.comodo ?? lista.titulo}</h3>}
      <ul className="mv-itens">{itens.map(item => <li key={item.id}><label className="mv-item">
        <input type="checkbox" checked={ativa.marcados.includes(item.id)} onChange={() => alternar(item.id)} /><i aria-hidden="true"><Check size={18} strokeWidth={3} /></i><span>{item.titulo}</span>
      </label></li>)}</ul>
    </section>)}
    {guardados.length > 0 && <div className="mv-guardados">
      <button type="button" className="ds-elo" aria-expanded={mostrarTudo} onClick={() => setMostrarTudo(!mostrarTudo)}>{mostrarTudo ? 'Esconder os que podem esperar' : `Ver ${plural(guardados.length, 'item que pode esperar', 'itens que podem esperar')}`}</button>
      {mostrarTudo && <small>{guardados.map(guardado => `${guardado.item.titulo}: ${guardado.texto.toLowerCase()}`).join('. ')}.</small>}
    </div>}
    {previa && cronometrada && previa.pagos < previa.marcados && <p className="liceu-nota">Com cronômetro, paga até 1 item a cada {MINUTOS_POR_ITEM} minutos.</p>}
    <div className="ds-folha-pe liceu-pe">
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={descartar}><Trash2 size={16} aria-hidden="true" />Descartar</button>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={encerrar} disabled={!feitos}><Check size={18} aria-hidden="true" />Encerrar</button>
    </div>
    {confirmacao}
  </>;
}

/** O lampião no cômodo: a vela é o tempo, a chama é o que já foi feito. O relógio e a pausa ficam presos no alto enquanto a lista rola. */
function Lampiao({ ativa, listas, titulo, segundos, feito, minutosPrevistos, aoAlternar }: {
  ativa: Ativa; listas: Lista[]; titulo: string; segundos: number; feito: number; minutosPrevistos?: number; aoAlternar: () => void;
}) {
  const palco = useRef<HTMLDivElement>(null), correndo = ativa.pausadaEm === undefined, previsto = minutosPrevistos ? minutosPrevistos * 60 : undefined;
  const [rajada, setRajada] = useState({ n: 0, forca: 1 }), marcados = ativa.marcados.length, [vistos, setVistos] = useState(marcados);
  const estourar = (forca: number) => setRajada(anterior => ({ n: anterior.n + 1, forca }));
  // Cada item marcado atiça a chama; desmarcar não faz festa.
  if (marcados !== vistos) { setVistos(marcados); if (marcados > vistos) estourar(.9); }
  useTelaAcesa(correndo);
  const { giro, maos } = useGiro(() => estourar(.6)), [acabouDeComecar] = useState(segundos <= 4);
  const fracao = previsto ? Math.min(1, segundos / previsto) : segundos % VELA_LIVRE / VELA_LIVRE, passou = !!previsto && segundos >= previsto;
  const referencia = ativa.rapida ? `De ${minutosPrevistos} min` : `Da última vez, ${minutosPrevistos} min`;
  const legenda = !correndo ? 'Em pausa' : !previsto ? 'Sem pressa' : passou ? `${referencia}\u00a0· +${formatTime(segundos - previsto)}` : `${referencia}\u00a0· até ${horaDoFim(segundos, previsto, new Date())}`;
  return <>
    <div className="mv-palco" data-parado={!correndo || undefined} style={{ '--mv-feito': feito } as CSSProperties}>
      <Cenas listas={listas} marcados={ativa.marcados} />
      <div className="mv-lampiao"><LampiaoVivo elemento="terra" fracao={fracao} correndo={correndo} cumprido={passou} forca={feito} palco={palco} giro={giro} rajada={rajada} viradas={previsto ? 0 : Math.floor(segundos / VELA_LIVRE)} entraVirando={acabouDeComecar} /></div>
      <div ref={palco} className="mv-lugar"><button type="button" tabIndex={-1} aria-label="Mexer no lampião" {...maos} /></div>
      <DialogHeader><DialogTitle>{titulo}</DialogTitle><DialogDescription className="sr-only">Marque o que fizer. Fechar guarda a faxina, e o tempo continua até você pausar.</DialogDescription></DialogHeader>
    </div>
    <div className="mv-tempo">
      <div><p className="mv-digitos" role="timer" aria-label={`Tempo de faxina: ${formatTime(segundos)}`} aria-live="off"><Digitos time={formatTime(segundos)} /></p><small>{legenda}</small></div>
      <button type="button" className="mv-pausar" data-parado={!correndo || undefined} onClick={aoAlternar} aria-label={correndo ? 'Pausar a faxina' : 'Continuar a faxina'}>{correndo ? <Pause size={24} fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play size={24} fill="currentColor" strokeWidth={0} aria-hidden="true" />}</button>
    </div>
  </>;
}

function NoFim({ resumo, aoFechar, aoReabrir }: { resumo: Resumo; aoFechar: () => void; aoReabrir: () => void }) {
  const pontos = Math.round(resumo.pontos * 10) / 10;
  return <>
    <Cenas listas={resumo.listas} marcados={[]} />
    <DialogHeader>
      <DialogTitle>Faxina encerrada</DialogTitle>
      <DialogDescription>{resumo.titulo}</DialogDescription>
    </DialogHeader>
    <dl className="mv-numeros">
      {resumo.minutos > 0 && <div><dd>{resumo.minutos}</dd><dt>{resumo.minutos === 1 ? 'minuto' : 'minutos'}</dt></div>}
      <div><dd>{resumo.itens}</dd><dt>{resumo.itens === 1 ? 'item feito' : 'itens feitos'}</dt></div>
      <div><dd>{pontos.toLocaleString('pt-BR')}</dd><dt>{pontos === 1 ? 'ponto de Terra' : 'pontos de Terra'}</dt></div>
    </dl>
    {resumo.travados > 0 && <p className="liceu-nota">Com cronômetro, paga até 1 item a cada {MINUTOS_POR_ITEM} minutos.</p>}
    <p className="mv-faltaram">{resumo.faltaram.length ? <><strong>Fica para a próxima</strong>{resumo.faltaram.join(', ')}</> : <strong>Tudo feito desta vez.</strong>}</p>
    <div className="ds-folha-pe liceu-pe">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoReabrir}><RotateCcw size={16} aria-hidden="true" />Reabrir</button>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Concluir</button>
    </div>
  </>;
}

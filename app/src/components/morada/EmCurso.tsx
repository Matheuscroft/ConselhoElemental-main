import { useMemo, useState } from 'react';
import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import { tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { luzDoComodo, tipoDoComodo } from '@/lib/morada/casa';
import { MINUTOS_POR_ITEM, pontosDaFaxina } from '@/lib/morada/pontos';
import { diaDeLista } from '@/lib/morada/registros';
import { itensDaFaxina, type ItemGuardado } from '@/lib/morada/ritmo';
import type { ItemDaLista, Lista } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { Cena } from './Cena';
import { listasDaAtiva, useDecorridos, type Ativa } from './faxina-ativa';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';
import '@/components/liceu/carteirinha.css';
import './casa-viva.css';

/** O que ficou de uma faxina encerrada, para o resumo e para reabrir de onde parou. */
export interface Resumo { titulo: string; listas: Lista[]; faxinaIds: string[]; itens: number; minutos: number; pontos: number; travados: number; faltaram: string[]; antes: Ativa }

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
  const segundos = useDecorridos(ativa.inicio), minutos = cronometrada ? Math.max(1, Math.round(segundos / 60)) : 0;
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
    <Cenas listas={envolvidas} marcados={ativa.marcados} />
    <DialogHeader>
      <DialogTitle>{titulo}</DialogTitle>
      <DialogDescription>{cronometrada ? 'Marque o que fizer. Fechar guarda a faxina, e o tempo continua.' : 'Marque o que fez. Sem cronômetro, só os itens pagam.'}</DialogDescription>
    </DialogHeader>
    {cronometrada && <p className="mv-relogio" role="timer" aria-live="off">{relogio(segundos)}</p>}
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

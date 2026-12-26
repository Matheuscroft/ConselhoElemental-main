import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNaTela } from '@/components/foco/na-tela';
import { ChevronDown, Pencil, Play, Timer } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import { dataCurta, DIAS } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { COMODOS, dicaDoComodo, itensEmDia, luzDoComodo, tipoDoComodo, type TipoDeComodo } from '@/lib/morada/casa';
import { diasDesdeAFaxina } from '@/lib/morada/registros';
import { MINUTOS_DA_RAPIDA, montarRapida } from '@/lib/morada/ritmo';
import type { Lista, RegistroDeFaxina, RitmoDaLista } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { CasaViva } from './CasaViva';
import { EmCurso, type Resumo } from './EmCurso';
import { guardarAtiva, lerAtiva, listasDaAtiva, useAtiva, useDecorridos, type Ativa } from './faxina-ativa';
import { FormularioDaLista } from './FormularioDaLista';
import { EscreverNaLista } from '@/components/listas/PorNaLista';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const resumoDoRitmo = (ritmo: RitmoDaLista | undefined) =>
  !ritmo ? 'Sem ritmo fixo' : ritmo.tipo === 'cada' ? `A cada ${ritmo.cadaDias} dias` : `Toda ${ritmo.dias.map(dia => DIAS[dia].toLowerCase()).join(', ')}`;
const quandoFoi = (dias: number | null) => dias === null ? 'Ainda sem faxina' : dias === 0 ? 'Limpo hoje' : dias === 1 ? 'Limpo ontem' : `Há ${dias} dias`;

/** A aba Faxina: a casa viva, o cartão do cômodo escolhido, a faxina rápida e a faxina em andamento. `aAbrir` muda a cada toque na barra de foco. */
export function Faxina({ aberta, comodoPedido, aAbrir, aoFechar }: { aberta?: string; comodoPedido?: TipoDeComodo; aAbrir?: string; aoFechar?: () => void }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros);
  const listas = useMemo(() => itens.filter((item): item is Lista => item.kind === 'lista' && !item.arquivado), [itens]);
  // Vindo de um recado ("Começar faxina"): abre a lista pedida com o cronômetro, se não houver faxina em andamento.
  useState(() => {
    const guardada = lerAtiva(), pedida = aberta ? listas.find(lista => lista.id === aberta) : undefined;
    if ((guardada && listasDaAtiva(guardada, listas).length) || !pedida) return;
    guardarAtiva({ listaId: pedida.id, inicio: Date.now(), marcados: [] });
  });
  const salva = useAtiva();
  // Uma faxina cuja lista foi tirada não segura as outras.
  const ativa = salva && listasDaAtiva(salva, listas).length ? salva : null;
  const [janela, setJanela] = useState(!!aberta || !!aAbrir), [vista, setVista] = useState(aAbrir), [resumo, setResumo] = useState<Resumo | null>(null);
  const [editando, setEditando] = useState<{ lista: Lista | null; comodo?: TipoDeComodo } | null>(() => comodoPedido && !listas.some(lista => tipoDoComodo(lista) === comodoPedido) ? { lista: null, comodo: comodoPedido } : null);
  const [tocado, setTocado] = useState<string | null>(() => aberta ?? listas.find(lista => tipoDoComodo(lista) === comodoPedido)?.id ?? null);
  if (aAbrir !== vista) { setVista(aAbrir); if (aAbrir) setJanela(true); }
  useNaTela(janela && ativa ? 'faxina' : null);
  const hoje = dailyDateKey(new Date());
  const alterar = (proxima: Ativa | null) => { guardarAtiva(proxima); if (!proxima) { setJanela(false); aoFechar?.(); } };
  const abrir = (nova: Ativa) => { alterar(nova); setResumo(null); setJanela(true); };
  const sugestao = useMemo(() => montarRapida(listas, registros, hoje), [listas, registros, hoje]);

  const luzes = useMemo(() => new Map(listas.map(lista => [lista.id, luzDoComodo(lista, registros, hoje)])), [listas, registros, hoje]);
  // Sem toque, a casa mostra o cômodo com menos luz.
  const escolhida = listas.find(lista => lista.id === tocado) ?? listas.find(lista => lista.id === ativa?.listaId)
    ?? [...listas].sort((a, b) => luzes.get(a.id)! - luzes.get(b.id)!)[0];
  const nomes = listas.map(lista => lista.comodo ?? lista.titulo);

  return <>
    {ativa && <FaixaEmAndamento ativa={ativa} listas={listas} aoVoltar={() => setJanela(true)} />}
    <section className="morada-casa" aria-label="Sua casa">
      {!listas.length && <p className="mv-convite">Toque num cômodo para montar a primeira lista. Cada faxina acende a luz dele.</p>}
      {listas.length ? <CasaViva escolhido={escolhida?.id} aoEscolher={setTocado} aoNovo={() => setEditando({ lista: null })}
        comodos={listas.map((lista, i) => ({ id: lista.id, nome: nomes.filter(nome => nome === nomes[i]).length > 1 ? lista.titulo : nomes[i], tipo: tipoDoComodo(lista), luz: luzes.get(lista.id)!, legenda: ativa?.listaId === lista.id ? 'Em andamento' : quandoFoi(diasDesdeAFaxina(registros, lista.id, hoje)), emAndamento: ativa?.listaId === lista.id }))} />
        : <CasaViva planta aoEscolher={id => setEditando({ lista: null, comodo: id as TipoDeComodo })} aoNovo={() => setEditando({ lista: null })}
          comodos={COMODOS.slice(0, 5).map(comodo => ({ id: comodo.id, nome: comodo.nome, tipo: comodo.id, luz: 0, legenda: 'Toque para montar' }))} />}
    </section>
    {escolhida && <CartaoDoComodo key={escolhida.id} lista={escolhida} registros={registros.filter((item): item is RegistroDeFaxina => item.kind === 'faxina' && item.paiId === escolhida.id)} emDia={itensEmDia(escolhida, registros, hoje)}
      dias={diasDesdeAFaxina(registros, escolhida.id, hoje)} emAndamento={ativa?.listaId === escolhida.id} ocupada={!!ativa} aoVoltar={() => setJanela(true)}
      aoComecar={cronometrada => abrir({ listaId: escolhida.id, inicio: cronometrada ? Date.now() : null, marcados: [] })} aoEditar={() => setEditando({ lista: escolhida })} />}
    {listas.length > 0 && !ativa && <button type="button" className="mv-rapida" disabled={!sugestao.length} onClick={() => abrir({ listaId: '', inicio: Date.now(), marcados: [], rapida: sugestao.map(({ listaId, itemId }) => ({ listaId, itemId })) })}>
      <Timer size={22} aria-hidden="true" /><span><strong>Tenho {MINUTOS_DA_RAPIDA} minutos</strong><small>{sugestao.length ? `${sugestao.length === 1 ? 'O item mais atrasado' : `Os ${sugestao.length} itens mais atrasados`} da casa, num cronômetro só` : 'Nada atrasado na casa agora'}</small></span>
    </button>}

    <EscreverNaLista origem={{ modulo: 'morada' }} rotulo="Acabou algo da limpeza?" exemplo="Detergente, esponja…" />

    {(janela && ativa || resumo) && <EmCurso ativa={ativa} resumo={resumo} listas={listas} aoMudar={alterar} aoGuardar={() => { setJanela(false); setResumo(null); aoFechar?.(); }}
      aoEncerrar={fim => { alterar(null); setResumo(fim); setTocado(fim.listas[0].id); }}
      aoReabrir={fim => { fim.faxinaIds.forEach(id => useAppStore.getState().removerFaxina(id)); abrir(fim.antes); }} />}
    {editando && <FormularioDaLista lista={editando.lista} comodoInicial={editando.comodo} aoFechar={() => setEditando(null)} aoSalvar={id => { setTocado(id); setEditando(null); }} aoTirar={() => { setTocado(null); setEditando(null); }} />}
  </>;
}

/** Com a janela fechada, a faxina continua aqui: o tempo, o que já foi marcado e a volta. */
function FaixaEmAndamento({ ativa, listas, aoVoltar }: { ativa: Ativa; listas: Lista[]; aoVoltar: () => void }) {
  const segundos = useDecorridos(ativa), nome = ativa.rapida ? 'Faxina rápida' : listasDaAtiva(ativa, listas)[0].titulo;
  return <button type="button" className="mv-faixa" onClick={aoVoltar}>
    <span><strong>{nome}</strong><small>{ativa.marcados.length === 1 ? '1 item marcado' : `${ativa.marcados.length} itens marcados`}{ativa.pausadaEm !== undefined && ', em pausa'}</small></span>
    {ativa.inicio !== null && <b role="timer" aria-live="off">{relogio(segundos)}</b>}
    <em>Voltar</em>
  </button>;
}

function CartaoDoComodo({ lista, registros, emDia, dias, emAndamento, ocupada, aoVoltar, aoComecar, aoEditar }: {
  lista: Lista; registros: RegistroDeFaxina[]; emDia: number; dias: number | null; emAndamento: boolean; ocupada: boolean; aoVoltar: () => void; aoComecar: (cronometrada: boolean) => void; aoEditar: () => void;
}) {
  const [historico, setHistorico] = useState(false), [pedir, confirmacao] = useConfirmar();
  const feitas = [...registros].sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0), total = lista.itens.length, dica = dicaDoComodo(tipoDoComodo(lista));
  return <section className="mv-cartao ds-pane" aria-label={lista.titulo}>
    <header>
      <div><h2>{lista.titulo}</h2><small>{quandoFoi(dias)}. {resumoDoRitmo(lista.ritmo)}.</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Ajustar ${lista.titulo}`} onClick={aoEditar}><Pencil size={18} aria-hidden="true" /></button>
    </header>
    <p className="mv-em-dia"><span aria-hidden="true">{lista.itens.slice(0, 24).map((item, i) => <i key={item.id} data-aceso={i < emDia || undefined} />)}</span>{emDia} de {total} {total === 1 ? 'item' : 'itens'} em dia</p>
    <div className="mv-acoes">
      {emAndamento ? <button type="button" className="ds-botao" data-tipo="primario" onClick={aoVoltar}><Play size={18} aria-hidden="true" />Voltar à faxina</button> : <>
        <button type="button" className="ds-botao" data-tipo="primario" disabled={ocupada} onClick={() => aoComecar(true)}><Play size={18} aria-hidden="true" />Começar faxina</button>
        <button type="button" className="ds-botao" data-tipo="secundario" disabled={ocupada} onClick={() => aoComecar(false)}>Só marcar</button>
      </>}
    </div>
    {ocupada && !emAndamento && <p className="liceu-nota">Encerre a faxina em andamento para começar esta.</p>}
    {dica && <Link className="ds-elo mv-abre-historico" to={dica}>Uma dica de feng shui</Link>}
    {feitas.length > 0 && <>
      <button type="button" className="ds-elo mv-abre-historico" aria-expanded={historico} onClick={() => setHistorico(!historico)}>Faxinas feitas ({feitas.length})<ChevronDown size={16} aria-hidden="true" /></button>
      {historico && <ul className="mv-historico">{feitas.slice(0, 8).map(faxina => <li key={faxina.id}>
        <span><strong>{dataCurta(faxina.dia)}</strong><small>{faxina.marcados.length} de {faxina.total} itens{faxina.minutos ? `, ${faxina.minutos} min` : ''}</small></span>
        <button type="button" className="ds-elo" aria-label={`Tirar a faxina de ${dataCurta(faxina.dia)}`} onClick={() => pedir({ titulo: 'Tirar esta faxina?', texto: `A faxina de ${dataCurta(faxina.dia)} sai do histórico, e os pontos dela também.`, acao: 'Tirar', aoConfirmar: () => useAppStore.getState().removerFaxina(faxina.id) })}>Tirar</button>
      </li>)}</ul>}
    </>}
    {confirmacao}
  </section>;
}

/** Sombras (ADR-031, fase 5): quatro passos, sem prazo e em qualquer ordem. O app pergunta, nunca afirma, e só a pessoa vê. */
import { lazy, Suspense, useState } from 'react';
import { CalendarPlus, Check, Play, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ELEMENTS } from '@/constants';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { dataCurta, numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { MODELOS } from '@/lib/altar/modelos';
import { chaveDaPratica, jaFoiPaga } from '@/lib/altar/pontos';
import { PASSOS_DA_SOMBRA, PORTAS, RITUAL_DE_INTEGRACAO, SOMBRA_DOS_ELEMENTOS, gestosPara, passoDaSombra, sombrasDe, type PassoDaSombra } from '@/lib/altar/sombras';
import { LIMITES, rituaisDe, type PortaDaSombra, type Sentir, type Sombra } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';
import { ApoioDoCvv, CampoDeMinutos, EscolhaDoSentir } from './comum';

const Pistas = lazy(() => import('./PistasDaSombra'));
const loja = useAppStore.getState, QUATRO: readonly ElementId[] = ['fogo', 'agua', 'ar', 'terra'];

export function Sombras({ aoFazer }: { aoFazer: (ritualId: string) => void }) {
  const todas = sombrasDe(useAppStore(state => state.altarItens)), ativas = todas.filter(item => !item.guardada), guardadas = todas.filter(item => item.guardada), [folha, setFolha] = useState<{ sombra?: Sombra } | null>(null);
  const linha = (item: Sombra) => <li key={item.id}><button type="button" className="altar-pratica altar-sombra" data-element={item.elemento} data-integrada={item.integrada ? '' : undefined} onClick={() => setFolha({ sombra: item })}>
    <strong>{item.nome}</strong><small>{[item.integrada ? `Integrada em ${dataCurta(item.integrada)}` : PASSOS_DA_SOMBRA.find(passo => passo.id === passoDaSombra(item))?.nome, item.pista].filter(Boolean).join(' · ')}</small></button></li>;
  return <section className="ds-moldura" aria-labelledby="altar-sombras">
    <h2 id="altar-sombras" className="ds-titulo-ornado">Sombras</h2>
    {ativas.length > 0 ? <ul className="liceu-lista liceu-fios">{ativas.map(linha)}</ul> : <p className="liceu-nota altar-quieto">Partes suas que você não costuma reconhecer. Sombra não é mal: o alvo é integrar, não eliminar.</p>}
    {guardadas.length > 0 && <details className="altar-grupo"><summary>Guardadas <small>{guardadas.length}</small></summary><ul className="liceu-lista liceu-fios">{guardadas.map(linha)}</ul></details>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Reconhecer uma sombra</button></div>
    <nav className="compendio-ligacoes" aria-label="Entender a sombra"><Link className="ds-elo" to="/altar?jung=mata">O que é a sombra, em Jung</Link></nav>
    {folha && <FolhaDaSombra sombra={folha.sombra} aoFechar={() => setFolha(null)} aoFazer={id => { setFolha(null); aoFazer(id); }} />}
  </section>;
}

function FolhaDaSombra({ sombra, aoFechar, aoFazer }: { sombra?: Sombra; aoFechar: () => void; aoFazer: (ritualId: string) => void }) {
  const [id, setId] = useState(sombra?.id), guardada = sombrasDe(useAppStore(state => state.altarItens)).find(item => item.id === id), tarefa = useAppStore(state => state.tasks.some(task => task.id === guardada?.tarefaId)), [pedir, confirmacao] = useConfirmar();
  const [passo, setPasso] = useState<PassoDaSombra | 'fechar'>(sombra ? passoDaSombra(sombra) : 'reconhecer'), [nome, setNome] = useState(sombra?.nome ?? ''), [porta, setPorta] = useState<PortaDaSombra>(sombra?.porta ?? 'livre'), [pista, setPista] = useState(sombra?.pista), [elemento, setElemento] = useState(sombra?.elemento), [luz, setLuz] = useState(!!sombra?.luz), [vicio, setVicio] = useState(!!sombra?.vicio);
  const [escuta, setEscuta] = useState(sombra?.escuta ?? ''), [protege, setProtege] = useState(sombra?.protege ?? ''), [dom, setDom] = useState(sombra?.dom ?? ''), [gesto, setGesto] = useState(sombra?.gesto ?? ''), [nota, setNota] = useState(sombra?.nota ?? ''), [erro, setErro] = useState('');
  /** Guarda o que foi escrito. Devolve o id, ou nada se faltou o nome. */
  const guardar = (): string | undefined => {
    let salvo: string | undefined;
    const falha = tentar(() => { salvo = loja().guardarSombra({ nome, porta, pista, elemento, luz, vicio, escuta, protege, dom, gesto, nota }, id).id; });
    setErro(falha);
    if (salvo) setId(salvo); else setPasso('reconhecer');
    return salvo;
  };
  const irPara = (proximo: PassoDaSombra | 'fechar') => { if (guardar()) setPasso(proximo); };
  const fazerRitual = () => {
    if (!guardar()) return;
    const pronto = rituaisDe(loja().altarItens).find(item => item.modelo === RITUAL_DE_INTEGRACAO && !item.guardado), modelo = MODELOS.find(item => item.id === RITUAL_DE_INTEGRACAO)!;
    aoFazer((pronto ?? loja().addRitual({ nome: modelo.nome, passos: modelo.passos, modelo: modelo.id })).id);
  };
  const integrar = () => { const salvo = guardar(); if (!salvo) return; loja().integrarSombra(salvo, !guardada?.integrada); toast(guardada?.integrada ? 'De volta ao caminho.' : 'Isto também é você.'); };
  const virarEncargo = () => { const salvo = guardar(); if (!salvo) return; const falha = tentar(() => loja().gestoViraEncargo(salvo)); setErro(falha); if (!falha) toast('O gesto está nos Encargos.'); };
  const indice = PASSOS_DA_SOMBRA.findIndex(item => item.id === passo), seguinte = PASSOS_DA_SOMBRA[indice + 1];
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha" data-element={elemento}>
      <SheetHeader><SheetTitle>{passo === 'fechar' ? 'Volte ao corpo' : guardada?.nome ?? 'Reconhecer uma sombra'}</SheetTitle><SheetDescription>{passo === 'fechar' ? 'Sinta os pés no chão, olhe três coisas ao seu redor e solte o ar devagar.' : 'Não é terapia. Pule o que quiser e pare quando quiser.'}</SheetDescription></SheetHeader>
      {passo === 'fechar' ? <FecharSessao nome={guardada?.nome ?? nome} aoFechar={aoFechar} /> : <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); irPara('fechar'); }}>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Passos">{PASSOS_DA_SOMBRA.map(item => <button key={item.id} type="button" aria-pressed={passo === item.id} onClick={() => irPara(item.id)}>{item.nome}</button>)}</div>
        {passo === 'reconhecer' && <>
          <div className="ds-campo"><span>Por onde começar</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Por onde começar">{PORTAS.map(item => <button key={item.id} type="button" aria-pressed={porta === item.id} onClick={() => { setPorta(item.id); if (item.id !== porta) { setPista(undefined); setLuz(false); } }}>{item.nome}</button>)}</div></div>
          {pista && <p className="liceu-nota" role="status">Você escolheu: {pista}.</p>}
          {porta !== 'livre' && <Suspense fallback={<p className="liceu-nota">Abrindo…</p>}><Pistas porta={porta} escolhida={pista} aoEscolher={(nova, deLuz) => { setPista(nova?.pista); setLuz(deLuz); if (nova?.elemento) setElemento(nova.elemento); }} /></Suspense>}
          <label className="ds-campo"><span>Que nome você dá a ela?</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder="A que nunca descansa" /></label>
          <div className="ds-campo"><span>Elemento (opcional)</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Elemento">{QUATRO.map(item => <button key={item} type="button" data-element={item} aria-pressed={elemento === item} onClick={() => setElemento(elemento === item ? undefined : item)}><ElementIcon element={item} size={15} />{ELEMENTS[item].name}</button>)}</div></div>
          {!luz && <label className="altar-marcar"><input type="checkbox" checked={vicio} onChange={e => setVicio(e.target.checked)} /><span>É um vício ou hábito que me prende<small> Só você marca. Aparece como mancha leve em Corpos até você a integrar.</small></span></label>}
        </>}
        {passo === 'escutar' && <>
          <label className="ds-campo"><span>{luz ? 'Quando você sente essa admiração?' : 'Quando ela aparece?'}</span><textarea rows={3} maxLength={LIMITES.nota} value={escuta} onChange={e => setEscuta(e.target.value)} /></label>
          <label className="ds-campo"><span>{luz ? 'O que impede você de ver isso em si?' : 'O que ela tenta proteger?'}</span><textarea rows={3} maxLength={LIMITES.nota} value={protege} onChange={e => setProtege(e.target.value)} /></label>
        </>}
        {passo === 'dom' && <>
          <p className="liceu-nota">{elemento ? `Em ${ELEMENTS[elemento].name}, a força presa costuma ser de ${SOMBRA_DOS_ELEMENTOS[elemento].dom}. E na sua?` : 'Na raiva pode haver um limite; na rigidez, firmeza. E na sua?'}</p>
          <label className="ds-campo"><span>Que força está presa ali?</span><textarea rows={3} maxLength={LIMITES.nota} value={dom} onChange={e => setDom(e.target.value)} /></label>
        </>}
        {passo === 'integrar' && <>
          <p className="liceu-nota">Sentir é uma coisa, fazer é outra. O dom é seu, e o limite dos outros continua valendo.</p>
          <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={fazerRitual}><Play size={16} aria-hidden="true" />Fazer o ritual de integração</button></div>
          <label className="ds-campo"><span>Um gesto pequeno na vida real</span><input value={gesto} maxLength={LIMITES.nome} onChange={e => setGesto(e.target.value)} placeholder="Escreva o seu ou toque numa sugestão" /></label>
          {!gesto.trim() && <div className="ds-fichas" role="group" aria-label={elemento ? `Sugestões de ${ELEMENTS[elemento].name}` : 'Sugestões'}>{gestosPara({ elemento, pista, luz: luz || undefined }).map(item => <button key={item} type="button" aria-pressed={false} onClick={() => setGesto(item)}>{item}</button>)}</div>}
          {tarefa && guardada?.gesto === gesto.trim() ? <p className="liceu-nota">Está nos Encargos.</p> : gesto.trim() && <><div className="liceu-acoes"><button type="button" className="ds-elo" onClick={virarEncargo}><CalendarPlus size={16} aria-hidden="true" />Levar para os Encargos</button></div><p className="liceu-nota">{elemento ? `Vai o texto do gesto, em ${ELEMENTS[elemento].name}. Nada da sombra.` : 'Vai só o texto do gesto, nada da sombra.'}</p></>}
          <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
          {guardada?.integrada && <p className="altar-frase" role="status">Isto também sou eu.</p>}
          <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!!guardada?.integrada} onClick={integrar}><Check size={16} aria-hidden="true" />{guardada?.integrada ? 'Ainda não integrei' : 'Integrei'}</button></div>
        </>}
        <ApoioDoCvv />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">{seguinte && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => irPara(seguinte.id)}>{seguinte.nome}</button>}
          <button type="submit" className="ds-botao" data-tipo="primario">Guardar e encerrar</button>
          {guardada && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().arquivarNoAltar(guardada.id, !guardada.guardada); aoFechar(); }}>{guardada.guardada ? 'Trazer de volta' : 'Tirar da lista'}</button>}
          {guardada && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${guardada.nome}"?`, texto: 'Sai tudo o que você escreveu sobre ela. As sessões ficam no diário, com o nome, e os pontos também. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(guardada.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
      </form>}
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** O fim de toda sessão: o corpo primeiro, o registro depois. Paga como qualquer prática, uma vez por dia. */
function FecharSessao({ nome, aoFechar }: { nome: string; aoFechar: () => void }) {
  const [minutos, setMinutos] = useState(''), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState(''), hoje = dailyDateKey(new Date());
  const repetida = useAppStore(state => jaFoiPaga(state.altarRegistros, state.leiturasDosChakras, chaveDaPratica('sombra'), hoje));
  const anotar = () => { const falha = tentar(() => loja().registrarPratica('sombra', { intencao: nome, sentir, minutos: numero(minutos) })); setErro(falha); if (!falha) { toast('Anotado no diário.'); aoFechar(); } };
  return <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); anotar(); }}>
    <p className="liceu-nota" role="status">O que você escreveu está guardado. Anote a sessão se ela aconteceu de verdade.</p>
    {repetida && <p className="liceu-nota">Já anotada hoje. Anotar de novo soma o tempo, mas não paga outra vez.</p>}
    <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />
    <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
    <ApoioDoCvv />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario"><Check size={16} aria-hidden="true" />Anotar a sessão</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Só fechar</button></div>
  </form>;
}

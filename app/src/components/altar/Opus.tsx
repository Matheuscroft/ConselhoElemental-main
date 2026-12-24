/** Magnum Opus (ADR-031, fase 8): uma transformação interior, pelas fases da alquimia. Sem prazo e sem pontos; só a pessoa vê. */
import { useState } from 'react';
import { Check, Play, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { MODELOS } from '@/lib/altar/modelos';
import { FASES_DA_OPUS, RITUAL_DE_TRANSMUTACAO, faseValida, fasesDa, opusDe } from '@/lib/altar/opus';
import { LIMITES, rituaisDe, type FaseDaOpus, type Opus } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { ApoioDoCvv } from './comum';

const loja = useAppStore.getState;

/** A pedra, com a cor da fase. */
const Pedra = ({ fase, completa }: { fase: FaseDaOpus; completa?: boolean }) => <svg className="altar-pedra" data-fase={fase} data-completa={completa ? '' : undefined} viewBox="0 0 48 48" aria-hidden="true">
  <path d="M24 3L41 14L45 31L30 45H16L4 31L8 13Z" /><path className="altar-pedra-faces" d="M24 3L18 20L8 13M18 20L4 31M18 20L24 34L45 31M24 34L16 45M24 34L30 45M18 20L41 14L24 34" />
</svg>;

const caminho = (opus: Opus) => opus.de && opus.para ? `De ${opus.de} a ${opus.para}` : opus.para ? `Rumo a ${opus.para}` : opus.de ? `A partir de ${opus.de}` : undefined;

export function MagnumOpus({ aoFazer }: { aoFazer: (ritualId: string) => void }) {
  const todas = opusDe(useAppStore(state => state.altarItens)), ativas = todas.filter(item => !item.guardada), guardadas = todas.filter(item => item.guardada), [folha, setFolha] = useState<{ opus?: Opus } | null>(null);
  const linha = (item: Opus) => <li key={item.id}><button type="button" className="altar-pratica altar-opus" onClick={() => setFolha({ opus: item })}><Pedra fase={item.fase} completa={!!item.completa} />
    <span><strong>{item.nome}</strong><small>{[item.completa ? `Completa em ${dataCurta(item.completa)}` : FASES_DA_OPUS.find(fase => fase.id === item.fase)?.nome, caminho(item)].filter(Boolean).join(' · ')}</small></span></button></li>;
  return <section className="ds-moldura" aria-labelledby="altar-opus">
    <h2 id="altar-opus" className="ds-titulo-ornado">Magnum Opus</h2>
    {ativas.length > 0 ? <ul className="liceu-lista liceu-fios">{ativas.map(linha)}</ul> : <p className="liceu-nota altar-quieto">Uma transformação sua, pelas fases da alquimia. Sem prazo, e não é uma das Grandes Obras.</p>}
    {guardadas.length > 0 && <details className="altar-grupo"><summary>Guardadas <small>{guardadas.length}</small></summary><ul className="liceu-lista liceu-fios">{guardadas.map(linha)}</ul></details>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Começar uma obra</button></div>
    {folha && <FolhaDaOpus opus={folha.opus} aoFechar={() => setFolha(null)} aoFazer={id => { setFolha(null); aoFazer(id); }} />}
  </section>;
}

function FolhaDaOpus({ opus, aoFechar, aoFazer }: { opus?: Opus; aoFechar: () => void; aoFazer: (ritualId: string) => void }) {
  const itens = useAppStore(state => state.altarItens), [id, setId] = useState(opus?.id), guardada = opusDe(itens).find(item => item.id === id), rituais = rituaisDe(itens), [pedir, confirmacao] = useConfirmar(), [erro, setErro] = useState('');
  const [nome, setNome] = useState(opus?.nome ?? ''), [de, setDe] = useState(opus?.de ?? ''), [para, setPara] = useState(opus?.para ?? ''), [fase, setFase] = useState<FaseDaOpus>(opus?.fase ?? 'nigredo'), [comCitrinitas, setComCitrinitas] = useState(!!opus?.comCitrinitas);
  const [notas, setNotas] = useState(opus?.notas ?? {}), [ligados, setLigados] = useState<readonly string[]>(opus?.rituais ?? []);
  const fases = fasesDa({ comCitrinitas: comCitrinitas || undefined }), agora = FASES_DA_OPUS.find(item => item.id === fase)!, disponiveis = rituais.filter(ritual => !ritual.guardado || ligados.includes(ritual.id));
  const guardar = (outros = ligados): string | undefined => {
    let salvo: string | undefined;
    const falha = tentar(() => { salvo = loja().guardarOpus({ nome, de, para, fase, comCitrinitas, notas, rituais: outros }, id).id; });
    setErro(falha);
    if (salvo) setId(salvo);
    return salvo;
  };
  const transmutar = () => {
    if (!nome.trim()) { guardar(); return; }
    const pronto = rituais.find(item => item.modelo === RITUAL_DE_TRANSMUTACAO && !item.guardado), modelo = MODELOS.find(item => item.id === RITUAL_DE_TRANSMUTACAO)!;
    const ritual = pronto ?? loja().addRitual({ nome: modelo.nome, passos: modelo.passos, modelo: modelo.id }), outros = ligados.includes(ritual.id) ? ligados : [...ligados, ritual.id];
    if (guardar(outros)) aoFazer(ritual.id);
  };
  const completar = () => { const salvo = guardar(); if (!salvo) return; loja().completarOpus(salvo, !guardada?.completa); toast(guardada?.completa ? 'A obra segue.' : 'A pedra se formou.'); };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{guardada?.nome ?? 'Começar uma obra'}</SheetTitle><SheetDescription>As fases vão e voltam. Escreva quando quiser.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); if (guardar()) aoFechar(); }}>
        <label className="ds-campo"><span>O que está mudando em você?</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder="Aprender a pedir ajuda" /></label>
        <div className="liceu-duas"><label className="ds-campo"><span>De (opcional)</span><input value={de} maxLength={LIMITES.associacao} onChange={e => setDe(e.target.value)} placeholder="medo" /></label>
          <label className="ds-campo"><span>Para (opcional)</span><input value={para} maxLength={LIMITES.associacao} onChange={e => setPara(e.target.value)} placeholder="coragem" /></label></div>
        <div className="altar-opus-fase"><Pedra fase={fase} completa={!!guardada?.completa} /><div><strong>{agora.nome}</strong><small>{agora.oQue}</small></div></div>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Fase">{fases.map(item => <button key={item.id} type="button" aria-pressed={fase === item.id} onClick={() => setFase(item.id)}>{item.nome}</button>)}</div>
        <label className="ds-campo"><span>{agora.pergunta}</span><textarea rows={4} maxLength={LIMITES.nota} value={notas[fase] ?? ''} onChange={e => setNotas({ ...notas, [fase]: e.target.value })} /></label>
        <label className="altar-marcar"><input type="checkbox" checked={comCitrinitas} onChange={e => { setComCitrinitas(e.target.checked); setFase(faseValida(fase, e.target.checked)); }} /><span>Incluir a citrinitas, o amarelo</span></label>
        {disponiveis.length > 0 && <div className="ds-campo"><span>Rituais desta obra</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Rituais desta obra">{disponiveis.map(ritual => <button key={ritual.id} type="button" aria-pressed={ligados.includes(ritual.id)} onClick={() => setLigados(ligados.includes(ritual.id) ? ligados.filter(outro => outro !== ritual.id) : [...ligados, ritual.id])}>{ritual.nome}</button>)}</div></div>}
        {disponiveis.filter(ritual => ligados.includes(ritual.id)).map(ritual => <div key={ritual.id} className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => { if (guardar()) aoFazer(ritual.id); }}><Play size={16} aria-hidden="true" />Fazer: {ritual.nome}</button></div>)}
        <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={transmutar}><Play size={16} aria-hidden="true" />Do que sinto ao que quero sentir</button></div>
        <p className="liceu-nota">Transmutar não é negar: primeiro se reconhece o que se sente. Não trata depressão, ansiedade nem trauma.</p>
        <ApoioDoCvv />
        {guardada?.completa && <p className="altar-frase" role="status">A pedra se formou.</p>}
        {(fase === 'rubedo' || guardada?.completa) && <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!!guardada?.completa} onClick={completar}><Check size={16} aria-hidden="true" />{guardada?.completa ? 'A obra ainda segue' : 'Está completa'}</button></div>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
          {guardada && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().arquivarNoAltar(guardada.id, !guardada.guardada); aoFechar(); }}>{guardada.guardada ? 'Trazer de volta' : 'Tirar da lista'}</button>}
          {guardada && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${guardada.nome}"?`, texto: 'Saem as fases e o que você escreveu nelas. Os rituais feitos ficam no diário, com os pontos.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(guardada.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

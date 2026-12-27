import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { ELEMENTS } from '@/constants';
import { numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { podeLigar } from '@/lib/altar/ciclos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { PARA_QUE } from '@/lib/altar/feiticos';
import type { Modelo } from '@/lib/altar/modelos';
import { chaveDoRitual } from '@/lib/altar/pontos';
import { INTENCOES, LIMITES, TIPOS_DE_PASSO, caminhosDe, minutosDosPassos, type Passo, type Ritual, type TipoDePasso } from '@/lib/altar/tipos';
import { GUIAS_DO_PASSO, guiaDoPasso } from '@/lib/sopro/ligacoes';
import { useAppStore } from '@/stores/appStore';
import { EscolhaDasPlantas } from './EscolhaDasPlantas';
import { EscolhaDaMarca } from './Marca';
import { EscolhaDosMateriais } from './Materiais';
import { RepetirNosCiclos } from './RepetirNosCiclos';
import type { ElementId } from '@/types';

export interface Rascunho { ritual?: Ritual; modelo?: Modelo; /** Para o livro de feitiços: o mesmo formulário. */ feitico?: boolean; /** Um ritual novo que já começa com eles, vindo do Compêndio. */ materiais?: readonly string[]; /** O selo que o ritual novo já traz, vindo de Anjos ou Planetas. */ marca?: string }
type Linha = Omit<Passo, 'minutos' | 'vezes'> & { minutos: string; vezes: string };
const linha = (passo?: Omit<Passo, 'id'> & { id?: string }): Linha => ({ id: passo?.id ?? crypto.randomUUID(), tipo: passo?.tipo ?? 'gesto', texto: passo?.texto ?? '', elemento: passo?.elemento, guia: passo?.guia, cicloId: passo?.cicloId, minutos: passo?.minutos ? String(passo.minutos) : '', vezes: passo?.vezes ? String(passo.vezes) : '' });
const OPCOES_DE_TIPO = TIPOS_DE_PASSO.map(tipo => ({ valor: tipo.id, rotulo: tipo.nome }));
const NENHUM = 'nenhum';
const OPCOES_DE_ELEMENTO = [{ valor: NENHUM, rotulo: 'Nenhum' }, ...(['fogo', 'ar', 'agua', 'terra'] as const).map(id => ({ valor: id, rotulo: ELEMENTS[id].name }))];

/** O criador de rituais e feitiços: nome, intenção, passos em ordem e associações livres. */
export function FolhaDoRitual({ rascunho: { ritual, modelo, feitico: novoFeitico, materiais: jaCom, marca: jaMarcado }, aoFechar, aoCriar }: { rascunho: Rascunho; aoFechar: () => void; aoCriar?: (ritual: Ritual) => void }) {
  const feitico = ritual ? !!ritual.feitico : !!novoFeitico, coisa = feitico ? 'feitiço' : 'ritual', base = ritual ?? modelo, itens = useAppStore(state => state.altarItens), caminhos = caminhosDe(itens), [pedir, confirmacao] = useConfirmar();
  const [nome, setNome] = useState(base?.nome ?? ''), [intencao, setIntencao] = useState(base?.intencao ?? ''), [passos, setPassos] = useState<Linha[]>(() => base ? base.passos.map(passo => linha(passo)) : [linha()]);
  const [associacoes, setAssociacoes] = useState(ritual?.associacoes?.join(', ') ?? ''), [caminhoId, setCaminhoId] = useState(ritual?.caminhoId ?? NENHUM), [plantaIds, setPlantaIds] = useState<string[]>(ritual?.plantaIds ?? []), [materiais, setMateriais] = useState<string[]>([...(base?.materiais ?? jaCom ?? [])]), [marca, setMarca] = useState(ritual ? ritual.marca : jaMarcado), [erro, setErro] = useState('');
  const habits = useAppStore(state => state.habits), ciclos = habits.filter(habit => podeLigar(habit, dailyDateKey(new Date()))).map(habit => ({ valor: habit.id, rotulo: habit.title })).sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR'));
  const mudar = (id: string, parte: Partial<Linha>) => setPassos(passos.map(passo => passo.id === id ? { ...passo, ...parte } : passo));
  const mover = (i: number, para: number) => { const nova = [...passos], [tirado] = nova.splice(i, 1); nova.splice(para, 0, tirado); setPassos(nova); };
  const concluir = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const salvar = () => concluir(() => {
    const entrada = { nome, intencao, passos: passos.map(passo => ({ ...passo, minutos: numero(passo.minutos), vezes: numero(passo.vezes) })), associacoes: associacoes.split(','), plantaIds, materiais, feitico, caminhoId: caminhoId === NENHUM ? undefined : caminhoId, modelo: modelo?.id, marca };
    if (ritual) useAppStore.getState().updateRitual(ritual.id, entrada); else { const novo = useAppStore.getState().addRitual(entrada); aoCriar?.(novo); }
  });
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{ritual ? 'Editar' : 'Novo'} {coisa}</SheetTitle><SheetDescription>{modelo ? 'Mude o que quiser: agora ele é seu.' : 'Escreva os passos na ordem em que você faz.'}</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>
        <label className="ds-campo"><span>{feitico ? 'Para quê (opcional)' : 'Intenção (opcional)'}</span><input value={intencao} maxLength={LIMITES.nome} onChange={e => setIntencao(e.target.value)} /></label>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Intenções comuns">{(feitico ? PARA_QUE.map(item => item.nome) : INTENCOES).map(item => <button key={item} type="button" aria-pressed={intencao === item} onClick={() => setIntencao(intencao === item ? '' : item)}>{item}</button>)}</div>

        <section className="altar-passos" aria-label="Passos">
          <h3>Passos</h3>
          <p className="liceu-nota">Marque um elemento só quando o passo é sobre ele. Olhar a chama é Fogo; rezar com uma vela acesa é Água, como o resto.</p>
          {ciclos.length > 0 && <p className="liceu-nota">Se um passo já é um ciclo seu, ligue os dois: no fim do {coisa} você marca o ciclo ali mesmo.</p>}
          <ol>{passos.map((passo, i) => <li key={passo.id} className="altar-passo">
            <header><b>{i + 1}</b><div className="altar-botoes">
              <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Subir o passo ${i + 1}`} disabled={!i} onClick={() => mover(i, i - 1)}><ArrowUp size={16} aria-hidden="true" /></button>
              <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Descer o passo ${i + 1}`} disabled={i === passos.length - 1} onClick={() => mover(i, i + 1)}><ArrowDown size={16} aria-hidden="true" /></button>
              <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Tirar o passo ${i + 1}`} disabled={passos.length === 1} onClick={() => setPassos(passos.filter(outro => outro.id !== passo.id))}><X size={16} aria-hidden="true" /></button>
            </div></header>
            <label className="ds-campo"><span>O que fazer</span><textarea rows={2} maxLength={LIMITES.texto} value={passo.texto} onChange={e => mudar(passo.id, { texto: e.target.value })} /></label>
            <div className="altar-tres">
              <div className="ds-campo"><span>Tipo</span><Seletor rotulo={`Tipo do passo ${i + 1}`} opcoes={OPCOES_DE_TIPO} value={passo.tipo} onChange={valor => mudar(passo.id, { tipo: valor as TipoDePasso })} /></div>
              <div className="ds-campo"><span>Sobre o elemento</span><Seletor rotulo={`Elemento do passo ${i + 1}`} opcoes={OPCOES_DE_ELEMENTO} value={passo.elemento ?? NENHUM} onChange={valor => mudar(passo.id, { elemento: valor === NENHUM ? undefined : valor as ElementId })} /></div>
              <label className="ds-campo"><span>Minutos</span><input inputMode="numeric" value={passo.minutos} placeholder="Livre" onChange={e => mudar(passo.id, { minutos: e.target.value })} /></label>
              <label className="ds-campo"><span>Repetir</span><input inputMode="numeric" value={passo.vezes} placeholder="Uma vez" aria-label={`Quantas vezes repetir o passo ${i + 1}`} onChange={e => mudar(passo.id, { vezes: e.target.value })} /></label>
            </div>
            {GUIAS_DO_PASSO[passo.tipo] && <div className="ds-campo"><span>Guia do Sopro</span><Seletor rotulo={`Guia do passo ${i + 1}`} opcoes={[{ valor: NENHUM, rotulo: 'Nenhum' }, ...GUIAS_DO_PASSO[passo.tipo].map(guia => ({ valor: guia.id, rotulo: guia.nome }))]} value={guiaDoPasso(passo)?.id ?? NENHUM} onChange={valor => mudar(passo.id, { guia: valor === NENHUM ? undefined : valor })} /></div>}
            {ciclos.length > 0 && <div className="ds-campo"><span>Também é o ciclo</span><Seletor rotulo={`Ciclo do passo ${i + 1}`} opcoes={[{ valor: NENHUM, rotulo: 'Nenhum' }, ...ciclos]} value={ciclos.some(ciclo => ciclo.valor === passo.cicloId) ? passo.cicloId! : NENHUM} onChange={valor => mudar(passo.id, { cicloId: valor === NENHUM ? undefined : valor })} /></div>}
          </li>)}</ol>
          {passos.length < LIMITES.passos && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPassos([...passos, linha()])}><Plus size={16} aria-hidden="true" />Novo passo</button>}
        </section>

        <EscolhaDosMateriais valor={materiais} aoMudar={setMateriais} />
        <label className="ds-campo"><span>Associações (opcional)</span><input value={associacoes} onChange={e => setAssociacoes(e.target.value)} placeholder="Lua cheia, quartzo, alecrim, um santo" /></label>
        <EscolhaDaMarca valor={marca} aoMudar={setMarca} />
        <EscolhaDasPlantas valor={plantaIds} aoMudar={setPlantaIds} />
        {caminhos.length > 0 && <div className="ds-campo"><span>Caminho (opcional)</span><Seletor rotulo="Caminho" opcoes={[{ valor: NENHUM, rotulo: 'Nenhum' }, ...caminhos.map(caminho => ({ valor: caminho.id, rotulo: caminho.nome }))]} value={caminhoId} onChange={setCaminhoId} /></div>}
        {ritual && !ritual.guardado && <RepetirNosCiclos chave={chaveDoRitual(ritual.id)} nomeSugerido={ritual.nome} minutosSugeridos={minutosDosPassos(ritual.passos)} />}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {ritual && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => concluir(() => useAppStore.getState().guardarRitual(ritual.id, !ritual.guardado))}>{ritual.guardado ? 'Trazer de volta' : 'Guardar'}</button>}
          {ritual && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${ritual.nome}"?`, texto: feitico ? 'O feitiço sai do livro e da rotina. O que você já fez continua no diário, com os pontos.' : 'O ritual sai da lista e da rotina. O que você já fez continua no diário, com os pontos.', acao: 'Apagar', aoConfirmar: () => concluir(() => useAppStore.getState().removerRitual(ritual.id)) })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

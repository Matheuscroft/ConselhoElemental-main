import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { Campo, type Falha } from '@/components/liceu/Campo';
import { DIAS, tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { Seletor } from '@/components/ui/Seletor';
import { COMODOS, comodoPorTipo, tipoDoComodo, type TipoDeComodo } from '@/lib/morada/casa';
import { ESFORCOS, SUBAREAS_DA_LISTA, type Esforco, type Lista, type RitmoDaLista } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { Cena } from './Cena';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';
import '@/components/liceu/carteirinha.css';
import './casa-viva.css';

interface ItemEditado { chave: string; id?: string; titulo: string; cadaDias?: number }
const PASSOS = ['Cômodo', 'Itens', 'Ritmo'] as const;
const LUGAR_DO_ERRO: [RegExp, number, string][] = [[/nome à lista/i, 0, 'titulo'], [/ritmo de "/i, 1, 'itens'], [/ao menos um item/i, 1, 'novo'], [/dias da semana/i, 2, 'dias'], [/ritmo vai/i, 2, 'cada'], [/esforço/i, 2, 'esforco']];
const RITMOS_DO_ITEM = [15, 30, 60, 90];
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
let contador = 0;
const comChave = (item: Omit<ItemEditado, 'chave'>): ItemEditado => ({ ...item, chave: `i${contador += 1}` });

/** Montar ou ajustar a lista de um cômodo, em três passos: o cômodo, os itens (tocando nas sugestões) e o ritmo. */
export function FormularioDaLista({ lista, comodoInicial, aoFechar, aoSalvar, aoTirar }: { lista: Lista | null; comodoInicial?: TipoDeComodo; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva morada ds-folha">
      <Formulario lista={lista} comodoInicial={comodoInicial} aoFechar={aoFechar} aoSalvar={aoSalvar} aoTirar={aoTirar} />
    </DialogContent>
  </Dialog>;
}

function Formulario({ lista, comodoInicial, aoFechar, aoSalvar, aoTirar }: { lista: Lista | null; comodoInicial?: TipoDeComodo; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }) {
  const inicial = comodoInicial ? comodoPorTipo(comodoInicial) : undefined;
  const [passo, setPasso] = useState(inicial && !lista ? 1 : 0), [falha, setFalha] = useState<Falha | null>(null), [pedir, confirmacao] = useConfirmar();
  const [tipo, setTipo] = useState<TipoDeComodo | undefined>(lista ? tipoDoComodo(lista) : comodoInicial);
  const [titulo, setTitulo] = useState(lista?.titulo ?? inicial?.titulo ?? ''), [comodo, setComodo] = useState(lista?.comodo ?? inicial?.nome ?? '');
  const [itens, setItens] = useState<ItemEditado[]>(() => (lista?.itens ?? inicial?.itens ?? []).map(comChave)), [novo, setNovo] = useState(''), [aberto, setAberto] = useState<string | null>(null);
  const [esforco, setEsforco] = useState<Esforco>(lista?.esforco ?? inicial?.esforco ?? 2), [subarea, setSubarea] = useState(lista?.subarea ?? SUBAREAS_DA_LISTA[0].id);
  const [tipoRitmo, setTipoRitmo] = useState<'nenhum' | 'semana' | 'cada'>(lista?.ritmo?.tipo ?? 'nenhum');
  const [dias, setDias] = useState<number[]>(lista?.ritmo?.tipo === 'semana' ? lista.ritmo.dias : [6]), [cadaDias, setCadaDias] = useState(lista?.ritmo?.tipo === 'cada' ? lista.ritmo.cadaDias : 7);
  const raiz = useRef<HTMLFormElement>(null), pergunta = useRef<HTMLHeadingElement>(null), primeira = useRef(true);
  const modelo = tipo ? comodoPorTipo(tipo) : undefined;
  const sugestoes = modelo ? [...modelo.itens, ...modelo.extras].filter(sugestao => !itens.some(item => igual(item.titulo, sugestao.titulo))) : [];

  // A cada passo, o foco vai para a pergunta e a janela volta ao topo; um erro leva ao campo dele.
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    pergunta.current?.focus({ preventScroll: true });
    raiz.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [passo]);
  useEffect(() => {
    if (!falha?.campo) return;
    const quadro = requestAnimationFrame(() => {
      const lugar = raiz.current?.querySelector<HTMLElement>(`[data-campo="${falha.campo}"]`);
      lugar?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
      lugar?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(quadro);
  }, [falha]);

  const ir = (qual: number) => { setFalha(null); setPasso(qual); };
  /** Trocar de cômodo troca o que ainda é sugestão; o que a pessoa escreveu fica. */
  const escolherComodo = (escolhido: TipoDeComodo) => {
    const agora = comodoPorTipo(escolhido), antes = modelo;
    const intactos = !itens.length || (!lista && !!antes && itens.length === antes.itens.length && itens.every((item, i) => item.titulo === antes.itens[i].titulo && !item.cadaDias));
    if (!titulo.trim() || titulo === antes?.titulo) setTitulo(agora.titulo);
    if (!comodo.trim() || comodo === antes?.nome) setComodo(escolhido === 'outro' ? '' : agora.nome);
    if (intactos) { setItens(agora.itens.map(comChave)); if (!lista) setEsforco(agora.esforco); }
    setTipo(escolhido); setFalha(null);
  };
  const comNovo = () => novo.trim() && !itens.some(item => igual(item.titulo, novo)) ? [...itens, comChave({ titulo: novo.trim() })] : itens;
  const adicionar = () => { setItens(comNovo()); setNovo(''); setFalha(null); };
  const mudarItem = (chave: string, mudanca: Partial<ItemEditado>) => { setItens(itens.map(item => item.chave === chave ? { ...item, ...mudanca } : item)); setFalha(null); };

  const salvar = () => {
    const ritmo: RitmoDaLista | null = tipoRitmo === 'semana' ? { tipo: 'semana', dias } : tipoRitmo === 'cada' ? { tipo: 'cada', cadaDias } : null;
    const entrada = { titulo, comodo, esforco, subarea, ritmo, itens: comNovo().map(({ id, titulo: nome, cadaDias: cada }) => ({ id, titulo: nome, cadaDias: cada })) };
    let id = lista?.id ?? '';
    const erro = tentar(() => { const loja = useAppStore.getState(); if (lista) loja.updateLista(lista.id, entrada); else id = loja.addLista(entrada).id; });
    if (!erro) return aoSalvar(id);
    const lugar = LUGAR_DO_ERRO.find(([assunto]) => assunto.test(erro));
    if (lugar) setPasso(lugar[1]);
    setFalha({ campo: lugar?.[2] ?? '', mensagem: erro });
  };
  const seguir = () => {
    if (passo === 0 && !titulo.trim()) return setFalha({ campo: 'titulo', mensagem: 'Dê um nome à lista.' });
    if (passo === 1) { const prontos = comNovo(); setItens(prontos); setNovo(''); if (!prontos.some(item => item.titulo.trim())) return setFalha({ campo: 'novo', mensagem: 'Ponha ao menos um item na lista.' }); }
    if (passo === 2) return salvar();
    ir(passo + 1);
  };

  return <>
    <DialogHeader>
      <DialogTitle>{lista ? 'Ajustar a lista' : 'Novo cômodo'}</DialogTitle>
      <DialogDescription className="sr-only">Três passos: o cômodo, os itens e o ritmo.</DialogDescription>
    </DialogHeader>
    <PassosDoGuia titulos={PASSOS} atual={passo} aoIr={lista ? ir : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (lista && passo < 2) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{['Que cômodo é este?', 'O que entra na faxina?', 'De quanto em quanto tempo?'][passo]}</h3>

      {passo === 0 && <>
        <ul className="ds-fichas mv-escolha">{COMODOS.map(item => <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => escolherComodo(item.id)}><Cena tipo={item.id} luz={tipo === item.id ? 1 : 0.45} />{item.nome}</button></li>)}</ul>
        {tipo && <>
          <label className="ds-campo"><span>Nome do cômodo</span><input value={comodo} onChange={e => setComodo(e.target.value)} maxLength={60} autoComplete="off" placeholder={tipo === 'outro' ? 'Corredor' : modelo?.nome} /></label>
          <Campo nome="titulo" falha={falha}>{marca => <label className="ds-campo"><span>Nome da lista</span><input value={titulo} onChange={e => { setTitulo(e.target.value); setFalha(null); }} maxLength={120} autoComplete="off" placeholder={modelo?.titulo || 'Faxina do corredor'} {...marca} /></label>}</Campo>
        </>}
      </>}

      {passo === 1 && <>
        {itens.length > 0 && <Campo nome="itens" falha={falha}>{() => <ul className="mv-lista">{itens.map(item => <li key={item.chave}>
          <div>
            <input aria-label="Item" value={item.titulo} maxLength={120} autoComplete="off" onChange={e => mudarItem(item.chave, { titulo: e.target.value })} />
            <button type="button" className="mv-ritmo" aria-expanded={aberto === item.chave} aria-label={`Ritmo de ${item.titulo}: ${item.cadaDias ? `a cada ${item.cadaDias} dias` : 'toda vez'}`} onClick={() => setAberto(aberto === item.chave ? null : item.chave)}>{item.cadaDias ? `${item.cadaDias} dias` : 'Toda vez'}</button>
            <button type="button" className="mv-tirar" aria-label={`Tirar ${item.titulo}`} onClick={() => setItens(itens.filter(outro => outro.chave !== item.chave))}><X size={18} aria-hidden="true" /></button>
          </div>
          {aberto === item.chave && <div className="mv-ritmos">
            <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label={`Ritmo de ${item.titulo}`}>
              <button type="button" role="radio" aria-checked={!item.cadaDias} onClick={() => mudarItem(item.chave, { cadaDias: undefined })}>Toda vez</button>
              {RITMOS_DO_ITEM.map(quantos => <button key={quantos} type="button" role="radio" aria-checked={item.cadaDias === quantos} onClick={() => mudarItem(item.chave, { cadaDias: quantos })}>{quantos} dias</button>)}
            </div>
            <Contador rotulo={`Dias de ${item.titulo}`} valor={item.cadaDias ?? 7} apagado={!item.cadaDias} aoMudar={quantos => mudarItem(item.chave, { cadaDias: quantos })} />
          </div>}
        </li>)}</ul>}</Campo>}
        <Campo nome="novo" falha={falha}>{marca => <div className="mv-novo">
          <label className="ds-campo"><span>Outro item</span><input value={novo} onChange={e => { setNovo(e.target.value); setFalha(null); }} onKeyDown={e => { if (e.key === 'Enter' && novo.trim()) { e.preventDefault(); adicionar(); } }} maxLength={120} autoComplete="off" placeholder="Limpar o corrimão" {...marca} /></label>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={adicionar} disabled={!novo.trim()} aria-label="Adicionar o item"><Plus size={18} aria-hidden="true" /></button>
        </div>}</Campo>
        {sugestoes.length > 0 && <div className="ds-campo"><span>Sugestões, toque para incluir</span>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Sugestões de itens">{sugestoes.map(sugestao => <button key={sugestao.titulo} type="button" onClick={() => { setItens([...itens, comChave({ ...sugestao })]); setFalha(null); }}><Plus size={14} aria-hidden="true" />{sugestao.titulo}{sugestao.cadaDias ? `, ${sugestao.cadaDias} dias` : ''}</button>)}</div></div>}
        <p className="liceu-nota">Itens de 30 dias ou mais entram aos poucos, até 2 por faxina.</p>
      </>}

      {passo === 2 && <>
        <div className="ds-fichas" role="radiogroup" aria-label="Ritmo da lista" data-colunas="3">
          {([['nenhum', 'Quando eu quiser'], ['semana', 'Dias da semana'], ['cada', 'A cada tantos dias']] as const).map(([id, rotulo]) => <button key={id} type="button" role="radio" aria-checked={tipoRitmo === id} onClick={() => { setTipoRitmo(id); setFalha(null); }}>{rotulo}</button>)}
        </div>
        {tipoRitmo === 'semana' && <Campo nome="dias" falha={falha}>{() => <div className="mv-semana" role="group" aria-label="Dias da semana">
          {DIAS.map((nome, indice) => <button key={nome} type="button" aria-label={nome} aria-pressed={dias.includes(indice)} onClick={() => { setDias(dias.includes(indice) ? dias.filter(dia => dia !== indice) : [...dias, indice]); setFalha(null); }}>{nome.slice(0, 3)}</button>)}
        </div>}</Campo>}
        {tipoRitmo === 'cada' && <Campo nome="cada" falha={falha}>{() => <><Contador rotulo="Dias entre as faxinas" valor={cadaDias} aoMudar={setCadaDias} /><p className="liceu-nota">Conta da última vez que você fez.</p></>}</Campo>}
        {tipoRitmo !== 'nenhum' && <p className="liceu-nota">A lista aparece na Lista Diária. Marcar lá não paga; só a faxina paga.</p>}
        <div className="ds-campo"><span>Esforço</span><div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Esforço da lista">
          {ESFORCOS.map(opcao => <button key={opcao.id} type="button" role="radio" aria-checked={opcao.id === esforco} onClick={() => setEsforco(opcao.id)}>{opcao.nome}</button>)}
        </div><small>Cada item vale 1 ponto. Com cronômetro, o tempo soma conforme o esforço.</small></div>
        <label className="ds-campo"><span>Onde paga</span><Seletor rotulo="Onde paga" value={subarea} onChange={setSubarea} opcoes={SUBAREAS_DA_LISTA.map(opcao => ({ valor: opcao.id, rotulo: `Casa & Ambiente, ${opcao.nome}` }))} /></label>
        {lista && aoTirar && <button type="button" className="ds-botao mv-tirar-lista" data-tipo="perigo" onClick={() => pedir({ titulo: `Tirar "${lista.titulo}"?`, texto: 'A lista e os itens saem da casa e não dá para desfazer. Os pontos das faxinas já feitas ficam.', acao: 'Tirar a lista', aoConfirmar: () => { useAppStore.getState().removerLista(lista.id); aoTirar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar a lista</button>}
      </>}

      {(tipo || lista) && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => lista || passo === 0 ? aoFechar() : ir(passo - 1)}>{lista || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{lista ? 'Salvar' : passo < 2 ? 'Continuar' : 'Criar a lista'}</button>
      </div>}
    </form>
    {confirmacao}
  </>;
}

/** Um número de 2 a 365 com menos e mais; o campo do meio também aceita digitar. */
function Contador({ rotulo, valor, apagado, aoMudar }: { rotulo: string; valor: number; apagado?: boolean; aoMudar: (valor: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const limitar = (numero: number) => Math.min(365, Math.max(2, Math.round(numero)));
  return <div className="mv-contador" data-apagado={apagado || undefined}>
    <button type="button" aria-label="Um dia a menos" onClick={() => aoMudar(limitar(valor - 1))} disabled={valor <= 2}><Minus size={18} aria-hidden="true" /></button>
    <label><input inputMode="numeric" aria-label={rotulo} value={texto ?? valor} onChange={e => { const so = e.target.value.replace(/\D/g, '').slice(0, 3); setTexto(so); if (Number(so) >= 2) aoMudar(limitar(Number(so))); }} onBlur={() => setTexto(null)} /><span>dias</span></label>
    <button type="button" aria-label="Um dia a mais" onClick={() => aoMudar(limitar(valor + 1))} disabled={valor >= 365}><Plus size={18} aria-hidden="true" /></button>
  </div>;
}

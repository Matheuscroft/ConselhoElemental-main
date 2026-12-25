/** As obras como quadros na parede (ADR-022, 25/12/2026). Tocar num quadro abre a página da obra. Nada aqui paga. */
import { useState } from 'react';
import { Camera, Play, Trash2 } from 'lucide-react';
import { dataCurta, tempo, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { quadrosDe, type Quadro } from '@/lib/atelie/galeria';
import { nomeDaSituacao, palavrasDe, situacoesDe } from '@/lib/atelie/palavras';
import { ideiasDe, midiasDe, type Arte, type SituacaoDaObra } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { CapaDaObra } from './CapaDaObra';
import { useDescartarFotosDoAtelie } from './Evolucao';

const loja = useAppStore.getState;
const sessoesEmTexto = (quadro: Quadro) => `${tempo(quadro.minutos)} em ${quadro.sessoes === 1 ? '1 sessão' : `${quadro.sessoes} sessões`}`;

export function Galeria({ arte, aoPraticar, aoVerFotos }: { arte: Arte; aoPraticar: (obraId: string) => void; aoVerFotos: (obraId: string) => void }) {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [filtro, setFiltro] = useState<SituacaoDaObra | ''>(''), [abertaId, setAbertaId] = useState(''), [titulo, setTitulo] = useState(''), [erro, setErro] = useState('');
  const palavras = palavrasDe(arte.tipo), quadros = quadrosDe(itens, registros, arte.id), aberta = quadros.find(quadro => quadro.obra.id === abertaId);
  const presentes = situacoesDe(arte.tipo).map(item => ({ ...item, quantas: quadros.filter(quadro => quadro.obra.situacao === item.id).length })).filter(item => item.quantas > 0);
  const ativo = presentes.some(item => item.id === filtro) ? filtro : '', visiveis = ativo ? quadros.filter(quadro => quadro.obra.situacao === ativo) : quadros;
  const adicionar = () => { const falha = tentar(() => loja().addObra(arte.id, { titulo })); setErro(falha); if (!falha) { setTitulo(''); setFiltro(''); } };

  return <div className="liceu-form">
    {presentes.length > 1 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Mostrar">
      <button type="button" aria-pressed={!ativo} onClick={() => setFiltro('')}>Tudo ({quadros.length})</button>
      {presentes.map(item => <button key={item.id} type="button" aria-pressed={ativo === item.id} onClick={() => setFiltro(item.id)}>{item.nome} ({item.quantas})</button>)}
    </div>}
    {quadros.length > 0 ? <ul className="obra-parede">{visiveis.map(quadro => <li key={quadro.obra.id}>
      <button type="button" className="obra-moldura" onClick={() => setAbertaId(quadro.obra.id)}>
        <CapaDaObra obra={quadro.obra} tipo={arte.tipo} foto={quadro.foto} />
        <span className="obra-placa"><strong>{quadro.obra.titulo}</strong><small>{nomeDaSituacao(arte.tipo, quadro.obra.situacao)}{quadro.minutos > 0 && ` · ${tempo(quadro.minutos)}`}</small></span>
      </button>
    </li>)}</ul> : <p className="liceu-nota">A parede está vazia. O que você quer aprender, fazer ou já fez entra aqui como um quadro.</p>}
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); adicionar(); }}>
      <label className="ds-campo"><span>{palavras.nova}</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} placeholder={palavras.exemplo} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="secundario">Pendurar na parede</button>
    </form>
    {aberta && <PaginaDaObra key={aberta.obra.id} arte={arte} quadro={aberta} aoFechar={() => setAbertaId('')} aoPraticar={() => { setAbertaId(''); aoPraticar(aberta.obra.id); }} aoVerFotos={() => { setAbertaId(''); aoVerFotos(aberta.obra.id); }} />}
  </div>;
}

function PaginaDaObra({ arte, quadro, aoFechar, aoPraticar, aoVerFotos }: { arte: Arte; quadro: Quadro; aoFechar: () => void; aoPraticar: () => void; aoVerFotos: () => void }) {
  const { obra } = quadro, itens = useAppStore(state => state.atelieItens), descartar = useDescartarFotosDoAtelie(), [pedir, confirmacao] = useConfirmar();
  const [titulo, setTitulo] = useState(obra.titulo), [notas, setNotas] = useState(obra.notas ?? ''), [erro, setErro] = useState('');
  const ideias = ideiasDe(itens, obra.id), midias = midiasDe(itens, obra.id), mudou = titulo.trim() !== obra.titulo || notas.trim() !== (obra.notas ?? '');
  const salvar = (mudancas: { situacao?: SituacaoDaObra }) => setErro(tentar(() => loja().updateObra(obra.id, { titulo, notas, links: obra.links, ...mudancas })));
  return <Sheet open onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader><SheetTitle>{obra.titulo}</SheetTitle>
        <SheetDescription>{quadro.ultima ? `${sessoesEmTexto(quadro)}, a última em ${dataCurta(quadro.ultima)}.` : 'Nenhuma sessão ligada a ela ainda.'}</SheetDescription></SheetHeader>
      <form className="liceu-form atelie-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar({}); }}>
        <div className="obra-capa"><CapaDaObra obra={obra} tipo={arte.tipo} foto={quadro.foto} /></div>
        <div className="liceu-acoes liceu-acoes-centro">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={aoPraticar}><Play size={16} aria-hidden="true" />Começar sessão</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoVerFotos}><Camera size={16} aria-hidden="true" />Fotos e links{midias.length > 0 && ` (${midias.length})`}</button>
        </div>
        <fieldset className="ds-campo"><legend>Situação</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label={`Situação de ${obra.titulo}`}>{situacoesDe(arte.tipo).map(item => <button key={item.id} type="button" aria-pressed={obra.situacao === item.id} onClick={() => salvar({ situacao: item.id })}>{item.nome}</button>)}</div></fieldset>
        <label className="ds-campo"><span>Título</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} /></label>
        <label className="ds-campo"><span>Notas (opcional)</span><textarea rows={3} value={notas} onChange={e => setNotas(e.target.value)} maxLength={5000} placeholder="O que falta, onde travou, referências" /></label>
        {(obra.links?.length ?? 0) > 0 && <ul className="liceu-lista">{obra.links!.map(link => <li key={link}><a className="ds-elo" href={link} target="_blank" rel="noopener noreferrer">{link}</a></li>)}</ul>}
        {ideias.length > 0 && <section aria-label="Ideias ligadas"><h3 className="obra-subtitulo">Ideias ligadas</h3><ul className="obra-ideias">{ideias.map(ideia => <li key={ideia.id}>{ideia.texto}</li>)}</ul></section>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="secundario" disabled={!mudou}>Salvar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
            titulo: `Tirar "${obra.titulo}"?`, texto: `${midias.length ? 'Saem também as fotos e os links dela. ' : ''}As sessões já feitas continuam valendo${ideias.length ? ', e as ideias voltam para o caderno' : ''}.`, acao: 'Tirar',
            aoConfirmar: () => { descartar(midias); loja().removerObra(obra.id); aoFechar(); },
          })}><Trash2 size={16} aria-hidden="true" />Tirar</button>
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

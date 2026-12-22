import { useState } from 'react';
import { Landmark, Pencil, Star, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { profissionaisDe, servicosDe, type Manutencao, type Servico } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { CampoDeFotos, FotoDoEspelho, useDescartarFotosDoEspelho } from './Fotos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

const SEM_PROFISSIONAL = 'nenhum';
export const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
/** "35", "35,50" ou "R$ 35,50" em centavos; vazio é "sem valor"; o que não for número vira `NaN` para a loja recusar. */
export const emCentavos = (texto: string): number | null => {
  const limpo = texto.replace(/[^\d,.]/g, '').trim();
  if (!limpo) return null;
  const numero = Number(limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo);
  return Number.isFinite(numero) ? Math.round(numero * 100) : Number.NaN;
};
const emReais = (centavos?: number) => centavos ? (centavos / 100).toFixed(2).replace('.', ',') : '';

/**
 * O "Fui" de uma manutenção com profissional (ou a edição de um serviço): quem atendeu, o que foi feito, **o que você pediu**, o preço,
 * a nota e as fotos de referência e de resultado. Registrar conclui o ciclo do cuidado (base 5, um por dia); o resto não paga nada.
 */
export function FolhaDoServico({ manutencao, servico, aoFechar }: { manutencao: Manutencao; servico?: Servico; aoFechar: () => void }) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho();
  const profissionais = profissionaisDe(itens).filter(item => !item.arquivado || item.id === servico?.profissionalId);
  const hoje = dailyDateKey(new Date());
  const [dia, setDia] = useState(servico?.dia ?? hoje), [quem, setQuem] = useState(servico?.profissionalId ?? manutencao.profissionalId ?? SEM_PROFISSIONAL);
  const [titulo, setTitulo] = useState(servico?.titulo ?? manutencao.titulo), [pedido, setPedido] = useState(servico?.pedido ?? '');
  const [preco, setPreco] = useState(emReais(servico?.preco)), [nota, setNota] = useState(servico?.nota ?? '');
  const [referencia, setReferencia] = useState<string[]>(servico?.referencia ?? []), [resultado, setResultado] = useState<string[]>(servico?.resultado ?? []);
  const [enviadas, setEnviadas] = useState<string[]>([]), [erro, setErro] = useState('');
  const fechar = (guardou: boolean, fotosDoServico: readonly string[] = []) => {
    // Fotos enviadas nesta folha que não ficaram em nenhum serviço saem do servidor.
    descartar(enviadas.filter(foto => !guardou || !fotosDoServico.includes(foto)));
    aoFechar();
  };
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => {
      const comum = { profissionalId: quem === SEM_PROFISSIONAL ? null : quem, titulo, pedido, preco: valor, nota, referencia, resultado };
      if (servico) descartar(useAppStore.getState().updateServico(servico.id, comum));
      else useAppStore.getState().registrarServico({ manutencaoId: manutencao.id, dia, ...comum });
    });
    setErro(falha);
    if (!falha) fechar(true, [...referencia, ...resultado]);
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) fechar(false); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader>
        <SheetTitle>{servico ? 'Ajustar o serviço' : `Fui: ${manutencao.titulo}`}</SheetTitle>
        <SheetDescription>{servico ? 'Acerte o que foi pedido, o preço, a nota ou as fotos.' : 'Guarde o que você pediu e como ficou, para mostrar na cadeira da próxima vez.'}</SheetDescription>
      </SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {!servico && <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={hoje} required onChange={setDia} /></label>}
        <label className="ds-campo"><span>Com quem</span><Seletor rotulo="Com quem" value={quem} onChange={setQuem}
          opcoes={[{ valor: SEM_PROFISSIONAL, rotulo: 'Sem profissional cadastrado' }, ...profissionais.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>
        <label className="ds-campo"><span>O que foi feito</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} placeholder="Corte e barba" /></label>
        <label className="ds-campo"><span>O que você pediu</span><textarea value={pedido} onChange={e => setPedido(e.target.value)} maxLength={400} rows={3} placeholder="Máquina 2 dos lados, tesoura em cima" /></label>
        <CampoDeFotos rotulo="Foto de referência" fotos={referencia} aoMudar={setReferencia} aoEnviar={foto => setEnviadas(antes => [...antes, foto])} />
        <CampoDeFotos rotulo="Foto do resultado" fotos={resultado} aoMudar={setResultado} aoEnviar={foto => setEnviadas(antes => [...antes, foto])} />
        <label className="ds-campo"><span>Preço (opcional)</span><input value={preco} onChange={e => setPreco(e.target.value)} inputMode="decimal" placeholder="35,00" disabled={!!servico?.noCofre} />
          {servico?.noCofre && <small>Este valor já está no Cofre; acerte lá.</small>}</label>
        <label className="ds-campo"><span>Como ficou (opcional)</span><input value={nota} onChange={e => setNota(e.target.value)} maxLength={200} placeholder="Ficou bom, só curto demais atrás" /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">{servico ? 'Salvar' : 'Registrar o "Fui"'}</button>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Os serviços de um cuidado: o que deu certo no alto (com a foto para mostrar na cadeira), depois os outros. */
export function ServicosDaManutencao({ manutencao }: { manutencao: Manutencao }) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho();
  const servicos = servicosDe(itens, manutencao.id), [aberto, setAberto] = useState(false), [editando, setEditando] = useState<Servico | null>(null), [erro, setErro] = useState('');
  if (!servicos.length) return null;
  const nomeDe = (servico: Servico) => profissionaisDe(itens).find(item => item.id === servico.profissionalId)?.nome;
  const certo = servicos.find(item => item.estrela);
  const mostrar = aberto ? servicos : certo ? [certo] : servicos.slice(0, 1);
  return <div className="espelho-servicos">
    <ul className="espelho-servicos-lista" aria-label={`Serviços de ${manutencao.titulo}`}>{mostrar.map(servico => <li key={servico.id} className="espelho-servico" data-estrela={servico.estrela ? 'sim' : undefined}>
      <div>
        {servico.estrela && <small className="espelho-certo"><Star size={12} aria-hidden="true" />O que deu certo</small>}
        <strong>{dataCurta(servico.dia)} · {servico.titulo}</strong>
        <small>{[nomeDe(servico), servico.preco ? reais(servico.preco) : null].filter(Boolean).join(' · ')}</small>
        {servico.pedido && <small>Pedi: {servico.pedido}</small>}
        {servico.nota && <small>Ficou: {servico.nota}</small>}
        {(servico.referencia?.length || servico.resultado?.length) ? <div className="espelho-fotos-lista">
          {(servico.referencia ?? []).map(foto => <FotoDoEspelho key={foto} foto={foto} alt={`Referência do serviço de ${dataCurta(servico.dia)}`} />)}
          {(servico.resultado ?? []).map(foto => <FotoDoEspelho key={foto} foto={foto} alt={`Resultado do serviço de ${dataCurta(servico.dia)}`} />)}
        </div> : null}
      </div>
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-pressed={!!servico.estrela} aria-label={servico.estrela ? 'Tirar a estrela deste serviço' : 'Marcar como o que deu certo'}
          onClick={() => useAppStore.getState().estrelarServico(servico.id, !servico.estrela)}><Star size={16} aria-hidden="true" /></button>
        {servico.preco && !servico.noCofre ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setErro(tentar(() => useAppStore.getState().lancarServicoNoCofre(servico.id)))}><Landmark size={16} aria-hidden="true" />Lançar no Cofre</button>
          : servico.noCofre ? <small>No Cofre</small> : null}
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label="Ajustar o serviço" onClick={() => setEditando(servico)}><Pencil size={16} aria-hidden="true" /></button>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label="Apagar o serviço" onClick={() => {
          if (!window.confirm('Apagar este serviço e as fotos dele? Os pontos do "Fui" ficam.')) return;
          setErro(tentar(() => descartar(useAppStore.getState().removerServico(servico.id))));
        }}><Trash2 size={16} aria-hidden="true" /></button>
      </div>
    </li>)}</ul>
    {servicos.length > mostrar.length || aberto ? <button type="button" className="ds-elo" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Mostrar só o principal' : `Ver os ${servicos.length} serviços`}</button> : null}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {editando && <FolhaDoServico manutencao={manutencao} servico={editando} aoFechar={() => setEditando(null)} />}
  </div>;
}

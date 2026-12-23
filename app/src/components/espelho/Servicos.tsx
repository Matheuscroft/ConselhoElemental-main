import { useState } from 'react';
import { Plus, ScrollText, Star } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ferramentaDaFuncao } from '@/lib/espelho/ferramentas';
import { fotosDoServico, profissionaisDe, servicosDe, type Manutencao, type Servico } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { CampoDeFotos, FotoDoEspelho, useDescartarFotosDoEspelho } from './Fotos';
import { FolhaDoProfissional } from './Profissionais';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

export const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
/** "35", "35,50" ou "R$ 35,50" em centavos; vazio é "sem valor"; o que não for número vira `NaN` para a loja recusar. */
export const emCentavos = (texto: string): number | null => {
  const limpo = texto.replace(/[^\d,.]/g, '').trim();
  if (!limpo) return null;
  const numero = Number(limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo);
  return Number.isFinite(numero) ? Math.round(numero * 100) : Number.NaN;
};
const emReais = (centavos?: number) => centavos ? (centavos / 100).toFixed(2).replace('.', ',') : '';

const PASSOS = ['A visita', 'O pedido', 'O resultado'] as const;

/**
 * O "Fui" de um cuidado com profissional (ou o ajuste de uma visita), em três passos: quando e com quem, **o que você pediu** e como
 * ficou, com as fotos. Registrar conclui o ciclo do cuidado (base 5, um por dia); o resto não paga nada.
 */
export function FolhaDoServico({ manutencao, servico, aoFechar, aoRegistrar }: { manutencao: Manutencao; servico?: Servico; aoFechar: () => void; /** Só no "Fui" novo. */ aoRegistrar?: (dia: string) => void }) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho();
  const profissionais = profissionaisDe(itens).filter(item => !item.arquivado || item.id === servico?.profissionalId), anterior = servicosDe(itens, manutencao.id).find(item => item.id !== servico?.id && item.pedido);
  const hoje = dailyDateKey(new Date()), { passo, ir, falha, setFalha, raiz, pergunta } = usePassos();
  const [dia, setDia] = useState(servico?.dia ?? hoje), [quem, setQuem] = useState<string | null>(servico ? servico.profissionalId ?? null : manutencao.profissionalId ?? null), [cadastrando, setCadastrando] = useState(false);
  const [titulo, setTitulo] = useState(servico?.titulo ?? manutencao.titulo), [pedido, setPedido] = useState(servico?.pedido ?? '');
  const [preco, setPreco] = useState(emReais(servico?.preco)), [nota, setNota] = useState(servico?.nota ?? '');
  const [referencia, setReferencia] = useState<string[]>(servico?.referencia ?? []), [resultado, setResultado] = useState<string[]>(servico?.resultado ?? []);
  const [enviadas, setEnviadas] = useState<string[]>([]);
  const fechar = (fotosDaVisita: readonly string[] | null) => {
    // Fotos enviadas nesta folha que não ficaram em nenhuma visita saem do servidor.
    descartar(enviadas.filter(foto => !fotosDaVisita?.includes(foto)));
    if (fotosDaVisita && !servico && aoRegistrar) aoRegistrar(dia); else aoFechar();
  };
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) return ir(2, { campo: 'preco', mensagem: 'Informe um valor válido, como 35,00.' });
    const erro = tentar(() => {
      const comum = { profissionalId: quem, titulo, pedido, preco: valor, nota, referencia, resultado };
      if (servico) descartar(useAppStore.getState().updateServico(servico.id, comum));
      else useAppStore.getState().registrarServico({ manutencaoId: manutencao.id, dia, ...comum });
    });
    if (erro) return /valor/i.test(erro) ? ir(2, { campo: 'preco', mensagem: erro }) : setFalha({ campo: '', mensagem: erro });
    fechar([...referencia, ...resultado]);
  };
  return <Dialog open onOpenChange={aberta => { if (!aberta) fechar(null); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha">
      <DialogHeader><DialogTitle>{servico ? 'Ajustar a visita' : manutencao.titulo}</DialogTitle><DialogDescription className="sr-only">Três passos: a visita, o pedido e o resultado. Só o primeiro é preciso.</DialogDescription></DialogHeader>
      <PassosDoGuia titulos={PASSOS} atual={passo} aoIr={qual => ir(qual)} />
      <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (servico || passo === 2) salvar(); else ir(passo + 1); }}>
        <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{['Quando e com quem?', 'O que você pediu?', 'Como ficou?'][passo]}</h3>

        {passo === 0 && <>
          {servico ? <p className="liceu-nota">Visita de {dataCurta(servico.dia)}.</p> : <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={hoje} required onChange={setDia} /></label>}
          <div className="ds-campo"><span>Com quem</span>
            {profissionais.length > 0 && <div className="ev-pessoas" role="group" aria-label="Com quem">{profissionais.map(item => <button key={item.id} type="button" aria-pressed={quem === item.id} onClick={() => setQuem(quem === item.id ? null : item.id)}>
              <Retrato ferramenta={ferramentaDaFuncao(item.funcao)} /><span><strong>{item.nome}</strong>{item.lugar && <small>{item.lugar}</small>}</span></button>)}</div>}
            <button type="button" className="ds-elo ev-novo-elo" onClick={() => setCadastrando(true)}><Plus size={16} aria-hidden="true" />Cadastrar alguém</button></div>
          {!servico && <button type="button" className="ds-elo ev-novo-elo" onClick={salvar}>Registrar só a visita, sem detalhes</button>}
        </>}

        {passo === 1 && <>
          {anterior?.pedido && pedido !== anterior.pedido && <button type="button" className="ev-repetir" onClick={() => setPedido(anterior.pedido ?? '')}><small>{anterior.estrela ? 'O que deu certo' : `Em ${dataCurta(anterior.dia)}`}</small>{anterior.pedido}<b>Usar este</b></button>}
          <label className="ds-campo"><span>O pedido</span><textarea value={pedido} onChange={e => setPedido(e.target.value)} maxLength={400} rows={4} placeholder="Máquina 2 dos lados, tesoura em cima" /><small>É o que aparece quando você toca em "Mostrar na cadeira".</small></label>
          <label className="ds-campo"><span>O que foi feito</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} autoComplete="off" placeholder="Corte e barba" /></label>
          <CampoDeFotos rotulo="Foto de referência" fotos={referencia} aoMudar={setReferencia} aoEnviar={foto => setEnviadas(antes => [...antes, foto])} />
        </>}

        {passo === 2 && <>
          <label className="ds-campo"><span>Sua opinião (opcional)</span><input value={nota} onChange={e => setNota(e.target.value)} maxLength={200} autoComplete="off" placeholder="Bom, só curto demais atrás" /></label>
          <CampoDeFotos rotulo="Foto do resultado" fotos={resultado} aoMudar={setResultado} aoEnviar={foto => setEnviadas(antes => [...antes, foto])} />
          <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Preço (opcional)</span><input value={preco} onChange={e => { setPreco(e.target.value); setFalha(null); }} inputMode="decimal" autoComplete="off" placeholder="35,00" disabled={!!servico?.noCofre} {...marca} />
            {servico?.noCofre && <small>Este valor já está no Cofre; acerte lá.</small>}</label>}</Campo>
        </>}

        <div className="ds-folha-pe liceu-pe">
          {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => servico || passo === 0 ? fechar(null) : ir(passo - 1)}>{servico || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
          <button type="submit" className="ds-botao" data-tipo="primario">{servico ? 'Salvar' : passo < 2 ? 'Continuar' : 'Registrar'}</button>
        </div>
      </form>
      {cadastrando && <FolhaDoProfissional profissional={null} aoFechar={() => setCadastrando(false)} aoSalvar={setQuem} />}
    </DialogContent>
  </Dialog>;
}

/** As visitas de um cuidado, na ficha: o que deu certo no alto, pronto para mostrar na cadeira, e depois as outras. */
export function ServicosDaManutencao({ manutencao, aoEditar, aoMostrar }: { manutencao: Manutencao; aoEditar: (servico: Servico) => void; aoMostrar: (servico: Servico) => void }) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho(), [pedir, confirmacao] = useConfirmar();
  const servicos = servicosDe(itens, manutencao.id), [todas, setTodas] = useState(false), [erro, setErro] = useState('');
  if (!servicos.length) return null;
  const nomeDe = (servico: Servico) => profissionaisDe(itens).find(item => item.id === servico.profissionalId)?.nome;
  const principal = servicos.find(item => item.estrela) ?? servicos[0], outras = servicos.filter(item => item !== principal);
  const visita = (servico: Servico) => {
    const fotos = fotosDoServico(servico), quando = dataCurta(servico.dia);
    return <article className="ev-visita" data-certo={servico.estrela || undefined}>
      <header>
        <div><small>{[quando, nomeDe(servico), servico.preco ? reais(servico.preco) : ''].filter(Boolean).join(' · ')}</small><strong>{servico.titulo}</strong></div>
        <button type="button" aria-pressed={!!servico.estrela} aria-label={servico.estrela ? `Tirar a estrela da visita de ${quando}` : `Marcar a visita de ${quando} como a que deu certo`} onClick={() => useAppStore.getState().estrelarServico(servico.id, !servico.estrela)}><Star size={20} aria-hidden="true" /></button>
      </header>
      {servico.pedido && <blockquote>{servico.pedido}</blockquote>}
      {servico.nota && <p>Sua opinião: {servico.nota}</p>}
      {fotos.length > 0 && <div className="espelho-fotos-lista">{fotos.map((foto, i) => <FotoDoEspelho key={foto} foto={foto} alt={`${i < (servico.referencia?.length ?? 0) ? 'Referência' : 'Resultado'} da visita de ${quando}`} />)}</div>}
      {servico === principal && (servico.pedido || fotos.length > 0) && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoMostrar(servico)}><ScrollText size={16} aria-hidden="true" />Mostrar na cadeira</button>}
      <footer>
        <button type="button" className="ds-elo" aria-label={`Ajustar a visita de ${quando}`} onClick={() => aoEditar(servico)}>Ajustar</button>
        {servico.noCofre ? <small>No Cofre</small> : servico.preco ? <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => useAppStore.getState().lancarServicoNoCofre(servico.id)))}>Lançar no Cofre</button> : null}
        <button type="button" className="ds-elo" aria-label={`Apagar a visita de ${quando}`} onClick={() => pedir({ titulo: `Apagar a visita de ${quando}?`, texto: 'O pedido, a nota e as fotos dela somem e não dá para desfazer. Os pontos do "Fui" ficam.', acao: 'Apagar a visita', aoConfirmar: () => setErro(tentar(() => descartar(useAppStore.getState().removerServico(servico.id)))) })}>Apagar</button>
      </footer>
    </article>;
  };
  return <section className="ev-visitas" aria-labelledby="ficha-visitas">
    <h3 id="ficha-visitas">{principal.estrela ? 'O que deu certo' : 'A última visita'}</h3>
    {visita(principal)}
    {outras.length > 0 && <button type="button" className="ds-elo" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Esconder as outras visitas' : outras.length === 1 ? 'Ver a outra visita' : `Ver as outras ${outras.length} visitas`}</button>}
    {todas && <ul className="ev-lista-visitas">{outras.map(servico => <li key={servico.id}>{visita(servico)}</li>)}</ul>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {confirmacao}
  </section>;
}

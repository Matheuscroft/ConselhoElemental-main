import { useState } from 'react';
import { Droplet, Landmark, ListPlus, ListX, Pencil, Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { comoEsta, duracaoEmDias, duracaoReal, restaNoPote, situacaoDoProduto, tipoDeProduto } from '@/lib/espelho/prateleira';
import { FUNCIONOU, type Funcionou, type Produto } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import { emCentavos, reais } from './Servicos';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

const DIA = 86_400_000;
const entre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00`) - Date.parse(`${de}T12:00:00`)) / DIA);

/** A ficha de um produto: o pote aberto em números, se funcionou e os potes que já passaram. */
export function FichaDoProduto({ produto, aoFechar, aoAbrirPote, aoAjustar }: { produto: Produto; aoFechar: () => void; aoAbrirPote: () => void; aoAjustar: () => void }) {
  const hoje = dailyDateKey(new Date()), situacao = situacaoDoProduto(produto, hoje), resta = restaNoPote(produto, situacao), dura = duracaoEmDias(produto), real = duracaoReal(produto);
  const potes = [...produto.potes].sort((a, b) => b.aberto.localeCompare(a.aberto)), maior = Math.max(1, ...potes.map(pote => entre(pote.aberto, pote.acabou ?? hoje)));
  const [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar(), loja = () => useAppStore.getState();
  const julgar = (funcionou: Funcionou) => setErro(tentar(() => loja().updateProduto(produto.id, { nome: produto.nome, tipo: produto.tipo, ativo: produto.ativo, validadeMeses: produto.validadeMeses ?? null, duracaoDias: produto.duracaoDias ?? null, nota: produto.nota, funcionou: produto.funcionou === funcionou ? null : funcionou })));
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha ev-ficha">
      <DialogHeader className="ev-ficha-topo">
        <Retrato produto={produto.tipo} fracao={resta ?? undefined} tamanho="grande" />
        <DialogTitle>{produto.nome}</DialogTitle>
        <DialogDescription>{[tipoDeProduto(produto.tipo)?.nome, produto.ativo].filter(Boolean).join(' · ')}</DialogDescription>
      </DialogHeader>
      <p className="ev-estado" data-atencao={situacao.vencido || situacao.perto || undefined}>{comoEsta(situacao)}{situacao.validade && <small>{situacao.vencido ? 'Valia até' : 'Depois de aberto, vale até'} {dataCurta(situacao.validade)}</small>}</p>
      <dl className="ev-numeros">
        <div><dd>{situacao.aberto ? entre(situacao.aberto.aberto, hoje) : '–'}</dd><dt>dias aberto</dt></div>
        <div><dd>{situacao.faltam === null ? '–' : Math.max(0, situacao.faltam)}</dd><dt>dias que restam</dt></div>
        <div><dd>{dura ?? '–'}</dd><dt>{real !== null ? 'dias dura, em média' : 'dias dura, pela sua conta'}</dt></div>
      </dl>
      {situacao.aberto && dura === null && <p className="ev-oferta">Quantos dias um pote dura? <button type="button" className="ds-elo" onClick={aoAjustar}>Contar os dias</button></p>}
      <div className="ev-ficha-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={aoAbrirPote}><Droplet size={18} aria-hidden="true" />{situacao.aberto ? 'Abri outro' : 'Abri um'}</button>
        {situacao.aberto && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setErro(tentar(() => loja().acabarPote(produto.id)))}>Acabou</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!!produto.naLista} onClick={() => loja().porNaListaDeCompras(produto.id, !produto.naLista)}>{produto.naLista ? <ListX size={16} aria-hidden="true" /> : <ListPlus size={16} aria-hidden="true" />}{produto.naLista ? 'Tirar da lista' : 'Pôr na lista'}</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
      </div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}

      <section className="ev-vezes" aria-labelledby="produto-funcionou">
        <h3 id="produto-funcionou">Funcionou para você?</h3>
        <div className="ds-fichas ds-fichas--linha ev-meio" role="group" aria-labelledby="produto-funcionou">{FUNCIONOU.map(opcao => <button key={opcao.id} type="button" aria-pressed={produto.funcionou === opcao.id} onClick={() => julgar(opcao.id)}>{opcao.rotulo}</button>)}</div>
        {produto.nota && <p className="ev-nota">{produto.nota}</p>}
      </section>

      {potes.length > 0 && <section className="ev-vezes" aria-labelledby="produto-potes">
        <h3 id="produto-potes">{potes.length === 1 ? 'O pote' : `Os ${potes.length} potes`}</h3>
        <ul className="ev-potes">{potes.map(pote => { const dias = entre(pote.aberto, pote.acabou ?? hoje); return <li key={pote.id} data-aberto={!pote.acabou || undefined}>
          <div><strong>{dias === 1 ? '1 dia' : `${dias} dias`}</strong><span>{dataCurta(pote.aberto)} até {pote.acabou ? dataCurta(pote.acabou) : 'hoje'}{pote.preco ? ` · ${reais(pote.preco)}` : ''}</span></div>
          <button type="button" className="ev-apagar" aria-label={`Apagar o pote de ${dataCurta(pote.aberto)}`} onClick={() => pedir({ titulo: 'Apagar este pote?', texto: `O registro de ${dataCurta(pote.aberto)} sai da conta de quanto dura${pote.noCofre ? '. O gasto lançado no Cofre fica lá' : ''}. Não dá para desfazer.`, acao: 'Apagar o pote', aoConfirmar: () => loja().removerPote(produto.id, pote.id) })}><Trash2 size={16} aria-hidden="true" /></button>
          <i aria-hidden="true"><b style={{ inlineSize: `${Math.max(3, dias / maior * 100)}%` }} /></i>
          {pote.preco && !pote.noCofre ? <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => loja().lancarPoteNoCofre(produto.id, pote.id)))}><Landmark size={14} aria-hidden="true" />Lançar no Cofre</button> : pote.noCofre ? <small>No Cofre</small> : null}
        </li>; })}</ul>
      </section>}
      {confirmacao}
    </DialogContent>
  </Dialog>;
}

/** "Abri um": quando abriu e, se quiser, quanto custou (para poder lançar no Cofre). */
export function FolhaDoPote({ produto, aoFechar, aoRegistrar }: { produto: Produto; aoFechar: () => void; aoRegistrar: () => void }) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha"><FormularioDoPote produto={produto} aoFechar={aoFechar} aoRegistrar={aoRegistrar} /></DialogContent>
  </Dialog>;
}
function FormularioDoPote({ produto, aoFechar, aoRegistrar }: { produto: Produto; aoFechar: () => void; aoRegistrar: () => void }) {
  const hoje = dailyDateKey(new Date()), [dia, setDia] = useState(hoje), [preco, setPreco] = useState(''), { falha, setFalha, raiz } = usePassos(), aberto = situacaoDoProduto(produto, hoje).aberto;
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) return setFalha({ campo: 'preco', mensagem: 'Informe um valor válido, como 35,00.' });
    const erro = tentar(() => useAppStore.getState().abrirPote(produto.id, dia, valor));
    if (erro) setFalha({ campo: /valor/i.test(erro) ? 'preco' : 'dia', mensagem: erro }); else aoRegistrar();
  };
  return <>
    <DialogHeader><DialogTitle>{aberto ? 'Abri outro' : 'Abri um'}</DialogTitle><DialogDescription className="sr-only">Quando abriu e quanto custou.</DialogDescription></DialogHeader>
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <p className="ev-escolhido"><Retrato produto={produto.tipo} /><strong>{produto.nome}</strong></p>
      {aberto && <p className="ev-oferta">O pote de {dataCurta(aberto.aberto)} fecha neste mesmo dia.</p>}
      <Campo nome="dia" falha={falha}>{marca => <label className="ds-campo" {...marca}><span>Quando abriu</span><CampoDeData rotulo="Quando abriu" value={dia} max={hoje} required onChange={valor => { setDia(valor); setFalha(null); }} /></label>}</Campo>
      <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Quanto custou, se quiser</span><input value={preco} onChange={e => { setPreco(e.target.value); setFalha(null); }} inputMode="decimal" autoComplete="off" placeholder="35,00" {...marca} /><small>Fica só aqui, até você lançar no Cofre.</small></label>}</Campo>
      <div className="ds-folha-pe liceu-pe">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">Registrar</button>
      </div>
    </form>
  </>;
}

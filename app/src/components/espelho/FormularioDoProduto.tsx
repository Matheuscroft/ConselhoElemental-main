import { useState } from 'react';
import { Archive, Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { tentar } from '@/components/liceu/comum';
import { Contador } from '@/components/morada/Contador';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { duracaoReal, VALIDADES_EM_MESES, tipoDeProduto, tiposVisiveis } from '@/lib/espelho/prateleira';
import type { AjustesDoEspelho, Produto } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import { emCentavos } from './Servicos';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

const DURACOES = [30, 45, 60, 90, 180], MAIOR_DURACAO = 1095;
interface Entrada { produto: Produto | null; /** O tipo já escolhido na tela. */ comecarPor?: string; ajustes: AjustesDoEspelho; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }

/** Novo produto, ou o ajuste de um que existe, em três passos: o que é, quanto dura e o pote (ou as anotações). */
export function FormularioDoProduto(props: Entrada) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) props.aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha"><Formulario {...props} /></DialogContent>
  </Dialog>;
}

/** O potinho aberto da embalagem, com os meses escritos dentro. */
const Potinho = ({ meses }: { meses: number | null }) => <svg className="ev-potinho" viewBox="0 0 48 44" aria-hidden="true"><path d="M7 20h34v17a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4Z M4 15h40v5H4Z M9 10 36 2l2 5-27 8" /><text x="24" y="35" textAnchor="middle">{meses ? `${meses}M` : '?'}</text></svg>;

function Formulario({ produto, comecarPor, ajustes, aoFechar, aoSalvar, aoTirar }: Entrada) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), [pedir, confirmacao] = useConfirmar(), hoje = dailyDateKey(new Date());
  const [tipo, setTipo] = useState<string | undefined>(produto?.tipo ?? comecarPor), [nome, setNome] = useState(produto?.nome ?? ''), [ativo, setAtivo] = useState(produto?.ativo ?? '');
  const [validade, setValidade] = useState<number | null>(produto?.validadeMeses ?? null), [dura, setDura] = useState<number | null>(produto?.duracaoDias ?? null), [nota, setNota] = useState(produto?.nota ?? '');
  const [abriu, setAbriu] = useState<'nao' | 'hoje' | 'antes'>('hoje'), [dia, setDia] = useState(''), [preco, setPreco] = useState(''), real = produto ? duracaoReal(produto) : null;
  const titulos = ['Produto', 'Duração', produto ? 'Notas' : 'Pote'], tipos = tiposVisiveis(ajustes.interruptores), mostra = produto && !tipos.some(item => item.id === produto.tipo) ? [...tipos, tipoDeProduto(produto.tipo)!].filter(Boolean) : tipos;
  const salvar = () => {
    const valor = emCentavos(preco), quando = abriu === 'hoje' ? hoje : dia;
    if (!nome.trim()) return ir(0, { campo: 'nome', mensagem: 'Dê um nome ao produto.' });
    if (!produto && abriu !== 'nao') {
      if (Number.isNaN(valor)) return setFalha({ campo: 'preco', mensagem: 'Informe um valor válido, como 35,00.' });
      if (!quando) return setFalha({ campo: 'dia', mensagem: 'Escolha o dia em que abriu.' });
    }
    let id = produto?.id ?? '';
    const erro = tentar(() => {
      const loja = useAppStore.getState(), entrada = { nome, tipo: tipo ?? 'outro', ativo, validadeMeses: validade, duracaoDias: dura, funcionou: produto?.funcionou ?? null, nota };
      if (produto) loja.updateProduto(produto.id, entrada); else { id = loja.addProduto(entrada).id; if (abriu !== 'nao') loja.abrirPote(id, quando, valor); }
    });
    if (!erro) return aoSalvar(id);
    if (/nome/i.test(erro)) ir(0, { campo: 'nome', mensagem: erro }); else setFalha({ campo: '', mensagem: erro });
  };
  const seguir = () => {
    if (passo === 0 && !nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Dê um nome ao produto.' });
    if (passo === 2) return salvar();
    ir(passo + 1);
  };

  return <>
    <DialogHeader><DialogTitle>{produto ? 'Ajustar o produto' : 'Novo produto'}</DialogTitle><DialogDescription className="sr-only">Três passos: o produto, quanto dura e {produto ? 'as notas' : 'o pote aberto'}.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={titulos} atual={passo} aoIr={produto ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (produto) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{[tipo && !produto ? 'Como ele se chama?' : 'O que é?', 'Quanto tempo ele dura?', produto ? 'O que vale lembrar?' : 'Já abriu um?'][passo]}</h3>

      {passo === 0 && <>
        {tipo && !produto ? <button type="button" className="ev-escolhido ev-trocar" onClick={() => setTipo(undefined)}><Retrato produto={tipo} /><strong>{tipoDeProduto(tipo)?.nome}</strong><span>Trocar</span></button>
          : <ul className="ds-fichas ev-escolha" data-colunas="3">{mostra.map(item => <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => { setTipo(item.id); setFalha(null); }}><Retrato produto={item.id} />{item.nome}</button></li>)}</ul>}
        {(tipo || produto) && <>
          <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Protetor da manhã" {...marca} /></label>}</Campo>
          <label className="ds-campo"><span>Ativo principal, se quiser</span><input value={ativo} onChange={e => setAtivo(e.target.value)} maxLength={80} autoComplete="off" placeholder="FPS 50" /></label>
        </>}
      </>}

      {passo === 1 && <>
        <div className="ds-campo"><span>Validade depois de aberto</span>
          <div className="ds-fichas ev-validades" role="radiogroup" aria-label="Validade depois de aberto">{[...VALIDADES_EM_MESES, null].map(meses => <button key={meses ?? 'nao'} type="button" role="radio" aria-checked={validade === meses} aria-label={meses ? `${meses} meses` : 'Não sei'} onClick={() => setValidade(meses)}><Potinho meses={meses} />{meses ? `${meses} meses` : 'Não sei'}</button>)}</div>
          <small>É o número dentro do potinho aberto, na embalagem.</small></div>
        <div className="ds-campo"><span>Um pote acaba em quantos dias?</span>
          <Contador rotulo="Dias que um pote dura" valor={dura ?? 60} apagado={dura === null} maximo={MAIOR_DURACAO} aoMudar={setDura} />
          <div className="ds-fichas ds-fichas--linha ev-meio" role="group" aria-label="Durações comuns">{DURACOES.map(dias => <button key={dias} type="button" aria-pressed={dura === dias} onClick={() => setDura(dias)}>{dias} dias</button>)}<button type="button" aria-pressed={dura === null} onClick={() => setDura(null)}>Não sei</button></div>
          <small>{real !== null ? `Pelos seus potes, um dura uns ${real} dias. A conta já usa esse número.` : 'Depois de dois potes, a conta passa a usar a sua média de verdade.'}</small></div>
      </>}

      {passo === 2 && !produto && <>
        <div className="ds-fichas" data-colunas="3" role="radiogroup" aria-label="Já abriu um?">{([['hoje', 'Abri hoje'], ['antes', 'Abri outro dia'], ['nao', 'Ainda não']] as const).map(([id, rotulo]) => <button key={id} type="button" role="radio" aria-checked={abriu === id} onClick={() => { setAbriu(id); setFalha(null); }}>{rotulo}</button>)}</div>
        {abriu === 'antes' && <Campo nome="dia" falha={falha}>{marca => <label className="ds-campo" {...marca}><span>Quando abriu</span><CampoDeData rotulo="Quando abriu" value={dia} max={hoje} vazio="Escolher o dia" onChange={valor => { setDia(valor); setFalha(null); }} /></label>}</Campo>}
        {abriu !== 'nao' && <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Quanto custou, se quiser</span><input value={preco} onChange={e => { setPreco(e.target.value); setFalha(null); }} inputMode="decimal" autoComplete="off" placeholder="35,00" {...marca} /></label>}</Campo>}
      </>}

      {passo === 2 && produto && <>
        <label className="ds-campo"><span>Nota</span><textarea value={nota} onChange={e => setNota(e.target.value)} maxLength={300} rows={3} placeholder="Deixou o cabelo leve" /></label>
        <div className="ev-fim">
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarProduto(produto.id, true); aoTirar?.(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar "${produto.nome}"?`, texto: 'O produto sai com todos os potes dele, e não dá para desfazer. O que já foi lançado no Cofre fica lá.', acao: 'Tirar o produto', aoConfirmar: () => { useAppStore.getState().removerProduto(produto.id); aoTirar?.(); } })}><Trash2 size={16} aria-hidden="true" />Tirar</button>
        </div>
      </>}

      {(tipo || produto) && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => produto || passo === 0 ? aoFechar() : ir(passo - 1)}>{produto || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{produto ? 'Salvar' : passo < 2 ? 'Continuar' : 'Guardar'}</button>
      </div>}
    </form>
    {confirmacao}
  </>;
}

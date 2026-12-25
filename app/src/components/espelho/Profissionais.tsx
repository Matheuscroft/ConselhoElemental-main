import { useState } from 'react';
import { Archive, Plus, Trash2 } from 'lucide-react';
import { Campo, type Falha } from '@/components/liceu/Campo';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ferramentaDaFuncao } from '@/lib/espelho/ferramentas';
import { FUNCOES, profissionaisDe, rotuloDaFuncao, type FuncaoDoProfissional, type Profissional } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import { emCentavos, reais } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

/** Quem cuida de mim: aparece quando há alguém cadastrado ou um cuidado feito com profissional. */
export function QuemCuida() {
  const itens = useAppStore(state => state.espelhoItens), pessoas = profissionaisDe(itens), ativas = pessoas.filter(item => !item.arquivado), arquivadas = pessoas.filter(item => item.arquivado);
  const [editando, setEditando] = useState<Profissional | 'novo' | null>(null), [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  if (!pessoas.length && !itens.some(item => item.kind === 'manutencao' && !item.arquivado && item.quem === 'profissional')) return null;
  return <section className="ds-moldura" aria-labelledby="espelho-pessoas">
    <h2 id="espelho-pessoas" className="ds-titulo-ornado">Quem cuida de mim</h2>
    {ativas.length > 0 ? <div className="ev-pessoas">{ativas.map(item => <button key={item.id} type="button" onClick={() => setEditando(item)}>
      <Retrato ferramenta={ferramentaDaFuncao(item.funcao)} />
      <span><strong>{item.nome}</strong><small>{[rotuloDaFuncao(item.funcao), item.lugar].filter(Boolean).join(' · ')}</small>{(item.contato || item.preco) && <small>{[item.contato, item.preco ? reais(item.preco) : ''].filter(Boolean).join(' · ')}</small>}</span>
    </button>)}</div> : <p className="liceu-nota ev-centro">Guarde o nome, o lugar e o contato de quem faz o seu corte ou a sua unha.</p>}
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Cadastrar alguém</button>
      {arquivadas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={mostrarArquivadas} onClick={() => setMostrarArquivadas(!mostrarArquivadas)}><Archive size={16} aria-hidden="true" />{mostrarArquivadas ? 'Esconder' : 'Ver'} arquivados ({arquivadas.length})</button>}
    </div>
    {mostrarArquivadas && <ul className="liceu-lista liceu-fios">{arquivadas.map(item => <li key={item.id} className="espelho-linha">
      <div><strong>{item.nome}</strong><small>Arquivado · as visitas continuam guardadas</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarProfissional(item.id, false)}>Voltar a usar</button>
    </li>)}</ul>}
    {editando && <FolhaDoProfissional profissional={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} />}
  </section>;
}

/** Cadastrar ou ajustar alguém: o que faz, o nome e como achar. */
export function FolhaDoProfissional({ profissional, aoFechar, aoSalvar }: { profissional: Profissional | null; aoFechar: () => void; aoSalvar?: (id: string) => void }) {
  const [nome, setNome] = useState(profissional?.nome ?? ''), [funcao, setFuncao] = useState<FuncaoDoProfissional>(profissional?.funcao ?? 'cabeleireiro'), [pedir, confirmacao] = useConfirmar();
  const [lugar, setLugar] = useState(profissional?.lugar ?? ''), [contato, setContato] = useState(profissional?.contato ?? '');
  const [preco, setPreco] = useState(profissional?.preco ? (profissional.preco / 100).toFixed(2).replace('.', ',') : ''), [falha, setFalha] = useState<Falha | null>(null);
  const salvar = () => {
    if (!nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Escreva o nome.' });
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) return setFalha({ campo: 'preco', mensagem: 'Informe um valor válido, como 35,00.' });
    let id = profissional?.id ?? '';
    const erro = tentar(() => {
      const entrada = { nome, funcao, lugar, contato, preco: valor };
      if (profissional) useAppStore.getState().updateProfissional(profissional.id, entrada); else id = useAppStore.getState().addProfissional(entrada).id;
    });
    if (erro) return setFalha({ campo: '', mensagem: erro });
    aoSalvar?.(id); aoFechar();
  };
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha">
      <DialogHeader><DialogTitle>{profissional ? profissional.nome : 'Quem cuida de você?'}</DialogTitle><DialogDescription>Só o que ajuda você: o que faz, o nome e como falar.</DialogDescription></DialogHeader>
      <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); evento.stopPropagation(); salvar(); }}>
        <div className="ds-fichas ev-escolha" data-colunas="4" role="radiogroup" aria-label="O que faz">{FUNCOES.map(item => <button key={item.id} type="button" role="radio" aria-checked={funcao === item.id} onClick={() => setFuncao(item.id)}><Retrato ferramenta={ferramentaDaFuncao(item.id)} />{item.rotulo}</button>)}</div>
        <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" {...marca} /></label>}</Campo>
        <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} onChange={e => setLugar(e.target.value)} maxLength={120} autoComplete="off" placeholder="Barbearia da esquina" /></label>
        <label className="ds-campo"><span>Contato (opcional)</span><input value={contato} onChange={e => setContato(e.target.value)} maxLength={120} autoComplete="off" placeholder="Telefone ou @" /></label>
        <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Quanto costuma custar (opcional)</span><input value={preco} onChange={e => { setPreco(e.target.value); setFalha(null); }} inputMode="decimal" autoComplete="off" placeholder="35,00" {...marca} /></label>}</Campo>
        {profissional && <div className="ev-fim">
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarProfissional(profissional.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar ${profissional.nome}?`, texto: 'As visitas ficam guardadas, só sem o nome. Não dá para desfazer.', acao: 'Tirar', aoConfirmar: () => { useAppStore.getState().removerProfissional(profissional.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar</button>
        </div>}
        <div className="ds-folha-pe liceu-pe">
          {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        </div>
      </form>
      {confirmacao}
    </DialogContent>
  </Dialog>;
}

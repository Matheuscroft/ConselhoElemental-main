import { useMemo, useState } from 'react';
import { Archive, Pencil, Plus, Trash2 } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { FUNCOES, profissionaisDe, rotuloDaFuncao, type FuncaoDoProfissional, type Profissional } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { emCentavos, reais } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** A aba Profissionais: quem cuida de você, com o lugar, o contato e o preço de referência. Só guarda; não paga e não indica ninguém. */
export function Profissionais() {
  const itens = useAppStore(state => state.espelhoItens);
  const lista = useMemo(() => profissionaisDe(itens), [itens]);
  const [editando, setEditando] = useState<Profissional | 'novo' | null>(null), [mostrarArquivados, setMostrarArquivados] = useState(false);
  const ativos = lista.filter(item => !item.arquivado), arquivados = lista.filter(item => item.arquivado);
  return <>
    <section className="ds-moldura" aria-labelledby="espelho-profissionais">
      <h2 id="espelho-profissionais" className="ds-titulo-ornado">Profissionais</h2>
      {ativos.length ? <ul className="liceu-lista liceu-fios">{ativos.map(item => <li key={item.id} className="espelho-linha">
        <div>
          <strong>{item.nome}</strong>
          <small>{[rotuloDaFuncao(item.funcao), item.lugar, item.preco ? `a partir de ${reais(item.preco)}` : null].filter(Boolean).join(' · ')}</small>
          {item.contato && <small>{item.contato}</small>}
        </div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${item.nome}`} onClick={() => setEditando(item)}><Pencil size={16} aria-hidden="true" /></button>
      </li>)}</ul>
        : <div className="ds-convite"><p>Ninguém cadastrado ainda. Guarde o nome e o contato de quem corta, faz a unha ou a sobrancelha, e escolha com quem foi em cada &quot;Fui&quot;.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo={ativos.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo profissional</button>
        {arquivados.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivados(!mostrarArquivados)}><Archive size={16} aria-hidden="true" />{mostrarArquivados ? 'Esconder' : 'Ver'} arquivados ({arquivados.length})</button>}
      </div>
      {mostrarArquivados && <ul className="liceu-lista liceu-fios">{arquivados.map(item => <li key={item.id} className="espelho-linha">
        <div><strong>{item.nome}</strong><small>Arquivado · os serviços dele continuam guardados</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarProfissional(item.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDoProfissional profissional={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} />}
  </>;
}

function FolhaDoProfissional({ profissional, aoFechar }: { profissional: Profissional | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(profissional?.nome ?? ''), [funcao, setFuncao] = useState<FuncaoDoProfissional>(profissional?.funcao ?? 'cabeleireiro');
  const [lugar, setLugar] = useState(profissional?.lugar ?? ''), [contato, setContato] = useState(profissional?.contato ?? '');
  const [preco, setPreco] = useState(profissional?.preco ? (profissional.preco / 100).toFixed(2).replace('.', ',') : ''), [erro, setErro] = useState('');
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => {
      const entrada = { nome, funcao, lugar, contato, preco: valor };
      if (profissional) useAppStore.getState().updateProfissional(profissional.id, entrada); else useAppStore.getState().addProfissional(entrada);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{profissional ? 'Ajustar o profissional' : 'Novo profissional'}</SheetTitle><SheetDescription>Só o que ajuda a você: nome, onde fica e como falar.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} /></label>
        <label className="ds-campo"><span>O que faz</span><Seletor rotulo="O que faz" value={funcao} onChange={valor => setFuncao(valor as FuncaoDoProfissional)} opcoes={FUNCOES.map(item => ({ valor: item.id, rotulo: item.rotulo }))} /></label>
        <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} onChange={e => setLugar(e.target.value)} maxLength={120} placeholder="Barbearia da esquina" /></label>
        <label className="ds-campo"><span>Contato (opcional)</span><input value={contato} onChange={e => setContato(e.target.value)} maxLength={120} placeholder="Telefone ou @" /></label>
        <label className="ds-campo"><span>Preço de referência (opcional)</span><input value={preco} onChange={e => setPreco(e.target.value)} inputMode="decimal" placeholder="35,00" /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {profissional && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarProfissional(profissional.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {profissional && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => {
            if (!window.confirm('Tirar este profissional? Os serviços dele ficam, só sem o nome.')) return;
            useAppStore.getState().removerProfissional(profissional.id); aoFechar();
          }}><Trash2 size={16} aria-hidden="true" />Tirar</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}

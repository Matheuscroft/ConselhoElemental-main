import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDownLeft, ArrowUpRight, Check, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { pessoasDe } from '@/lib/lacos/tipos';
import { SENTIDOS, comQuemEsta, combinadoFalado, emAberto, emprestadosDe, sentidoDe } from '@/lib/listas/emprestados';
import { tempoNaLista } from '@/lib/listas/regras';
import { LIMITES, type Emprestado, type SentidoDoEmprestimo } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Folha } from './pecas';
import './emprestados.css';

const ICONES = { emprestei: ArrowUpRight, peguei: ArrowDownLeft } as const;
const desdeQuando = (item: Emprestado, hoje: string) => tempoNaLista(item.desde, hoje).replace('Na lista ', '');

/** Emprestados (ADR-028, fase 3): o que está com os outros e o que é dos outros. Só para lembrar: nada paga. `focar` vem do recado do Santuário. */
export function Emprestados({ focar }: { focar?: boolean }) {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const abertos = useMemo(() => emAberto(registros), [registros]);
  const devolvidos = useMemo(() => emprestadosDe(registros).filter(item => item.devolvido).sort((a, b) => b.devolvido!.localeCompare(a.devolvido!)), [registros]);
  const [aberto, setAberto] = useState(''), [editando, setEditando] = useState<Emprestado | 'novo' | null>(null), [confirmar, janela] = useConfirmar();
  const secao = useRef<HTMLElement>(null), escolhido = abertos.find(item => item.id === aberto);
  useEffect(() => { if (focar) secao.current?.scrollIntoView({ block: 'start' }); }, [focar]);
  const comQuem = (item: Emprestado) => `${item.sentido === 'peguei' ? 'De' : 'Com'} ${comQuemEsta(item, lacos)}`;
  const devolver = (item: Emprestado) => { loja().marcarDevolvido(item.id, true); setAberto('');
    toast(item.sentido === 'peguei' ? `${item.nome}: devolvido.` : `${item.nome} voltou para você.`, { action: { label: 'Desfazer', onClick: () => loja().marcarDevolvido(item.id, false) } }); };
  const apagar = (item: Emprestado) => confirmar({ titulo: `Apagar "${item.nome}"?`, texto: 'O registro some de vez.', acao: 'Apagar', aoConfirmar: () => { setEditando(null); setAberto(''); loja().removerEmprestado(item.id); } });

  return <section ref={secao} className="ds-moldura li-emprestados" aria-labelledby="listas-emprestados">
    <h2 id="listas-emprestados" className="ds-titulo-ornado">Emprestados</h2>
    {SENTIDOS.map(sentido => { const itens = abertos.filter(item => item.sentido === sentido.id), Icone = ICONES[sentido.id]; return itens.length > 0 && <div key={sentido.id} className="listas-grupo">
      <h3>{sentido.grupo}</h3>
      <ul className="liceu-lista liceu-fios">{itens.map(item => <li key={item.id}><button type="button" className="listas-abrir" aria-haspopup="dialog" onClick={() => setAberto(item.id)}>
        <span className="li-selo"><Icone size={22} aria-hidden="true" /></span>
        <span className="listas-nome"><strong>{item.nome}</strong><small>{comQuem(item)} · {combinadoFalado(item, hoje) || desdeQuando(item, hoje)}</small></span>
        <ChevronRight size={18} aria-hidden="true" /></button></li>)}</ul></div>; })}
    {!abertos.length && <div className="ds-convite"><p>O livro que ficou com alguém, a furadeira que é do vizinho: anote aqui para não se perder.</p></div>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo emprestado</button></div>
    {devolvidos.length > 0 && <details><summary>Histórico ({devolvidos.length})</summary>
      <ul className="liceu-lista liceu-fios">{devolvidos.map(item => <li key={item.id} className="li-historico">
        <Check size={18} aria-hidden="true" />
        <span className="listas-nome"><strong>{item.nome}</strong><small>{comQuem(item)} · {sentidoDe(item.sentido).historico} em {dataCurta(item.devolvido!)}</small></span>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Reabrir ${item.nome}`} onClick={() => loja().marcarDevolvido(item.id, false)}>Reabrir</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar ${item.nome}`} onClick={() => apagar(item)}><Trash2 size={16} aria-hidden="true" /></button>
      </li>)}</ul></details>}
    {escolhido && !editando && <Folha titulo={escolhido.nome} descricao={`${comQuem(escolhido)} · ${desdeQuando(escolhido, hoje)}`} aoFechar={() => setAberto('')}>
      {(escolhido.ate || escolhido.nota) && <div className="li-desejo">{escolhido.ate && <p>{combinadoFalado(escolhido, hoje)}</p>}{escolhido.nota && <p>{escolhido.nota}</p>}</div>}
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => devolver(escolhido)}><Check size={18} aria-hidden="true" />{sentidoDe(escolhido.sentido).voltou}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(escolhido)}><Pencil size={16} aria-hidden="true" />Ajustar</button>
    </Folha>}
    {editando && <Formulario item={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} aoApagar={apagar} />}
    {janela}
  </section>;
}

function Formulario({ item, aoFechar, aoApagar }: { item: Emprestado | null; aoFechar: () => void; aoApagar: (item: Emprestado) => void }) {
  const lacos = useAppStore(state => state.lacosItens), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  // Quem está guardado no Laços só aparece se já estava escolhido.
  const pessoas = pessoasDe(lacos).filter(pessoa => !pessoa.guardada || pessoa.id === item?.pessoaId);
  const [sentido, setSentido] = useState<SentidoDoEmprestimo>(item?.sentido ?? 'emprestei'), [nome, setNome] = useState(item?.nome ?? '');
  const [pessoaId, setPessoaId] = useState(pessoas.some(pessoa => pessoa.id === item?.pessoaId) ? item!.pessoaId! : ''), [quem, setQuem] = useState(item?.quem ?? '');
  const [desde, setDesde] = useState(item?.desde ?? hoje), [ate, setAte] = useState(item?.ate ?? ''), [nota, setNota] = useState(item?.nota ?? '');
  const [falha, setFalha] = useState<{ campo: string; mensagem: string } | null>(null), rotulo = sentido === 'peguei' ? 'De quem é' : 'Com quem está';
  const salvar = () => {
    if (!nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Diga o que é.' });
    if (!pessoaId && !quem.trim()) return setFalha({ campo: 'quem', mensagem: 'Diga com quem é.' });
    const entrada = { sentido, nome, pessoaId: pessoaId || undefined, quem, desde, ate: ate || undefined, nota };
    const erro = tentar(() => item ? loja().updateEmprestado(item.id, entrada) : loja().addEmprestado(entrada));
    if (erro) setFalha({ campo: '', mensagem: erro }); else aoFechar();
  };
  return <Folha titulo={item ? 'Ajustar o emprestado' : 'Novo emprestado'} descricao="Coisas, não dinheiro: valores ficam no Cofre." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <div className="ds-fichas" data-colunas="2" role="radiogroup" aria-label="Quem emprestou">{SENTIDOS.map(opcao => { const Icone = ICONES[opcao.id]; return <button key={opcao.id} type="button" role="radio" aria-checked={sentido === opcao.id} onClick={() => setSentido(opcao.id)}><Icone size={22} aria-hidden="true" />{opcao.acao}</button>; })}</div>
      <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>O que é</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Furadeira" onChange={evento => { setNome(evento.target.value); setFalha(null); }} {...marca} /></label>}</Campo>
      {pessoas.length > 0 && <label className="ds-campo"><span>{rotulo}</span><Seletor rotulo={rotulo} value={pessoaId} onChange={id => { setPessoaId(id); setFalha(null); }}
        opcoes={[{ valor: '', rotulo: 'Escrever um nome' }, ...pessoas.map(pessoa => ({ valor: pessoa.id, rotulo: pessoa.apelido }))]} /></label>}
      {!pessoaId && <Campo nome="quem" falha={falha}>{marca => <label className="ds-campo"><span>{pessoas.length ? 'Nome' : rotulo}</span><input value={quem} maxLength={LIMITES.nome} autoComplete="off" placeholder="João" onChange={evento => { setQuem(evento.target.value); setFalha(null); }} {...marca} /></label>}</Campo>}
      <div className="li-prazos">
        <div className="ds-campo"><span>Desde</span><CampoDeData rotulo="Desde" value={desde} max={hoje} required onChange={dia => { setDesde(dia || hoje); setFalha(null); }} /></div>
        <div className="ds-campo"><span>Até (opcional)</span><CampoDeData rotulo="Até quando" value={ate} min={desde} vazio="Sem dia" onChange={dia => { setAte(dia); setFalha(null); }} /></div>
      </div>
      <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} autoComplete="off" placeholder="Com a maleta e as brocas" onChange={evento => setNota(evento.target.value)} /></label>
      {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">{item ? 'Salvar' : 'Guardar'}</button>
        {item && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(item)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
      </div>
    </form>
  </Folha>;
}

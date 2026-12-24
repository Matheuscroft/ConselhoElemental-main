import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Check, HandHeart, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { DE_ONDE, aindaParaDoar, entregas, nomeDaDoacao } from '@/lib/listas/doacoes';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Folha, LinhaDeMarcar } from './pecas';
import './emprestados.css';

/** "Para doar" (ADR-028): o que está separado, marcado na hora de levar, e o que já foi entregue. Separar não paga; entregar é um encargo. */
export function ParaDoar({ focar }: { focar?: boolean }) {
  const registros = useAppStore(state => state.listasItens), espelhoItens = useAppStore(state => state.espelhoItens), moradaItens = useAppStore(state => state.moradaItens), books = useAppStore(state => state.books);
  const loja = useAppStore.getState, fontes = useMemo(() => ({ espelhoItens, moradaItens, books }), [espelhoItens, moradaItens, books]);
  const itens = useMemo(() => aindaParaDoar(registros, fontes), [registros, fontes]), feitas = useMemo(() => entregas(registros), [registros]);
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set()), [nome, setNome] = useState(''), [aviso, setAviso] = useState(''), [entregando, setEntregando] = useState(false), [confirmar, janela] = useConfirmar();
  const secao = useRef<HTMLElement>(null), escolhidos = itens.filter(item => marcados.has(item.id)), vao = escolhidos.length ? escolhidos : itens;
  useEffect(() => { if (focar) secao.current?.scrollIntoView({ block: 'start' }); }, [focar]);
  const alternar = (id: string) => setMarcados(antes => { const novo = new Set(antes); if (!novo.delete(id)) novo.add(id); return novo; });

  return <section ref={secao} className="ds-moldura li-emprestados" aria-labelledby="listas-doar">
    <h2 id="listas-doar" className="ds-titulo-ornado">Para doar</h2>
    {itens.length ? <ul className="liceu-lista liceu-fios">{itens.map(item => { const chamado = nomeDaDoacao(item, fontes); return <LinhaDeMarcar key={item.id} nome={chamado} detalhe={item.doar && DE_ONDE[item.doar.modulo]} marcado={marcados.has(item.id)} aoMarcar={() => alternar(item.id)}>
      <button type="button" className="li-quanto" aria-label={`Não vou mais doar: ${chamado}`} onClick={() => confirmar({ titulo: `Não vai mais doar "${chamado}"?`, texto: item.doar ? 'Sai desta lista e continua onde está.' : 'Sai desta lista.', acao: 'Tirar da lista', aoConfirmar: () => loja().tirarDaDoacao(item.id) })}><Trash2 size={15} aria-hidden="true" /></button>
    </LinhaDeMarcar>; })}</ul> : <div className="ds-convite"><p>Separe aqui o que vai para outra pessoa. Também dá para separar uma roupa no Espelho, um bem na Morada ou um livro na Biblioteca.</p></div>}
    <form className="listas-acrescentar" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => loja().separarParaDoar(nome)); setAviso(falha); if (!falha) setNome(''); }}>
      <label className="ds-campo"><span className="sr-only">O que separar para doar</span><input value={nome} maxLength={LIMITES.nome} placeholder="Cobertor azul" autoComplete="off" enterKeyHint="done" onChange={evento => { setNome(evento.target.value); setAviso(''); }} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Separar para doar"><Plus size={18} aria-hidden="true" /></button>
      <p className="liceu-nota" role="status">{aviso}</p>
    </form>
    {itens.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEntregando(true)}><HandHeart size={18} aria-hidden="true" />{vao.length === itens.length ? itens.length === 1 ? 'Entreguei' : 'Entreguei tudo' : `Entreguei ${vao.length} de ${itens.length}`}</button></div>}
    {feitas.length > 0 && <details><summary>Já entregues ({feitas.reduce((soma, entrega) => soma + entrega.itens.length, 0)})</summary>
      <ul className="liceu-lista liceu-fios">{feitas.map(entrega => { const ids = entrega.itens.map(item => item.id), nomes = entrega.itens.map(item => item.nome).join(', '); return <li key={`${entrega.dia}|${entrega.para ?? ''}`} className="li-historico">
        <Check size={18} aria-hidden="true" />
        <span className="listas-nome"><strong>{nomes}</strong><small>{[dataCurta(entrega.dia), entrega.para].filter(Boolean).join(' · ')}</small></span>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer a entrega: ${nomes}`} onClick={() => loja().voltarDoacao(ids)}>Desfazer</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar do histórico: ${nomes}`} onClick={() => confirmar({ titulo: 'Apagar esta entrega?', texto: 'O registro some de vez. O que já saiu do armário ou da casa continua como está.', acao: 'Apagar', aoConfirmar: () => ids.forEach(id => loja().tirarDaDoacao(id)) })}><Trash2 size={16} aria-hidden="true" /></button>
      </li>; })}</ul></details>}
    {entregando && <Entregar nomes={vao.map(item => nomeDaDoacao(item, fontes))} aoFechar={() => setEntregando(false)} aoEntregar={(dia, para) => {
      const ids = vao.map(item => item.id);
      const pontos = loja().entregarDoacao(ids, { dia, para });
      setMarcados(new Set()); setEntregando(false);
      toast(ids.length === 1 ? 'Entregue. Que faça bem a quem recebeu.' : `${ids.length} coisas entregues. Que façam bem a quem recebeu.`, { ...(pontos > 0 ? { description: `+${pontos} em Comunidade` } : {}), action: { label: 'Desfazer', onClick: () => loja().voltarDoacao(ids) } });
    }} />}
    {janela}
  </section>;
}

function Entregar({ nomes, aoFechar, aoEntregar }: { nomes: readonly string[]; aoFechar: () => void; aoEntregar: (dia: string, para: string) => void }) {
  const hoje = dailyDateKey(new Date()), [dia, setDia] = useState(hoje), [para, setPara] = useState(''), [erro, setErro] = useState('');
  return <Folha titulo="Entreguei" descricao={nomes.join(', ')} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); setErro(tentar(() => aoEntregar(dia, para))); }}>
      <label className="ds-campo"><span>Para quem ou onde (opcional)</span><input value={para} maxLength={LIMITES.nome} autoComplete="off" placeholder="Bazar da igreja" onChange={evento => setPara(evento.target.value)} /></label>
      <div className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia da entrega" value={dia} max={hoje} required onChange={valor => { setDia(valor || hoje); setErro(''); }} /></div>
      <p className="liceu-nota">Roupa sai do armário como doada, e bem da Morada fica arquivado. O livro continua na estante, com o que você leu. A entrega entra nos Encargos como feita: uma por dia e lugar, não uma por coisa.</p>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar a entrega</button></div>
    </form>
  </Folha>;
}

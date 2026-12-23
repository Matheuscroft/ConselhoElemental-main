import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronRight, ExternalLink, Gift, Leaf, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { FichaDoDesejo } from '@/components/espelho/FichaDaPeca';
import { RetratoDaPeca } from '@/components/espelho/RetratoDaPeca';
import { dataCurta } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { emReais } from '@/lib/cofre/dinheiro';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { CATEGORIAS_DE_PECA, nomeNaLista } from '@/lib/espelho/guarda-roupa';
import type { Desejo as DesejoDeRoupa } from '@/lib/espelho/tipos';
import { metaDoDesejo } from '@/lib/listas/cofre';
import { roupasDesejadas } from '@/lib/listas/origens';
import { ORDENS, ordenarDesejos, tempoNaLista, type OrdemDosDesejos } from '@/lib/listas/regras';
import { QUERERES, SAIDAS, desejosDe, type Desejo, type SaidaDoDesejo } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { FormularioDoDesejo } from './FormularioDoDesejo';
import { JuntarParaIsso, useGuardado } from './NoCofre';
import { Folha } from './pecas';
import { PoteVivo } from './PoteVivo';
import { EstrelaDoQuerer } from './Retrato';

const nomeDoQuerer = (desejo: Desejo) => QUERERES.find(item => item.id === desejo.querer)!.nome;
const ICONES = { comprei: ShoppingBag, ganhei: Gift, desisti: Leaf } as const;
const FOI = { comprei: (nome: string) => `${nome} agora é seu.`, ganhei: (nome: string) => `${nome} chegou de presente.`, desisti: (nome: string) => `${nome} voltou para o céu.` } as const;
/** No trilho, "Quanto quero" quebrava em duas linhas. */
const CURTO: Partial<Record<OrdemDosDesejos, string>> = { querer: 'Querer' };

/** A aba Desejos: coisas que a pessoa quer algum dia, cada uma uma estrela no pote, com há quanto tempo estão ali. Comprar não paga nada. */
export function Desejos() {
  const registros = useAppStore(state => state.listasItens), [ordem, setOrdem] = useState<OrdemDosDesejos>('querer');
  const abertos = useMemo(() => ordenarDesejos(desejosDe(registros), ordem), [registros, ordem]);
  // No pote a ordem é a de chegada: trocar a da lista não embaralha as estrelas.
  const noPote = useMemo(() => ordenarDesejos(desejosDe(registros), 'data'), [registros]);
  const encerrados = useMemo(() => desejosDe(registros).filter(desejo => desejo.saida).sort((a, b) => b.saida!.dia.localeCompare(a.saida!.dia)), [registros]);
  const [aberto, setAberto] = useState(''), [editando, setEditando] = useState<Desejo | 'novo' | null>(null), [rajadas, setRajadas] = useState(0), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const [confirmar, janela] = useConfirmar(), escolhido = abertos.find(desejo => desejo.id === aberto);
  // As roupas moram no Espelho: aqui aparecem com o retrato de lá, e o que muda aqui muda lá.
  const espelho = useAppStore(state => state.espelhoItens), roupas = roupasDesejadas(espelho), [roupaAberta, setRoupaAberta] = useState(''), roupa = roupas.find(item => item.id === roupaAberta);
  const comprarRoupa = (desejo: DesejoDeRoupa) => { loja().comprarDesejo(desejo.id); setRoupaAberta(''); toast(`${desejo.nome} foi para o armário do Espelho.`); };
  const tirarRoupa = (desejo: DesejoDeRoupa) => { loja().removerDesejo(desejo.id); setRoupaAberta('');
    toast(`${desejo.nome} saiu dos desejos.`, { action: { label: 'Desfazer', onClick: () => loja().addDesejo({ nome: desejo.nome, categoria: desejo.categoria, preco: desejo.preco, link: desejo.link }) } }); };
  const guardado = useGuardado();
  // A meta fica: quem decide o que fazer com o dinheiro guardado é a pessoa, no Cofre.
  const encerrar = (id: string, como: SaidaDoDesejo) => { const desejo = desejosDe(loja().listasItens).find(item => item.id === id)!, comMeta = metaDoDesejo(desejo, loja().cofreItens); loja().encerrarDesejoDaLista(id, como); setAberto(''); if (como !== 'desisti') setRajadas(n => n + 1);
    toast(FOI[como](desejo.nome), { ...(comMeta ? { description: 'A meta continua no Cofre, com o que você guardou.' } : {}), action: { label: 'Desfazer', onClick: () => loja().reabrirDesejoDaLista(id) } }); };
  return <>
    <PoteVivo desejos={noPote} escolhido={escolhido?.id} aoEscolher={setAberto} aoCriar={() => setEditando('novo')} rajadas={rajadas} />
    <section className="ds-moldura" aria-labelledby="listas-desejos">
      <h2 id="listas-desejos" className="ds-titulo-ornado">Desejos</h2>
      {abertos.length > 1 && <Seletor forma="trilho" rotulo="Ordem" value={ordem} onChange={valor => setOrdem(valor as OrdemDosDesejos)} opcoes={ORDENS.map(item => ({ valor: item.id, rotulo: CURTO[item.id] ?? item.nome, detalhe: item.nome }))} />}
      {abertos.length ? <ul className="liceu-lista liceu-fios">{abertos.map(desejo => <li key={desejo.id}><button type="button" className="listas-abrir" aria-haspopup="dialog" onClick={() => setAberto(desejo.id)}>
        <EstrelaDoQuerer querer={desejo.querer} />
        <span className="listas-nome"><strong>{desejo.nome}</strong><small><span className="sr-only">Quanto quer: </span>{nomeDoQuerer(desejo)} · {tempoNaLista(desejo.cadastro, hoje).replace('Na lista ', '')}{guardado(desejo) && ` · ${guardado(desejo)}`}</small></span>
        {desejo.preco && <span className="li-quanto">{emReais(desejo.preco)}</span>}
        <ChevronRight size={18} aria-hidden="true" /></button></li>)}</ul>
        : <div className="ds-convite"><p>O pote está vazio. Cada coisa que você quer algum dia vira uma estrela lá dentro.</p></div>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={abertos.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo desejo</button></div>
      {encerrados.length > 0 && <details><summary>Histórico ({encerrados.length})</summary>
        <ul className="liceu-lista liceu-fios">{encerrados.map(desejo => { const Icone = ICONES[desejo.saida!.como]; return <li key={desejo.id} className="li-historico">
          <Icone size={18} aria-hidden="true" />
          <span className="listas-nome"><strong>{desejo.nome}</strong><small>{SAIDAS.find(item => item.id === desejo.saida!.como)!.nome} em {dataCurta(desejo.saida!.dia)}</small></span>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Voltar ${desejo.nome} para a lista`} onClick={() => loja().reabrirDesejoDaLista(desejo.id)}>Voltar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar ${desejo.nome}`} onClick={() => confirmar({ titulo: `Apagar "${desejo.nome}"?`, texto: 'O desejo sai do histórico de vez.', acao: 'Apagar', aoConfirmar: () => loja().removerDesejoDaLista(desejo.id) })}><Trash2 size={16} aria-hidden="true" /></button>
        </li>; })}</ul></details>}
    </section>
    {roupas.length > 0 && <section className="ds-moldura" aria-labelledby="listas-roupas">
      <h2 id="listas-roupas" className="ds-titulo-ornado">Roupas que quero</h2>
      <ul className="liceu-lista liceu-fios">{roupas.map(roupa => <li key={roupa.id}><button type="button" className="listas-abrir" aria-haspopup="dialog" onClick={() => setRoupaAberta(roupa.id)}>
        <RetratoDaPeca peca={roupa} tamanho="pequeno" />
        <span className="listas-nome"><strong>{roupa.nome}</strong><small>{nomeNaLista(CATEGORIAS_DE_PECA, roupa.categoria)} · {tempoNaLista(roupa.cadastro, hoje).replace('Na lista ', '')}</small></span>
        {roupa.preco && <span className="li-quanto">{emReais(roupa.preco)}</span>}
        <ChevronRight size={18} aria-hidden="true" /></button></li>)}</ul>
      <Link className="ds-elo li-ordem li-centro" to="/espelho?aba=guarda-roupa"><ArcaneIcon name="espelho" size={18} />Abrir o guarda-roupa</Link>
    </section>}
    {roupa && <FichaDoDesejo desejo={roupa} aoFechar={() => setRoupaAberta('')} aoComprar={() => comprarRoupa(roupa)} aoTirar={() => tirarRoupa(roupa)} />}
    {escolhido && !editando && <Folha titulo={escolhido.nome} descricao={`${nomeDoQuerer(escolhido)} · ${tempoNaLista(escolhido.cadastro, hoje)}`} aoFechar={() => setAberto('')}>
      {(escolhido.preco || escolhido.nota) && <div className="li-desejo">{escolhido.preco && <strong>{emReais(escolhido.preco)}</strong>}{escolhido.nota && <p>{escolhido.nota}</p>}</div>}
      {escolhido.link && <a className="ds-botao" data-tipo="secundario" href={escolhido.link} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" />Abrir o link</a>}
      <JuntarParaIsso key={escolhido.id} desejo={escolhido} />
      <div className="ds-fichas" data-colunas="3" role="group" aria-label="O que aconteceu com ele">{SAIDAS.map(saida => { const Icone = ICONES[saida.id]; return <button key={saida.id} type="button" onClick={() => encerrar(escolhido.id, saida.id)}><Icone size={22} aria-hidden="true" />{saida.acao}</button>; })}</div>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(escolhido)}><Pencil size={16} aria-hidden="true" />Ajustar</button>
    </Folha>}
    {editando && <FormularioDoDesejo desejo={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} aoApagar={() => { setEditando(null); setAberto(''); }} />}
    {janela}
  </>;
}

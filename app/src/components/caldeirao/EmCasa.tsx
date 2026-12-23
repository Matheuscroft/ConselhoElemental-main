import { useMemo, useState } from 'react';
import { CalendarClock, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { numero, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { LIMITES_DA_CASA, PRAZOS, diaDoPrazo, porValidade, prazoFalado, quantoDizer, resumoDaCasa, saoEmbalagens, venceEm, type AlimentoEmCasa } from '@/lib/alimentacao/em-casa';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ID_DO_MERCADO } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import './em-casa.css';

/** "3 dias", "1 semana", "1 mês" ou a data da embalagem. Quem diz é sempre a pessoa. */
export function PrazoOuData({ rotulo, valor, min, aoEscolher }: { rotulo: string; valor: string; min?: string; aoEscolher: (dia: string) => void }) {
  const hoje = dailyDateKey(new Date());
  return <div className="casa-prazo" role="group" aria-label={rotulo}>
    {PRAZOS.map(prazo => { const dia = diaDoPrazo(prazo.id, hoje); return <button key={prazo.id} type="button" className="ds-botao" data-tipo="secundario" aria-pressed={valor === dia} onClick={() => aoEscolher(dia)}>{prazo.nome}</button>; })}
    <CampoDeData rotulo={`${rotulo}: data`} value={valor} min={min} vazio="Ou a data" onChange={dia => { if (dia) aoEscolher(dia); }} />
  </div>;
}

/** O texto da dobra: quantos pedem atenção, sem abrir. */
export function useResumoDaCasa(): string {
  const itens = useAppStore(state => state.alimentosEmCasa), { vencidos, semana } = resumoDaCasa(itens, dailyDateKey(new Date()));
  return [semana ? `${semana} ${semana === 1 ? 'vence' : 'vencem'} esta semana` : '', vencidos ? `${vencidos} ${vencidos === 1 ? 'vencido' : 'vencidos'}` : ''].filter(Boolean).join(' · ');
}

type Aviso = { texto: string; antes?: AlimentoEmCasa; ofereceMercado?: boolean };

/** Em casa (ADR-011): o que a pessoa quer usar antes de vencer. Só mostra a data; não diz se ainda dá para comer. */
export function EmCasa() {
  const itens = useAppStore(state => state.alimentosEmCasa), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const grupos = useMemo(() => porValidade(itens, hoje), [itens, hoje]);
  const [editando, setEditando] = useState<AlimentoEmCasa | 'novo' | null>(null), [abrindo, setAbrindo] = useState<AlimentoEmCasa | null>(null), [aviso, setAviso] = useState<Aviso | null>(null);
  const tirar = (item: AlimentoEmCasa, usou: boolean, quanto?: number) => {
    const { acabou } = loja().tirarDeCasa(item.id, quanto);
    setAviso({ texto: usou ? acabou ? `${item.nome}: usado.` : `${item.nome}: usei ${quanto}.` : `${item.nome} saiu.`, antes: item, ofereceMercado: usou && acabou });
  };
  const noMercado = (item: AlimentoEmCasa) => {
    const daDespensa = loja().pantryFoods.some(outro => outro.id === item.alimentoId && !outro.arquivado);
    const jaEstava = daDespensa ? loja().pedirNaLista({ modulo: 'caldeirao', id: item.alimentoId }).jaEstava : !loja().addItensNaLista(ID_DO_MERCADO, item.nome).novos.length;
    setAviso({ texto: `${item.nome} ${jaEstava ? 'já estava na' : 'foi para a'} lista de mercado.` });
  };
  return <div className="casa">
    <p className="caldeirao-dica">Só o que você quiser acompanhar. Registrar uma refeição não desconta daqui.</p>
    {aviso && <div className="casa-aviso" role="status"><span>{aviso.texto}</span>
      {aviso.antes && <button type="button" className="ds-elo" onClick={() => { loja().voltarParaCasa(aviso.antes!); setAviso(null); }}>Desfazer</button>}
      {aviso.ofereceMercado && <button type="button" className="ds-elo" onClick={() => noMercado(aviso.antes!)}>Pôr no mercado</button>}
    </div>}
    {grupos.map(grupo => <section key={grupo.id} aria-label={grupo.nome}>
      <h3>{grupo.nome}</h3>
      <ul>{grupo.itens.map(item => {
        const partes = saoEmbalagens(item);
        return <li key={item.id} data-faixa={grupo.id}>
          <div className="casa-nome"><strong>{item.nome}</strong>
            <small>{[prazoFalado(venceEm(item), hoje), quantoDizer(item), item.aberto ? 'aberto' : ''].filter(Boolean).join(' · ')}</small></div>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Ajustar ${item.nome}`} onClick={() => setEditando(item)}><Pencil size={16} aria-hidden="true" /></button>
          <div className="casa-acoes">
            {partes && <button type="button" className="ds-elo" aria-label={`Usei 1: ${item.nome}`} onClick={() => tirar(item, true, 1)}>Usei 1</button>}
            <button type="button" className="ds-elo" aria-label={`${partes ? 'Usei tudo' : 'Usei'}: ${item.nome}`} onClick={() => tirar(item, true)}>{partes ? 'Usei tudo' : 'Usei'}</button>
            {!item.aberto && <button type="button" className="ds-elo" aria-label={`Abri: ${item.nome}`} onClick={() => setAbrindo(item)}>Abri</button>}
            <button type="button" className="ds-elo" aria-label={`Joguei fora: ${item.nome}`} onClick={() => tirar(item, false, partes ? 1 : undefined)}>{partes ? 'Joguei 1 fora' : 'Joguei fora'}</button>
          </div>
        </li>;
      })}</ul>
    </section>)}
    {!itens.length && <div className="ds-convite"><span className="ds-convite-medalhao" aria-hidden="true"><Package size={22} /></span><p>Anote o que tem validade curta e veja aqui o que usar primeiro.</p></div>}
    <div className="caldeirao-acoes"><button type="button" className="ds-botao" data-tipo={itens.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Anotar alimento</button></div>
    {editando && <FolhaEmCasa item={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} />}
    {abrindo && <FolhaAbri item={abrindo} aoFechar={() => setAbrindo(null)} />}
  </div>;
}

function FolhaEmCasa({ item, aoFechar }: { item: AlimentoEmCasa | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(item?.nome ?? ''), [validade, setValidade] = useState(item?.validade ?? ''), [erro, setErro] = useState('');
  const [quantidade, setQuantidade] = useState(item?.quantidade ? String(item.quantidade).replace('.', ',') : ''), [unidade, setUnidade] = useState(item?.unidade ?? '');
  const loja = useAppStore.getState;
  const salvar = () => {
    const falha = tentar(() => {
      const quanto = numero(quantidade);
      if (Number.isNaN(quanto)) throw new Error('Informe uma quantidade válida.');
      const entrada = { nome, validade, quantidade: quanto, unidade };
      if (item) loja().ajustarEmCasa(item.id, entrada); else loja().porEmCasa(entrada);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo={item ? 'Ajustar o alimento' : 'Anotar alimento'} descricao="O nome e até quando ele vale." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Alimento</span><input value={nome} maxLength={LIMITES_DA_CASA.nome} placeholder="Iogurte, queijo…" autoComplete="off" onChange={evento => setNome(evento.target.value)} /></label>
      <div className="ds-campo"><span>Vale até</span><PrazoOuData rotulo="Vale até" valor={validade} aoEscolher={setValidade} /></div>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Quantidade (opcional)</span><input value={quantidade} inputMode="decimal" placeholder="2" onChange={evento => setQuantidade(evento.target.value)} /></label>
        <label className="ds-campo"><span>Unidade</span><input value={unidade} maxLength={LIMITES_DA_CASA.unidade} placeholder="caixas, kg…" onChange={evento => setUnidade(evento.target.value)} /></label>
      </div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        {item && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().tirarDeCasa(item.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
      </div>
    </form>
  </Folha>;
}

/** Aberto, o alimento costuma durar menos: vale o que vencer primeiro. */
function FolhaAbri({ item, aoFechar }: { item: AlimentoEmCasa; aoFechar: () => void }) {
  const [ate, setAte] = useState(''), [erro, setErro] = useState(''), hoje = dailyDateKey(new Date());
  const salvar = () => {
    const falha = tentar(() => { if (!ate) throw new Error('Escolha até quando vale depois de aberto.'); useAppStore.getState().abrirEmCasa(item.id, ate); });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo={`Abri: ${item.nome}`} descricao={`Até quando vale depois de aberto? A embalagem costuma dizer.${saoEmbalagens(item) ? ' As outras continuam com a data delas.' : ''}`} aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <PrazoOuData rotulo="Vale depois de aberto até" valor={ate} min={hoje} aoEscolher={setAte} />
      {ate > item.validade && <p className="liceu-nota">A validade vem antes: continua valendo a data da embalagem.</p>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
    </form>
  </Folha>;
}

/** Depois da compra: a validade de cada alimento, para quem quiser. Fica fechado, porque pular é o padrão. */
export function ValidadeDaCompra({ itens }: { itens: ReadonlyArray<{ id: string; nome: string; quantidade?: number; unidade?: string }> }) {
  const guardados = useAppStore(state => state.alimentosEmCasa), hoje = dailyDateKey(new Date()), [postos, setPostos] = useState<Record<string, string>>({}), [erro, setErro] = useState('');
  const loja = useAppStore.getState;
  if (!itens.length) return null;
  return <details className="casa-compra"><summary><CalendarClock size={16} aria-hidden="true" />Anotar validade ({itens.length})</summary>
    <p className="liceu-nota">Só do que você quiser acompanhar. Fica em "Em casa", no Caldeirão.</p>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <ul>{itens.map(item => {
      const guardado = guardados.find(outro => outro.id === postos[item.id]);
      return <li key={item.id}><strong>{item.nome}</strong>
        {guardado ? <p className="casa-aviso" role="status"><span>Em casa: {prazoFalado(guardado.validade, hoje)}.</span><button type="button" className="ds-elo" aria-label={`Desfazer a validade de ${item.nome}`} onClick={() => loja().tirarDeCasa(guardado.id)}>Desfazer</button></p>
          : <PrazoOuData rotulo={`${item.nome} vale até`} valor="" aoEscolher={validade => setErro(tentar(() => {
            const { id } = loja().porEmCasa({ nome: item.nome, validade, quantidade: item.quantidade, unidade: item.unidade });
            setPostos(antes => ({ ...antes, [item.id]: id }));
          }))} />}
      </li>;
    })}</ul>
  </details>;
}

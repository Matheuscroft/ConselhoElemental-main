import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, CalendarClock, Check, ChevronDown, Minus, PackageOpen, PencilLine, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { numero, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { LIMITES_DA_CASA, PRAZOS, diaDoPrazo, prazoComData, prazoFalado, prazoNaEtiqueta, saoEmbalagens, venceEm, type AlimentoEmCasa } from '@/lib/alimentacao/em-casa';
import { linhasCurtas, maiuscula, porOndeComecar, prateleiras, quantoTem, receitaParaUsar, receitasCom } from '@/lib/alimentacao/prateleira';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { chaveDoNome } from '@/lib/listas/corredores';
import { sugestoesPara } from '@/lib/listas/escrita';
import { ID_DO_MERCADO } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Armario, ArmarioFechado } from './Armario';
import { FiguraDaComida } from './FiguraDaComida';
import './em-casa.css';

const loja = useAppStore.getState;

/** "3 dias", "1 semana", "1 mês" ou a data da embalagem. Quem diz é sempre a pessoa. */
export function PrazoOuData({ rotulo, valor, min, curto, aoEscolher }: { rotulo: string; valor: string; min?: string; /** Tudo numa linha só, com a data num botão de calendário. */ curto?: boolean; aoEscolher: (dia: string) => void }) {
  const hoje = dailyDateKey(new Date());
  return <div className="casa-prazo" role="group" aria-label={rotulo} data-curto={curto ? '' : undefined}>
    {PRAZOS.map(prazo => { const dia = diaDoPrazo(prazo.id, hoje); return <button key={prazo.id} type="button" className="casa-dia" aria-pressed={valor === dia} onClick={() => aoEscolher(dia)}>{prazo.nome}</button>; })}
    <CampoDeData rotulo={`${rotulo}: data`} value={valor} min={min} vazio="Ou a data da embalagem" onChange={dia => { if (dia) aoEscolher(dia); }} />
  </div>;
}

function porNoMercado(item: AlimentoEmCasa) {
  const falha = tentar(() => {
    const daDespensa = loja().pantryFoods.some(outro => outro.id === item.alimentoId && !outro.arquivado);
    const jaEstava = daDespensa ? loja().pedirNaLista({ modulo: 'caldeirao', id: item.alimentoId }).jaEstava : !loja().addItensNaLista(ID_DO_MERCADO, item.nome).novos.length;
    toast(`${item.nome} ${jaEstava ? 'já estava na' : 'foi para a'} lista de mercado.`);
  });
  if (falha) toast.error(falha);
}

type Tirar = (item: AlimentoEmCasa, usou: boolean, quanto?: number) => void;

const ONDE_FICA = 'em-casa';
/** No alto do Caldeirão: o que vence primeiro, com o caminho até o armário. Sem nada perto de vencer, não aparece. */
export function AvisoDaCasa() {
  const itens = useAppStore(state => state.alimentosEmCasa), parado = useMotionPreference(), hoje = dailyDateKey(new Date()), lugares = prateleiras(itens, hoje);
  const primeiro = lugares.semana.find(lugar => lugar.itens.length)?.itens[0] ?? lugares.vencidos[0], { frase, tambem } = porOndeComecar(lugares, hoje);
  if (!primeiro) return null;
  const descer = () => {
    const secao = document.getElementById(ONDE_FICA);
    secao?.scrollIntoView({ block: 'start', behavior: parado ? 'auto' : 'smooth' });
    secao?.querySelector('h2')?.focus({ preventScroll: true });
  };
  return <button type="button" className="casa-aviso" onClick={descer}><FiguraDaComida nome={primeiro.nome} /><span><strong>{frase}</strong>{tambem && <small>{tambem}</small>}</span><span className="sr-only">Ver em casa</span><ChevronDown size={18} aria-hidden="true" /></button>;
}

/** As visitas que já abriram a folha pedida no endereço: voltar para a página não abre de novo. */
const visitasAbertas = new Set<string>();

/** Em casa (ADR-011): o que a pessoa quer usar antes de vencer. Só mostra a data; não diz se ainda dá para comer. */
export function EmCasa({ irAte, pedido, visita = '', doParaVencer }: { /** Veio da aba "Para vencer": mostra como voltar para lá. */ doParaVencer?: boolean; /** Veio do recado do Santuário: a página desce até aqui. */ irAte?: boolean; /** O alimento a abrir, ou "novo" para anotar. */ pedido?: string | null; visita?: string }) {
  const id = useId(), secao = useRef<HTMLElement>(null), parado = useMotionPreference(), itens = useAppStore(state => state.alimentosEmCasa), despensa = useAppStore(state => state.pantryFoods), hoje = dailyDateKey(new Date());
  const voltar = useNavigate();
  const [chegou] = useState(() => pedido && !visitasAbertas.has(visita) ? pedido : null);
  const [aberta, setAberta] = useState<{ titulo: string; ids: string[] } | null>(() => chegou && itens.some(item => item.id === chegou) ? { titulo: '', ids: [chegou] } : null), [anotando, setAnotando] = useState<string | null>(chegou === 'novo' ? '' : null), [tudo, setTudo] = useState(false), [saindo, setSaindo] = useState<AlimentoEmCasa | null>(null);
  useEffect(() => { if (irAte) secao.current?.scrollIntoView({ block: 'start' }); }, [irAte]);
  useEffect(() => { if (chegou) visitasAbertas.add(visita); }, [chegou, visita]);
  const lugares = prateleiras(itens, hoje), { frase, tambem } = porOndeComecar(lugares, hoje), ideia = receitaParaUsar(lugares, despensa), curtas = linhasCurtas(lugares), primeiros = lugares.semana.find(lugar => lugar.itens.length)?.itens;
  const noArmario = saindo && !itens.some(item => item.id === saindo.id) ? prateleiras([...itens, saindo], hoje) : lugares;
  const linhas = tudo ? { vencidos: lugares.vencidos, semana: lugares.semana.flatMap(lugar => lugar.itens), depois: lugares.depois } : curtas;
  const tirar: Tirar = (item, usou, quanto) => {
    const { acabou } = loja().tirarDeCasa(item.id, quanto);
    if (acabou && !parado) setSaindo(item);
    toast(usou ? acabou ? `${item.nome}: usado.` : `${item.nome}: usei ${quanto}.` : acabou ? `${item.nome} saiu.` : `${item.nome}: ${quanto} fora.`, {
      action: { label: 'Desfazer', onClick: () => { setSaindo(null); loja().voltarParaCasa(item); } },
      ...(usou && acabou ? { cancel: { label: 'Pôr no mercado', onClick: () => porNoMercado(item) } } : {}),
    });
  };
  const linha = (item: AlimentoEmCasa) => <LinhaDaCasa key={item.id} item={item} hoje={hoje} aoTirar={tirar} aoAbrir={() => setAberta({ titulo: item.nome, ids: [item.id] })} />;

  return <section ref={secao} id={ONDE_FICA} className="ds-moldura casa" aria-labelledby={`${id}-casa`}>
    {doParaVencer && <button type="button" className="ds-elo casa-volta" onClick={() => voltar(-1)}><ArrowLeft size={16} aria-hidden="true" />Para vencer</button>}
    <h2 id={`${id}-casa`} className="ds-titulo-ornado" tabIndex={-1}>Em casa</h2>
    {itens.length || saindo ? <>
      <p className="casa-frase">{frase || 'O armário ficou vazio.'}{tambem && <small data-passou="">{tambem}</small>}{ideia && <small>{primeiros?.length === 1 && primeiros[0].nome === ideia.alimento ? 'Vai' : `${ideia.alimento} vai`} na sua receita {ideia.receita}.</small>}</p>
      <Armario lugares={noArmario} saindo={saindo?.id} aoSaiu={() => setSaindo(null)} aoTocar={(titulo, deles) => setAberta({ titulo: deles.length === 1 ? deles[0].nome : titulo, ids: deles.map(item => item.id) })} aoAnotar={setAnotando} />
      {GRUPOS.map(grupo => linhas[grupo.id].length > 0 && <div key={grupo.id} role="group" aria-label={grupo.nome} data-grupo={grupo.id}><h3>{grupo.nome}</h3><ul>{linhas[grupo.id].map(linha)}</ul></div>)}
      {curtas.escondidos > 0 && <button type="button" className="ds-elo casa-todos" aria-expanded={tudo} onClick={() => setTudo(!tudo)}>{tudo ? 'Mostrar menos' : `Ver todos os ${itens.length}`}</button>}
    </> : <><ArmarioFechado /><p className="casa-convite">Anote o que tem validade curta e veja aqui o que usar primeiro.</p></>}
    <button type="button" className="ds-botao casa-anotar" data-tipo={itens.length ? 'secundario' : 'primario'} onClick={() => setAnotando('')}><Plus size={16} aria-hidden="true" />Anotar alimento</button>
    {itens.length > 0 && <p className="casa-nota">Toque num dia do armário para ver ou anotar. Registrar uma refeição não desconta daqui.</p>}
    {anotando !== null && <FolhaEmCasa item={null} dia={anotando} aoFechar={() => setAnotando(null)} />}
    {aberta && <FolhaDoLugar {...aberta} hoje={hoje} aoTirar={tirar} aoFechar={() => setAberta(null)} />}
  </section>;
}

const GRUPOS = [{ id: 'vencidos', nome: 'Já passou da data' }, { id: 'semana', nome: 'Próximos 7 dias' }, { id: 'depois', nome: 'Depois' }] as const;
const detalhes = (item: AlimentoEmCasa, hoje: string) => [prazoFalado(venceEm(item), hoje), quantoTem(item), item.aberto ? 'aberto' : ''].filter(Boolean);

/** A linha sai da lista com o alimento: quem usa teclado ou leitor de tela continua na linha ao lado, não no começo da página. */
function seguirNaLista(evento: MouseEvent<HTMLButtonElement>) {
  const linha = evento.currentTarget.closest('li'), casa = linha?.closest('.casa'), todos = () => [...casa?.querySelectorAll<HTMLElement>('.casa-usei') ?? []];
  const lugar = todos().findIndex(botao => linha?.contains(botao));
  requestAnimationFrame(() => { if (linha?.isConnected) return; const restam = todos(); (restam[Math.min(lugar, restam.length - 1)] ?? casa?.querySelector<HTMLElement>('.casa-anotar'))?.focus({ preventScroll: true }); });
}

/** A linha: tocar no nome abre as opções, "Usei" resolve na hora. Do que passou da data, jogar fora também fica à mão. */
function LinhaDaCasa({ item, hoje, aoTirar, aoAbrir }: { item: AlimentoEmCasa; hoje: string; aoTirar: Tirar; aoAbrir: () => void }) {
  const partes = saoEmbalagens(item), ditos = detalhes(item, hoje), passou = venceEm(item) < hoje;
  // O título do grupo já diz que passou da data: aqui basta há quanto tempo.
  const curtos = [passou ? prazoNaEtiqueta(venceEm(item), hoje) : maiuscula(ditos[0]), ...ditos.slice(1)];
  return <li data-passou={passou ? '' : undefined}>
    <button type="button" className="cald-comida" aria-label={`${item.nome}, ${ditos.join(', ')}. Ver opções`} onClick={aoAbrir}><FiguraDaComida nome={item.nome} /><span><strong>{item.nome}</strong><small>{curtos.map(dito => <span key={dito}>{dito}</span>)}</small></span></button>
    {passou && <button type="button" className="ds-botao casa-fora" data-tipo="secundario" data-icone="" aria-label={`Joguei fora: ${[item.nome, quantoTem(item)].filter(Boolean).join(', ')}`} onClick={evento => { seguirNaLista(evento); aoTirar(item, false); }}><Trash2 size={18} aria-hidden="true" /></button>}
    <button type="button" className="ds-botao casa-usei" data-tipo="secundario" data-curto="" aria-label={`${partes ? 'Usei 1' : 'Usei'}: ${item.nome}`} onClick={evento => { seguirNaLista(evento); aoTirar(item, true, partes ? 1 : undefined); }}><Check size={16} aria-hidden="true" />{partes ? 'Usei 1' : 'Usei'}</button>
  </li>;
}

/** O que a pessoa tocou no armário: um alimento abre direto; vários aparecem para escolher. */
function FolhaDoLugar({ titulo, ids, hoje, aoTirar, aoFechar }: { titulo: string; ids: string[]; hoje: string; aoTirar: Tirar; aoFechar: () => void }) {
  const itens = useAppStore(state => state.alimentosEmCasa).filter(item => ids.includes(item.id)), [escolhido, setEscolhido] = useState<string | null>(ids.length === 1 ? ids[0] : null), [fazendo, setFazendo] = useState<'abrir' | 'ajustar' | null>(null);
  const item = itens.find(outro => outro.id === escolhido), acabou = !itens.length;
  useEffect(() => { if (acabou) aoFechar(); }, [acabou, aoFechar]);
  if (acabou) return null;
  if (item && fazendo === 'abrir') return <FolhaAbri item={item} aoFechar={aoFechar} />;
  if (item && fazendo === 'ajustar') return <FolhaEmCasa item={item} aoFechar={aoFechar} />;
  if (item) return <FolhaDoAlimento key={item.id} item={item} hoje={hoje} aoFazer={setFazendo} aoTirar={(...oque) => { aoTirar(...oque); aoFechar(); }} aoFechar={aoFechar} />;
  return <Folha titulo={titulo} descricao="Toque no nome para ver as opções." aoFechar={aoFechar}>
    <div className="casa"><ul>{itens.map(outro => <LinhaDaCasa key={outro.id} item={outro} hoje={hoje} aoTirar={aoTirar} aoAbrir={() => setEscolhido(outro.id)} />)}</ul></div>
  </Folha>;
}

/** Um alimento de perto. Com embalagens contadas, a pessoa diz quantas; o resto fica em casa. */
function FolhaDoAlimento({ item, hoje, aoFazer, aoTirar, aoFechar }: { item: AlimentoEmCasa; hoje: string; aoFazer: (oque: 'abrir' | 'ajustar') => void; aoTirar: Tirar; aoFechar: () => void }) {
  const partes = saoEmbalagens(item), total = item.quantidade ?? 1, [quantas, setQuantas] = useState(1), despensa = useAppStore(state => state.pantryFoods), passou = venceEm(item) < hoje, receitas = passou ? [] : receitasCom(item, despensa).slice(0, 3), quanto = partes ? quantas : undefined;
  return <Folha titulo={item.nome} descricao={`${maiuscula(prazoComData(venceEm(item), hoje))}.${item.aberto ? ' Já está aberto.' : ''}`} aoFechar={aoFechar}>
    <div className="casa-ficha">
      <span className="casa-retrato"><FiguraDaComida nome={item.nome} /></span>
      {partes ? <div className="casa-quantas" role="group" aria-label="Quantas">
        <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Menos uma" disabled={quantas <= 1} onClick={() => setQuantas(quantas - 1)}><Minus size={18} aria-hidden="true" /></button>
        <output aria-live="polite"><strong>{quantas}</strong><small>de {quantoTem(item)}</small></output>
        <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Mais uma" disabled={quantas >= total} onClick={() => setQuantas(quantas + 1)}><Plus size={18} aria-hidden="true" /></button>
      </div> : quantoTem(item) && <p className="casa-tem">{quantoTem(item)}</p>}
      {receitas.length > 0 && <p className="casa-tem">Vai nas suas receitas: {receitas.join(', ')}</p>}
    </div>
    <div className="casa-acabou" data-passou={passou ? '' : undefined}>
      {passou && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoTirar(item, false, quanto)}><Trash2 size={18} aria-hidden="true" />Joguei fora</button>}
      <button type="button" className="ds-botao" data-tipo={passou ? 'secundario' : 'primario'} onClick={() => aoTirar(item, true, quanto)}><Check size={18} aria-hidden="true" />{partes ? quantas === total ? 'Usei tudo' : `Usei ${quantas}` : 'Usei'}</button>
    </div>
    <div className="casa-opcoes">
      {!item.aberto && !passou && <button type="button" onClick={() => aoFazer('abrir')}><PackageOpen size={20} aria-hidden="true" />{partes ? 'Abri 1' : 'Abri'}</button>}
      {!passou && <button type="button" onClick={() => aoTirar(item, false, quanto)}><Trash2 size={20} aria-hidden="true" />Joguei fora</button>}
      <button type="button" onClick={() => aoFazer('ajustar')}><PencilLine size={20} aria-hidden="true" />Ajustar</button>
      <button type="button" onClick={() => porNoMercado(item)}><ShoppingBasket size={20} aria-hidden="true" />Pôr na lista</button>
    </div>
  </Folha>;
}

function FolhaEmCasa({ item, dia = '', aoFechar }: { item: AlimentoEmCasa | null; dia?: string; aoFechar: () => void }) {
  const [nome, setNome] = useState(item?.nome ?? ''), [validade, setValidade] = useState(item?.validade ?? dia), [erro, setErro] = useState(''), campo = useRef<HTMLInputElement>(null);
  const [quantidade, setQuantidade] = useState(item?.quantidade ? String(item.quantidade).replace('.', ',') : ''), [unidade, setUnidade] = useState(item?.unidade ?? ''), [comQuanto, setComQuanto] = useState(Boolean(item?.quantidade)), quanto = useRef<HTMLInputElement>(null);
  const despensa = useAppStore(state => state.pantryFoods), emCasa = useAppStore(state => state.alimentosEmCasa), escrito = nome.trim();
  const daDespensa = useMemo(() => despensa.filter(outro => !outro.arquivado && !outro.receita).map(outro => outro.nome), [despensa]);
  const sugestoes = item ? [] : (escrito ? sugestoesPara(escrito, daDespensa, []).map(outra => maiuscula(outra.nome)) : daDespensa.filter(outro => !emCasa.some(guardado => chaveDoNome(guardado.nome) === chaveDoNome(outro))).slice(0, 8)).filter(outra => chaveDoNome(outra) !== chaveDoNome(escrito));
  const salvar = (outro: boolean) => {
    const falha = tentar(() => {
      const quantos = numero(quantidade);
      if (Number.isNaN(quantos)) throw new Error('Informe uma quantidade válida.');
      const entrada = { nome: maiuscula(escrito), validade, quantidade: quantos, unidade };
      if (item) loja().ajustarEmCasa(item.id, entrada); else loja().porEmCasa(entrada);
    });
    setErro(falha);
    if (falha) return;
    if (!outro) { aoFechar(); return; }
    toast(`${maiuscula(escrito)} está em casa.`); setNome(''); setValidade(dia); setQuantidade(''); setUnidade(''); setComQuanto(false); campo.current?.focus();
  };
  return <Folha titulo={item ? 'Ajustar o alimento' : 'Anotar alimento'} descricao="O nome e até quando ele vale." aoFechar={aoFechar}>
    <form className="liceu-form" onChange={() => setErro('')} onSubmit={evento => { evento.preventDefault(); salvar(false); }}>
      <label className="ds-campo casa-qual"><span>Alimento</span><span><i className="li-escrevendo" key={escrito ? 'com' : 'sem'} data-vazio={escrito ? undefined : ''} aria-hidden="true"><FiguraDaComida nome={escrito || 'leite'} /></i>
        <input ref={campo} value={nome} maxLength={LIMITES_DA_CASA.nome} placeholder="Iogurte, queijo…" autoComplete="off" enterKeyHint="done" onChange={evento => setNome(evento.target.value)} /></span></label>
      {sugestoes.length > 0 && <div className="li-sempre"><ul aria-label={escrito ? 'Sugestões' : 'Da sua despensa'}>{sugestoes.map(outra => <li key={outra}><button type="button" onMouseDown={evento => evento.preventDefault()} onClick={() => { setNome(outra); setErro(''); }}><FiguraDaComida nome={outra} />{outra}</button></li>)}</ul></div>}
      <div className="ds-campo"><span>Vale até</span><PrazoOuData rotulo="Vale até" valor={validade} aoEscolher={dia => { setValidade(dia); setErro(''); }} /></div>
      {comQuanto ? <div className="liceu-duas">
        <label className="ds-campo"><span>Quanto tem</span><input ref={quanto} value={quantidade} inputMode="decimal" placeholder="Opcional" onChange={evento => setQuantidade(evento.target.value)} /></label>
        <label className="ds-campo"><span>Unidade</span><input value={unidade} maxLength={LIMITES_DA_CASA.unidade} placeholder="caixas, kg…" onChange={evento => setUnidade(evento.target.value)} /></label>
      </div> : <button type="button" className="ds-elo casa-quanto" onClick={() => { setComQuanto(true); requestAnimationFrame(() => quanto.current?.focus()); }}><Plus size={16} aria-hidden="true" />Quantidade</button>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao casa-inteiro" data-tipo="primario">Salvar</button>
      {!item && <button type="button" className="ds-botao casa-outro" data-tipo="fantasma" onClick={() => salvar(true)}>Salvar e anotar outro</button>}
    </form>
  </Folha>;
}

/** Aberto, o alimento costuma durar menos: vale o que vencer primeiro. */
function FolhaAbri({ item, aoFechar }: { item: AlimentoEmCasa; aoFechar: () => void }) {
  const [ate, setAte] = useState(''), [erro, setErro] = useState(''), hoje = dailyDateKey(new Date());
  const salvar = () => {
    const falha = tentar(() => { if (!ate) throw new Error('Escolha até quando vale depois de aberto.'); loja().abrirEmCasa(item.id, ate); });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo={`Abri: ${item.nome}`} descricao={`Até quando vale depois de aberto? A embalagem costuma dizer.${saoEmbalagens(item) ? ' As outras continuam com a data delas.' : ''}`} aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <PrazoOuData rotulo="Vale depois de aberto até" valor={ate} min={hoje} aoEscolher={dia => { setAte(dia); setErro(''); }} />
      {ate > item.validade && <p className="liceu-nota">A validade vem antes: continua valendo a data da embalagem.</p>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao casa-inteiro" data-tipo="primario">Salvar</button>
    </form>
  </Folha>;
}

/** Depois da compra: a validade de cada alimento, para quem quiser. Fica fechado, porque pular é o padrão. */
export function ValidadeDaCompra({ itens }: { itens: ReadonlyArray<{ id: string; nome: string; quantidade?: number; unidade?: string }> }) {
  const guardados = useAppStore(state => state.alimentosEmCasa), hoje = dailyDateKey(new Date()), [postos, setPostos] = useState<Record<string, string>>({}), [erro, setErro] = useState('');
  if (!itens.length) return null;
  return <details className="casa-compra"><summary><CalendarClock size={16} aria-hidden="true" />Anotar validade ({itens.length})</summary>
    <p className="liceu-nota">Só do que você quiser acompanhar. Fica em "Em casa", no Caldeirão.</p>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <ul>{itens.map(item => {
      const guardado = guardados.find(outro => outro.id === postos[item.id]);
      return <li key={item.id} data-posto={guardado ? '' : undefined}><FiguraDaComida nome={item.nome} /><strong>{item.nome}</strong>
        {guardado ? <p className="casa-posto" role="status"><Check size={16} aria-hidden="true" /><span>{maiuscula(prazoFalado(guardado.validade, hoje))}</span><button type="button" className="ds-elo" aria-label={`Desfazer a validade de ${item.nome}`} onClick={() => loja().tirarDeCasa(guardado.id)}>Desfazer</button></p>
          : <PrazoOuData curto rotulo={`${item.nome} vale até`} valor="" aoEscolher={validade => setErro(tentar(() => {
            const { id } = loja().porEmCasa({ nome: maiuscula(item.nome), validade, quantidade: item.quantidade, unidade: item.unidade });
            setPostos(antes => ({ ...antes, [item.id]: id }));
          }))} />}
      </li>;
    })}</ul>
  </details>;
}

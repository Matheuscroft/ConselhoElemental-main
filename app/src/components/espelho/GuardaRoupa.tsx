import { useMemo, useState } from 'react';
import { Check, Plus, Shirt } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import type { LookEmCena, RoupaEmCena } from '@/components/foco/cena-comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { CATEGORIAS_DE_PECA, OCASIOES, SAIDAS, diarioDe, diasSemUsar, idDoUso, nomeNaLista, pecasParadas, ultimoUsoPorPeca } from '@/lib/espelho/guarda-roupa';
import { arrumarNoVarao, corDaRoupa, diasComPecas, roupaDaPeca, seteDiasDoDiario } from '@/lib/espelho/roupas';
import type { Desejo, Look, Peca, Uso } from '@/lib/espelho/tipos';
import { aindaParaDoar, idDaDoacaoDe } from '@/lib/listas/doacoes';
import { TIPOS_DE_MOMENTO } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { FichaDaPeca, FichaDoDesejo, FichaDoLook, FolhaDaSaida, FolhaDoCuidado } from './FichaDaPeca';
import { FormularioDaPeca, FormularioDoDesejo, FormularioDoDia, FormularioDoLook } from './FormulariosDaRoupa';
import { GuardaRoupaVivo } from './GuardaRoupaVivo';
import { FilaDeRetratos, RetratoDaPeca, RetratoDaRoupa } from './RetratoDaPeca';
import { reais } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import './espelho-vivo.css';
import './guarda-roupa.css';

type Aberta = { tipo: 'ficha' | 'ajustar' | 'cuidar' | 'saida' | 'look' | 'ajustar-look' | 'desejo'; id: string } | { tipo: 'nova'; categoria?: string } | { tipo: 'novo-look' | 'novo-desejo' } | { tipo: 'dia'; dia?: string };
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], SAIU = { doada: 'Doada', vendida: 'Vendida', guardada: 'Guardada longe' } as const, POR_VEZ = 30;
const extenso = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }), aoMeioDia = (dia: string) => new Date(`${dia}T12:00:00Z`);
const loja = () => useAppStore.getState();

/** A aba Roupas: o armário vivo, os looks montados, o diário do que vesti e os desejos. Só registra; nada paga. */
export function GuardaRoupa() {
  const itens = useAppStore(state => state.espelhoItens), tarefas = useAppStore(state => state.tasks), momentos = useAppStore(state => state.lacosMomentos), listas = useAppStore(state => state.listasItens), hoje = dailyDateKey(new Date());
  const separadas = useMemo(() => new Set(aindaParaDoar(listas, { espelhoItens: itens }).flatMap(item => item.doar?.modulo === 'espelho' ? [item.doar.id] : [])), [listas, itens]);
  const { pecas, saidas, looks, desejos, diario, ultimos, paradas, deHoje } = useMemo(() => {
    const todas = arrumarNoVarao(itens.filter((item): item is Peca => item.kind === 'peca'));
    return {
      pecas: todas.filter(peca => !peca.saida), saidas: todas.filter(peca => peca.saida), looks: itens.filter((item): item is Look => item.kind === 'look'), desejos: itens.filter((item): item is Desejo => item.kind === 'desejo'),
      diario: diarioDe(itens), ultimos: ultimoUsoPorPeca(itens), paradas: pecasParadas(itens, hoje).filter(({ peca }) => !separadas.has(peca.id)), deHoje: itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(hoje))?.pecaIds ?? [],
    };
  }, [itens, hoje, separadas]);
  const [modo, setModo] = useState<'pecas' | 'looks'>('pecas'), [naFrente, setNaFrente] = useState(() => diario.flatMap(uso => uso.pecaIds).find(id => pecas.some(peca => peca.id === id)) ?? ''), [lookNaFrente, setLookNaFrente] = useState('');
  const [pilha, setPilha] = useState<Aberta[]>([]), [rajadas, setRajadas] = useState(0), [filtro, setFiltro] = useState(''), [verSaidas, setVerSaidas] = useState(false), [quantos, setQuantos] = useState(0);
  const janela = pilha.at(-1), abrir = (nova: Aberta) => setPilha(antes => [...antes, nova]), voltar = () => setPilha(antes => antes.slice(0, -1)), fechar = () => setPilha([]);

  const encargoDe = (peca: Peca) => tarefas.find(tarefa => tarefa.id === peca.encargoId && !tarefa.isCompleted), achar = (id: string) => pecas.find(peca => peca.id === id) ?? saidas.find(peca => peca.id === id), asPecas = (ids: readonly string[]) => arrumarNoVarao(ids.map(achar).filter((peca): peca is Peca => !!peca));
  const haQuanto = (dia: string) => { const dias = diasSemUsar(dia, hoje); return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : dias <= 60 ? `há ${dias} dias` : `em ${dataCurta(dia)}`; };
  const separada = (peca: Peca) => separadas.has(peca.id);
  const separar = (peca: Peca) => {
    const origem = { modulo: 'espelho', id: peca.id } as const, estava = separada(peca), por = () => loja().separarParaDoar(peca.nome, origem), tirar = () => loja().tirarDaDoacao(idDaDoacaoDe(origem));
    if (estava) tirar(); else por();
    fechar();
    toast(estava ? `${peca.nome} saiu de “Para doar”` : `${peca.nome} está em “Para doar”, nas Listas`, { action: { label: 'Desfazer', onClick: estava ? por : tirar } });
  };
  /** Como uma peça está, em poucas palavras. */
  const comoEsta = (peca: Peca): { texto: string; atencao: boolean } => {
    const encargo = encargoDe(peca), parada = paradas.find(item => item.peca.id === peca.id), ultimo = ultimos.get(peca.id);
    if (peca.saida) return { texto: SAIU[peca.saida], atencao: false };
    if (separada(peca)) return { texto: 'Separada para doar', atencao: false };
    if (encargo) return { texto: `${encargo.title.split(' · ')[0]}${encargo.dueDate ? ` até ${dataCurta(String(encargo.dueDate).slice(0, 10))}` : ''}`, atencao: false };
    if (parada) return { texto: `Sem uso há ${parada.dias} dias`, atencao: true };
    return { texto: ultimo ? `Usada ${haQuanto(ultimo)}` : 'Ainda sem uso anotado', atencao: false };
  };
  const vestir = (ids: readonly string[], nome: string) => {
    const antes = itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(hoje)), erro = tentar(() => loja().usei([...ids]));
    if (erro) return void toast.error(erro);
    setRajadas(vez => vez + 1);
    toast(`${nome} no diário de hoje`, { action: { label: 'Desfazer', onClick: () => { const falha = tentar(() => loja().salvarUso(antes ? { ...antes, pecaIds: antes.pecaIds } : { dia: hoje, pecaIds: [] })); if (falha) toast.error(falha); } } });
  };
  const role = (id: string | undefined) => { const momento = momentos.find(item => item.id === id); return momento ? momento.titulo || TIPOS_DE_MOMENTO[momento.tipo] : null; };

  const cenaDasPecas = useMemo(() => pecas.map((peca): RoupaEmCena => ({ id: peca.id, tipo: roupaDaPeca(peca), cor: corDaRoupa(peca), parada: paradas.some(item => item.peca.id === peca.id), hoje: deHoje.includes(peca.id), cuidando: tarefas.some(tarefa => tarefa.id === peca.encargoId && !tarefa.isCompleted) })), [pecas, paradas, deHoje, tarefas]);
  const cenaDosLooks = useMemo(() => looks.map((look): LookEmCena => ({ id: look.id, hoje: look.pecaIds.every(id => deHoje.includes(id)), pecas: [...pecas, ...saidas].filter(peca => look.pecaIds.includes(peca.id)).map(peca => ({ id: peca.id, tipo: roupaDaPeca(peca), cor: corDaRoupa(peca) })) })), [looks, pecas, saidas, deHoje]);
  const qualPeca = Math.max(0, pecas.findIndex(peca => peca.id === naFrente)), peca = pecas[qualPeca], qualLook = Math.max(0, looks.findIndex(look => look.id === lookNaFrente)), look = looks[qualLook];
  const categorias = CATEGORIAS_DE_PECA.filter(item => pecas.some(outra => outra.categoria === item.id)), filtra = pecas.length > 6 && categorias.length > 1, visiveis = pecas.filter(outra => !filtra || !filtro || outra.categoria === filtro);
  const estado = peca && comoEsta(peca), vestidaHoje = !!peca && deHoje.includes(peca.id), lookHoje = !!look && look.pecaIds.every(id => deHoje.includes(id)), juntos = look ? diasComPecas(itens, look.pecaIds) : [];
  const daJanela = janela && 'id' in janela ? achar(janela.id) : undefined, lookDaJanela = janela && 'id' in janela ? looks.find(item => item.id === janela.id) : undefined, desejoDaJanela = janela && 'id' in janela ? desejos.find(item => item.id === janela.id) : undefined;
  const comprar = (desejo: Desejo) => { const nova = loja().comprarDesejo(desejo.id); fechar(); setModo('pecas'); setNaFrente(nova.id); toast(`${desejo.nome} foi para o armário`, { action: { label: 'Dizer a cor', onClick: () => abrir({ tipo: 'ajustar', id: nova.id }) } }); };
  const semana = seteDiasDoDiario(itens, hoje);

  return <>
    {!pecas.length ? <section className="ds-moldura" aria-labelledby="roupa-vazia">
      <h2 id="roupa-vazia" className="ds-titulo-ornado">O que você mais usa?</h2>
      <p className="liceu-nota ev-centro">Guarde uma peça. Depois, um toque em "Usei hoje" conta a história dela.</p>
      <ul className="ds-fichas ev-escolha" data-colunas="3">{CATEGORIAS_DE_PECA.map(item => <li key={item.id}><button type="button" onClick={() => abrir({ tipo: 'nova', categoria: item.id })}><RetratoDaRoupa tipo={roupaDaPeca({ nome: '', categoria: item.id })} />{item.nome}</button></li>)}</ul>
    </section> : <section className="ev-principal" aria-labelledby="roupa-na-frente">
      <div className="ds-fichas ds-fichas--linha ev-de-hoje gr-modos" role="group" aria-label="O que mostrar"><button type="button" aria-pressed={modo === 'pecas'} onClick={() => setModo('pecas')}>Peças</button><button type="button" aria-pressed={modo === 'looks'} onClick={() => setModo('looks')}>Looks</button></div>
      {modo === 'pecas' && peca && estado ? <>
        <GuardaRoupaVivo key="pecas" pecas={cenaDasPecas} escolhido={qualPeca} rajadas={rajadas} aoEscolher={qual => setNaFrente(pecas[qual]?.id)} aoTocar={() => abrir({ tipo: 'ficha', id: peca.id })} />
        <div className="ev-legenda" aria-live="polite">
          <h2 id="roupa-na-frente"><button type="button" onClick={() => abrir({ tipo: 'ficha', id: peca.id })}>{peca.nome}</button></h2>
          <p data-atencao={estado.atencao || undefined}>{estado.texto}</p>
        </div>
        <div className="ev-acoes">
          <button type="button" className="ds-botao" data-tipo="primario" disabled={vestidaHoje} onClick={() => vestir([peca.id], peca.nome)}>{vestidaHoje && <Check size={18} aria-hidden="true" />}{vestidaHoje ? 'Usada hoje' : 'Usei hoje'}</button>
          {estado.atencao ? <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'saida', id: peca.id })}>Decidir</button>
            : <button type="button" className="ds-botao" data-tipo="secundario" disabled={!!encargoDe(peca)} onClick={() => abrir({ tipo: 'cuidar', id: peca.id })}>{encargoDe(peca) ? 'Já mandou' : 'Mandar cuidar'}</button>}
        </div>
      </> : look ? <>
        <GuardaRoupaVivo key="looks" looks={cenaDosLooks} escolhido={qualLook} rajadas={rajadas} aoEscolher={qual => setLookNaFrente(looks[qual]?.id)} aoTocar={() => abrir({ tipo: 'look', id: look.id })} />
        <div className="ev-legenda" aria-live="polite">
          <h2 id="roupa-na-frente"><button type="button" onClick={() => abrir({ tipo: 'look', id: look.id })}>{look.nome}</button></h2>
          <p>{juntos[0] ? `Usado ${haQuanto(juntos[0])}` : 'Ainda não usado junto'}</p>
        </div>
        <div className="ev-acoes">
          <button type="button" className="ds-botao" data-tipo="primario" disabled={lookHoje} onClick={() => vestir(look.pecaIds, look.nome)}>{lookHoje && <Check size={18} aria-hidden="true" />}{lookHoje ? 'Usado hoje' : 'Usei hoje'}</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo-look' })}><Plus size={18} aria-hidden="true" />Novo look</button>
        </div>
      </> : <div className="ds-moldura gr-convite">
        <h2 id="roupa-na-frente" className="ds-titulo-ornado">Monte um look</h2>
        <FilaDeRetratos pecas={pecas} />
        <p className="liceu-nota ev-centro">Guarde as combinações que dão certo, para repetir sem pensar.</p>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'novo-look' })}><Plus size={16} aria-hidden="true" />Montar o primeiro</button>
      </div>}
    </section>}

    {pecas.length > 0 && <section className="ds-moldura" aria-labelledby="roupa-diario">
      <h2 id="roupa-diario" className="ds-titulo-ornado">O que vesti</h2>
      <ol className="gr-varal">{semana.map(({ dia, uso }) => { const doDia = uso ? asPecas(uso.pecaIds) : []; return <li key={dia} data-hoje={dia === hoje || undefined}>
        <button type="button" aria-label={`${extenso.format(aoMeioDia(dia))}: ${doDia.length ? doDia.map(outra => outra.nome).join(', ') : 'nada anotado'}`} onClick={() => abrir({ tipo: 'dia', dia })}>
          <b>{LETRAS[aoMeioDia(dia).getUTCDay()]}</b>
          <span>{doDia.length ? <>{doDia.slice(0, 3).map(outra => <RetratoDaPeca key={outra.id} peca={outra} tamanho="pequeno" />)}{doDia.length > 3 && <small>+{doDia.length - 3}</small>}</> : <i><Plus size={16} aria-hidden="true" /></i>}</span>
        </button></li>; })}</ol>
      {quantos > 0 && <ul className="ev-lista ev-lista-produtos">{diario.slice(0, quantos).map(uso => { const doDia = asPecas(uso.pecaIds); return <li key={uso.id}><button type="button" className="ev-abrir gr-dia" onClick={() => abrir({ tipo: 'dia', dia: uso.dia })}>
        <FilaDeRetratos pecas={doDia} ate={3} />
        <span><strong>{dataCurta(uso.dia)}</strong><small>{doDia.map(outra => outra.nome).join(', ')}</small>{(uso.ocasiao || role(uso.momentoId)) && <small>{[nomeNaLista(OCASIOES, uso.ocasiao), role(uso.momentoId)].filter(Boolean).join(' · ')}</small>}{uso.nota && <small>{uso.nota}</small>}</span>
      </button></li>; })}</ul>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'dia' })}><Plus size={16} aria-hidden="true" />Outro dia</button>
        {diario.length > quantos && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setQuantos(quantos + POR_VEZ)}>{quantos ? 'Ver mais' : `Ver o diário (${diario.length})`}</button>}
        {quantos > 0 && diario.length <= quantos && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setQuantos(0)}>Esconder o diário</button>}
      </div>
    </section>}

    {paradas.length > 0 && <section className="ds-moldura" aria-labelledby="roupa-paradas">
      <h2 id="roupa-paradas" className="ds-titulo-ornado">Paradas há meio ano</h2>
      <p className="liceu-nota ev-centro">Doar, vender ou consertar? A decisão é sua.</p>
      <ul className="ev-lista gr-paradas" data-curto="">{paradas.map(({ peca: outra, dias }) => <li key={outra.id}>
        <button type="button" className="ev-abrir" onClick={() => abrir({ tipo: 'ficha', id: outra.id })}><RetratoDaPeca peca={outra} /><span><strong>{outra.nome}</strong><small>Sem uso há {dias} dias</small></span></button>
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Decidir sobre ${outra.nome}`} onClick={() => abrir({ tipo: 'saida', id: outra.id })}>Decidir</button>
      </li>)}</ul>
    </section>}

    {(pecas.length > 0 || saidas.length > 0) && <section className="ds-moldura" aria-labelledby="roupa-pecas">
      <h2 id="roupa-pecas" className="ds-titulo-ornado">Tudo no armário</h2>
      {filtra && <div className="ds-fichas ds-fichas--linha ev-de-hoje" role="group" aria-label="Mostrar">{[{ id: '', nome: `Todas (${pecas.length})` }, ...categorias].map(item => <button key={item.id} type="button" aria-pressed={filtro === item.id} onClick={() => setFiltro(item.id)}>{item.nome}</button>)}</div>}
      <ul className="ds-fichas ev-escolha" data-colunas="3">{visiveis.map(outra => { const { texto, atencao } = comoEsta(outra); return <li key={outra.id}><button type="button" onClick={() => abrir({ tipo: 'ficha', id: outra.id })}><RetratoDaPeca peca={outra} /><strong>{outra.nome}</strong><small data-atencao={atencao || undefined}>{texto}</small></button></li>; })}</ul>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'nova' })}><Plus size={16} aria-hidden="true" />Nova peça</button>
        {saidas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={verSaidas} onClick={() => setVerSaidas(!verSaidas)}>Que saíram ({saidas.length})</button>}
      </div>
      {verSaidas && <ul className="ev-lista gr-paradas" data-curto="">{saidas.map(outra => <li key={outra.id}>
        <div className="ev-abrir"><RetratoDaPeca peca={outra} /><span><strong>{outra.nome}</strong><small>{SAIU[outra.saida!]}</small></span></div>
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Trazer de volta: ${outra.nome}`} onClick={() => loja().darSaidaNaPeca(outra.id, null)}>Trazer</button>
      </li>)}</ul>}
    </section>}

    <section className="ds-moldura" aria-labelledby="roupa-desejos">
      <h2 id="roupa-desejos" className="ds-titulo-ornado">Desejos</h2>
      {desejos.length ? <ul className="ev-lista">{desejos.map(desejo => <li key={desejo.id}>
        <button type="button" className="ev-abrir" onClick={() => abrir({ tipo: 'desejo', id: desejo.id })}><RetratoDaPeca peca={desejo} /><span><strong>{desejo.nome}</strong><small>{desejo.preco ? reais(desejo.preco) : nomeNaLista(CATEGORIAS_DE_PECA, desejo.categoria)}</small></span></button>
        <button type="button" className="ev-marcar" aria-label={`Comprei: ${desejo.nome}`} onClick={() => comprar(desejo)}><Shirt size={20} aria-hidden="true" /></button>
      </li>)}</ul> : <p className="liceu-nota ev-centro">A peça que você quer, com o link e o preço, para não comprar por impulso duas vezes.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo-desejo' })}><Plus size={16} aria-hidden="true" />Novo desejo</button></div>
    </section>

    {janela?.tipo === 'nova' && <FormularioDaPeca peca={null} comecarPor={janela.categoria} aoFechar={voltar} aoSalvar={id => { fechar(); setModo('pecas'); setNaFrente(id); setRajadas(vez => vez + 1); }} />}
    {daJanela && janela?.tipo === 'ficha' && <FichaDaPeca peca={daJanela} estado={comoEsta(daJanela).texto} atencao={comoEsta(daJanela).atencao} usadaHoje={deHoje.includes(daJanela.id)} cuidando={!!encargoDe(daJanela)} aoFechar={voltar}
      aoUsar={() => { fechar(); setModo('pecas'); setNaFrente(daJanela.id); vestir([daJanela.id], daJanela.nome); }} aoCuidar={() => abrir({ tipo: 'cuidar', id: daJanela.id })} aoSair={() => abrir({ tipo: 'saida', id: daJanela.id })} aoAjustar={() => abrir({ tipo: 'ajustar', id: daJanela.id })} />}
    {daJanela && janela?.tipo === 'ajustar' && <FormularioDaPeca peca={daJanela} aoFechar={voltar} aoSalvar={voltar} aoTirar={fechar} />}
    {daJanela && janela?.tipo === 'cuidar' && <FolhaDoCuidado peca={daJanela} aoFechar={voltar} aoCriar={() => { fechar(); toast(`Encargo criado para ${daJanela.nome}`); }} />}
    {daJanela && janela?.tipo === 'saida' && <FolhaDaSaida peca={daJanela} parada={paradas.find(item => item.peca.id === daJanela.id)?.dias} cuidando={!!encargoDe(daJanela)} separada={separada(daJanela)} aoSeparar={() => separar(daJanela)} aoFechar={voltar} aoCuidar={() => abrir({ tipo: 'cuidar', id: daJanela.id })} aoUsar={() => { fechar(); setModo('pecas'); setNaFrente(daJanela.id); vestir([daJanela.id], daJanela.nome); }}
      aoSair={saida => { const { id, nome } = daJanela; fechar(); loja().darSaidaNaPeca(id, saida); toast(`${nome}: ${nomeNaLista(SAIDAS, saida)?.toLowerCase()}`, { action: { label: 'Desfazer', onClick: () => loja().darSaidaNaPeca(id, null) } }); }} />}
    {janela?.tipo === 'novo-look' && <FormularioDoLook look={null} aoFechar={voltar} aoSalvar={id => { fechar(); setModo('looks'); setLookNaFrente(id ?? ''); setRajadas(vez => vez + 1); }} />}
    {lookDaJanela && janela?.tipo === 'look' && <FichaDoLook look={lookDaJanela} pecas={asPecas(lookDaJanela.pecaIds)} usadoHoje={lookDaJanela.pecaIds.every(id => deHoje.includes(id))} aoFechar={voltar} aoUsar={() => { fechar(); vestir(lookDaJanela.pecaIds, lookDaJanela.nome); }} aoAjustar={() => abrir({ tipo: 'ajustar-look', id: lookDaJanela.id })} aoAbrirPeca={id => abrir({ tipo: 'ficha', id })} />}
    {lookDaJanela && janela?.tipo === 'ajustar-look' && <FormularioDoLook look={lookDaJanela} aoFechar={voltar} aoSalvar={voltar} aoTirar={fechar} />}
    {janela?.tipo === 'dia' && <FormularioDoDia key={janela.dia ?? 'livre'} dia={janela.dia} aoFechar={voltar} aoSalvar={fechar} />}
    {janela?.tipo === 'novo-desejo' && <FormularioDoDesejo aoFechar={voltar} aoSalvar={fechar} />}
    {desejoDaJanela && janela?.tipo === 'desejo' && <FichaDoDesejo desejo={desejoDaJanela} aoFechar={voltar} aoComprar={() => comprar(desejoDaJanela)} aoTirar={() => { loja().removerDesejo(desejoDaJanela.id); fechar(); }} />}
  </>;
}

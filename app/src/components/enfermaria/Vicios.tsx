/** Vícios (ADR-041): escolher o que acompanhar, o quadro do dia, a onda, o que puxa, a ajuda e os ajustes. Não paga e não cobra. */
import { Check, ChevronRight, Minus, Phone, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Cena } from '@/components/sopro/Cena';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Folha } from '@/components/ui/Folha';
import { emReais, lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import type { AjustesDoVicio, DiaDoVicio, MetaDoVicio, TipoDeVicio } from '@/lib/enfermaria/tipos';
import {
  AJUDA, AVISO_DA_BEBIDA, FONTES, METAS, NOME_MAXIMO, PORQUE_MAXIMO, PUXA, QUANTOS_MAXIMO, SAIDAS, VICIOS, ajudaPara, comPuxao, contaDoVicio, diasDoVicio, infoDoVicio, maisUm, nomeDoPuxao, nomeDoVicio,
  planoDaOnda, quadroDoVicio, viciosGuardados, vontadeQuePassou, type EntradaDoVicio, type QuadroDoVicio,
} from '@/lib/enfermaria/vicios';
import { lerPainel } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';
import { pintarDias } from './cena-da-onda';
import { Hoje, useAbrirJanela, useEnfermaria } from './comum';
import { DesenhoDoVicio } from './DesenhoDoVicio';
import { GuiaDaOnda } from './GuiaDaOnda';
import { Erro } from './Pecas';

export type TelaDosVicios = 'novo' | 'ajuda' | 'ajustes';
const loja = () => useAppStore.getState();
const mensagem = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], diaDaSemana = (dia: string) => SEMANA[new Date(`${dia}T12:00:00`).getDay()];

function Quadro({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="ds-moldura enf-secao" aria-label={titulo}><h2 className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}
function Fichas({ rotulo, opcoes, valor, aoEscolher }: { rotulo: string; opcoes: ReadonlyArray<{ id: string; nome: string }>; valor?: string; aoEscolher: (id: string) => void }) {
  return <div className="ds-fichas ds-fichas--linha vicio-centro" role="group" aria-label={rotulo}>{opcoes.map(({ id, nome }) => <button key={id} type="button" aria-pressed={valor === id} onClick={() => { if (valor !== id) aoEscolher(id); }}>{valor === id && <Check size={16} aria-hidden="true" />}{nome}</button>)}</div>;
}
function Contador({ rotulo, valor, aoMudar }: { rotulo: string; valor: number; aoMudar: (valor: number) => void }) {
  return <div className="vicio-contador" role="group" aria-label={rotulo}><span>{rotulo}</span><span><button type="button" aria-label="Menos um" disabled={valor <= 0} onClick={() => aoMudar(valor - 1)}><Minus size={18} aria-hidden="true" /></button><output>{valor}</output><button type="button" aria-label="Mais um" disabled={valor >= QUANTOS_MAXIMO} onClick={() => aoMudar(valor + 1)}><Plus size={18} aria-hidden="true" /></button></span></div>;
}
const AvisoDaBebida = () => <div className="vicio-aviso"><strong>Antes de parar de beber</strong><p>{AVISO_DA_BEBIDA}</p></div>;

// ---------- Começar e ajustar: o mesmo formulário ----------

function Formulario({ tipo, antes, rotulo, aoGuardar }: { tipo: TipoDeVicio; antes?: AjustesDoVicio; rotulo: string; aoGuardar: (entrada: EntradaDoVicio) => void }) {
  const info = infoDoVicio({ tipo }), [meta, setMeta] = useState<MetaDoVicio>(antes?.meta ?? 'observar'), [limite, setLimite] = useState(antes?.limite ?? 3), [erro, setErro] = useState('');
  const [nome, setNome] = useState(antes?.nome ?? ''), [costume, setCostume] = useState(antes?.costume ? String(antes.costume) : ''), [preco, setPreco] = useState(antes?.preco ? paraCampo(antes.preco) : ''), [porque, setPorque] = useState(antes?.porque ?? '');
  return <form className="enf-form" onSubmit={evento => {
    evento.preventDefault();
    try { aoGuardar({ nome, meta, limite: meta === 'diminuir' ? limite : antes?.limite, costume: costume ? Number(costume) : undefined, preco: preco.trim() ? lerCentavos(preco) ?? NaN : undefined, porque }); setErro(''); } catch (e) { setErro(mensagem(e)); }
  }}>
    {tipo === 'outro' && <label className="ds-campo"><span>Que nome você dá?</span><input value={nome} maxLength={NOME_MAXIMO} autoComplete="off" onChange={e => setNome(e.target.value)} /></label>}
    <Quadro titulo="O que você quer?">
      <div className="vicio-metas" role="group" aria-label="O que você quer?">{METAS.map(item => <button key={item.id} type="button" aria-pressed={meta === item.id} onClick={() => setMeta(item.id)}><strong>{item.nome}</strong><small>{item.diz}</small></button>)}</div>
      {meta === 'diminuir' && <Contador rotulo="No máximo, por dia" valor={limite} aoMudar={setLimite} />}
      {tipo === 'bebida' && meta !== 'observar' && <AvisoDaBebida />}
    </Quadro>
    <Quadro titulo="Se quiser contar">
      {info.preco && <><div className="enf-duas"><label className="ds-campo"><span>Quantos por dia?</span><input inputMode="numeric" maxLength={3} autoComplete="off" placeholder="10" value={costume} onChange={e => setCostume(e.target.value.replace(/\D/g, ''))} /></label>
        <label className="ds-campo"><span>Preço de um</span><input inputMode="decimal" maxLength={9} autoComplete="off" placeholder="0,75" value={preco} onChange={e => setPreco(e.target.value)} /></label></div>
        <p className="enf-nota">Serve para mostrar quanto você deixou de gastar.</p></>}
      <label className="ds-campo"><span>Por que você quer isso?</span><textarea rows={2} maxLength={PORQUE_MAXIMO} placeholder="Uma frase sua. Ela aparece na hora da vontade." value={porque} onChange={e => setPorque(e.target.value)} /></label>
    </Quadro>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao enf-principal" data-tipo="primario">{rotulo}</button>
  </form>;
}

export function EscolherVicio({ aoComecar }: { aoComecar: (id: string) => void }) {
  const { registros } = useEnfermaria(), [tipo, setTipo] = useState<TipoDeVicio>(), guardados = viciosGuardados(registros);
  const jaTem = new Set<TipoDeVicio>(registros.flatMap(r => r.kind === 'nota' && 'vicio' in r && r.vicio === 'ajustes' && r.ligado && r.tipo !== 'outro' ? [r.tipo] : []));
  const antes = guardados.find(item => item.tipo === tipo && tipo !== 'outro');
  return <>
    {guardados.length > 0 && <Quadro titulo="Guardados">{guardados.map(item => <button key={item.id} type="button" className="enf-item" onClick={() => { loja().ligarVicio(item.id, true); aoComecar(item.id); }}><span className="enf-icone-tipo"><DesenhoDoVicio de={item.tipo} size={24} /></span><span><strong>{nomeDoVicio(item)}</strong><small>Voltar a acompanhar</small></span><ChevronRight size={18} aria-hidden="true" /></button>)}</Quadro>}
    <div className="vicio-tipos" role="group" aria-label="O que acompanhar">{VICIOS.filter(item => !jaTem.has(item.id)).map(item => <button key={item.id} type="button" aria-pressed={tipo === item.id} onClick={() => setTipo(item.id)}><DesenhoDoVicio de={item.id} size={46} /><strong>{item.nome}</strong></button>)}</div>
    {!tipo ? <p className="enf-nota enf-vazio-curto">Comida não entra aqui: contar deslize com comida pode fazer mal.</p> : <>
      <Formulario key={tipo} tipo={tipo} antes={antes} rotulo="Acompanhar" aoGuardar={entrada => aoComecar(loja().acompanharVicio(tipo, entrada))} />
      <p className="enf-nota enf-vazio-curto">Só você vê. Não dá nem tira pontos e não mexe no Prana.</p></>}
  </>;
}

// ---------- O quadro ----------

function Arco({ quadro }: { quadro: QuadroDoVicio }) {
  const { dias, sem, anotados } = quadro;
  return <section aria-label="Seus dias"><div className="vicio-ceu"><Cena desenhar={(c, w, h, s) => pintarDias(c, w, h, semMovimento() ? 0 : s, dias)} />
    {anotados ? <p><strong>{sem}</strong><span>de {dias.length} {dias.length === 1 ? 'dia' : 'dias'} sem</span></p> : <p data-comeco=""><strong>{dias.length === 1 ? 'Dia 1' : 'Seu mar'}</strong><span>As luzes acendem aqui</span></p>}</div>
    <p className="vicio-legenda"><span><i data-dia="sem" />sem</span><span><i data-dia="com" />com</span><span><i data-dia="vago" />sem anotar</span></p></section>;
}
function Semana({ vicio, quadro }: { vicio: AjustesDoVicio; quadro: QuadroDoVicio }) {
  const { semana, anotadosNaSemana: anotados, dentro, media } = quadro, limite = vicio.meta === 'diminuir' ? vicio.limite : undefined, teto = Math.max(4, limite ?? 0, ...semana.map(d => d.quantos ?? 0)) * 1.12;
  return <Quadro titulo="Últimos 7 dias">
    <div className="vicio-barras">{limite !== undefined && <i className="vicio-limite" style={{ insetBlockEnd: `calc(24px + ${limite / teto} * var(--altura))` }}><em>limite {limite}</em></i>}
      <ul>{semana.map(({ dia, quantos }, i) => { const nome = i === semana.length - 1 ? 'hoje' : diaDaSemana(dia); return <li key={dia}><b><span className="sr-only">{nome}: </span>{quantos ?? <><span aria-hidden="true">·</span><span className="sr-only">sem anotar</span></>}</b><i style={{ blockSize: `calc(${(quantos ?? 0) / teto} * var(--altura))` }} /><small aria-hidden="true">{nome}</small></li>; })}</ul></div>
    <p className="vicio-centro">{limite !== undefined ? <><strong>{dentro} de {anotados}</strong> {anotados === 1 ? 'dia' : 'dias'} dentro do que você escolheu</> : <>Em média, <strong>{media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</strong> por dia</>}</p>
  </Quadro>;
}
function OQuePuxa({ vicio, quadro, aoPlanejar }: { vicio: AjustesDoVicio; quadro: QuadroDoVicio; aoPlanejar: (puxao: string) => void }) {
  const { puxou, parte, vontades, passaram } = quadro, lista = puxou.slice(0, 4), semPlano = lista.find(({ id }) => id !== 'nada' && !vicio.planos?.[id]);
  if (!lista.length && !vontades) return null;
  return <Quadro titulo="O que puxa">
    {(parte || lista.length > 0) && <p className="vicio-centro">{parte && <>Mais <strong>{parte}</strong>. </>}{lista.length > 0 && lista[0].id !== 'nada' && <>O que mais puxa: <strong>{nomeDoPuxao(lista[0].id).toLowerCase()}</strong>.</>}</p>}
    {lista.length > 0 && <ul className="vicio-puxa">{lista.map(({ id, n }) => <li key={id}><span>{nomeDoPuxao(id)}</span><i aria-hidden="true"><i style={{ inlineSize: `${n / lista[0].n * 100}%` }} /></i><b>{n}</b></li>)}</ul>}
    {vontades > 0 && <p className="vicio-centro"><strong>{passaram} de {vontades}</strong> {vontades === 1 ? 'vontade passou' : 'vontades passaram'}.</p>}
    {semPlano && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoPlanejar(semPlano.id)}>Plano para {nomeDoPuxao(semPlano.id).toLowerCase()}</button>}
  </Quadro>;
}
function ArrumarUmDia({ vicio, dias, hoje }: { vicio: AjustesDoVicio; dias: readonly DiaDoVicio[]; hoje: string }) {
  const [dia, setDia] = useState(''), [quantos, setQuantos] = useState(0), [erro, setErro] = useState(''), de = (qual: string) => dias.find(d => d.dia === qual);
  if (vicio.desde >= hoje) return null;
  return <details className="ds-moldura enf-secao"><summary>Arrumar um dia</summary><form className="enf-form" onSubmit={evento => {
    evento.preventDefault();
    try { loja().guardarDiaDoVicio(vicio.id, dia, { ...de(dia), quantos }); setErro(''); toast('Guardado.'); } catch (e) { setErro(mensagem(e)); }
  }}>
    <label className="ds-campo"><span>Que dia?</span><CampoDeData rotulo="Que dia" min={vicio.desde} max={hoje} value={dia} onChange={valor => { setDia(valor); setQuantos(de(valor)?.quantos ?? 0); setErro(''); }} /></label>
    {dia && <Contador rotulo={quantos ? infoDoVicio(vicio).fiz : 'Foi sem'} valor={quantos} aoMudar={setQuantos} />}
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="secundario" disabled={!dia}>Guardar</button>
  </form></details>;
}

/** O que acabou de ser anotado. `antes` é como o dia estava, para desfazer. */
interface Anotado { dia: string; passou: boolean; antes?: DiaDoVicio; puxou?: string }
function FolhaDoAnotado({ vicio, anotado, quadro, aoMudar, aoFechar }: { vicio: AjustesDoVicio; anotado: Anotado; quadro: QuadroDoVicio; aoMudar: (anotado: Anotado) => void; aoFechar: () => void }) {
  const { dia, passou, antes, puxou } = anotado, doDia = diasDoVicio(useEnfermaria().registros, vicio.id).find(d => d.dia === dia);
  const descricao = passou ? 'Você ficou no barco até ela baixar.' : vicio.meta === 'parar' && quadro.sem ? `Um dia não apaga os outros: ${quadro.sem} de ${quadro.dias.length} continuam acesos.` : vicio.meta === 'parar' ? 'Anotar já é um passo. Amanhã tem outra luz.' : `Hoje: ${contaDoVicio(vicio, doDia?.quantos ?? 0)}.`;
  return <Folha titulo={passou ? 'A onda passou' : 'Anotado'} descricao={descricao} aoFechar={aoFechar} className="enf vicios"><div className="enf-form">
    <section className="ciclo-escolha" aria-label="O que puxou?"><h3>O que puxou?</h3><Fichas rotulo="O que puxou" opcoes={PUXA} valor={puxou} aoEscolher={id => { loja().guardarDiaDoVicio(vicio.id, dia, comPuxao(doDia, id, puxou)); aoMudar({ ...anotado, puxou: id }); }} /></section>
    {puxou && puxou !== 'nada' && <Plano vicio={vicio} puxao={puxou} />}
    {vicio.tipo === 'bebida' && !passou && <p className="enf-nota">Bebeu? Não dirija.</p>}
    <div className="enf-duas"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Pronto</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().guardarDiaDoVicio(vicio.id, dia, antes); aoFechar(); toast('Desfeito.'); }}>Desfazer</button></div>
  </div></Folha>;
}
function Plano({ vicio, puxao }: { vicio: AjustesDoVicio; puxao: string }) {
  return <section aria-label="Da próxima vez"><h3>Se vier por causa de {nomeDoPuxao(puxao).toLowerCase()}, eu posso</h3><Fichas rotulo="Eu posso" opcoes={SAIDAS} valor={vicio.planos?.[puxao]} aoEscolher={saida => loja().planejarVicio(vicio.id, puxao, saida)} /><p className="enf-nota">Aparece no meio da onda, quando der vontade.</p></section>;
}

export function PainelDoVicio({ vicio }: { vicio: AjustesDoVicio }) {
  const { registros, hoje } = useEnfermaria(), dias = diasDoVicio(registros, vicio.id), quadro = quadroDoVicio(vicio, dias, hoje), info = infoDoVicio(vicio), [onda, setOnda] = useState(false), [anotado, setAnotado] = useState<Anotado>(), [planejar, setPlanejar] = useState<string>();
  /** Um toque já guarda. O dia é o de agora, mesmo com a página aberta desde ontem. */
  const anotar = (passou: boolean) => {
    const dia = Hoje(), antes = dias.find(d => d.dia === dia), hora = new Date().getHours();
    loja().guardarDiaDoVicio(vicio.id, dia, passou ? vontadeQuePassou(antes, hora) : maisUm(antes, hora, onda));
    setOnda(false); setAnotado({ dia, passou, antes });
  };
  const responder = (dia: string, quantos: number) => loja().guardarDiaDoVicio(vicio.id, dia, { ...dias.find(d => d.dia === dia), quantos }), ontem = quadro.dias.at(-2)?.dia;
  return <>
    {vicio.meta === 'parar' ? <Arco quadro={quadro} /> : quadro.anotadosNaSemana > 0 && <Semana vicio={vicio} quadro={quadro} />}
    {quadro.ontemVago && ontem && <div className="vicio-ontem" role="group" aria-label="E ontem?"><strong>E ontem?</strong><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(ontem, 0)}>Foi sem</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(ontem, 1)}>Teve</button></div>}
    <button type="button" className="vicio-vontade" onClick={() => setOnda(true)}><DesenhoDoVicio de="onda" /><span><strong>Deu vontade</strong><small>Fique no barco até a onda passar</small></span></button>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => anotar(false)}>{info.fiz}</button>
    <p className="vicio-hoje" role="status">{quadro.hoje === undefined ? 'Hoje: ainda sem anotar' : quadro.hoje ? `Hoje: ${contaDoVicio(vicio, quadro.hoje)}` : 'Hoje: sem'}{quadro.hoje === undefined && <button type="button" className="ds-elo" onClick={() => responder(Hoje(), 0)}>Hoje foi sem</button>}</p>
    {vicio.meta !== 'parar' && !quadro.anotadosNaSemana && <p className="enf-nota vicio-centro">Anote por uns dias, e aqui aparece o desenho da sua semana.</p>}
    {quadro.poupado > 0 && <p className="vicio-poupado"><small>Você deixou de gastar</small><strong>{emReais(quadro.poupado)}</strong><small>nos dias anotados</small></p>}
    <OQuePuxa vicio={vicio} quadro={quadro} aoPlanejar={setPlanejar} />
    {vicio.porque && <Quadro titulo="O seu porquê"><p className="vicio-porque">{vicio.porque}</p></Quadro>}
    <ArrumarUmDia key={vicio.id} vicio={vicio} dias={dias} hoje={hoje} />
    {onda && <GuiaDaOnda vicio={vicio} plano={planoDaOnda(vicio, quadro.puxou)} aoPassar={() => anotar(true)} aoUsar={() => anotar(false)} aoSair={() => setOnda(false)} />}
    {anotado && <FolhaDoAnotado vicio={vicio} anotado={anotado} quadro={quadro} aoMudar={setAnotado} aoFechar={() => setAnotado(undefined)} />}
    {planejar && <Folha titulo="Um plano" descricao="Para a próxima vez." aoFechar={() => setPlanejar(undefined)} className="enf vicios"><div className="enf-form"><Plano vicio={vicio} puxao={planejar} /><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setPlanejar(undefined)}>Pronto</button></div></Folha>}
  </>;
}

// ---------- Ajuda e ajustes ----------

export function AjudaDoVicio({ tipo }: { tipo: TipoDeVicio }) {
  return <>
    <Quadro titulo="Tudo de graça"><ul className="vicio-ajuda">{ajudaPara(tipo).map(id => { const { titulo, texto, fone } = AJUDA[id]; return <li key={id} data-urgente={id === 'sos' || undefined}><strong>{titulo}</strong><p>{texto}</p>{fone && <a className="ds-botao" data-tipo="secundario" href={`tel:${fone}`}><Phone size={17} aria-hidden="true" />Ligar {fone}</a>}</li>; })}</ul></Quadro>
    {tipo === 'bebida' && <AvisoDaBebida />}
    <details className="ds-moldura enf-secao"><summary>De onde vem isto</summary><ul className="vicio-fontes">{FONTES.map(({ nome, url }) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{nome}</a></li>)}</ul></details>
    <p className="enf-nota" data-pontos>O app ajuda a perceber e a atravessar a vontade. Não faz diagnóstico nem substitui tratamento.</p>
  </>;
}
export function AjustesDoVicioTela({ vicio, aoSair }: { vicio: AjustesDoVicio; aoSair: () => void }) {
  const abrir = useAbrirJanela(), noSantuario = useAppStore(state => lerPainel(state.user.painelSantuario).cartoes.some(c => c.id === 'onda')), nome = nomeDoVicio(vicio);
  return <>
    <Formulario tipo={vicio.tipo} antes={vicio} rotulo="Guardar" aoGuardar={entrada => { loja().mudarVicio(vicio.id, entrada); toast('Guardado.'); }} />
    <Quadro titulo="No Santuário"><label className="enf-marcar"><input type="checkbox" checked={noSantuario} onChange={e => loja().mostrarOnda(e.target.checked)} /><span>Mostrar o cartão "A onda"<small>Ele tem só o nome e um desenho: não diz o que você acompanha.</small></span></label></Quadro>
    <Quadro titulo="Seus dados"><p className="enf-texto">Fica na sua conta, como o resto da Enfermaria. Não aparece no Meu diário, nos recados nem nos avisos.</p>
      <div className="enf-duas"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().ligarVicio(vicio.id, false); aoSair(); toast('Desligado. O que você anotou fica guardado.'); }}>Desligar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({ tipo: 'confirmar', titulo: `Apagar tudo de ${nome}?`, rotulo: 'Apagar', texto: 'Os dias, os planos e os ajustes saem de todos os seus aparelhos. Não dá para desfazer.', aoConfirmar: () => { loja().apagarVicio(vicio.id); aoSair(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button></div></Quadro>
  </>;
}

import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bed, Bus, CircleEllipsis, ExternalLink, FileText, IdCard, Landmark, Luggage, Pencil, PiggyBank, Plus, Ticket, Trash2, Utensils, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useEscolha } from '@/components/cofre/privacidade';
import { CampoHora } from '@/components/cycles/CampoHora';
import { AppLayout } from '@/components/layout';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { filaDe, type ItemDaFila } from '@/lib/arcadia/tipos';
import { TIPOS_DE_PARADA, custoDaViagem, paradasDa, planoDa, quandoE, roteiro, tipoDeParada, type Parada } from '@/lib/arcadia/viagens';
import { emReais, lerCentavos } from '@/lib/cofre/dinheiro';
import { situacaoDaMeta } from '@/lib/cofre/metas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { rotaDoDocumento } from '@/lib/documentos/regras';
import { documentosDaViagem } from '@/lib/documentos/viagem';
import { modelosDeMala, resumoDaMala } from '@/lib/listas/mala';
import { itensDaLista, listaPorId, type PlanoDeViagem, type TipoDeParada } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/components/listas/no-cofre.css';
import './liceu.css';
import './arcadia.css';
import './viagem.css';

const ICONES: Record<TipoDeParada, LucideIcon> = { transporte: Bus, hospedagem: Bed, passeio: Ticket, comida: Utensils, documento: FileText, outro: CircleEllipsis };
const emCampo = (centavos?: number) => centavos ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
/** Vazio é `undefined`; o que não é valor vira 0, e a conferência recusa. */
const valorDe = (escrito: string) => escrito.trim() ? lerCentavos(escrito) ?? 0 : undefined;
const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function Plano({ viagem }: { viagem: ItemDaFila }) {
  const registros = useAppStore(state => state.listasItens), cofreItens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), lacos = useAppStore(state => state.lacosItens), oculto = useEscolha('cofre:ocultar-valores');
  const loja = useAppStore.getState, irPara = useNavigate(), hoje = dailyDateKey(new Date());
  const [folha, mudarFolha] = useState<'plano' | 'parada' | 'mala' | Parada>(), [erro, setErro] = useState('');
  const setFolha = (qual: typeof folha) => { mudarFolha(qual); setErro(''); };
  const plano = planoDa(registros, viagem.id), paradas = useMemo(() => paradasDa(registros, viagem.id), [registros, viagem.id]), dias = roteiro(paradas, plano.ida), custo = custoDaViagem(paradas), faltam = paradas.filter(item => !item.marcado).length;
  const mala = plano.malaId ? listaPorId(registros, plano.malaId) : undefined, meta = cofreItens.find(item => item.id === plano.metaId && item.kind === 'goal'), guardado = meta && situacaoDaMeta(meta, lancamentos, hoje), documentos = documentosDaViagem(registros, lacos, plano, hoje), fechar = () => mudarFolha(undefined);
  const juntar = () => setErro(tentar(() => { const criada = loja().juntarParaViagem(viagem.id); toast('Meta criada no Cofre.', { action: { label: 'Desfazer', onClick: () => { if (loja().cofreItens.some(item => item.id === criada.id)) loja().removeItemDoCofre(criada.id); } } }); }));

  return <>
    <header className="ds-topo-guia"><h1>{viagem.titulo}</h1>
      <p>{[plano.ida && (plano.volta && plano.volta !== plano.ida ? `${dataCurta(plano.ida)} a ${dataCurta(plano.volta)}` : dataCurta(plano.ida)), quandoE(plano, hoje)].filter(Boolean).join(' · ') || 'Sem data ainda.'}</p>
    </header>
    <section className="ds-moldura arcadia-secao" aria-labelledby="viagem-plano">
      <h2 id="viagem-plano" className="ds-titulo-ornado">Plano</h2>
      {(plano.previsto || custo > 0) && <dl className="vi-numeros">
        {plano.previsto && <div><dt>Previsto</dt><dd>{emReais(plano.previsto, oculto)}</dd></div>}
        <div><dt>No roteiro</dt><dd>{emReais(custo, oculto)}</dd></div>
        {plano.previsto && <div><dt>{custo > plano.previsto ? 'Passou' : 'Resta'}</dt><dd>{emReais(Math.abs(plano.previsto - custo), oculto)}</dd></div>}
      </dl>}
      {plano.nota && <p className="arcadia-texto">{plano.nota}</p>}
      {documentos.length > 0 && <div className="vi-documentos" role="group" aria-label="Documentos da viagem">
        {plano.exterior === undefined && <p>Se for para fora do Brasil, confira:</p>}
        <ul>{documentos.map(item => <li key={item.id} data-falta={item.falta || undefined}><IdCard size={18} aria-hidden="true" /><span>{item.texto} <Link className="ds-elo" to={rotaDoDocumento(item.id)}>Ver o documento</Link></span></li>)}</ul>
        {plano.exterior === undefined && <button type="button" className="ds-elo" onClick={() => loja().guardarPlanoDaViagem(viagem.id, { ...plano, exterior: false })}>A viagem é no Brasil</button>}
      </div>}
      {meta && guardado && <div className="li-meta" role="group" aria-label="Juntando para a viagem">
        <p><PiggyBank size={18} aria-hidden="true" /><span>{emReais(guardado.guardado, oculto)} de {emReais(meta.valor, oculto)}</span></p>
        {!oculto && <progress max={1} value={guardado.fracao} aria-label={`${Math.floor(guardado.fracao * 100)}% guardado`} />}
        <p><Link className="ds-elo" to="/cofre?ver=metas">Guardar no Cofre</Link></p>
      </div>}
      {mala && <Link className="ds-elo vi-elo" to={`/listas?lista=${mala.id}`}><Luggage size={18} aria-hidden="true" />Mala: {resumoDaMala(mala, itensDaLista(registros, mala.id)).texto}</Link>}
      {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha('plano')}><Pencil size={16} aria-hidden="true" />{plano.ida ? 'Ajustar' : 'Escolher as datas'}</button>
        {!mala && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setFolha('mala')}><Luggage size={16} aria-hidden="true" />Fazer a mala</button>}
        {!meta && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={juntar}><PiggyBank size={16} aria-hidden="true" />Juntar para isso</button>}
      </div>
    </section>

    <section className="ds-moldura arcadia-secao" aria-labelledby="viagem-roteiro">
      <h2 id="viagem-roteiro" className="ds-titulo-ornado">Roteiro</h2>
      {dias.length ? <>
        <p className="arcadia-nota arcadia-centro" role="status">{faltam ? `${faltam} para resolver` : 'Tudo resolvido'}</p>
        {dias.map(({ dia, numero, paradas: doDia }) => <div key={dia ?? 'sem'} className="vi-dia">
          <h3>{dia ? <>{numero && <span>Dia {numero}</span>}<small>{diaDaSemana(dia)}</small></> : <span>Sem dia</span>}</h3>
          <ul className="liceu-lista liceu-fios">{doDia.map(item => { const { tipo, hora, onde, valor, link, noCofre } = item.parada, Icone = ICONES[tipo]; return <LinhaDeMarcar key={item.id} nome={item.nome} figura={<Icone className="vi-icone" size={20} aria-label={tipoDeParada(tipo).nome} />}
            detalhe={[hora, onde, valor && emReais(valor, oculto) + (noCofre ? ', no Cofre' : ''), item.nota].filter(Boolean).join(' · ')} marcado={!!item.marcado} aoMarcar={() => loja().marcarParada(item.id, !item.marcado)}>
            {link && <a className="li-quanto" href={link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir o link: ${item.nome}`}><ExternalLink size={16} aria-hidden="true" /></a>}
            <button type="button" className="li-quanto" aria-label={`Ajustar: ${item.nome}`} onClick={() => setFolha(item)}><Pencil size={15} aria-hidden="true" /></button>
          </LinhaDeMarcar>; })}</ul>
        </div>)}
      </> : <div className="ds-convite"><p>Passagem, hospedagem, passeios, documentos: ponha aqui e marque o que já resolveu.</p></div>}
      <button type="button" className="ds-botao arcadia-principal" data-tipo={dias.length ? 'secundario' : 'primario'} onClick={() => setFolha('parada')}><Plus size={18} aria-hidden="true" />Pôr no roteiro</button>
    </section>
    <p className="arcadia-nota arcadia-centro">Quando voltar, registre a viagem na fila da <Link to="/arcadia?aba=fila">Arcádia</Link> ou, se foi com alguém, no <Link to="/lacos">Laços</Link>.</p>

    {folha === 'plano' && <FolhaDoPlano viagem={viagem} plano={plano} aoFechar={fechar} />}
    {folha === 'mala' && <Folha titulo="Fazer a mala" descricao="Escolha de onde começar. Dá para mudar tudo depois." aoFechar={fechar}>
      <div className="ds-fichas" data-colunas="2" role="group" aria-label="Modelos de mala">{modelosDeMala(registros).map(modelo => <button key={modelo.id} type="button" onClick={() => { let id = ''; const falha = tentar(() => { id = loja().malaDaViagem(viagem.id, modelo.id); }); if (falha) { setErro(falha); fechar(); } else irPara(`/listas?lista=${id}`); }}><Luggage size={22} aria-hidden="true" />{modelo.titulo}</button>)}</div>
    </Folha>}
    {folha && folha !== 'plano' && folha !== 'mala' && <FolhaDaParada viagem={viagem} plano={plano} item={folha === 'parada' ? undefined : folha} aoFechar={fechar} />}
  </>;
}

function FolhaDoPlano({ viagem, plano, aoFechar }: { viagem: ItemDaFila; plano: PlanoDeViagem; aoFechar: () => void }) {
  const [ida, setIda] = useState(plano.ida ?? ''), [volta, setVolta] = useState(plano.volta ?? ''), [previsto, setPrevisto] = useState(emCampo(plano.previsto)), [nota, setNota] = useState(plano.nota ?? ''), [destino, setDestino] = useState(plano.exterior === undefined ? '' : plano.exterior ? 'fora' : 'brasil'), [erro, setErro] = useState('');
  const guardar = (evento: FormEvent) => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().guardarPlanoDaViagem(viagem.id, { ida, volta, previsto: valorDe(previsto), nota, exterior: destino ? destino === 'fora' : undefined })); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo="Plano da viagem" descricao="Tudo é opcional." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={guardar}>
      <div className="ds-campo"><span>Ida</span><CampoDeData rotulo="Dia da ida" value={ida} onChange={setIda} /></div>
      <div className="ds-campo"><span>Volta</span><CampoDeData rotulo="Dia da volta" value={volta} min={ida || undefined} onChange={setVolta} /></div>
      <div className="ds-campo"><span>Para onde</span><Seletor forma="trilho" rotulo="Para onde" value={destino} onChange={setDestino} opcoes={[{ valor: '', rotulo: 'Sem dizer' }, { valor: 'brasil', rotulo: 'No Brasil' }, { valor: 'fora', rotulo: 'Fora' }]} /></div>
      <label className="ds-campo"><span>Quanto pretende gastar</span><input value={previsto} inputMode="decimal" autoComplete="off" placeholder="2.000,00" onChange={evento => setPrevisto(evento.target.value)} /></label>
      <label className="ds-campo"><span>Observações</span><textarea value={nota} maxLength={1000} rows={3} onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button></div>
    </form>
  </Folha>;
}

function FolhaDaParada({ viagem, plano, item, aoFechar }: { viagem: ItemDaFila; plano: PlanoDeViagem; item?: Parada; aoFechar: () => void }) {
  const antes = item?.parada, loja = useAppStore.getState, travado = !!antes?.noCofre;
  const [tipo, setTipo] = useState<TipoDeParada>(antes?.tipo ?? 'passeio'), [nome, setNome] = useState(item?.nome ?? ''), [dia, setDia] = useState(antes?.dia ?? ''), [hora, setHora] = useState(antes?.hora ?? ''), [onde, setOnde] = useState(antes?.onde ?? ''), [link, setLink] = useState(antes?.link ?? ''), [valor, setValor] = useState(emCampo(antes?.valor)), [nota, setNota] = useState(item?.nota ?? ''), [erro, setErro] = useState('');
  const gravar = () => loja().guardarParada(viagem.id, { tipo, nome, dia, hora, onde, link, valor: valorDe(valor), nota }, item?.id);
  const terminar = (fazer: () => void) => { const falha = tentar(fazer); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={item ? 'Ajustar' : 'Pôr no roteiro'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); terminar(gravar); }}>
      <div className="ds-fichas" data-colunas="3" role="group" aria-label="Tipo">{TIPOS_DE_PARADA.map(({ id, nome: rotulo }) => { const Icone = ICONES[id]; return <button key={id} type="button" aria-pressed={tipo === id} onClick={() => setTipo(id)}><Icone size={22} aria-hidden="true" />{rotulo}</button>; })}</div>
      <label className="ds-campo"><span>O que é</span><input value={nome} maxLength={80} autoComplete="off" placeholder={tipoDeParada(tipo).exemplo} onChange={evento => setNome(evento.target.value)} /></label>
      <div className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia no roteiro" value={dia} min={plano.ida} max={plano.volta} onChange={setDia} /></div>
      {dia && <div className="ds-campo"><span>Hora</span><CampoHora rotulo="Hora no roteiro" value={hora} onChange={setHora} /></div>}
      <label className="ds-campo"><span>Onde</span><input value={onde} maxLength={120} autoComplete="off" onChange={evento => setOnde(evento.target.value)} /></label>
      <label className="ds-campo"><span>Link</span><input value={link} maxLength={300} inputMode="url" autoComplete="off" placeholder="site da reserva" onChange={evento => setLink(evento.target.value)} /></label>
      <label className="ds-campo"><span>Valor</span><input value={valor} inputMode="decimal" autoComplete="off" disabled={travado} placeholder="150,00" onChange={evento => setValor(evento.target.value)} /></label>
      <label className="ds-campo"><span>Observação</span><input value={nota} maxLength={200} autoComplete="off" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {item && !travado && !!valorDe(valor) && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => terminar(() => { gravar(); loja().paradaNoCofre(item.id); toast('Lançado no Cofre.'); })}><Landmark size={16} aria-hidden="true" />Lançar no Cofre</button>}
        {item && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => terminar(() => loja().tirarParada(item.id))}><Trash2 size={16} aria-hidden="true" />Tirar</button>}</div>
      {travado && <p className="liceu-nota">O valor já está no Cofre; para mudar, acerte lá.</p>}
    </form>
  </Folha>;
}

/** O plano de uma viagem da fila da Arcádia (ADR-025). O endereço leva só o id. */
export function Viagem() {
  const { id = '' } = useParams(), viagem = filaDe(useAppStore(state => state.arcadiaItens)).find(item => item.id === id && item.tipo === 'viagem');
  return <AppLayout><div className="elemental-system arcadia">
    <nav className="ds-trilha" aria-label="Navegação da Arcádia"><Link className="ds-elo" to="/arcadia?aba=fila"><ArrowLeft size={16} aria-hidden="true" />Fila da Arcádia</Link></nav>
    {viagem ? <Plano key={viagem.id} viagem={viagem} /> : <p className="arcadia-nota arcadia-centro">Esta viagem não está mais na fila.</p>}
  </div></AppLayout>;
}

export default Viagem;

import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, IdCard, Paperclip, Plus } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { Ficha } from '@/components/documentos/Ficha';
import { FolhaDoDocumento } from '@/components/documentos/Formularios';
import { EmOutrosModulos } from '@/components/documentos/EmOutrosModulos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ROTA_DOS_DOCUMENTOS, comValidade, documentosDe, donoDo, donosDos, filtrar, pedeAtencao, porGrupo, porVencimento, rotaDoDocumento, validadeFalada, type Documento } from '@/lib/documentos/regras';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import '@/components/documentos/documentos.css';

/** Com menos do que isso, a lista inteira cabe na vista e a busca só ocupa lugar. */
const PEDE_BUSCA = 6;

/**
 * Documentos (ADR-033): números, validade e arquivos, de quem usa e de quem a pessoa cuida. O que vence primeiro fica no alto. A ficha
 * aberta fica no endereço (`?ficha=<id>`, só o id); `?novo=1` abre o cadastro. Nada aqui paga ponto.
 */
export function Documentos() {
  const [params, setParams] = useSearchParams(), navegar = useNavigate(), veioDasListas = !!(useLocation().state as { doParaVencer?: boolean } | null)?.doParaVencer;
  const registros = useAppStore(state => state.listasItens), documentos = documentosDe(registros), aberto = documentos.find(documento => documento.id === params.get('ficha'));
  const inicio = <Link className="ds-elo" to={ROTA_DOS_DOCUMENTOS}><ArrowLeft size={16} aria-hidden="true" />Documentos</Link>;
  return <AppLayout>
    <div className="elemental-system liceu documentos">
      <nav className="ds-trilha" aria-label="Navegação dos Documentos">{veioDasListas ? <button type="button" className="ds-elo" onClick={() => navegar(-1)}><ArrowLeft size={16} aria-hidden="true" />Para vencer</button>
        : aberto ? inicio : <Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link>}</nav>
      {aberto ? <Ficha key={aberto.id} documento={aberto} aoSair={() => navegar(ROTA_DOS_DOCUMENTOS, { replace: true })} />
        : <Inicio documentos={documentos} proximo={comValidade(registros)[0]} novo={params.has('novo')} aoFecharNovo={() => setParams({}, { replace: true })} />}
    </div>
  </AppLayout>;
}

function Inicio({ documentos, proximo, novo, aoFecharNovo }: { documentos: readonly Documento[]; proximo: Documento | undefined; novo: boolean; aoFecharNovo: () => void }) {
  const lacos = useAppStore(state => state.lacosItens), navegar = useNavigate(), hoje = dailyDateKey(new Date());
  const [cadastrando, setCadastrando] = useState(novo), [busca, setBusca] = useState(''), [dono, setDono] = useState<string>();
  const donos = donosDos(documentos, lacos), deQuem = dono === undefined || dono === '' || donos.includes(dono) ? dono : undefined;
  const achados = filtrar(documentos, { busca, dono: deQuem }, lacos), urgentes = porVencimento(achados.filter(documento => pedeAtencao(documento.documento, hoje))), grupos = porGrupo(achados.filter(documento => !urgentes.includes(documento)));
  const linhas = (deles: readonly Documento[]) => <ul className="liceu-lista liceu-fios">{deles.map(documento => {
    const nome = donoDo(documento, lacos), arquivos = documento.ficha?.arquivos?.length ?? 0;
    return <li key={documento.id}><Link className="doc-linha" to={rotaDoDocumento(documento.id)} data-atencao={pedeAtencao(documento.documento, hoje) || undefined}>
      <span><strong>{documento.nome}</strong><small>{nome && `${nome} · `}<b>{validadeFalada(documento.documento, hoje)}</b></small></span>
      {arquivos > 0 && <span className="doc-anexos"><Paperclip size={14} aria-hidden="true" />{arquivos}<span className="sr-only">{arquivos === 1 ? ' arquivo' : ' arquivos'}</span></span>}
      <ChevronRight size={18} aria-hidden="true" /></Link></li>;
  })}</ul>;
  const adicionar = <button type="button" className="ds-botao" data-tipo={documentos.length ? 'secundario' : 'primario'} onClick={() => setCadastrando(true)}><Plus size={18} aria-hidden="true" />Novo documento</button>;
  return <>
    <header className="ds-topo-guia"><h1>Documentos</h1><p>Números, validade e arquivos, à mão quando precisar.</p></header>
    {documentos.length >= PEDE_BUSCA && <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} autoComplete="off" placeholder="Nome, tipo ou pessoa" onChange={evento => setBusca(evento.target.value)} /></label>}
    {donos.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="De quem">
      {[{ valor: undefined, nome: 'Todos' }, { valor: '', nome: 'Meus' }, ...donos.map(nome => ({ valor: nome, nome }))].map(item => <button key={item.valor ?? 'todos'} type="button" aria-pressed={deQuem === item.valor} onClick={() => setDono(item.valor)}>{item.nome}</button>)}</div>}
    {urgentes.length > 0 && <section className="ds-moldura" aria-labelledby="doc-urgentes"><h2 id="doc-urgentes" className="ds-titulo-ornado">Para renovar</h2>{linhas(urgentes)}</section>}
    {(grupos.length > 0 || !urgentes.length) && <section className="ds-moldura doc-grupos" aria-label="Todos os documentos">
      {!documentos.length ? <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><IdCard size={26} /></i><h2>Guarde o primeiro</h2><p>Passaporte, identidade, carteira de motorista, contrato. Com a validade anotada, o app avisa antes de vencer.</p>{adicionar}</div>
        : !achados.length ? <p className="liceu-nota">Nada com essa busca.</p>
          : <>{!urgentes.length && proximo && <p className="doc-proximo">O próximo a vencer: {proximo.nome}</p>}
            {grupos.map(grupo => <section key={grupo.id} aria-labelledby={`doc-grupo-${grupo.id}`}><h3 id={`doc-grupo-${grupo.id}`}>{grupo.nome}</h3>{linhas(grupo.documentos)}</section>)}</>}
    </section>}
    {documentos.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{adicionar}</div>}
    <EmOutrosModulos />
    <details className="doc-protecao"><summary>Como isto é protegido</summary>
      <ul>
        <li>Só a sua conta abre estes dados e arquivos. O número fica escondido até você tocar para mostrar.</li>
        <li>O aviso de vencimento não diz qual documento é nem de quem.</li>
        <li>A cópia do progresso que você baixa no Grimório não leva os números, as fotos nem os PDF. Só a cópia oferecida antes de importar um arquivo leva os números, para dar para voltar atrás.</li>
        <li>O limite: quem administra o servidor do app consegue, tecnicamente, ler o que está guardado.</li>
      </ul>
    </details>
    {cadastrando && <FolhaDoDocumento aoFechar={() => { setCadastrando(false); if (novo) aoFecharNovo(); }} aoGuardar={({ id }) => navegar(rotaDoDocumento(id), { replace: novo })} />}
  </>;
}

export default Documentos;

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { JanelaDaArte } from '@/components/atelie/JanelaDaArte';
import { Evolucao, useDescartarFotosDoAtelie } from '@/components/atelie/Evolucao';
import { Ferramentas } from '@/components/atelie/Ferramentas';
import { PalcoDaArte } from '@/components/atelie/PalcoDaArte';
import { PlanoDeEnsino, ParaRevisarNoAtelie } from '@/components/atelie/PlanoDeEnsino';
import { SessoesDoDia } from '@/components/atelie/SessoesDoDia';
import { dataCurta, tempo, tentar } from '@/components/liceu/comum';
import { SITUACOES_DA_ARTE, SITUACOES_DA_OBRA, TIPOS_DE_SESSAO, ideiasDe, midiasDe, musaDe, obrasDe, tipoDe, type SituacaoDaObra } from '@/lib/atelie/tipos';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import './liceu.css';
import './atelie.css';

/** Cada parte da página da arte numa moldura, com o título ornado. */
function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section className="ds-moldura" aria-labelledby={`atelie-${id}`}><h2 id={`atelie-${id}`} className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}

/** Uma arte (ADR-022): as sessões de hoje, o repertório, as ideias e o que já foi feito. */
export function AtelieArte() {
  const { arteId = '' } = useParams();
  const descartar = useDescartarFotosDoAtelie();
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [editar, setEditar] = useState(false), [titulo, setTitulo] = useState(''), [ideia, setIdeia] = useState(''), [erro, setErro] = useState('');
  const navigate = useNavigate();
  const arte = itens.find(item => item.id === arteId && item.kind === 'arte');
  if (!arte || arte.kind !== 'arte') return <Navigate to="/atelie" replace />;
  const info = tipoDe(arte.tipo), musa = musaDe(arte.musa), obras = obrasDe(itens, arte.id), ideias = ideiasDe(itens, arte.id);
  const recentes = registros.filter(item => item.paiId === arte.id).sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0).slice(0, 10);
  const nomes = new Map(TIPOS_DE_SESSAO.map(tipo => [tipo.id, tipo.nome]));
  const campos = info.campos.filter(campo => arte.campos?.[campo.id]);

  return <AppLayout>
    <div className="elemental-system liceu atelie">
      <nav aria-label="Navegação do Ateliê"><Link className="ds-elo" to="/atelie"><ArrowLeft size={16} aria-hidden="true" />Ateliê</Link></nav>
      <header className="ds-topo-guia">
        <h1>{arte.nome}</h1>
        <p>{[info.nome, SITUACOES_DA_ARTE.find(item => item.id === arte.situacao)?.nome, arte.grupo].filter(Boolean).join(' · ')}</p>
        {musa && <p className="atelie-musa">{musa.nome} protege {musa.de}.</p>}
        {arte.dias?.length ? <p>{resumoDaAgenda({ type: 'WEEKLY', config: { daysOfWeek: arte.dias } })} · {arte.minutos ?? 30} min</p> : <p>Sem dias marcados: a arte não é cobrada em nenhum dia.</p>}
      </header>
      <div className="atelie-acao ds-topo-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditar(true)}>Editar</button>
        <button type="button" className="ds-elo" onClick={() => {
          if (window.confirm(`Tirar "${arte.nome}"? As sessões já feitas continuam valendo.`)) { descartar([...midiasDe(itens, arte.id), ...obras.flatMap(obra => midiasDe(itens, obra.id))]); useAppStore.getState().removerArte(arte.id); navigate('/atelie'); }
        }}>Tirar do Ateliê</button>
      </div>

      <Secao id="sessao" titulo="Sessão de hoje"><SessoesDoDia arteId={arte.id} date={new Date()} /></Secao>

      <ParaRevisarNoAtelie artes={[arte]} />
      <Secao id="palco" titulo="Palco"><PalcoDaArte arte={arte} /></Secao>

      <Secao id="plano" titulo="Plano de ensino"><PlanoDeEnsino arte={arte} /></Secao>

      <Secao id="repertorio" titulo="Repertório e obras">
        {obras.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{obras.map(obra => <li key={obra.id} className="liceu-linha">
          <span>{obra.titulo}</span>
          <Seletor rotulo={`Situação de ${obra.titulo}`} value={obra.situacao} onChange={valor => useAppStore.getState().updateObra(obra.id, { titulo: obra.titulo, situacao: valor as SituacaoDaObra, notas: obra.notas, links: obra.links })}
            opcoes={SITUACOES_DA_OBRA.map(item => ({ valor: item.id, rotulo: item.nome }))} />
          <button type="button" className="ds-elo" aria-label={`Tirar ${obra.titulo}`} onClick={() => { descartar(midiasDe(itens, obra.id)); useAppStore.getState().removerObra(obra.id); }}>Tirar</button>
        </li>)}</ul>}
        <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().addObra(arte.id, { titulo })); setErro(falha); if (!falha) setTitulo(''); }}>
          <label className="ds-campo"><span>Nova obra (música, coreografia, cena, desenho, poema)</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Adicionar</button>
        </form>
      </Secao>

      <Secao id="evolucao" titulo="Evolução"><Evolucao arte={arte} /></Secao>

      <Secao id="ferramentas" titulo="Ferramentas"><Ferramentas arte={arte} /></Secao>

      <Secao id="ideias" titulo="Diário de ideias">
        {ideias.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{ideias.map(item => <li key={item.id} className="liceu-linha">
          <span>{dataCurta(item.dia)} · {item.texto}</span>
          <button type="button" className="ds-elo" aria-label="Apagar ideia" onClick={() => useAppStore.getState().removerIdeia(item.id)}>Apagar</button>
        </li>)}</ul>}
        <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().addIdeia(arte.id, ideia)); setErro(falha); if (!falha) setIdeia(''); }}>
          <label className="ds-campo"><span>Uma ideia rápida (não pontua)</span><textarea value={ideia} onChange={e => setIdeia(e.target.value)} maxLength={2000} /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
        </form>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      </Secao>

      {recentes.length > 0 && <Secao id="recentes" titulo="Sessões recentes">
        <ul className="liceu-lista" style={{ gap: 0 }}>{recentes.map(item => <li key={item.id} className="liceu-linha"><span>{dataCurta(item.dia)} · {nomes.get(item.tipo)} · {tempo(item.minutos)}</span></li>)}</ul>
      </Secao>}

      {(campos.length > 0 || arte.resumoAnterior) && <Secao id="sobre" titulo="Sobre a arte">
        {campos.map(campo => <p key={campo.id} className="liceu-nota"><strong>{campo.rotulo}:</strong> {arte.campos![campo.id]}</p>)}
        {arte.resumoAnterior && <p className="liceu-nota"><strong>Antes do cadastro (não pontua):</strong> {arte.resumoAnterior}</p>}
      </Secao>}
    </div>
    <JanelaDaArte aberta={editar} arte={arte} aoFechar={() => setEditar(false)} aoSalvar={() => setEditar(false)} />
  </AppLayout>;
}

export default AtelieArte;

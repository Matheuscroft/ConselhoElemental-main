import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DesenhoDoVicio } from '@/components/enfermaria/DesenhoDoVicio';
import { Aviso, useLiberado } from '@/components/enfermaria/Entrada';
import { Janelas } from '@/components/enfermaria/Janelas';
import { AjudaDoVicio, AjustesDoVicioTela, EscolherVicio, PainelDoVicio, type TelaDosVicios } from '@/components/enfermaria/Vicios';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { AppLayout } from '@/components/layout';
import { ROTA_DOS_VICIOS, nomeDoVicio, viciosDe } from '@/lib/enfermaria/vicios';
import './enfermaria.css';
import '@/components/enfermaria/vicios.css';

const TITULOS: Record<TelaDosVicios, [string, string]> = { novo: ['Vícios', 'O que você quer acompanhar?'], ajuda: ['Onde pedir ajuda', 'Pedir ajuda também é um jeito de se cuidar.'], ajustes: ['Ajustes', ''] };

function Conteudo() {
  const { registros } = useEnfermaria(), liberado = useLiberado(), abrir = useAbrirJanela(), ir = useNavigate(), [params] = useSearchParams(), [escolhido, setEscolhido] = useState<string>();
  const lista = viciosDe(registros), vicio = lista.find(item => item.id === escolhido) ?? lista[0], pedida = params.get('ver'), tela: TelaDosVicios | undefined = !vicio ? 'novo' : pedida === 'novo' || pedida === 'ajuda' || pedida === 'ajustes' ? pedida : undefined;
  const [titulo, sub] = tela ? TITULOS[tela] : ['Vícios', ''], voltar = () => ir(ROTA_DOS_VICIOS, { replace: true });
  return <div className="elemental-system enf vicios">
    <nav aria-label="Navegação da Enfermaria">{tela && vicio ? <Link className="ds-elo" to={ROTA_DOS_VICIOS} replace><ArrowLeft size={16} aria-hidden="true" />Vícios</Link> : <Link className="ds-elo" to="/enfermaria"><ArrowLeft size={16} aria-hidden="true" />Enfermaria</Link>}</nav>
    <header className="ds-topo-guia"><h1>{titulo}</h1>{(sub || tela === 'ajustes') && <p>{sub || nomeDoVicio(vicio)}</p>}</header>
    {!liberado ? <Aviso sair="/enfermaria" /> : <div className="enf-painel" key={tela ?? 'quadro'}>
      {tela === 'novo' ? <EscolherVicio aoComecar={id => { setEscolhido(id); voltar(); }} /> : tela === 'ajuda' ? <AjudaDoVicio tipo={vicio.tipo} /> : tela === 'ajustes' ? <AjustesDoVicioTela vicio={vicio} aoSair={voltar} /> : <>
        {lista.length > 1 && <div className="ds-fichas ds-fichas--linha vicio-centro" role="group" aria-label="Qual ver">{lista.map(item => <button key={item.id} type="button" aria-pressed={item.id === vicio.id} onClick={() => setEscolhido(item.id)}>{nomeDoVicio(item)}</button>)}</div>}
        <PainelDoVicio key={vicio.id} vicio={vicio} />
        <nav className="ds-moldura vicio-caminhos" aria-label="Mais">
          <Link className="enf-item" to="?ver=ajuda"><span className="enf-icone-tipo"><DesenhoDoVicio de="onda" size={24} /></span><span><strong>Onde pedir ajuda</strong><small>Tudo de graça</small></span><ChevronRight size={18} aria-hidden="true" /></Link>
          <Link className="enf-item" to="?ver=ajustes"><span className="enf-icone-tipo"><DesenhoDoVicio de={vicio.tipo} size={24} /></span><span><strong>Ajustes</strong><small>Meta, cartão, desligar e apagar</small></span><ChevronRight size={18} aria-hidden="true" /></Link>
          <Link className="enf-item" to="?ver=novo"><span className="enf-icone-tipo"><DesenhoDoVicio de="outro" size={24} /></span><span><strong>Acompanhar outro</strong></span><ChevronRight size={18} aria-hidden="true" /></Link>
        </nav>
      </>}
      <button type="button" className="ds-elo enf-rodape" onClick={() => abrir({ tipo: 'privacidade' })}>Privacidade e dados</button>
    </div>}
  </div>;
}

/** Vícios (ADR-041), dentro da Enfermaria. Sem nada ligado, a página só oferece começar. O endereço não leva dado nenhum. */
export function EnfermariaVicios() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default EnfermariaVicios;

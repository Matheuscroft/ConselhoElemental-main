import { useState } from 'react';
import { ChevronRight, Milestone, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { ROTA_DO_CURRICULO, ROTA_DO_PORTFOLIO, trabalhosDe } from '@/lib/carreira/curriculo';
import { TEXTO_MAX, feitosDa, periodoFalado, quandoFalado, trajetoriaDe, type Cargo, type Etapa, type Feito } from '@/lib/carreira/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { QuandoFoi } from './QuandoFoi';

type Janela = { tipo: 'cargo'; cargo?: Cargo } | { tipo: 'mudei'; etapa: Etapa } | { tipo: 'feito'; etapa: Etapa; feito?: Feito };

/** A linha do tempo: o que está no Ofício entra sozinho, e o que veio antes a pessoa conta. Em cada trabalho, os feitos. */
export function Trajetoria() {
  const registros = useAppStore(state => state.listasItens), oficios = useAppStore(state => state.workJobs), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const [janela, setJanela] = useState<Janela | null>(null), [pedir, confirmacao] = useConfirmar(), etapas = trajetoriaDe(registros, oficios, hoje), trabalhos = trabalhosDe(registros).length, fechar = () => setJanela(null);
  const apagarCargo = (cargo: Cargo) => {
    const feitos = feitosDa(registros, cargo.id).length;
    pedir({ titulo: `Apagar "${cargo.nome}"?`, acao: 'Apagar', texto: `Sai da sua trajetória${feitos ? `, com ${feitos === 1 ? 'o feito anotado' : `os ${feitos} feitos anotados`} nele` : ''}. Não dá para desfazer.`, aoConfirmar: () => { loja().removerDaCarreira(cargo.id); fechar(); } });
  };
  const apagarFeito = (feito: Feito) => pedir({ titulo: 'Apagar este feito?', acao: 'Apagar', texto: 'Não dá para desfazer.', aoConfirmar: () => { loja().removerDaCarreira(feito.id); fechar(); } });
  const anterior = <button type="button" className="ds-botao" data-tipo={etapas.length ? 'secundario' : 'primario'} onClick={() => setJanela({ tipo: 'cargo' })}><Plus size={18} aria-hidden="true" />Trabalho anterior</button>;
  return <>
    <section className="ds-moldura" aria-label="Trajetória">
      {!etapas.length ? <div className="ds-convite">
        <i className="ds-convite-medalhao" aria-hidden="true"><Milestone size={28} /></i>
        <h2>Conte de onde veio</h2>
        <p>Anote os trabalhos que já teve. O de hoje entra sozinho quando está no <Link to="/oficio">Ofício</Link>.</p>
      {anterior}
    </div> : <ol className="carr-tempo">{etapas.map(etapa => {
        const feitos = feitosDa(registros, etapa.id);
        return <li key={etapa.id} data-atual={etapa.atual || undefined}>
          <h2>{etapa.cargo}</h2>
          {etapa.empresa && <p className="carr-onde">{etapa.empresa}</p>}
          <p className="liceu-nota">{periodoFalado(etapa, hoje)}</p>
          {etapa.registro?.nota && <p className="carr-texto">{etapa.registro.nota}</p>}
          {feitos.length > 0 && <ul className="carr-feitos" aria-label={`Feitos em ${etapa.cargo}`}>{feitos.map(feito => <li key={feito.id}>
            <button type="button" onClick={() => setJanela({ tipo: 'feito', etapa, feito })}><span>{feito.carreira.texto}</span>{feito.carreira.quando && <small>{quandoFalado(feito.carreira.quando)}</small>}</button></li>)}</ul>}
          <div className="liceu-acoes">
            <button type="button" className="ds-elo" onClick={() => setJanela({ tipo: 'feito', etapa })}><Plus size={16} aria-hidden="true" />Anotar um feito</button>
            {etapa.oficioId && etapa.atual && <button type="button" className="ds-elo" onClick={() => setJanela({ tipo: 'mudei', etapa })}>Mudei de cargo</button>}
            {etapa.registro ? <button type="button" className="ds-elo" onClick={() => setJanela({ tipo: 'cargo', cargo: etapa.registro })}><Pencil size={16} aria-hidden="true" />Ajustar</button>
              : <Link className="ds-elo" to={`/oficio?id=${encodeURIComponent(etapa.oficioId!)}`}>Ver no Ofício</Link>}
          </div>
        </li>;
      })}</ol>}
    </section>
    {etapas.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{anterior}</div>}
    <section className="ds-moldura" aria-labelledby="carr-mostrar"><h2 id="carr-mostrar" className="ds-titulo-ornado">Para mostrar</h2>
      <ul className="liceu-lista liceu-fios">
        <li><Link className="carr-linha" to={ROTA_DO_CURRICULO}><span><strong>Currículo</strong><small>Pronto para imprimir, copiar ou mandar</small></span><ChevronRight size={18} aria-hidden="true" /></Link></li>
        <li><Link className="carr-linha" to={ROTA_DO_PORTFOLIO}><span><strong>Portfólio</strong><small>{trabalhos ? `${trabalhos} ${trabalhos === 1 ? 'trabalho' : 'trabalhos'}` : 'Os trabalhos que você quer mostrar'}</small></span><ChevronRight size={18} aria-hidden="true" /></Link></li>
      </ul></section>
    {janela?.tipo === 'cargo' && <FolhaDoCargo cargo={janela.cargo} aoFechar={fechar} aoApagar={apagarCargo} />}
    {janela?.tipo === 'mudei' && <FolhaDaMudanca etapa={janela.etapa} aoFechar={fechar} />}
    {janela?.tipo === 'feito' && <FolhaDoFeito etapa={janela.etapa} feito={janela.feito} aoFechar={fechar} aoApagar={apagarFeito} />}
    {confirmacao}
  </>;
}

function FolhaDoCargo({ cargo, aoFechar, aoApagar }: { cargo?: Cargo; aoFechar: () => void; aoApagar: (cargo: Cargo) => void }) {
  const [nome, setNome] = useState(cargo?.nome ?? ''), [empresa, setEmpresa] = useState(cargo?.carreira.empresa ?? ''), [de, setDe] = useState(cargo?.carreira.de ?? ''), [ate, setAte] = useState(cargo?.carreira.ate ?? ''), [nota, setNota] = useState(cargo?.nota ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarCargo({ cargo: nome, empresa, de, ate, nota }, cargo?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={cargo ? 'Ajustar trabalho' : 'Trabalho anterior'} descricao={cargo ? 'Só o cargo é obrigatório.' : 'Um que já passou. O de hoje fica no Ofício.'} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Cargo ou função</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Auxiliar administrativo" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>Onde (opcional)</span><input value={empresa} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => setEmpresa(evento.target.value)} /></label>
      <QuandoFoi rotulo="Entrada (opcional)" value={de} onChange={valor => { setDe(valor); setErro(''); }} />
      <QuandoFoi rotulo="Saída (opcional)" value={ate} onChange={valor => { setAte(valor); setErro(''); }} />
      <label className="ds-campo"><span>O que fazia (opcional)</span><textarea value={nota} maxLength={LIMITES.nota} rows={3} onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {cargo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(cargo)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}

function FolhaDaMudanca({ etapa, aoFechar }: { etapa: Etapa; aoFechar: () => void }) {
  const [cargo, setCargo] = useState(''), [quando, setQuando] = useState(dailyDateKey(new Date()).slice(0, 7)), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().mudarDeCargo(etapa.oficioId!, { cargo, quando }));
    setErro(falha);
    if (!falha) { toast.success('Cargo novo anotado.', { description: 'O anterior ficou na trajetória.' }); aoFechar(); }
  };
  return <Folha titulo="Mudei de cargo" descricao={`"${etapa.cargo}" fica na trajetória, com os feitos. O Ofício passa a mostrar o novo, com a mesma jornada.`} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Novo cargo</span><input value={cargo} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setCargo(evento.target.value); setErro(''); }} /></label>
      <QuandoFoi rotulo="Quando mudou" value={quando} onChange={valor => { setQuando(valor); setErro(''); }} />
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

function FolhaDoFeito({ etapa, feito, aoFechar, aoApagar }: { etapa: Etapa; feito?: Feito; aoFechar: () => void; aoApagar: (feito: Feito) => void }) {
  const [texto, setTexto] = useState(feito?.carreira.texto ?? ''), [quando, setQuando] = useState(feito?.carreira.quando ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarFeito(etapa.id, { texto, quando }, feito?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={feito ? 'Ajustar feito' : 'Anotar um feito'} descricao={`Em ${etapa.cargo}. Um projeto entregue, um resultado, algo que melhorou.`} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>O que você fez</span><textarea value={texto} maxLength={TEXTO_MAX} rows={4} placeholder="Organizei o estoque e as perdas caíram pela metade" onChange={evento => { setTexto(evento.target.value); setErro(''); }} /></label>
      <QuandoFoi rotulo="Quando (opcional)" value={quando} onChange={valor => { setQuando(valor); setErro(''); }} />
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {feito && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(feito)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}

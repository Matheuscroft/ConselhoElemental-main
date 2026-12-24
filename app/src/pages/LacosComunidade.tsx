import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ACAO_NOME_MAX, ACAO_PROPRIA, ACOES, AREAS_TAMBEM, MODULO_DA_COMUNIDADE, TEMPOS, acoesCombinadas, acoesFeitas, encargoDaAcao, nomeDaArea, pontosDoVoluntariado, type AcaoLida, type AcaoPronta } from '@/lib/lacos/comunidade';
import { EFFORT_LABELS } from '@/constants';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './lacos.css';

const POR_VEZ = 10;
const ELEMENTO = { terra: 'Terra', fogo: 'Fogo', ar: 'Ar', agua: 'Água' } as const;
const numero = (valor: number) => (Math.round(valor * 10) / 10).toLocaleString('pt-BR');
const detalhe = (acao: AcaoLida) => [acao.dia && dataCurta(acao.dia), acao.detalhe].filter(Boolean).join(' · ');

/** Voluntariado (ADR-019): escolher uma ação, combinar o dia e marcar quando fizer. Tudo é encargo comum. */
export function LacosComunidade() {
  const tasks = useAppStore(state => state.tasks), combinadas = acoesCombinadas(tasks), feitas = acoesFeitas(tasks), loja = useAppStore.getState;
  const [escolhida, setEscolhida] = useState<AcaoPronta>(), [todas, setTodas] = useState(false);
  const fazer = (acao: AcaoLida) => { const pontos = loja().completeTask(acao.id); toast('Feito. Obrigado por estar lá.', { description: `+${pontos} pontos`, action: { label: 'Desfazer', onClick: () => loja().uncompleteTask(acao.id) } }); };
  return <AppLayout><div className="elemental-system lacos liceu listas">
    <nav className="ds-trilha" aria-label="Navegação do Laços"><Link className="ds-elo" to="/lacos"><ArrowLeft size={16} aria-hidden="true" />Laços</Link></nav>
    <header className="ds-topo-guia"><h1>Comunidade</h1><p>O que você faz por quem está em volta.</p></header>

    {combinadas.length > 0 && <section className="ds-moldura lacos-secao" aria-labelledby="comunidade-combinadas">
      <h2 id="comunidade-combinadas" className="ds-titulo-ornado">Combinadas</h2>
      <ul className="liceu-lista liceu-fios">{combinadas.map(acao => <LinhaDeMarcar key={acao.id} nome={acao.nome} detalhe={detalhe(acao)} marcado={false} aoMarcar={() => fazer(acao)} />)}</ul>
      <p className="lacos-nota">São encargos comuns: para mudar o dia, o tempo ou apagar, abra os <Link to="/rituais">Encargos</Link>.</p>
    </section>}

    <section className="ds-moldura lacos-secao" aria-labelledby="comunidade-acoes">
      <h2 id="comunidade-acoes" className="ds-titulo-ornado">Escolher uma ação</h2>
      {ACOES.map(grupo => <div key={grupo.id} className="lacos-acoes" role="group" aria-labelledby={`comunidade-${grupo.id}`}>
        <h3 id={`comunidade-${grupo.id}`}>{grupo.nome}</h3>
        <div className="ds-fichas ds-fichas--linha">{grupo.acoes.map(acao => <button key={acao.id} type="button" aria-haspopup="dialog" onClick={() => setEscolhida(acao)}>{acao.nome}</button>)}</div>
      </div>)}
      <button type="button" className="ds-botao lacos-principal" data-tipo="secundario" onClick={() => setEscolhida(ACAO_PROPRIA)}><Plus size={18} aria-hidden="true" />Outra ação</button>
      <p className="lacos-nota">Roupa, objeto e livro para doar ficam em <Link to="/listas?aba=outras&ver=doar">Para doar</Link>.</p>
    </section>

    {feitas.length > 0 && <section className="ds-moldura lacos-secao" aria-labelledby="comunidade-feitas">
      <h2 id="comunidade-feitas" className="ds-titulo-ornado">O que você já fez</h2>
      <ul className="liceu-lista liceu-fios">{(todas ? feitas : feitas.slice(0, POR_VEZ)).map(acao => <li key={acao.id} className="listas-linha"><span className="listas-nome"><strong>{acao.nome}</strong><small>{detalhe(acao)}</small></span></li>)}</ul>
      {feitas.length > POR_VEZ && <button type="button" className="ds-elo" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas as ${feitas.length}`}</button>}
    </section>}
    {escolhida && <FolhaDaAcao acao={escolhida} aoFechar={() => setEscolhida(undefined)} />}
  </div></AppLayout>;
}

function FolhaDaAcao({ acao, aoFechar }: { acao: AcaoPronta; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const [nome, setNome] = useState(acao.nome), [dia, setDia] = useState(''), [onde, setOnde] = useState(''), [nota, setNota] = useState(''), [tambem, setTambem] = useState(acao.tambem ?? ''), [minutos, setMinutos] = useState(acao.minutos), [esforco, setEsforco] = useState(acao.esforco), [erro, setErro] = useState('');
  const pontos = pontosDoVoluntariado(minutos, esforco), segunda = nomeDaArea(tambem);
  const criar = (feita: boolean) => {
    let id = '';
    const falha = tentar(() => { id = loja().addTask(encargoDaAcao({ nome, dia: feita ? hoje : dia, onde, nota, tambem, minutos, esforco })).id; loja().updateTask(id, { sourceModule: MODULO_DA_COMUNIDADE }); });
    if (falha) return setErro(falha);
    const ganhos = feita ? loja().completeTask(id) : 0;
    toast(feita ? 'Feito. Obrigado por estar lá.' : 'Combinado. Está nos seus Encargos.', { ...(ganhos > 0 ? { description: `+${ganhos} pontos` } : {}), action: { label: 'Desfazer', onClick: () => { if (feita) loja().uncompleteTask(id); loja().deleteTask(id); } } });
    aoFechar();
  };
  return <Folha titulo={acao.nome || 'Outra ação'} descricao="Vira um encargo em Comunidade." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); criar(false); }}>
      <label className="ds-campo"><span>O que vai fazer</span><input value={nome} maxLength={ACAO_NOME_MAX} autoComplete="off" placeholder="Servir o café no abrigo" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Dia (opcional)</span><CampoDeData rotulo="Dia da ação" value={dia} min={hoje} onChange={valor => { setDia(valor); setErro(''); }} /></div>
      <label className="ds-campo"><span>Onde (opcional)</span><input value={onde} maxLength={120} autoComplete="off" onChange={evento => setOnde(evento.target.value)} /></label>
      <label className="ds-campo"><span>Observação (opcional)</span><input value={nota} maxLength={300} autoComplete="off" onChange={evento => setNota(evento.target.value)} /></label>
      <label className="ds-campo"><span>Quanto tempo</span><select value={minutos} onChange={evento => setMinutos(Number(evento.target.value))}>{TEMPOS.map(tempo => <option key={tempo.minutos} value={tempo.minutos}>{tempo.nome}</option>)}</select></label>
      <label className="ds-campo"><span>Esforço</span><select value={esforco} onChange={evento => setEsforco(Number(evento.target.value))}>{[1, 2, 3, 4, 5].map(nivel => <option key={nivel} value={nivel}>{EFFORT_LABELS[nivel].label}</option>)}</select></label>
      <label className="ds-campo"><span>Também trabalha</span><select value={tambem} onChange={evento => setTambem(evento.target.value)}><option value="">Só Comunidade</option>{AREAS_TAMBEM.map(({ elemento, areas }) => <optgroup key={elemento} label={ELEMENTO[elemento]}>{areas.map(area => <option key={area.id} value={area.id}>{area.nome}</option>)}</optgroup>)}</select></label>
      <p className="liceu-nota" role="status">{segunda ? `Vale ${pontos} pontos: ${numero(pontos * 0.7)} em Comunidade e ${numero(pontos * 0.3)} em ${segunda}.` : `Vale ${pontos} pontos em Comunidade.`}</p>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Combinar</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => criar(true)}>Já fiz hoje</button></div>
    </form>
  </Folha>;
}

export default LacosComunidade;

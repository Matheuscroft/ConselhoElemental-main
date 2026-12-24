import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ACAO_NOME_MAX, ACOES, TAMBEM, acoesCombinadas, acoesFeitas, encargoDaAcao, type AcaoLida, type AcaoPronta, type AreaTambem } from '@/lib/lacos/comunidade';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './lacos.css';

const POR_VEZ = 10;
const detalhe = (acao: AcaoLida) => [acao.dia && dataCurta(acao.dia), acao.detalhe].filter(Boolean).join(' · ');

/** Voluntariado (ADR-019): escolher uma ação, combinar o dia e marcar quando fizer. Tudo é encargo comum. */
export function LacosComunidade() {
  const tasks = useAppStore(state => state.tasks), combinadas = acoesCombinadas(tasks), feitas = acoesFeitas(tasks), loja = useAppStore.getState;
  const [escolhida, setEscolhida] = useState<Pick<AcaoPronta, 'nome' | 'tambem'>>(), [todas, setTodas] = useState(false);
  const fazer = (acao: AcaoLida) => { loja().completeTask(acao.id); toast('Feito. Obrigado por estar lá.', { action: { label: 'Desfazer', onClick: () => loja().uncompleteTask(acao.id) } }); };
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
      <button type="button" className="ds-botao lacos-principal" data-tipo="secundario" onClick={() => setEscolhida({ nome: '' })}><Plus size={18} aria-hidden="true" />Outra ação</button>
      <p className="lacos-nota">Roupa, objeto e livro para doar ficam em <Link to="/listas?aba=outras&ver=doar">Para doar</Link>.</p>
    </section>

    {feitas.length > 0 && <section className="ds-moldura lacos-secao" aria-labelledby="comunidade-feitas">
      <h2 id="comunidade-feitas" className="ds-titulo-ornado">O que você já fez</h2>
      <ul className="liceu-lista liceu-fios">{(todas ? feitas : feitas.slice(0, POR_VEZ)).map(acao => <li key={acao.id} className="listas-linha"><span className="listas-nome"><strong>{acao.nome}</strong><small>{detalhe(acao)}</small></span></li>)}</ul>
      {feitas.length > POR_VEZ && <button type="button" className="ds-elo" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas as ${feitas.length}`}</button>}
    </section>}
    {escolhida && <FolhaDaAcao inicial={escolhida.nome} area={escolhida.tambem} aoFechar={() => setEscolhida(undefined)} />}
  </div></AppLayout>;
}

function FolhaDaAcao({ inicial, area, aoFechar }: { inicial: string; area?: AreaTambem; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const [nome, setNome] = useState(inicial), [dia, setDia] = useState(''), [onde, setOnde] = useState(''), [nota, setNota] = useState(''), [tambem, setTambem] = useState(area), [erro, setErro] = useState('');
  const criar = (feita: boolean) => {
    let id = '';
    const falha = tentar(() => { id = loja().addTask(encargoDaAcao({ nome, dia: feita ? hoje : dia, onde, nota, tambem })).id; });
    if (falha) return setErro(falha);
    if (feita) loja().completeTask(id);
    toast(feita ? 'Feito. Obrigado por estar lá.' : 'Combinado. Está nos seus Encargos.', { action: { label: 'Desfazer', onClick: () => { if (feita) loja().uncompleteTask(id); loja().deleteTask(id); } } });
    aoFechar();
  };
  return <Folha titulo={inicial || 'Outra ação'} descricao="Vira um encargo em Comunidade." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); criar(false); }}>
      <label className="ds-campo"><span>O que vai fazer</span><input value={nome} maxLength={ACAO_NOME_MAX} autoComplete="off" placeholder="Servir o café no abrigo" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Dia (opcional)</span><CampoDeData rotulo="Dia da ação" value={dia} min={hoje} onChange={valor => { setDia(valor); setErro(''); }} /></div>
      <label className="ds-campo"><span>Onde (opcional)</span><input value={onde} maxLength={120} autoComplete="off" onChange={evento => setOnde(evento.target.value)} /></label>
      <label className="ds-campo"><span>Observação (opcional)</span><input value={nota} maxLength={300} autoComplete="off" onChange={evento => setNota(evento.target.value)} /></label>
      <div className="ds-campo"><span>Também trabalha</span><div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Também trabalha" aria-describedby="comunidade-divisao">{[{ id: undefined, nome: 'Só Comunidade' }, ...TAMBEM].map(opcao => <button key={opcao.nome} type="button" role="radio" aria-checked={tambem === opcao.id} onClick={() => setTambem(opcao.id)}>{opcao.nome}</button>)}</div>
        <small id="comunidade-divisao">{tambem ? `70% dos pontos em Comunidade e 30% em ${TAMBEM.find(opcao => opcao.id === tambem)?.nome}.` : 'Todos os pontos em Comunidade.'}</small></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Combinar</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => criar(true)}>Já fiz hoje</button></div>
    </form>
  </Folha>;
}

export default LacosComunidade;

import { ArrowLeft, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Janelas } from '@/components/lacos/Janelas';
import { ItemDeMomento, LinhaDoTempo, Rolou } from '@/components/lacos/Momentos';
import { ParaLembrar, Ponto, Simbolo } from '@/components/lacos/Pecas';
import { useAbrirJanela, useLacos } from '@/components/lacos/comum';
import { LinhaEmAbas } from '@/components/lacos/Lembrancas';
import { Festa } from '@/components/lacos/Festa';
import { Encargos, Presentes, NoAstrolabio } from '@/components/lacos/DaPessoa';
import { dataCurta, diaDaSemana, diaEMes, faz, proximaOcorrencia, quandoSera } from '@/lib/lacos/datas';
import { momentosSoCom, proximosRoles, ultimaVezFalou, ultimaVezJuntos, ultimaVezViu } from '@/lib/lacos/regras';
import { CIRCULOS, TIPOS_DE_MOMENTO, gruposDe, nomeDoRitmo, pessoasDe, type DataAnual, type Grupo, type Momento, type Pessoa } from '@/lib/lacos/tipos';
import { useDescartarFotosDosBichos } from '@/components/bestiario/useDescartarFotos';
import { arquivosDosBichos } from '@/lib/bestiario/memoria';
import { useAppStore } from '@/stores/appStore';
import './lacos.css';

function Quando({ data, hoje }: { data: DataAnual; hoje: string }) {
  const proxima = proximaOcorrencia(data, hoje);
  const idade = proxima.anos === undefined ? 0 : proxima.emDias === 0 ? proxima.anos : proxima.anos - 1;
  return <>{diaEMes(data)}{idade > 0 && `, ${idade} ${idade === 1 ? 'ano' : 'anos'}`}
    <small>Próxima vez: {quandoSera(proxima.quando, hoje)}{proxima.deslocada && ' (a data é 29/02)'}</small></>;
}

function Fichas({ pessoas }: { pessoas: Pessoa[] }) {
  return <ul className="lacos-fichas">{pessoas.map(p => <li key={p.id}><Link className="lacos-ficha" to={`/lacos/pessoa/${p.id}`}>{p.apelido}{p.guardada && ' (guardada)'}</Link></li>)}</ul>;
}

function DaPessoa({ pessoa }: { pessoa: Pessoa }) {
  const lacos = useLacos(), abrir = useAbrirJanela(), navigate = useNavigate(), descartarFotos = useDescartarFotosDosBichos();
  const grupos = gruposDe(lacos.itens).filter(g => g.membros.includes(pessoa.id));
  const circulo = CIRCULOS.find(c => c.id === pessoa.circulo)?.nome ?? '';
  const guardar = (parte: Partial<Pessoa>) => useAppStore.getState().guardarItemDoLacos({ ...pessoa, ...parte });
  const noBestiario = useAppStore(state => pessoa.circulo === 'bichos' || state.bestiarioItens.some(item => item.id === pessoa.id));
  const apagar = () => {
    const n = momentosSoCom(lacos.momentos, pessoa.id).length;
    abrir({
      tipo: 'confirmar', titulo: `Apagar ${pessoa.apelido}?`, rotulo: 'Apagar pessoa',
      texto: `${n === 0 ? 'Nenhum momento será apagado' : n === 1 ? '1 momento, que era só com essa pessoa, será apagado' : `${n} momentos, que eram só com essa pessoa, serão apagados`}. Os momentos com mais gente continuam.${noBestiario ? ' Sai também do Bestiário, com as fotos, os cuidados, as vacinas, as consultas e o peso. Os pontos já ganhos ficam.' : ''}`,
      aoConfirmar: () => { const fotos = arquivosDosBichos(useAppStore.getState().bestiarioRegistros, pessoa.id); navigate('/lacos?aba=pessoas', { replace: true }); useAppStore.getState().apagarPessoaDoLacos(pessoa.id); descartarFotos(fotos); },
    });
  };
  return <>
    <header className="ds-topo-guia">
      <Ponto pessoa={pessoa} />
      <h1>{pessoa.apelido}</h1><p>{pessoa.vinculo ? `${pessoa.vinculo}, em ${circulo}` : circulo}</p>
    </header>
    <div className="lacos-acao ds-topo-acoes" data-centro=""><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'pessoa', id: pessoa.id })}>Editar</button>
      {noBestiario && <Link className="ds-botao" data-tipo="secundario" to={`/bestiario?bicho=${pessoa.id}`}>Abrir no Bestiário</Link>}</div>
    {grupos.length > 0 && <ul className="lacos-fichas" aria-label="Grupos">{grupos.map(g => <li key={g.id}><Link className="lacos-ficha" to={`/lacos/grupo/${g.id}`}>{g.nome}</Link></li>)}</ul>}
    {pessoa.guardada ? <p className="lacos-nota lacos-caixa">Guardada: fora das sugestões e dos avisos. O histórico continua aqui.</p> : <div className="lacos-duas lacos-empilhado">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'momento', pessoas: [pessoa.id] })}>Registrar momento</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'role', pessoas: [pessoa.id] })}>Combinar um rolê</button>
    </div>}
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Para lembrar</h2><ParaLembrar itens={pessoa.lembrar} exemplo="Ex.: não come camarão" aoMudar={lembrar => guardar({ lembrar })} /></section>
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Ideias de presente</h2><Presentes itens={pessoa.presentes ?? []} aoMudar={presentes => guardar({ presentes })} /></section>
    <Encargos pessoa={pessoa} />
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Convívio</h2>
      <dl className="lacos-fatos">
        <div><dt>Vocês se viram</dt><dd>{faz(ultimaVezViu(lacos, pessoa.id), lacos.hoje)}</dd></div>
        <div><dt>Vocês se falaram</dt><dd>{faz(ultimaVezFalou(lacos, pessoa.id), lacos.hoje)}</dd></div>
        <div><dt>Aniversário</dt><dd>{pessoa.aniversario ? <Quando data={pessoa.aniversario} hoje={lacos.hoje} /> : 'sem registro ainda'}</dd></div>
        {pessoa.datas.map(d => <div key={d.id}><dt>{d.nome}</dt><dd><Quando data={d} hoje={lacos.hoje} /></dd></div>)}
        <div><dt>Ritmo</dt><dd><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'ritmo', id: pessoa.id })}>{nomeDoRitmo(pessoa.ritmo)}<span className="sr-only">, mudar</span></button></dd></div>
      </dl>
    </section>
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Linha do tempo</h2><LinhaEmAbas momentos={lacos.momentos.filter(m => m.pessoas.includes(pessoa.id))} /></section>
    <NoAstrolabio pessoa={pessoa} aoMudar={astrolabioId => guardar({ astrolabioId })} />
    <div className="lacos-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => guardar({ guardada: !pessoa.guardada })}>{pessoa.guardada ? 'Tirar do guardado' : 'Guardar'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar pessoa</button>
    </div>
    {!pessoa.guardada && <p className="lacos-nota">Guardar tira das sugestões e dos avisos, sem apagar nada.{noBestiario && ' No Bestiário, a rotina e os cuidados ficam em pausa.'}</p>}
  </>;
}

function DoGrupo({ grupo }: { grupo: Grupo }) {
  const lacos = useLacos(), abrir = useAbrirJanela(), navigate = useNavigate();
  const membros = grupo.membros.flatMap(id => pessoasDe(lacos.itens).find(p => p.id === id) ?? []);
  const proximo = proximosRoles(lacos, lacos.hoje).find(m => m.grupoId === grupo.id);
  const guardar = (parte: Partial<Grupo>) => useAppStore.getState().guardarItemDoLacos({ ...grupo, ...parte });
  const apagar = () => abrir({
    tipo: 'confirmar', titulo: `Apagar o grupo “${grupo.nome}”?`, rotulo: 'Apagar grupo',
    texto: 'As pessoas e os momentos continuam guardados. Só a ligação com o grupo some.',
    aoConfirmar: () => { navigate('/lacos?aba=pessoas', { replace: true }); useAppStore.getState().apagarGrupoDoLacos(grupo.id); },
  });
  return <>
    <header className="ds-topo-guia">
      <Simbolo grupo={grupo} />
      <h1>{grupo.nome}</h1>{grupo.guardado && <p>Guardado: fora das sugestões.</p>}
    </header>
    <div className="lacos-acao" data-centro=""><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'grupo', id: grupo.id })}>Editar</button></div>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'momento', grupoId: grupo.id })}>Registrar momento</button>
    <section className="ds-moldura lacos-secao" aria-label="Resumo do grupo">
      <dl className="lacos-fatos">
        <div><dt>Última vez juntos</dt><dd>{faz(ultimaVezJuntos(lacos, grupo.id), lacos.hoje)}</dd></div>
        <div><dt>Ritmo</dt><dd><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'ritmo', id: grupo.id })}>{nomeDoRitmo(grupo.ritmo).replace(/^(Ver|Falar) a cada/, 'A cada')}<span className="sr-only">, mudar</span></button></dd></div>
      </dl>
    </section>
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Próximo rolê</h2>
      {proximo ? <ul className="lacos-lista"><ItemDeMomento momento={proximo} /></ul> : <>
        <p className="lacos-nota">Nada combinado com esse grupo.</p>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'role', grupoId: grupo.id })}>Combinar um rolê</button>
      </>}
    </section>
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Quem faz parte</h2>{membros.length ? <Fichas pessoas={membros} /> : <p className="lacos-nota">Ninguém no grupo ainda. Toque em Editar para escolher.</p>}</section>
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Para lembrar</h2><ParaLembrar itens={grupo.lembrar} exemplo="Ex.: só dá depois das 19h" aoMudar={lembrar => guardar({ lembrar })} /></section>
    <section className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">Linha do tempo</h2><LinhaDoTempo momentos={lacos.momentos.filter(m => m.grupoId === grupo.id)} /></section>
    <div className="lacos-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => guardar({ guardado: !grupo.guardado })}>{grupo.guardado ? 'Tirar do guardado' : 'Guardar'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar grupo</button>
    </div>
  </>;
}

function DoMomento({ momento }: { momento: Momento }) {
  const lacos = useLacos(), abrir = useAbrirJanela(), navigate = useNavigate();
  const grupo = gruposDe(lacos.itens).find(g => g.id === momento.grupoId);
  const pessoas = momento.pessoas.flatMap(id => pessoasDe(lacos.itens).find(p => p.id === id) ?? []);
  const titulo = momento.titulo || TIPOS_DE_MOMENTO[momento.tipo];
  const combinado = momento.situacao === 'combinado', pendente = combinado && momento.dia < lacos.hoje;
  const situacao = { combinado: 'combinado', aconteceu: 'aconteceu', nao_rolou: 'não rolou' }[momento.situacao];
  const apagar = () => abrir({
    tipo: 'confirmar', titulo: `Apagar “${titulo}”?`, rotulo: 'Apagar', texto: 'Ele sai da linha do tempo de todo mundo que estava nele.',
    aoConfirmar: () => { navigate('/lacos?aba=roles', { replace: true }); useAppStore.getState().apagarMomentoDoLacos(momento.id); },
  });
  return <>
    <header className="ds-topo-guia"><h1>{titulo}</h1><p>{TIPOS_DE_MOMENTO[momento.tipo]}, {situacao}</p></header>
    {pendente && <Rolou momento={momento} />}
    <section className="ds-moldura lacos-secao" aria-label="Detalhes">
      <p>{dataCurta(momento.dia, lacos.hoje)}<small>{diaDaSemana(momento.dia)}{momento.hora ? ` às ${momento.hora}` : ''}</small></p>
      {momento.lugar && <p>{momento.lugar}</p>}
      {momento.nota && <p className="lacos-texto">{momento.nota}</p>}
      {combinado && !pendente && <div className="lacos-tres">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'role', id: momento.id })}>Editar</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'remarcar', id: momento.id })}>Remarcar</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => useAppStore.getState().guardarMomentoDoLacos({ ...momento, situacao: 'nao_rolou' })}>Não vai rolar</button>
      </div>}
    </section>
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Com quem</h2>
      {grupo && <Link className="lacos-item" to={`/lacos/grupo/${grupo.id}`}><Simbolo grupo={grupo} /><span><strong>{grupo.nome}</strong></span></Link>}
      {pessoas.length ? <Fichas pessoas={pessoas} /> : <p className="lacos-nota">Ninguém marcado.</p>}
    </section>
    {momento.tipo === 'festa' && <Festa momento={momento} />}
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar momento</button>
  </>;
}

/** A página de uma pessoa, de um grupo ou de um momento. */
export function LacosFicha({ de }: { de: 'pessoa' | 'grupo' | 'momento' }) {
  const { id = '' } = useParams();
  const { itens, momentos } = useLacos();
  const pessoa = de === 'pessoa' ? pessoasDe(itens).find(p => p.id === id) : undefined;
  const grupo = de === 'grupo' ? gruposDe(itens).find(g => g.id === id) : undefined;
  const momento = de === 'momento' ? momentos.find(m => m.id === id) : undefined;
  return <AppLayout>
    <Janelas>
      <div className="elemental-system lacos">
        <nav aria-label="Navegação do Laços"><Link className="ds-elo" to={de === 'momento' ? '/lacos?aba=roles' : '/lacos?aba=pessoas'}><ArrowLeft size={16} aria-hidden="true" />Laços</Link></nav>
        {pessoa ? <DaPessoa pessoa={pessoa} /> : grupo ? <DoGrupo grupo={grupo} /> : momento ? <DoMomento momento={momento} /> : <p className="lacos-nota">Isso não está mais guardado aqui.</p>}
      </div>
    </Janelas>
  </AppLayout>;
}

export default LacosFicha;

import { ArrowLeft, Cake, HeartHandshake, Star, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { Ceu } from '@/components/lacos/Ceu';
import { FazTempo } from '@/components/lacos/FazTempo';
import { Janelas } from '@/components/lacos/Janelas';
import { Leque } from '@/components/lacos/Leque';
import { ItemDeMomento, Rolou } from '@/components/lacos/Momentos';
import { Convite, Escolha, Ponto, Simbolo } from '@/components/lacos/Pecas';
import { criarEncargoDoLacos, guardarNomesNoSantuario, lerNomesNoSantuario, useAbrirJanela, useLacos } from '@/components/lacos/comum';
import { quandoSera } from '@/lib/lacos/datas';
import { aniversariosDoTemporal, contaComoVer, esperandoResposta, ideiasPara, maisNovosPrimeiro, proximasDatas, proximosRoles } from '@/lib/lacos/regras';
import { CIRCULOS, gruposDe, ideiasDe, pessoasDe, type Pessoa } from '@/lib/lacos/tipos';
import { lacosNosCiclos } from '@/stores/app/lacos';
import { useAppStore } from '@/stores/appStore';
import './lacos.css';

const ABAS = [{ id: 'inicio', nome: 'Início' }, { id: 'pessoas', nome: 'Pessoas' }, { id: 'roles', nome: 'Rolês' }];
/** Só por ação da pessoa: baixa tudo do módulo num arquivo. */
function exportar() {
  const { lacosItens, lacosMomentos } = useAppStore.getState();
  const url = URL.createObjectURL(new Blob([JSON.stringify({ itens: lacosItens, momentos: lacosMomentos }, null, 2)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'lacos.json' });
  link.click();
  URL.revokeObjectURL(url);
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Só cria o encargo se a pessoa tocar; ele pontua como qualquer outro. */
function Presente({ pessoa, quando }: { pessoa: Pessoa; quando: string }) {
  const titulo = `Comprar presente para ${pessoa.apelido}`;
  const criado = useAppStore(state => state.tasks.some(t => t.title === titulo && !t.isCompleted));
  if (criado) return <Link className="ds-elo" to="/rituais">Encargo do presente criado</Link>;
  return <button type="button" className="ds-elo" onClick={() => criarEncargoDoLacos(pessoa.id, titulo, quando)}>Criar encargo: comprar presente</button>;
}

/** Opcional e é o único caminho dos pontos do módulo. */
function CicloSemanal() {
  const noCiclo = useAppStore(state => Boolean(lacosNosCiclos(state.habits)));
  const [nomes, setNomes] = useState(lerNomesNoSantuario);
  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">Cultivar um laço</h2>
    <p className="lacos-nota">{noCiclo ? 'Está nos seus Ciclos. O primeiro momento registrado na semana o conclui.'
      : 'Um ciclo semanal em Água, opcional: o primeiro momento da semana, com qualquer pessoa, o conclui. Outros na mesma semana não somam.'}</p>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => {
      const loja = useAppStore.getState();
      if (noCiclo) loja.tirarLacosDosCiclos(); else loja.colocarLacosNosCiclos();
    }}>{noCiclo ? 'Tirar dos Ciclos' : 'Colocar nos Ciclos'}</button>
    <label className="lacos-marcar lacos-fio">
      <input type="checkbox" checked={nomes} onChange={e => { setNomes(e.target.checked); guardarNomesNoSantuario(e.target.checked); }} />
      <span>Mostrar apelidos no cartão do Santuário (neste aparelho)</span>
    </label>
  </section>;
}

function Inicio() {
  const lacos = useLacos(), abrir = useAbrirJanela();
  // Em ordem alfabética de propósito: a ordem nunca sugere quem é mais próximo; guardadas ficam fora.
  const doLeque = useMemo(() => pessoasDe(lacos.itens).filter(p => !p.guardada).sort((a, b) => a.apelido.localeCompare(b.apelido, 'pt-BR')), [lacos.itens]);
  const datas = proximasDatas(lacos, lacos.hoje), roles = proximosRoles(lacos, lacos.hoje);
  return <>
    {/* Sem ninguém ainda, o baralho vazio guarda o convite; as seções que dependem de pessoas só aparecem com algo guardado. */}
    <Leque pessoas={doLeque} />
    {lacos.itens.length > 0 && <>
      {doLeque.length > 0 && <button type="button" className="ds-botao lacos-principal" data-tipo="secundario" onClick={() => abrir({ tipo: 'pessoa' })}>Nova pessoa</button>}
      <button type="button" className="ds-botao lacos-principal" data-tipo="primario" onClick={() => abrir({ tipo: 'momento' })}>Registrar momento</button>
      <Ceu itens={lacos.itens} />
      <FazTempo />
    {esperandoResposta(lacos, lacos.hoje).map(momento => <Rolou key={momento.id} momento={momento} />)}
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Datas por perto</h2>
      {datas.length === 0 ? <p className="lacos-nota">Nenhum aniversário ou data nos próximos 30 dias.</p> : <ul className="lacos-lista">{datas.map(d => <li key={`${d.pessoa.id}-${d.nome}`}>
        <Link className="lacos-item" to={`/lacos/pessoa/${d.pessoa.id}`}>
          <span className="lacos-selo" aria-hidden="true">{d.aniversario ? <Cake size={18} /> : <Star size={18} />}</span>
          <span><strong>{d.pessoa.apelido}</strong><small>{d.nome}{d.anos ? (d.aniversario ? `, faz ${d.anos}` : `, ${d.anos} ${d.anos === 1 ? 'ano' : 'anos'}`) : ''}{d.deslocada && ' (a data é 29/02)'}</small></span>
          <em>{quandoSera(d.quando, lacos.hoje)}</em>
        </Link>
        {d.emDias <= 7 && <Presente pessoa={d.pessoa} quando={d.quando} />}
      </li>)}</ul>}
    </section>
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Próximos rolês</h2><div className="lacos-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'role' })}>Combinar</button></div>
      {roles.length === 0 ? <p className="lacos-nota">Nada combinado por enquanto. Que tal marcar um café?</p>
        : <ul className="lacos-lista">{roles.slice(0, 4).map(momento => <ItemDeMomento key={momento.id} momento={momento} />)}</ul>}
    </section>
    </>}
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Comunidade</h2>
      <p className="lacos-nota">Voluntariado, mutirão, uma visita: escolha uma ação e combine o dia.</p>
      <Link className="ds-botao lacos-principal" data-tipo="secundario" to="/lacos/comunidade">Escolher uma ação</Link>
    </section>
    <CicloSemanal />
  </>;
}

function Linhas({ pessoas }: { pessoas: Pessoa[] }) {
  return <ul className="lacos-lista">{pessoas.map(p => <li key={p.id}><Link className="lacos-item" to={`/lacos/pessoa/${p.id}`}>
    <Ponto pessoa={p} /><span><strong>{p.apelido}</strong>{p.vinculo && <small>{p.vinculo}</small>}</span>
  </Link></li>)}</ul>;
}

function DoTemporal() {
  const compromissos = useAppStore(state => state.commitments), abrir = useAbrirJanela();
  const achados = aniversariosDoTemporal(compromissos);
  if (!achados.length) return null;
  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">Aniversários no Temporal</h2>
    <p className="lacos-nota">Traga um por vez: a pessoa entra no Laços e o compromisso anual sai do Temporal. Nada é trazido sozinho.</p>
    <ul className="lacos-lista">{achados.map(a => <li key={a.id} className="lacos-linha">
      <span>{a.nome}<small>{a.data.dia}/{a.data.mes}</small></span>
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Trazer ${a.nome} para o Laços`}
        onClick={() => abrir({ tipo: 'pessoa', sugestao: { apelido: a.nome, ...a.data, compromissoId: a.id } })}>Trazer</button>
    </li>)}</ul>
  </section>;
}

function Pessoas() {
  const { itens } = useLacos(), abrir = useAbrirJanela();
  const [vista, setVista] = useState('circulos'), [busca, setBusca] = useState('');
  const combina = (nome: string) => semAcento(nome).includes(semAcento(busca.trim()));
  // Em ordem alfabética de propósito: a ordem nunca sugere quem é mais próximo.
  const achadas = pessoasDe(itens).filter(p => combina(p.apelido)).sort((a, b) => a.apelido.localeCompare(b.apelido, 'pt-BR'));
  const guardadas = achadas.filter(p => p.guardada);
  const grupos = gruposDe(itens).filter(g => combina(g.nome));
  const apagarTudo = () => abrir({
    tipo: 'confirmar', titulo: 'Apagar tudo do Laços?', rotulo: 'Apagar tudo',
    texto: 'Pessoas, grupos, momentos e rolês saem de todos os seus aparelhos. Não dá para desfazer.',
    aoConfirmar: () => useAppStore.getState().apagarTudoDoLacos(),
  });
  return <>
    <Escolha legenda="Ver por" semLegenda marcadas={[vista]} opcoes={[{ id: 'circulos', nome: 'Círculos' }, { id: 'grupos', nome: 'Grupos' }]} aoAlternar={setVista} />
    <label className="lacos-busca ds-campo"><span className="sr-only">Buscar por nome</span><input type="search" placeholder="Buscar por nome" value={busca} onChange={e => setBusca(e.target.value)} /></label>
    <button type="button" className="ds-botao lacos-principal" data-tipo="primario" onClick={() => abrir({ tipo: vista === 'grupos' ? 'grupo' : 'pessoa' })}>{vista === 'grupos' ? 'Novo grupo' : 'Nova pessoa'}</button>
    {vista === 'grupos' ? grupos.length === 0 ? (busca ? <p className="lacos-nota lacos-vazio-busca">Nenhum grupo com esse nome.</p>
      : <Convite icone={<HeartHandshake size={22} />} texto="Panelinhas viram constelações: a turma, o time, os primos." acao="Novo grupo" aoAgir={() => abrir({ tipo: 'grupo' })} />)
      : <section className="ds-moldura lacos-secao">
        <ul className="lacos-lista">{grupos.map(g => <li key={g.id}><Link className="lacos-item" to={`/lacos/grupo/${g.id}`}>
          <Simbolo grupo={g} /><span><strong>{g.nome}</strong><small>{g.membros.length} {g.membros.length === 1 ? 'pessoa' : 'pessoas'}</small></span>
        </Link></li>)}</ul>
    </section> : achadas.length === 0 ? (busca ? <p className="lacos-nota lacos-vazio-busca">Ninguém com esse nome.</p>
      : <Convite icone={<Users size={22} />} texto="Ninguém por aqui ainda. Só o apelido e o círculo já bastam." acao="Nova pessoa" aoAgir={() => abrir({ tipo: 'pessoa' })} />) : <>
      {CIRCULOS.map(circulo => {
        const lista = achadas.filter(p => !p.guardada && p.circulo === circulo.id);
        return lista.length ? <section key={circulo.id} className="ds-moldura lacos-secao"><h2 className="ds-titulo-ornado">{circulo.nome}</h2><Linhas pessoas={lista} /></section> : null;
      })}
      {guardadas.length > 0 && <details className="ds-moldura lacos-secao" open={Boolean(busca)}><summary>Guardadas ({guardadas.length})</summary><Linhas pessoas={guardadas} /></details>}
    </>}
    <DoTemporal />
    {itens.length > 0 && <div className="lacos-duas">
      <button type="button" className="ds-elo" onClick={exportar}>Exportar em JSON</button>
      <button type="button" className="ds-elo" onClick={apagarTudo}>Apagar tudo do Laços</button>
    </div>}
  </>;
}

function Ideias() {
  const lacos = useLacos(), abrir = useAbrirJanela();
  const todas = ideiasDe(lacos.itens), novas = ideiasPara(lacos, []), usadas = todas.filter(i => i.usadaEm);
  const nomes = (ids: string[]) => pessoasDe(lacos.itens).filter(p => ids.includes(p.id)).map(p => p.apelido).join(', ');
  const apagar = (id: string, titulo: string) => abrir({
    tipo: 'confirmar', titulo: `Apagar “${titulo}”?`, rotulo: 'Apagar ideia', texto: 'Os rolês já combinados continuam.',
    aoConfirmar: () => useAppStore.getState().apagarIdeiaDoLacos(id),
  });
  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">Ideias</h2><div className="lacos-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'ideia' })}>Nova ideia</button></div>
    {todas.length === 0 && <p className="lacos-nota">Lugares, filmes, viagens: o “um dia a gente vai” fica aqui.</p>}
    <ul className="lacos-lista">{[...novas, ...usadas].map(i => <li key={i.id} className="lacos-ideia">
      <p>{i.titulo}<small>{[i.lugar, nomes(i.pessoas), i.usadaEm && 'já usada'].filter(Boolean).join(' · ')}</small></p>
      <div className="lacos-tres">
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Combinar: ${i.titulo}`} onClick={() => abrir({ tipo: 'role', ideiaId: i.id, pessoas: i.pessoas })}>Combinar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar: ${i.titulo}`} onClick={() => abrir({ tipo: 'ideia', id: i.id })}>Editar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Apagar: ${i.titulo}`} onClick={() => apagar(i.id, i.titulo)}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </li>)}</ul>
  </section>;
}

function Roles() {
  const lacos = useLacos(), abrir = useAbrirJanela();
  const proximos = proximosRoles(lacos, lacos.hoje);
  const lembrancas = maisNovosPrimeiro(lacos.momentos.filter(m => m.situacao === 'aconteceu' && contaComoVer(m.tipo)));
  return <>
    <button type="button" className="ds-botao lacos-principal" data-tipo="primario" onClick={() => abrir({ tipo: 'role' })}>Combinar um rolê</button>
    {esperandoResposta(lacos, lacos.hoje).map(momento => <Rolou key={momento.id} momento={momento} />)}
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Combinados</h2>
      {proximos.length ? <ul className="lacos-lista">{proximos.map(m => <ItemDeMomento key={m.id} momento={m} />)}</ul> : <p className="lacos-nota">Nada combinado por enquanto. Que tal marcar um café?</p>}
    </section>
    <Ideias />
    <section className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">Lembranças</h2><div className="lacos-acao"><Link className="ds-elo" to="/lacos/ano">Ver o ano</Link></div>
      {lembrancas.length ? <ol className="lacos-lista">{lembrancas.map(m => <ItemDeMomento key={m.id} momento={m} />)}</ol> : <p className="lacos-nota">O que vocês viverem fica guardado aqui.</p>}
    </section>
  </>;
}

/** Família, amor, amigos e rolês (ADR-019). */
export function Lacos() {
  const [busca] = useSearchParams(), navigate = useNavigate();
  const aba = ABAS.find(item => item.id === busca.get('aba'))?.id ?? 'inicio';
  return <AppLayout>
    <Janelas>
      <div className="elemental-system lacos">
        <nav aria-label="Navegação do Laços"><Link className="ds-elo" to={areaHref('agua', 'area-relacionamentos')}><ArrowLeft size={16} aria-hidden="true" />Relacionamentos</Link></nav>
        <header className="ds-topo-guia"><h1>Laços</h1><p>Quem você quer manter por perto, e o que lembrar sobre cada um.</p></header>
        <Abas rotulo="Partes do Laços" base="lacos" ativa={aba} abas={ABAS.map(item => ({ id: item.id, rotulo: item.nome }))}
          aoMudar={id => navigate(id === 'inicio' ? '/lacos' : `/lacos?aba=${id}`, { replace: true })} />
        <div role="tabpanel" aria-labelledby={`lacos-aba-${aba}`} className="lacos-painel">
          {aba === 'pessoas' ? <Pessoas /> : aba === 'roles' ? <Roles /> : <Inicio />}
        </div>
      </div>
    </Janelas>
  </AppLayout>;
}

export default Lacos;

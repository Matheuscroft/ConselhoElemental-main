import { Suspense, lazy, useState } from 'react';
import { BookOpen, Pencil, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ELEMENTS } from '@/constants';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { GRUPOS_DE_CAMINHO, buscarCaminhos, caminhoDoCatalogo, verboDoCaminho } from '@/lib/altar/caminhos';
import { titulosDe } from '@/lib/altar/afinidade';
import { FICHA_DAS_FASES } from '@/lib/altar/guias/fases';
import { VERTENTES, paiDaVertente, semVertentes } from '@/lib/altar/vertentes';
import { LIMITES, caminhosDe, idDoCaminho, type Caminho } from '@/lib/altar/tipos';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';
import { PortaDaMagia } from './PortaDaMagia';
import { Presencas } from './Presencas';
import { useDescartarFotosDosObjetos } from './useDescartarFotos';

const Afinidade = lazy(() => import('./Momento').then(modulo => ({ default: modulo.Afinidade })));
const ELEMENTOS: readonly ElementId[] = ['fogo', 'ar', 'agua', 'terra'];

/** As páginas que mostram uma tradição por dentro. */
const EXPLORAR = [
  { nome: 'Roda do Ano', texto: 'Oito festas e as noites de Lua, no Sul ou no Norte', para: '/altar?roda=' },
  { nome: 'Árvore da Vida', texto: 'Dez sefirot e 22 caminhos', para: '/altar?compendio=cabala-hermetica' },
  { nome: 'Bruxaria', texto: 'Sete jeitos, um em cada parte da casa', para: '/altar?bruxaria=' },
  { nome: 'Wicca', texto: 'O altar, a Deusa e o Deus, o círculo e a Rede', para: '/altar?wicca=' },
  { nome: 'Magia elemental', texto: 'Fogo, água, ar e terra, e qual é o seu', para: '/altar?elemental=' },
  { nome: 'Magia natural', texto: 'Ímãs, ervas, a força da terra e testes de cozinha, num horto', para: '/altar?natural=' },
  { nome: 'O som, a voz e a palavra', texto: 'O primeiro som, mantras, palavras de poder e a areia que dança, num vale com eco', para: '/altar?som=' },
  { nome: 'Magia popular brasileira', texto: 'Benzimento, ervas, figa, promessa e a fitinha de três nós, numa vila', para: '/altar?popular=' },
  { nome: 'Feng shui', texto: 'A casa cômodo por cômodo, as nove áreas e a sua planta', para: '/altar?fengshui=' },
  { nome: 'Gnosticismo', texto: 'Sofia, o demiurgo, os sete arcontes e a subida da alma, num mapa', para: '/altar?gnosticismo=' },
  { nome: 'Alquimia', texto: 'As fases, os metais e os símbolos, num laboratório', para: '/altar?alquimia=' },
  { nome: 'Yoga', texto: 'Oito passos numa montanha, a saudação ao Sol e os tipos de yoga', para: '/altar?yoga=' },
  { nome: 'Kundalini', texto: 'O corpo sutil: canais, sete flores, a serpente e o néctar', para: '/altar?kundalini=' },
  { nome: 'Teosofia', texto: 'Os sete corpos, a forma dos sentimentos e os sete raios', para: '/altar?teosofia=' },
  { nome: 'Budismo', texto: 'As quatro verdades, o caminho e como meditar, num jardim', para: '/altar?budismo=' },
  { nome: 'Hinduísmo', texto: 'Os objetivos, os caminhos, as regras e os deuses, à beira de um rio', para: '/altar?hinduismo=' },
  { nome: 'Tradição nórdica', texto: 'Os nove mundos, os deuses e os conselhos, numa árvore', para: '/altar?nordica=' },
  { nome: 'Tradição celta', texto: 'As árvores do ogham, os deuses e as cinco direções, num bosque', para: '/altar?celta=' },
  { nome: 'Taoismo', texto: 'O corpo como paisagem, os oito trigramas e os oito imortais', para: '/altar?taoismo=' },
  { nome: 'Grécia e Roma', texto: 'O Olimpo, as máximas, o fio das Moiras e a data de hoje em Roma', para: '/altar?grecia=' },
  { nome: 'Egito', texto: 'As doze horas da noite, a balança do coração e doze deuses', para: '/altar?egito=' },
  { nome: 'Magia cerimonial', texto: 'Rituais animados, com estrelas, gestos e nomes que soam', para: '/altar?cerimonial=' },
  { nome: 'Teurgia', texto: 'A escada das seis luzes, a corrente do Sol e uma oração em três tempos', para: '/altar?teurgia=' },
  { nome: 'Goécia', texto: 'O vaso de Salomão, quem os demônios eram antes e o círculo', para: '/altar?goecia=' },
  { nome: 'I Ching', texto: 'Os 64 hexagramas, as linhas que mudam e como perguntar', para: '/altar?iching=' },
  { nome: 'Magia do caos', texto: 'Uma estrela de oito setas, com sigilos e servidores', para: '/altar?caos=' },
  { nome: 'Cinco elementos chineses', texto: 'Madeira, fogo, terra, metal e água', para: `/altar?compendio=${FICHA_DAS_FASES}` },
  { nome: 'Hermetismo', texto: 'As sete leis e as sete esferas', para: '/altar?compendio=hermetismo' },
] as const;
/** As páginas de nomes, selos e símbolos: moram no Compêndio, mas se procuram daqui. */
const SELOS_E_SIMBOLOS = [
  { nome: 'Os 72 da Goécia', texto: 'Os espíritos da Ars Goetia, com os selos e a história de cada um', para: '/altar?compendio=espiritos' },
  { nome: 'Anjos', texto: 'Quem as tradições nomeiam, as ordens, os 72 nomes e os selos', para: '/altar?compendio=anjos' },
  { nome: 'Anjo da guarda', texto: 'O daimon grego, o gênio romano e o anjo que acompanha', para: '/altar?compendio=guarda' },
  { nome: 'Planetas', texto: 'Os quadrados mágicos, os selos e a palavra que vira sigilo', para: '/altar?compendio=planetas' },
  { nome: 'Runas', texto: 'Os alfabetos nórdicos e o que cada runa quer dizer', para: '/altar?compendio=runas' },
] as const;
const Paginas = ({ itens }: { itens: readonly { nome: string; texto: string; para: string }[] }) => <ul className="liceu-lista liceu-fios">{itens.map(item => <li key={item.para}><Link className="altar-pratica" to={item.para}><strong>{item.nome}</strong><small>{item.texto}</small></Link></li>)}</ul>;

/** Os caminhos: um, vários ou nenhum. O que não estiver na lista, a pessoa cria. */
export function Caminhos() {
  const itens = useAppStore(state => state.altarItens), meus = caminhosDe(itens), escolhidos = new Set(meus.map(caminho => caminho.id));
  const lePeloOraculo = useAppStore(state => state.leiturasDoOraculo.length > 0), forma = lerPersonagem(useAppStore(state => state.user.personagem))?.forma, titulos = titulosDe(meus, lePeloOraculo, forma);
  const [busca, setBusca] = useState(''), [folha, setFolha] = useState<{ caminho?: Caminho } | null>(null), [pedir, confirmacao] = useConfirmar(), descartar = useDescartarFotosDosObjetos();
  const achados = buscarCaminhos(busca), buscando = !!busca.trim();
  return <>
    <section className="ds-moldura" aria-labelledby="altar-meus-caminhos">
      <h2 id="altar-meus-caminhos" className="ds-titulo-ornado">Seus caminhos</h2>
      {titulos.length > 0 && <p className="altar-titulos">{titulos.join(' · ')}</p>}
      {meus.length ? <ul className="liceu-lista liceu-fios">{meus.map(caminho => <li key={caminho.id} className="altar-linha">
        <div><strong>{caminho.nome}</strong><small>Você diz “{caminho.verbo ?? verboDoCaminho(caminho.catalogo)}”</small></div>
        {caminho.catalogo && <Link className="ds-elo" to={`/altar?compendio=${caminho.catalogo}`} aria-label={`Ler sobre: ${caminho.nome}`}>Ler</Link>}
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar: ${caminho.nome}`} onClick={() => setFolha({ caminho })}><Pencil size={16} aria-hidden="true" />Ajustar</button>
      </li>)}</ul> : <p className="liceu-nota altar-quieto">Escolha um, vários ou nenhum. Dá para mudar quando quiser, e só você vê.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Criar o meu</button></div>
    </section>

    <Suspense fallback={null}><Afinidade /></Suspense>
    <Presencas />

    <section className="ds-moldura" aria-labelledby="altar-explorar">
      <h2 id="altar-explorar" className="ds-titulo-ornado">Para explorar</h2>
      <p className="liceu-nota altar-quieto">Desenhos que se tocam, com o que cada parte diz e como usar no dia.</p>
      <PortaDaMagia />
      <Paginas itens={EXPLORAR} />
    </section>

    <section className="ds-moldura" aria-labelledby="altar-selos">
      <h2 id="altar-selos" className="ds-titulo-ornado">Anjos e selos</h2>
      <p className="liceu-nota altar-quieto">Nomes, selos e alfabetos. É leitura: o app não ensina evocação.</p>
      <Paginas itens={SELOS_E_SIMBOLOS} />
    </section>

    <section className="ds-moldura" aria-labelledby="altar-tradicoes">
      <h2 id="altar-tradicoes" className="ds-titulo-ornado">Tradições</h2>
      <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/altar?compendio"><BookOpen size={16} aria-hidden="true" />Ler no Compêndio</Link><Link className="ds-elo" to="/altar?compendio=pedras">Lista de pedras</Link><Link className="ds-elo" to="/altar?compendio=ervas">Lista de ervas</Link><Link className="ds-elo" to="/altar?compendio=runas">Runas</Link></p>
      <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Umbanda, taoismo, Wicca" /></label>
      <p className="liceu-nota">Toque num nome para ler a ficha e pôr nos seus caminhos. Estar na lista não ensina rito fechado: o que pede iniciação se aprende com quem pode ensinar.</p>
      {GRUPOS_DE_CAMINHO.map(grupo => {
        const daqui = (buscando ? achados : semVertentes(achados)).filter(caminho => caminho.grupo === grupo.id);
        return daqui.length > 0 && <details key={`${grupo.id}-${buscando}`} className="altar-grupo" open={buscando || undefined}>
          <summary>{grupo.nome} <small>{daqui.length}</small></summary>
          <ul className="liceu-lista liceu-fios">{daqui.map(caminho => <li key={caminho.id}><Link className="altar-pratica" to={`/altar?compendio=${caminho.id}`}><strong>{caminho.nome}</strong>{escolhidos.has(idDoCaminho(caminho.id)) ? <small>Nos seus caminhos</small> : VERTENTES[caminho.id] ? <small>Com {VERTENTES[caminho.id].length} vertentes</small> : paiDaVertente(caminho.id) && <small>{caminhoDoCatalogo(paiDaVertente(caminho.id))?.nome}</small>}</Link></li>)}</ul>
        </details>;
      })}
      {!achados.length && <p className="liceu-nota altar-quieto" role="status">Não achei. Você pode criar o seu, com o nome que quiser.</p>}
    </section>

    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => pedir({ titulo: 'Apagar tudo do Altar?', texto: 'Saem caminhos, presenças, rituais, objetos, preparos, sigilos, servidores, intenções, sombras, obras, a roda do ano, o diário, os palpites e o que você pôs nos Ciclos daqui. Os pontos ficam. Não dá para desfazer.', acao: 'Apagar tudo', aoConfirmar: () => { descartar(useAppStore.getState().apagarTudoDoAltar()); toast('O Altar está vazio.'); } })}>Apagar tudo do Altar</button></div>
    {folha && <FolhaDoCaminho caminho={folha.caminho} aoFechar={() => setFolha(null)} />}
    {confirmacao}
  </>;
}

function FolhaDoCaminho({ caminho, aoFechar }: { caminho?: Caminho; aoFechar: () => void }) {
  const [nome, setNome] = useState(caminho?.nome ?? ''), [verbo, setVerbo] = useState(caminho?.verbo ?? ''), [elementos, setElementos] = useState<Partial<Record<ElementId, string>>>(caminho?.elementos ?? {}), [erro, setErro] = useState('');
  const concluir = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const salvar = () => concluir(() => {
    const entrada = { nome, verbo, elementos };
    if (caminho) useAppStore.getState().updateCaminho(caminho.id, entrada); else useAppStore.getState().addCaminho(entrada);
  });
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{caminho ? caminho.nome : 'Criar um caminho'}</SheetTitle><SheetDescription>As suas palavras e o que cada elemento é para você.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {!caminho?.catalogo && <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>}
        <label className="ds-campo"><span>Como você diz (opcional)</span><input value={verbo} maxLength={30} onChange={e => setVerbo(e.target.value)} placeholder={verboDoCaminho(caminho?.catalogo)} /></label>
        <div className="liceu-duas">{ELEMENTOS.map(id => <label key={id} className="ds-campo"><span>{ELEMENTS[id].name} é</span><input value={elementos[id] ?? ''} maxLength={LIMITES.associacao} onChange={e => setElementos({ ...elementos, [id]: e.target.value })} /></label>)}</div>
        <p className="liceu-nota">Isto é só para você: não muda pontos.</p>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {caminho && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => concluir(() => useAppStore.getState().removerCaminho(caminho.id))}>Tirar dos meus</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}

import { useId, useRef, useState, useContext, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Library, Plus, Search, ScanBarcode, Camera } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import { Capa } from '@/components/leitura/Capa';
import { Estante } from '@/components/leitura/Estante';
import { ESTADOS, FichaDoLivro } from '@/components/leitura/FichaDoLivro';
import { MetaDoAno } from '@/components/leitura/MetaDoAno';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarCapa, enviarCapa, reduzirFoto, type ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { LeitorDeCodigo } from '@/components/leitura/LeitorDeCodigo';
import { LivroDaVez } from '@/components/leitura/LivroDaVez';
import { PlanoDoLivro } from '@/components/leitura/PlanoDoLivro';
import { livroDaVez } from '@/stores/app/reading';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { AREAS, ELEMENTS } from '@/constants';
import { AREA_PERCENTS } from '@/lib/cycles/area-split';
import { buscarCapa, buscarPorIsbn } from '@/lib/leitura/isbn';
import { AREA_LEITURA, GENEROS, areaDoGenero, type EntradaLivro, type EstadoDoLivro, type FormatoDoLivro, type Livro, emPercentual, paginaDoPercentual, ehFoto, lerIsbn } from '@/lib/leitura/livros';
import { useAppStore } from '@/stores/appStore';
import './biblioteca.css';

const FORMATOS: readonly { id: FormatoDoLivro; nome: string }[] = [
  { id: 'fisico', nome: 'Físico' }, { id: 'ebook', nome: 'E-book' }, { id: 'audiolivro', nome: 'Audiolivro' },
];
/** Chave pública do Google Books, restrita ao endereço do app; sem ela, essa fonte fica desligada. */
const CHAVE_DO_GOOGLE = import.meta.env.VITE_GOOGLE_BOOKS_KEY as string | undefined;
const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';

/** O formulário guarda texto; a conferência é de `validarLivro`, na loja. */
interface Rascunho {
  isbn: string; titulo: string; autores: string; paginas: string; paginaAtual: string; genero: string;
  areaSecundariaId: string; subareaSecundariaId: string; formato: FormatoDoLivro; estado: EstadoDoLivro; editora: string; ano: string; capa: string; horas: string;
}
const NOVO: Rascunho = {
  isbn: '', titulo: '', autores: '', paginas: '', paginaAtual: '', genero: '',
  areaSecundariaId: '', subareaSecundariaId: '', formato: 'fisico', estado: 'quero-ler', editora: '', ano: '', capa: '', horas: '',
};
const rascunhoDe = (livro: Livro): Rascunho => ({
  isbn: livro.isbn ?? '', titulo: livro.titulo, autores: livro.autores.join(', '), paginas: String(livro.paginas), paginaAtual: '', genero: livro.genero,
  areaSecundariaId: livro.areaSecundariaId ?? '', subareaSecundariaId: livro.subareaSecundariaId ?? '', formato: livro.formato, estado: livro.estado,
  editora: livro.editora ?? '', ano: livro.ano ? String(livro.ano) : '', capa: livro.capa ?? '', horas: livro.duracaoMin ? String(Math.round(livro.duracaoMin / 6) / 10) : '',
});
const numero = (texto: string) => texto.trim() ? Number(texto) : undefined;
/** A página onde se está no cadastro: e-book e audiolivro informam em %. */
const paginaInformada = (r: Rascunho) => {
  const valor = numero(r.paginaAtual) ?? 0;
  return emPercentual(r) ? paginaDoPercentual(valor, numero(r.paginas) ?? 0) : valor;
};
const entradaDe = (r: Rascunho, novo: boolean): EntradaLivro => ({
  isbn: r.isbn, titulo: r.titulo, autores: r.autores.split(/[,;]/), paginas: numero(r.paginas), genero: r.genero as EntradaLivro['genero'],
  areaSecundariaId: r.areaSecundariaId || null, subareaSecundariaId: r.subareaSecundariaId || null, formato: r.formato, estado: r.estado,
  editora: r.editora, ano: numero(r.ano) ?? null, capa: r.capa,
  duracaoMin: r.formato === 'audiolivro' && r.horas.trim() ? Math.round(Number(r.horas.replace(',', '.')) * 60) : undefined,
  // A página só entra no cadastro: depois ela avança com a leitura.
  ...(novo ? { paginaInicial: paginaInformada(r), paginaAtual: paginaInformada(r) } : {}),
});

export function Biblioteca() {
  const id = useId();
  const books = useAppStore(state => state.books);
  const habits = useAppStore(state => state.habits);
  const customAreas = useAppStore(state => state.customAreas);
  const customSubareas = useAppStore(state => state.customSubareas);
  const { addBook, updateBook, removeBook, stopReading, relerLivro } = useAppStore.getState();
  const [filtro, setFiltro] = useState<EstadoDoLivro | 'todos'>('todos');
  const [edicao, setEdicao] = useState<{ id?: string; rascunho: Rascunho } | null>(null);
  const [remocao, setRemocao] = useState<Livro | null>(null);
  const [fichaDe, setFichaDe] = useState<string | null>(null);
  const [busca, setBusca] = useState<{ ocupada: boolean; texto: string }>({ ocupada: false, texto: '' });
  const [erro, setErro] = useState('');
  const [planoDe, setPlanoDe] = useState<Livro | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [camera, setCamera] = useState(false);
  const [dividir, setDividir] = useState(false);
  const conta = useContext(AccountConnectionContext);
  // A foto escolhida só sobe ao salvar o livro; até lá é uma prévia deste aparelho.
  const [foto, setFoto] = useState<Blob | null>(null);
  const [salvando, setSalvando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const previa = useMemo(() => foto ? URL.createObjectURL(foto) : null, [foto]);
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa); }, [previa]);
  // A resposta de uma busca antiga não escreve num formulário que já fechou.
  const pedido = useRef(0);

  const areas = [...AREAS, ...customAreas];
  const subareasDe = (areaId: string) => [...new Map(
    [...(AREAS.find(area => area.id === areaId)?.subareas ?? []).filter(sub => sub.parentId === areaId), ...(customSubareas[areaId] ?? [])].map(sub => [sub.id, sub]),
  ).values()];
  const nomeDaArea = (areaId: string) => areas.find(area => area.id === areaId)?.name;
  const elementoDaArea = (areaId: string) => { const elemento = areas.find(area => area.id === areaId)?.elementId; return elemento ? ELEMENTS[elemento].name : 'Ar'; };

  const abrir = (livro?: Livro) => { pedido.current++; setDividir(false); setCamera(false); setFoto(null); setErro(''); setBusca({ ocupada: false, texto: '' }); setEdicao(livro ? { id: livro.id, rascunho: rascunhoDe(livro) } : { rascunho: NOVO }); };
  const fechar = () => { pedido.current++; setCamera(false); setFoto(null); setEdicao(null); };
  const mudar = (parte: Partial<Rascunho>) => setEdicao(atual => atual && { ...atual, rascunho: { ...atual.rascunho, ...parte } });

  const buscar = async (isbn = edicao?.rascunho.isbn) => {
    if (!edicao || !isbn) return;
    const meu = ++pedido.current;
    setBusca({ ocupada: true, texto: 'Procurando…' });
    try {
      const achado = await buscarPorIsbn(isbn, undefined, CHAVE_DO_GOOGLE);
      if (meu !== pedido.current) return;
      if (!achado) { setBusca({ ocupada: false, texto: 'Nenhum registro para esse ISBN. Preencha à mão.' }); return; }
      mudar({
        isbn: achado.isbn ?? '', titulo: achado.titulo ?? '', autores: (achado.autores ?? []).join(', '), paginas: achado.paginas ? String(achado.paginas) : '',
        editora: achado.editora ?? '', ano: achado.ano ? String(achado.ano) : '', formato: achado.formato ?? 'fisico', capa: achado.capa ?? '',
      });
      setBusca({ ocupada: false, texto: 'Preenchido. Confira os autores (às vezes vêm com os tradutores) e escolha o gênero.' });
    } catch (error) {
      if (meu === pedido.current) setBusca({ ocupada: false, texto: erroDe(error) });
    }
  };

  /** Apaga do servidor uma foto que o livro deixou de usar. Sem internet, o arquivo só sobra. */
  const descartar = (capa: string | null | undefined) => {
    if (!conta || !ehFoto(capa)) return;
    conta.account().then(({ client }) => apagarCapa(client as unknown as ClienteDeArquivos, capa)).catch(() => {});
  };

  const escolherFoto = async (escolhida: File | undefined) => {
    if (!escolhida) return;
    try { setFoto(await reduzirFoto(escolhida)); setErro(''); }
    catch (error) { setErro(erroDe(error)); }
  };

  const procurarCapa = async (isbn: string) => {
    const meu = ++pedido.current;
    setBusca({ ocupada: true, texto: 'Procurando a capa… pode levar alguns segundos. Depois é só salvar.' });
    const capa = await buscarCapa(isbn, CHAVE_DO_GOOGLE);
    if (meu !== pedido.current) return;
    mudar({ capa });
    setBusca(atual => ({ ...atual, ocupada: false }));
  };

  const salvar = async () => {
    if (!edicao || salvando) return;
    if (!edicao.rascunho.genero) { setErro('Escolha o gênero do livro.'); return; }
    const antes = books.find(livro => livro.id === edicao.id)?.capa;
    let enviada: string | null = null;
    setSalvando(true);
    try {
      if (foto && conta) {
        const { client, userId } = await conta.account();
        enviada = await enviarCapa(client as unknown as ClienteDeArquivos, userId, foto);
      }
      const entrada = entradaDe(edicao.rascunho, !edicao.id);
      if (enviada) entrada.capa = enviada;
      const livro = edicao.id ? updateBook(edicao.id, entrada) : addBook(entrada);
      if (antes !== livro.capa) descartar(antes);
      setMensagem(edicao.id ? `${livro.titulo} atualizado.` : `${livro.titulo} entrou na estante.`);
      fechar();
    } catch (error) {
      descartar(enviada);
      setErro(erroDe(error));
    } finally { setSalvando(false); }
  };

  const visiveis = books.filter(livro => filtro === 'todos' || livro.estado === filtro);
  const r = edicao?.rascunho;
  const daVez = livroDaVez(habits, books);
  const ficha = books.find(livro => livro.id === fichaDe) ?? null;

  return <AppLayout>
    <div className="elemental-system biblioteca">
      <nav aria-label="Navegação da Biblioteca">
        <Link className="ds-elo" to={areaHref('ar', AREA_LEITURA)}><ArrowLeft size={16} aria-hidden="true" />Leitura &amp; Conteúdo</Link>
      </nav>
      <header className="ds-topo-guia">
        <h1>Biblioteca</h1>
        <p>{books.length ? `${books.length} ${books.length === 1 ? 'livro' : 'livros'} na sua estante.` : 'Os livros que você tem, quer ler ou já leu.'}</p>
        {books.length > 0 && <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir()}><Plus size={16} aria-hidden="true" />Adicionar livro</button></div>}
      </header>

      {daVez && <section className="ds-moldura" aria-labelledby={`${id}-vez`}>
        <h2 id={`${id}-vez`} className="ds-titulo-ornado">Livro da vez</h2>
        <LivroDaVez livro={daVez} aoAjustar={() => setPlanoDe(daVez)} aoParar={() => { stopReading(); setMensagem(`${daVez.titulo} saiu dos Ciclos. As sessões feitas ficam.`); }} />
      </section>}

      <section className="ds-moldura" aria-labelledby={`${id}-estante`}>
        <h2 id={`${id}-estante`} className="ds-titulo-ornado">Estante</h2>
        {books.length > 0 && <MetaDoAno />}
        <p className="biblioteca-mensagem" role="status">{mensagem}</p>
        {books.length > 0 && <div className="biblioteca-filtros ds-fichas ds-fichas--linha" role="group" aria-label="Mostrar">
          {[{ id: 'todos' as const, nome: 'Todos' }, ...ESTADOS].map(estado => <button key={estado.id} type="button" aria-pressed={filtro === estado.id} onClick={() => setFiltro(estado.id)}>
            {estado.nome} <small>{estado.id === 'todos' ? books.length : books.filter(livro => livro.estado === estado.id).length}</small>
          </button>)}
        </div>}
        {books.length === 0
          ? <div className="ds-convite">
            <i className="ds-convite-medalhao" aria-hidden="true"><Library size={26} /></i>
            <p>Estante vazia. Busque pelo ISBN (o número do código de barras) ou cadastre à mão.</p>
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir()}>Colocar o primeiro livro</button>
          </div>
          : visiveis.length === 0 ? <div className="ds-convite">
            <i className="ds-convite-medalhao" aria-hidden="true"><BookOpen size={26} /></i>
            <p>Nenhum livro neste estado.</p>
          </div>
            : <Estante livros={visiveis} daVezId={daVez?.id} aoAbrir={livro => setFichaDe(livro.id)} />}
      </section>
    </div>

    <FichaDoLivro
      livro={ficha}
      daVez={!!ficha && daVez?.id === ficha.id}
      nomeDaAreaSecundaria={ficha?.areaSecundariaId ? (nomeDaArea(ficha.areaSecundariaId) ?? 'área removida') : undefined}
      aoFechar={() => setFichaDe(null)}
      aoMudarEstado={(livro, estado) => { updateBook(livro.id, { estado }); setMensagem(''); }}
      aoColocarNosCiclos={livro => { setFichaDe(null); setPlanoDe(livro); }}
      aoReler={livro => { relerLivro(livro.id); setMensagem(`${livro.titulo} voltou para a página 0.`); }}
      aoEditar={livro => { setFichaDe(null); abrir(livro); }}
      aoRemover={livro => { setFichaDe(null); setRemocao(livro); }}
    />

    <Dialog open={!!edicao} onOpenChange={aberto => { if (!aberto) fechar(); }}>
      <DialogContent className="elemental-system biblioteca biblioteca-janela ds-folha">
        <DialogHeader>
          <DialogTitle>{edicao?.id ? 'Editar livro' : 'Novo livro'}</DialogTitle>
          <DialogDescription>Busque pelo ISBN ou preencha à mão.</DialogDescription>
        </DialogHeader>
        {r && <form className="biblioteca-form" onSubmit={event => { event.preventDefault(); void salvar(); }}>
          <fieldset className="bib-grupo"><legend>Encontrar o livro</legend>
          <div className="biblioteca-isbn">
            <label className="ds-campo"><span>ISBN</span><input inputMode="numeric" autoComplete="off" value={r.isbn} onChange={event => mudar({ isbn: event.target.value })}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void buscar(); } }} /></label>
            <button type="button" className="ds-botao" data-tipo="secundario" disabled={busca.ocupada || !r.isbn.trim()} onClick={() => void buscar()}><Search size={16} aria-hidden="true" />Buscar</button>
          </div>
          {camera
            ? <LeitorDeCodigo aoFechar={() => setCamera(false)} aoLer={isbn => { setCamera(false); mudar({ isbn }); void buscar(isbn); }} />
            : <button type="button" className="ds-elo biblioteca-camera" onClick={() => setCamera(true)}><ScanBarcode size={16} aria-hidden="true" />Ler pela câmera</button>}
          <p className="biblioteca-mensagem" role="status">{busca.texto}</p>
          {(previa || r.capa) && <Capa capa={previa ?? r.capa} titulo={r.titulo} autor={r.autores.split(/[,;]/)[0]?.trim()} aoFalhar={endereco => {
            if (endereco !== r.capa) return;
            mudar({ capa: '' });
            setBusca({ ocupada: false, texto: 'Não achei a capa desse livro na internet. Toque em "Foto da capa" para usar a sua.' });
          }} />}
          {!foto && !r.capa && lerIsbn(r.isbn) && <button type="button" className="ds-elo biblioteca-camera" disabled={busca.ocupada} onClick={() => void procurarCapa(lerIsbn(r.isbn)!)}><Search size={16} aria-hidden="true" />Buscar capa na internet</button>}
          {conta && <div className="biblioteca-acoes">
            <button type="button" className="ds-elo" onClick={() => arquivo.current?.click()}><Camera size={16} aria-hidden="true" />{foto || ehFoto(r.capa) ? 'Trocar a foto' : 'Foto da capa'}</button>
            {(foto || ehFoto(r.capa)) && <button type="button" className="ds-elo" onClick={() => { setFoto(null); if (ehFoto(r.capa)) mudar({ capa: '' }); }}>Tirar a foto</button>}
            <input ref={arquivo} type="file" accept="image/*" hidden onChange={event => { void escolherFoto(event.target.files?.[0]); event.target.value = ''; }} />
          </div>}
          </fieldset>
          <fieldset className="bib-grupo"><legend>O livro</legend>
          <label className="ds-campo"><span>Título</span><input required value={r.titulo} onChange={event => mudar({ titulo: event.target.value })} /></label>
          <label className="ds-campo"><span>Autores (separados por vírgula)</span><input value={r.autores} onChange={event => mudar({ autores: event.target.value })} /></label>
          <div className="biblioteca-duas">
            <label className="ds-campo"><span>Total de páginas</span><input type="number" inputMode="numeric" required min={1} value={r.paginas} onChange={event => mudar({ paginas: event.target.value })} /></label>
            {!edicao?.id && r.estado !== 'lido' && <label className="ds-campo"><span>{r.formato === 'ebook' ? 'Já leu (%)' : r.formato === 'audiolivro' ? 'Já ouviu (%)' : 'Página em que está'}</span><input type="number" inputMode="numeric" min={0} max={emPercentual(r) ? 100 : undefined} placeholder="0" value={r.paginaAtual} onChange={event => mudar({ paginaAtual: event.target.value })} /></label>}
            <label className="ds-campo"><span>Estado</span><Seletor rotulo="Estado" value={r.estado} onChange={valor => mudar({ estado: valor as EstadoDoLivro })}
              opcoes={ESTADOS.map(estado => ({ valor: estado.id, rotulo: estado.nome }))} /></label>
            <label className="ds-campo"><span>Formato</span><Seletor rotulo="Formato" value={r.formato} onChange={valor => mudar({ formato: valor as FormatoDoLivro })}
              opcoes={FORMATOS.map(formato => ({ valor: formato.id, rotulo: formato.nome }))} /></label>
          </div>
          {r.formato === 'audiolivro' && <label className="ds-campo"><span>Duração do áudio, em horas (opcional)</span><input type="number" inputMode="decimal" min={0.1} max={1000} step={0.1} value={r.horas} onChange={event => mudar({ horas: event.target.value })} /></label>}
          <label className="ds-campo"><span>Gênero</span><Seletor rotulo="Gênero" vazio="Escolha" value={r.genero} onChange={valor => mudar({ genero: valor, areaSecundariaId: areaDoGenero(valor) ?? '', subareaSecundariaId: '' })}
            opcoes={GENEROS.map(genero => ({ valor: genero.id, rotulo: genero.nome }))} /></label>
          </fieldset>
          <fieldset className="bib-grupo"><legend>Pontos</legend>
          <p className="biblioteca-nota">
            {r.areaSecundariaId
              ? `Pontos: ${AREA_PERCENTS[1][0]}% Leitura (Ar) e ${AREA_PERCENTS[1][1]}% ${nomeDaArea(r.areaSecundariaId) ?? 'área removida'} (${elementoDaArea(r.areaSecundariaId)}).`
              : 'Pontos: 100% Leitura (Ar).'}{' '}
            <button type="button" className="ds-elo" aria-expanded={dividir} onClick={() => setDividir(valor => !valor)}>{dividir ? 'Fechar' : 'Mudar divisão'}</button>
          </p>
          {dividir && <div className="biblioteca-duas">
            <label className="ds-campo"><span>Área que divide com Leitura</span><Seletor rotulo="Área que divide com Leitura" value={r.areaSecundariaId} onChange={valor => mudar({ areaSecundariaId: valor, subareaSecundariaId: '' })}
              opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...areas.filter(area => area.id !== AREA_LEITURA).map(area => ({ valor: area.id, rotulo: area.name }))]} /></label>
            <label className="ds-campo"><span>Subárea (opcional)</span><Seletor rotulo="Subárea" value={r.subareaSecundariaId} disabled={!r.areaSecundariaId} onChange={valor => mudar({ subareaSecundariaId: valor })}
              opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...subareasDe(r.areaSecundariaId).map(sub => ({ valor: sub.id, rotulo: sub.name }))]} /></label>
          </div>}
          </fieldset>
          <fieldset className="bib-grupo"><legend>Detalhes</legend>
          <div className="biblioteca-duas">
            <label className="ds-campo"><span>Editora</span><input value={r.editora} onChange={event => mudar({ editora: event.target.value })} /></label>
            <label className="ds-campo"><span>Ano</span><input type="number" inputMode="numeric" min={1} max={3000} value={r.ano} onChange={event => mudar({ ano: event.target.value })} /></label>
          </div>
          {!foto && !ehFoto(r.capa) && <label className="ds-campo"><span>Link da capa (https)</span><input type="url" value={r.capa} onChange={event => mudar({ capa: event.target.value })} /></label>}
          </fieldset>
          {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
          <div className="biblioteca-acoes">
            <button type="submit" className="ds-botao" data-tipo="primario" disabled={salvando}>{salvando ? 'Salvando…' : edicao?.id ? 'Salvar' : 'Colocar na estante'}</button>
            <button type="button" className="ds-elo" onClick={fechar}>Cancelar</button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>

    <Dialog open={!!planoDe} onOpenChange={aberto => { if (!aberto) setPlanoDe(null); }}>
      <DialogContent className="elemental-system biblioteca biblioteca-janela ds-folha">
        <DialogHeader>
          <DialogTitle className="break-words">{planoDe?.titulo} nos Ciclos</DialogTitle>
          <DialogDescription>Escolha a meta, os dias da semana e o tempo.</DialogDescription>
        </DialogHeader>
        {planoDe && <PlanoDoLivro livro={planoDe} aoCancelar={() => setPlanoDe(null)} aoSalvar={() => { setMensagem(`${planoDe.titulo} está nos Ciclos.`); setPlanoDe(null); }} />}
      </DialogContent>
    </Dialog>

    <AlertDialog open={!!remocao} onOpenChange={aberto => { if (!aberto) setRemocao(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">Remover {remocao?.titulo}?</AlertDialogTitle>
          <AlertDialogDescription>O livro sai da estante.{remocao?.marcos?.length ? ` Os ${remocao.marcos.reduce((soma, marco) => soma + marco.pontos, 0)} pontos de bônus dele saem junto.` : ''} Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => { if (remocao) { removeBook(remocao.id); descartar(remocao.capa); setMensagem(`${remocao.titulo} saiu da estante.`); } }}>Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Biblioteca;

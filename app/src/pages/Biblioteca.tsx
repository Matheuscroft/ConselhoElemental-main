import { useId, useRef, useState, useContext, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, PencilLine, Plus, Search, Trash2, ScanBarcode, Camera } from 'lucide-react';
import { Capa } from '@/components/leitura/Capa';
import { CitacoesEEmprestimo } from '@/components/leitura/CitacoesEEmprestimo';
import { MetaDoAno } from '@/components/leitura/MetaDoAno';
import { tempoDeAudio } from '@/lib/leitura/extras';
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
import { AREA_LEITURA, GENEROS, areaDoGenero, type EntradaLivro, type EstadoDoLivro, type FormatoDoLivro, type Livro, emPercentual, paginaDoPercentual, percentualDaPagina, ehFoto, lerIsbn } from '@/lib/leitura/livros';
import { useAppStore } from '@/stores/appStore';
import './biblioteca.css';

const ESTADOS: readonly { id: EstadoDoLivro; nome: string }[] = [
  { id: 'lendo', nome: 'Lendo' }, { id: 'quero-ler', nome: 'Quero ler' }, { id: 'lido', nome: 'Lido' }, { id: 'abandonado', nome: 'Abandonado' },
];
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

  return <AppLayout>
    <div className="elemental-system biblioteca">
      <nav aria-label="Navegação da Biblioteca">
        <Link className="ds-elo" to={areaHref('ar', AREA_LEITURA)}><ArrowLeft size={16} aria-hidden="true" />Leitura &amp; Conteúdo</Link>
      </nav>
      <header className="biblioteca-topo">
        <h1>Biblioteca</h1>
        <p>{books.length ? `${books.length} ${books.length === 1 ? 'livro' : 'livros'} na sua estante.` : 'Os livros que você tem, quer ler ou já leu.'}</p>
      </header>

      {daVez && <section aria-labelledby={`${id}-vez`}>
        <div className="ds-secao"><h2 id={`${id}-vez`}>Livro da vez</h2></div>
        <LivroDaVez livro={daVez} aoAjustar={() => setPlanoDe(daVez)} aoParar={() => { stopReading(); setMensagem(`${daVez.titulo} saiu dos Ciclos. As sessões feitas ficam.`); }} />
      </section>}

      <section aria-labelledby={`${id}-estante`}>
        <div className="ds-secao"><h2 id={`${id}-estante`}>Estante</h2>
          <button type="button" className="ds-elo" onClick={() => abrir()}><Plus size={16} aria-hidden="true" />Adicionar livro</button></div>
        {books.length > 0 && <MetaDoAno />}
        <p className="biblioteca-mensagem" role="status">{mensagem}</p>
        {books.length > 0 && <div className="biblioteca-filtros" role="group" aria-label="Mostrar">
          {[{ id: 'todos' as const, nome: 'Todos' }, ...ESTADOS].map(estado => <button key={estado.id} type="button" className="ds-elo" aria-pressed={filtro === estado.id} onClick={() => setFiltro(estado.id)}>
            {estado.nome} <small>{estado.id === 'todos' ? books.length : books.filter(livro => livro.estado === estado.id).length}</small>
          </button>)}
        </div>}
        {visiveis.length === 0 ? <p className="biblioteca-vazio">{books.length ? 'Nenhum livro neste estado.' : 'Estante vazia. "Adicionar livro" busca pelo ISBN (o número do código de barras) ou aceita o cadastro à mão.'}</p>
          : <ul className="biblioteca-livros">{visiveis.map(livro => <li key={livro.id}>
            <Capa capa={livro.capa} />
            <div className="biblioteca-dados">
              <strong>{livro.titulo}</strong>
              {livro.autores.length > 0 && <small>{livro.autores.join(', ')}</small>}
              <small>{livro.paginaAtual > 0 && livro.paginaAtual < livro.paginas ? (emPercentual(livro) ? `${percentualDaPagina(livro.paginaAtual, livro.paginas)}% de ${livro.paginas} páginas` : `Página ${livro.paginaAtual} de ${livro.paginas}`) : `${livro.paginas} páginas`} · {GENEROS.find(genero => genero.id === livro.genero)?.nome}</small>
              {tempoDeAudio(livro) && <small>{tempoDeAudio(livro)}</small>}
              {livro.emprestimo && <small>Emprestado para {livro.emprestimo.quem}</small>}
              {livro.areaSecundariaId && <small>Também em {nomeDaArea(livro.areaSecundariaId) ?? 'área removida'}</small>}
              <div className="biblioteca-acoes">
                <select aria-label={`Estado de ${livro.titulo}`} value={livro.estado} onChange={event => { updateBook(livro.id, { estado: event.target.value as EstadoDoLivro }); setMensagem(''); }}>
                  {ESTADOS.map(estado => <option key={estado.id} value={estado.id}>{estado.nome}</option>)}
                </select>
                {daVez?.id !== livro.id && livro.paginaAtual < livro.paginas && <button type="button" className="ds-elo" aria-label={`Colocar ${livro.titulo} nos Ciclos`} onClick={() => setPlanoDe(livro)}><BookOpen size={16} aria-hidden="true" />Colocar nos Ciclos</button>}
                {livro.paginaAtual >= livro.paginas && <button type="button" className="ds-elo" aria-label={`Reler ${livro.titulo}`} onClick={() => { relerLivro(livro.id); setMensagem(`${livro.titulo} voltou para a página 0.`); }}><BookOpen size={16} aria-hidden="true" />Reler</button>}
                <button type="button" className="ds-elo" aria-label={`Editar ${livro.titulo}`} onClick={() => abrir(livro)}><PencilLine size={16} aria-hidden="true" />Editar</button>
                <button type="button" className="ds-elo" aria-label={`Remover ${livro.titulo}`} onClick={() => setRemocao(livro)}><Trash2 size={16} aria-hidden="true" />Remover</button>
              </div>
              <CitacoesEEmprestimo livro={livro} />
            </div>
          </li>)}</ul>}
      </section>
    </div>

    <Dialog open={!!edicao} onOpenChange={aberto => { if (!aberto) fechar(); }}>
      <DialogContent className="elemental-system biblioteca biblioteca-janela">
        <DialogHeader>
          <DialogTitle>{edicao?.id ? 'Editar livro' : 'Novo livro'}</DialogTitle>
          <DialogDescription>Busque pelo ISBN ou preencha à mão.</DialogDescription>
        </DialogHeader>
        {r && <form className="biblioteca-form" onSubmit={event => { event.preventDefault(); void salvar(); }}>
          <div className="biblioteca-isbn">
            <label>ISBN<input inputMode="numeric" autoComplete="off" value={r.isbn} onChange={event => mudar({ isbn: event.target.value })}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void buscar(); } }} /></label>
            <button type="button" className="ds-elo" disabled={busca.ocupada || !r.isbn.trim()} onClick={() => void buscar()}><Search size={16} aria-hidden="true" />Buscar</button>
          </div>
          {camera
            ? <LeitorDeCodigo aoFechar={() => setCamera(false)} aoLer={isbn => { setCamera(false); mudar({ isbn }); void buscar(isbn); }} />
            : <button type="button" className="ds-elo biblioteca-camera" onClick={() => setCamera(true)}><ScanBarcode size={16} aria-hidden="true" />Ler pela câmera</button>}
          <p className="biblioteca-mensagem" role="status">{busca.texto}</p>
          {(previa || r.capa) && <Capa capa={previa ?? r.capa} aoFalhar={endereco => {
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
          <label>Título<input required value={r.titulo} onChange={event => mudar({ titulo: event.target.value })} /></label>
          <label>Autores (separados por vírgula)<input value={r.autores} onChange={event => mudar({ autores: event.target.value })} /></label>
          <div className="biblioteca-duas">
            <label>Total de páginas<input type="number" inputMode="numeric" required min={1} value={r.paginas} onChange={event => mudar({ paginas: event.target.value })} /></label>
            {!edicao?.id && r.estado !== 'lido' && <label>{r.formato === 'ebook' ? 'Já leu (%)' : r.formato === 'audiolivro' ? 'Já ouviu (%)' : 'Página em que está'}<input type="number" inputMode="numeric" min={0} max={emPercentual(r) ? 100 : undefined} placeholder="0" value={r.paginaAtual} onChange={event => mudar({ paginaAtual: event.target.value })} /></label>}
            <label>Estado<select value={r.estado} onChange={event => mudar({ estado: event.target.value as EstadoDoLivro })}>
              {ESTADOS.map(estado => <option key={estado.id} value={estado.id}>{estado.nome}</option>)}
            </select></label>
            <label>Formato<select value={r.formato} onChange={event => mudar({ formato: event.target.value as FormatoDoLivro })}>
              {FORMATOS.map(formato => <option key={formato.id} value={formato.id}>{formato.nome}</option>)}
            </select></label>
          </div>
          {r.formato === 'audiolivro' && <label>Duração do áudio, em horas (opcional)<input type="number" inputMode="decimal" min={0.1} max={1000} step={0.1} value={r.horas} onChange={event => mudar({ horas: event.target.value })} /></label>}
          <label>Gênero<select required value={r.genero} onChange={event => mudar({ genero: event.target.value, areaSecundariaId: areaDoGenero(event.target.value) ?? '', subareaSecundariaId: '' })}>
            <option value="" disabled>Escolha</option>
            {GENEROS.map(genero => <option key={genero.id} value={genero.id}>{genero.nome}</option>)}
          </select></label>
          <p className="biblioteca-nota">
            {r.areaSecundariaId
              ? `Pontos: ${AREA_PERCENTS[1][0]}% Leitura (Ar) e ${AREA_PERCENTS[1][1]}% ${nomeDaArea(r.areaSecundariaId) ?? 'área removida'} (${elementoDaArea(r.areaSecundariaId)}).`
              : 'Pontos: 100% Leitura (Ar).'}{' '}
            <button type="button" className="ds-elo" aria-expanded={dividir} onClick={() => setDividir(valor => !valor)}>{dividir ? 'Fechar' : 'Mudar divisão'}</button>
          </p>
          {dividir && <div className="biblioteca-duas">
            <label>Área que divide com Leitura<select value={r.areaSecundariaId} onChange={event => mudar({ areaSecundariaId: event.target.value, subareaSecundariaId: '' })}>
              <option value="">Nenhuma</option>
              {areas.filter(area => area.id !== AREA_LEITURA).map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
            </select></label>
            <label>Subárea (opcional)<select value={r.subareaSecundariaId} disabled={!r.areaSecundariaId} onChange={event => mudar({ subareaSecundariaId: event.target.value })}>
              <option value="">Nenhuma</option>
              {subareasDe(r.areaSecundariaId).map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
            </select></label>
          </div>}
          <div className="biblioteca-duas">
            <label>Editora<input value={r.editora} onChange={event => mudar({ editora: event.target.value })} /></label>
            <label>Ano<input type="number" inputMode="numeric" min={1} max={3000} value={r.ano} onChange={event => mudar({ ano: event.target.value })} /></label>
          </div>
          {!foto && !ehFoto(r.capa) && <label>Link da capa (https)<input type="url" value={r.capa} onChange={event => mudar({ capa: event.target.value })} /></label>}
          {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
          <div className="biblioteca-acoes">
            <button type="submit" className="ds-botao" disabled={salvando}>{salvando ? 'Salvando…' : edicao?.id ? 'Salvar' : 'Colocar na estante'}</button>
            <button type="button" className="ds-elo" onClick={fechar}>Cancelar</button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>

    <Dialog open={!!planoDe} onOpenChange={aberto => { if (!aberto) setPlanoDe(null); }}>
      <DialogContent className="elemental-system biblioteca biblioteca-janela">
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

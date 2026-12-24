import { useContext, useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, FileText, Image as ImagemIcone, X } from 'lucide-react';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarArquivosDeDocumento, enviarArquivo, prepararArquivo, tipoDoArquivo, urlDoArquivo } from '@/lib/documentos/arquivos';
import { ARQUIVOS_POR_DOCUMENTO } from '@/lib/documentos/regras';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import '@/pages/liceu.css';
import './documentos.css';

const NAO_ABRIU = 'Não foi possível abrir o arquivo. Confira a internet.';

/** Apaga do servidor o que deixou de ser usado. Sem internet, o arquivo só sobra na pasta da conta. */
export function useDescartarArquivos() {
  const conta = useContext(AccountConnectionContext);
  return (arquivos: readonly string[]) => {
    if (!conta || !arquivos.length) return;
    conta.account().then(({ client }) => apagarArquivosDeDocumento(client as unknown as ClienteDeArquivos, arquivos)).catch(() => {});
  };
}

interface PropsDosArquivos { arquivos: readonly string[]; nome: string; limite?: number; rotulo?: string; aoJuntar?: (arquivo: string) => void; aoTirar?: (arquivo: string) => void }
/** As fotos e os PDF: a lista só diz "Foto 1"; a imagem aparece quando a pessoa abre. Sem `aoJuntar` e `aoTirar`, é só para ver. */
export function Arquivos({ arquivos, nome, limite = ARQUIVOS_POR_DOCUMENTO, rotulo: rotuloDeJuntar = 'Juntar foto ou PDF', aoJuntar, aoTirar }: PropsDosArquivos) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarArquivos(), [pedir, confirmacao] = useConfirmar();
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(''), [aberta, setAberta] = useState<string | null>(null);
  const fotos = arquivos.filter(arquivo => tipoDoArquivo(arquivo) === 'foto');

  const juntar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta || !aoJuntar) return;
    setOcupado(true); setErro('');
    try {
      const { conteudo, tipo } = await prepararArquivo(arquivo), { client, userId } = await conta.account();
      const enviado = await enviarArquivo(client as unknown as ClienteDeArquivos, userId, conteudo, tipo);
      try { aoJuntar(enviado); } catch (falha) { descartar([enviado]); throw falha; }
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível guardar o arquivo.'); } finally { setOcupado(false); }
  };
  const abrir = async (arquivo: string) => {
    setErro('');
    if (tipoDoArquivo(arquivo) === 'foto') return setAberta(arquivo);
    // A aba precisa nascer no toque: aberta depois da espera, o celular a bloqueia.
    const aba = window.open('', '_blank');
    try {
      const { client } = await conta!.account(), url = await urlDoArquivo(client as unknown as ClienteDeArquivos, arquivo);
      if (!url || !aba) throw new Error();
      aba.opener = null; aba.location.replace(url);
    } catch { aba?.close(); setErro(NAO_ABRIU); }
  };
  const tirar = (arquivo: string, rotulo: string) => pedir({
    titulo: `Tirar ${rotulo}?`, texto: 'O arquivo é apagado de todos os seus aparelhos, e não dá para desfazer.', acao: 'Tirar',
    aoConfirmar: () => { try { aoTirar?.(arquivo); descartar([arquivo]); } catch (falha) { setErro(falha instanceof Error ? falha.message : NAO_ABRIU); } },
  });
  const rotuloDe = (arquivo: string) => { const pdf = tipoDoArquivo(arquivo) === 'pdf'; return `${pdf ? 'PDF' : 'Foto'} ${arquivos.filter(outro => (tipoDoArquivo(outro) === 'pdf') === pdf).indexOf(arquivo) + 1}`; };

  return <div className="doc-arquivos">
    {arquivos.length > 0 && <ul className="liceu-lista liceu-fios">{arquivos.map(arquivo => {
      const rotulo = rotuloDe(arquivo), Icone = tipoDoArquivo(arquivo) === 'pdf' ? FileText : ImagemIcone;
      return <li key={arquivo}><span><Icone size={18} aria-hidden="true" />{rotulo}</span>
        {conta && <button type="button" className="ds-elo" aria-label={`Abrir ${rotulo}`} onClick={() => void abrir(arquivo)}>Abrir</button>}
        {aoTirar && <button type="button" className="ds-elo" aria-label={`Tirar ${rotulo}`} onClick={() => tirar(arquivo, rotulo)}>Tirar</button>}</li>;
    })}</ul>}
    {!conta && (aoJuntar || arquivos.length > 0) && <p className="liceu-nota">Entre na sua conta para juntar e ver fotos ou PDF.</p>}
    {conta && aoJuntar && arquivos.length < limite && <label className="ds-botao doc-juntar" data-tipo="secundario" data-ocupado={ocupado || undefined}>{ocupado ? 'Enviando…' : rotuloDeJuntar}
      <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={ocupado} onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; void juntar(arquivo); }} /></label>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {aberta && <Visor fotos={fotos} primeira={aberta} nome={nome} aoFechar={() => setAberta(null)} />}
    {confirmacao}
  </div>;
}

/** A foto em tela cheia. Tocar nela aproxima, para ler o que é pequeno. */
function Visor({ fotos, primeira, nome, aoFechar }: { fotos: readonly string[]; primeira: string; nome: string; aoFechar: () => void }) {
  const conta = useContext(AccountConnectionContext), [atual, setAtual] = useState(primeira), [perto, setPerto] = useState(false), [achado, setAchado] = useState<{ foto: string; url: string | null } | null>(null);
  const indice = Math.max(0, fotos.indexOf(atual)), titulo = fotos.length > 1 ? `${nome}, foto ${indice + 1} de ${fotos.length}` : nome;
  useEffect(() => {
    let vivo = true;
    conta?.account().then(({ client }) => urlDoArquivo(client as unknown as ClienteDeArquivos, atual))
      .then(url => { if (vivo) setAchado({ foto: atual, url }); }).catch(() => { if (vivo) setAchado({ foto: atual, url: null }); });
    return () => { vivo = false; };
  }, [conta, atual]);
  const url = achado?.foto === atual ? achado.url : undefined, ir = (passo: number) => { setPerto(false); setAtual(fotos[indice + passo]); };
  return <Dialog.Root open onOpenChange={abertaAinda => { if (!abertaAinda) aoFechar(); }}><Dialog.Portal>
    <Dialog.Content className="elemental-system doc-visor" aria-describedby={undefined}>
      <header><Dialog.Title>{titulo}</Dialog.Title><Dialog.Close className="doc-redondo" aria-label="Fechar"><X size={20} aria-hidden="true" /></Dialog.Close></header>
      <div className="doc-visor-foto" data-perto={perto || undefined}>
        {url ? <button type="button" aria-label={perto ? 'Afastar' : 'Aproximar'} aria-pressed={perto} onClick={() => setPerto(!perto)}><img src={url} alt={titulo} draggable={false} onError={() => setAchado({ foto: atual, url: null })} /></button>
          : <p role="status">{url === null ? NAO_ABRIU : 'Abrindo a foto…'}</p>}
      </div>
      {fotos.length > 1 && <footer>
        <button type="button" className="doc-redondo" aria-label="Foto anterior" disabled={indice === 0} onClick={() => ir(-1)}><ChevronLeft size={22} aria-hidden="true" /></button>
        <button type="button" className="doc-redondo" aria-label="Próxima foto" disabled={indice === fotos.length - 1} onClick={() => ir(1)}><ChevronRight size={22} aria-hidden="true" /></button>
      </footer>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}

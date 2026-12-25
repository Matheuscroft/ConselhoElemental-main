import { useContext, useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { apagarDocumentos, enviarDocumento, reduzirDocumento, urlDoDocumento } from '@/lib/liceu/foto';
import type { Documento } from '@/lib/liceu/formacao';
import type { Curso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { dataCurta, tentar } from './comum';
import { useConfirmar } from '@/components/morada/useConfirmar';

/** Apaga do servidor fotos que deixaram de ser usadas. Sem internet, o arquivo só sobra. */
export function useDescartarFotos() {
  const conta = useContext(AccountConnectionContext);
  return (documentos: readonly Documento[]) => {
    const fotos = documentos.flatMap(item => item.foto ? [item.foto] : []);
    if (!conta || !fotos.length) return;
    conta.account().then(({ client }) => apagarDocumentos(client as unknown as ClienteDeArquivos, fotos)).catch(() => {});
  };
}

/** Certificados e diplomas: nome, data e, com a conta, uma foto privada. */
export function Documentos({ curso }: { curso: Curso }) {
  const conta = useContext(AccountConnectionContext);
  const descartar = useDescartarFotos();
  const [erro, setErro] = useState(''), [remontar, setRemontar] = useState(0), [ocupado, setOcupado] = useState(''), [pedir, confirmacao] = useConfirmar();
  const [aberta, setAberta] = useState<{ id: string; url: string } | null>(null);
  const loja = useAppStore.getState();
  const documentos = curso.documentos ?? [];
  const falhou = (error: unknown) => setErro(error instanceof Error ? error.message : 'Não foi possível salvar.');

  const enviar = async (item: Documento, arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    setOcupado(item.id); setErro('');
    try {
      const foto = await reduzirDocumento(arquivo);
      const { client, userId } = await conta.account();
      const enviada = await enviarDocumento(client as unknown as ClienteDeArquivos, userId, foto);
      try { useAppStore.getState().fotoDoDocumento(curso.id, item.id, enviada); }
      catch (error) { descartar([{ ...item, foto: enviada }]); throw error; }
      descartar([item]);
      setAberta(null);
    } catch (error) { falhou(error); } finally { setOcupado(''); }
  };
  const ver = async (item: Documento) => {
    if (aberta?.id === item.id) { setAberta(null); return; }
    if (!conta || !item.foto) return;
    setErro('');
    try {
      const { client } = await conta.account();
      const url = await urlDoDocumento(client as unknown as ClienteDeArquivos, item.foto);
      if (url) setAberta({ id: item.id, url }); else setErro('Não foi possível abrir a foto. Confira a internet.');
    } catch (error) { falhou(error); }
  };

  return <details>
    <summary>Certificados e diplomas{documentos.length ? ` (${documentos.length})` : ''}</summary>
    <div className="liceu-form">
      {documentos.map(item => <div key={item.id} className="liceu-form">
        <div className="liceu-linha">
          <span>{item.nome}{item.data ? ` · ${dataCurta(item.data)}` : ''}</span>
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => pedir({
            titulo: `Apagar ${item.nome}${item.foto ? ' e a foto' : ''}?`, texto: 'Não dá para desfazer.', acao: 'Apagar',
            aoConfirmar: () => { setErro(tentar(() => loja.removerDaFormacao(curso.id, 'documentos', item.id))); descartar([item]); },
          })}>Apagar</button>
        </div>
        {conta && <div className="liceu-acoes">
          <label className="ds-elo liceu-arquivo">{ocupado === item.id ? 'Enviando…' : item.foto ? 'Trocar foto' : 'Juntar foto'}
            <input type="file" accept="image/*" className="sr-only" disabled={!!ocupado} aria-label={`Foto de ${item.nome}`}
              onChange={e => { const arquivo = e.target.files?.[0]; e.target.value = ''; void enviar(item, arquivo); }} /></label>
          {item.foto && <button type="button" className="ds-elo" onClick={() => void ver(item)}>{aberta?.id === item.id ? 'Fechar foto' : 'Ver foto'}</button>}
          {item.foto && <button type="button" className="ds-elo" onClick={() => { setErro(tentar(() => loja.fotoDoDocumento(curso.id, item.id, undefined))); descartar([item]); setAberta(null); }}>Tirar foto</button>}
        </div>}
        {aberta?.id === item.id && <img className="liceu-foto" src={aberta.url} alt={`Foto de ${item.nome}`} />}
      </div>)}
      {!conta && documentos.length > 0 && <p className="liceu-nota">Para juntar fotos, entre na sua conta.</p>}
      <form className="liceu-duas" onSubmit={evento => {
        evento.preventDefault();
        const formulario = evento.currentTarget, dados = new FormData(formulario);
        const falha = tentar(() => loja.addDocumento(curso.id, String(dados.get('nome')), String(dados.get('data')) || undefined));
        setErro(falha); if (!falha) { formulario.reset(); setRemontar(n => n + 1); }
      }}>
        <label className="ds-campo"><span>Nome</span><input name="nome" required maxLength={120} placeholder="Certificado, diploma…" /></label>
        <label className="ds-campo"><span>Recebido em</span><CampoDeData key={remontar} rotulo="Recebido em" name="data" /></label>
        <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
      </form>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {confirmacao}
    </div>
  </details>;
}

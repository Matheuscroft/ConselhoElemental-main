import { useState } from 'react';
import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { arquivosDoDocumento, donoDo, pedeAtencao, tipoDoDocumento, tipoPorId, validadeFalada, type Documento } from '@/lib/documentos/regras';
import type { DocumentoAnterior } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Arquivos, useDescartarArquivos } from './Arquivos';
import { FolhaDeRenovar, FolhaDoDocumento } from './Formularios';
import { Numero } from './Numero';

/** A ficha: validade, número escondido, fotos e PDF, e o que valia antes de cada renovação. */
export function Ficha({ documento, aoSair }: { documento: Documento; aoSair: () => void }) {
  const lacos = useAppStore(state => state.lacosItens), hoje = dailyDateKey(new Date()), { ficha } = documento, dono = donoDo(documento, lacos), loja = useAppStore.getState;
  const [janela, setJanela] = useState<'ajustar' | 'renovar' | null>(null), [pedir, confirmacao] = useConfirmar(), descartar = useDescartarArquivos();
  const tipo = tipoPorId(tipoDoDocumento(documento)), atencao = pedeAtencao(documento.documento, hoje), anteriores = ficha?.anteriores ?? [], todos = arquivosDoDocumento(documento);
  const sobre = [tipo.id !== 'outro' && tipo.nome !== documento.nome && tipo.curto !== documento.nome ? tipo.curto : '', dono && `De ${dono}`].filter(Boolean).join(' · ');
  const apagar = () => pedir({
    titulo: `Apagar "${documento.nome}"?`, acao: 'Apagar',
    texto: `${todos.length || anteriores.length ? 'Saem também as fotos, os PDF e os anteriores, de todos os seus aparelhos.' : 'Ele sai de todos os seus aparelhos.'} Não dá para desfazer.`,
    aoConfirmar: () => { loja().removerDocumento(documento.id); descartar(todos); aoSair(); },
  });
  const apagarAnterior = (anterior: DocumentoAnterior) => pedir({
    titulo: 'Apagar este anterior?', texto: 'Saem o número, as fotos e os PDF dele. Não dá para desfazer.', acao: 'Apagar',
    aoConfirmar: () => { loja().removerAnteriorDoDocumento(documento.id, anterior.id); descartar(anterior.arquivos ?? []); },
  });
  return <>
    <section className="ds-moldura doc-ficha" aria-labelledby="doc-nome">
      <h2 id="doc-nome" className="ds-titulo-ornado">{documento.nome}</h2>
      {sobre && <p className="doc-sobre">{sobre}</p>}
      <p className="doc-validade" data-atencao={atencao || undefined}>{validadeFalada(documento.documento, hoje)}</p>
      {ficha?.numero && <Numero key={ficha.numero} numero={ficha.numero} />}
      {(ficha?.orgao || ficha?.emissao || documento.nota) && <dl className="doc-dados">
        {ficha?.orgao && <div><dt>Quem emitiu</dt><dd>{ficha.orgao}</dd></div>}
        {ficha?.emissao && <div><dt>Emitido em</dt><dd>{dataCurta(ficha.emissao)}</dd></div>}
        {documento.nota && <div><dt>Observação</dt><dd>{documento.nota}</dd></div>}
      </dl>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo={atencao ? 'primario' : 'secundario'} onClick={() => setJanela('renovar')}><RefreshCw size={16} aria-hidden="true" />Renovar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setJanela('ajustar')}><Pencil size={16} aria-hidden="true" />Ajustar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </section>
    <section className="ds-moldura" aria-labelledby="doc-arquivos">
      <h2 id="doc-arquivos" className="ds-titulo-ornado">Fotos e PDF</h2>
      {!ficha?.arquivos?.length && <p className="liceu-nota">Frente e verso, ou o PDF do documento.</p>}
      <Arquivos arquivos={ficha?.arquivos ?? []} nome={documento.nome} aoJuntar={arquivo => loja().juntarArquivoNoDocumento(documento.id, arquivo)} aoTirar={arquivo => loja().tirarArquivoDoDocumento(documento.id, arquivo)} />
    </section>
    {anteriores.length > 0 && <section className="ds-moldura" aria-labelledby="doc-anteriores">
      <h2 id="doc-anteriores" className="ds-titulo-ornado">Anteriores</h2>
      <div className="liceu-fios">{anteriores.map(anterior => <details key={anterior.id}>
        <summary>{anterior.vence ? `Valia até ${dataCurta(anterior.vence)}` : `Trocado em ${dataCurta(anterior.trocado)}`}</summary>
        <div className="doc-anterior">
          {anterior.numero && <Numero numero={anterior.numero} />}
          {anterior.emissao && <p className="liceu-nota">Emitido em {dataCurta(anterior.emissao)}</p>}
          <Arquivos arquivos={anterior.arquivos ?? []} nome={`${documento.nome}, anterior`} />
          <button type="button" className="ds-elo" onClick={() => apagarAnterior(anterior)}>Apagar este anterior</button>
        </div>
      </details>)}</div>
    </section>}
    {janela === 'ajustar' && <FolhaDoDocumento documento={documento} aoFechar={() => setJanela(null)} aoGuardar={() => setJanela(null)} />}
    {janela === 'renovar' && <FolhaDeRenovar documento={documento} aoFechar={() => setJanela(null)} aoRenovar={() => { setJanela(null); toast.success('Renovado. Junte a foto ou o PDF do novo.'); }} />}
    {confirmacao}
  </>;
}

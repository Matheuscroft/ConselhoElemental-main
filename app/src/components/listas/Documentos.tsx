import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ANTECEDENCIAS, DOCUMENTOS_COMUNS, documentosPessoais, pedeAtencao, validadeFalada, type DocumentoPessoal } from '@/lib/listas/documentos';
import { useAppStore } from '@/stores/appStore';
import { Folha } from './pecas';
import './documentos.css';

/** Documentos pessoais, em "Para vencer" (ADR-028): até quando valem e quando avisar. Sem número e sem foto. */
export function Documentos() {
  const itens = documentosPessoais(useAppStore(state => state.listasItens)), hoje = dailyDateKey(new Date()), [aberto, setAberto] = useState<DocumentoPessoal | 'novo'>();
  return <section className="ds-moldura" aria-labelledby="listas-documentos">
    <h2 id="listas-documentos" className="ds-titulo-ornado">Documentos</h2>
    {itens.length ? <ul className="liceu-lista liceu-fios">{itens.map(item => <li key={item.id}><button type="button" className="li-documento" data-atencao={pedeAtencao(item.documento, hoje) || undefined} aria-haspopup="dialog" onClick={() => setAberto(item)}>
      <span><strong>{item.nome}</strong><small>{validadeFalada(item.documento, hoje)}</small></span><Pencil size={16} aria-hidden="true" /></button></li>)}</ul>
      : <div className="ds-convite"><p>Passaporte, carteira de motorista, contrato: anote até quando vale e o app avisa antes.</p></div>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberto('novo')}><Plus size={18} aria-hidden="true" />Novo documento</button></div>
    {aberto && <FolhaDoDocumento documento={aberto === 'novo' ? undefined : aberto} aoFechar={() => setAberto(undefined)} />}
  </section>;
}

function FolhaDoDocumento({ documento, aoFechar }: { documento?: DocumentoPessoal; aoFechar: () => void }) {
  const [nome, setNome] = useState(documento?.nome ?? ''), [vence, setVence] = useState(documento?.documento.vence ?? ''), [avisar, setAvisar] = useState(documento?.documento.avisar ?? 30), [erro, setErro] = useState(''), [confirmar, janela] = useConfirmar(), loja = useAppStore.getState;
  return <Folha titulo={documento ? 'Ajustar documento' : 'Novo documento'} descricao="Só o nome e a validade. O número não precisa ficar aqui." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => { loja().guardarDocumentoPessoal({ nome, vence, avisar }, documento?.id); }); setErro(falha); if (!falha) aoFechar(); }}>
      {!documento && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Documentos comuns">{DOCUMENTOS_COMUNS.map(comum => <button key={comum.nome} type="button" aria-pressed={nome === comum.nome} onClick={() => { setNome(comum.nome); setAvisar(comum.avisar); setErro(''); }}>{comum.nome}</button>)}</div>}
      <label className="ds-campo"><span>Documento</span><input value={nome} maxLength={80} autoComplete="off" placeholder="Passaporte" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Vale até</span><CampoDeData rotulo="Vale até" value={vence} required onChange={valor => { setVence(valor); setErro(''); }} /></div>
      <label className="ds-campo"><span>Avisar antes</span><select value={avisar} onChange={evento => setAvisar(Number(evento.target.value))}>{ANTECEDENCIAS.map(item => <option key={item.dias} value={item.dias}>{item.nome}</option>)}</select></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {documento && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => confirmar({ titulo: `Tirar "${documento.nome}"?`, texto: 'O app deixa de avisar sobre ele.', acao: 'Tirar', aoConfirmar: () => { loja().removerDocumentoPessoal(documento.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar</button>}</div>
    </form>
    {janela}
  </Folha>;
}

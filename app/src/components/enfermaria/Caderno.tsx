/** O caderno das sessões de um cuidado que se repete (ADR-020): o que levar, o que ficou e o combinado. Não paga. */
import { NotebookPen, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { cicloAtivo, cicloDoAtendimento, tituloDoAtendimento } from '@/lib/enfermaria/regras';
import { COMBINADO_MAX, LEVAR_MAX, SESSAO_MAX, idDaSessao, notasDasSessoes, paraLevar, temCaderno } from '@/lib/enfermaria/sessoes';
import { atendimentosDe, type NotaDaSessao, type ParaLevar } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { Erro } from './Pecas';
import { enderecoDoCaderno, useAbrirJanela, useEnfermaria, type PedidoDeJanela } from './comum';

const loja = () => useAppStore.getState();
const mensagem = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';

/** Na Agenda: um caderno por cuidado que se repete e continua na agenda, ou que já tem algo escrito. */
export function Cadernos() {
  const estado = useEnfermaria();
  const lista = atendimentosDe(estado.registros).flatMap(a => {
    const ciclo = cicloDoAtendimento(estado.habits, a.id), notas = notasDasSessoes(estado.registros, a.id).length, { falta, levado } = paraLevar(estado.registros, a.id);
    const vale = (temCaderno(a) && ciclo && cicloAtivo(ciclo, estado.hoje)) || notas + falta.length + levado.length > 0;
    return vale ? [{ a, detalhe: [falta.length && `${falta.length} para levar`, notas && `${notas} ${notas === 1 ? 'sessão anotada' : 'sessões anotadas'}`].filter(Boolean).join(' · ') || 'Nada anotado ainda' }] : [];
  });
  if (!lista.length) return null;
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Caderno das sessões</h2>
    <ul className="enf-lista">{lista.map(({ a, detalhe }) => <li key={a.id}><Link className="enf-item" to={enderecoDoCaderno(a.id)}>
      <span className="enf-icone-tipo" aria-hidden="true"><NotebookPen size={18} /></span>
      <span><strong>{tituloDoAtendimento(a)}</strong><small>{detalhe}</small></span>
    </Link></li>)}</ul>
  </section>;
}

export function FormDaSessao({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'sessao' }>; aoSalvar: () => void }) {
  const { registros, hoje } = useEnfermaria(), abrir = useAbrirJanela(), { atendimentoId } = pedido;
  const [antiga] = useState(() => notasDasSessoes(registros, atendimentoId).find(n => n.dia === pedido.dia));
  const [dia, setDia] = useState(pedido.dia), [ficou, setFicou] = useState(antiga?.ficou ?? ''), [combinado, setCombinado] = useState(antiga?.combinado ?? ''), [erro, setErro] = useState('');
  const fixo = pedido.diaFixo || Boolean(antiga);
  return <form className="enf-form" onSubmit={e => {
    e.preventDefault();
    // Uma anotação por dia: a que já existe não é trocada sem a pessoa ver.
    if (!antiga && notasDasSessoes(registros, atendimentoId).some(n => n.dia === dia)) return setErro('Este dia já tem anotação. Abra pela lista para mudar.');
    try { loja().guardarSessao(atendimentoId, { dia, ficou, combinado, combinadoFeito: combinado.trim() === antiga?.combinado ? antiga?.combinadoFeito : undefined }); } catch (e) { return setErro(mensagem(e)); }
    aoSalvar();
  }}>
    {fixo ? <p className="enf-nota">{new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      : <label className="ds-campo"><span>Dia da sessão</span><CampoDeData rotulo="Dia da sessão" required max={hoje} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></label>}
    <label className="ds-campo"><span>O que ficou</span><textarea rows={5} value={ficou} maxLength={SESSAO_MAX} onChange={e => { setFicou(e.target.value); setErro(''); }} /></label>
    <label className="ds-campo"><span>Combinado até a próxima (opcional)</span><textarea rows={2} value={combinado} maxLength={COMBINADO_MAX} onChange={e => { setCombinado(e.target.value); setErro(''); }} /></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antiga && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({
      tipo: 'confirmar', titulo: 'Apagar a anotação?', rotulo: 'Apagar', texto: 'O que ficou e o combinado deste dia saem. A ida e os pontos continuam. Não dá para desfazer.',
      aoConfirmar: () => loja().apagarNotaDaEnfermaria(idDaSessao(atendimentoId, antiga.dia)),
    })}><Trash2 size={16} aria-hidden="true" />Apagar anotação</button>}
  </form>;
}

function LinhaParaLevar({ item }: { item: ParaLevar }) {
  const abrir = useAbrirJanela();
  return <li className="enf-linha">
    <label className="enf-marcar enf-levar"><input type="checkbox" checked={Boolean(item.levadoEm)} onChange={e => loja().marcarLevado(item.levarPara, item.id, e.target.checked)} /><span className="enf-texto-livre">{item.texto}</span></label>
    <button type="button" className="ds-elo" aria-label={`Apagar: ${item.texto.slice(0, 60)}`} onClick={() => abrir({
      tipo: 'confirmar', titulo: 'Apagar da lista?', rotulo: 'Apagar', texto: 'Se já levou, marcar guarda em “Já levei”. Apagar não dá para desfazer.', aoConfirmar: () => loja().apagarNotaDaEnfermaria(item.id),
    })}>Apagar</button>
  </li>;
}

/** Junta entre uma sessão e outra; marcar move para "Já levei". */
export function ParaLevarASessao({ atendimentoId }: { atendimentoId: string }) {
  const { registros } = useEnfermaria(), { falta, levado } = paraLevar(registros, atendimentoId);
  const [texto, setTexto] = useState(''), [erro, setErro] = useState('');
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Para levar</h2>
    {falta.length ? <ul className="enf-lista">{falta.map(item => <LinhaParaLevar key={item.id} item={item} />)}</ul>
      : <p className="enf-nota enf-vazio-curto">O que você quer falar ou perguntar na próxima. Vá juntando durante a semana.</p>}
    <form className="enf-form" onSubmit={e => {
      e.preventDefault();
      try { loja().anotarParaLevar(atendimentoId, texto); setTexto(''); setErro(''); } catch (e) { setErro(mensagem(e)); }
    }}>
      <label className="ds-campo"><span>Lembrar de falar</span><textarea rows={2} value={texto} maxLength={LEVAR_MAX} onChange={e => { setTexto(e.target.value); setErro(''); }} /></label>
      <Erro texto={erro} />
      <button type="submit" className="ds-botao enf-somar" data-tipo="secundario">Pôr na lista</button>
    </form>
    {levado.length > 0 && <details><summary>Já levei ({levado.length})</summary><ul className="enf-lista">{levado.map(item => <LinhaParaLevar key={item.id} item={item} />)}</ul></details>}
  </section>;
}

export function Combinado({ nota }: { nota: NotaDaSessao }) {
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Combinado até a próxima</h2>
    <p className="enf-texto-livre">{nota.combinado}</p>
    <label className="enf-marcar"><input type="checkbox" checked={Boolean(nota.combinadoFeito)} onChange={e => loja().guardarSessao(nota.sessaoDe, { ...nota, combinadoFeito: e.target.checked || undefined })} /><span>Fiz<small>É só para você acompanhar: não vale pontos.</small></span></label>
  </section>;
}

import { useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CalendarCheck, Plus, Trash2 } from 'lucide-react';
import { useSaidaComVolta } from './desfazer';
import { Folha } from './Folha';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diasEntre, provasEmOrdem, type Prova } from '@/lib/idiomas/conveniencia';
import type { Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

const dia = (data: string, opcoes: Intl.DateTimeFormatOptions) => new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR', opcoes).replace('.', '');
const situacao = (prova: Prova, hoje: string) => {
  if (prova.feita) return prova.resultado || 'Feita, sem resultado ainda';
  const dias = diasEntre(hoje, prova.data);
  return dias < 0 ? 'Já passou. Como foi?' : dias === 0 ? 'É hoje' : dias === 1 ? 'Amanhã' : `Em ${dias} dias`;
};

/** Provas e certificados do idioma (TOEFL, DELE, JLPT...): a data, quanto falta e o que saiu dela. Não muda pontos. */
export function ProvasDoIdioma({ idioma }: { idioma: Idioma }) {
  const [editando, setEditando] = useState<Prova | 'nova' | null>(null), hoje = dailyDateKey(new Date());
  const { saindo, apagar } = useSaidaComVolta(id => useAppStore.getState().removeProva(idioma.id, id));
  const provas = provasEmOrdem(idioma, hoje).filter(item => !saindo.includes(item.id)), editada = editando && editando !== 'nova' ? editando : undefined;
  return <section className="ds-moldura idi-moldura" aria-labelledby="idi-provas">
    <h2 id="idi-provas" className="ds-titulo-ornado">Provas e certificados</h2>
    {provas.length ? <ul className="idi-provas">{provas.map(prova => <li key={prova.id} data-feita={prova.feita ? '' : undefined}><button type="button" onClick={() => setEditando(prova)}>
      <time dateTime={prova.data}><b>{dia(prova.data, { day: 'numeric' })}</b><small>{dia(prova.data, { month: 'short' })}</small></time><span><strong>{prova.nome}</strong><small>{situacao(prova, hoje)}</small></span></button></li>)}</ul>
      : <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><CalendarCheck size={26} /></i><p>Marque uma prova e veja quanto falta.</p></div>}
    <div className="idi-moldura-pe"><button type="button" className="ds-botao" data-tipo={provas.length ? 'secundario' : 'primario'} onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Prova</button></div>
    <Folha aberta={!!editando} aoFechar={() => setEditando(null)} titulo={editada ? editada.nome : 'Nova prova'} descricao={editada ? 'A data e o que saiu dela.' : 'Por exemplo, JLPT N4, DELE B2 ou TOEFL.'} mostrarDescricao>
      <FormularioDeProva idioma={idioma} prova={editada} hoje={hoje} aoSalvar={() => setEditando(null)} aoRemover={editada ? () => { setEditando(null); apagar(editada.id, 'Prova removida.'); } : undefined} /></Folha>
  </section>;
}

function FormularioDeProva({ idioma, prova, hoje, aoSalvar, aoRemover }: { idioma: Idioma; prova?: Prova; hoje: string; aoSalvar: () => void; aoRemover?: () => void }) {
  const [entrada, setEntrada] = useState({ nome: prova?.nome ?? '', data: prova?.data ?? '', resultado: prova?.resultado ?? '', feita: prova?.feita ?? false }), [erro, setErro] = useState('');
  // O resultado costuma sair semanas depois: o campo aparece quando a prova passou ou está marcada como feita, e fica.
  const jaFoi = !!prova && (entrada.feita || entrada.data <= hoje);
  return <form className="idi-form" onSubmit={evento => { evento.preventDefault(); const { addProva, updateProva } = useAppStore.getState();
    if (!entrada.data) { setErro('Escolha a data da prova.'); return; }
    try { if (prova) updateProva(idioma.id, prova.id, entrada); else addProva(idioma.id, { nome: entrada.nome, data: entrada.data }); aoSalvar(); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } }}>
    <label className="idi-campo ds-campo"><span>Prova ou certificado</span><input required maxLength={80} value={entrada.nome} onChange={evento => setEntrada({ ...entrada, nome: evento.target.value })} /></label>
    <label className="idi-campo ds-campo"><span>Data</span><CampoDeData rotulo="Data" required value={entrada.data} onChange={data => setEntrada({ ...entrada, data })} /></label>
    {prova && <div className="idi-liga"><span id="idi-prova-feita">Já fiz esta prova</span><button type="button" role="switch" className="ajuste-chave" aria-checked={entrada.feita} aria-labelledby="idi-prova-feita" onClick={() => setEntrada({ ...entrada, feita: !entrada.feita })}><span /></button></div>}
    {jaFoi && <label className="idi-campo ds-campo"><span>Resultado</span><input maxLength={80} value={entrada.resultado} onChange={evento => setEntrada({ ...entrada, resultado: evento.target.value, feita: entrada.feita || !!evento.target.value.trim() })} /></label>}
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario">{prova ? 'Salvar' : 'Guardar prova'}</button></div>
    {aoRemover && <button type="button" className="ds-elo idi-remover" onClick={aoRemover}><Trash2 size={16} aria-hidden="true" />Remover prova</button>}
  </form>;
}

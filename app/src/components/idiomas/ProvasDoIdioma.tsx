import { useId, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { diasEntre, provasEmOrdem, type Prova } from '@/lib/idiomas/conveniencia';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

const quando = (data: string, hoje: string) => {
  const dias = diasEntre(hoje, data);
  return dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : dias > 1 ? `em ${dias} dias` : `${new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR')}`;
};

function Linha({ idioma, prova, hoje }: { idioma: Idioma; prova: Prova; hoje: string }) {
  const [resultado, setResultado] = useState(prova.resultado);
  const [erro, setErro] = useState('');
  const { updateProva, removeProva } = useAppStore.getState();
  const pendente = !prova.feita && prova.data >= hoje;
  const salvar = (feita: boolean) => {
    try { updateProva(idioma.id, prova.id, { nome: prova.nome, data: prova.data, resultado, feita }); setErro(''); }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  };
  return <li>
    <div className="idiomas-dados">
      <strong>{prova.nome}</strong>
      <small>{[new Date(`${prova.data}T12:00:00`).toLocaleDateString('pt-BR'), pendente ? quando(prova.data, hoje) : prova.feita ? 'feita' : 'data passada, sem resultado', prova.feita && prova.resultado ? `resultado: ${prova.resultado}` : null].filter(Boolean).join(' · ')}</small>
      {erro && <small className="idiomas-erro" role="alert">{erro}</small>}
    </div>
    <div className="idiomas-acoes">
      {/* O resultado costuma sair semanas depois da prova: o campo continua depois de marcada como feita. */}
      <input aria-label={`Resultado de ${prova.nome}`} placeholder="Resultado" maxLength={80} value={resultado} onChange={event => setResultado(event.target.value)} />
      {prova.feita
        ? <button type="button" className="ds-elo" aria-label={`Guardar o resultado de ${prova.nome}`} disabled={resultado.trim() === prova.resultado} onClick={() => salvar(true)}><Check size={16} aria-hidden="true" />Guardar resultado</button>
        : <button type="button" className="ds-elo" aria-label={`Marcar ${prova.nome} como feita`} onClick={() => salvar(true)}><Check size={16} aria-hidden="true" />Feita</button>}
      <button type="button" className="ds-elo" aria-label={`Remover ${prova.nome}`} onClick={() => removeProva(idioma.id, prova.id)}><Trash2 size={16} aria-hidden="true" /></button>
    </div>
  </li>;
}

/** Provas e certificados do idioma (TOEFL, DELE, JLPT...): a data, o que sair dela e quanto falta. Não muda pontos. */
export function ProvasDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const [nome, setNome] = useState('');
  const [data, setData] = useState('');
  const [erro, setErro] = useState('');
  const hoje = dailyDateKey(new Date());
  const provas = provasEmOrdem(idioma, hoje);

  return <section aria-labelledby={`${id}-provas`}>
    <div className="ds-secao"><h2 id={`${id}-provas`}>Provas e certificados</h2></div>
    <p className="idiomas-nota">Prova marcada, data e resultado. Serve para você se organizar; não muda pontos.</p>
    <form className="idiomas-form idiomas-nova-palavra" onSubmit={event => {
      event.preventDefault();
      try { useAppStore.getState().addProva(idioma.id, { nome, data }); setNome(''); setData(''); setErro(''); }
      catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    }}>
      <label>Prova ou certificado<input required maxLength={80} placeholder="Ex.: JLPT N4" value={nome} onChange={event => setNome(event.target.value)} /></label>
      <label>Data<input type="date" required value={data} onChange={event => setData(event.target.value)} /></label>
      {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
      <div className="idiomas-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar prova</button></div>
    </form>
    {provas.length > 0 ? <ul className="idiomas-topicos idiomas-provas">{provas.map(prova => <Linha key={`${prova.id}-${prova.feita}`} idioma={idioma} prova={prova} hoje={hoje} />)}</ul>
      : <p className="idiomas-nota">Nenhuma prova ainda.</p>}
  </section>;
}

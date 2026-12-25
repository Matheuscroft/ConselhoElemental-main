/** Vacinas, nos Papéis da Enfermaria (ADR-020): as doses tomadas e a próxima que a pessoa anotar. Não paga e não recomenda. */
import { Syringe, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { caderneta, proximaFalada, vacinasDe } from '@/lib/enfermaria/vacinas';
import { useAppStore } from '@/stores/appStore';
import { Erro, Secao } from './Pecas';
import { useAbrirJanela, useEnfermaria, type PedidoDeJanela } from './comum';

const loja = () => useAppStore.getState();
const data = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

export function Vacinas() {
  const { registros, hoje } = useEnfermaria(), abrir = useAbrirJanela(), lista = caderneta(registros);
  return <Secao titulo="Vacinas" acao="Anotar vacina" aoAgir={() => abrir({ tipo: 'vacina' })} vazio={!lista.length && 'As doses que você tomou, com a data e o lote, para achar quando pedirem.'}>
    <ul className="enf-lista">{lista.map(({ nome, doses, proxima }) => <li key={doses[0].id}>
      <button type="button" className="enf-item" onClick={() => abrir({ tipo: 'vacina', id: doses[0].id })}>
        <span className="enf-icone-tipo" aria-hidden="true"><Syringe size={18} /></span>
        <span><strong>{nome}</strong><small>{[doses[0].dose, data(doses[0].dia), doses[0].onde].filter(Boolean).join(' · ')}</small>{proxima && <small>{proximaFalada(proxima, hoje)}</small>}</span>
      </button>
      {doses.length > 1 && <details><summary>Doses anteriores ({doses.length - 1})</summary><ul className="enf-lista">{doses.slice(1).map(dose => <li key={dose.id}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'vacina', id: dose.id })}>
        <span><strong>{data(dose.dia)}</strong><small>{[dose.dose, dose.onde].filter(Boolean).join(' · ') || 'Sem detalhes'}</small></span></button></li>)}</ul></details>}
    </li>)}</ul>
  </Secao>;
}

export function FormDaVacina({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'vacina' }>; aoSalvar: () => void }) {
  const { registros, hoje } = useEnfermaria(), abrir = useAbrirJanela(), [antiga] = useState(() => vacinasDe(registros).find(dose => dose.id === pedido.id));
  const [vacina, setVacina] = useState(antiga?.vacina ?? pedido.nome ?? ''), [dose, setDose] = useState(antiga?.dose ?? ''), [dia, setDia] = useState(antiga?.dia ?? hoje), [proxima, setProxima] = useState(antiga?.proxima ?? ''), [onde, setOnde] = useState(antiga?.onde ?? ''), [lote, setLote] = useState(antiga?.lote ?? ''), [erro, setErro] = useState('');
  return <form className="enf-form" onSubmit={evento => {
    evento.preventDefault();
    try { loja().guardarVacina({ vacina, dose, dia, proxima, onde, lote }, antiga?.id); } catch (e) { return setErro(e instanceof Error ? e.message : 'Não deu para guardar.'); }
    aoSalvar();
  }}>
    <label className="ds-campo"><span>Vacina</span><input value={vacina} maxLength={80} autoComplete="off" placeholder="Gripe" onChange={e => { setVacina(e.target.value); setErro(''); }} /></label>
    <label className="ds-campo"><span>Dose (opcional)</span><input value={dose} maxLength={40} autoComplete="off" placeholder="2ª dose, reforço, anual" onChange={e => setDose(e.target.value)} /></label>
    <label className="ds-campo"><span>Quando tomou</span><CampoDeData rotulo="Quando tomou" required max={hoje} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></label>
    <label className="ds-campo"><span>Próxima dose (opcional)</span><CampoDeData rotulo="Próxima dose" value={proxima} onChange={valor => { setProxima(valor); setErro(''); }} /></label>
    <label className="ds-campo"><span>Onde (opcional)</span><input value={onde} maxLength={80} autoComplete="off" onChange={e => setOnde(e.target.value)} /></label>
    <label className="ds-campo"><span>Lote (opcional)</span><input value={lote} maxLength={40} autoComplete="off" onChange={e => setLote(e.target.value)} /></label>
    <p className="enf-nota">A próxima dose é a que te disseram: o app não diz quais vacinas tomar.</p>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antiga && <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'vacina', nome: antiga.vacina })}>Tomei outra dose</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({ tipo: 'confirmar', titulo: 'Apagar esta dose?', rotulo: 'Apagar', texto: 'Ela sai da sua lista de vacinas. Não dá para desfazer.', aoConfirmar: () => loja().apagarNotaDaEnfermaria(antiga.id) })}><Trash2 size={16} aria-hidden="true" />Apagar dose</button>
    </div>}
  </form>;
}

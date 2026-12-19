import { useId, useState, type FormEvent } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Trash2 } from 'lucide-react';
import { LIMITE_DA_NOTA_DO_CUIDADO, TIPOS_DE_CUIDADO, nomeDoCuidado, novoIdDeCuidado, registroDeCuidado, ultimoDeCada, type CuidadoDoBaralho as Cuidado, type TipoDeCuidado } from '@/lib/oraculo/cuidado';
import { diaPorExtenso } from './datas';
import { baralhoUsado, nomeDoBaralho, type MeuBaralho } from '@/lib/oraculo/meus-baralhos';

const MOSTRAR = 5;

/**
 * O cuidado do baralho (ADR-014, fase 2): limpeza, consagração e descanso, com data e uma nota curta. Sem lembrete
 * próprio: quem quiser repetir cria um ciclo comum. Não dá pontos.
 */
export function CuidadoDoBaralho({ cuidados, baralhos = [], hoje, aoRegistrar, aoApagar }: { cuidados: readonly Cuidado[]; /** Meus baralhos (fase 4): com eles, o cuidado diz de qual. */ baralhos?: readonly MeuBaralho[]; hoje: string; aoRegistrar: (cuidado: Cuidado) => void; aoApagar: (id: string) => void }) {
  const id = useId();
  const [tipo, setTipo] = useState<TipoDeCuidado>('limpeza'), [dia, setDia] = useState(hoje), [nota, setNota] = useState('');
  const [erro, setErro] = useState(''), [aviso, setAviso] = useState(''), [todos, setTodos] = useState(false);
  const ativos = baralhos.filter(item => !item.guardado);
  const [qual, setQual] = useState(() => ativos[0]?.id ?? ''), escolhido = ativos.find(item => item.id === qual);
  // Com baralhos cadastrados, "o último" é o do baralho escolhido; sem eles, de tudo, como antes.
  const ultimos = ultimoDeCada(ativos.length ? cuidados.filter(item => (item.baralho?.id ?? '') === (escolhido?.id ?? '')) : cuidados), lista = todos ? cuidados : cuidados.slice(0, MOSTRAR);

  const registrar = (event: FormEvent) => {
    event.preventDefault();
    try {
      aoRegistrar(registroDeCuidado({ tipo, dia, nota, ...(escolhido ? { baralho: baralhoUsado(escolhido) } : {}) }, { id: novoIdDeCuidado(), hoje, agora: new Date() }));
      setNota(''); setDia(hoje); setErro(''); setAviso(`Registrado: ${nomeDoCuidado(tipo).toLowerCase()}.`);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para registrar.'); }
  };

  return <section className="orac-cuidado" aria-labelledby={`${id}-titulo`}>
    <div className="ds-secao" data-nivel="2"><h2 id={`${id}-titulo`}>Cuidado do baralho</h2></div>
    <p className="orac-nota">Para quem lê com um baralho físico: anote quando limpou, consagrou ou deixou o baralho descansar. Se quiser um lembrete, crie um ciclo comum.</p>

    {ativos.length > 0 && <label className="orac-campo ds-campo"><span>Baralho</span>
      <Seletor rotulo="Baralho" value={qual} onChange={setQual} opcoes={[...ativos.map(item => ({ valor: item.id, rotulo: item.nome })), { valor: '', rotulo: 'Sem dizer qual' }]} /></label>}
    <dl className="orac-cuidado-ultimos">
      {TIPOS_DE_CUIDADO.map(item => <div key={item.id}>
        <dt>{item.nome}</dt>
        <dd>{ultimos[item.id] ? diaPorExtenso(ultimos[item.id]!.dia, hoje) : 'Ainda não'}</dd>
      </div>)}
    </dl>

    <form onSubmit={registrar} aria-label="Registrar um cuidado">
      <fieldset className="orac-sentidos orac-prazos">
        <legend className="sr-only">Que cuidado</legend>
        {TIPOS_DE_CUIDADO.map(item => <label key={item.id}>
          <input type="radio" name={`${id}-tipo`} checked={tipo === item.id} onChange={() => setTipo(item.id)} />{item.nome}
        </label>)}
      </fieldset>
      <p className="orac-nota">{TIPOS_DE_CUIDADO.find(item => item.id === tipo)!.texto}</p>
      <label className="orac-campo ds-campo"><span>Dia</span>
        <CampoDeData rotulo="Dia" required max={hoje} value={dia} onChange={setDia} /></label>
      <label className="orac-campo ds-campo"><span>Nota (opcional)</span>
        <textarea rows={2} maxLength={LIMITE_DA_NOTA_DO_CUIDADO} value={nota} onChange={event => setNota(event.target.value)} placeholder={tipo === 'descanso' ? 'Até quando, e por quê' : 'Como foi'} /></label>
      {erro && <p className="orac-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Registrar {nomeDoCuidado(tipo).toLowerCase()}</button>
      <p className="sr-only" role="status">{aviso}</p>
    </form>

    {cuidados.length > 0 && <>
      <ul className="orac-cuidado-lista" aria-label="Cuidados registrados">
        {lista.map(item => <li key={item.id}>
          <div>
            <strong>{nomeDoCuidado(item.tipo)}</strong> <span className="orac-nota">{diaPorExtenso(item.dia, hoje)}{item.baralho && ` · ${nomeDoBaralho(item.baralho, baralhos)}`}</span>
            {item.nota && <p className="orac-nota">{item.nota}</p>}
          </div>
          <button type="button" className="ds-elo" onClick={() => aoApagar(item.id)} aria-label={`Apagar ${nomeDoCuidado(item.tipo).toLowerCase()} de ${diaPorExtenso(item.dia, hoje).toLowerCase()}`}><Trash2 size={16} aria-hidden="true" /></button>
        </li>)}
      </ul>
      {cuidados.length > MOSTRAR && <button type="button" className="ds-elo" onClick={() => setTodos(atual => !atual)}>{todos ? 'Mostrar menos' : `Ver todos (${cuidados.length})`}</button>}
    </>}
  </section>;
}

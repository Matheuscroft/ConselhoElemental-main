import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CloudMoon, EyeOff, PencilLine, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { luaDaNoite } from '@/lib/repouso/padroes';
import { DIAS_PARA_TRAS, chaveDoDia, dataDaChave, diasAntes, type RegistroDeSono } from '@/lib/repouso/noites';
import {
  BASE_DO_SONHO, TONS, etiquetasMaisUsadas, filtrarSonhos, marcaDoDia, podeAnotarSonho, sonhosDoDia, tentativaDoDia, todosOsSonhos, type TomDoSonho,
} from '@/lib/repouso/sonhos';

const rotuloDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const dataCurta = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
const nomeDoTom = (tom: TomDoSonho) => TONS.find(([chave]) => chave === tom)?.[1] ?? tom;

/** A aba Sonhos do Repouso: o dia, o convite a anotar (ou a dizer que não lembra) e o diário, com busca e etiquetas. */
export function DiarioDeSonhos({ registros, selecionado, hoje, noCiclo, aoEscolherDia, aoAnotar, aoEditar, aoApagar, aoNaoLembro, aoDesfazerTentativa }: {
  registros: readonly RegistroDeSono[]; selecionado: string; hoje: string; noCiclo: boolean;
  aoEscolherDia: (dia: string) => void; aoAnotar: () => void; aoEditar: (registro: RegistroDeSono) => void; aoApagar: (registro: RegistroDeSono) => void;
  aoNaoLembro: () => void; aoDesfazerTentativa: (registro: RegistroDeSono) => void;
}) {
  const id = useId();
  const [busca, setBusca] = useState(''), [etiqueta, setEtiqueta] = useState<string | null>(null), [tom, setTom] = useState<TomDoSonho | null>(null);
  const [lucido, setLucido] = useState(false), [recorrente, setRecorrente] = useState(false), [projecao, setProjecao] = useState(false);
  const agora = new Date();
  const dias = Array.from({ length: DIAS_PARA_TRAS + 1 }, (_, i) => chaveDoDia(diasAntes(agora, DIAS_PARA_TRAS - i)));
  const doDia = sonhosDoDia(registros, selecionado), tentativa = tentativaDoDia(registros, selecionado), pode = podeAnotarSonho(selecionado, agora);
  const todos = todosOsSonhos(registros), tentativas = registros.filter(item => item.tipo === 'sonho' && item.sonho && !item.sonho.lembrou).length;
  const filtrados = filtrarSonhos(registros, { busca, etiqueta, tom, lucido, recorrente, projecao });
  const filtrando = !!(busca.trim() || etiqueta || tom || lucido || recorrente || projecao);
  const etiquetas = etiquetasMaisUsadas(registros);

  const cartao = (registro: RegistroDeSono) => {
    const dados = registro.sonho!;
    return <li key={registro.id} className="repouso-sonho">
      <div className="repouso-registro-cabeca">
        <CloudMoon size={18} aria-hidden="true" />
        <p><strong>{dataCurta(registro.dia)}</strong>
          <small>{[dados.tom ? nomeDoTom(dados.tom) : '', dados.lucido ? 'lúcido' : '', dados.recorrente ? 'recorrente' : '', dados.projecao ? 'projeção' : '', luaDaNoite(registro, quando => lunarSnapshot(quando).name)].filter(Boolean).join(' · ')}</small></p>
        <button type="button" className="ds-elo" aria-label={`Editar o sonho de ${dataCurta(registro.dia)}`} onClick={() => aoEditar(registro)}><PencilLine size={18} aria-hidden="true" /></button>
        <button type="button" className="ds-elo" aria-label={`Apagar o sonho de ${dataCurta(registro.dia)}`} onClick={() => aoApagar(registro)}><Trash2 size={18} aria-hidden="true" /></button>
      </div>
      <p className="repouso-sonho-texto">{dados.texto}</p>
      {dados.etiquetas.length > 0 && <p className="repouso-fichas">{dados.etiquetas.map(item => <span key={item}>{item}</span>)}</p>}
    </li>;
  };

  return <>
    <section aria-labelledby={`${id}-dia`} className="ds-moldura repouso-palco repouso-sonhos-palco">
      <h2 id={`${id}-dia`} className="ds-titulo-ornado">Sonhos</h2>
      <p className="repouso-sonhos-fala">O sonho é a outra metade da noite. Anote-o ao acordar, antes que escape.</p>
      <ol className="repouso-sonhos-dias" aria-label="Os últimos dias">{dias.map(chave => {
        const marca = marcaDoDia(registros, chave);
        return <li key={chave}><button type="button" aria-pressed={chave === selecionado}
          aria-label={`${rotuloDoDia(chave, hoje)}${marca === 'sonho' ? ', com sonho anotado' : marca === 'tentou' ? ', tentou lembrar' : ', sem anotação'}`} onClick={() => aoEscolherDia(chave)}>
          <small aria-hidden="true">{dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
          <b aria-hidden="true">{dataDaChave(chave).getDate()}</b>
          <i className="repouso-sonhos-marca" data-marca={marca ?? 'nada'} aria-hidden="true">{marca === 'sonho' ? '✦' : marca === 'tentou' ? '○' : ''}</i></button></li>;
      })}</ol>
      <h3 className="repouso-sonhos-dia">{rotuloDoDia(selecionado, hoje)}</h3>
      {doDia.length > 0 && <ul className="repouso-lista">{doDia.map(cartao)}</ul>}
      {doDia.length === 0 && tentativa && <p className="repouso-situacao">Você tentou lembrar. Isso também fica registrado.
        <button type="button" className="ds-elo" onClick={() => aoDesfazerTentativa(tentativa)}>Desfazer</button></p>}
      {doDia.length === 0 && !tentativa && <p className="repouso-situacao">{pode ? 'Sem sonho anotado neste dia.' : `Dá para anotar até ${DIAS_PARA_TRAS} dias atrás.`}</p>}
      {pode && <div className="ds-topo-acoes repouso-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={aoAnotar}><Plus size={16} aria-hidden="true" />{doDia.length ? 'Outro sonho' : 'Anotar o sonho'}</button>
        {doDia.length === 0 && !tentativa && <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoNaoLembro}><EyeOff size={16} aria-hidden="true" />Não lembro</button>}
      </div>}
      {pode && <p className="repouso-dica">Sonho lúcido ou projeção, a viagem astral? Marque o selo ao anotar.</p>}
      <nav className="repouso-dica" aria-label="Entender os sonhos"><Link className="ds-elo" to="/altar?sonhos=">Entender os sonhos, no Altar</Link></nav>
      <p className="repouso-dica">{noCiclo ? `Cada dia com sonho anotado soma +${BASE_DO_SONHO} de Água. “Não lembro” fica registrado, mas não soma.` : 'Fora dos Ciclos: anotar não soma pontos. Dá para ligar nos ajustes.'}</p>
    </section>

    <section aria-labelledby={`${id}-diario`} className="ds-moldura">
      <h2 id={`${id}-diario`} className="ds-titulo-ornado">Diário</h2>
      {todos.length === 0
        ? <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><CloudMoon size={26} /></i>
          <p className="repouso-situacao">Seus sonhos anotados aparecem aqui, com busca e etiquetas.</p></div>
        : <>
          <p className="repouso-dica">{todos.length} {todos.length === 1 ? 'sonho' : 'sonhos'}{tentativas ? ` · ${tentativas} ${tentativas === 1 ? 'dia' : 'dias'} sem lembrar` : ''}</p>
          <label className="repouso-busca"><Search size={16} aria-hidden="true" /><span className="sr-only">Buscar nos sonhos</span>
            <input type="search" value={busca} placeholder="Buscar no texto ou nas etiquetas" onChange={evento => setBusca(evento.target.value)} /></label>
          <div className="repouso-filtros ds-fichas ds-fichas--linha" role="group" aria-label="Filtrar os sonhos">
            {TONS.map(([chave, nome]) => <button key={chave} type="button" aria-pressed={tom === chave} onClick={() => setTom(tom === chave ? null : chave)}>{nome}</button>)}
            <button type="button" aria-pressed={lucido} onClick={() => setLucido(!lucido)}><Sparkles size={14} aria-hidden="true" />Lúcido</button>
            <button type="button" aria-pressed={recorrente} onClick={() => setRecorrente(!recorrente)}>Recorrente</button>
            {(projecao || todos.some(item => item.sonho!.projecao)) && <button type="button" aria-pressed={projecao} onClick={() => setProjecao(!projecao)}>Projeção</button>}
            {etiquetas.map(item => <button key={item.etiqueta} type="button" aria-pressed={etiqueta === item.etiqueta} onClick={() => setEtiqueta(etiqueta === item.etiqueta ? null : item.etiqueta)}>{item.etiqueta} <small>{item.vezes}</small></button>)}
          </div>
          {filtrados.length === 0 ? <p className="repouso-situacao">Nenhum sonho com esse filtro.</p> : <ul className="repouso-lista">{filtrados.map(cartao)}</ul>}
          {filtrando && filtrados.length > 0 && <p className="repouso-dica">{filtrados.length} de {todos.length}</p>}
        </>}
    </section>
  </>;
}

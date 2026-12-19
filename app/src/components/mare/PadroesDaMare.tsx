import { useId, useMemo, useState, type CSSProperties } from 'react';
import { Plus, Waves } from 'lucide-react';
import { AguaDoHumor } from './AguaDoHumor';
import { OndaDaMare } from './OndaDaMare';
import { Abas } from '@/components/ui/Abas';
import { getMoonPhase } from '@/constants';
import { completionDay } from '@/lib/cycles/completion-day';
import { diaDaSemanaMaisAlto, ladosDosMotivos, mareMaisComum, pontosDaMare, variacaoDoPeriodo } from '@/lib/mare/leituras';
import { MINIMO_DE_DIAS, cruzamentos, cruzamentosDeEnergia, emocoesMaisFrequentes, humorPorFaseDaLua, naJanela, quadrantes, type Cruzamento } from '@/lib/mare/padroes';
import { EMOCOES, chaveDoDia, degrauDe, type RegistroMare } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

const JANELAS = [{ dias: 7, nome: '7 dias' }, { dias: 30, nome: '30 dias' }, { dias: 90, nome: '90 dias' }, { dias: 0, nome: 'Tudo' }] as const;
const LADOS = [['desagradavel', 'Desagradável'], ['neutra', 'Neutro'], ['agradavel', 'Agradável']] as const;
const FAIXAS = [['alta', 'Energia alta'], ['media', 'Média'], ['baixa', 'Baixa']] as const;
const DIAS_DA_SEMANA = ['aos domingos', 'às segundas', 'às terças', 'às quartas', 'às quintas', 'às sextas', 'aos sábados'];
const comVirgula = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const vezes = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;
type Secao = 'emocoes' | 'motivos' | 'ligacoes';

/** Com e sem uma atividade: a diferença sai do meio, para a direita quando a maré subiu. */
const Ligacao = ({ item, oQue }: { item: Cruzamento; oQue: string }) => <li>
  <p><strong>{item.nome}</strong><span>{item.diferenca === 0 ? 'sem diferença' : `${oQue} ${comVirgula(Math.abs(item.diferenca))} ${item.diferenca > 0 ? 'acima' : 'abaixo'}`}</span></p>
  <span className="mare-balanca" aria-hidden="true"><i data-lado={item.diferenca >= 0 ? 'cima' : 'baixo'} style={{ inlineSize: `${Math.min(50, Math.abs(item.diferenca) / 3 * 50)}%` }} /></span>
  <small>{item.diasCom} dias com, {item.diasSem} sem</small></li>;

/** Os padrões dos registros: a linha do período, o que mais aparece e o que coincide com o humor. Só leitura, nunca diagnóstico. */
export function PadroesDaMare({ registros, aoAbrir, aoRegistrar }: { registros: readonly RegistroMare[]; aoAbrir: (dia: string) => void; aoRegistrar?: () => void }) {
  const id = useId(), hoje = chaveDoDia(new Date());
  const habits = useAppStore(state => state.habits), historico = useWorkoutStore(state => state.nativeHistory);
  const [janela, setJanela] = useState<number>(30), [secao, setSecao] = useState<Secao>('emocoes'), [destaque, setDestaque] = useState<{ tipo: 'emocoes' | 'motivos'; id: string } | null>(null);
  const lista = useMemo(() => naJanela(registros, new Date(), janela || undefined), [registros, janela]);
  const pontos = useMemo(() => pontosDaMare(lista), [lista]);
  const atividades = useMemo(() => {
    const dosCiclos = (modulo: string) => new Set(habits.filter(habit => habit.sourceModule === modulo).flatMap(habit => habit.completions.map(item => chaveDoDia(completionDay(item)))));
    const treinos = new Set(historico.filter(item => item.status === 'completed' && (item.completedAt ?? item.startedAt)).map(item => chaveDoDia(new Date(item.completedAt ?? item.startedAt))));
    return [
      { id: 'treino', nome: 'Treinar', dias: treinos }, { id: 'hidratacao', nome: 'Bater a meta de água', dias: dosCiclos('modulo_hidratacao') },
      { id: 'botica', nome: `${NOME_DA_BOTICA}: tomar as doses`, dias: dosCiclos('modulo_botica') }, { id: 'leitura', nome: 'Ler', dias: dosCiclos('modulo_leitura') },
    ];
  }, [habits, historico]);
  const cruzados = useMemo(() => cruzamentos(lista, atividades), [lista, atividades]), cruzadosEnergia = useMemo(() => cruzamentosDeEnergia(lista, atividades), [lista, atividades]);
  const quadro = useMemo(() => quadrantes(lista), [lista]), luas = useMemo(() => humorPorFaseDaLua(lista, getMoonPhase), [lista]);
  const emocoes = useMemo(() => emocoesMaisFrequentes(lista, 6), [lista]), motivos = useMemo(() => ladosDosMotivos(lista), [lista]);
  const acesos = useMemo(() => destaque ? new Set(lista.filter(item => item[destaque.tipo].includes(destaque.id)).map(item => item.dia)) : undefined, [lista, destaque]);

  if (registros.length < 1) return <div className="ds-convite">
    <i className="ds-convite-medalhao" aria-hidden="true"><Waves size={26} /></i>
    <h2>A sua maré começa no primeiro registro.</h2><p>Aqui vão aparecer a linha dos dias, o que você mais sente e o que costuma andar junto.</p>
    {aoRegistrar && <button type="button" className="ds-botao" data-tipo="primario" onClick={aoRegistrar}><Plus size={16} aria-hidden="true" />Registrar</button>}</div>;

  const comum = mareMaisComum(pontos), variacao = janela ? variacaoDoPeriodo(registros, new Date(), janela) : null, melhor = diaDaSemanaMaisAlto(pontos);
  const inicio = janela ? chaveDoDia(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - janela + 1, 12)) : pontos[0]?.dia ?? hoje;
  const maior = Math.max(1, ...emocoes.map(item => item.vezes)), maiorMotivo = Math.max(1, ...motivos.map(item => item.vezes));
  const tocar = (tipo: 'emocoes' | 'motivos', qual: string) => setDestaque(atual => atual?.tipo === tipo && atual.id === qual ? null : { tipo, id: qual });

  return <div className="mare-padroes">
    <div className="mare-filtros" role="group" aria-label="Período">{JANELAS.map(item => <button key={item.nome} type="button" aria-pressed={janela === item.dias} onClick={() => setJanela(item.dias)}>{item.nome}</button>)}</div>
    {pontos.length === 0 ? <p className="mare-dica">Nenhum registro neste período.</p> : <>
      <section className="ds-moldura mare-moldura" aria-labelledby={`${id}-linha`}>
      <h2 id={`${id}-linha`} className="ds-titulo-ornado">A linha dos dias</h2>
      <div className="mare-manchete">
        {comum !== null && <p>{pontos.length < MINIMO_DE_DIAS ? `${pontos.length} ${pontos.length === 1 ? 'dia registrado' : 'dias registrados'}. ` : ''}Maré mais comum: <strong>{degrauDe(comum).nome.toLowerCase()}</strong>.</p>}
        {(variacao !== null && variacao !== 0 || melhor) && <p className="mare-dica">{variacao !== null && variacao !== 0 && `${Math.abs(variacao) < 1 ? 'Um pouco' : 'Bem'} ${variacao > 0 ? 'acima' : 'abaixo'} dos ${janela} dias anteriores. `}{melhor && `Costuma subir ${DIAS_DA_SEMANA[melhor.dia]}.`}</p>}
      </div>
      <OndaDaMare pontos={pontos} inicio={inicio} fim={hoje} destaque={acesos} aoAbrir={aoAbrir} />
      </section>

      <section className="ds-moldura mare-moldura" aria-labelledby={`${id}-olhar`}>
      <h2 id={`${id}-olhar`} className="ds-titulo-ornado">O que olhar</h2>
      <Abas base={id} rotulo="O que olhar" ativa={secao} aoMudar={nova => { setSecao(nova); setDestaque(null); }} abas={[{ id: 'emocoes', rotulo: 'Emoções' }, { id: 'motivos', rotulo: 'Motivos' }, { id: 'ligacoes', rotulo: 'Ligações' }]} />
      <div role="tabpanel" aria-labelledby={`${id}-aba-${secao}`} className="mare-secao">
        {secao === 'emocoes' && (emocoes.length === 0 ? <p className="mare-dica">Nenhuma emoção marcada no período.</p> : <>
          <p className="mare-legenda"><span data-lado="agradavel">agradáveis</span><span data-lado="neutra">neutras</span><span data-lado="desagradavel">desagradáveis</span></p>
          <ul className="mare-barras">{emocoes.map(item => <li key={item.id}><button type="button" aria-pressed={destaque?.tipo === 'emocoes' && destaque.id === item.id} onClick={() => tocar('emocoes', item.id)}>
            <strong>{item.nome}</strong><small>{vezes(item.vezes)}</small><span aria-hidden="true"><i data-lado={EMOCOES.find(e => e.id === item.id)?.regiao} style={{ inlineSize: `${item.vezes / maior * 100}%` }} /></span></button></li>)}</ul></>)}
        {secao === 'motivos' && (motivos.length === 0 ? <p className="mare-dica">Nenhum motivo marcado no período.</p> : <>
          <p className="mare-legenda"><span data-lado="agradavel">em marés agradáveis</span><span data-lado="neutra">neutras</span><span data-lado="desagradavel">desagradáveis</span></p>
          <ul className="mare-barras">{motivos.map(item => <li key={item.id}><button type="button" aria-pressed={destaque?.tipo === 'motivos' && destaque.id === item.id} onClick={() => tocar('motivos', item.id)}
            aria-label={`${item.nome}: ${vezes(item.vezes)}, ${item.agradavel} em marés agradáveis, ${item.neutra} em neutras, ${item.desagradavel} em desagradáveis`}>
            <strong>{item.nome}</strong><small>{vezes(item.vezes)}</small><span aria-hidden="true">{(['agradavel', 'neutra', 'desagradavel'] as const).map(lado => item[lado] > 0 && <i key={lado} data-lado={lado} style={{ inlineSize: `${item[lado] / maiorMotivo * 100}%` }} />)}</span></button></li>)}</ul></>)}
        {secao !== 'ligacoes' && (secao === 'emocoes' ? emocoes : motivos).length > 0 && <p className="mare-dica">Toque num nome para acender os dias dele na linha.</p>}
        {secao === 'ligacoes' && <>
          <h3>Nos dias em que você…</h3>
          {cruzados.length === 0 ? <p className="mare-dica">Aparece com {MINIMO_DE_DIAS} dias com e {MINIMO_DE_DIAS} sem a mesma atividade: treino, água, {NOME_DA_BOTICA} ou leitura.</p>
            : <ul className="mare-ligacoes">{cruzados.map(item => <Ligacao key={item.id} item={item} oQue="maré" />)}</ul>}
          {cruzadosEnergia.length > 0 && <><h3>E a energia</h3><ul className="mare-ligacoes">{cruzadosEnergia.map(item => <Ligacao key={item.id} item={item} oQue="energia" />)}</ul></>}
          {cruzados.length > 0 && <p className="mare-dica">Andar junto não é causa: isto só mostra o que coincidiu nos seus registros.</p>}
          <h3>Humor e energia</h3>
          {quadro === null ? <p className="mare-dica">Aparece depois de {MINIMO_DE_DIAS} registros com a energia informada.</p>
            : <table className="mare-quadro"><thead><tr><td />{LADOS.map(([lado, nome]) => <th key={lado} scope="col">{nome}</th>)}</tr></thead>
              <tbody>{FAIXAS.map(([faixa, nome]) => <tr key={faixa}><th scope="row">{nome}</th>{LADOS.map(([lado]) => { const n = quadro.porLado[lado][faixa]; return <td key={lado} data-lado={lado} data-zero={n === 0 ? '' : undefined} style={{ '--quanto': n / quadro.total } as CSSProperties}>{n}</td>; })}</tr>)}</tbody></table>}
          <h3>Curiosidade: a Lua</h3>
          {luas.length === 0 ? <p className="mare-dica">Precisa de pelo menos {MINIMO_DE_DIAS} dias em uma mesma fase.</p>
            : <ul className="mare-luas">{luas.map(item => <li key={item.nome}><AguaDoHumor valor={Math.round(item.media)} tamanho={40} titulo="" /><span><strong>{item.icone} {item.nome}</strong><small>{item.dias} dias, em média {degrauDe(Math.round(item.media)).nome.toLowerCase()}</small></span></li>)}</ul>}
        </>}
      </div>
      </section>
      <p className="mare-dica mare-rodape">São observações dos seus próprios registros, não avaliações.</p></>}
  </div>;
}

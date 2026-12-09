import { useId, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MODALIDADES, NATUREZAS, VINCULOS, minutosDosTurnos, type EntradaOficio, type Natureza, type Oficio, type Turno, type Vinculo, type Modalidade, versaoEm, chaveDoDia } from '@/lib/oficio/jornada';
import { CATALOGO, buscarProfissoes, profissaoDo, regimeSugeridoPor } from '@/lib/oficio/catalogo';
import { PONTOS_POR_HORA } from '@/lib/oficio/pontos';
import { EFFORT_MULTIPLIERS } from '@/constants/effort';
import '@/pages/oficio.css';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ESFORCOS = ['Automático', 'Leve', 'Moderado', 'Forte', 'Muito forte'];
const ATALHOS: { nome: string; turno: Turno }[] = [
  { nome: 'Manhã', turno: { inicio: '08:00', fim: '12:00' } }, { nome: 'Tarde', turno: { inicio: '13:00', fim: '18:00' } },
  { nome: 'Noite', turno: { inicio: '19:00', fim: '23:00' } }, { nome: 'Madrugada', turno: { inicio: '00:00', fim: '06:00' } },
];
const vazia = (): Turno[][] => Array.from({ length: 7 }, () => []);
const horasDe = (turnos: readonly Turno[][]) => turnos.reduce((soma, dia) => soma + minutosDosTurnos(dia), 0) / 60;

const doOficio = (oficio: Oficio): EntradaOficio => {
  const versao = versaoEm(oficio, chaveDoDia(new Date())) ?? oficio.versoes.at(-1)!;
  return { vinculo: oficio.vinculo, profissao: oficio.profissao, cargo: oficio.cargo, empresa: oficio.empresa, ramo: oficio.ramo, modalidade: oficio.modalidade,
    diasPresenciais: oficio.diasPresenciais, naturezas: oficio.naturezas, entrada: oficio.entrada, encerramento: oficio.encerramento, semana: versao.semana, esforco: versao.esforco };
};

/**
 * O cadastro do ofício (ADR-008): vínculo, profissão (catálogo ou texto livre), empresa e ramo, modalidade, naturezas (1 ou 2),
 * esforço, datas e a semana com turnos livres por dia. Mudar horário ou esforço vale daqui para a frente.
 */
export function CadastroDoOficio({ editando, aoSalvar, aoCancelar }: { editando?: Oficio; aoSalvar: (entrada: EntradaOficio) => void; aoCancelar: () => void }) {
  const id = useId();
  const inicial = editando ? doOficio(editando) : null;
  const [vinculo, setVinculo] = useState<Vinculo>(inicial?.vinculo ?? 'clt');
  const [profissao, setProfissao] = useState(inicial?.profissao.texto ?? ''), [catalogoId, setCatalogoId] = useState(inicial?.profissao.catalogoId);
  const [cargo, setCargo] = useState(inicial?.cargo ?? ''), [empresa, setEmpresa] = useState(inicial?.empresa ?? ''), [ramo, setRamo] = useState(inicial?.ramo ?? '');
  const [modalidade, setModalidade] = useState<Modalidade>(inicial?.modalidade ?? 'presencial'), [presenciais, setPresenciais] = useState<number[]>(inicial?.diasPresenciais ?? []);
  const [naturezas, setNaturezas] = useState<Natureza[]>(inicial?.naturezas ?? []), [esforco, setEsforco] = useState<number>(inicial?.esforco ?? 2);
  const [entrada, setEntrada] = useState(inicial?.entrada ?? ''), [encerramento, setEncerramento] = useState(inicial?.encerramento ?? '');
  const [semana, setSemana] = useState<Turno[][]>(inicial?.semana ?? vazia()), [erro, setErro] = useState('');
  const sugestoes = !catalogoId && profissao.trim().length > 1 ? buscarProfissoes(profissao).slice(0, 6) : [];
  const regime = regimeSugeridoPor(vinculo, profissaoDo(catalogoId));

  const escolherProfissao = (item: (typeof CATALOGO)[number]) => {
    setProfissao(item.nome); setCatalogoId(item.id);
    if (!naturezas.length) setNaturezas(item.naturezas.slice(0, 2));
    if (!editando) setEsforco(item.esforco);
  };
  const alternarNatureza = (natureza: Natureza) => setNaturezas(atual => atual.includes(natureza) ? atual.filter(item => item !== natureza) : atual.length >= 2 ? [atual[1], natureza] : [...atual, natureza]);
  const mexer = (dia: number, ajuste: (turnos: Turno[]) => Turno[]) => setSemana(atual => atual.map((turnos, indice) => indice === dia ? ajuste(turnos) : turnos));
  const copiarParaUteis = () => setSemana(atual => atual.map((turnos, dia) => dia >= 1 && dia <= 5 ? atual[1].map(turno => ({ ...turno })) : turnos));

  const salvar = () => {
    try {
      setErro('');
      aoSalvar({ vinculo, profissao: { ...(catalogoId ? { catalogoId } : {}), texto: profissao }, cargo, empresa, ramo, modalidade, diasPresenciais: presenciais, naturezas,
        entrada: entrada || null, encerramento: encerramento || null, semana, esforco });
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  return <form className="oficio-form" onSubmit={evento => { evento.preventDefault(); salvar(); }} aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`}>{editando ? 'Editar o ofício' : 'Cadastrar o ofício'}</h2>
    {editando && <p className="oficio-dica">Mudar o horário ou o esforço vale daqui para a frente. O que já foi registrado não muda.</p>}

    <label>Vínculo
      <select value={vinculo} onChange={evento => setVinculo(evento.target.value as Vinculo)}>{VINCULOS.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label>

    <label>Profissão
      <input value={profissao} maxLength={80} onChange={evento => { setProfissao(evento.target.value); setCatalogoId(undefined); }} placeholder="Busque no catálogo ou escreva a sua" aria-describedby={`${id}-sugestoes`} /></label>
    <ul id={`${id}-sugestoes`} className="oficio-sugestoes" aria-label="Sugestões de profissão">
      {sugestoes.map(item => <li key={item.id}><button type="button" className="ds-elo" onClick={() => escolherProfissao(item)}>{item.nome}</button></li>)}
    </ul>
    <label>Cargo (opcional)<input value={cargo} maxLength={80} onChange={evento => setCargo(evento.target.value)} /></label>
    <div className="oficio-par">
      <label>Empresa (opcional)<input value={empresa} maxLength={80} onChange={evento => setEmpresa(evento.target.value)} /></label>
      <label>Ramo ou setor (opcional)<input value={ramo} maxLength={80} onChange={evento => setRamo(evento.target.value)} /></label>
    </div>

    <label>Modalidade
      <select value={modalidade} onChange={evento => setModalidade(evento.target.value as Modalidade)}>{MODALIDADES.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label>
    {modalidade === 'hibrido' && <fieldset className="oficio-dias"><legend>Dias presenciais</legend>
      {DIAS.map((nome, dia) => <label key={nome} className="oficio-marca"><input type="checkbox" checked={presenciais.includes(dia)} onChange={() => setPresenciais(atual => atual.includes(dia) ? atual.filter(item => item !== dia) : [...atual, dia])} />{nome.slice(0, 3)}</label>)}
    </fieldset>}

    <fieldset className="oficio-dias"><legend>Natureza do trabalho (uma ou duas)</legend>
      {NATUREZAS.map(natureza => <button key={natureza.id} type="button" className="ds-elo" aria-pressed={naturezas.includes(natureza.id)} onClick={() => alternarNatureza(natureza.id)}>{natureza.nome}</button>)}
      <small className="oficio-dica">A natureza só divide os pontos entre as áreas (70/30 com uma, 60/25/15 com duas). Não soma pontos.</small>
    </fieldset>

    <fieldset className="oficio-dias"><legend>Esforço do ofício</legend>
      {ESFORCOS.map((nome, indice) => <button key={nome} type="button" className="ds-elo" aria-pressed={esforco === indice + 1} onClick={() => setEsforco(indice + 1)}>
        {nome}<small> · {Math.round(PONTOS_POR_HORA * EFFORT_MULTIPLIERS[indice + 1] * 10) / 10} pts/h</small></button>)}
      <small className="oficio-dica">O catálogo sugere, você muda. Vale a partir de agora e não se escolhe a cada dia.</small>
    </fieldset>

    <div className="oficio-par">
      <label>Data de entrada (opcional)<input type="date" value={entrada} onChange={evento => setEntrada(evento.target.value)} /></label>
      {editando && <label>Encerramento (saí desta empresa)<input type="date" value={encerramento} onChange={evento => setEncerramento(evento.target.value)} /></label>}
    </div>
    <p className="oficio-dica">A data de entrada só serve para mostrar o tempo de casa. Os pontos contam a partir do cadastro, nunca para trás.</p>

    <section aria-labelledby={`${id}-semana`} className="oficio-semana">
      <h3 id={`${id}-semana`}>Semana de trabalho</h3>
      {regime !== 'fixo' && <p className="oficio-dica">Para esse tipo de ofício, o regime de escala ou flexível chega em uma próxima etapa. Por enquanto, descreva a semana mais comum e use exceções e o ponto.</p>}
      {DIAS.map((nome, dia) => <div key={nome} className="oficio-dia-linha">
        <strong>{nome}</strong>
        <div className="oficio-turnos">
          {semana[dia].length === 0 && <span className="oficio-dica">Folga</span>}
          {semana[dia].map((turno, indice) => <span key={indice} className="oficio-turno">
            <input type="time" aria-label={`${nome}, turno ${indice + 1}, entrada`} value={turno.inicio} onChange={evento => mexer(dia, turnos => turnos.map((item, i) => i === indice ? { ...item, inicio: evento.target.value } : item))} />
            <span aria-hidden="true">–</span>
            <input type="time" aria-label={`${nome}, turno ${indice + 1}, saída`} value={turno.fim} onChange={evento => mexer(dia, turnos => turnos.map((item, i) => i === indice ? { ...item, fim: evento.target.value } : item))} />
            <button type="button" className="ds-elo" aria-label={`Remover o turno ${indice + 1} de ${nome}`} onClick={() => mexer(dia, turnos => turnos.filter((_, i) => i !== indice))}><Trash2 size={14} aria-hidden="true" /></button>
          </span>)}
          <button type="button" className="ds-elo" onClick={() => mexer(dia, turnos => [...turnos, { inicio: '09:00', fim: '18:00' }])}><Plus size={14} aria-hidden="true" />Turno</button>
        </div>
        <div className="oficio-atalhos" role="group" aria-label={`Atalhos de ${nome}`}>
          {ATALHOS.map(atalho => <button key={atalho.nome} type="button" className="ds-elo" onClick={() => mexer(dia, turnos => [...turnos, { ...atalho.turno }])}>{atalho.nome}</button>)}
        </div>
      </div>)}
      <div className="oficio-acoes">
        <button type="button" className="ds-elo" onClick={copiarParaUteis}>Copiar a segunda para segunda–sexta</button>
        <span className="oficio-dica" role="status">{Math.round(horasDe(semana) * 10) / 10} h por semana</span>
      </div>
    </section>

    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
    <div className="oficio-acoes">
      <button type="submit" className="ds-botao">{editando ? 'Salvar' : 'Cadastrar'}</button>
      <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>
    </div>
  </form>;
}

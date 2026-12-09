import { useEffect, useId, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MODALIDADES, NATUREZAS, REGIMES, VINCULOS, minutosDosTurnos, paraEntrada, type EntradaOficio, type Natureza, type Oficio, type Regime, type Turno, type Vinculo, type Modalidade, versaoEm, chaveDoDia } from '@/lib/oficio/jornada';
import { CATALOGO, buscarProfissoes, profissaoDo, regimeSugeridoPor } from '@/lib/oficio/catalogo';
import { PONTOS_POR_HORA } from '@/lib/oficio/pontos';
import { buscarMunicipios, type Municipio } from '@/lib/oficio/feriados-locais';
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

const doOficio = (oficio: Oficio): EntradaOficio => paraEntrada(oficio, versaoEm(oficio, chaveDoDia(new Date())) ?? oficio.versoes.at(-1)!);

const ESCALAS: { nome: string; ciclo: Turno[][] }[] = [
  { nome: '12x36', ciclo: [[{ inicio: '07:00', fim: '19:00' }], []] },
  { nome: '24x48', ciclo: [[{ inicio: '07:00', fim: '07:00' }], [], []] },
  { nome: '24x72', ciclo: [[{ inicio: '07:00', fim: '07:00' }], [], [], []] },
  { nome: '6x1', ciclo: [[{ inicio: '08:00', fim: '14:00' }], [{ inicio: '08:00', fim: '14:00' }], [{ inicio: '08:00', fim: '14:00' }], [{ inicio: '08:00', fim: '14:00' }], [{ inicio: '08:00', fim: '14:00' }], [{ inicio: '08:00', fim: '14:00' }], []] },
];
const hojeChave = () => chaveDoDia(new Date());

/** Uma lista de dias com turnos livres em cada um (a semana, a escala ou uma semana do revezamento). */
function EditorDeDias({ dias, rotulos, aoMudar, copiar }: { dias: Turno[][]; rotulos: string[]; aoMudar: (dias: Turno[][]) => void; copiar?: boolean }) {
  const mexer = (dia: number, ajuste: (turnos: Turno[]) => Turno[]) => aoMudar(dias.map((turnos, indice) => indice === dia ? ajuste(turnos) : turnos));
  return <>
    {rotulos.map((nome, dia) => <div key={`${nome}-${dia}`} className="oficio-dia-linha">
      <strong>{nome}</strong>
      <div className="oficio-turnos">
        {(dias[dia] ?? []).length === 0 && <span className="oficio-dica">Folga</span>}
        {(dias[dia] ?? []).map((turno, indice) => <span key={indice} className="oficio-turno">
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
    {copiar && <div className="oficio-acoes"><button type="button" className="ds-elo" onClick={() => aoMudar(dias.map((turnos, dia) => dia >= 1 && dia <= 5 ? dias[1].map(turno => ({ ...turno })) : turnos))}>Copiar a segunda para segunda–sexta</button></div>}
  </>;
}

/**
 * O cadastro do ofício (ADR-008): vínculo, profissão (catálogo ou texto livre), empresa e ramo, modalidade, naturezas (1 ou 2),
 * esforço, datas e a semana com turnos livres por dia. Mudar horário ou esforço vale daqui para a frente.
 */
export function CadastroDoOficio({ editando, aoSalvar, aoCancelar }: { editando?: Oficio; aoSalvar: (entrada: EntradaOficio, valeDesde: string) => void; aoCancelar: () => void }) {
  const id = useId();
  const inicial = editando ? doOficio(editando) : null;
  const [vinculo, setVinculo] = useState<Vinculo>(inicial?.vinculo ?? 'clt');
  const [profissao, setProfissao] = useState(inicial?.profissao.texto ?? ''), [catalogoId, setCatalogoId] = useState(inicial?.profissao.catalogoId);
  const [cargo, setCargo] = useState(inicial?.cargo ?? ''), [empresa, setEmpresa] = useState(inicial?.empresa ?? ''), [ramo, setRamo] = useState(inicial?.ramo ?? ''), [confra, setConfra] = useState(inicial?.confra ?? '');
  const [modalidade, setModalidade] = useState<Modalidade>(inicial?.modalidade ?? 'presencial'), [presenciais, setPresenciais] = useState<number[]>(inicial?.diasPresenciais ?? []);
  const [naturezas, setNaturezas] = useState<Natureza[]>(inicial?.naturezas ?? []), [esforco, setEsforco] = useState<number>(inicial?.esforco ?? 2);
  const [entrada, setEntrada] = useState(inicial?.entrada ?? ''), [encerramento, setEncerramento] = useState(inicial?.encerramento ?? '');
  const [semana, setSemana] = useState<Turno[][]>(inicial?.semana ?? vazia()), [erro, setErro] = useState('');
  const [cidade, setCidade] = useState<Municipio | null>(inicial?.cidade ? { ibge: inicial.cidade.ibge, nome: inicial.cidade.nome, uf: inicial.cidade.uf } : null);
  const [cidadeTexto, setCidadeTexto] = useState(inicial?.cidade ? `${inicial.cidade.nome} (${inicial.cidade.uf})` : ''), [cidades, setCidades] = useState<Municipio[]>([]), [cidadeAviso, setCidadeAviso] = useState('');
  useEffect(() => {
    let ativo = true;
    if (cidade || cidadeTexto.trim().length < 2) { setCidades([]); setCidadeAviso(''); return; }
    setCidadeAviso('Procurando…');
    buscarMunicipios(cidadeTexto).then(lista => { if (ativo) { setCidades(lista); setCidadeAviso(lista.length ? '' : 'Nenhuma cidade com esse nome na lista. Confira a escrita ou deixe o campo vazio.'); } })
      .catch(() => { if (ativo) { setCidades([]); setCidadeAviso('Não consegui carregar a lista de cidades agora. Você pode salvar o ofício sem a cidade e informá-la depois.'); } });
    return () => { ativo = false; };
  }, [cidadeTexto, cidade]);
  const [regime, setRegime] = useState<Regime>(inicial?.regime ?? 'semanal');
  const [ancora, setAncora] = useState(inicial?.ancora ?? hojeChave()), [ciclo, setCiclo] = useState<Turno[][]>(inicial?.ciclo ?? ESCALAS[0].ciclo);
  const [semanas, setSemanas] = useState<Turno[][][]>(inicial?.semanas ?? [vazia(), vazia()]);
  const [metaHoras, setMetaHoras] = useState(String((inicial?.metaSemanalMinutos ?? 20 * 60) / 60)), [valeDesde, setValeDesde] = useState(hojeChave());
  const sugestoes = !catalogoId && profissao.trim().length > 1 ? buscarProfissoes(profissao).slice(0, 6) : [];
  const sugerido = regimeSugeridoPor(vinculo, profissaoDo(catalogoId));

  const escolherProfissao = (item: (typeof CATALOGO)[number]) => {
    setProfissao(item.nome); setCatalogoId(item.id);
    if (!naturezas.length) setNaturezas(item.naturezas.slice(0, 2));
    if (!editando) setEsforco(item.esforco);
  };
  const alternarNatureza = (natureza: Natureza) => setNaturezas(atual => atual.includes(natureza) ? atual.filter(item => item !== natureza) : atual.length >= 2 ? [atual[1], natureza] : [...atual, natureza]);

  const salvar = async () => {
    try {
      setErro('');
      let escolhida = cidade;
      if (cidadeTexto.trim() && !escolhida) {
        // Escreveu o nome sem tocar na sugestão: se só uma cidade bate, é ela; se a lista não carrega, o ofício salva sem cidade.
        const achadas = await buscarMunicipios(cidadeTexto).catch(() => null);
        if (achadas === null) escolhida = null;
        else if (achadas.length === 1) escolhida = achadas[0];
        else throw new Error(achadas.length ? 'Há mais de uma cidade com esse nome: toque na certa, com o estado, nas sugestões.' : 'Cidade não encontrada. Confira a escrita ou apague o campo.');
      }
      aoSalvar({ vinculo, cidade: escolhida, confra: confra || null, profissao: { ...(catalogoId ? { catalogoId } : {}), texto: profissao }, cargo, empresa, ramo, modalidade, diasPresenciais: presenciais, naturezas,
        entrada: entrada || null, encerramento: encerramento || null, semana, esforco,
        regime, ancora, ciclo, semanas, metaSemanalMinutos: Math.round(Number(metaHoras.replace(',', '.')) * 60) }, valeDesde);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  return <form className="oficio-form" onSubmit={evento => { evento.preventDefault(); void salvar(); }} aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`}>{editando ? 'Editar o ofício' : 'Cadastrar o ofício'}</h2>
    {editando && <p className="oficio-dica">Mudar a jornada ou o esforço vale daqui para a frente. O que já foi registrado não muda.</p>}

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

    <label>Dia da confraternização da empresa (opcional)<input type="date" value={confra} onChange={evento => setConfra(evento.target.value)} /></label>
    <p className="oficio-dica">Só um lembrete. Quando a empresa marcar outra data, é só trocar aqui.</p>
    <label>Cidade onde você trabalha (opcional)
      <input value={cidadeTexto} onChange={evento => { setCidadeTexto(evento.target.value); setCidade(null); }} placeholder="Comece a escrever o nome da cidade" aria-describedby={`${id}-cidades`} autoComplete="off" /></label>
    {cidadeAviso && <p className="oficio-dica" role="status">{cidadeAviso}</p>}
    <ul id={`${id}-cidades`} className="oficio-sugestoes" aria-label="Sugestões de cidade">
      {cidades.map(item => <li key={item.ibge}><button type="button" className="ds-elo" onClick={() => { setCidade(item); setCidadeTexto(`${item.nome} (${item.uf})`); setCidades([]); }}>{item.nome} ({item.uf})</button></li>)}
    </ul>
    <p className="oficio-dica">Serve para os feriados do seu estado e da sua cidade. A lista é do próprio app: ninguém é consultado com a sua cidade. A base é incompleta, então você sempre pode cadastrar um feriado à mão.</p>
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
      <h3 id={`${id}-semana`}>Jornada</h3>
      <label>Regime
        <select value={regime} onChange={evento => setRegime(evento.target.value as Regime)}>{REGIMES.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label>
      {sugerido !== 'fixo' && sugerido !== regime && <p className="oficio-dica">Para esse tipo de ofício, o mais comum é {sugerido === 'flexivel' ? 'o regime flexível' : 'a escala'}. Escolha o que for o seu.</p>}

      {regime === 'semanal' && <>
        <EditorDeDias dias={semana} rotulos={DIAS} aoMudar={setSemana} copiar />
        <p className="oficio-dica" role="status">{Math.round(horasDe(semana) * 10) / 10} h por semana</p></>}

      {regime === 'escala' && <>
        <p className="oficio-dica">A escala é uma sequência de dias que se repete. Dia sem turno é folga. Um turno de 24 h começa e termina na mesma hora.</p>
        <div className="oficio-atalhos" role="group" aria-label="Escalas comuns">
          {ESCALAS.map(item => <button key={item.nome} type="button" className="ds-elo" onClick={() => setCiclo(item.ciclo.map(dia => dia.map(turno => ({ ...turno }))))}>{item.nome}</button>)}
        </div>
        <label>A escala começa em<input type="date" value={ancora} onChange={evento => setAncora(evento.target.value)} /></label>
        <p className="oficio-dica">O dia 1 da sequência cai nesta data. Se o seu primeiro plantão foi outro dia, use a data dele.</p>
        <EditorDeDias dias={ciclo} rotulos={ciclo.map((_, dia) => `Dia ${dia + 1}`)} aoMudar={setCiclo} />
        <div className="oficio-acoes">
          <button type="button" className="ds-elo" disabled={ciclo.length >= 98} onClick={() => setCiclo(atual => [...atual, []])}><Plus size={14} aria-hidden="true" />Dia na sequência</button>
          <button type="button" className="ds-elo" disabled={ciclo.length <= 1} onClick={() => setCiclo(atual => atual.slice(0, -1))}>Tirar o último dia</button>
        </div></>}

      {regime === 'revezamento' && <>
        <p className="oficio-dica">Semanas-tipo que se alternam, uma depois da outra. A primeira começa na segunda-feira da data abaixo.</p>
        <label>O revezamento começa em<input type="date" value={ancora} onChange={evento => setAncora(evento.target.value)} /></label>
        {semanas.map((dias, indice) => <fieldset key={indice} className="oficio-semana-tipo"><legend>Semana {indice + 1}</legend>
          <EditorDeDias dias={dias} rotulos={DIAS} aoMudar={novo => setSemanas(atual => atual.map((item, i) => i === indice ? novo : item))} copiar /></fieldset>)}
        <div className="oficio-acoes">
          <button type="button" className="ds-elo" disabled={semanas.length >= 8} onClick={() => setSemanas(atual => [...atual, vazia()])}><Plus size={14} aria-hidden="true" />Semana no revezamento</button>
          <button type="button" className="ds-elo" disabled={semanas.length <= 2} onClick={() => setSemanas(atual => atual.slice(0, -1))}>Tirar a última semana</button>
        </div></>}

      {regime === 'flexivel' && <>
        <label>Meta de horas por semana<input type="number" min={1} max={168} step={0.5} value={metaHoras} onChange={evento => setMetaHoras(evento.target.value)} /></label>
        <p className="oficio-dica">Sem horário fixo: você bate o ponto quando trabalha e o dia vale o que foi registrado. A meta serve só para o saldo da semana. O ciclo aparece nos Ciclos nos dias em que houver trabalho registrado.</p></>}

      {editando && <label>Vale a partir de<input type="date" value={valeDesde} min={hojeChave()} onChange={evento => setValeDesde(evento.target.value)} /></label>}
      {editando && <p className="oficio-dica">Mudou a jornada ou o esforço? Vale desta data em diante (hoje ou um dia futuro, como uma troca de horário já combinada). O passado não muda.</p>}
    </section>

    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
    <div className="oficio-acoes">
      <button type="submit" className="ds-botao">{editando ? 'Salvar' : 'Cadastrar'}</button>
      <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>
    </div>
  </form>;
}

import { useMemo, useState } from 'react';
import { Award, BookOpenCheck, GraduationCap, Languages, MonitorPlay, School, Sparkles, Target, Wrench, Minus, Plus, type LucideIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { DIVISOES, PERIODOS_DO_TIPO, lerMatriz, pluralDaDivisao, titulosSugeridos, totalDaMatriz, type Grau } from '@/lib/liceu/estrutura';
import { MODALIDADES, TIPOS, tipoDe, type Modalidade, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { tentar } from './comum';
import { CampoDeTitulo, Fichas } from './Titulo';
import '@/pages/liceu.css';

export const ICONES_DO_TIPO: Record<TipoDeCurso, LucideIcon> = {
  escola: School, tecnico: Wrench, graduacao: GraduationCap, especializacao: Award, mestrado: BookOpenCheck,
  livre: Sparkles, video: MonitorPlay, idiomas: Languages, preparatorio: Target,
};
const EXEMPLOS: Record<TipoDeCurso, string> = {
  escola: 'Ensino médio', tecnico: 'Técnico em Enfermagem', graduacao: 'Geografia', especializacao: 'Gestão de projetos', mestrado: 'Mestrado em Educação',
  livre: 'Fotografia', video: 'Excel do zero', idiomas: 'Inglês', preparatorio: 'ENEM 2027',
};
const SITUACOES: { id: SituacaoDoCurso; nome: string }[] = [
  { id: 'cursando', nome: 'Estou fazendo' }, { id: 'concluido', nome: 'Já concluí' }, { id: 'pretendo', nome: 'Quero fazer' },
  { id: 'trancado', nome: 'Tranquei' }, { id: 'interrompido', nome: 'Parei' },
];

type Passo = 'tipo' | 'sobre' | 'titulo' | 'estrutura' | 'disciplinas';
const NOMES_DOS_PASSOS: Record<Passo, string> = { tipo: 'Tipo', sobre: 'O curso', titulo: 'Título', estrutura: 'Estrutura', disciplinas: 'Disciplinas' };

/** O cadastro de um curso em passos: tipo, o curso, o título e, quando ele tem períodos, a estrutura e as disciplinas. */
export function NovoCurso({ aberta, inicial, aoFechar, aoSalvar }: {
  aberta: boolean; inicial?: { tipo?: TipoDeCurso; situacao?: SituacaoDoCurso }; aoFechar: () => void; aoSalvar: (id: string) => void;
}) {
  return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-passos-janela ds-folha">
      {aberta && <Passos inicial={inicial} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

function Passos({ inicial, aoSalvar }: { inicial?: { tipo?: TipoDeCurso; situacao?: SituacaoDoCurso }; aoSalvar: (id: string) => void }) {
  const [tipo, setTipo] = useState<TipoDeCurso | undefined>(inicial?.tipo);
  const [situacao, setSituacao] = useState<SituacaoDoCurso>(inicial?.situacao ?? 'cursando');
  const [nome, setNome] = useState(''), [instituicao, setInstituicao] = useState(''), [modalidade, setModalidade] = useState<Modalidade>('presencial');
  const [conclusao, setConclusao] = useState(''), [inicio, setInicio] = useState(''), [previsao, setPrevisao] = useState('');
  const [grau, setGrau] = useState<Grau | undefined>(), [titulo, setTitulo] = useState('');
  const [divisao, setDivisao] = useState(''), [total, setTotal] = useState(0), [atual, setAtual] = useState(1);
  const [inicioDoAtual, setInicioDoAtual] = useState(''), [fimDoAtual, setFimDoAtual] = useState('');
  const [matriz, setMatriz] = useState(''), [erro, setErro] = useState('');
  const [passo, setPasso] = useState<Passo>(inicial?.tipo ? 'sobre' : 'tipo');

  const info = tipo ? tipoDe(tipo) : undefined;
  const passos: Passo[] = ['tipo', 'sobre', 'titulo', ...(info?.periodo ? ['estrutura', 'disciplinas'] as Passo[] : [])];
  const indice = passos.indexOf(passo), ultimo = indice === passos.length - 1;
  const nomeDaDivisao = divisao || info?.periodo || 'Semestre';
  const quantos = total || (tipo && PERIODOS_DO_TIPO[tipo]) || 4;
  const lida = useMemo(() => matriz.trim() ? lerMatriz(matriz) : null, [matriz]);
  const comPeriodoAtual = situacao !== 'concluido' && situacao !== 'pretendo';

  const escolherTipo = (novo: TipoDeCurso) => { setTipo(novo); setDivisao(''); setTotal(0); setAtual(1); setGrau(undefined); setTitulo(''); setPasso('sobre'); };
  const seguir = () => {
    setErro('');
    if (passo === 'sobre' && !nome.trim()) return setErro('Dê um nome ao curso.');
    if (passo === 'sobre' && tipo && grau === undefined && !titulo && GRAUS_PADRAO[tipo]) {
      // O tipo que só costuma dar um grau já chega com ele; a forma única já vem escrita.
      const padrao = GRAUS_PADRAO[tipo]!, formas = titulosSugeridos(padrao, nome);
      setGrau(padrao); setTitulo(formas.length === 1 ? formas[0] : '');
    }
    if (ultimo) return criar();
    setPasso(passos[indice + 1]);
  };
  const criar = () => {
    if (!tipo) return;
    let id = '';
    const falha = tentar(() => {
      id = useAppStore.getState().montarCurso({
        nome, tipo, instituicao, modalidade, situacao, esforco: 1, grau, titulo,
        conclusao: situacao === 'concluido' ? conclusao || undefined : undefined,
        inicio: info?.periodo ? undefined : inicio || undefined, previsao: info?.periodo ? undefined : previsao || undefined,
      }, info?.periodo ? {
        divisao: nomeDaDivisao, total: quantos, atual: Math.min(atual, quantos),
        inicioDoAtual: comPeriodoAtual && situacao === 'cursando' ? inicioDoAtual || undefined : undefined,
        fimDoAtual: comPeriodoAtual && situacao === 'cursando' ? fimDoAtual || undefined : undefined,
        matriz: lida ?? undefined,
      } : undefined).id;
    });
    if (falha) setErro(falha); else aoSalvar(id);
  };

  return <>
    <DialogHeader>
      <DialogTitle>{situacao === 'concluido' ? 'Curso que você já fez' : 'Novo curso'}</DialogTitle>
      <DialogDescription>{passo === 'tipo' ? 'Escolha o tipo. Ele sugere o formato, e tudo pode mudar depois.' : `Passo ${indice + 1} de ${passos.length}: ${NOMES_DOS_PASSOS[passo].toLowerCase()}`}</DialogDescription>
    </DialogHeader>
    <ol className="liceu-passos" aria-label="Passos do cadastro">
      {passos.map((item, i) => <li key={item} data-estado={i < indice ? 'feito' : i === indice ? 'atual' : 'futuro'} aria-current={i === indice ? 'step' : undefined}>{NOMES_DOS_PASSOS[item]}</li>)}
    </ol>

    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); seguir(); }}>
      {passo === 'tipo' && <ul className="ds-fichas liceu-tipos">{TIPOS.map(item => {
        const Icone = ICONES_DO_TIPO[item.id];
        return <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => escolherTipo(item.id)}>
          <Icone size={22} aria-hidden="true" /><strong>{item.nome}</strong><small>{item.dica}</small>
        </button></li>;
      })}</ul>}

      {passo === 'sobre' && <>
        <div className="ds-campo"><span>Onde você está nesse curso?</span><Fichas rotulo="Situação" valor={situacao} aoEscolher={setSituacao} opcoes={SITUACOES} /></div>
        <label className="ds-campo"><span>Nome do curso</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={120} required autoFocus placeholder={tipo ? EXEMPLOS[tipo] : ''} /></label>
        <label className="ds-campo"><span>Instituição (opcional)</span><input value={instituicao} onChange={e => setInstituicao(e.target.value)} maxLength={120} placeholder="UFMG, Senac, Cultura Inglesa…" /></label>
        {situacao === 'concluido' && <label className="ds-campo"><span>Quando concluiu (opcional)</span><CampoDeData rotulo="Quando concluiu" value={conclusao} onChange={setConclusao} /></label>}
        <div className="ds-campo"><span>Modalidade</span><Fichas rotulo="Modalidade" valor={modalidade} aoEscolher={setModalidade} opcoes={MODALIDADES} /></div>
        {!info?.periodo && situacao !== 'concluido' && <div className="liceu-duas">
          <label className="ds-campo"><span>Começo</span><CampoDeData rotulo="Começo" value={inicio} onChange={setInicio} /></label>
          <label className="ds-campo"><span>Previsão de término</span><CampoDeData rotulo="Previsão de término" value={previsao} onChange={setPrevisao} /></label>
        </div>}
      </>}

      {passo === 'titulo' && tipo && <>
        <p className="liceu-pergunta">{situacao === 'concluido' ? 'Que título esse curso te deu?' : situacao === 'interrompido' ? 'Que título ele daria?' : 'Que título ele vai te dar?'}</p>
        <CampoDeTitulo tipo={tipo} nomeDoCurso={nome} grau={grau} titulo={titulo} aoMudar={(novoGrau, novoTitulo) => { setGrau(novoGrau); setTitulo(novoTitulo); }} />
        {titulo.trim() && <div className="liceu-selo" aria-hidden="true"><span>{titulo.trim()}</span><small>{[instituicao.trim(), situacao === 'concluido' ? conclusao.slice(0, 4) : 'a caminho'].filter(Boolean).join(', ')}</small></div>}
      </>}

      {passo === 'estrutura' && info?.periodo && <>
        <div className="ds-campo"><span>Como o curso se divide?</span>
          <Fichas rotulo="Divisão" valor={nomeDaDivisao} aoEscolher={valor => setDivisao(valor)} opcoes={DIVISOES.map(item => ({ id: item.id, nome: `${item.plural[0].toUpperCase()}${item.plural.slice(1)}` }))} /></div>
        <Contador rotulo={`Quantos ${pluralDaDivisao(nomeDaDivisao)} tem?`} valor={quantos} min={1} max={30} aoMudar={valor => { setTotal(valor); setAtual(Math.min(atual, valor)); }} />
        {comPeriodoAtual && <Contador rotulo={situacao === 'cursando' ? 'Em qual você está?' : 'Em qual parou?'} valor={Math.min(atual, quantos)} min={1} max={quantos} sufixo="º" aoMudar={setAtual} />}
        <ol className="liceu-trilha" aria-label="Como os períodos vão ficar">{Array.from({ length: quantos }, (_, i) => {
          const numero = i + 1, estado = situacao === 'concluido' ? 'feito' : situacao === 'pretendo' ? 'futuro' : numero < atual ? 'feito' : numero === atual ? 'atual' : 'futuro';
          return <li key={numero} data-estado={estado}>{numero}º<span className="sr-only">{estado === 'feito' ? ', concluído' : estado === 'atual' ? ', em curso' : ', a cursar'}</span></li>;
        })}</ol>
        {situacao === 'cursando' && <div className="liceu-duas">
          <label className="ds-campo"><span>Começo do {Math.min(atual, quantos)}º (opcional)</span><CampoDeData rotulo="Começo do período atual" value={inicioDoAtual} onChange={setInicioDoAtual} /></label>
          <label className="ds-campo"><span>Fim do {Math.min(atual, quantos)}º (opcional)</span><CampoDeData rotulo="Fim do período atual" value={fimDoAtual} onChange={setFimDoAtual} /></label>
        </div>}
        <p className="liceu-nota">{situacao === 'concluido' ? 'Todos entram como concluídos.' : situacao === 'pretendo' ? 'Todos entram como a cursar.'
          : `${atual > 1 ? `Do 1º ao ${atual - 1}º entram como concluídos, sem pontos. ` : ''}${situacao === 'cursando' && inicioDoAtual ? `Os outros seguem de ${DIVISOES.find(item => item.id === nomeDaDivisao)?.meses ?? 6} em ${DIVISOES.find(item => item.id === nomeDaDivisao)?.meses ?? 6} meses; dá para mudar depois.` : ''}`}</p>
      </>}

      {passo === 'disciplinas' && <>
        <label className="ds-campo"><span>Cole a matriz curricular, ou escreva uma disciplina por linha</span><textarea value={matriz} onChange={e => setMatriz(e.target.value)} rows={8} placeholder={`1º ${nomeDaDivisao.toLowerCase()}\nAnatomia I · 90h\nBiologia celular · 60h\n2º ${nomeDaDivisao.toLowerCase()}\nFisiologia · 90h`} /></label>
        <ResumoDaMatriz lida={lida} quantos={quantos} divisao={nomeDaDivisao} atual={comPeriodoAtual ? Math.min(atual, quantos) : null} concluido={situacao === 'concluido'} />
        <p className="liceu-nota">A matriz costuma estar no site do curso ou no PPC. Dá para pular e adicionar as disciplinas depois.</p>
      </>}

      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {passo !== 'tipo' && <div className="liceu-rodape">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { setErro(''); setPasso(passos[Math.max(0, indice - 1)]); }}>Voltar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{ultimo ? 'Criar curso' : (passo === 'disciplinas' || passo === 'titulo') && !matriz.trim() && !titulo.trim() ? 'Pular' : 'Continuar'}</button>
      </div>}
    </form>
  </>;
}

/** O grau que vem marcado para cada tipo, quando o tipo só costuma dar um. */
const GRAUS_PADRAO: Partial<Record<TipoDeCurso, Grau>> = { tecnico: 'tecnico', especializacao: 'especializacao', mestrado: 'mestrado', livre: 'certificado', video: 'certificado', idiomas: 'certificado' };

function Contador({ rotulo, valor, min, max, sufixo = '', aoMudar }: { rotulo: string; valor: number; min: number; max: number; sufixo?: string; aoMudar: (valor: number) => void }) {
  return <div className="liceu-linha liceu-contador">
    <span id={`contador-${rotulo}`}>{rotulo}</span>
    <span role="group" aria-labelledby={`contador-${rotulo}`}>
      <button type="button" aria-label="Menos" disabled={valor <= min} onClick={() => aoMudar(Math.max(min, valor - 1))}><Minus size={18} aria-hidden="true" /></button>
      <output aria-live="polite">{valor}{sufixo}</output>
      <button type="button" aria-label="Mais" disabled={valor >= max} onClick={() => aoMudar(Math.min(max, valor + 1))}><Plus size={18} aria-hidden="true" /></button>
    </span>
  </div>;
}

/** O que o app entendeu da matriz colada, antes de criar. */
function ResumoDaMatriz({ lida, quantos, divisao, atual, concluido }: { lida: ReturnType<typeof lerMatriz> | null; quantos: number; divisao: string; atual: number | null; concluido: boolean }) {
  if (!lida) return null;
  const total = totalDaMatriz(lida) - (concluido ? lida.optativas.length : 0);
  if (!total) return <p className="liceu-erro" role="status">Nenhuma disciplina reconhecida ainda.</p>;
  const maior = Math.max(0, ...lida.periodos.map(periodo => periodo.numero));
  const plural = pluralDaDivisao(divisao);
  return <div className="liceu-reconhecido" role="status">
    <strong>{total} {total === 1 ? 'disciplina reconhecida' : 'disciplinas reconhecidas'}{lida.periodos.length ? ` em ${lida.periodos.length} ${lida.periodos.length === 1 ? divisao.toLowerCase() : plural}` : ''}</strong>
    {lida.periodos.length > 0 && <ul>{lida.periodos.map(periodo => <li key={periodo.numero}>{periodo.numero}º: {periodo.disciplinas.length}</li>)}</ul>}
    {maior > quantos && <small>A matriz vai até o {maior}º, então o curso fica com {maior} {plural}.</small>}
    {lida.soltas.length > 0 && <small>{lida.soltas.length} sem {divisao.toLowerCase()} {lida.soltas.length === 1 ? (atual ? `vai para o ${atual}º, o atual` : 'fica fora dos períodos') : atual ? `vão para o ${atual}º, o atual` : 'ficam fora dos períodos'}.</small>}
    {lida.optativas.length > 0 && <small>{lida.optativas.length === 1 ? (concluido ? '1 optativa fica de fora: não dá para saber se você fez.' : '1 optativa fica numa lista à parte.')
      : concluido ? `${lida.optativas.length} optativas ficam de fora: não dá para saber quais você fez.` : `${lida.optativas.length} optativas ficam numa lista à parte.`}</small>}
  </div>;
}

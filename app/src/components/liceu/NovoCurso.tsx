import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { DIVISOES, PERIODOS_DO_TIPO, grauDe, lerMatriz, pluralDaDivisao, titulosSugeridos, totalDaMatriz, type Grau } from '@/lib/liceu/estrutura';
import { MODALIDADES, TIPOS, tipoDe, type Modalidade, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { Campo, type Falha } from './Campo';
import { Carteirinha } from './Carteirinha';
import { dataCurta, tentar } from './comum';
import { ICONES_DO_TIPO } from './icones';
import { CampoDeTitulo, Fichas } from './Titulo';
import '@/pages/liceu.css';

const EXEMPLOS: Record<TipoDeCurso, string> = {
  escola: 'Ensino médio', tecnico: 'Técnico em Enfermagem', graduacao: 'Geografia', especializacao: 'Gestão de projetos', mestrado: 'Mestrado em Educação',
  livre: 'Fotografia', video: 'Excel do zero', idiomas: 'Inglês', preparatorio: 'ENEM 2027',
};
const SITUACOES: { id: SituacaoDoCurso; nome: string }[] = [
  { id: 'cursando', nome: 'Estou fazendo' }, { id: 'concluido', nome: 'Já concluí' }, { id: 'pretendo', nome: 'Quero fazer' },
  { id: 'trancado', nome: 'Tranquei' }, { id: 'interrompido', nome: 'Parei' },
];

type Passo = 'tipo' | 'sobre' | 'titulo' | 'estrutura' | 'disciplinas' | 'conferir';
const NOMES_DOS_PASSOS: Record<Passo, string> = { tipo: 'Tipo', sobre: 'O curso', titulo: 'Título', estrutura: 'Períodos', disciplinas: 'Disciplinas', conferir: 'Conferir' };
const PERGUNTAS: Record<Passo, string> = {
  tipo: 'Que tipo de curso é?', sobre: 'Qual é o curso?', titulo: 'Que título ele vai te dar?', estrutura: 'Como o curso se divide?', disciplinas: 'Quais são as disciplinas?', conferir: 'Tudo certo?',
};
/** Em que passo e em que campo aparece um erro que só surge ao criar. */
const LUGAR_DO_ERRO: [RegExp, Passo, string][] = [
  [/período atual/i, 'estrutura', 'datas'], [/nome ao curso/i, 'sobre', 'nome'], [/conclusão/i, 'sobre', 'conclusao'], [/grau/i, 'titulo', 'titulo'], [/matriz|períodos/i, 'disciplinas', 'matriz'],
];

/** O cadastro de um curso em passos: tipo, o curso, o título e, quando ele tem períodos, a estrutura e as disciplinas. */
export function NovoCurso({ aberta, inicial, aoFechar, aoSalvar }: {
  aberta: boolean; inicial?: { tipo?: TipoDeCurso; situacao?: SituacaoDoCurso }; aoFechar: () => void; aoSalvar: (id: string) => void;
}) {
  return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva ds-folha">
      {aberta && <Passos inicial={inicial} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

function Passos({ inicial, aoSalvar }: { inicial?: { tipo?: TipoDeCurso; situacao?: SituacaoDoCurso }; aoSalvar: (id: string) => void }) {
  const [tipo, setTipo] = useState<TipoDeCurso | undefined>(inicial?.tipo);
  const [situacao, setSituacao] = useState<SituacaoDoCurso>(inicial?.situacao ?? 'cursando');
  const [nome, setNome] = useState(''), [instituicao, setInstituicao] = useState(''), [modalidade, setModalidade] = useState<Modalidade>('presencial');
  const [conclusao, setConclusao] = useState(''), [inicio, setInicio] = useState(''), [previsao, setPrevisao] = useState('');
  const [grau, setGrau] = useState<Grau | undefined>(), [titulo, setTitulo] = useState(''), [tituloVisto, setTituloVisto] = useState(false);
  const [divisao, setDivisao] = useState(''), [total, setTotal] = useState(0), [atual, setAtual] = useState(1);
  const [inicioDoAtual, setInicioDoAtual] = useState(''), [fimDoAtual, setFimDoAtual] = useState('');
  const [matriz, setMatriz] = useState(''), [falha, setFalha] = useState<Falha | null>(null);
  const [passo, setPasso] = useState<Passo>(inicial?.tipo ? 'sobre' : 'tipo');
  /** Veio da conferência para mudar uma coisa só: o botão volta para lá. */
  const [revendo, setRevendo] = useState(false);
  const raiz = useRef<HTMLFormElement>(null), pergunta = useRef<HTMLHeadingElement>(null), primeira = useRef(true);

  const info = tipo ? tipoDe(tipo) : undefined;
  const passos: Passo[] = ['tipo', 'sobre', 'titulo', ...(!info || info.periodo ? ['estrutura', 'disciplinas'] as Passo[] : []), 'conferir'];
  const indice = passos.indexOf(passo);
  const nomeDaDivisao = divisao || info?.periodo || 'Semestre';
  const quantos = total || (tipo && PERIODOS_DO_TIPO[tipo]) || 4;
  const lida = useMemo(() => matriz.trim() ? lerMatriz(matriz) : null, [matriz]);
  const comPeriodoAtual = situacao !== 'concluido' && situacao !== 'pretendo';
  /** Uma matriz mais longa aumenta o curso, como em `montarCurso`. */
  const totalFinal = Math.max(quantos, ...(lida?.periodos.map(periodo => periodo.numero) ?? []));
  const mesesDaDivisao = DIVISOES.find(item => item.id === nomeDaDivisao)?.meses ?? 6;

  // A cada passo, o foco vai para a pergunta e a folha volta ao topo; um erro leva ao campo dele.
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    pergunta.current?.focus({ preventScroll: true });
    raiz.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [passo]);
  useEffect(() => {
    const lugar = falha && raiz.current?.querySelector<HTMLElement>(`[data-campo="${falha.campo}"]`);
    if (!lugar) return;
    lugar.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true });
    lugar.scrollIntoView({ block: 'nearest' });
  }, [falha]);

  const ir = (novo: Passo) => { setFalha(null); setPasso(novo); };
  const escolherTipo = (novo: TipoDeCurso) => {
    if (novo !== tipo) { setTipo(novo); setDivisao(''); setTotal(0); setAtual(1); setGrau(undefined); setTitulo(''); setTituloVisto(false); setRevendo(false); }
    ir(revendo && novo === tipo ? 'conferir' : 'sobre');
    if (novo === tipo) setRevendo(false);
  };
  const seguir = () => {
    setFalha(null);
    if (passo === 'conferir') return criar();
    if (passo === 'sobre' && !nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Dê um nome ao curso.' });
    if (passo === 'estrutura' && inicioDoAtual && fimDoAtual && fimDoAtual < inicioDoAtual) return setFalha({ campo: 'datas', mensagem: 'O fim vem antes do começo.' });
    if (passo === 'sobre' && tipo && grau === undefined && !titulo && !tituloVisto && GRAUS_PADRAO[tipo]) {
      // O tipo que só costuma dar um grau já chega com ele; a forma única já vem escrita.
      const padrao = GRAUS_PADRAO[tipo]!, formas = titulosSugeridos(padrao, nome);
      setGrau(padrao); setTitulo(formas.length === 1 ? formas[0] : '');
    }
    if (passo === 'titulo') setTituloVisto(true);
    setPasso(revendo ? 'conferir' : passos[indice + 1]);
    setRevendo(false);
  };
  const criar = () => {
    if (!tipo) return;
    let id = '';
    const erro = tentar(() => {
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
    if (!erro) return aoSalvar(id);
    const lugar = LUGAR_DO_ERRO.find(([assunto, onde]) => assunto.test(erro) && passos.includes(onde));
    if (lugar) { setPasso(lugar[1]); setRevendo(true); }
    setFalha({ campo: lugar?.[2] ?? '', mensagem: erro });
  };

  const semTituloAinda = !grau && !titulo.trim();
  const posicao = info?.periodo && passos.indexOf(passo) >= passos.indexOf('estrutura') ? { atual: comPeriodoAtual ? Math.min(atual, quantos) : null, total: totalFinal, plural: pluralDaDivisao(nomeDaDivisao) } : null;
  const mudar = (rotulo: string, onde: Passo) => <button type="button" className="ds-elo" aria-label={`Mudar ${rotulo.toLowerCase()}`} onClick={() => { setRevendo(true); ir(onde); }}>Mudar</button>;
  const totalDeDisciplinas = lida ? totalDaMatriz(lida) - (situacao === 'concluido' ? lida.optativas.length : 0) : 0;
  const linhas: [string, string, Passo][] = passo !== 'conferir' || !tipo ? [] : [
    ['Tipo', tipoDe(tipo).nome, 'tipo'],
    ['Curso', [nome.trim(), instituicao.trim(), MODALIDADES.find(item => item.id === modalidade)?.nome].filter(Boolean).join(' · '), 'sobre'],
    ['Situação', [SITUACOES.find(item => item.id === situacao)?.nome, situacao === 'concluido' && conclusao ? dataCurta(conclusao) : null,
      !info?.periodo && situacao !== 'concluido' && inicio ? `começo em ${dataCurta(inicio)}` : null, !info?.periodo && situacao !== 'concluido' && previsao ? `até ${dataCurta(previsao)}` : null].filter(Boolean).join(' · '), 'sobre'],
    ['Título', titulo.trim() || grauDe(grau)?.nome || 'Sem título', 'titulo'],
    ...(info?.periodo ? [
      ['Períodos', `${totalFinal} ${pluralDaDivisao(nomeDaDivisao)}${comPeriodoAtual ? `, ${situacao === 'cursando' ? 'você está no' : 'parou no'} ${Math.min(atual, quantos)}º` : ''}`, 'estrutura'],
      ['Disciplinas', totalDeDisciplinas ? `${totalDeDisciplinas} da matriz` : 'Você adiciona depois', 'disciplinas'],
    ] as [string, string, Passo][] : []),
  ];

  return <>
    <DialogHeader>
      <DialogTitle>{situacao === 'concluido' ? 'Curso concluído' : 'Novo curso'}</DialogTitle>
      <DialogDescription className={passo === 'tipo' ? undefined : 'sr-only'}>O tipo sugere o formato, e tudo pode mudar depois.</DialogDescription>
    </DialogHeader>
    <PassosDoGuia titulos={passos.map(item => NOMES_DOS_PASSOS[item])} atual={indice} />
    {tipo && passo !== 'tipo' && <Carteirinha nome={nome} tipo={tipo} instituicao={instituicao} modalidade={modalidade} situacao={situacao} titulo={titulo}
      conclusao={conclusao} previsao={info?.periodo ? undefined : previsao} posicao={posicao} />}

    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{passo === 'titulo' ? (situacao === 'concluido' ? 'Que título esse curso te deu?' : situacao === 'interrompido' ? 'Que título ele daria?' : PERGUNTAS.titulo) : PERGUNTAS[passo]}</h3>

      {passo === 'tipo' && <ul className="ds-fichas liceu-tipos">{TIPOS.map(item => {
        const Icone = ICONES_DO_TIPO[item.id];
        return <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => escolherTipo(item.id)}>
          <Icone size={22} aria-hidden="true" /><strong>{item.nome}</strong><small>{item.dica}</small>
        </button></li>;
      })}</ul>}

      {passo === 'sobre' && <>
        <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome do curso</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={120} autoComplete="off" placeholder={tipo ? `Ex.: ${EXEMPLOS[tipo]}` : ''} {...marca} /></label>}</Campo>
        <label className="ds-campo"><span>Instituição (opcional)</span><input value={instituicao} onChange={e => setInstituicao(e.target.value)} maxLength={120} autoComplete="off" placeholder="UFMG, Senac, Cultura Inglesa…" /></label>
        <div className="ds-campo"><span>Onde você está nele?</span><Fichas rotulo="Situação" valor={situacao} aoEscolher={setSituacao} opcoes={SITUACOES} /></div>
        {situacao === 'concluido' && <Campo nome="conclusao" falha={falha}>{() => <label className="ds-campo"><span>Quando concluiu (opcional)</span><CampoDeData rotulo="Quando concluiu" value={conclusao} onChange={setConclusao} /></label>}</Campo>}
        <div className="ds-campo"><span>Modalidade</span><Fichas rotulo="Modalidade" valor={modalidade} aoEscolher={setModalidade} opcoes={MODALIDADES} /></div>
        {!info?.periodo && situacao !== 'concluido' && <div className="liceu-duas">
          <label className="ds-campo"><span>Começo (opcional)</span><CampoDeData rotulo="Começo" value={inicio} onChange={setInicio} /></label>
          <label className="ds-campo"><span>Término (opcional)</span><CampoDeData rotulo="Previsão de término" value={previsao} onChange={setPrevisao} /></label>
        </div>}
      </>}

      {passo === 'titulo' && tipo && <Campo nome="titulo" falha={falha}>{() =>
        <CampoDeTitulo tipo={tipo} nomeDoCurso={nome} grau={grau} titulo={titulo} neutro={!tituloVisto} aoMudar={(novoGrau, novoTitulo) => { setGrau(novoGrau); setTitulo(novoTitulo); setTituloVisto(true); }} />}</Campo>}

      {passo === 'estrutura' && info?.periodo && <>
        <Fichas rotulo="Divisão" valor={nomeDaDivisao} aoEscolher={valor => setDivisao(valor)} opcoes={DIVISOES.map(item => ({ id: item.id, nome: `${item.plural[0].toUpperCase()}${item.plural.slice(1)}` }))} />
        <div>
          <Contador rotulo={`Quantos ${pluralDaDivisao(nomeDaDivisao)} tem?`} valor={quantos} min={1} max={30} aoMudar={valor => { setTotal(valor); setAtual(Math.min(atual, valor)); }} />
          {comPeriodoAtual && <Contador rotulo={situacao === 'cursando' ? 'Em qual você está?' : 'Em qual parou?'} valor={Math.min(atual, quantos)} min={1} max={quantos} sufixo="º" aoMudar={setAtual} />}
        </div>
        {situacao === 'cursando' && <Campo nome="datas" falha={falha}>{() => <div className="liceu-duas">
          <label className="ds-campo"><span>Começo do {Math.min(atual, quantos)}º (opcional)</span><CampoDeData rotulo="Começo do período atual" value={inicioDoAtual} onChange={valor => { setInicioDoAtual(valor); setFalha(null); }} /></label>
          <label className="ds-campo"><span>Fim do {Math.min(atual, quantos)}º (opcional)</span><CampoDeData rotulo="Fim do período atual" value={fimDoAtual} onChange={valor => { setFimDoAtual(valor); setFalha(null); }} /></label>
        </div>}</Campo>}
        <p className="liceu-nota">{situacao === 'concluido' ? 'Todos entram como concluídos.' : situacao === 'pretendo' ? 'Todos entram como a cursar.'
          : `${atual > 1 ? `Do 1º ao ${atual - 1}º entram como concluídos, sem pontos. ` : ''}${situacao === 'cursando' && inicioDoAtual ? `Os outros seguem de ${mesesDaDivisao} em ${mesesDaDivisao} meses; dá para mudar depois.` : ''}`}</p>
      </>}

      {passo === 'disciplinas' && <>
        <Campo nome="matriz" falha={falha}>{marca => <label className="ds-campo"><span>Cole a matriz curricular, ou escreva uma por linha</span><textarea value={matriz} onChange={e => { setMatriz(e.target.value); setFalha(null); }} rows={7} placeholder={`1º ${nomeDaDivisao.toLowerCase()}\nAnatomia I · 90h\nBiologia celular · 60h\n2º ${nomeDaDivisao.toLowerCase()}\nFisiologia · 90h`} {...marca} /></label>}</Campo>
        <ResumoDaMatriz lida={lida} quantos={quantos} divisao={nomeDaDivisao} atual={comPeriodoAtual ? Math.min(atual, quantos) : null} concluido={situacao === 'concluido'} />
        <p className="liceu-nota">A matriz costuma estar no site do curso ou no PPC. Dá para pular e adicionar as disciplinas depois.</p>
      </>}

      {passo === 'conferir' && <ul className="liceu-resumo">{linhas.map(([rotulo, valor, onde]) =>
        <li key={rotulo}><span><small>{rotulo}</small>{valor}</span>{mudar(rotulo, onde)}</li>)}</ul>}

      {passo !== 'tipo' && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { ir(passos[Math.max(0, indice - 1)]); setRevendo(false); }}>Voltar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{passo === 'conferir' ? 'Criar curso' : revendo ? 'Pronto' : (passo === 'disciplinas' && !matriz.trim()) || (passo === 'titulo' && semTituloAinda) ? 'Pular' : 'Continuar'}</button>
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
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Menos" disabled={valor <= min} onClick={() => aoMudar(Math.max(min, valor - 1))}><Minus size={18} aria-hidden="true" /></button>
      <output aria-live="polite">{valor}{sufixo}</output>
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Mais" disabled={valor >= max} onClick={() => aoMudar(Math.min(max, valor + 1))}><Plus size={18} aria-hidden="true" /></button>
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

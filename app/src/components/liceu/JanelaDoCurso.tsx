import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { buscarMunicipios, carregarCalendarioLocal, type Municipio } from '@/lib/oficio/feriados-locais';
import { pluralDaDivisao, trilhaDoCurso, type Grau } from '@/lib/liceu/estrutura';
import { MODALIDADES, SITUACOES_DO_CURSO, TIPOS, periodoDoCurso, tipoDe, type Curso, type Esforco, type Modalidade, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { Campo, type Falha } from './Campo';
import { Carteirinha, type Posicao } from './Carteirinha';
import { tentar } from './comum';
import '@/pages/liceu.css';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CampoDeTitulo, Fichas } from './Titulo';

export const ESFORCOS = ['1 · leve (×1)', '2 (×1,2)', '3 · médio (×1,5)', '4 · pesado (×2)', '5 · muito pesado (×2,8)'];

type Parte = 'curso' | 'datas' | 'titulo' | 'mais';
/** Em que parte e em que campo aparece cada erro da loja. */
const LUGAR_DO_ERRO: [RegExp, Parte, string][] = [[/nome ao curso/i, 'curso', 'nome'], [/Concluir curso/i, 'curso', 'situacao'], [/conclusão/i, 'datas', 'conclusao'], [/grau/i, 'titulo', 'titulo']];

export function JanelaDoCurso({ aberta, curso, aoFechar, aoSalvar }: { aberta: boolean; curso: Curso; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva ds-folha">
      <DialogHeader>
        <DialogTitle>Editar o curso</DialogTitle>
        <DialogDescription className="sr-only">O curso em quatro partes. Salvar guarda todas de uma vez.</DialogDescription>
      </DialogHeader>
      {aberta && <Formulario curso={curso} aoFechar={aoFechar} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

function Formulario({ curso, aoFechar, aoSalvar }: { curso: Curso; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  const [nome, setNome] = useState(curso.nome), [tipo, setTipo] = useState<TipoDeCurso>(curso.tipo);
  const [instituicao, setInstituicao] = useState(curso.instituicao ?? ''), [modalidade, setModalidade] = useState<Modalidade>(curso.modalidade);
  const [situacao, setSituacao] = useState<SituacaoDoCurso>(curso.situacao), [esforco, setEsforco] = useState<Esforco>(curso.esforco);
  const [inicio, setInicio] = useState(curso.inicio ?? ''), [previsao, setPrevisao] = useState(curso.previsao ?? '');
  const [resumo, setResumo] = useState(curso.resumoAnterior ?? ''), [falha, setFalha] = useState<Falha | null>(null), [parte, setParte] = useState<Parte>('curso');
  const [grau, setGrau] = useState<Grau | undefined>(curso.grau), [titulo, setTitulo] = useState(curso.titulo ?? ''), [conclusao, setConclusao] = useState(curso.conclusao ?? '');
  const [cidade, setCidade] = useState(curso.cidade), [busca, setBusca] = useState(''), [achadas, setAchadas] = useState<Municipio[]>([]);
  const itens = useAppStore(state => state.liceuItens), raiz = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let vivo = true;
    if (busca.trim().length < 2) return;
    buscarMunicipios(busca).then(lista => { if (vivo) setAchadas(lista); }).catch(() => { if (vivo) setAchadas([]); });
    return () => { vivo = false; };
  }, [busca]);
  useEffect(() => {
    if (!falha?.campo) return;
    // O erro pode estar em outra aba, que só entra na tela no quadro seguinte.
    const quadro = requestAnimationFrame(() => raiz.current?.querySelector<HTMLElement>(`[data-campo="${falha.campo}"] :is(input, button)`)?.focus());
    return () => cancelAnimationFrame(quadro);
  }, [falha]);

  const sugestoes = busca.trim().length < 2 ? [] : achadas;
  const trilha = trilhaDoCurso(itens, curso, dailyDateKey(new Date()));
  const noAtual = trilha.findIndex(item => item.situacao === 'atual');
  const posicao: Posicao | null = trilha.length ? { atual: noAtual < 0 ? null : noAtual + 1, total: trilha.length, plural: pluralDaDivisao(periodoDoCurso(curso) ?? 'Período') } : null;

  const salvar = () => {
    const entrada = { nome, tipo, instituicao, modalidade, situacao, esforco, inicio, previsao, cidade, resumoAnterior: resumo, grau, titulo, conclusao: situacao === 'concluido' ? conclusao || undefined : curso.conclusao };
    const erro = tentar(() => useAppStore.getState().updateCurso(curso.id, entrada));
    if (!erro) return aoSalvar(curso.id);
    const lugar = LUGAR_DO_ERRO.find(([assunto]) => assunto.test(erro));
    if (lugar) setParte(lugar[1]);
    setFalha({ campo: lugar?.[2] ?? '', mensagem: erro });
  };
  const situacoes = SITUACOES_DO_CURSO.filter(item => curso.situacao === 'concluido' ? item.id === 'concluido' : item.id !== 'concluido');

  return <>
    <Carteirinha nome={nome} tipo={tipo} instituicao={instituicao} modalidade={modalidade} situacao={situacao} titulo={titulo} conclusao={conclusao} previsao={previsao} posicao={posicao} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <Tabs value={parte} onValueChange={valor => { setParte(valor as Parte); setFalha(null); }}>
        <TabsList className="ds-abas-guia liceu-partes" aria-label="Partes do curso">
          <TabsTrigger value="curso">Curso</TabsTrigger><TabsTrigger value="datas">Datas</TabsTrigger>
          <TabsTrigger value="titulo">Título</TabsTrigger><TabsTrigger value="mais">Mais</TabsTrigger>
        </TabsList>
        <TabsContent value="curso" className="liceu-parte">
          <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={120} autoComplete="off" {...marca} /></label>}</Campo>
          <label className="ds-campo"><span>Instituição (opcional)</span><input value={instituicao} onChange={e => setInstituicao(e.target.value)} maxLength={120} autoComplete="off" /></label>
          <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={valor => setTipo(valor as TipoDeCurso)} opcoes={TIPOS.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.dica }))} /></label>
          <Campo nome="situacao" falha={falha}>{() => <div className="ds-campo"><span>Situação</span><Fichas rotulo="Situação" valor={situacao} aoEscolher={setSituacao} opcoes={situacoes} /></div>}</Campo>
          <div className="ds-campo"><span>Modalidade</span><Fichas rotulo="Modalidade" valor={modalidade} aoEscolher={setModalidade} opcoes={MODALIDADES} /></div>
        </TabsContent>
        <TabsContent value="datas" className="liceu-parte">
          <label className="ds-campo"><span>Começo</span><CampoDeData rotulo="Começo" value={inicio} onChange={setInicio} /></label>
          <label className="ds-campo"><span>Previsão de término</span><CampoDeData rotulo="Previsão de término" value={previsao} onChange={setPrevisao} /></label>
          {situacao === 'concluido' && <Campo nome="conclusao" falha={falha}>{() => <label className="ds-campo"><span>Data de conclusão</span><CampoDeData rotulo="Data de conclusão" value={conclusao} onChange={setConclusao} /></label>}</Campo>}
          {tipoDe(tipo).periodo && <p className="liceu-nota">As datas de cada período ficam na página do curso.</p>}
        </TabsContent>
        <TabsContent value="titulo" className="liceu-parte">
          <h3 className="ds-passo-titulo">{situacao === 'concluido' ? 'Que título o curso deu?' : 'Que título o curso vai dar?'}</h3>
          <Campo nome="titulo" falha={falha}>{() => <CampoDeTitulo tipo={tipo} nomeDoCurso={nome} grau={grau} titulo={titulo} aoMudar={(novoGrau, novoTitulo) => { setGrau(novoGrau); setTitulo(novoTitulo); }} />}</Campo>
        </TabsContent>
        <TabsContent value="mais" className="liceu-parte">
          <label className="ds-campo"><span>Esforço de uma aula</span><Seletor rotulo="Esforço de uma aula" value={String(esforco)} onChange={valor => setEsforco(Number(valor) as Esforco)} opcoes={ESFORCOS.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))} />
            <small>Uma hora de aula vale 10 pontos vezes o esforço.</small></label>
          <div className="liceu-comerro"><label className="ds-campo"><span>Cidade, para os feriados (opcional)</span>
            <input value={busca} onChange={e => setBusca(e.target.value)} autoComplete="off" placeholder={cidade ? 'Escreva para trocar' : 'Escreva e toque na sugestão'} /></label>
            {cidade && <small role="status">Agora: {cidade.nome} · {cidade.uf}</small>}</div>
          {sugestoes.length > 0 && <div className="liceu-acoes">{sugestoes.map(item => <button key={item.ibge} type="button" className="ds-botao" data-tipo="fantasma"
            onClick={() => { setCidade({ ibge: item.ibge, uf: item.uf, nome: item.nome }); void carregarCalendarioLocal(item); setBusca(''); }}>{item.nome} · {item.uf}</button>)}</div>}
          <label className="ds-campo"><span>Cursado antes do cadastro (opcional, não pontua)</span><textarea value={resumo} onChange={e => setResumo(e.target.value)} maxLength={2000} placeholder="Ex.: 3 semestres, 18 disciplinas" /></label>
        </TabsContent>
      </Tabs>
      <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
      </div>
    </form>
  </>;
}

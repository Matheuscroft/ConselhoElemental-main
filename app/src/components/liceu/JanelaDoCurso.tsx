import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { buscarMunicipios, carregarCalendarioLocal, type Municipio } from '@/lib/oficio/feriados-locais';
import { MODALIDADES, SITUACOES_DO_CURSO, TIPOS, tipoDe, type Curso, type Esforco, type Modalidade, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { tentar } from './comum';
import '@/pages/liceu.css';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import type { Grau } from '@/lib/liceu/estrutura';
import { CampoDeTitulo } from './Titulo';

export const ESFORCOS = ['1 · leve (×1)', '2 (×1,2)', '3 · médio (×1,5)', '4 · pesado (×2)', '5 · muito pesado (×2,8)'];

export function JanelaDoCurso({ aberta, curso, aoFechar, aoSalvar }: { aberta: boolean; curso?: Curso; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela ds-folha">
      <DialogHeader>
        <DialogTitle>{curso ? 'Editar o curso' : 'Novo curso'}</DialogTitle>
        <DialogDescription>O tipo sugere o formato, e tudo pode ser mudado depois.</DialogDescription>
      </DialogHeader>
      {aberta && <Formulario curso={curso} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

function Formulario({ curso, aoSalvar }: { curso?: Curso; aoSalvar: (id: string) => void }) {
  const [nome, setNome] = useState(curso?.nome ?? ''), [tipo, setTipo] = useState<TipoDeCurso>(curso?.tipo ?? 'graduacao');
  const [instituicao, setInstituicao] = useState(curso?.instituicao ?? ''), [modalidade, setModalidade] = useState<Modalidade>(curso?.modalidade ?? 'presencial');
  const [situacao, setSituacao] = useState<SituacaoDoCurso>(curso?.situacao ?? 'cursando'), [esforco, setEsforco] = useState<Esforco>(curso?.esforco ?? 1);
  const [inicio, setInicio] = useState(curso?.inicio ?? ''), [previsao, setPrevisao] = useState(curso?.previsao ?? '');
  const [resumo, setResumo] = useState(curso?.resumoAnterior ?? ''), [erro, setErro] = useState('');
  const [grau, setGrau] = useState<Grau | undefined>(curso?.grau), [titulo, setTitulo] = useState(curso?.titulo ?? ''), [conclusao, setConclusao] = useState(curso?.conclusao ?? '');
  const [cidade, setCidade] = useState(curso?.cidade), [busca, setBusca] = useState(''), [achadas, setAchadas] = useState<Municipio[]>([]);

  useEffect(() => {
    let vivo = true;
    if (busca.trim().length < 2) return;
    buscarMunicipios(busca).then(lista => { if (vivo) setAchadas(lista); }).catch(() => { if (vivo) setAchadas([]); });
    return () => { vivo = false; };
  }, [busca]);

  const sugestoes = busca.trim().length < 2 ? [] : achadas;

  const salvar = () => {
    const entrada = { nome, tipo, instituicao, modalidade, situacao, esforco, inicio, previsao, cidade, resumoAnterior: resumo, grau, titulo, conclusao: situacao === 'concluido' ? conclusao || undefined : curso?.conclusao };
    let id = curso?.id ?? '';
    const falha = tentar(() => { if (curso) useAppStore.getState().updateCurso(curso.id, entrada); else id = useAppStore.getState().addCurso(entrada).id; });
    if (falha) setErro(falha); else aoSalvar(id);
  };
  const situacoes = SITUACOES_DO_CURSO.filter(item => curso ? (curso.situacao === 'concluido' ? item.id === 'concluido' : item.id !== 'concluido') : true);

  return <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={120} required placeholder="Fisioterapia, ENEM, Violão…" /></label>
    <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={valor => setTipo(valor as TipoDeCurso)} opcoes={TIPOS.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.dica }))} />
      <small>{tipoDe(tipo).dica}</small></label>
    <label className="ds-campo"><span>Instituição (opcional)</span><input value={instituicao} onChange={e => setInstituicao(e.target.value)} maxLength={120} /></label>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Modalidade</span><Seletor rotulo="Modalidade" value={modalidade} onChange={valor => setModalidade(valor as Modalidade)} opcoes={MODALIDADES.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <label className="ds-campo"><span>Situação</span><Seletor rotulo="Situação" value={situacao} onChange={valor => setSituacao(valor as SituacaoDoCurso)} opcoes={situacoes.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
    </div>
    <label className="ds-campo"><span>Esforço de uma aula</span><Seletor rotulo="Esforço de uma aula" value={String(esforco)} onChange={valor => setEsforco(Number(valor) as Esforco)} opcoes={ESFORCOS.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))} />
      <small>Uma hora de aula vale 10 pontos vezes o esforço.</small></label>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Começo</span><CampoDeData rotulo="Começo" value={inicio} onChange={setInicio} /></label>
      <label className="ds-campo"><span>Previsão de término</span><CampoDeData rotulo="Previsão de término" value={previsao} onChange={setPrevisao} /></label>
    </div>
    <label className="ds-campo"><span>Cidade, para os feriados (opcional)</span>
      <input value={busca} onChange={e => setBusca(e.target.value)} placeholder={cidade ? `${cidade.nome} · ${cidade.uf}. Escreva para trocar.` : 'Escreva e toque na sugestão'} /></label>
    {sugestoes.length > 0 && <div className="liceu-acoes">{sugestoes.map(item => <button key={item.ibge} type="button" className="ds-botao" data-tipo="fantasma"
      onClick={() => { setCidade({ ibge: item.ibge, uf: item.uf, nome: item.nome }); void carregarCalendarioLocal(item); setBusca(''); }}>{item.nome} · {item.uf}</button>)}</div>}
    <div className="ds-campo"><span>{situacao === 'concluido' ? 'Título que o curso deu' : 'Título que o curso vai dar'}</span>
      <CampoDeTitulo tipo={tipo} nomeDoCurso={nome} grau={grau} titulo={titulo} aoMudar={(novoGrau, novoTitulo) => { setGrau(novoGrau); setTitulo(novoTitulo); }} />
    </div>
    {situacao === 'concluido' && <label className="ds-campo"><span>Data de conclusão</span><CampoDeData rotulo="Data de conclusão" value={conclusao} onChange={setConclusao} /></label>}
    <label className="ds-campo"><span>Cursado antes do cadastro (opcional, não pontua)</span><textarea value={resumo} onChange={e => setResumo(e.target.value)} maxLength={2000} placeholder="Ex.: 3 semestres, 18 disciplinas" /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
  </form>;
}

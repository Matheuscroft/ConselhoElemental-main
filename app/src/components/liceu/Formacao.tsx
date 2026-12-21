import { useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { valoresOcultos } from '@/components/cofre/privacidade';
import { emReais } from '@/lib/cofre/dinheiro';
import { exportarCurso, historicoEmCsv, horasFeitas, marcosSugeridos } from '@/lib/liceu/formacao';
import type { Curso, Disciplina } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { dataCurta, nota, numero, tentar } from './comum';
import { Adicionar } from './Adicionar';
import { Documentos } from './Documentos';

/** Baixa um texto como arquivo, no próprio aparelho. */
function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement('a');
  link.href = url; link.download = nome;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Marcos, horas complementares, certificados, ligações com o Cofre e o Ofício e a exportação. Nada dá pontos. */
export function Formacao({ curso }: { curso: Curso }) {
  const [erro, setErro] = useState('');
  const contas = useAppStore(state => state.cofreItens), trabalhos = useAppStore(state => state.workJobs);
  const loja = useAppStore.getState();
  const rodar = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); return !falha; };
  const enviar = (fechar: () => void, acao: (dados: FormData) => unknown) => (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    if (rodar(() => acao(dados))) fechar();
  };
  const campo = (dados: FormData, nome: string) => String(dados.get(nome) ?? '');

  const marcos = curso.marcos ?? [], horas = curso.horas ?? [];
  const sugeridos = marcosSugeridos(curso.tipo, marcos);
  const feitas = horasFeitas(curso);
  const pagaveis = contas.filter(item => item.kind === 'bill' || item.kind === 'subscription' || item.kind === 'debt');
  const mensalidade = contas.find(item => item.id === curso.mensalidadeId), estagio = trabalhos.find(item => item.id === curso.estagioId);

  const exportar = () => {
    const estado = useAppStore.getState();
    return exportarCurso(estado.liceuItens, estado.liceuRegistros, curso,
      id => estado.tasks.filter(task => task.sourceModule === 'modulo_liceu' && task.sourceRefId === id && task.liceu).map(task => ({ ...task.liceu!, titulo: task.title })),
      estado.books, dailyDateKey(new Date()));
  };
  const arquivo = curso.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'curso';

  return <>
    <details>
      <summary>Marcos{marcos.length ? ` (${marcos.filter(item => item.feito).length} de ${marcos.length})` : ''}</summary>
      <div className="liceu-form">
        {curso.tipo === 'mestrado' && <label className="ds-campo"><span>Orientador</span><input key={curso.orientador} defaultValue={curso.orientador} maxLength={120}
          onBlur={e => { if (e.target.value.trim() !== (curso.orientador ?? '')) rodar(() => loja.ligarCurso(curso.id, { orientador: e.target.value })); }} /></label>}
        {marcos.map(marco => <div key={marco.id} className="liceu-linha">
          <label><input type="checkbox" checked={!!marco.feito} onChange={e => rodar(() => loja.marcarMarco(curso.id, marco.id, e.target.checked))} />
            <span>{marco.nome}{marco.data ? ` · ${dataCurta(marco.data)}` : ''}</span></label>
          <button type="button" className="ds-elo" aria-label={`Apagar ${marco.nome}`} onClick={() => rodar(() => loja.removerDaFormacao(curso.id, 'marcos', marco.id))}>Apagar</button>
        </div>)}
        <Adicionar rotulo="Adicionar marco">{fechar => <form className="liceu-duas" onSubmit={enviar(fechar, dados => loja.addMarco(curso.id, campo(dados, 'nome'), campo(dados, 'data') || undefined))}>
          <label className="ds-campo"><span>Marco</span><input name="nome" required maxLength={120} list={`marcos-${curso.id}`} placeholder="TCC, defesa…" /></label>
          <datalist id={`marcos-${curso.id}`}>{sugeridos.map(nome => <option key={nome} value={nome} />)}</datalist>
          <label className="ds-campo"><span>Data</span><CampoDeData rotulo="Data" name="data" /></label>
          <button type="submit" className="ds-botao liceu-inteira" data-tipo="primario">Adicionar</button>
        </form>}</Adicionar>
      </div>
    </details>

    <details>
      <summary>Horas complementares{feitas || curso.horasExigidas ? ` (${nota(feitas)}${curso.horasExigidas ? ` de ${nota(curso.horasExigidas)}` : ''} h)` : ''}</summary>
      <div className="liceu-form">
        <label className="ds-campo"><span>Horas exigidas</span><input key={curso.horasExigidas} defaultValue={curso.horasExigidas === undefined ? '' : nota(curso.horasExigidas)} inputMode="decimal"
          onBlur={e => { const valor = numero(e.target.value); if (valor !== curso.horasExigidas) rodar(() => loja.ligarCurso(curso.id, { horasExigidas: valor })); }} /></label>
        {horas.map(item => <div key={item.id} className="liceu-linha">
          <span>{dataCurta(item.dia)} · {item.nome} · {nota(item.horas)} h</span>
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => rodar(() => loja.removerDaFormacao(curso.id, 'horas', item.id))}>Apagar</button>
        </div>)}
        <Adicionar rotulo="Lançar horas">{fechar => <form className="liceu-duas" onSubmit={enviar(fechar, dados => loja.addHoraComplementar(curso.id, { nome: campo(dados, 'nome'), horas: numero(campo(dados, 'horas')) ?? NaN, dia: campo(dados, 'dia') || dailyDateKey(new Date()) }))}>
          <label className="ds-campo"><span>Atividade</span><input name="nome" required maxLength={120} /></label>
          <label className="ds-campo"><span>Horas</span><input name="horas" required inputMode="decimal" /></label>
          <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" name="dia" /></label>
          <button type="submit" className="ds-botao liceu-inteira" data-tipo="primario">Lançar</button>
        </form>}</Adicionar>
      </div>
    </details>

    <Documentos curso={curso} />

    <details>
      <summary>Mensalidade e estágio</summary>
      <div className="liceu-form">
        <label className="ds-campo"><span>Mensalidade no Cofre</span><Seletor rotulo="Mensalidade no Cofre" value={mensalidade?.id ?? ''} onChange={valor => rodar(() => loja.ligarCurso(curso.id, { mensalidadeId: valor || undefined }))}
          opcoes={[{ valor: '', rotulo: 'Sem ligação' }, ...pagaveis.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>
        {mensalidade ? <p className="liceu-nota">{mensalidade.nome}: {emReais(mensalidade.valor, valoresOcultos())}. <Link className="ds-elo" to="/cofre">Abrir o Cofre</Link></p>
          : !pagaveis.length && <p className="liceu-nota">Cadastre a mensalidade como conta no <Link className="ds-elo" to="/cofre">Cofre</Link> para ligar aqui.</p>}
        <label className="ds-campo"><span>Estágio no Ofício</span><Seletor rotulo="Estágio no Ofício" value={estagio?.id ?? ''} onChange={valor => rodar(() => loja.ligarCurso(curso.id, { estagioId: valor || undefined }))}
          opcoes={[{ valor: '', rotulo: 'Sem ligação' }, ...trabalhos.map(item => ({ valor: item.id, rotulo: [item.cargo || item.profissao.texto, item.empresa].filter(Boolean).join(' · ') }))]} /></label>
        <p className="liceu-nota">{estagio ? 'A jornada continua no Ofício, que paga uma vez só. ' : ''}<Link className="ds-elo" to="/oficio">Abrir o Ofício</Link></p>
      </div>
    </details>

    <details>
      <summary>Exportar</summary>
      <div className="liceu-form">
        <p className="liceu-nota">Um arquivo seu, com as disciplinas, notas, faltas, conteúdos, anotações e a formação deste curso.</p>
        <div className="liceu-acoes">
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => baixar(`${arquivo}.json`, JSON.stringify(exportar(), null, 2), 'application/json')}>Tudo (JSON)</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => baixar(`${arquivo}-historico.csv`, historicoEmCsv(exportar()), 'text/csv;charset=utf-8')}>Histórico (CSV)</button>
        </div>
      </div>
    </details>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </>;
}

/** Os livros da Biblioteca usados na disciplina. Só a referência: a leitura e os pontos seguem na Leitura. */
export function Bibliografia({ disciplina }: { disciplina: Disciplina }) {
  const livros = useAppStore(state => state.books);
  const [erro, setErro] = useState('');
  const ids = disciplina.livros ?? [];
  const ligados = ids.map(id => livros.find(item => item.id === id)).filter(item => !!item);
  const livres = livros.filter(item => !ids.includes(item.id));
  const ligar = (livroId: string, ligado: boolean) => setErro(tentar(() => useAppStore.getState().ligarLivroADisciplina(disciplina.id, livroId, ligado)));
  return <details>
    <summary>Bibliografia{ligados.length ? ` (${ligados.length})` : ''}</summary>
    <div className="liceu-form">
      {ligados.map(item => <div key={item.id} className="liceu-linha">
        <span>{item.titulo}{item.autores.length ? <small> · {item.autores.join(', ')}</small> : null}</span>
        <button type="button" className="ds-elo" aria-label={`Desligar ${item.titulo}`} onClick={() => ligar(item.id, false)}>Desligar</button>
      </div>)}
      {livres.length > 0 ? <label className="ds-campo"><span>Ligar um livro</span><Seletor rotulo="Ligar um livro" value="" onChange={valor => { if (valor) ligar(valor, true); }}
        opcoes={livres.map(item => ({ valor: item.id, rotulo: item.titulo }))} /></label> : !livros.length && <p className="liceu-nota">Você ainda não tem livros na <Link className="ds-elo" to="/biblioteca">Biblioteca</Link>.</p>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </div>
  </details>;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { valoresOcultos } from '@/components/cofre/privacidade';
import { emReais } from '@/lib/cofre/dinheiro';
import { exportarCurso, historicoEmCsv, horasFeitas, marcosSugeridos } from '@/lib/liceu/formacao';
import type { Curso, Disciplina } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { dataCurta, nota, numero, tentar } from './comum';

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
  const enviar = (acao: (dados: FormData) => unknown) => (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    if (rodar(() => acao(new FormData(formulario)))) formulario.reset();
  };
  const campo = (dados: FormData, nome: string) => String(dados.get(nome) ?? '');

  const marcos = curso.marcos ?? [], horas = curso.horas ?? [], documentos = curso.documentos ?? [];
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
        {curso.tipo === 'mestrado' && <label>Orientador<input key={curso.orientador} defaultValue={curso.orientador} maxLength={120}
          onBlur={e => { if (e.target.value.trim() !== (curso.orientador ?? '')) rodar(() => loja.ligarCurso(curso.id, { orientador: e.target.value })); }} /></label>}
        {marcos.map(marco => <div key={marco.id} className="liceu-linha">
          <label><input type="checkbox" checked={!!marco.feito} onChange={e => rodar(() => loja.marcarMarco(curso.id, marco.id, e.target.checked))} />
            <span>{marco.nome}{marco.data ? ` · ${dataCurta(marco.data)}` : ''}</span></label>
          <button type="button" className="ds-elo" aria-label={`Apagar ${marco.nome}`} onClick={() => rodar(() => loja.removerDaFormacao(curso.id, 'marcos', marco.id))}>Apagar</button>
        </div>)}
        <form className="liceu-duas" onSubmit={enviar(dados => loja.addMarco(curso.id, campo(dados, 'nome'), campo(dados, 'data') || undefined))}>
          <label>Marco<input name="nome" required maxLength={120} list={`marcos-${curso.id}`} placeholder="TCC, defesa…" /></label>
          <datalist id={`marcos-${curso.id}`}>{sugeridos.map(nome => <option key={nome} value={nome} />)}</datalist>
          <label>Data<input name="data" type="date" /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Adicionar marco</button>
        </form>
      </div>
    </details>

    <details>
      <summary>Horas complementares{feitas || curso.horasExigidas ? ` (${nota(feitas)}${curso.horasExigidas ? ` de ${nota(curso.horasExigidas)}` : ''} h)` : ''}</summary>
      <div className="liceu-form">
        <label>Horas exigidas<input key={curso.horasExigidas} defaultValue={curso.horasExigidas === undefined ? '' : nota(curso.horasExigidas)} inputMode="decimal"
          onBlur={e => { const valor = numero(e.target.value); if (valor !== curso.horasExigidas) rodar(() => loja.ligarCurso(curso.id, { horasExigidas: valor })); }} /></label>
        {horas.map(item => <div key={item.id} className="liceu-linha">
          <span>{dataCurta(item.dia)} · {item.nome} · {nota(item.horas)} h</span>
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => rodar(() => loja.removerDaFormacao(curso.id, 'horas', item.id))}>Apagar</button>
        </div>)}
        <form className="liceu-duas" onSubmit={enviar(dados => loja.addHoraComplementar(curso.id, { nome: campo(dados, 'nome'), horas: numero(campo(dados, 'horas')) ?? NaN, dia: campo(dados, 'dia') || dailyDateKey(new Date()) }))}>
          <label>Atividade<input name="nome" required maxLength={120} /></label>
          <label>Horas<input name="horas" required inputMode="decimal" /></label>
          <label>Dia<input name="dia" type="date" /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Lançar horas</button>
        </form>
      </div>
    </details>

    <details>
      <summary>Certificados e diplomas{documentos.length ? ` (${documentos.length})` : ''}</summary>
      <div className="liceu-form">
        {documentos.map(item => <div key={item.id} className="liceu-linha">
          <span>{item.nome}{item.data ? ` · ${dataCurta(item.data)}` : ''}</span>
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => rodar(() => loja.removerDaFormacao(curso.id, 'documentos', item.id))}>Apagar</button>
        </div>)}
        <form className="liceu-duas" onSubmit={enviar(dados => loja.addDocumento(curso.id, campo(dados, 'nome'), campo(dados, 'data') || undefined))}>
          <label>Nome<input name="nome" required maxLength={120} placeholder="Certificado, diploma…" /></label>
          <label>Recebido em<input name="data" type="date" /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
        </form>
      </div>
    </details>

    <details>
      <summary>Mensalidade e estágio</summary>
      <div className="liceu-form">
        <label>Mensalidade no Cofre<select value={mensalidade?.id ?? ''} onChange={e => rodar(() => loja.ligarCurso(curso.id, { mensalidadeId: e.target.value || undefined }))}>
          <option value="">Sem ligação</option>
          {pagaveis.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
        </select></label>
        {mensalidade ? <p className="liceu-nota">{mensalidade.nome}: {emReais(mensalidade.valor, valoresOcultos())}. <Link className="ds-elo" to="/cofre">Abrir o Cofre</Link></p>
          : !pagaveis.length && <p className="liceu-nota">Cadastre a mensalidade como conta no <Link className="ds-elo" to="/cofre">Cofre</Link> para ligar aqui.</p>}
        <label>Estágio no Ofício<select value={estagio?.id ?? ''} onChange={e => rodar(() => loja.ligarCurso(curso.id, { estagioId: e.target.value || undefined }))}>
          <option value="">Sem ligação</option>
          {trabalhos.map(item => <option key={item.id} value={item.id}>{[item.cargo || item.profissao.texto, item.empresa].filter(Boolean).join(' · ')}</option>)}
        </select></label>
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
      {livres.length > 0 ? <label>Ligar um livro<select value="" onChange={e => { if (e.target.value) ligar(e.target.value, true); }}>
        <option value="">Escolha</option>
        {livres.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}
      </select></label> : !livros.length && <p className="liceu-nota">Você ainda não tem livros na <Link className="ds-elo" to="/biblioteca">Biblioteca</Link>.</p>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </div>
  </details>;
}

/**
 * Enfermaria, fase 2 (ADR-020): receitas ligadas à Botica, resultados de exames e as fotos e PDF de cada um.
 * O app não lê a receita, não preenche dose e não diz se um valor de exame está bom ou ruim.
 */
import { CampoDeData } from '@/components/ui/CampoDeData';
import { useContext, useMemo, useState } from 'react';
import { ClipboardCopy, FileText, Image as ImagemIcone, Paperclip, Pill, Repeat2 } from 'lucide-react';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { Link, useNavigate } from 'react-router-dom';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { readBoticaSettings } from '@/lib/botica/itens';
import { listaParaMedico } from '@/lib/botica/lista';
import { resumoParaMedico } from '@/lib/enfermaria/resumo';
import { DA_BOTICA, NA_BOTICA } from '@/lib/botica/nome';
import { especialidade } from '@/lib/enfermaria/corpo';
import { enviarArquivo, prepararArquivo, tipoDoArquivo, urlDoArquivo } from '@/lib/enfermaria/arquivos';
import {
  ARQUIVOS_MAX, NOMES_DO_EXAME, conferirReceita, examesNosPapeis, quando, receitasOrdenadas, tituloDoAtendimento, validadeDaReceita, tratamentoDoProblema,
} from '@/lib/enfermaria/regras';
import { atendimentosDe, problemasDe, profissionaisDe, receitasDe, type Receita } from '@/lib/enfermaria/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { useAbrirJanela, useDescartarArquivos, useEnfermaria } from './comum';
import { EscolherEspecialidade, EscolherProfissional, alternarEm } from './Formularios';
import { Erro, Escolha, IconeDoTipo } from './Pecas';

const loja = () => useAppStore.getState();
const novoId = () => crypto.randomUUID();
const erroDe = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';

/** Os itens da Botica, para ligar a uma receita. Os arquivados só aparecem se já estão ligados. */
function useItensDaBotica() {
  const botica = useAppStore(state => state.user.botica);
  return useMemo(() => readBoticaSettings(botica).itens, [botica]);
}

/** Fotos e PDF de uma receita ou de um exame já guardados. Vão direto para o espaço privado da conta. */
export function Arquivos({ registroId, arquivos }: { registroId: string; arquivos: readonly string[] }) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarArquivos();
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const [aberto, setAberto] = useState<{ arquivo: string; url: string } | null>(null);

  const juntar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    if (arquivos.length >= ARQUIVOS_MAX) return setErro(`Junte até ${ARQUIVOS_MAX} arquivos.`);
    setOcupado(true); setErro('');
    try {
      const { conteudo, tipo } = await prepararArquivo(arquivo);
      const { client, userId } = await conta.account();
      const enviado = await enviarArquivo(client as unknown as ClienteDeArquivos, userId, conteudo, tipo);
      try { loja().arquivosDoRegistro(registroId, [...arquivos, enviado]); } catch (e) { descartar([enviado]); throw e; }
    } catch (e) { setErro(erroDe(e)); } finally { setOcupado(false); }
  };
  const ver = async (arquivo: string) => {
    if (aberto?.arquivo === arquivo) return setAberto(null);
    if (!conta) return;
    setErro('');
    try {
      const { client } = await conta.account();
      const url = await urlDoArquivo(client as unknown as ClienteDeArquivos, arquivo);
      if (!url) return setErro('Não foi possível abrir o arquivo. Confira a internet.');
      if (tipoDoArquivo(arquivo) === 'pdf') window.open(url, '_blank', 'noopener,noreferrer');
      else setAberto({ arquivo, url });
    } catch (e) { setErro(erroDe(e)); }
  };
  const tirar = (arquivo: string, nome: string) => {
    if (!window.confirm(`Tirar ${nome}? O arquivo é apagado.`)) return;
    try { loja().arquivosDoRegistro(registroId, arquivos.filter(a => a !== arquivo)); descartar([arquivo]); setAberto(null); } catch (e) { setErro(erroDe(e)); }
  };

  return <fieldset className="enf-arquivos">
    <legend>Fotos e PDF</legend>
    {arquivos.length > 0 && <ul className="enf-lista">{arquivos.map((arquivo, i) => {
      const pdf = tipoDoArquivo(arquivo) === 'pdf', nome = `${pdf ? 'PDF' : 'Foto'} ${i + 1}`;
      return <li key={arquivo} className="enf-linha">
        <span className="enf-icone-tipo" aria-hidden="true">{pdf ? <FileText size={18} /> : <ImagemIcone size={18} />}</span>
        <span>{nome}</span>
        {conta && <button type="button" className="ds-elo" onClick={() => void ver(arquivo)}>{aberto?.arquivo === arquivo ? 'Fechar' : pdf ? 'Abrir' : 'Ver'}</button>}
        <button type="button" className="ds-elo" aria-label={`Tirar ${nome}`} onClick={() => tirar(arquivo, nome)}>Tirar</button>
      </li>;
    })}</ul>}
    {aberto && <img className="enf-foto" src={aberto.url} alt="Foto juntada" />}
    {conta ? arquivos.length < ARQUIVOS_MAX && <label className="ds-elo enf-arquivo">{ocupado ? 'Enviando…' : 'Juntar foto ou PDF'}
      <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={ocupado}
        onChange={e => { const arquivo = e.target.files?.[0]; e.target.value = ''; void juntar(arquivo); }} />
    </label> : <p className="enf-nota">Para juntar fotos e PDF, entre na sua conta.</p>}
    <small>Ficam num espaço privado da sua conta, até 5 MB cada. A exportação e a cópia de segurança não levam os arquivos.</small>
    <Erro texto={erro} />
  </fieldset>;
}

export function FormDeReceita({ id, problemaId, aoSalvar }: { id?: string; problemaId?: string; aoSalvar: () => void }) {
  const estado = useEnfermaria(), { hoje } = estado, abrir = useAbrirJanela(), navegar = useNavigate(), descartar = useDescartarArquivos();
  const itensDaBotica = useItensDaBotica();
  const [antiga] = useState(() => receitasDe(estado.registros).find(r => r.id === id));
  const atual = receitasDe(estado.registros).find(r => r.id === id) ?? antiga;
  const [dia, setDia] = useState(antiga?.dia ?? hoje), [validade, setValidade] = useState(antiga?.validade ?? '');
  const [profissionalId, setProfissionalId] = useState(antiga?.profissionalId), [esp, setEsp] = useState(antiga?.especialidade);
  const [problemas, setProblemas] = useState<string[]>(antiga?.problemas ?? (problemaId ? [problemaId] : []));
  const [ligados, setLigados] = useState<string[]>(antiga?.itensDaBotica ?? []), [texto, setTexto] = useState(antiga?.texto ?? '');
  const [erro, setErro] = useState('');
  const lista = problemasDe(estado.itens).filter(p => p.situacao !== 'resolvido' || problemas.includes(p.id));
  const visiveis = itensDaBotica.filter(item => !item.arquivado || ligados.includes(item.id));

  const montar = (): Receita => ({
    id: antiga?.id ?? id ?? novoId(), kind: 'receita', dia, validade: validade || undefined, profissionalId, especialidade: esp, problemas,
    itensDaBotica: [...ligados, ...(atual?.itensDaBotica ?? []).filter(item => !ligados.includes(item) && !(antiga?.itensDaBotica ?? []).includes(item))],
    texto, arquivos: atual?.arquivos,
  });
  const guardar = (): Receita | null => {
    const receita = montar(), falha = conferirReceita(receita);
    if (falha) { setErro(falha); return null; }
    try { loja().guardarReceita(receita); return receita; } catch (e) { setErro(erroDe(e)); return null; }
  };
  const naBotica = () => {
    const receita = guardar();
    if (receita) navegar(`/botica?receita=${encodeURIComponent(receita.id)}`);
  };
  const apagar = () => abrir({
    tipo: 'confirmar', titulo: 'Apagar esta receita?', rotulo: 'Apagar',
    texto: `As fotos e PDF dela vão junto. Os itens ${DA_BOTICA} ficam.`,
    aoConfirmar: () => descartar(loja().apagarReceitaDaEnfermaria(antiga!.id)),
  });

  return <form className="enf-form" onSubmit={e => { e.preventDefault(); if (guardar()) aoSalvar(); }}>
    <div className="enf-duas">
      <label className="ds-campo"><span>Dia da receita</span><CampoDeData rotulo="Dia da receita" required max={hoje} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></label>
      <label className="ds-campo"><span>Vale até (opcional)</span><CampoDeData rotulo="Vale até" min={dia || undefined} value={validade} onChange={valor => { setValidade(valor); setErro(''); }} /></label>
    </div>
    <EscolherProfissional valor={profissionalId} aoMudar={setProfissionalId} />
    <EscolherEspecialidade valor={esp} aoMudar={setEsp} parte={problemasDe(estado.itens).find(p => p.id === problemas[0])?.local} />
    {lista.length > 0 && <Escolha legenda="Para" varias marcadas={problemas} opcoes={lista.map(p => ({ id: p.id, nome: p.nome }))} aoAlternar={item => setProblemas(alternarEm(problemas, item))} />}
    <fieldset className="enf-escolha">
      <legend>{NA_BOTICA[0].toUpperCase() + NA_BOTICA.slice(1)}</legend>
      {visiveis.length > 0 && <Escolha legenda={`Itens ${DA_BOTICA} desta receita`} semLegenda varias marcadas={ligados}
        opcoes={visiveis.map(item => ({ id: item.id, nome: item.nome, icone: <Pill size={16} aria-hidden="true" /> }))} aoAlternar={item => setLigados(alternarEm(ligados, item))} />}
      <button type="button" className="ds-elo" onClick={naBotica}>Cadastrar {NA_BOTICA}</button>
      <small>Guarda a receita e abre o assistente {DA_BOTICA}. O item novo volta ligado a ela. O app não lê a receita nem preenche dose.</small>
    </fieldset>
    <label className="ds-campo"><span>Anotação (opcional)</span><textarea value={texto} maxLength={4000} onChange={e => setTexto(e.target.value)} /></label>
    {atual ? <Arquivos registroId={atual.id} arquivos={atual.arquivos ?? []} /> : <p className="enf-nota">Depois de guardar, dá para juntar a foto ou o PDF da receita.</p>}
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antiga && <button type="button" className="ds-elo" onClick={apagar}>Apagar receita</button>}
  </form>;
}

/** O resultado de um exame feito: o texto que a pessoa quiser e as fotos ou PDF do laudo. */
export function FormDeResultado({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const estado = useEnfermaria(), { hoje } = estado, abrir = useAbrirJanela();
  const exame = atendimentosDe(estado.registros).find(a => a.id === id);
  const [resultado, setResultado] = useState(exame?.resultado ?? ''), [em, setEm] = useState(exame?.resultadoEm ?? '');
  const [erro, setErro] = useState('');
  if (!exame) return <p className="enf-nota">Este exame não existe mais.</p>;
  return <form className="enf-form" onSubmit={e => {
    e.preventDefault();
    try { loja().guardarResultadoDoExame(id, { resultado, resultadoEm: em || undefined }); aoSalvar(); } catch (falha) { setErro(erroDe(falha)); }
  }}>
    <p className="enf-nota">{[exame.exame, exame.dia && `feito ${quando(exame.dia, hoje)}`].filter(Boolean).join(' · ') || tituloDoAtendimento(exame)}</p>
    <label className="ds-campo"><span>Saiu em (opcional)</span><CampoDeData rotulo="Saiu em" max={hoje} value={em} onChange={valor => { setEm(valor); setErro(''); }} /></label>
    <label className="ds-campo"><span>O que veio no resultado</span><textarea rows={5} value={resultado} maxLength={8000} onChange={e => setResultado(e.target.value)} />
      <small>Escreva como quiser. O app não diz se um valor está bom ou ruim: isso é com quem pediu o exame.</small></label>
    <Arquivos registroId={exame.id} arquivos={exame.arquivos ?? []} />
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'atendimento', id: exame.id })}>Editar o exame</button>
  </form>;
}

function LinhaDeReceita({ receita }: { receita: Receita }) {
  const { itens, hoje } = useEnfermaria(), abrir = useAbrirJanela(), botica = useItensDaBotica();
  const quem = profissionaisDe(itens).find(p => p.id === receita.profissionalId)?.nome ?? especialidade(receita.especialidade)?.nome;
  const validade = validadeDaReceita(receita, hoje);
  const nomes = receita.itensDaBotica.map(item => botica.find(b => b.id === item)?.nome).filter(Boolean);
  return <li><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'receita', id: receita.id })}>
    <span className="enf-icone-tipo" aria-hidden="true"><Pill size={18} /></span>
    <span><strong>{quem ? `Receita · ${quem}` : 'Receita'}</strong><small>{[nomes.join(', '), validade?.texto].filter(Boolean).join(' · ') || 'Sem itens ligados'}</small></span>
    <em>{quando(receita.dia, hoje)}{receita.arquivos?.length ? <small><Paperclip size={12} aria-label="com arquivo" /></small> : null}</em>
  </button></li>;
}

/** As receitas de um problema, para a página dele. */
export function ReceitasDoProblema({ problemaId }: { problemaId: string }) {
  const { registros } = useEnfermaria(), abrir = useAbrirJanela();
  const lista = receitasOrdenadas(registros).filter(r => r.problemas.includes(problemaId));
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Receitas</h2><div className="enf-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'receita', problemaId })}>Nova receita</button></div>
    {lista.length ? <ul className="enf-lista">{lista.map(r => <LinhaDeReceita key={r.id} receita={r} />)}</ul>
      : <p className="enf-nota">Receitas deste problema, com os itens {DA_BOTICA} que nasceram delas.</p>}
  </section>;
}

/**
 * O tratamento do problema: itens dos Elixires (direto ou pelas receitas) e ciclos da pessoa ligados a ele.
 * Ligar não muda pontos: cada item e cada ciclo paga como sempre pagou.
 */
export function TratamentoDoProblema({ problemaId }: { problemaId: string }) {
  const { itens, registros, habits, hoje } = useEnfermaria(), abrir = useAbrirJanela(), botica = useItensDaBotica();
  const problema = problemasDe(itens).find(p => p.id === problemaId);
  if (!problema) return null;
  const { elixires, ciclos } = tratamentoDoProblema(problema, registros, botica, habits as unknown as Habit[], hoje);
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">Tratamento</h2><div className="enf-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'tratamento', problemaId })}>Ligar</button></div>
    {elixires.length + ciclos.length === 0 ? <p className="enf-nota">Ligue os remédios {DA_BOTICA} e os ciclos que fazem parte do cuidado, como o exercício em casa. Cada um continua valendo como sempre.</p> : <ul className="enf-lista">
      {elixires.map(e => <li key={`e:${e.id}`}><Link className="enf-item" to="/botica">
        <span className="enf-icone-tipo" aria-hidden="true"><Pill size={18} /></span>
        <span><strong>{e.nome}</strong><small>{e.receita ? `Da receita de ${quando(e.receita, hoje)}` : 'Ligado ao problema'}</small></span>
      </Link></li>)}
      {ciclos.map(c => <li key={`c:${c.id}`}><Link className="enf-item" to="/ciclos">
        <span className="enf-icone-tipo" aria-hidden="true"><Repeat2 size={18} /></span>
        <span><strong>{c.titulo}</strong><small>Ciclo</small></span>
      </Link></li>)}
    </ul>}
  </section>;
}

/** Ligar e soltar itens dos Elixires e ciclos de um problema. Os itens que vêm de receitas se mudam na receita. */
export function FormDeTratamento({ problemaId, aoSalvar }: { problemaId: string; aoSalvar: () => void }) {
  const { itens, habits, hoje } = useEnfermaria(), botica = useItensDaBotica();
  const problema = problemasDe(itens).find(p => p.id === problemaId);
  const [itensLigados, setItens] = useState<string[]>(problema?.itensDaBotica ?? []);
  const [ciclosLigados, setCiclos] = useState<string[]>(problema?.ciclos ?? []);
  if (!problema) return <p className="enf-nota">Este problema não está mais aqui.</p>;
  const ativos = botica.filter(b => !b.arquivado || itensLigados.includes(b.id));
  const seus = (habits as unknown as Habit[]).filter(h => !h.parentId && h.sourceModule !== 'modulo_enfermaria'
    && (!h.recurrenceConfig?.until || String(h.recurrenceConfig.until).slice(0, 10) >= hoje || ciclosLigados.includes(h.id)));
  const salvar = () => {
    loja().guardarItemDaEnfermaria({ ...problema, itensDaBotica: itensLigados.length ? itensLigados : undefined, ciclos: ciclosLigados.length ? ciclosLigados : undefined });
    aoSalvar();
  };
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    {ativos.length > 0 ? <Escolha legenda={`Itens ${DA_BOTICA}`} varias marcadas={itensLigados} opcoes={ativos.map(b => ({ id: b.id, nome: b.nome }))} aoAlternar={id => setItens(alternarEm(itensLigados, id))} />
      : <p className="enf-nota">Nenhum item {NA_BOTICA} ainda.</p>}
    {seus.length > 0 ? <Escolha legenda="Seus ciclos" varias marcadas={ciclosLigados} opcoes={seus.map(h => ({ id: h.id, nome: h.title }))} aoAlternar={id => setCiclos(alternarEm(ciclosLigados, id))} />
      : <p className="enf-nota">Nenhum ciclo seu ainda. O exercício em casa, por exemplo, nasce nos Ciclos e se liga aqui.</p>}
    <p className="enf-nota">Ligar não muda pontos. Os itens que vêm de uma receita se mudam na receita.</p>
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
  </form>;
}

/** A aba Papéis: receitas e exames. */
export function Papeis() {
  const estado = useEnfermaria(), abrir = useAbrirJanela();
  const receitas = receitasOrdenadas(estado.registros), exames = examesNosPapeis(estado);
  return <>
    <section className="ds-moldura enf-secao">
      <h2 className="ds-titulo-ornado">Receitas</h2><div className="enf-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'receita' })}>Nova receita</button></div>
      {receitas.length ? <ul className="enf-lista">{receitas.map(r => <LinhaDeReceita key={r.id} receita={r} />)}</ul>
        : <p className="enf-nota">Guarde a receita com a foto ou o PDF e ligue os remédios que já estão {NA_BOTICA}.</p>}
    </section>
    <section className="ds-moldura enf-secao">
      <h2 className="ds-titulo-ornado">Exames</h2><div className="enf-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'atendimento', tipoDeAtendimento: 'exame' })}>Novo exame</button></div>
      {exames.length ? <ul className="enf-lista">{exames.map(({ exame, situacao }) => <li key={exame.id}>
        <button type="button" className="enf-item" onClick={() => abrir(situacao === 'feito' || situacao === 'com_resultado' ? { tipo: 'resultado', id: exame.id } : { tipo: 'atendimento', id: exame.id })}>
          <IconeDoTipo tipo="exame" />
          <span><strong>{exame.exame ?? tituloDoAtendimento(exame)}</strong><small>{NOMES_DO_EXAME[situacao]}{situacao === 'feito' ? ' · tocar para guardar' : ''}</small></span>
          <em>{exame.dia ? quando(exame.dia, estado.hoje) : ''}{exame.arquivos?.length ? <small><Paperclip size={12} aria-label="com arquivo" /></small> : null}</em>
        </button>
      </li>)}</ul> : <p className="enf-nota">Os exames marcados na Agenda aparecem aqui. Depois de feitos, guarde o resultado em texto, foto ou PDF.</p>}
    </section>
    <ResumoParaMedico />
  </>;
}

const PERIODOS = [{ id: '6', nome: '6 meses' }, { id: '12', nome: '1 ano' }, { id: '24', nome: '2 anos' }];

/**
 * O resumo para levar ao médico (fase 3): montado neste aparelho, só quando a pessoa pede. Nada é enviado.
 * As anotações não entram: são dela.
 */
function ResumoParaMedico() {
  const estado = useEnfermaria(), itensDaBotica = useItensDaBotica();
  const [aberto, setAberto] = useState(false), [meses, setMeses] = useState('12');
  const [corpo, setCorpo] = useState(true), [remedios, setRemedios] = useState(false), [aviso, setAviso] = useState('');
  const temRemedios = itensDaBotica.some(item => !item.arquivado);
  const texto = useMemo(() => aberto ? resumoParaMedico(estado, estado.hoje, {
    meses: Number(meses), corpo,
    remedios: remedios && temRemedios ? listaParaMedico(itensDaBotica, estado.hoje, item => resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig })) : undefined,
  }) : '', [aberto, estado, meses, corpo, remedios, temRemedios, itensDaBotica]);
  const copiar = () => {
    const pedido = navigator.clipboard?.writeText(texto);
    if (!pedido) { setAviso('Este navegador não deixou copiar. Selecione o texto e copie.'); return; }
    pedido.then(() => setAviso('Resumo copiado.'), () => setAviso('Não foi possível copiar. Selecione o texto e copie.'));
  };
  return <section className="ds-moldura enf-secao" aria-labelledby="enf-resumo">
    <h2 id="enf-resumo" className="ds-titulo-ornado">Resumo para o médico</h2>
    <div className="enf-acao">
      <button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={aberto} onClick={() => { setAberto(!aberto); setAviso(''); }}><FileText size={16} aria-hidden="true" />{aberto ? 'Fechar' : 'Montar'}</button>
    </div>
    {!aberto ? <p className="enf-nota">Problemas em aberto, atendimentos, exames com o resultado e receitas em validade, num texto para copiar.</p> : <div className="enf-form">
      <Escolha legenda="Atendimentos e exames de" marcadas={[meses]} opcoes={PERIODOS} aoAlternar={setMeses} />
      <Escolha legenda="Incluir" varias marcadas={[...(corpo ? ['corpo'] : []), ...(remedios ? ['remedios'] : [])]}
        opcoes={[{ id: 'corpo', nome: 'Partes ausentes e órgãos' }, ...(temRemedios ? [{ id: 'remedios', nome: `Remédios ${DA_BOTICA}` }] : [])]}
        aoAlternar={id => id === 'corpo' ? setCorpo(!corpo) : setRemedios(!remedios)} />
      <p className="enf-nota">Texto montado neste aparelho. Nada é enviado: copie e cole onde quiser. As anotações ficam de fora.</p>
      <pre className="enf-resumo" tabIndex={0} aria-label="Resumo para o médico">{texto}</pre>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={copiar}><ClipboardCopy size={16} aria-hidden="true" />Copiar</button>
      {aviso && <p className="enf-nota" role="status">{aviso}</p>}
    </div>}
  </section>;
}

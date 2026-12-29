/** Outras artes do Oráculo (ADR-031, fase 9). Runas, I Ching, geomancia e números o app ajuda a tirar; as demais a pessoa faz e só registra. Não dá pontos. */
import { Suspense, lazy, useState } from 'react';
import { BookOpen, Dices, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { useConfirmar } from '@/components/morada/useConfirmar';
import {
  ARTES, LIMITES_DA_CONSULTA, POSICOES_DAS_RUNAS, RESPOSTAS_DO_PENDULO, SENTIDO_DO_NUMERO, anoPessoal, artePorId, caminhoDeVida, jogarMoedas, lerLinhas, montarConsulta, numeroDoNome, resumoDaConsulta, tirarRunas,
  type Arte, type Consulta, type Numeros, type RespostaDoPendulo, type RunaTirada,
} from '@/lib/oraculo/outras-artes';
import { codigosValidos } from '@/lib/oraculo/figuras-da-terra';
import { RUNAS, runaPorId } from '@/lib/oraculo/runas-e-hexagramas';
import { diaPorExtenso } from './datas';
import { guardarRunasInvertidas, lerRunasInvertidas } from './preferencias';
import './outras-artes.css';

const FolhaDoHexagrama = lazy(() => import('@/components/altar/Hexagrama'));
const Geomancia = lazy(() => import('./GeomanciaNoOraculo'));
const LINHAS = [{ valor: 7, nome: 'Inteira' }, { valor: 8, nome: 'Partida' }, { valor: 9, nome: 'Inteira que muda' }, { valor: 6, nome: 'Partida que muda' }] as const;
const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);
const curto = (texto: string) => texto.length > 60 ? `${texto.slice(0, 57).trimEnd()}…` : texto;

export function OutrasArtes({ arte: pedida, hoje, consultas, aoEscolher, aoGuardar, aoApagar }: {
  arte: string; hoje: string; consultas: readonly Consulta[]; aoEscolher: (id: string) => void; aoGuardar: (consulta: Consulta) => void; aoApagar: (id: string) => void;
}) {
  const arte = artePorId(pedida) ?? ARTES[0], daqui = consultas.filter(item => item.arte === arte.id), [vez, setVez] = useState(0), [pedir, confirmacao] = useConfirmar();
  /** O que se riscou na página da geomancia chega pronto para guardar, uma vez só. */
  const { state } = useLocation(), vindas = !vez && arte.id === 'geomancia' && codigosValidos(state?.figuras) ? state.figuras as string[] : undefined;
  return <div className="orac-artes">
    <header className="orac-titulo"><h1>{arte.nome}</h1><p>{arte.oQue}</p></header>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Outras artes">{ARTES.map(item => <button key={item.id} type="button" aria-pressed={item.id === arte.id} onClick={() => aoEscolher(item.id)}>{item.nome}</button>)}</div>
    <NovaConsulta key={`${arte.id}-${vez}`} arte={arte} hoje={hoje} vindas={vindas} aoGuardar={consulta => { aoGuardar(consulta); setVez(vez + 1); if (vindas) aoEscolher(arte.id); toast('Consulta guardada.'); }} />
    {daqui.length > 0 && <section className="ds-moldura" aria-labelledby="orac-consultas">
      <h2 id="orac-consultas" className="ds-titulo-ornado">Suas consultas</h2>
      <ul className="orac-linhas">{daqui.map(item => <li key={item.id}><details className="orac-consulta">
        <summary><strong>{curto(resumoDaConsulta(item))}</strong><small>{[diaPorExtenso(item.dia, hoje), item.pergunta].filter(Boolean).join(' · ')}</small></summary>
        <div>
          {item.runas && <PedrasDasRunas runas={item.runas} />}
          {item.linhas && <Hexagrama linhas={item.linhas} />}
          {item.figuras && <Suspense fallback={null}><Geomancia figuras={item.figuras} /></Suspense>}
          {item.numeros && <ListaDeNumeros numeros={item.numeros} />}
          {item.onde && item.visto && <p>{item.visto}</p>}
          {!item.onde && item.visto && item.visto.length > 60 && <p>{item.visto}</p>}
          {item.anotacao && <p className="orac-anotacao-da-consulta">{item.anotacao}</p>}
          <button type="button" className="ds-elo" onClick={() => pedir({ titulo: 'Apagar esta consulta?', texto: 'Ela sai daqui e dos seus outros aparelhos.', acao: 'Apagar', aoConfirmar: () => aoApagar(item.id) })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
        </div>
      </details></li>)}</ul>
    </section>}
    {confirmacao}
    <p className="orac-nota orac-rodape">É um convite à reflexão: não prevê nada e não dá pontos. Só você vê.</p>
  </div>;
}

/** O lugar da sala da adivinhação que conta cada arte (ADR-031, seção 63). */
const NA_SALA: Partial<Record<Arte['id'], string>> = { espelho: 'espelho', borra: 'xicara', mao: 'mao', pendulo: 'pendulo', cartas: 'cartas', livro: 'livro' };

function NovaConsulta({ arte, hoje, vindas, aoGuardar }: { arte: Arte; hoje: string; vindas?: string[]; aoGuardar: (consulta: Consulta) => void }) {
  const { nascimento } = useAstrologia();
  const [pergunta, setPergunta] = useState(''), [dia, setDia] = useState(hoje), [noApp, setNoApp] = useState(!!vindas), [figuras, setFiguras] = useState(vindas ?? []), [erro, setErro] = useState('');
  const [runas, setRunas] = useState<RunaTirada[]>([]), [quantas, setQuantas] = useState<1 | 3>(1), [invertidas, setInvertidas] = useState(lerRunasInvertidas), [linhas, setLinhas] = useState<number[]>([]);
  const [data, setData] = useState(nascimento ?? ''), [nome, setNome] = useState(''), [resposta, setResposta] = useState<RespostaDoPendulo>(), [onde, setOnde] = useState(''), [visto, setVisto] = useState(''), [anotacao, setAnotacao] = useState('');
  const numeros: Numeros = Object.fromEntries(Object.entries({ caminho: caminhoDeVida(data), ano: anoPessoal(data, Number(hoje.slice(0, 4))), nome: numeroDoNome(nome) }).filter(([, valor]) => valor !== undefined));
  const deTirar = arte.id === 'runas' || arte.id === 'iching' || arte.id === 'geomancia', pronta = arte.id === 'runas' ? runas.length === quantas : arte.id === 'iching' ? linhas.length === 6 : arte.id === 'geomancia' ? figuras.length > 0 : true, aberta = deTirar && noApp && pronta;
  const guardar = () => {
    try { aoGuardar(montarConsulta({ arte: arte.id, dia, pergunta, noApp: deTirar && noApp || undefined, runas, linhas, figuras, numeros, resposta, onde, visto, anotacao }, { id: crypto.randomUUID(), agora: new Date(), hoje })); }
    catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para guardar.'); }
  };
  const alternarRuna = (id: string) => setRunas(runas.some(item => item.runa === id) ? runas.filter(item => item.runa !== id) : runas.length < quantas ? [...runas, { runa: id, invertida: false }] : runas);
  const recomecar = () => { setRunas([]); setLinhas([]); setFiguras([]); setNoApp(false); setErro(''); };

  return <form className="ds-moldura orac-nova-consulta" noValidate onSubmit={evento => { evento.preventDefault(); guardar(); }}>
    {arte.aviso && <p className="orac-nota">{arte.aviso}</p>}
    {arte.id !== 'numeros' && <label className="orac-campo ds-campo"><span>Sua pergunta (opcional)</span><input value={pergunta} maxLength={LIMITES_DA_CONSULTA.pergunta} readOnly={aberta} onChange={evento => setPergunta(evento.target.value)} placeholder="O que eu preciso olhar agora?" /></label>}

    {arte.id === 'runas' && <>
      {!aberta && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quantas runas">{([1, 3] as const).map(n => <button key={n} type="button" aria-pressed={quantas === n} onClick={() => { setQuantas(n); setRunas(runas.slice(0, n)); }}>{n === 1 ? 'Uma runa' : 'Três runas'}</button>)}</div>}
      {!runas.length && <label className="orac-marcar"><input type="checkbox" checked={invertidas} onChange={evento => { setInvertidas(evento.target.checked); guardarRunasInvertidas(evento.target.checked); }} /><span>Deixar sair runas invertidas, uma leitura moderna</span></label>}
      {!runas.length && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { setRunas(tirarRunas(quantas, invertidas)); setNoApp(true); }}><Dices size={16} aria-hidden="true" />{quantas === 1 ? 'Tirar uma runa' : 'Tirar três runas'}</button>}
      {!noApp && <details className="orac-ja-tirei"><summary>Já tirei as minhas</summary>
        <div className="orac-runas-grade" role="group" aria-label="Runas">{RUNAS.map(runa => <button key={runa.id} type="button" aria-pressed={runas.some(item => item.runa === runa.id)} aria-label={runa.nome} onClick={() => alternarRuna(runa.id)}><b aria-hidden="true">{runa.sinal}</b><small>{runa.nome}</small></button>)}</div>
        {runas.filter(item => !runaPorId(item.runa)!.simetrica).map(item => <label key={item.runa} className="orac-marcar"><input type="checkbox" checked={item.invertida} onChange={evento => setRunas(runas.map(outra => outra.runa === item.runa ? { ...outra, invertida: evento.target.checked } : outra))} /><span>{runaPorId(item.runa)!.nome} saiu invertida</span></label>)}
      </details>}
      {runas.length > 0 && <PedrasDasRunas runas={runas} />}
      <Link className="ds-elo" to="/altar?compendio=runas">Ver o que cada runa diz</Link>
    </>}

    {arte.id === 'iching' && <>
      {!linhas.length && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { setLinhas(jogarMoedas()); setNoApp(true); }}><Dices size={16} aria-hidden="true" />Jogar as moedas</button>}
      {!noApp && <details className="orac-ja-tirei"><summary>Já joguei as minhas</summary>
        <p className="orac-nota">Cara vale 3 e coroa, 2. Some as três moedas, seis vezes, começando pela linha de baixo.</p>
        {linhas.length < 6 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label={`Linha ${linhas.length + 1} de 6`}>{LINHAS.map(item => <button key={item.valor} type="button" onClick={() => setLinhas([...linhas, item.valor])}>{item.valor}: {item.nome}</button>)}</div>}
        {linhas.length > 0 && <p className="orac-nota" role="status">{linhas.length} de 6 linhas. <button type="button" className="ds-elo" onClick={() => setLinhas(linhas.slice(0, -1))}>Desfazer a última</button></p>}
      </details>}
      {linhas.length === 6 && <Hexagrama linhas={linhas} />}
      {!linhas.length && <Link className="ds-elo" to="/altar?iching=">Ver os 64 hexagramas</Link>}
    </>}

    {arte.id === 'geomancia' && <>
      <Suspense fallback={<p className="orac-nota">Alisando a areia…</p>}><Geomancia figuras={figuras} aoTerminar={(saidas, riscadas) => { setFiguras(saidas); setNoApp(riscadas); }} /></Suspense>
      {!noApp && figuras.length > 0 && <button type="button" className="ds-elo" onClick={recomecar}>Marcar de novo</button>}
      {!figuras.length && <Link className="ds-elo" to="/altar?geomancia=">Ver as 16 figuras</Link>}
    </>}

    {arte.id === 'numeros' && <>
      <label className="orac-campo ds-campo"><span>Data de nascimento</span><input type="date" value={data} max={hoje} onChange={evento => setData(evento.target.value)} /></label>
      <label className="orac-campo ds-campo"><span>Nome completo (opcional)</span><input value={nome} maxLength={120} autoComplete="off" onChange={evento => setNome(evento.target.value)} /></label>
      <ListaDeNumeros numeros={numeros} />
      <p className="orac-nota">Só os números ficam guardados, não a data nem o nome. Os sentidos mudam de uma tradição para outra.</p>
    </>}

    {arte.id === 'pendulo' && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Resposta">{RESPOSTAS_DO_PENDULO.map(item => <button key={item.id} type="button" aria-pressed={resposta === item.id} onClick={() => setResposta(item.id)}>{item.nome}</button>)}</div>}
    {NA_SALA[arte.id] && <Link className="ds-elo" to={`/altar?videncia=${NA_SALA[arte.id]}`}>De onde vem e como olhar</Link>}
    {(arte.id === 'livro' || arte.id === 'espelho') && <label className="orac-campo ds-campo"><span>{arte.id === 'livro' ? 'Que livro?' : 'Onde você olhou?'}</span><input value={onde} maxLength={LIMITES_DA_CONSULTA.onde} onChange={evento => setOnde(evento.target.value)} placeholder={arte.id === 'livro' ? 'O livro e a página' : 'Copo de água, espelho, vela'} /></label>}
    {arte.visto && <label className="orac-campo ds-campo"><span>{arte.visto}</span><textarea rows={3} value={visto} maxLength={LIMITES_DA_CONSULTA.texto} onChange={evento => setVisto(evento.target.value)} /></label>}

    <label className="orac-campo ds-campo"><span>O que isso diz a você? (opcional)</span><textarea rows={3} value={anotacao} maxLength={LIMITES_DA_CONSULTA.texto} onChange={evento => setAnotacao(evento.target.value)} /></label>
    {!noApp && <label className="orac-campo ds-campo"><span>Dia</span><input type="date" value={dia} max={hoje} onChange={evento => setDia(evento.target.value)} /></label>}
    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <div className="orac-acoes"><button type="submit" className="ds-botao" data-tipo={deTirar && !pronta ? 'secundario' : 'primario'} disabled={!pronta}>Guardar</button>{aberta && <button type="button" className="ds-elo" onClick={recomecar}>Não guardar</button>}</div>
  </form>;
}

const PedrasDasRunas = ({ runas }: { runas: readonly RunaTirada[] }) => { const posicoes = POSICOES_DAS_RUNAS[runas.length as 1 | 3]; return <ul className="orac-runas" role="status">{runas.map((item, i) => { const runa = runaPorId(item.runa)!; return <li key={item.runa}>
  <img className="orac-runa-pedra" data-invertida={item.invertida ? '' : undefined} src={`/compendio/runas/${runa.id}.webp`} alt="" width={320} height={320} decoding="async" /><div>{posicoes && <small>{posicoes[i]}</small>}<strong>{runa.nome}{item.invertida && ', invertida'}</strong><span>{maiuscula(runa.sentido)}</span></div></li>; })}</ul>; };

function Hexagrama({ linhas }: { linhas: readonly number[] }) {
  const [lendo, setLendo] = useState(false), { hexagrama, mutaveis, seguinte } = lerLinhas(linhas), desenho = (valores: readonly boolean[], muda: readonly number[] = []) => <span className="orac-hexagrama" aria-hidden="true">{valores.map((inteira, i) => <i key={i} data-inteira={inteira ? '' : undefined} data-muda={muda.includes(i + 1) ? '' : undefined} />)}</span>;
  return <div className="orac-iching" role="status">
    <div>{desenho(linhas.map(valor => valor % 2 === 1), mutaveis)}<p><small>Hexagrama {hexagrama.numero}</small><strong>{hexagrama.nome}</strong><span lang="zh">{hexagrama.chines}</span> <span>{hexagrama.pinyin}</span></p></div>
    {seguinte && <div>{desenho(linhas.map(valor => valor === 6 || valor === 7))}<p><small>Rumo ao {seguinte.numero}</small><strong>{seguinte.nome}</strong><span lang="zh">{seguinte.chines}</span> <span>{seguinte.pinyin}</span></p></div>}
    <p className="orac-nota">{mutaveis.length ? `${mutaveis.length === 1 ? 'Linha que muda' : 'Linhas que mudam'}, de baixo para cima: ${mutaveis.join(', ')}.` : 'Nenhuma linha muda.'}</p>
    <button type="button" className="ds-elo" onClick={() => setLendo(true)}><BookOpen size={16} aria-hidden="true" />Ler o que ele diz</button>
    {lendo && <Suspense fallback={null}><FolhaDoHexagrama numeros={[hexagrama.numero, ...(seguinte ? [seguinte.numero] : [])]} aoFechar={() => setLendo(false)} /></Suspense>}
  </div>;
}

const ListaDeNumeros = ({ numeros }: { numeros: Numeros }) => { const lista = ([['caminho', 'Caminho de vida'], ['ano', 'Ano pessoal'], ['nome', 'Nome']] as const).filter(([chave]) => numeros[chave]); return lista.length ? <ul className="orac-numeros" role="status">{lista.map(([chave, rotulo]) => <li key={chave}><b>{numeros[chave]}</b><span><small>{rotulo}</small>{maiuscula(SENTIDO_DO_NUMERO[numeros[chave]!])}</span></li>)}</ul> : null; };

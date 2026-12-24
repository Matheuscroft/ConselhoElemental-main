import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Feather, PenLine, Shuffle, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES } from '@/lib/listas/tipos';
import { CONVITES, TEXTO_DA_PAGINA, acharPaginas, nesteDia, paginasDe, previa, rotaDaPagina, type Pagina } from '@/lib/meu-diario/regras';
import { useAppStore } from '@/stores/appStore';

const PEDE_BUSCA = 8, POR_VEZ = 40, PAUSA = 1500;
const MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const nomeDoMes = (mes: string) => { const nome = MES.format(new Date(`${mes}-15T12:00:00`)); return nome[0].toUpperCase() + nome.slice(1); };

/** As páginas por mês, da mais nova para a mais antiga. */
export function Paginas() {
  const paginas = paginasDe(useAppStore(state => state.listasItens)), navegar = useNavigate(), hoje = dailyDateKey(new Date()), [busca, setBusca] = useState(''), [quantas, setQuantas] = useState(POR_VEZ);
  const achadas = acharPaginas(paginas, busca), visiveis = achadas.slice(0, quantas), meses = [...new Set(visiveis.map(item => item.pagina.dia.slice(0, 7)))], lembrancas = busca.trim() ? [] : nesteDia(paginas, hoje);
  const linha = (item: Pagina) => <li key={item.id}><Link className="carr-linha" to={rotaDaPagina(item.id)}><span><small>{item.pagina.dia === hoje ? 'Hoje' : dataCurta(item.pagina.dia)}</small><strong>{item.nome}</strong>{previa(item) && <small className="md-previa">{previa(item)}</small>}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>;
  return <>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => navegar(rotaDaPagina(crypto.randomUUID()))}><PenLine size={18} aria-hidden="true" />Escrever</button></div>
    {lembrancas.length > 0 && <section className="ds-moldura" aria-labelledby="md-neste-dia"><h2 id="md-neste-dia" className="ds-titulo-ornado">Neste dia</h2><ul className="liceu-lista liceu-fios">{lembrancas.map(linha)}</ul></section>}
    {!paginas.length && <section className="ds-moldura" aria-label="Páginas"><div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Feather size={26} /></i><h2>Um lugar só para escrever</h2><p>Sem nota, sem régua e sem obrigação de todo dia. Só você vê.</p></div></section>}
    {paginas.length >= PEDE_BUSCA && <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} autoComplete="off" onChange={evento => { setBusca(evento.target.value); setQuantas(POR_VEZ); }} /></label>}
    {paginas.length > 0 && !achadas.length && <p className="liceu-nota">Nenhuma página com essa busca.</p>}
    {meses.map(mes => <section key={mes} className="ds-moldura" aria-labelledby={`md-${mes}`}><h2 id={`md-${mes}`} className="ds-titulo-ornado">{nomeDoMes(mes)}</h2><ul className="liceu-lista liceu-fios">{visiveis.filter(item => item.pagina.dia.startsWith(mes)).map(linha)}</ul></section>)}
    {achadas.length > quantas && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setQuantas(quantas + POR_VEZ)}>Mostrar mais</button></div>}
  </>;
}

/** A folha de escrever. Guarda sozinha: a cada pausa, ao sair da tela e quando o app vai para o fundo. */
export function FolhaDeEscrever({ id, aoSair }: { id: string; aoSair: () => void }) {
  // Só o que estava guardado ao abrir: depois, quem manda é o que está escrito na tela.
  const [guardada] = useState(() => paginasDe(useAppStore.getState().listasItens).find(item => item.id === id)), hoje = dailyDateKey(new Date());
  const [titulo, setTitulo] = useState(guardada?.pagina.titulo ?? ''), [texto, setTexto] = useState(guardada?.pagina.texto ?? ''), [dia, setDia] = useState(guardada?.pagina.dia ?? hoje), [estado, setEstado] = useState<'nova' | 'escrevendo' | 'guardada'>(guardada ? 'guardada' : 'nova'), [erro, setErro] = useState(''), [convite, setConvite] = useState(-1);
  const [pedir, confirmacao] = useConfirmar(), campo = useRef<HTMLTextAreaElement>(null), atual = useRef({ titulo, texto, dia }), pendente = useRef(false);
  const guardar = useCallback(() => {
    if (!pendente.current || !atual.current.texto.trim()) return;
    const falha = tentar(() => useAppStore.getState().guardarPagina(id, atual.current));
    setErro(falha);
    if (!falha) { pendente.current = false; setEstado('guardada'); }
  }, [id]);
  const mudar = (parte: Partial<typeof atual.current>) => { atual.current = { ...atual.current, ...parte }; pendente.current = true; setEstado('escrevendo'); };
  useEffect(() => { if (estado !== 'escrevendo') return; const espera = setTimeout(guardar, PAUSA); return () => clearTimeout(espera); }, [estado, titulo, texto, dia, guardar]);
  useEffect(() => {
    const sair = () => { if (document.visibilityState === 'hidden') guardar(); };
    document.addEventListener('visibilitychange', sair); window.addEventListener('pagehide', guardar);
    return () => { document.removeEventListener('visibilitychange', sair); window.removeEventListener('pagehide', guardar); guardar(); };
  }, [guardar]);
  // O campo cresce com o texto: a página rola, e não uma caixinha dentro dela.
  useEffect(() => { const alvo = campo.current; if (alvo) { alvo.style.blockSize = 'auto'; alvo.style.blockSize = `${alvo.scrollHeight + 2}px`; } }, [texto]);
  const apagar = () => pedir({ titulo: 'Apagar esta página?', acao: 'Apagar', texto: 'O que está escrito nela some. Não dá para desfazer.', aoConfirmar: () => { pendente.current = false; useAppStore.getState().apagarPagina(id); aoSair(); } });
  return <section className="ds-moldura md-folha" aria-label="Página do diário">
    <CampoDeData rotulo="Dia desta página" value={dia} max={hoje} onChange={novo => { if (novo) { setDia(novo); mudar({ dia: novo }); } }} />
    <label className="ds-campo"><span className="sr-only">Título (opcional)</span><input className="md-titulo" value={titulo} maxLength={LIMITES.nome} autoComplete="off" placeholder="Título, se quiser" onChange={evento => { setTitulo(evento.target.value); mudar({ titulo: evento.target.value }); }} /></label>
    <label className="ds-campo"><span className="sr-only">Texto</span><textarea ref={campo} className="md-texto" value={texto} maxLength={TEXTO_DA_PAGINA} rows={10} placeholder={convite < 0 ? 'Escreva o que quiser' : CONVITES[convite]} onChange={evento => { setTexto(evento.target.value); mudar({ texto: evento.target.value }); }} /></label>
    {!texto && <button type="button" className="ds-elo md-convite" onClick={() => { setConvite((convite < 0 ? Math.floor(Math.random() * CONVITES.length) : convite + 1) % CONVITES.length); campo.current?.focus(); }}><Shuffle size={16} aria-hidden="true" />{convite < 0 ? 'Sem ideia? Uma pergunta' : 'Outra pergunta'}</button>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <p className="liceu-nota" role="status">{!texto.trim() ? estado === 'nova' ? 'Guarda sozinha enquanto você escreve.' : 'Página vazia não é guardada. Para tirar a página, use Apagar.' : estado === 'guardada' ? 'Guardada.' : 'Escrevendo…'}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => { guardar(); aoSair(); }}>Pronto</button>
      {estado !== 'nova' && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    {confirmacao}
  </section>;
}

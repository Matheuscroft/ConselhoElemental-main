import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { Move, Pencil, Plus, X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import {
  adicionarCartao, cartaoDe, cartoesAusentes, deslocarCartao, lerPainel, linhasUsadas, moverCartao, mudarTamanho, paraGravar, removerCartao, tamanhoDe, tamanhoPor,
  COLUNAS, type CartaoId, type CartaoNoPainel, type PainelSantuario as Painel, type TamanhoCartao,
} from '@/lib/santuario/painel';
import { CartaoAstrolabio } from './CartaoAstrolabio';
import { CartaoBotica } from './CartaoBotica';
import { CartaoCaldeirao } from './CartaoCaldeirao';
import { CartaoHidratacao } from './CartaoHidratacao';
import { CartaoIdiomas } from './CartaoIdiomas';
import { CartaoLacos } from './CartaoLacos';
import { CartaoEnfermaria } from './CartaoEnfermaria';
import { CartaoCiclo } from './CartaoCiclo';
import { CartaoOnda } from './CartaoOnda';
import { cicloLigado } from '@/lib/enfermaria/ciclo-menstrual';
import { temVicioLigado } from '@/lib/enfermaria/vicios';
import { CartaoAtelie } from './CartaoAtelie';
import { CartaoJardim } from './CartaoJardim';
import { CartaoAltar } from './CartaoAltar';
import { CartaoSopro } from './CartaoSopro';
import { CartaoBestiario } from './CartaoBestiario';
import { CartaoMorada } from './CartaoMorada';
import { CartaoArcadia } from './CartaoArcadia';
import { CartaoEspelho } from './CartaoEspelho';
import { CartaoListas } from './CartaoListas';
import { CartaoLiceu } from './CartaoLiceu';
import { CartaoCofre } from './CartaoCofre';
import { CartaoChakras } from './CartaoChakras';
import { CartaoOraculo } from './CartaoOraculo';
import { CartaoLeitura } from './CartaoLeitura';
import { CartaoMare } from './CartaoMare';
import { CartaoMetas } from './CartaoMetas';
import { CartaoRepouso } from './CartaoRepouso';
import { CartaoOficio } from './CartaoOficio';
import { CartaoTreino } from './CartaoTreino';
import { horizonteDoModulo } from '@/lib/horizonte';
import './painel-santuario.css';

const CORPOS: Record<CartaoId, (props: { tamanho: TamanhoCartao }) => ReactElement> = { botica: CartaoBotica, treino: CartaoTreino, hidratacao: CartaoHidratacao, leitura: CartaoLeitura, mare: CartaoMare, oficio: CartaoOficio, repouso: CartaoRepouso, alimentacao: CartaoCaldeirao, idiomas: CartaoIdiomas, oraculo: CartaoOraculo, metas: CartaoMetas, astrolabio: CartaoAstrolabio, cofre: CartaoCofre, chakras: CartaoChakras, liceu: CartaoLiceu, lacos: CartaoLacos, enfermaria: CartaoEnfermaria, ciclo: CartaoCiclo, onda: CartaoOnda, atelie: CartaoAtelie, morada: CartaoMorada, espelho: CartaoEspelho, arcadia: CartaoArcadia, listas: CartaoListas, jardim: CartaoJardim, bestiario: CartaoBestiario, altar: CartaoAltar, sopro: CartaoSopro };
/** O cartão acende os botões na cor do seu módulo; estes quatro têm no painel um nome diferente do endereço. */
const MODULO: Partial<Record<CartaoId, string>> = { alimentacao: 'caldeirao', leitura: 'biblioteca', treino: 'treinos', ciclo: 'enfermaria' };
/** A arte de fundo de cada cartão: um recorte pequeno (384 px) da capa do próprio módulo. Os outros desenham a sua. */
const ARTE: Partial<Record<CartaoId, string>> = { treino: 'treino', leitura: 'leitura', oficio: 'oficio', metas: 'metas', astrolabio: 'astrolabio', cofre: 'cofre', liceu: 'liceu' };
const SEGURAR_MS = 450, TOLERANCIA_PX = 8, LIMIAR = 0.4;

interface Gesto {
  tipo: 'mover' | 'esticar';
  id: CartaoId; pointerId: number; x: number; y: number;
  col: number; linha: number; colunas: number; linhas: number;
  eixo?: 'x' | 'y'; sinal?: 1 | -1;
  deslocX: number; deslocY: number;
}

/**
 * Os cartões do Santuário, como os widgets de um celular: segure um cartão para organizar, arraste para outra célula
 * (inclusive a coluna da direita) e puxe as bordas para mudar o tamanho, de 1×1 até 2×2. Enquanto organiza, mexe num rascunho;
 * "Concluir" grava em `user.painelSantuario`. Pelo teclado: setas movem, Shift e setas redimensionam.
 */
export function PainelSantuario() {
  const gravado = useAppStore(state => state.user.painelSantuario), updateUser = useAppStore(state => state.updateUser);
  // O cartão do ciclo e o da onda só aparecem com eles ligados, mesmo que o painel gravado ainda os tenha.
  const comCiclo = useAppStore(state => cicloLigado(state.saudeRegistros)), comOnda = useAppStore(state => temVicioLigado(state.saudeRegistros));
  const painel = useMemo(() => { const lido = lerPainel(gravado), semCiclo = comCiclo ? lido : removerCartao(lido, 'ciclo'); return comOnda ? semCiclo : removerCartao(semCiclo, 'onda'); }, [gravado, comCiclo, comOnda]);
  const [rascunho, setRascunho] = useState<Painel | null>(null);
  const [gesto, setGesto] = useState<Gesto | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const grade = useRef<HTMLUListElement>(null);
  const segurando = useRef<{ id: CartaoId; pointerId: number; x: number; y: number; timer: number } | null>(null);
  const bloquearClique = useRef(false);
  const editando = rascunho !== null;
  const atual = rascunho ?? painel;

  const mudar = (proximo: Painel, texto?: string) => { setRascunho(proximo); if (texto) setAnuncio(texto); };
  const concluir = () => { if (rascunho) updateUser({ painelSantuario: paraGravar(rascunho) }); setRascunho(null); setGesto(null); setAnuncio('Painel salvo.'); };
  const cancelar = () => { setRascunho(null); setGesto(null); setAnuncio('Alterações descartadas.'); };
  const posicaoDe = (id: CartaoId, de: Painel) => de.cartoes.find(c => c.id === id);

  /** A grade, medida na hora: largura de uma coluna e altura de uma linha, cada uma com o vão. */
  const passos = () => {
    const el = grade.current;
    if (!el) return { x: 160, y: 168 };
    const caixa = el.getBoundingClientRect(), estilo = getComputedStyle(el);
    const vaoX = parseFloat(estilo.columnGap) || 12, vaoY = parseFloat(estilo.rowGap) || 12, linha = parseFloat(estilo.gridAutoRows) || 156;
    return { x: (caixa.width - vaoX) / COLUNAS + vaoX, y: linha + vaoY };
  };

  // Durante um gesto de toque, o navegador não pode rolar a página por baixo do dedo.
  useEffect(() => {
    if (!gesto) return undefined;
    const parar = (evento: TouchEvent) => { if (evento.cancelable) evento.preventDefault(); };
    document.addEventListener('touchmove', parar, { passive: false });
    return () => document.removeEventListener('touchmove', parar);
  }, [gesto]);
  useEffect(() => () => { if (segurando.current) window.clearTimeout(segurando.current.timer); }, []);

  // Aperto: em celular estreito ou com a fonte do sistema maior, o título ou o texto de um cartão de uma coluna pode não caber.
  // Mede o que de fato coube e sobe um degrau (data-aperto 1, depois 2) até caber; o CSS diminui o título e o selo, e o ícone fica.
  useLayoutEffect(() => {
    const el = grade.current;
    if (!el) return undefined;
    const ajustar = () => {
      el.querySelectorAll<HTMLElement>('.sp-cartao').forEach(cartao => {
        const titulo = cartao.querySelector('h3'), corpo = cartao.querySelector<HTMLElement>('.sp-corpo');
        if (!titulo || !corpo || !(cartao.dataset.tamanho === '1x1' || cartao.dataset.tamanho === '1x2')) { delete cartao.dataset.aperto; return; }
        const cabe = () => titulo.scrollWidth <= titulo.clientWidth && corpo.scrollHeight <= corpo.clientHeight;
        delete cartao.dataset.aperto;
        for (const nivel of ['1', '2']) { if (cabe()) break; cartao.dataset.aperto = nivel; }
      });
    };
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(el);
    void document.fonts?.ready.then(ajustar);
    return () => observador.disconnect();
  });

  const comecarMover = (id: CartaoId, pointerId: number, x: number, y: number, de: Painel) => {
    const cartao = posicaoDe(id, de);
    if (!cartao) return;
    const { colunas, linhas } = tamanhoDe(cartao.tamanho);
    setGesto({ tipo: 'mover', id, pointerId, x, y, col: cartao.col, linha: cartao.linha, colunas, linhas, deslocX: 0, deslocY: 0 });
  };

  const aoApertarCartao = (evento: PointerEvent<HTMLLIElement>, id: CartaoId) => {
    if ((evento.target as HTMLElement).closest('.sp-tirar, .sp-puxador') || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    const el = evento.currentTarget, { pointerId, clientX: x, clientY: y } = evento;
    if (editando) { el.setPointerCapture(pointerId); comecarMover(id, pointerId, x, y, atual); return; }
    // Fora do modo organizar, só segurar entra nele; um toque curto segue para o link do cartão.
    if (segurando.current) window.clearTimeout(segurando.current.timer);
    const timer = window.setTimeout(() => {
      segurando.current = null; bloquearClique.current = true;
      navigator.vibrate?.(12);
      try { el.setPointerCapture(pointerId); } catch { /* o dedo já saiu */ }
      setRascunho(painel); setAnuncio(`${cartaoDe(id).titulo}: organizando o painel.`);
      comecarMover(id, pointerId, x, y, painel);
    }, SEGURAR_MS);
    segurando.current = { id, pointerId, x, y, timer };
  };

  const soltar = () => {
    if (segurando.current) { window.clearTimeout(segurando.current.timer); segurando.current = null; }
    if (gesto) setAnuncio(`${cartaoDe(gesto.id).titulo}: posição e tamanho atualizados.`);
    setGesto(null);
    // Se o dedo soltou sem clicar (segurar e largar), o clique que viria depois não deve abrir o cartão.
    if (bloquearClique.current) window.setTimeout(() => { bloquearClique.current = false; }, 0);
  };

  const aoMover = (evento: PointerEvent<HTMLElement>) => {
    const espera = segurando.current;
    if (espera && Math.hypot(evento.clientX - espera.x, evento.clientY - espera.y) > TOLERANCIA_PX) { window.clearTimeout(espera.timer); segurando.current = null; }
    if (!gesto || gesto.pointerId !== evento.pointerId) return;
    const dx = evento.clientX - gesto.x, dy = evento.clientY - gesto.y, passo = passos();
    if (gesto.tipo === 'mover') {
      const col = Math.max(0, Math.min(COLUNAS - gesto.colunas, Math.round(gesto.col + dx / passo.x)));
      const linha = Math.max(0, Math.round(gesto.linha + dy / passo.y));
      const proximo = moverCartao(atual, gesto.id, col, linha);
      if (proximo !== atual) setRascunho(proximo);
      const agora = posicaoDe(gesto.id, proximo);
      setGesto({ ...gesto, deslocX: dx - ((agora?.col ?? col) - gesto.col) * passo.x, deslocY: dy - ((agora?.linha ?? linha) - gesto.linha) * passo.y });
      return;
    }
    // Esticar: a borda arrastada decide quantas colunas ou linhas o cartão ocupa, dentro do que o cartão aceita.
    const delta = gesto.eixo === 'x' ? dx * (gesto.sinal ?? 1) / passo.x : dy / passo.y;
    const variacao = delta > LIMIAR ? 1 : delta < -LIMIAR ? -1 : 0;
    const colunas = gesto.eixo === 'x' ? Math.max(1, Math.min(2, gesto.colunas + variacao)) : gesto.colunas;
    const linhas = gesto.eixo === 'y' ? Math.max(1, Math.min(2, gesto.linhas + variacao)) : gesto.linhas;
    const tamanho = tamanhoPor(colunas, linhas), cartao = posicaoDe(gesto.id, atual);
    if (cartao && cartao.tamanho !== tamanho && cartaoDe(gesto.id).tamanhos.includes(tamanho)) {
      const proximo = mudarTamanho(atual, gesto.id, tamanho);
      if (proximo !== atual) setRascunho(proximo);
    }
  };

  const aoApertarBorda = (evento: PointerEvent<HTMLButtonElement>, cartao: CartaoNoPainel, eixo: 'x' | 'y') => {
    evento.stopPropagation();
    evento.currentTarget.setPointerCapture(evento.pointerId);
    const { colunas, linhas } = tamanhoDe(cartao.tamanho);
    setGesto({ tipo: 'esticar', id: cartao.id, pointerId: evento.pointerId, x: evento.clientX, y: evento.clientY, col: cartao.col, linha: cartao.linha, colunas, linhas, eixo, sinal: colunas === 1 && cartao.col === 1 ? -1 : 1, deslocX: 0, deslocY: 0 });
  };

  const aoTeclar = (evento: KeyboardEvent, cartao: CartaoNoPainel) => {
    const passo = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number] | undefined>)[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const titulo = cartaoDe(cartao.id).titulo;
    if (evento.shiftKey) {
      const { colunas, linhas } = tamanhoDe(cartao.tamanho);
      const proximo = mudarTamanho(atual, cartao.id, tamanhoPor(Math.max(1, Math.min(2, colunas + passo[0])), Math.max(1, Math.min(2, linhas + passo[1]))));
      if (proximo !== atual) mudar(proximo, `${titulo}: tamanho ${posicaoDe(cartao.id, proximo)?.tamanho.replace('x', ' por ')}.`);
      return;
    }
    const proximo = deslocarCartao(atual, cartao.id, passo[0], passo[1]);
    if (proximo !== atual) { const agora = posicaoDe(cartao.id, proximo); mudar(proximo, `${titulo}: coluna ${(agora?.col ?? 0) + 1}, linha ${(agora?.linha ?? 0) + 1}.`); }
  };

  const ausentes = cartoesAusentes(atual, ['sopro', ...(comCiclo ? ['ciclo' as const] : []), ...(comOnda ? ['onda' as const] : [])]);
  const linhas = linhasUsadas(atual) + (editando ? 1 : 0);
  // Organizando, as células livres aparecem tracejadas: é onde um cartão pode cair.
  const vagas: Array<[number, number]> = [];
  if (editando) for (let linha = 0; linha < linhas; linha++) for (let col = 0; col < COLUNAS; col++) {
    const ocupada = atual.cartoes.some(k => { const t = tamanhoDe(k.tamanho); return col >= k.col && col < k.col + t.colunas && linha >= k.linha && linha < k.linha + t.linhas; });
    if (!ocupada) vagas.push([col, linha]);
  }
  return <section className="sp-painel" aria-labelledby="sp-titulo">
    <div className="ds-secao"><h2 id="sp-titulo">Seu painel</h2>
      {editando
        ? <span className="sp-organizando">Organizando</span>
        : <button type="button" className="ds-elo" onClick={() => setRascunho(painel)}><Pencil size={16} aria-hidden="true" />Organizar</button>}
    </div>
    <p className="sp-anuncio" role="status" aria-live="polite">{anuncio}</p>
    {atual.cartoes.length === 0 && <p className="ds-nota sp-vazio">{editando ? 'Nenhum cartão no painel. Adicione um abaixo.' : 'Seu painel está vazio. Toque em Organizar para adicionar cartões.'}</p>}
    <ul className="sp-grade" ref={grade} data-editando={editando ? '' : undefined} style={{ gridTemplateRows: linhas ? `repeat(${linhas}, var(--sp-linha))` : undefined }}>
      {vagas.map(([col, linha]) => <li key={`vaga-${col}-${linha}`} className="sp-vaga" aria-hidden="true" style={{ gridColumn: `${col + 1}`, gridRow: `${linha + 1}` }} />)}
      {atual.cartoes.map(cartao => {
        const info = cartaoDe(cartao.id), Corpo = CORPOS[cartao.id], medida = tamanhoDe(cartao.tamanho);
        const movendo = gesto?.tipo === 'mover' && gesto.id === cartao.id;
        const aceitaLargura = info.tamanhos.some(t => tamanhoDe(t).colunas !== medida.colunas && tamanhoDe(t).linhas === medida.linhas);
        const aceitaAltura = info.tamanhos.some(t => tamanhoDe(t).linhas !== medida.linhas && tamanhoDe(t).colunas === medida.colunas);
        const ladoX = medida.colunas === 1 && cartao.col === 1 ? 'esquerda' : 'direita';
        return <li key={cartao.id} className="sp-cartao ds-pane ep-painel material-pedra" data-cartao={cartao.id} data-horizonte={horizonteDoModulo(MODULO[cartao.id] ?? cartao.id)} data-tamanho={cartao.tamanho} data-luz
          data-arrastando={movendo ? '' : undefined}
          style={{ gridColumn: `${cartao.col + 1} / span ${medida.colunas}`, gridRow: `${cartao.linha + 1} / span ${medida.linhas}`,
            ...(movendo ? { transform: `translate(${gesto.deslocX}px, ${gesto.deslocY}px) scale(1.03)` } : {}) }}
          onPointerDown={evento => aoApertarCartao(evento, cartao.id)} onPointerMove={aoMover}
          onPointerUp={soltar} onPointerCancel={soltar} onContextMenu={evento => evento.preventDefault()}
          onClickCapture={evento => { if (bloquearClique.current) { evento.preventDefault(); evento.stopPropagation(); bloquearClique.current = false; } }}>
          {ARTE[cartao.id] && <span className="sp-arte" aria-hidden="true"><img src={`/painel/${ARTE[cartao.id]}.webp`} alt="" loading="lazy" decoding="async" /></span>}
          <div className="sp-conteudo" ref={el => { if (el) { if (editando) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } }}><Corpo tamanho={cartao.tamanho} /></div>
          {editando && <div className="sp-edicao">
            <button type="button" className="sp-alca"
              aria-label={`Ajustar ${info.titulo}. Setas movem; Shift e setas mudam o tamanho. Agora ${cartao.tamanho.replace('x', ' por ')}, coluna ${cartao.col + 1}, linha ${cartao.linha + 1}.`}
              onKeyDown={evento => aoTeclar(evento, cartao)}><Move size={16} aria-hidden="true" /></button>
            <button type="button" className="sp-tirar" aria-label={`Tirar ${info.titulo} do painel`} onClick={() => mudar(removerCartao(atual, cartao.id), `${info.titulo} saiu do painel.`)}><X size={16} aria-hidden="true" /></button>
            {aceitaLargura && <button type="button" tabIndex={-1} className="sp-puxador" data-eixo="x" data-lado={ladoX} aria-label={`Puxar para mudar a largura de ${info.titulo}`}
              onPointerDown={evento => aoApertarBorda(evento, cartao, 'x')} onPointerMove={aoMover} onPointerUp={soltar} onPointerCancel={soltar}><i aria-hidden="true" /></button>}
            {aceitaAltura && <button type="button" tabIndex={-1} className="sp-puxador" data-eixo="y" aria-label={`Puxar para mudar a altura de ${info.titulo}`}
              onPointerDown={evento => aoApertarBorda(evento, cartao, 'y')} onPointerMove={aoMover} onPointerUp={soltar} onPointerCancel={soltar}><i aria-hidden="true" /></button>}
          </div>}
        </li>;
      })}
    </ul>
    {editando && ausentes.length > 0 && <div className="sp-ausentes"><small>Adicionar ao painel</small>
      <span>{ausentes.map(info => <button key={info.id} type="button" className="sp-novo" onClick={() => mudar(adicionarCartao(atual, info.id), `${info.titulo} voltou ao painel.`)}><Plus size={16} aria-hidden="true" />{info.titulo}</button>)}</span></div>}
    <p className="ds-nota sp-dica">{editando ? 'Arraste um cartão para outra célula e puxe as bordas para mudar o tamanho. Os cartões vão de 1×1 a 2×2.' : 'Segure um cartão para reorganizar.'}</p>
    {/* Organizando, Cancelar e Concluir acompanham a rolagem, logo acima da barra de baixo. */}
    {editando && <div className="sp-barra" data-curto=""><button type="button" className="ds-botao" data-tipo="fantasma" onClick={cancelar}>Cancelar</button><button type="button" className="ds-botao" data-tipo="primario" onClick={concluir}>Concluir</button></div>}
  </section>;
}

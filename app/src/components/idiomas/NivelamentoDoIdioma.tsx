import { useEffect, useId, useState } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { estadoDe, niveisDe, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import {
  ACERTOS_PARA_PASSAR, ERROS_PARA_PARAR, NAO_SEI, avaliar, carregarPerguntasDeNivel, concluir, novoNivelamento, responder, rotuloDoNivel, topicosParaMarcar,
  type NivelamentoEmCurso, type NivelamentoFeito,
} from '@/lib/idiomas/nivelamento';
import type { PerguntaDeNivel } from '@/lib/idiomas/nivelamento-banco';
import { trechosPorEscrita } from '@/lib/idiomas/escrita-do-texto';
import { useAppStore } from '@/stores/appStore';

const dataBr = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR');
/** O nível estimado como aparece na tela; sem nível, a pessoa ficou abaixo do primeiro da escala. */
const nomeDoNivel = (idioma: Idioma, nivel: string | null) => nivel ? rotuloDoNivel(idioma.escala, nivel) : `abaixo do ${rotuloDoNivel(idioma.escala, niveisDe(idioma)[0])}`;

/** O texto de uma pergunta, com o `lang` do idioma só no que está nele. */
const noIdioma = (texto: string, lingua: string) => trechosPorEscrita(texto, lingua).map((trecho, i) => <span key={i} lang={trecho.lingua}>{trecho.texto}</span>);

/** A pergunta da vez. Escolher e confirmar são dois passos, para um toque sem querer não valer. */
function PerguntaDaVez({ pergunta, numero, lingua, aoResponder }: { pergunta: PerguntaDeNivel; numero: number; lingua: string; aoResponder: (resposta: number) => void }) {
  const [escolha, setEscolha] = useState<number | null>(null);
  return <form className="idiomas-form" onSubmit={event => { event.preventDefault(); if (escolha !== null) aoResponder(escolha); }}>
    <fieldset className="idiomas-alternativas">
      <legend><small>Pergunta {numero}</small><strong>{noIdioma(pergunta.enunciado, lingua)}</strong></legend>
      {pergunta.opcoes.map((opcao, posicao) => <label key={opcao}>
        <input type="radio" name={pergunta.id} checked={escolha === posicao} onChange={() => setEscolha(posicao)} /><span>{noIdioma(opcao, lingua)}</span>
      </label>)}
      <label><input type="radio" name={pergunta.id} checked={escolha === NAO_SEI} onChange={() => setEscolha(NAO_SEI)} /><span>Não sei</span></label>
    </fieldset>
    <div className="idiomas-acoes"><button type="submit" className="ds-botao" data-tipo="primario" disabled={escolha === null}>Responder</button></div>
  </form>;
}

/** O que sai de um teste terminado: o nível estimado, o que errou e as ofertas de marcar tópicos. Nada é marcado sozinho. */
function Resultado({ idioma, banco, curso, lingua }: { idioma: Idioma; banco: readonly PerguntaDeNivel[]; curso: NivelamentoEmCurso; lingua: string }) {
  const [mensagem, setMensagem] = useState('');
  const { guardarNivelamentoEmCurso, registrarNivelamento, marcarTopicos } = useAppStore.getState();
  const andamento = avaliar(banco, curso);
  const escreve = idioma.escala !== 'cefr';
  const topicos = topicosDe(idioma);
  const nomes = new Map(topicos.map(item => [item.id, item.nome]));
  const porId = new Map(banco.map(item => [item.id, item]));
  const erros = curso.sorteio.split(',').map(id => porId.get(id)).filter((item): item is PerguntaDeNivel => !!item && curso.respostas[item.id] !== undefined && curso.respostas[item.id] !== item.certa);
  const abaixo = topicosParaMarcar(topicos, andamento.nivel, andamento.erradas, niveisDe(idioma)).filter(item => estadoDe(idioma, item) !== 'domino');
  const paraEstudar = [...new Set(andamento.erradas)].filter(item => estadoDe(idioma, item) === 'nao-vi');

  return <div>
    <h3>Nível estimado: {nomeDoNivel(idioma, andamento.nivel)}</h3>
    <p className="idiomas-nota">É uma estimativa só de {escreve ? 'gramática, vocabulário e leitura dos caracteres. Ouvir e falar não entram' : 'gramática e vocabulário. Ouvir, falar e escrever não entram'}, e não vale como certificado nem equivale a um exame oficial.</p>
    <ul className="idiomas-topicos">{andamento.blocos.map(bloco => <li key={bloco.nivel}>
      <div className="idiomas-dados"><strong>{rotuloDoNivel(idioma.escala, bloco.nivel)}</strong><small>{bloco.passou ? 'passou' : 'não passou'} · {bloco.acertos} de {bloco.respondidas} certas</small></div>
    </li>)}</ul>

    {erros.length > 0 && <>
      <h3>O que você errou</h3>
      <ul className="idiomas-topicos idiomas-erros">{erros.map(pergunta => {
        const dada = curso.respostas[pergunta.id];
        return <li key={pergunta.id}><div className="idiomas-dados">
          <strong>{noIdioma(pergunta.enunciado, lingua)}</strong>
          <small>{nomes.get(pergunta.topicoId) ?? pergunta.topicoId} · você respondeu: {dada === NAO_SEI ? 'não sei' : noIdioma(pergunta.opcoes[dada], lingua)} · certa: <span>{noIdioma(pergunta.opcoes[pergunta.certa], lingua)}</span></small>
          <small>{pergunta.explicacao}</small>
        </div></li>;
      })}</ul>
    </>}

    <h3>Se quiser, marque no mapa</h3>
    <p className="idiomas-nota">Nada é marcado sozinho. Marcar não dá pontos.</p>
    <div className="idiomas-acoes">
      {abaixo.length > 0 && <button type="button" className="ds-elo" onClick={() => { marcarTopicos(idioma.id, abaixo, 'domino'); setMensagem(`${abaixo.length} tópicos marcados como domino.`); }}>
        Marcar {abaixo.length} tópicos dos níveis abaixo como domino</button>}
      {paraEstudar.length > 0 && <button type="button" className="ds-elo" onClick={() => { marcarTopicos(idioma.id, paraEstudar, 'estudando'); setMensagem(`${paraEstudar.length} tópicos marcados como estudando.`); }}>
        Marcar {paraEstudar.length} tópicos errados como estudando</button>}
      {!abaixo.length && !paraEstudar.length && <small>Nada a marcar.</small>}
    </div>
    <p className="idiomas-mensagem" role="status">{mensagem}</p>

    <div className="idiomas-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => registrarNivelamento(idioma.id, concluir(banco, curso, dailyDateKey(new Date())))}>Guardar resultado</button>
      <button type="button" className="ds-elo" onClick={() => guardarNivelamentoEmCurso(idioma.id, null)}>Descartar</button>
    </div>
  </div>;
}

function Historico({ idioma, feitos }: { idioma: Idioma; feitos: readonly NivelamentoFeito[] }) {
  if (!feitos.length) return null;
  return <>
    <h3>Seus nivelamentos</h3>
    <ul className="idiomas-topicos">{feitos.map((feito, posicao) => {
      const antes = feitos[posicao + 1];
      const blocos = niveisDe(idioma).filter(nivel => feito.blocos[nivel]).map(nivel => `${rotuloDoNivel(idioma.escala, nivel)} ${feito.blocos[nivel].acertos}/${feito.blocos[nivel].respondidas}`).join(' · ');
      return <li key={feito.id}><div className="idiomas-dados">
        <strong>{nomeDoNivel(idioma, feito.nivel)}</strong>
        <small>{[dataBr(feito.dia), antes ? `antes: ${nomeDoNivel(idioma, antes.nivel)} em ${dataBr(antes.dia)}` : null, blocos].filter(Boolean).join(' · ')}</small>
      </div></li>;
    })}</ul>
  </>;
}

/** O nivelamento do idioma: um teste curto de gramática e vocabulário que estima o nível. Não muda pontos. */
export function NivelamentoDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const [banco, setBanco] = useState<readonly PerguntaDeNivel[] | null>(null);
  const [erro, setErro] = useState('');
  const { guardarNivelamentoEmCurso } = useAppStore.getState();
  const curso = idioma.nivelamentoEmCurso ?? null;
  const feitos = idioma.nivelamentos ?? [];
  const lingua = idioma.codigo ?? 'en';
  const niveis = niveisDe(idioma);
  /** Japonês, coreano e chinês têm a trilha de escrita: o teste inclui ler os caracteres. */
  const escreve = idioma.escala !== 'cefr';

  useEffect(() => {
    let vivo = true;
    carregarPerguntasDeNivel(idioma.codigo).then(perguntas => { if (vivo) setBanco(perguntas); }, () => { if (vivo) setErro('Não foi possível carregar as perguntas.'); });
    return () => { vivo = false; };
  }, [idioma.codigo]);

  const andamento = banco && curso ? avaliar(banco, curso) : null;
  const tente = (acao: () => void) => { try { acao(); setErro(''); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } };

  return <section aria-labelledby={`${id}-nivel`}>
    <div className="ds-secao"><h2 id={`${id}-nivel`}>Nivelamento</h2></div>
    {!banco ? <p className="idiomas-nota" role="status">{erro || 'Preparando as perguntas…'}</p> : <>
      <p className="idiomas-aviso">Rascunho: as perguntas ainda não foram revisadas por quem domina o {idioma.nome.toLowerCase()}. Se alguma estiver errada ou ambígua, não leve o resultado a sério.</p>
      {!curso && <>
        <p className="idiomas-nota">Um teste de múltipla escolha, de {escreve ? 'gramática, vocabulário e escrita (ler os caracteres)' : 'gramática e vocabulário'}, que começa no {rotuloDoNivel(idioma.escala, niveis[0])} e sobe. Cada nível passa com {ACERTOS_PARA_PASSAR} acertos e o teste para com {ERROS_PARA_PARAR} erros no mesmo nível; "Não sei" conta como erro. No fim você vê o nível estimado e o que errou. É uma estimativa: {escreve ? 'ouvir e falar não entram' : 'ouvir, falar e escrever não entram'}, e nada aqui dá pontos. Você pode parar no meio e continuar depois, e refazer quando quiser.</p>
        <div className="idiomas-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => tente(() => guardarNivelamentoEmCurso(idioma.id, novoNivelamento(banco, crypto.randomUUID(), dailyDateKey(new Date()))))}>{feitos.length ? 'Refazer o nivelamento' : 'Começar o nivelamento'}</button></div>
      </>}
      {curso && andamento && !andamento.terminou && andamento.proxima && <>
        <PerguntaDaVez key={andamento.proxima.id} pergunta={andamento.proxima} numero={andamento.respondidas + 1} lingua={lingua}
          aoResponder={resposta => tente(() => guardarNivelamentoEmCurso(idioma.id, responder(banco, curso, andamento.proxima!.id, resposta)))} />
        <div className="idiomas-acoes"><button type="button" className="ds-elo" onClick={() => guardarNivelamentoEmCurso(idioma.id, null)}>Descartar este teste</button></div>
        <p className="idiomas-nota">Pode sair desta aba: o teste fica guardado onde você parou.</p>
      </>}
      {curso && andamento?.terminou && <Resultado idioma={idioma} banco={banco} curso={curso} lingua={lingua} />}
      {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
      {!curso && <Historico idioma={idioma} feitos={feitos} />}
    </>}
  </section>;
}

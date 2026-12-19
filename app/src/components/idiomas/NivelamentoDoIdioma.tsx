import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { TelaCheia } from './TelaCheia';
import { tocarConquista, vibrarDeLeve } from '@/lib/audio';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { trechosPorEscrita } from '@/lib/idiomas/escrita-do-texto';
import { estadoDe, niveisDe, topicosDe, type EstadoDoTopico, type Idioma } from '@/lib/idiomas/idiomas';
import {
  ACERTOS_PARA_PASSAR, ERROS_PARA_PARAR, NAO_SEI, avaliar, carregarPerguntasDeNivel, concluir, novoNivelamento, responder, rotuloDoNivel, topicosParaMarcar, type NivelamentoEmCurso,
} from '@/lib/idiomas/nivelamento';
import type { PerguntaDeNivel } from '@/lib/idiomas/nivelamento-banco';
import { useAppStore } from '@/stores/appStore';

const dataBr = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
/** O nível estimado como aparece na tela; sem nível, a pessoa ficou abaixo do primeiro da escala. */
const nomeDoNivel = (idioma: Idioma, nivel: string | null) => nivel ? rotuloDoNivel(idioma.escala, nivel) : `Antes do ${rotuloDoNivel(idioma.escala, niveisDe(idioma)[0])}`;
/** O texto de uma pergunta, com o `lang` do idioma só no que está nele. */
const noIdioma = (texto: string, lingua: string) => trechosPorEscrita(texto, lingua).map((trecho, i) => <span key={i} lang={trecho.lingua}>{trecho.texto}</span>);

/** O nivelamento do idioma: um teste curto que estima o nível. O cartão mostra o último; o teste abre em tela cheia. Não muda pontos. */
export function NivelamentoDoIdioma({ idioma }: { idioma: Idioma }) {
  const [aberta, setAberta] = useState(false), { guardarNivelamentoEmCurso } = useAppStore.getState();
  const curso = idioma.nivelamentoEmCurso ?? null, feitos = idioma.nivelamentos ?? [], ultimo = feitos[0], respondidas = Object.keys(curso?.respostas ?? {}).length;
  const descartar = () => { guardarNivelamentoEmCurso(idioma.id, null); toast('Teste descartado.', { action: { label: 'Desfazer', onClick: () => guardarNivelamentoEmCurso(idioma.id, curso) } }); };
  return <section className="ds-moldura idi-moldura" aria-labelledby="idi-nivelamento">
    <h2 id="idi-nivelamento" className="ds-titulo-ornado">Teste de nível</h2>{ultimo && <p className="idi-nota idi-centro">{dataBr(ultimo.dia)}</p>}
    {ultimo ? <p className="idi-nivel">{nomeDoNivel(idioma, ultimo.nivel)}<small>{feitos[1] ? `antes, ${nomeDoNivel(idioma, feitos[1].nivel)} em ${dataBr(feitos[1].dia)}` : 'estimativa'}</small></p>
      : <p className="idi-nota">Não sabe por qual andar começar? O teste sobe de nível com você e para quando aperta.</p>}
    <div className="idi-par"><button type="button" className="ds-botao" data-tipo={curso || !ultimo ? 'primario' : 'secundario'} onClick={() => setAberta(true)}>{curso ? (respondidas ? `Continuar da pergunta ${respondidas + 1}` : 'Continuar o teste') : ultimo ? 'Refazer o teste' : 'Fazer o teste'}</button>
      {curso && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={descartar}>Descartar</button>}</div>
    {feitos.length > 1 && <details className="idi-abre"><summary>Testes anteriores<ChevronDown size={18} aria-hidden="true" /></summary><ul className="idi-sessoes">{feitos.map(feito => <li key={feito.id}><span>{dataBr(feito.dia)}</span><span>{niveisDe(idioma).filter(nivel => feito.blocos[nivel]).map(nivel => `${rotuloDoNivel(idioma.escala, nivel)} ${feito.blocos[nivel].acertos}/${feito.blocos[nivel].respondidas}`).join(' · ')}</span><small>{nomeDoNivel(idioma, feito.nivel)}</small></li>)}</ul></details>}
    <TesteDeNivel idioma={idioma} aberta={aberta} aoFechar={() => setAberta(false)} />
  </section>;
}

function TesteDeNivel({ idioma, aberta, aoFechar }: { idioma: Idioma; aberta: boolean; aoFechar: () => void }) {
  const [banco, setBanco] = useState<readonly PerguntaDeNivel[] | null>(null), [erro, setErro] = useState('');
  const { guardarNivelamentoEmCurso } = useAppStore.getState(), curso = idioma.nivelamentoEmCurso ?? null, lingua = idioma.codigo ?? 'en', niveis = niveisDe(idioma);
  /** Japonês, coreano e chinês têm a trilha de escrita: o teste inclui ler os caracteres. */
  const escreve = idioma.escala !== 'cefr';
  useEffect(() => {
    if (!aberta) return;
    let vivo = true;
    carregarPerguntasDeNivel(idioma.codigo).then(perguntas => { if (vivo) setBanco(perguntas); }, () => { if (vivo) setErro('Não foi possível carregar as perguntas. Confira a conexão e abra de novo.'); });
    return () => { vivo = false; };
  }, [aberta, idioma.codigo]);
  const andamento = banco && curso ? avaliar(banco, curso) : null, proxima = andamento && !andamento.terminou ? andamento.proxima : null;
  const tente = (acao: () => void) => { try { acao(); setErro(''); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } };
  const noNivel = proxima ? niveis.indexOf(proxima.nivel) : -1;

  return <TelaCheia aberta={aberta} aoFechar={aoFechar} titulo={`Teste de nível de ${idioma.nome}`} topo={proxima ? <><p>{rotuloDoNivel(idioma.escala, proxima.nivel)}</p>
    <span className="idi-trilho" aria-hidden="true">{niveis.map((nivel, i) => <i key={nivel} data-feito={i < noNivel ? '' : undefined} data-vez={i === noNivel ? '' : undefined} />)}</span></> : <p>{andamento?.terminou ? 'Resultado' : 'Teste de nível'}</p>}>
    {!banco ? <p className="idi-vazio" role="status">{erro || 'Preparando as perguntas…'}</p>
      : proxima && curso ? <PerguntaDaVez key={proxima.id} pergunta={proxima} numero={andamento!.respondidas + 1} lingua={lingua} aoResponder={resposta => tente(() => guardarNivelamentoEmCurso(idioma.id, responder(banco, curso, proxima.id, resposta)))} />
        : curso && andamento?.terminou ? <Resultado idioma={idioma} banco={banco} curso={curso} lingua={lingua} aoFechar={aoFechar} />
          : <div className="idi-inicio"><div className="idi-cheia-corpo"><h2>Descubra o seu andar</h2>
            <ul><li>Múltipla escolha de {escreve ? 'gramática, vocabulário e leitura dos caracteres' : 'gramática e vocabulário'}.</li><li>Começa no {rotuloDoNivel(idioma.escala, niveis[0])} e sobe. Passa de nível com {ACERTOS_PARA_PASSAR} acertos e para com {ERROS_PARA_PARAR} erros no mesmo.</li>
              <li>Não sabe? Toque em “Não sei”. Vale como erro e deixa a estimativa melhor.</li><li>Pode sair no meio: o teste fica guardado.</li></ul>
            <p className="idi-nota">É só uma estimativa: {escreve ? 'ouvir e falar não entram' : 'ouvir, falar e escrever não entram'}. Não muda pontos.</p>
            <p className="idi-revisao"><b>Rascunho</b>As perguntas ainda não foram revisadas por quem domina o idioma. Se alguma estiver errada ou ambígua, não leve o resultado a sério.</p></div>
            <footer className="idi-cheia-pe"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => tente(() => guardarNivelamentoEmCurso(idioma.id, novoNivelamento(banco, crypto.randomUUID(), dailyDateKey(new Date()))))}>Começar</button></footer></div>}
    {banco && erro && <p className="idi-erro idi-centro" role="alert">{erro}</p>}
  </TelaCheia>;
}

/** A pergunta da vez. Escolher e confirmar são dois passos, para um toque sem querer não valer. */
function PerguntaDaVez({ pergunta, numero, lingua, aoResponder }: { pergunta: PerguntaDeNivel; numero: number; lingua: string; aoResponder: (resposta: number) => void }) {
  const [escolha, setEscolha] = useState<number | null>(null), titulo = useRef<HTMLLegendElement>(null);
  // A pergunta nova recebe o foco, para o leitor de telas não ficar no botão que saiu.
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  return <form className="idi-inicio" onSubmit={event => { event.preventDefault(); if (escolha !== null) aoResponder(escolha); }}>
    <div className="idi-cheia-corpo"><fieldset className="idi-opcoes"><legend ref={titulo} tabIndex={-1}><small>Pergunta {numero}</small>{noIdioma(pergunta.enunciado, lingua)}</legend>
      {[...pergunta.opcoes.map((opcao, i) => ({ valor: i, texto: noIdioma(opcao, lingua) })), { valor: NAO_SEI, texto: 'Não sei' }].map(item => <label key={item.valor} data-quieta={item.valor === NAO_SEI ? '' : undefined}>
        <input type="radio" name={pergunta.id} checked={escolha === item.valor} onChange={() => { vibrarDeLeve(); setEscolha(item.valor); }} /><span>{item.texto}</span></label>)}</fieldset></div>
    <footer className="idi-cheia-pe"><button type="submit" className="ds-botao" data-tipo="primario" disabled={escolha === null}>Responder</button></footer>
  </form>;
}

/** O que sai de um teste terminado: o nível estimado, o que errou e as ofertas de marcar tópicos. Nada é marcado sozinho. */
function Resultado({ idioma, banco, curso, lingua, aoFechar }: { idioma: Idioma; banco: readonly PerguntaDeNivel[]; curso: NivelamentoEmCurso; lingua: string; aoFechar: () => void }) {
  const { guardarNivelamentoEmCurso, registrarNivelamento, marcarTopicos, restaurarMarcas } = useAppStore.getState(), [marcado, setMarcado] = useState<{ texto: string; antes: Idioma['marcas'] } | null>(null);
  useEffect(() => { tocarConquista(); }, []);
  const andamento = avaliar(banco, curso), topicos = topicosDe(idioma), nomes = new Map(topicos.map(item => [item.id, item.nome])), porId = new Map(banco.map(item => [item.id, item]));
  const erros = curso.sorteio.split(',').map(id => porId.get(id)).filter((item): item is PerguntaDeNivel => !!item && curso.respostas[item.id] !== undefined && curso.respostas[item.id] !== item.certa);
  const abaixo = topicosParaMarcar(topicos, andamento.nivel, andamento.erradas, niveisDe(idioma)).filter(item => estadoDe(idioma, item) !== 'domino');
  const paraEstudar = [...new Set(andamento.erradas)].filter(item => estadoDe(idioma, item) === 'nao-vi');
  // Aqui a tela cheia cobre os avisos do app: a resposta e o "Desfazer" ficam no próprio lugar.
  const marcar = (ids: readonly string[], estado: EstadoDoTopico, dito: string) => { setMarcado({ texto: `${ids.length} ${dito}`, antes: idioma.marcas }); marcarTopicos(idioma.id, [...ids], estado); };
  const guardar = () => { registrarNivelamento(idioma.id, concluir(banco, curso, dailyDateKey(new Date()))); aoFechar(); toast('Resultado guardado.'); };
  const descartar = () => { guardarNivelamentoEmCurso(idioma.id, null); aoFechar(); toast('Teste descartado.', { action: { label: 'Desfazer', onClick: () => guardarNivelamentoEmCurso(idioma.id, curso) } }); };

  return <div className="idi-inicio"><div className="idi-cheia-corpo">
    <div className="idi-sugestao"><small>Nível estimado</small><strong>{nomeDoNivel(idioma, andamento.nivel)}</strong><p>Só de {idioma.escala !== 'cefr' ? 'gramática, vocabulário e leitura. Ouvir e falar não entram' : 'gramática e vocabulário. Ouvir, falar e escrever não entram'}, e não vale como certificado.</p></div>
    <ul className="idi-blocos">{andamento.blocos.map(bloco => <li key={bloco.nivel} data-passou={bloco.passou ? '' : undefined}><b>{rotuloDoNivel(idioma.escala, bloco.nivel)}</b><span>{bloco.passou ? 'passou' : 'parou aqui'}</span><small>{bloco.acertos} de {bloco.respondidas}</small></li>)}</ul>
    {(abaixo.length > 0 || paraEstudar.length > 0 || marcado) && <section className="idi-acender"><h3>Acender na torre?</h3><p className="idi-nota">Nada é marcado sozinho. Marcar não dá pontos.</p>
      {abaixo.length > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => marcar(abaixo, 'domino', 'tópicos marcados como domino.')}>{abaixo.length} dos níveis abaixo: domino</button>}
      {paraEstudar.length > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => marcar(paraEstudar, 'estudando', 'tópicos marcados como estudando.')}>{paraEstudar.length} que você errou: estudando</button>}
      {marcado && <p className="idi-marcado" role="status">{marcado.texto}<button type="button" className="ds-elo" onClick={() => { restaurarMarcas(idioma.id, marcado.antes); setMarcado(null); }}>Desfazer</button></p>}</section>}
    {erros.length > 0 && <section><h3>O que você errou</h3><ul className="idi-erros">{erros.map(pergunta => { const dada = curso.respostas[pergunta.id]; return <li key={pergunta.id}>
      <strong>{noIdioma(pergunta.enunciado, lingua)}</strong><p>Certa: <b>{noIdioma(pergunta.opcoes[pergunta.certa], lingua)}</b> · você: {dada === NAO_SEI ? 'não sei' : noIdioma(pergunta.opcoes[dada], lingua)}</p><small>{pergunta.explicacao} ({nomes.get(pergunta.topicoId) ?? pergunta.topicoId})</small></li>; })}</ul></section>}
  </div>
    <footer className="idi-cheia-pe"><div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={descartar}>Descartar</button><button type="button" className="ds-botao" data-tipo="primario" onClick={guardar}>Guardar</button></div></footer></div>;
}

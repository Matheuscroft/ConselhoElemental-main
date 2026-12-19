import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { AvisoDeFocoDoIdioma } from './AvisoDeFoco';
import { ContarEstudo, resumoDoEstudo } from './ContarEstudo';
import { useEstudoDeHoje } from './estudar';
import { Janela } from './pecas';
import { PerguntaFirme } from './PerguntaFirme';
import { tempoDeEstudo } from './tempo';
import { TorreViva } from './TorreViva';
import { completionDay } from '@/lib/cycles/completion-day';
import { ESTADOS_DO_TOPICO, estadoDe, mapaDe, type Idioma } from '@/lib/idiomas/idiomas';
import { andarAtual, andaresDe, faixasDosAndares, proximoTopico } from '@/lib/idiomas/torre';
import { minutosNaSemana, sessoesDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';

/** A torre inteira: cada andar é um botão com o nome do nível e quanto a pessoa domina; embaixo, o que fazer agora. */
export function TorreDoIdioma({ idioma, aoAbrir, aoEstudar, aoMontarCiclo }: { idioma: Idioma; aoAbrir: (nivel: string) => void; aoEstudar: (topicoId?: string) => void; aoMontarCiclo: () => void }) {
  const habits = useAppStore(state => state.habits), { situacao, sequencia, sessao, estudado, habit } = useEstudoDeHoje();
  const [contando, setContando] = useState(false);
  const andares = andaresDe(idioma), faixas = faixasDosAndares(andares.length), atual = andarAtual(andares), proximo = proximoTopico(idioma, andares);
  const acesas = andares.reduce((soma, item) => soma + item.conta.domino, 0), total = andares.reduce((soma, item) => soma + item.conta.total, 0);
  const sessoes = sessoesDe(habits, idioma.id).slice(0, 5), semana = minutosNaSemana(habits, idioma.id), noCiclo = sequencia.some(item => item.id === idioma.id), hojeFoi = situacao === 'feito' && estudado?.id === idioma.id;

  return <>
    <TorreViva className="idi-mapa" codigo={idioma.codigo} andares={andares.map(item => item.janelas)} desvio={-.85}>
      {total > 0 && <p className="idi-placar"><strong>{acesas}</strong><span>de {total} janelas acesas</span></p>}
      <ol className="idi-andares" reversed>{[...andares].reverse().map(andar => { const faixa = faixas[andares.indexOf(andar)], { domino, total, estudando, revisar } = andar.conta;
        return <li key={andar.nivel} style={{ insetBlockStart: `${faixa.topo * 100}%`, blockSize: `${faixa.altura * 100}%` }} data-atual={andar.nivel === atual.nivel ? '' : undefined}>
          <button type="button" onClick={() => aoAbrir(andar.nivel)} aria-label={[`${andar.rotulo}${andar.meta ? ', sua meta' : ''}: ${total ? `domina ${domino} de ${total}` : 'sem tópicos'}`, estudando ? `${estudando} em estudo` : '', revisar ? `${revisar} para revisar` : ''].filter(Boolean).join(', ') + '. Abrir o andar'}>
            <span><strong>{andar.rotulo}</strong>{andar.meta && <em>meta</em>}</span><small>{total ? `${domino} de ${total}` : 'vazio'}</small></button></li>; })}</ol>
    </TorreViva>
    <ul className="idi-legenda-torre" aria-label="O que cada janela diz">{(['domino', 'estudando', 'revisar', 'nao-vi'] as const).map(item => <li key={item}><Janela estado={item} tamanho={12} />{ESTADOS_DO_TOPICO.find(outro => outro.id === item)!.nome}</li>)}</ul>

    <section className="ds-moldura idi-moldura idi-agora" aria-label="Estudo">
      {hojeFoi && sessao ? <><div className="idi-dia-texto"><h2>Estudo de hoje feito</h2><p>{[tempoDeEstudo(sessao.timeSpentMinutes), resumoDoEstudo(idioma, sessao.estudo)].filter(Boolean).join(' · ')}</p></div>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setContando(true)}>{resumoDoEstudo(idioma, sessao.estudo) ? 'Corrigir o que estudou' : 'Contar o que estudou'}</button></>
        : !noCiclo ? <><div className="idi-dia-texto"><h2>{sequencia.length ? `${idioma.nome} está fora do ciclo` : 'Coloque o estudo nos Ciclos'}</h2><p>Escolha os dias e o tempo. Com mais de um idioma, eles se revezam.</p></div>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={aoMontarCiclo}>{sequencia.length ? 'Juntar ao ciclo' : 'Montar o ciclo'}</button></>
          : <><div className="idi-dia-texto">{proximo ? <><h2 lang={idioma.codigo ?? undefined}>{proximo.nome}</h2><p>{[estadoDe(idioma, proximo.id) === 'revisar' ? 'Para revisar' : estadoDe(idioma, proximo.id) === 'estudando' ? 'Em estudo' : 'O próximo', andares.find(item => item.nivel === proximo.nivel)?.rotulo, `${habit?.plannedTimeMinutes ?? 0} min`].join(' · ')}</p></> : <h2>Estudo livre</h2>}</div>
            {situacao === 'feito' ? <p className="idi-nota">O estudo de hoje já foi feito, em {estudado?.nome ?? 'outro idioma'}.</p> : situacao === 'livre' ? <p className="idi-nota">Hoje é dia livre no seu ciclo.</p>
              : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoEstudar(proximo?.id)}>{situacao === 'rodando' ? 'Voltar ao estudo' : 'Estudar agora'}</button>}</>}
    </section>

    <PerguntaFirme idioma={idioma} />
    <AvisoDeFocoDoIdioma idioma={idioma} />

    {sessoes.length > 0 && <details className="idi-abre idi-cartao"><summary>Estudos recentes<small>{tempoDeEstudo(semana)} nesta semana</small><ChevronDown size={18} aria-hidden="true" /></summary>
      <ul className="idi-sessoes">{sessoes.map(item => <li key={item.id}><span>{completionDay(item).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span>{resumoDoEstudo(idioma, item.estudo) || 'Estudo'}</span><small>{tempoDeEstudo(item.timeSpentMinutes)}</small></li>)}</ul></details>}

    {mapaDe(idioma)?.situacao === 'rascunho' && <p className="idi-revisao"><b>Em revisão</b>Os níveis são aproximados: quem domina o idioma ainda não conferiu o mapa.</p>}
    {!mapaDe(idioma) && !andares.some(item => item.conta.total) && <button type="button" className="idi-cartao idi-cartao-elo" onClick={() => aoAbrir(andares[0].nivel)}><span><strong>Sem mapa pronto</strong><small>Abra o {andares[0].rotulo} e acrescente os primeiros tópicos</small></span><ChevronRight size={20} aria-hidden="true" /></button>}
    {sessao?.estudo && hojeFoi && <ContarEstudo aberta={contando} aoFechar={() => setContando(false)} sessao={sessao} idioma={idioma} date={new Date()} />}
  </>;
}

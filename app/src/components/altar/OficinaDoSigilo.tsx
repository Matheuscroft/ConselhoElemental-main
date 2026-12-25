/** A oficina de sigilos (ADR-031, seção 25): escrever, desenhar, carregar e soltar, um passo por vez. Só guarda no fim. Não paga. */
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Shuffle } from 'lucide-react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/ui/Folha';
import { letrasDoSigilo } from '@/lib/altar/camada';
import { CAMINHOS_DA_GNOSE, FRASES_DE_EXEMPLO, PASSOS_DO_SIGILO } from '@/lib/altar/guias/caos';
import { JEITOS, juntarLetras, letrasComCorte, nomeDoSigilo } from '@/lib/altar/letras-do-sigilo';
import { LIMITES } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';
import { Tempo } from './FazerRitual';
import { QuadroDoSigilo } from './QuadroDoSigilo';

/** A frase com as letras repetidas riscadas. O leitor de tela ouve só o que sobra. */
export function FraseCortada({ frase }: { frase: string }) {
  const letras = letrasDoSigilo(frase);
  if (!letras) return null;
  // Por palavra, para a linha nunca quebrar no meio de uma.
  const palavras = letrasComCorte(frase).reduce<{ letra: string; sai: boolean }[][]>((todas, item) => { if (item.letra) todas[todas.length - 1].push(item); else todas.push([]); return todas; }, [[]]).filter(palavra => palavra.length);
  return <p className="caos-frase"><span aria-hidden="true">{palavras.map((palavra, i) => <i key={i}>{palavra.map(({ letra, sai }, j) => sai ? <s key={j}>{letra}</s> : <b key={j}>{letra}</b>)}</i>)}</span><span className="sr-only">Letras que ficam: {letras}</span></p>;
}

export function OficinaDoSigilo({ frase: inicial = '', aoFechar }: { frase?: string; aoFechar: () => void }) {
  const [passo, setPasso] = useState(0), [frase, setFrase] = useState(inicial), [tracos, setTracos] = useState<number[][]>([]), [jeito, setJeito] = useState(-1), [caminho, setCaminho] = useState(CAMINHOS_DA_GNOSE[0].id), [nome, setNome] = useState(''), [esquecer, setEsquecer] = useState(false), [erro, setErro] = useState('');
  const etapa = PASSOS_DO_SIGILO[passo], letras = letrasDoSigilo(frase), gnose = CAMINHOS_DA_GNOSE.find(item => item.id === caminho)!, sugerido = nomeDoSigilo(frase);
  // Cada toque mostra outro jeito de juntar. O que a pessoa desenhou só some se ela pedir.
  const juntar = () => { const proximo = (jeito + 1) % JEITOS.length; setJeito(proximo); setTracos(juntarLetras(frase, JEITOS[proximo])); };
  const ir = (para: number) => { setErro(''); setPasso(para); };
  const seguir = () => {
    if (passo === 0 && !frase.trim()) return setErro('Escreva a frase, ou pule para desenhar livre.');
    if (passo === 1 && !tracos.length) return setErro('Desenhe algo ou toque em "Juntar as letras".');
    ir(passo + 1);
  };
  const guardar = () => {
    const falha = tentar(() => useAppStore.getState().guardarSigilo({ nome: nome.trim() || sugerido || 'Sigilo', frase: esquecer ? undefined : frase, tracos }));
    setErro(falha);
    if (!falha) { toast('Guardado nos seus sigilos.'); aoFechar(); }
  };
  return <Folha titulo={etapa.nome} descricao={`Passo ${passo + 1} de ${PASSOS_DO_SIGILO.length}`} aoFechar={aoFechar} className="liceu modulo-altar">
    <form key={passo} className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); if (passo < PASSOS_DO_SIGILO.length - 1) seguir(); else guardar(); }}>
      <p>{etapa.texto}</p>
      {passo === 0 && <>
        <label className="ds-campo"><span>O que você quer</span><input value={frase} maxLength={LIMITES.texto} onChange={e => { setFrase(e.target.value); setJeito(-1); }} placeholder="Eu durmo bem" /></label>
        <div className="ds-campo"><span>Exemplos</span><div className="cenas-gestos" role="group" aria-label="Frases de exemplo">{FRASES_DE_EXEMPLO.map(item => <button key={item} type="button" aria-pressed={frase === item} onClick={() => { setFrase(item); setJeito(-1); }}>{item}</button>)}</div></div>
        <p className="liceu-nota">A frase é sobre você, nunca sobre a vontade de outra pessoa.</p>
      </>}
      {passo === 1 && <>
        <FraseCortada frase={frase} />
        {letras && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={juntar}><Shuffle size={16} aria-hidden="true" />{jeito < 0 ? 'Juntar as letras' : 'Tentar outro jeito'}</button></div>}
        <QuadroDoSigilo tracos={tracos} aoMudar={setTracos} />
        {jeito >= 0 && <p className="liceu-nota">Continue por cima, se quiser. "Tentar outro jeito" troca o desenho todo.</p>}
      </>}
      {passo === 2 && <>
        <div className="ds-fichas ds-fichas--linha caos-escolha" role="group" aria-label="O jeito de carregar">{CAMINHOS_DA_GNOSE.map(item => <button key={item.id} type="button" aria-pressed={item.id === caminho} onClick={() => setCaminho(item.id)}>{item.nome}</button>)}</div>
        <div className="caos-aceso"><DesenhoDoSigilo tracos={tracos} nome="O seu sigilo" /></div>
        <p>{caminho === 'calmo' ? 'Olhe só para o desenho. Se a cabeça fugir, volte.' : 'Dance, bata palmas ou ria até não caber mais nada. Aí pare e olhe para o desenho.'}</p>
        <Tempo key={caminho} passo={gnose.passo} />
        <p className="liceu-nota">Não prenda a respiração. Se vier tontura ou aflição, pare. Este passo pode ser pulado.</p>
      </>}
      {passo === 3 && <>
        <div className="caos-aceso"><DesenhoDoSigilo tracos={tracos} nome="O seu sigilo" /></div>
        <label className="ds-campo"><span>Nome (opcional)</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder={sugerido || 'Sigilo'} /></label>
        {frase.trim() && <label className="altar-marcar"><input type="checkbox" checked={esquecer} onChange={e => setEsquecer(e.target.checked)} /><span>Esquecer a frase: o app guarda só o desenho</span></label>}
        <p className="liceu-nota">Daqui a um tempo, volte em Resultados e conte o que aconteceu.</p>
      </>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">{passo < 3 ? <>Seguir<ArrowRight size={16} aria-hidden="true" /></> : <><Check size={16} aria-hidden="true" />Guardar e soltar</>}</button>
        {passo === 0 ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { setFrase(''); ir(1); }}>Desenhar sem frase</button> : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => ir(passo - 1)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
      </div>
    </form>
  </Folha>;
}

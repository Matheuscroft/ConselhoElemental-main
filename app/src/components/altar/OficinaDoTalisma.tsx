/** A bancada (ADR-031, seção 66): a pessoa escolhe para quê, de quê, a cor, o sinal e a frase, e recebe o passo a passo do seu talismã. Nada fica guardado até ela levar ao Altar, pela folha de objeto que já existe. Não paga. */
import { useState, type CSSProperties } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CORES_DO_TALISMA, FINS_DO_TALISMA, MATERIAIS_DO_TALISMA, SINAIS_DO_TALISMA, TEXTOS_DOS_TALISMAS, montarTalisma, sugestaoPara } from '@/lib/altar/guias/talismas';
import { LIMITES } from '@/lib/altar/tipos';
import { DesenhoDoTalisma } from './DesenhoDoTalisma';
import { NovoObjeto } from './NovoObjeto';
import { UsarNaVida } from './UsarNaVida';

export function OficinaDoTalisma() {
  const [escolha, setEscolha] = useState(() => ({ ...sugestaoPara('coragem'), material: 'papel' })), [letras, setLetras] = useState(''), [feitos, setFeitos] = useState<readonly number[]>([]), [levar, setLevar] = useState(false), [gesto, setGesto] = useState(false), [guardou, setGuardou] = useState(false);
  const pronto = montarTalisma(escolha), cor = CORES_DO_TALISMA.find(item => item.id === escolha.cor)!, sinal = SINAIS_DO_TALISMA.find(item => item.id === escolha.sinal)!;
  // Trocar o material troca os passos: as marcas de "feito" recomeçam.
  const mudar = (parte: Partial<typeof escolha>) => { setEscolha({ ...escolha, ...parte }); if (parte.material) setFeitos([]); setGuardou(false); };
  // Quem já escreveu a própria frase não a perde ao trocar o fim.
  const trocarFim = (id: string) => { const nova = sugestaoPara(id), minha = escolha.frase.trim() && escolha.frase !== sugestaoPara(escolha.fim).frase; mudar(minha ? { ...nova, frase: escolha.frase } : nova); };
  const escolhas = (lista: readonly { id: string; nome: string }[], campo: 'material' | 'sinal', rotulo: string) => <div className="ds-campo"><span>{rotulo}</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label={rotulo}>{lista.map(item => <button key={item.id} type="button" aria-pressed={escolha[campo] === item.id} onClick={() => mudar({ [campo]: item.id })}>{item.nome}</button>)}</div></div>;

  return <section className="ds-moldura talisma-oficina" aria-labelledby="talisma-oficina">
    <h2 id="talisma-oficina" className="ds-titulo-ornado">Faça o seu talismã</h2>
    <p>{TEXTOS_DOS_TALISMAS.oficina}</p>
    <div className="ds-campo"><span>Para quê</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Para quê">{FINS_DO_TALISMA.map(item => <button key={item.id} type="button" aria-pressed={escolha.fim === item.id} onClick={() => trocarFim(item.id)}>{item.nome}</button>)}</div></div>
    <DesenhoDoTalisma material={escolha.material} cor={escolha.cor} sinal={escolha.sinal} letras={letras} rotulo={`O seu talismã: ${pronto.feito}`} />
    <p className="altar-frase" role="status">“{pronto.frase}”</p>
    {escolhas(MATERIAIS_DO_TALISMA, 'material', 'De quê')}
    <div className="ds-campo"><span>A cor: {cor.nome.toLowerCase()}, {cor.diz}</span><div className="talisma-cores" role="group" aria-label="A cor">{CORES_DO_TALISMA.map(item => <button key={item.id} type="button" aria-label={item.nome} aria-pressed={item.id === escolha.cor} style={{ '--tinta': item.cor } as CSSProperties} onClick={() => mudar({ cor: item.id })}><i aria-hidden="true" /></button>)}</div></div>
    {escolhas(SINAIS_DO_TALISMA, 'sinal', `O sinal: ${sinal.diz}`)}
    {escolha.sinal === 'letras' && <label className="ds-campo"><span>As iniciais</span><input value={letras} maxLength={3} autoCapitalize="characters" autoComplete="off" onChange={e => setLetras(e.target.value.toUpperCase())} placeholder="A B" /></label>}
    <label className="ds-campo"><span>{TEXTOS_DOS_TALISMAS.oficinaFrase}</span><input value={escolha.frase} maxLength={LIMITES.nome} onChange={e => mudar({ frase: e.target.value })} placeholder={FINS_DO_TALISMA.find(item => item.id === escolha.fim)!.frase} /></label>

    <div className="talisma-receita">
      <h3>Separe</h3>
      <ul>{pronto.separe.map(item => <li key={item}>{item}</li>)}</ul>
      <h3>Faça <small>{pronto.tempo}</small></h3>
      <ol className="talisma-passos">{pronto.passos.map((passo, i) => <li key={passo}><button type="button" aria-pressed={feitos.includes(i)} onClick={() => setFeitos(feitos.includes(i) ? feitos.filter(n => n !== i) : [...feitos, i])}><i aria-hidden="true">{feitos.includes(i) ? <Check size={16} /> : i + 1}</i><span>{passo}</span></button></li>)}</ol>
      {pronto.cuidado && <p className="liceu-nota">{pronto.cuidado}</p>}
      <dl className="protecao-frases"><div><dt>Onde ele fica</dt><dd>{pronto.onde}</dd></div><div><dt>O combinado</dt><dd>{pronto.combinado}</dd></div></dl>
    </div>

    <p>{TEXTOS_DOS_TALISMAS.levar}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setLevar(true)}>Levar ao Altar<ArrowRight size={16} aria-hidden="true" /></button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setGesto(true)}>Fazer o gesto hoje</button></div>
    {guardou && <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=objetos">Ver nos seus objetos</Link></nav>}
    <p className="liceu-nota">{TEXTOS_DOS_TALISMAS.oficinaNota}</p>
    {levar && <NovoObjeto inicial={{ nome: pronto.nome, tipo: 'talisma', paraQue: pronto.paraQue, poder: 'compromisso', frase: `${pronto.frase} ${pronto.combinado}` }} aoGuardar={() => setGuardou(true)} aoFechar={() => setLevar(false)} />}
    {gesto && <UsarNaVida cena={{ nome: 'O gesto de hoje', observe: 'O que você vai fazer quando tocar nele?', gestos: [pronto.gesto] }} inicial={pronto.gesto} aoFechar={() => setGesto(false)} />}
  </section>;
}

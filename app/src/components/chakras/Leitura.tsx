import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { OPCOES, PASSOS } from '@/lib/chakras/frases';
import { LIMITE_DA_NOTA, concluirLeitura, type LeituraDosChakras, type Resposta } from '@/lib/chakras/leitura';
import { apagarRascunho, guardarRascunho, lerRascunho, rascunhoNovo, type Rascunho } from '@/lib/chakras/rascunho';
import { chaveDoDia } from '@/lib/mare/registros';
import { DURATION } from '@/lib/motion/motion';
import { fatia } from './desenho';

const PREFIRO = 'Prefiro não responder';
const TODAS = PASSOS.flat(), POR_PASSO = PASSOS[0].length;
/** A próxima sem resposta; com todas respondidas, a tela final. */
const ondeParou = ({ respostas }: Rascunho) => { const i = TODAS.findIndex(frase => respostas[frase.id] === undefined); return i < 0 ? TODAS.length : i; };

const ANEIS = [[27, 53], [56, 82], [85, 111]] as const;
const FATIAS = TODAS.map((_, i) => {
  const [dentro, fora] = ANEIS[Math.floor(i / POR_PASSO)], passo = Math.PI / POR_PASSO, de = Math.PI + i % POR_PASSO * passo;
  return fatia(dentro, fora, de, de + passo);
});

/**
 * Os 21 vidros em leque, um anel por passo, de dentro para fora, como um amanhecer. A cor de cada vidro vem só do lugar
 * dele, seja qual for a resposta: a janela mostra o caminho andado, nunca o chakra nem o resultado.
 */
function Vidros({ rascunho, atual }: { rascunho: Rascunho; atual: number }) {
  const feitas = TODAS.filter(frase => rascunho.respostas[frase.id] !== undefined).length;
  return <svg className="chak-vinte-e-um" data-cheio={atual >= TODAS.length || undefined} viewBox="-120 -118 240 124" role="img" aria-label={`${feitas} de ${TODAS.length} frases respondidas`}>
    <defs>
      <radialGradient id="chak-aurora" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="114"><stop offset=".2" stopColor="#fff3cd" /><stop offset=".46" stopColor="#f0cf8a" /><stop offset=".7" stopColor="#c9a8b4" /><stop offset="1" stopColor="#7f9bd2" /></radialGradient>
      <radialGradient id="chak-sol" gradientUnits="userSpaceOnUse" cx="-5" cy="-9" r="26"><stop stopColor="#fffdf2" /><stop offset=".5" stopColor="#f0dca8" /><stop offset="1" stopColor="#a88a4c" /></radialGradient>
    </defs>
    <path d="M-115 2V0A115 115 0 0 1 115 0V2Z" fill="#05080f" />
    {TODAS.map((frase, i) => <g key={frase.id} stroke="#05080f" strokeWidth="2.6" strokeLinejoin="round">
      <path d={FATIAS[i]} fill={i % 2 ? '#16243f' : '#1a2a49'} />
      <path className="chak-aceso" d={FATIAS[i]} fill="url(#chak-aurora)" data-feita={rascunho.respostas[frase.id] !== undefined || undefined} />
    </g>)}
    <path d="M-24 0A24 24 0 0 1 24 0Z" fill="url(#chak-sol)" opacity={.35 + .65 * feitas / TODAS.length} />
    {FATIAS[atual] && <path d={FATIAS[atual]} fill="#f0dca8" fillOpacity=".16" stroke="#f0dca8" strokeWidth="2.2" strokeLinejoin="round" />}
    <path d="M-115 2V0A115 115 0 0 1 115 0V2Z" fill="none" stroke="url(#chak-latao)" strokeWidth="3.4" strokeLinejoin="round" />
  </svg>;
}

/** A leitura, uma frase por vez. A tela não diz de que chakra nem de que tipo é cada frase. */
export function Questionario({ dono, aoConcluir, aoSair }: { dono: string; aoConcluir: (leitura: LeituraDosChakras) => void; aoSair: () => void }) {
  const id = useId();
  const [rascunho, setRascunho] = useState<Rascunho>(() => lerRascunho(dono) ?? rascunhoNovo());
  const [indice, setIndice] = useState(() => ondeParou(rascunho));
  const [sentido, setSentido] = useState<'ida' | 'volta'>('ida');
  const [erro, setErro] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null), espera = useRef(0), mudou = useRef(false);
  const { respostas, nota } = rascunho, frase = TODAS[indice], fim = !frase;

  useEffect(() => () => window.clearTimeout(espera.current), []);
  // A frase nova recebe o foco, para o teclado e o leitor de tela acompanharem.
  useEffect(() => { if (mudou.current) titulo.current?.focus({ preventScroll: true }); }, [indice]);

  const mudar = (proximo: Rascunho) => { setRascunho(proximo); guardarRascunho(dono, proximo); setErro(''); };
  const irPara = (destino: number) => {
    window.clearTimeout(espera.current);
    espera.current = 0;
    mudou.current = true;
    setErro('');
    setSentido(destino > indice ? 'ida' : 'volta');
    setIndice(destino);
  };
  const responder = (valor: Resposta) => mudar({ ...rascunho, passo: Math.min(PASSOS.length - 1, Math.floor(indice / POR_PASSO)), respostas: { ...respostas, [frase.id]: valor } });
  // Só o toque avança sozinho. As setas do teclado também geram clique, sem ponteiro (`detail` 0), e não podem sair da frase.
  const tocou = (evento: MouseEvent<HTMLInputElement>) => {
    if (evento.detail === 0 || espera.current) return;
    espera.current = window.setTimeout(() => irPara(indice + 1), DURATION.reveal);
  };

  const avancar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!fim) {
      if (respostas[frase.id] === undefined) setErro('Escolha uma resposta para seguir. Se quiser, marque "Prefiro não responder".');
      else irPara(indice + 1);
      return;
    }
    const falta = ondeParou(rascunho);
    if (falta < TODAS.length) { irPara(falta); return; }
    try {
      const agora = new Date();
      const leitura = concluirLeitura({ respostas, nota }, { id: crypto.randomUUID(), dia: chaveDoDia(agora), feitaEm: agora.toISOString() });
      apagarRascunho(dono);
      aoConcluir(leitura);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível concluir a leitura.'); }
  };

  return <form className="chak-leitura" onSubmit={avancar} noValidate>
    <div className="chak-barra">
      <button type="button" className="ds-elo" onClick={aoSair}><ArrowLeft size={16} aria-hidden="true" />Sair e continuar depois</button>
      <span>{fim ? 'Tudo respondido' : `${indice + 1} de ${TODAS.length}`}</span>
    </div>
    <Vidros rascunho={rascunho} atual={indice} />

    <div key={indice} className="chak-frase" data-sentido={sentido}>
      {fim ? <>
        <h1 ref={titulo} tabIndex={-1}>A janela está pronta</h1>
        <div className="chak-anotar">
          <label htmlFor={`${id}-nota`}>Se quiser, deixe uma nota para reler depois (opcional)</label>
          <textarea id={`${id}-nota`} rows={5} maxLength={LIMITE_DA_NOTA} value={nota} onChange={evento => mudar({ ...rascunho, nota: evento.target.value })} />
        </div>
      </> : <fieldset>
        <legend>
          <span>Nas últimas duas semanas, com que frequência?</span>
          <h1 ref={titulo} tabIndex={-1}>{frase.texto}</h1>
        </legend>
        {[...OPCOES, PREFIRO].map((rotulo, i) => {
          const valor = rotulo === PREFIRO ? null : i;
          return <label key={rotulo} data-prefiro={valor === null || undefined}>
            <input type="radio" name={`${id}-${frase.id}`} checked={respostas[frase.id] === valor} onChange={() => responder(valor)} onClick={tocou} />
            <span>{valor !== null && <i style={{ opacity: .08 + i * .22 }} aria-hidden="true" />}{rotulo}</span>
          </label>;
        })}
      </fieldset>}
    </div>

    <p className="chak-erro" role="alert">{erro}</p>
    <div className="chak-passagem">
      {indice > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => irPara(indice - 1)}>Voltar</button>}
      {fim ? <button type="submit" className="ds-botao" data-tipo="primario">Concluir e acender</button>
        : respostas[frase.id] !== undefined && <button type="submit" className="ds-botao" data-tipo="secundario">Continuar</button>}
    </div>
  </form>;
}

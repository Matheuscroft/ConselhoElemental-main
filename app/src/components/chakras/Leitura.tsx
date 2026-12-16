import { useId, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { OPCOES, PASSOS } from '@/lib/chakras/frases';
import { LIMITE_DA_NOTA, concluirLeitura, type LeituraDosChakras, type Resposta } from '@/lib/chakras/leitura';
import { apagarRascunho, guardarRascunho, lerRascunho, rascunhoNovo, type Rascunho } from '@/lib/chakras/rascunho';
import { chaveDoDia } from '@/lib/mare/registros';

const PREFIRO = 'Prefiro não responder';

/** A leitura em três passos de sete frases. A tela não diz de que chakra nem de que tipo é cada frase. */
export function Questionario({ dono, aoConcluir, aoSair }: { dono: string; aoConcluir: (leitura: LeituraDosChakras) => void; aoSair: () => void }) {
  const id = useId();
  const [rascunho, setRascunho] = useState<Rascunho>(() => lerRascunho(dono) ?? rascunhoNovo());
  const [erro, setErro] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null), formulario = useRef<HTMLFormElement>(null);
  const { passo, respostas, nota } = rascunho, frases = PASSOS[passo], ultimo = passo === PASSOS.length - 1;

  const mudar = (proximo: Rascunho) => { setRascunho(proximo); guardarRascunho(dono, proximo); setErro(''); };
  const responder = (frase: string, valor: Resposta) => mudar({ ...rascunho, respostas: { ...respostas, [frase]: valor } });
  const irPara = (destino: number) => {
    mudar({ ...rascunho, passo: destino });
    window.scrollTo({ top: 0 });
    titulo.current?.focus({ preventScroll: true });
  };

  const avancar = (evento: FormEvent) => {
    evento.preventDefault();
    const faltam = frases.filter(frase => respostas[frase.id] === undefined);
    if (faltam.length) {
      setErro(faltam.length === 1 ? 'Falta uma frase neste passo. Se preferir, marque "Prefiro não responder".' : `Faltam ${faltam.length} frases neste passo. Se preferir, marque "Prefiro não responder".`);
      formulario.current?.querySelector<HTMLInputElement>(`input[name="${id}-${faltam[0].id}"]`)?.focus();
      return;
    }
    if (!ultimo) { irPara(passo + 1); return; }
    try {
      const agora = new Date();
      const leitura = concluirLeitura({ respostas, nota }, { id: crypto.randomUUID(), dia: chaveDoDia(agora), feitaEm: agora.toISOString() });
      apagarRascunho(dono);
      aoConcluir(leitura);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível concluir a leitura.'); }
  };

  return <form ref={formulario} className="chak-leitura" onSubmit={avancar} noValidate>
    <button type="button" className="ds-elo chak-voltar" onClick={aoSair}><ArrowLeft size={16} aria-hidden="true" />Sair e continuar depois</button>
    <header>
      <h1 ref={titulo} tabIndex={-1}>Passo {passo + 1} de {PASSOS.length}</h1>
      <div className="chak-passos" aria-hidden="true">{PASSOS.map((_, i) => <span key={i} data-feito={i <= passo || undefined} />)}</div>
      <p>Pense nas últimas duas semanas. Com que frequência cada frase aconteceu?</p>
    </header>

    {frases.map(frase => <fieldset key={frase.id}>
      <legend>{frase.texto}</legend>
      <div className="chak-escala">
        {[...OPCOES, PREFIRO].map((rotulo, i) => {
          const valor = rotulo === PREFIRO ? null : i;
          return <label key={rotulo} data-prefiro={valor === null || undefined}>
            <input type="radio" name={`${id}-${frase.id}`} checked={respostas[frase.id] === valor} onChange={() => responder(frase.id, valor)} />
            <span>{rotulo}</span>
          </label>;
        })}
      </div>
    </fieldset>)}

    {ultimo && <div className="chak-anotar">
      <label htmlFor={`${id}-nota`}>Nota (opcional)</label>
      <textarea id={`${id}-nota`} rows={4} maxLength={LIMITE_DA_NOTA} value={nota} onChange={evento => mudar({ ...rascunho, nota: evento.target.value })} />
    </div>}

    <p className="chak-erro" role="alert">{erro}</p>
    <div className="chak-acoes">
      {passo > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => irPara(passo - 1)}>Voltar</button>}
      <button type="submit" className="ds-botao" data-tipo="primario">{ultimo ? 'Concluir leitura' : 'Continuar'}</button>
    </div>
  </form>;
}

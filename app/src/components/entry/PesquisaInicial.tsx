import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FocoInicial } from '@/components/entry/FocoInicial';
import { FundoGrimorio } from '@/components/entry/FundoGrimorio';
import type { CenaDasPerguntas } from '@/components/intro/GrimorioCena';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { EscolhaDoLugar } from '@/components/temporal/EscolhaDoLugar';
import { DataEmPassos } from '@/components/ui/calendario/DataEmPassos';
import type { FalaId } from '@/lib/intro/narracao';
import { MAX_NAME_LENGTH, normaliseName } from '@/lib/sanctuary/first-run';
import { parseBirthDate, zodiacProfileAt } from '@/lib/sanctuary/zodiac';
import { useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';
import './perguntas.css';

const ELEMENTO_NOME: Record<string, string> = { fogo: 'Fogo', terra: 'Terra', ar: 'Ar', agua: 'Água' };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const PERGUNTAS = [
  { fala: 'nome', titulo: 'Como o Conselho deve chamar você?' },
  { fala: 'lugar', titulo: 'De onde você olha o céu?' },
  { fala: 'nascimento', titulo: 'Toda magia tem um primeiro dia. Qual foi o seu?' },
  { fala: 'foco', titulo: 'Por onde começa a sua história?' },
] as const satisfies readonly { fala: FalaId; titulo: string }[];
const ULTIMA = PERGUNTAS.length - 1;

/** The gold the light burns until a birth date gives it a sign. */
const OURO = '#d5b66f';

/**
 * The four questions, asked by the open book: the lettering stands in the sky, and the page below writes each answer
 * as it is given. The name is how the app addresses the person; the place decides the sky; the birth date decides the
 * colour of the aura, which the light of the book takes at once; the last one only presents the four elements. Every
 * one can be left for later. Without the scene (its code did not load), the same questions stand over its picture.
 */
export interface PesquisaInicialProps {
  readonly cena?: CenaDasPerguntas;
  readonly onConcluir: (resposta: { nome: string; nascimento: string }) => void;
  readonly onPular: () => void;
}

export function PesquisaInicial({ cena, onConcluir, onPular }: PesquisaInicialProps) {
  const [passo, setPasso] = useState(0);
  const [nome, setNome] = useState('');
  const [nascimento, setNascimento] = useState('');
  const { city, origem } = useSanctuaryCityPreference();
  const raizRef = useRef<HTMLElement>(null);
  const primeiroPasso = useRef(true);
  const nomeId = useId();
  const [hoje] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });

  const saudacao = normaliseName(nome);
  const data = parseBirthDate(nascimento);
  const signo = data ? zodiacProfileAt(data) : null;
  const lua = data ? lunarSnapshot(data) : null;

  /* ---------- o livro ouve ---------- */
  const livro = cena?.cena ?? null;
  const falar = cena?.falar;
  useEffect(() => { falar?.(PERGUNTAS[passo].fala); }, [falar, passo]);
  const cidade = origem === 'padrao' && passo < 2 ? '' : city.name;
  useEffect(() => {
    if (!livro) return;
    livro.escrever({
      nome: saudacao, lugar: cidade,
      ...(data && signo && lua ? { data: `${data.getDate()} de ${MESES[data.getMonth()]} de ${data.getFullYear()}`, signo: signo.name, cor: signo.colour, lua: { fracao: lua.illuminated, crescente: lua.waxing } } : {}),
    });
    // a data em texto decide o resto: os objetos nascem de novo a cada desenho
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livro, saudacao, cidade, nascimento]);
  useEffect(() => { livro?.tingir(signo?.colour ?? null); }, [livro, signo?.colour]);

  // The new question takes the focus, so a screen reader reads it and a keyboard continues from it. Never on the
  // first one: the person has not asked for anything yet.
  useEffect(() => {
    raizRef.current?.scrollTo?.({ top: 0 });
    if (primeiroPasso.current) { primeiroPasso.current = false; return; }
    raizRef.current?.querySelector<HTMLElement>('.perguntas-titulo')?.focus({ preventScroll: true });
  }, [passo]);

  const concluir = () => onConcluir({ nome: saudacao, nascimento });
  const avancar = () => { if (passo < ULTIMA) setPasso(passo + 1); else concluir(); };

  return (
    <section ref={raizRef} className="perguntas" aria-label="Perguntas rápidas" data-passo={passo} data-solta={cena ? undefined : ''} style={{ '--signo': signo?.colour ?? OURO } as CSSProperties}>
      {cena ? null : <FundoGrimorio opacidade={0.8} />}
      <form className="perguntas-folha" onSubmit={(e) => { e.preventDefault(); avancar(); }}>
        <p className="perguntas-conta" role="status">
          <span className="sr-only">Pergunta {passo + 1} de {PERGUNTAS.length}</span>
          {PERGUNTAS.map((p, i) => <i key={p.fala} aria-hidden="true" data-estado={i === passo ? 'atual' : i < passo ? 'feita' : undefined} />)}
        </p>

        <div className="perguntas-corpo" key={passo}>
          <h1 className="perguntas-titulo" tabIndex={-1}>{passo === 0 ? <label htmlFor={nomeId}>{PERGUNTAS[0].titulo}</label> : PERGUNTAS[passo].titulo}</h1>

          {passo === 0 ? (
            <input id={nomeId} className="perguntas-nome" name="nome" type="text" autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" maxLength={MAX_NAME_LENGTH} placeholder="Seu nome ou apelido" value={nome} onChange={(e) => setNome(e.target.value)} />
          ) : null}

          {passo === 1 ? (
            <>
              <p className="perguntas-ajuda">O sol, a lua e as horas do app seguem o céu de onde você está.</p>
              <EscolhaDoLugar />
            </>
          ) : null}

          {passo === 2 ? (
            <>
              {signo ? null : <p className="perguntas-ajuda">O signo dá a cor da sua aura. A data fica neste aparelho.</p>}
              <DataEmPassos rotulo={PERGUNTAS[2].titulo} value={nascimento} onChange={setNascimento} max={hoje} anoInicial={Number(hoje.slice(0, 4)) - 28} recolhe />
              <div className="perguntas-signo" aria-live="polite" data-acesa={signo ? '' : undefined}>
                {signo && lua ? <><strong>{signo.icon}{'\uFE0E'} {signo.name}</strong><span>{ELEMENTO_NOME[signo.element]} · {lua.name}</span></> : null}
              </div>
            </>
          ) : null}

          {passo === ULTIMA ? <FocoInicial aoDestacar={livro ? livro.destacar : undefined} /> : null}
        </div>

        <div className="perguntas-pe">
          <button type="submit" className="ds-botao" data-tipo="primario"><span>Continuar</span><ArrowRight size={20} aria-hidden="true" /></button>
          <div className="perguntas-outros">
            {passo > 0 ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setPasso(passo - 1)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button> : null}
            {passo < ULTIMA ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={onPular}>Responder depois</button> : null}
          </div>
        </div>
      </form>
    </section>
  );
}

export default PesquisaInicial;

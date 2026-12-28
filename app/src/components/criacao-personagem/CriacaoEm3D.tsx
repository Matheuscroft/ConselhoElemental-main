import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Dices, Minus, Plus, RotateCcw, Undo2, X } from 'lucide-react';
import { DicaDeGesto, useDicaDeGesto } from '@/components/ui/DicaDeGesto';
import { ELEMENTS } from '@/constants';
import { ELEMENTOS_DO_MAGO, lerPersonagem, novoIdDoPersonagem, personagemDe, type Linhagem } from '@/lib/personagem/personagem';
import {
  ALTURA, BARBAS_DA_TELA, CORTES_DA_TELA, LUZ_DA_LINHAGEM, MARCAS, OCULOS_DA_TELA, PASSOS_DA_REGUA, ROSTOS, SOBRANCELHAS_DA_TELA, TONS_DE_CABELO, TONS_DE_OLHO, TONS_DE_PELE, TRAJES,
  alturaValida, escolhasDa, fichaInicial, posicaoDoTom, sorteia, tomEm, type Ficha, type Peca,
} from '@/lib/personagem3d/opcoes';
import { Palco, type Vista } from '@/lib/personagem3d/palco';
import { useAppStore } from '@/stores/appStore';
import { EscolheCor } from './EscolheCor';
import { ReguaDeAltura, ajustaRegua } from './ReguaDeAltura';
import './criacao-3d.css';

interface Aba { id: string; nome: string; vista: Vista }
interface Etapa { id: 'rosto' | 'cabelo' | 'olhos' | 'corpo' | 'traje'; nome: string; titulo: string; sigilo: string; abas: readonly Aba[] }

const ETAPAS: readonly Etapa[] = [
  { id: 'rosto', nome: 'Rosto', titulo: 'Rosto', sigilo: 'M6 9.5C6 5.6 8.5 3 12 3s6 2.6 6 6.5c0 5.5-2.8 10.5-6 11.5-3.2-1-6-6-6-11.5Z M9.2 10.4h1.4 M13.4 10.4h1.4 M12 11v3.2 M10.2 17c1.2.7 2.4.7 3.6 0',
    abas: [{ id: 'rosto', nome: 'Rosto', vista: 'rosto' }, { id: 'pele', nome: 'Pele', vista: 'rosto' }, { id: 'marca', nome: 'Marcas', vista: 'rosto' }] },
  { id: 'cabelo', nome: 'Cabelo', titulo: 'Cabelo e barba', sigilo: 'M4.5 20c1.6-3 .6-5.4.9-8.6C5.8 6.6 8.4 3.5 12.6 3.5c4 0 6.6 2.9 6.9 7.4.2 3.4-.9 6 .6 9.1 M8.6 20c.9-2.6.2-4.900.5-7.600 M12.400 6.500c-.300 3.400-3.200 4.600-3.300 5.900 M12.400 6.500c1.500 3 3.300 3.800 3.500 5.900.200 2.700-.500 5 .400 7.600',
    abas: [{ id: 'corte', nome: 'Corte', vista: 'cabelo' }, { id: 'cor', nome: 'Cor', vista: 'cabelo' }, { id: 'barba', nome: 'Barba', vista: 'rosto' }, { id: 'cor-barba', nome: 'Cor da barba', vista: 'rosto' }] },
  { id: 'olhos', nome: 'Olhos', titulo: 'Olhos', sigilo: 'M2.500 12.500C5 8.500 8.300 6.500 12 6.500s7 2 9.500 6c-2.500 3.600-5.800 5.500-9.500 5.500s-7-1.900-9.500-5.500Z M12 9.300a3 3 0 1 1 0 6a3 3 0 1 1 0-6Z M12 11.600v1.400',
    abas: [{ id: 'cor', nome: 'Cor', vista: 'olhos' }, { id: 'sobrancelha', nome: 'Sobrancelha', vista: 'olhos' }, { id: 'oculos', nome: 'Óculos', vista: 'rosto' }] },
  { id: 'corpo', nome: 'Corpo', titulo: 'Corpo', sigilo: 'M9 3.200a2.300 2.300 0 1 1 0 4.600a2.300 2.300 0 1 1 0-4.600Z M5 21v-7.500c0-2.700 1.500-4 4-4s4 1.300 4 4V21 M9 15v6 M18.500 3v18 M16.500 3h4 M16.500 21h4 M17 9h1.500 M17 15h1.500',
    abas: [{ id: 'altura', nome: 'Altura', vista: 'altura' }] },
  { id: 'traje', nome: 'Traje e nome', titulo: 'Traje e nome', sigilo: 'M9.500 3.500 12 6l2.500-2.500 4.500 2.700-1.700 5-1.300-.700 1.500 10h-11l1.500-10-1.300.700-1.700-5Z M12 6v14.500 M8 13h8',
    abas: [{ id: 'traje', nome: 'Traje', vista: 'traje' }] },
];

const nomeDa = (elemento: Linhagem) => (elemento === 'tempo' ? 'Tempo' : ELEMENTS[elemento].name);
const PASTA = '/personagem/v1/peca/';
const HISTORIA = 60;

/** A fileira de peças em cartões emoldurados, com a peça de verdade em cada um. */
function Fileira<T extends string>({ grupo, rotulo, pecas, valor, imagem, onEscolher }: {
  grupo: string; rotulo: string; pecas: readonly Peca<T>[]; valor: T; imagem: (id: T) => string; onEscolher: (id: T) => void;
}) {
  return (
    <div className="cp3-fileira" role="radiogroup" aria-label={rotulo}>
      {pecas.map((p) => (
        <label key={p.id} className="cp-cartao">
          <input type="radio" name={grupo} checked={p.id === valor} onChange={() => onEscolher(p.id)} aria-label={p.rotulo ?? p.nome} />
          <img src={`${PASTA}${imagem(p.id)}.webp`} width={216} height={288} alt="" decoding="async" draggable={false} />
          <span aria-hidden="true">{p.nome}</span>
        </label>
      ))}
    </div>
  );
}

/** O tom de pele numa régua contínua, com uma seta de cada lado para o ajuste fino. */
function ReguaDePele({ valor, onMudar, onSoltar }: { valor: string; onMudar: (hex: string) => void; onSoltar: () => void }) {
  const x = posicaoDoTom(TONS_DE_PELE, valor), n = TONS_DE_PELE.length - 1;
  const anda = (d: number) => { onMudar(tomEm(TONS_DE_PELE, Math.min(1, Math.max(0, x + d / (n * 2))))); onSoltar(); };
  return (
    <div className="cp3-pele" style={{ '--tons': TONS_DE_PELE.join(','), '--x': x, '--tom': valor } as CSSProperties}>
      <button type="button" className="cp3-redondo" aria-label="Tom mais claro" disabled={x <= 0} onClick={() => anda(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <div className="cp3-pele-trilho">
        <input type="range" min={0} max={PASSOS_DA_REGUA} value={Math.round(x * PASSOS_DA_REGUA)} aria-label="Tom de pele" aria-valuetext={`tom ${Math.round(x * n) + 1} de ${n + 1}, do mais claro ao mais escuro`}
          onChange={(e) => onMudar(tomEm(TONS_DE_PELE, Number(e.target.value) / PASSOS_DA_REGUA))} onPointerUp={onSoltar} onKeyUp={onSoltar} />
        <i aria-hidden="true" />
      </div>
      <button type="button" className="cp3-redondo" aria-label="Tom mais escuro" disabled={x >= 1} onClick={() => anda(1)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
  );
}

/** O número da altura: digita-se em centímetros ou muda-se de um em um. */
function NumeroDaAltura({ valor, onMudar }: { valor: number; onMudar: (cm: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const digitado = texto === null ? NaN : Number(texto);
  const fora = texto !== null && texto !== '' && (digitado < ALTURA.min || digitado > ALTURA.max);
  const guarda = () => { if (texto) onMudar(alturaValida(digitado)); setTexto(null); };
  return (
    <div className="cp3-altura">
      <button type="button" className="cp3-redondo" aria-label="Um centímetro a menos" disabled={valor <= ALTURA.min} onClick={() => onMudar(valor - 1)}><Minus size={20} aria-hidden="true" /></button>
      <label>
        <input type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off" maxLength={3} aria-label="Altura em centímetros" aria-describedby="cp3-altura-ajuda" value={texto ?? valor}
          onFocus={(e) => { setTexto(String(valor)); e.currentTarget.select(); }} onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))} onBlur={guarda}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        <span aria-hidden="true">cm</span>
      </label>
      <button type="button" className="cp3-redondo" aria-label="Um centímetro a mais" disabled={valor >= ALTURA.max} onClick={() => onMudar(valor + 1)}><Plus size={20} aria-hidden="true" /></button>
      <p id="cp3-altura-ajuda" data-fora={fora || undefined}>{fora ? `A régua vai de ${ALTURA.min} a ${ALTURA.max} cm.` : 'Arraste a régua ao lado da pessoa ou toque no número para digitar.'}</p>
    </div>
  );
}

/**
 * A criação de personagem em 3D, na moldura do criador do Hogwarts Legacy: a pessoa viva no palco, medalhões para os
 * passos, cartões com as peças, cor livre, altura diante de um portal de tamanho fixo e a fita vermelha no fim.
 * Concluir guarda o mesmo formato de sempre no perfil; sair não guarda nada. Sem XP, Prana ou pontuação.
 */
export default function CriacaoEm3D({ aoFalhar }: { aoFalhar: () => void }) {
  const navigate = useNavigate();
  const salvo = useAppStore((s) => s.user?.personagem);
  const updateUser = useAppStore((s) => s.updateUser);
  const [inicio] = useState(() => fichaInicial(lerPersonagem(salvo)));
  const [ficha, setFicha] = useState<Ficha>(inicio);
  // `marco` é a última escolha terminada; enquanto o dedo arrasta, só a ficha anda
  const [marco, setMarco] = useState<Ficha>(inicio);
  const [historia, setHistoria] = useState<Ficha[]>([]);
  const [nome, setNome] = useState(() => useAppStore.getState().user?.name ?? '');
  const [etapa, setEtapa] = useState(() => (lerPersonagem(salvo) ? 0 : -1));
  const [abas, setAbas] = useState<Record<string, string>>({});
  const [montando, setMontando] = useState(true);
  const [pronto, setPronto] = useState(false);
  const cena = useRef<HTMLDivElement>(null), regua = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null);
  const dica = useDicaDeGesto('criacao-girar', pronto && etapa >= 0);
  const { esconder } = dica;

  const carta = etapa < 0;
  const atual = ETAPAS[Math.max(0, etapa)];
  const proxima = ETAPAS[etapa + 1];
  const abasDaEtapa = atual.abas.filter((a) => a.id !== 'cor-barba' || ficha.barba !== 'nenhuma');
  const aba = abasDaEtapa.find((a) => a.id === abas[atual.id]) ?? abasDaEtapa[0];
  const vista: Vista = carta ? 'busto' : aba.vista;

  useEffect(() => {
    if (!cena.current) return;
    const p = new Palco(cena.current, {
      aoMontar: (m) => { setMontando(m); if (!m) setPronto(true); },
      aoMedir: (m) => ajustaRegua(regua.current, m),
      aoGirar: esconder,
      aoFalhar,
    });
    palco.current = p;
    return () => { palco.current = null; p.fim(); };
  }, [aoFalhar, esconder]);
  useEffect(() => { void palco.current?.mostraFicha(ficha); }, [ficha, aoFalhar, esconder]);
  useEffect(() => { palco.current?.mostra(vista); }, [vista, aoFalhar, esconder]);

  const lembra = (nova: Ficha) => {
    if (JSON.stringify(nova) === JSON.stringify(marco)) return;
    setHistoria((h) => [...h.slice(1 - HISTORIA), marco]);
    setMarco(nova);
  };
  /** muda enquanto o dedo arrasta; `solta` fecha o gesto e o Desfazer volta a escolha inteira */
  const arrasta = (parte: Partial<Ficha>) => setFicha((f) => ({ ...f, ...parte }));
  const solta = () => lembra(ficha);
  const escolhe = (parte: Partial<Ficha>) => { const nova = { ...ficha, ...parte }; setFicha(nova); lembra(nova); };
  const desfaz = () => {
    const antes = historia.at(-1);
    if (!antes) return;
    setHistoria((h) => h.slice(0, -1));
    setMarco(antes);
    setFicha(antes);
  };
  const vai = (i: number) => { setEtapa(i); palco.current?.frente(); };

  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') palco.current?.gira(-0.25);
    else if (e.key === 'ArrowRight') palco.current?.gira(0.25);
    else if (e.key === 'Home') palco.current?.frente();
    else return;
    e.preventDefault();
  };
  const concluir = (evento: FormEvent) => {
    evento.preventDefault();
    if (!nome.trim() || proxima) return;
    const chapeu = lerPersonagem(salvo)?.chapeu ?? true;
    updateUser({ name: nome.trim(), personagem: personagemDe(escolhasDa(ficha, chapeu), new Date(), novoIdDoPersonagem()) });
    navigate('/santuario');
  };

  const comRosto = (peca: string) => (id: string) => `${peca}-${id}-${ficha.rosto}`;
  const paineis: Record<string, () => ReactNode> = {
    'rosto/rosto': () => <Fileira grupo="rosto" rotulo="Rosto" pecas={ROSTOS} valor={ficha.rosto} imagem={(id) => `rosto-${id}`} onEscolher={(rosto) => escolhe({ rosto })} />,
    'rosto/pele': () => <ReguaDePele valor={ficha.pele} onMudar={(pele) => arrasta({ pele })} onSoltar={solta} />,
    'rosto/marca': () => <Fileira grupo="marca" rotulo="Marcas" pecas={MARCAS} valor={ficha.marca} imagem={comRosto('marca')} onEscolher={(marca) => escolhe({ marca })} />,
    'cabelo/corte': () => <Fileira grupo="corte" rotulo="Corte de cabelo" pecas={CORTES_DA_TELA} valor={ficha.corte} imagem={comRosto('corte')} onEscolher={(corte) => escolhe({ corte })} />,
    'cabelo/cor': () => <EscolheCor rotulo="Cor do cabelo" valor={ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(cabelo) => arrasta({ cabelo })} onSoltar={solta} />,
    'cabelo/barba': () => <Fileira grupo="barba" rotulo="Barba" pecas={BARBAS_DA_TELA} valor={ficha.barba} imagem={comRosto('barba')} onEscolher={(barba) => escolhe({ barba })} />,
    'cabelo/cor-barba': () => <EscolheCor rotulo="Cor da barba" valor={ficha.corDaBarba ?? ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(corDaBarba) => arrasta({ corDaBarba })} onSoltar={solta} />,
    'olhos/cor': () => <EscolheCor rotulo="Cor dos olhos" valor={ficha.olho} tons={TONS_DE_OLHO} onMudar={(olho) => arrasta({ olho })} onSoltar={solta} />,
    'olhos/sobrancelha': () => <Fileira grupo="sobrancelha" rotulo="Sobrancelha" pecas={SOBRANCELHAS_DA_TELA} valor={ficha.sobrancelha} imagem={comRosto('sobrancelha')} onEscolher={(sobrancelha) => escolhe({ sobrancelha })} />,
    'olhos/oculos': () => <Fileira grupo="oculos" rotulo="Óculos" pecas={OCULOS_DA_TELA} valor={ficha.oculos} imagem={comRosto('oculos')} onEscolher={(oculos) => escolhe({ oculos })} />,
    'corpo/altura': () => <NumeroDaAltura valor={ficha.altura} onMudar={(altura) => escolhe({ altura })} />,
    'traje/traje': () => (
      <div className="cp3-traje">
        <Fileira grupo="traje" rotulo="Traje" pecas={TRAJES} valor={ficha.traje} imagem={(id) => `traje-${id}-${ficha.elemento}`} onEscolher={(traje) => escolhe({ traje })} />
        <div className="cp3-linhagens" role="radiogroup" aria-label="Linhagem">
          {ELEMENTOS_DO_MAGO.map((elemento) => (
            <label key={elemento} style={{ '--pedra': LUZ_DA_LINHAGEM[elemento] } as CSSProperties}>
              <input type="radio" name="linhagem" checked={ficha.elemento === elemento} onChange={() => escolhe({ elemento })} />
              <i aria-hidden="true" />{nomeDa(elemento)}
            </label>
          ))}
        </div>
        <label className="cp3-nome">
          <input className="cp-nome" aria-label="Nome do personagem" aria-describedby={nome.trim() ? undefined : 'cp3-aviso'} value={nome} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Nome" onChange={(e) => setNome(e.target.value)} />
          {!nome.trim() && <span id="cp3-aviso">Escreva um nome para terminar.</span>}
        </label>
      </div>
    ),
  };

  return (
    <main className="cp cp3" data-element={ficha.elemento} data-etapa={carta ? 'carta' : atual.id}>
      <div className="cp-palco">
        <div ref={cena} className="cp3-cena" data-pronta={pronto || undefined} role="img" tabIndex={0} aria-label="Seu personagem. As setas para os lados giram, e Home volta à frente." aria-busy={montando} onKeyDown={tecla} />
        {!pronto && <p className="cp3-espera" role="status">Dando forma ao personagem…</p>}
        {pronto && montando && <span className="cp3-trabalha" aria-hidden="true" />}
        {!carta && atual.id === 'corpo' && pronto && <ReguaDeAltura caixa={regua} valor={ficha.altura} onMudar={(altura) => arrasta({ altura })} onSoltar={solta} />}
        {!carta && <h1 className="cp-titulo">{atual.titulo}</h1>}
        {!carta && (
          <div className="cp3-ferramentas" role="group" aria-label="Ferramentas">
            <button type="button" onClick={() => escolhe(sorteia())}><Dices size={20} aria-hidden="true" />Sortear</button>
            <button type="button" disabled={!historia.length} onClick={desfaz}><Undo2 size={20} aria-hidden="true" />Desfazer</button>
            <button type="button" disabled={JSON.stringify(ficha) === JSON.stringify(inicio)} onClick={() => escolhe(inicio)}><RotateCcw size={20} aria-hidden="true" />Recomeçar</button>
          </div>
        )}
        {dica.visivel && <DicaDeGesto className="cp3-dica" texto="arraste para girar" />}
        <button type="button" className="cp-sair" aria-label="Sair sem salvar" onClick={() => navigate('/santuario')}><X size={20} aria-hidden="true" /></button>
      </div>

      {carta ? (
        <section className="cp-carta" aria-labelledby="cp-titulo">
          <p className="cp-remetente">Uma carta do Conselho</p>
          <h1 id="cp-titulo">O Conselho te chama</h1>
          <p>Antes de entrar no Santuário, mostre quem você é: rosto, cabelo, altura, traje e nome. Tudo pode mudar depois, no Camarim.</p>
          <button type="button" className="cp-fita" onClick={() => vai(0)}>Abrir o chamado</button>
        </section>
      ) : (
        <form className="cp-folha" onSubmit={concluir}>
          <nav className="cp-medalhoes" aria-label="Passos da criação">
            <button type="button" className="cp-seta" aria-label="Passo anterior" disabled={etapa === 0} onClick={() => vai(etapa - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
            {ETAPAS.map((e, i) => (
              <button key={e.id} type="button" className="cp-medalhao" aria-label={e.nome} aria-current={i === etapa ? 'step' : undefined} onClick={() => vai(i)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={e.sigilo} /></svg>
              </button>
            ))}
            <button type="button" className="cp-seta" aria-label="Próximo passo" disabled={!proxima} onClick={() => vai(etapa + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
          </nav>

          {abasDaEtapa.length > 1 && (
            <div className="cp3-abas" role="group" aria-label={`Partes de ${atual.nome.toLowerCase()}`}>
              {abasDaEtapa.map((a) => <button key={a.id} type="button" aria-pressed={a.id === aba.id} onClick={() => setAbas((q) => ({ ...q, [atual.id]: a.id }))}>{a.nome}</button>)}
            </div>
          )}

          <div key={`${atual.id}/${aba.id}`} className="cp3-conteudo">{paineis[`${atual.id}/${aba.id}`]()}</div>

          {proxima
            ? <button key="proximo" type="button" className="cp-proximo" onClick={() => vai(etapa + 1)}>Próximo · {proxima.nome}</button>
            : <button key="fita" type="submit" className="cp-fita" disabled={!nome.trim()}>{salvo ? 'Guardar no Camarim' : 'Entrar no Santuário'}</button>}
        </form>
      )}
    </main>
  );
}

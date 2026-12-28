import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Dices, Minus, Plus, Undo2, X } from 'lucide-react';
import { DicaDeGesto, useDicaDeGesto } from '@/components/ui/DicaDeGesto';
import { lerPersonagem, novoIdDoPersonagem, personagemDe, type Forma, type Linhagem } from '@/lib/personagem/personagem';
import { carregaPessoa } from '@/lib/personagem3d/dados';
import {
  ALTURA, BARBAS_DA_TELA, CORTES_DA_TELA, MARCAS, OCULOS_DA_TELA, PASSOS_DA_REGUA, ROSTOS, SOBRANCELHAS_DA_TELA, TONS_DE_CABELO, TONS_DE_OLHO, TONS_DE_PELE, TRAJES,
  alturaValida, escolhasDa, fichaInicial, partida, posicaoDoTom, sorteia, tomEm, type Ficha, type Peca,
} from '@/lib/personagem3d/opcoes';
import { Palco, type Vista } from '@/lib/personagem3d/palco';
import { useAppStore } from '@/stores/appStore';
import { EscolheCor } from './EscolheCor';
import { Estandartes } from './Estandartes';
import { ReguaDeAltura, ajustaRegua } from './ReguaDeAltura';
import './criacao-3d.css';

interface Aba { id: string; nome: string; vista: Vista }
interface Etapa { id: 'corpo' | 'rosto' | 'cabelo' | 'olhos' | 'traje' | 'juramento'; nome: string; titulo: string; sigilo: string; abas: readonly Aba[] }

const ETAPAS: readonly Etapa[] = [
  { id: 'corpo', nome: 'Pessoa', titulo: 'Quem é você', sigilo: 'M12.700 2 15.600 8.300H8.400Z M6.300 8.500h11.400 M9 8.700v1.200a3 3 0 0 0 6 0V8.700 M4.800 21.500c0-5 2.700-8 7.200-8s7.200 3 7.200 8Z M12 13.700v7.600',
    abas: [{ id: 'pessoa', nome: 'Pessoa', vista: 'altura' }] },
  { id: 'rosto', nome: 'Rosto', titulo: 'Rosto', sigilo: 'M5.500 9.200C5.500 5.300 8.200 2.800 12 2.800s6.500 2.500 6.500 6.400c0 5.700-3 10.600-6.500 12-3.500-1.400-6.500-6.300-6.500-12Z M8 9.300c.900-.800 2.100-.800 3 0 M13 9.300c.900-.800 2.100-.800 3 0 M12 10.500v3.600h-1.100 M9.900 17c1.300.800 2.900.800 4.200 0',
    abas: [{ id: 'formato', nome: 'Formato', vista: 'rosto' }, { id: 'marca', nome: 'Marcas', vista: 'rosto' }] },
  { id: 'cabelo', nome: 'Cabelo', titulo: 'Cabelo e barba', sigilo: 'M4 3h3.300v18H4Z M7.300 5.300h3.200 M7.300 8.600h3.200 M7.300 12h3.200 M7.300 15.400h3.200 M7.300 18.700h3.200 M14.300 3c4.400 2.600 4.300 5.900 1.900 8.700-2.300 2.700-2.200 6 1.400 9.300 M18.600 3.700c2.700 3 2.200 6.200.300 8.600-1.600 2-1.500 4.500.800 6.900',
    abas: [{ id: 'cabelo', nome: 'Cabelo', vista: 'cabelo' }, { id: 'barba', nome: 'Barba', vista: 'rosto' }] },
  { id: 'olhos', nome: 'Olhos', titulo: 'Olhos', sigilo: 'M2.200 13C4.800 9 8 7 12 7s7.200 2 9.800 6c-2.600 3.700-5.800 5.600-9.800 5.600S4.800 16.700 2.200 13Z M12 9.700a3.200 3.200 0 1 1 0 6.400 3.200 3.200 0 1 1 0-6.400Z M12 12.200v1.400 M12 2.800v1.900 M6.600 4.200l.900 1.700 M17.400 4.200l-.900 1.700',
    abas: [{ id: 'cor', nome: 'Cor', vista: 'olhos' }, { id: 'sobrancelha', nome: 'Sobrancelha', vista: 'olhos' }, { id: 'oculos', nome: 'Óculos', vista: 'rosto' }] },
  { id: 'traje', nome: 'Traje', titulo: 'Traje', sigilo: 'M12 2.500c-2.500 0-4.300 2-4.300 4.500L4 21h16L16.300 7c0-2.500-1.800-4.500-4.300-4.500Z M8.300 6.600c.700 2.200 2 3.200 3.700 3.200s3-1 3.700-3.200 M12 9.800V21 M10.200 12.600h3.600 M8.600 21l1-5 M15.400 21l-1-5',
    abas: [{ id: 'traje', nome: 'Traje', vista: 'traje' }] },
  { id: 'juramento', nome: 'Juramento', titulo: 'Juramento', sigilo: 'M20.500 2.800C12.800 3.400 7.900 8.200 6.400 16.300c7.800-.300 13.500-5 14.100-13.500Z M20.500 2.800C15 7 9.500 11.800 3.500 21.300 M11 12.600l4.700.300 M13.200 21.200h7.300',
    abas: [{ id: 'nome', nome: 'Nome', vista: 'juramento' }] },
];

const PASTA = '/personagem/v1/peca/';
const HISTORIA = 60;
/** O nome que a conta nova recebe antes de alguém escolher um. */
const NOME_PROVISORIO = 'Mago Iniciante';
const FORMAS: readonly { id: Forma; nome: string }[] = [{ id: 'masculino', nome: 'Mago' }, { id: 'feminino', nome: 'Maga' }];
const DO_ELEMENTO: Record<Linhagem, string> = { fogo: 'do Fogo', agua: 'da Água', terra: 'da Terra', ar: 'do Ar', tempo: 'do Tempo' };
const emMetros = (cm: number) => `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')} m`;

/** O nome da seção, com o fio que corre até a beira, como no criador do jogo. */
const Rotulo = ({ children }: { children: ReactNode }) => <h2 className="cp3-rotulo">{children}</h2>;

/** Mago ou maga: a primeira escolha, com a pessoa inteira de cada um no cartão. */
function MagoOuMaga({ valor, onEscolher }: { valor: Forma; onEscolher: (f: Forma) => void }) {
  return (
    <div className="cp3-pessoas" role="radiogroup" aria-label="Mago ou maga">
      {FORMAS.map(({ id, nome }) => (
        <label key={id} className="cp-cartao">
          <input type="radio" name="forma" checked={id === valor} onChange={() => onEscolher(id)} aria-label={nome} />
          <img src={`${PASTA}pessoa-${id}.webp`} width={320} height={300} alt="" decoding="async" draggable={false} />
          <span aria-hidden="true">{nome}</span>
        </label>
      ))}
    </div>
  );
}

/** Os tons naturais à mão, logo abaixo do corte; o último disco abre a roda, para qualquer cor. */
function TonsRapidos({ rotulo, valor, tons, onEscolher, onAbrir }: { rotulo: string; valor: string; tons: readonly string[]; onEscolher: (hex: string) => void; onAbrir: () => void }) {
  const livre = !tons.includes(valor);
  return (
    <div className="cp3-tons" role="group" aria-label={rotulo}>
      {tons.map((tom, i) => <button key={tom} type="button" aria-label={`Tom natural ${i + 1} de ${tons.length}`} aria-pressed={tom === valor} style={{ '--tom': tom } as CSSProperties} onClick={() => onEscolher(tom)} />)}
      <button type="button" className="cp3-livre" aria-label={livre ? `Outra cor. Agora: ${valor}` : 'Outra cor'} data-em-uso={livre || undefined} style={{ '--tom': valor } as CSSProperties} onClick={onAbrir} />
    </div>
  );
}

/** Dois ou mais nomes lado a lado, um aceso. */
function Segmentos<T extends string>({ grupo, rotulo, pecas, valor, onEscolher }: { grupo: string; rotulo: string; pecas: readonly Peca<T>[]; valor: T; onEscolher: (id: T) => void }) {
  return (
    <div className="cp3-segmentos" role="radiogroup" aria-label={rotulo}>
      {pecas.map((p) => <label key={p.id}><input type="radio" name={grupo} checked={p.id === valor} onChange={() => onEscolher(p.id)} aria-label={p.rotulo ?? p.nome} /><span aria-hidden="true">{p.nome}</span></label>)}
    </div>
  );
}

/** A fileira de peças em cartões emoldurados, com a peça de verdade em cada um. */
function Fileira<T extends string>({ grupo, rotulo, pecas, valor, imagem, onEscolher }: {
  grupo: string; rotulo: string; pecas: readonly Peca<T>[]; valor: T; imagem: (id: T) => string; onEscolher: (id: T) => void;
}) {
  return (
    <div className="cp3-fileira" role="radiogroup" aria-label={rotulo}>
      {pecas.map((p) => (
        <label key={p.id} className="cp-cartao">
          <input type="radio" name={grupo} checked={p.id === valor} onChange={() => onEscolher(p.id)} aria-label={p.rotulo ?? p.nome} />
          {p.id === 'nenhuma' || (p.id === 'nenhum' && grupo !== 'corte')
            ? <svg className="cp3-sem" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9 39 24 24 39 9 24Z M15.500 32.500l17-17" /></svg>
            : <img src={`${PASTA}${imagem(p.id)}.webp`} width={216} height={288} alt="" decoding="async" draggable={false} />}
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
  const ajuda = useId();
  const guarda = () => { if (texto) onMudar(alturaValida(digitado)); setTexto(null); };
  return (
    <div className="cp3-altura">
      <button type="button" className="cp3-redondo" aria-label="Um centímetro a menos" disabled={valor <= ALTURA.min} onClick={() => onMudar(valor - 1)}><Minus size={20} aria-hidden="true" /></button>
      <label>
        <input type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off" maxLength={3} aria-label="Altura em centímetros" aria-describedby={ajuda} value={texto ?? valor}
          onFocus={(e) => { setTexto(String(valor)); e.currentTarget.select(); }} onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))} onBlur={guarda}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        <span aria-hidden="true">cm</span>
      </label>
      <button type="button" className="cp3-redondo" aria-label="Um centímetro a mais" disabled={valor >= ALTURA.max} onClick={() => onMudar(valor + 1)}><Plus size={20} aria-hidden="true" /></button>
      {fora && <p id={ajuda}>A régua vai de {ALTURA.min} a {ALTURA.max} cm.</p>}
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
  /** quem já tem personagem está editando, do começo ao fim, mesmo depois de guardar */
  const [editando] = useState(() => !!lerPersonagem(salvo));
  const [inicio] = useState(() => fichaInicial(lerPersonagem(salvo)));
  const [ficha, setFicha] = useState<Ficha>(inicio);
  // `marco` é a última escolha terminada; enquanto o dedo arrasta, só a ficha anda
  const [marco, setMarco] = useState<Ficha>(inicio);
  const [historia, setHistoria] = useState<Ficha[]>([]);
  const [nome, setNome] = useState(() => {
    // o nome provisório da conta nova não é um nome escolhido
    const guardado = useAppStore.getState().user?.name ?? '';
    return guardado === NOME_PROVISORIO ? '' : guardado;
  });
  const [etapa, setEtapa] = useState(() => (lerPersonagem(salvo) ? 0 : -1));
  const [abas, setAbas] = useState<Record<string, string>>({});
  const [montando, setMontando] = useState(true);
  const [pronto, setPronto] = useState(false);
  /** quem está de pé no palco agora: durante a troca, ainda é a pessoa de antes */
  const [noPalco, setNoPalco] = useState<Forma>(ficha.forma);
  /** a roda de cor aberta no lugar das peças */
  const [roda, setRoda] = useState(false);
  const [jurando, setJurando] = useState(false);
  /** mago e maga guardam, cada um, o que já foi mudado nele */
  const pessoas = useRef<Partial<Record<Forma, Ficha>>>({});
  const cena = useRef<HTMLDivElement>(null), regua = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null);
  const dica = useDicaDeGesto('criacao-girar', pronto && etapa >= 0);
  const { esconder } = dica;

  const carta = etapa < 0;
  const atual = ETAPAS[Math.max(0, etapa)];
  const proxima = ETAPAS[etapa + 1];
  const abasDaEtapa = atual.abas;
  const aba = abasDaEtapa.find((a) => a.id === abas[atual.id]) ?? abasDaEtapa[0];
  const vista: Vista = carta ? 'pessoa' : aba.vista;

  useEffect(() => {
    if (!cena.current) return;
    const p = new Palco(cena.current, {
      aoMontar: (m, forma) => { setMontando(m); if (!m) { setPronto(true); setNoPalco(forma); } },
      aoMedir: (m) => ajustaRegua(regua.current, m),
      aoGirar: esconder,
      aoFalhar,
    });
    palco.current = p;
    return () => { palco.current = null; p.fim(); };
  }, [aoFalhar, esconder]);
  useEffect(() => { void palco.current?.mostraFicha(ficha); }, [ficha, aoFalhar, esconder]);
  useEffect(() => { palco.current?.mostra(vista); }, [vista, aoFalhar, esconder]);
  // a outra pessoa pronta chega antes do toque, para a troca não esperar a rede
  useEffect(() => { if (pronto) for (const f of FORMAS) { const p = partida(f.id); carregaPessoa(p.rosto, p.traje).catch(() => undefined); } }, [pronto]);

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
  const vai = (i: number) => { setEtapa(i); setRoda(false); palco.current?.frente(); };
  const trocaPessoa = (forma: Forma) => {
    if (forma === ficha.forma) return;
    pessoas.current[ficha.forma] = ficha;
    escolhe(pessoas.current[forma] ?? partida(forma));
    palco.current?.frente();
  };

  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') palco.current?.gira(-0.25);
    else if (e.key === 'ArrowRight') palco.current?.gira(0.25);
    else if (e.key === 'Home') palco.current?.frente();
    else return;
    e.preventDefault();
  };
  const concluir = (evento: FormEvent) => {
    evento.preventDefault();
    if (!nome.trim() || proxima || jurando) return;
    const chapeu = lerPersonagem(salvo)?.chapeu ?? true;
    updateUser({ name: nome.trim(), personagem: personagemDe(escolhasDa(ficha, chapeu), new Date(), novoIdDoPersonagem()) });
    setJurando(true);
    setTimeout(() => navigate('/santuario'), palco.current?.celebra() ?? 0);
  };

  const trocando = pronto && montando && noPalco !== ficha.forma;
  const comRosto = (peca: string) => (id: string) => `${peca}-${id}-${ficha.rosto}`;
  const cabelo = () => <EscolheCor rotulo="Cor do cabelo" valor={ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(c) => arrasta({ cabelo: c })} onSoltar={solta} />;
  const corDaBarba = () => <EscolheCor rotulo="Cor da barba" valor={ficha.corDaBarba ?? ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(c) => arrasta({ corDaBarba: c })} onSoltar={solta} />;
  const naRoda = roda && (aba.id !== 'barba' || ficha.barba !== 'nenhuma');
  const comRoda = (cor: () => ReactNode, pecas: ReactNode) => (naRoda ? cor() : pecas);
  const paineis: Record<string, () => ReactNode> = {
    'corpo/pessoa': () => (
      <>
        <MagoOuMaga valor={ficha.forma} onEscolher={trocaPessoa} />
        <Rotulo>Altura</Rotulo>
        <NumeroDaAltura valor={ficha.altura} onMudar={(altura) => escolhe({ altura })} />
      </>
    ),
    'rosto/formato': () => (
      <>
        <Fileira grupo="rosto" rotulo="Formato do rosto" pecas={ROSTOS} valor={ficha.rosto} imagem={(id) => `rosto-${id}`} onEscolher={(rosto) => escolhe({ rosto })} />
        <Rotulo>Tom de pele</Rotulo>
        <ReguaDePele valor={ficha.pele} onMudar={(pele) => arrasta({ pele })} onSoltar={solta} />
      </>
    ),
    'rosto/marca': () => <Fileira grupo="marca" rotulo="Marcas" pecas={MARCAS} valor={ficha.marca} imagem={comRosto('marca')} onEscolher={(marca) => escolhe({ marca })} />,
    'cabelo/cabelo': () => comRoda(cabelo, (
      <>
        <Fileira grupo="corte" rotulo="Corte de cabelo" pecas={CORTES_DA_TELA} valor={ficha.corte} imagem={comRosto('corte')} onEscolher={(corte) => escolhe({ corte })} />
        <Rotulo>Cor do cabelo</Rotulo>
        <TonsRapidos rotulo="Cor do cabelo" valor={ficha.cabelo} tons={TONS_DE_CABELO} onEscolher={(c) => escolhe({ cabelo: c })} onAbrir={() => setRoda(true)} />
      </>
    )),
    'cabelo/barba': () => comRoda(corDaBarba, (
      <>
        <Fileira grupo="barba" rotulo="Barba" pecas={BARBAS_DA_TELA} valor={ficha.barba} imagem={comRosto('barba')} onEscolher={(barba) => escolhe({ barba })} />
        {ficha.barba !== 'nenhuma' && (
          <>
            <Rotulo>Cor da barba</Rotulo>
            <TonsRapidos rotulo="Cor da barba" valor={ficha.corDaBarba ?? ficha.cabelo} tons={TONS_DE_CABELO} onEscolher={(c) => escolhe({ corDaBarba: c })} onAbrir={() => setRoda(true)} />
          </>
        )}
      </>
    )),
    'olhos/cor': () => <EscolheCor rotulo="Cor dos olhos" valor={ficha.olho} tons={TONS_DE_OLHO} onMudar={(olho) => arrasta({ olho })} onSoltar={solta} />,
    'olhos/sobrancelha': () => <Fileira grupo="sobrancelha" rotulo="Sobrancelha" pecas={SOBRANCELHAS_DA_TELA} valor={ficha.sobrancelha} imagem={comRosto('sobrancelha')} onEscolher={(sobrancelha) => escolhe({ sobrancelha })} />,
    'olhos/oculos': () => <Fileira grupo="oculos" rotulo="Óculos" pecas={OCULOS_DA_TELA} valor={ficha.oculos} imagem={comRosto('oculos')} onEscolher={(oculos) => escolhe({ oculos })} />,
    'traje/traje': () => (
      <>
        <Estandartes valor={ficha.elemento} onEscolher={(elemento) => escolhe({ elemento })} />
        <p className="cp3-nota">O elemento dá a cor do traje e a luz do portal. Os outros caminhos continuam abertos.</p>
        <Segmentos grupo="traje" rotulo="Modelo do traje" pecas={TRAJES} valor={ficha.traje} onEscolher={(traje) => escolhe({ traje })} />
      </>
    ),
    'juramento/nome': () => (
      <div className="cp3-jura">
        <p className="cp3-resumo">{ficha.forma === 'feminino' ? 'Maga' : 'Mago'} {DO_ELEMENTO[ficha.elemento]}<i aria-hidden="true" />{emMetros(ficha.altura)}</p>
        <label htmlFor="cp3-nome">Que nome o Conselho vai escrever no livro?</label>
        <input id="cp3-nome" className="cp-nome" value={nome} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Seu nome" aria-describedby={nome.trim() ? undefined : 'cp3-aviso'} onChange={(e) => setNome(e.target.value)} />
        <p id="cp3-aviso" className="cp3-aviso" data-some={nome.trim() ? '' : undefined}>Escreva um nome para terminar.</p>
      </div>
    ),
  };
  // começar de novo não troca mago por maga: volta à pessoa pronta de quem está no palco
  const zero = ficha.forma === inicio.forma ? inicio : partida(ficha.forma);
  const mudou = JSON.stringify(ficha) !== JSON.stringify(zero);

  return (
    <main className="cp cp3" data-element={ficha.elemento} data-etapa={carta ? 'carta' : atual.id}>
      <div className="cp-palco">
        <div ref={cena} className="cp3-cena" data-pronta={pronto || undefined} data-troca={trocando || undefined} role="img" tabIndex={0} aria-label="Seu personagem. As setas para os lados giram, e Home volta à frente." aria-busy={montando} onKeyDown={tecla} />
        {(!pronto || trocando) && <p className="cp3-espera" role="status">{!pronto ? 'Dando forma ao personagem…' : ficha.forma === 'feminino' ? 'Chamando a maga…' : 'Chamando o mago…'}</p>}
        {pronto && montando && !trocando && <span className="cp3-trabalha" aria-hidden="true" />}
        {!carta && atual.id === 'corpo' && pronto && <ReguaDeAltura caixa={regua} valor={ficha.altura} onMudar={(altura) => arrasta({ altura })} onSoltar={solta} />}
        {!carta && (
          <h1 className="cp-titulo cp3-titulo">
            <svg viewBox="0 0 34 40" aria-hidden="true"><path d="M33 2.500C17 2.500 6 11.500 6 23.500c0 7.500 4.600 12.500 10.700 12.500 5 0 8.300-3.400 8.300-7.600 0-3.700-2.600-6.200-5.800-6.200-2.700 0-4.700 1.900-4.700 4.300 0 2 1.400 3.400 3.200 3.400 M6.300 20C4.200 16.800 2.300 15.400 1 15.200" /></svg>
            {atual.titulo}
          </h1>
        )}
        {!carta && atual.id === 'corpo' && mudou && !dica.visivel && <button type="button" className="cp3-recomeca" onClick={() => { pessoas.current = {}; escolhe(zero); }}>Começar de novo</button>}
        {dica.visivel && <DicaDeGesto className="cp3-dica" texto="arraste para girar" />}
        <button type="button" className="cp-sair" aria-label="Sair sem salvar" onClick={() => navigate('/santuario')}><X size={20} aria-hidden="true" /></button>
      </div>

      {carta ? (
        <section className="cp-carta" aria-labelledby="cp-titulo">
          <p className="cp-remetente">Uma carta do Conselho</p>
          <h1 id="cp-titulo">O Conselho te chama</h1>
          <p>Antes de entrar no Santuário, mostre quem você é: mago ou maga, rosto, cabelo, elemento e nome. Tudo pode mudar depois, no Camarim.</p>
          <button type="button" className="cp-fita" onClick={() => vai(0)}>Abrir o chamado</button>
        </section>
      ) : (
        <form className="cp-folha" onSubmit={concluir}>
          <nav className="cp-medalhoes" aria-label="Passos da criação">
            {ETAPAS.map((e, i) => (
              <button key={e.id} type="button" className="cp-medalhao" aria-label={e.nome} aria-current={i === etapa ? 'step' : undefined} onClick={() => vai(i)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={e.sigilo} /></svg>
              </button>
            ))}
          </nav>

          {naRoda && (
            <div className="cp3-abas">
              <button type="button" className="cp3-volta" onClick={() => setRoda(false)}><ChevronLeft size={18} aria-hidden="true" />{aba.id === 'barba' ? 'Voltar às barbas' : 'Voltar aos cortes'}</button>
            </div>
          )}
          {!naRoda && abasDaEtapa.length > 1 && (
            <div className="cp3-abas" role="group" aria-label={`Partes de ${atual.nome.toLowerCase()}`}>
              {abasDaEtapa.map((a) => <button key={a.id} type="button" aria-pressed={a.id === aba.id} onClick={() => { setRoda(false); setAbas((q) => ({ ...q, [atual.id]: a.id })); }}>{a.nome}</button>)}
            </div>
          )}

          <div key={`${atual.id}/${aba.id}/${naRoda}`} className="cp3-conteudo">{paineis[`${atual.id}/${aba.id}`]()}</div>

          {proxima ? (
            <div className="cp3-pe">
              <button type="button" className="cp3-ferramenta" onClick={() => escolhe({ ...sorteia(ficha.forma) })}><Dices size={20} aria-hidden="true" />Sortear</button>
              <button type="button" className="cp3-ferramenta" disabled={!historia.length} onClick={desfaz}><Undo2 size={20} aria-hidden="true" />Desfazer</button>
              <button type="button" className="cp-proximo" onClick={() => vai(etapa + 1)}><span>Próximo ·</span>{proxima.nome}<ChevronRight size={18} aria-hidden="true" /></button>
            </div>
          ) : <button type="submit" className="cp-fita" disabled={!nome.trim()} aria-busy={jurando || undefined}>{editando ? 'Guardar no Camarim' : 'Entrar no Santuário'}</button>}
        </form>
      )}
    </main>
  );
}

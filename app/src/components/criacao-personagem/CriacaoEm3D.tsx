import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Dices, Minus, Plus, Undo2, X } from 'lucide-react';
import { ELEMENTS } from '@/constants';
import { DicaDeGesto, useDicaDeGesto } from '@/components/ui/DicaDeGesto';
import { lerPersonagem, novoIdDoPersonagem, personagemDe, type Forma, type Linhagem } from '@/lib/personagem/personagem';
import { chaveDoRetrato, guardaRetrato } from '@/lib/personagem/retrato';
import { carregaPessoa } from '@/lib/personagem3d/dados';
import {
  ALTURA, BARBAS_DA_TELA, CORTES_DA_TELA, DO_MAGO, MARCAS, OCULOS_DA_TELA, PASSOS_DA_REGUA, ROSTOS, SOBRANCELHAS_DA_TELA, TONS_DE_CABELO, TONS_DE_OLHO, TONS_DE_PELE, TRAJES,
  alturaValida, detalhesDa, escolhasDa, fichaInicial, partida, pecasDe, posicaoDoTom, rgbDe, sorteia, tomEm, type Ficha, type Peca,
} from '@/lib/personagem3d/opcoes';
import { Palco, type Vista } from '@/lib/personagem3d/palco';
import { useAppStore } from '@/stores/appStore';
import { EscolheCor } from './EscolheCor';
import { Estandartes } from './Estandartes';
import { HomemOuMulher } from './HomemOuMulher';
import { ReguaDeAltura, ajustaRegua } from './ReguaDeAltura';
import './criacao-3d.css';

interface Aba { id: string; nome: string; vista: Vista; para?: Forma }
interface Etapa { id: 'rosto' | 'cabelo' | 'olhos' | 'corpo' | 'traje' | 'nome'; nome: string; sigilo: string; abas: readonly Aba[] }

const ETAPAS: readonly Etapa[] = [
  { id: 'rosto', nome: 'Rosto', sigilo: 'M5.500 9.200C5.500 5.300 8.200 2.800 12 2.800s6.500 2.500 6.500 6.400c0 5.700-3 10.600-6.500 12-3.500-1.400-6.500-6.300-6.500-12Z M8 9.300c.900-.800 2.100-.800 3 0 M13 9.300c.900-.800 2.100-.800 3 0 M12 10.500v3.600h-1.100 M9.900 17c1.300.800 2.900.800 4.200 0',
    abas: [{ id: 'rosto', nome: 'Rosto', vista: 'rosto' }] },
  { id: 'cabelo', nome: 'Cabelo', sigilo: 'M4 3h3.300v18H4Z M7.300 5.300h3.200 M7.300 8.600h3.200 M7.300 12h3.200 M7.300 15.400h3.200 M7.300 18.700h3.200 M14.300 3c4.400 2.600 4.300 5.900 1.900 8.700-2.300 2.700-2.200 6 1.400 9.300 M18.600 3.700c2.700 3 2.200 6.200.300 8.600-1.600 2-1.500 4.500.800 6.900',
    abas: [{ id: 'cabelo', nome: 'Cabelo', vista: 'cabelo' }, { id: 'barba', nome: 'Barba', vista: 'rosto', para: 'masculino' }] },
  { id: 'olhos', nome: 'Olhos', sigilo: 'M2.200 13C4.800 9 8 7 12 7s7.200 2 9.800 6c-2.600 3.700-5.800 5.600-9.800 5.600S4.800 16.700 2.200 13Z M12 9.700a3.200 3.200 0 1 1 0 6.400 3.200 3.200 0 1 1 0-6.400Z M12 12.200v1.400 M12 2.800v1.900 M6.600 4.200l.900 1.700 M17.400 4.200l-.900 1.700',
    abas: [{ id: 'olhos', nome: 'Olhos', vista: 'olhos' }, { id: 'oculos', nome: 'Óculos', vista: 'rosto' }] },
  { id: 'corpo', nome: 'Altura', sigilo: 'M12 2.3a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 1 1 0-4.6Z M7.8 8.8h8.4l-1 6.2h-1.2l-.6 6.7h-2.8L10 15H8.8Z M20.5 3v18.5 M18.7 3h3.6 M18.7 21.5h3.6 M19.3 9.2h2.4 M19.3 15.3h2.4',
    abas: [{ id: 'altura', nome: 'Altura', vista: 'altura' }] },
  { id: 'traje', nome: 'Traje', sigilo: 'M12 2.500c-2.500 0-4.300 2-4.300 4.500L4 21h16L16.300 7c0-2.500-1.800-4.500-4.300-4.500Z M8.300 6.600c.700 2.200 2 3.200 3.700 3.200s3-1 3.700-3.200 M12 9.800V21 M10.200 12.600h3.600 M8.600 21l1-5 M15.400 21l-1-5',
    abas: [{ id: 'traje', nome: 'Traje', vista: 'traje' }] },
  { id: 'nome', nome: 'Nome', sigilo: 'M20.500 2.800C12.800 3.400 7.900 8.200 6.400 16.300c7.800-.300 13.500-5 14.100-13.500Z M20.500 2.800C15 7 9.500 11.800 3.500 21.300 M11 12.600l4.700.300 M13.200 21.200h7.300',
    abas: [{ id: 'nome', nome: 'Nome', vista: 'juramento' }] },
];
/** antes dos passos: a carta e a pergunta */
const CARTA = -2, PERGUNTA = -1;

const PASTA = '/personagem/v1/peca/';
const HISTORIA = 60;
/** O nome que a conta nova recebe antes de alguém escolher um. */
const NOME_PROVISORIO = 'Mago Iniciante';
const DO_ELEMENTO: Record<Linhagem, string> = { fogo: 'do Fogo', agua: 'da Água', terra: 'da Terra', ar: 'do Ar', tempo: 'do Tempo' };
/** Do que cada caminho cuida no app, para o elemento não ser só uma cor. */
const DOMINIO = (e: Linhagem) => (e === 'tempo' ? 'Ciclos & Ritmo' : ELEMENTS[e].domain);

/** O nome da seção, com o fio que corre até a beira, como no criador do jogo. */
const Rotulo = ({ children }: { children: ReactNode }) => <h2 className="cp3-rotulo">{children}</h2>;

/** Os tons naturais à mão, logo abaixo do corte; o último disco abre a roda, para qualquer cor. */
function TonsRapidos({ rotulo, valor, tons, onEscolher, onAbrir }: { rotulo: string; valor: string; tons: readonly string[]; onEscolher: (hex: string) => void; onAbrir: () => void }) {
  // um tom livre que o olho não separa de um dos naturais acende o natural
  const perto = tons.find((t) => rgbDe(t).reduce((d, v, i) => d + (v - rgbDe(valor)[i]) ** 2, 0) < 300), livre = !perto;
  return (
    <div className="cp3-tons" role="group" aria-label={rotulo}>
      {tons.map((tom, i) => <button key={tom} type="button" aria-label={`Tom natural ${i + 1} de ${tons.length}`} aria-pressed={tom === perto} style={{ '--tom': tom } as CSSProperties} onClick={() => onEscolher(tom)} />)}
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
 * Concluir guarda a ficha inteira no perfil e tira a foto que o app usa; sair não guarda nada. Sem XP, Prana ou pontuação.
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
  const [etapa, setEtapa] = useState(() => (lerPersonagem(salvo) ? 0 : CARTA));
  /** na primeira vez ninguém vem marcado: a pergunta espera a resposta */
  const [escolhida, setEscolhida] = useState<Forma | null>(() => lerPersonagem(salvo)?.forma ?? null);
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
  const dica = useDicaDeGesto('criacao-girar', pronto && etapa >= 0 && etapa < 3);
  const { esconder } = dica;

  const antes = etapa < 0;
  const atual = ETAPAS[Math.max(0, etapa)];
  const proxima = ETAPAS[etapa + 1];
  const abasDaEtapa = atual.abas.filter((a) => !a.para || a.para === ficha.forma);
  const aba = abasDaEtapa.find((a) => a.id === abas[atual.id]) ?? abasDaEtapa[0];
  const vista: Vista = antes ? 'rosto' : aba.vista;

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
  // atrás da carta e da pergunta o palco não aparece, e por isso não desenha
  useEffect(() => { palco.current?.descansa(antes); }, [antes, aoFalhar, esconder]);
  // a outra pessoa pronta chega antes do toque, para a troca não esperar a rede
  useEffect(() => { if (pronto) for (const f of ['masculino', 'feminino'] as const) { const p = partida(f); carregaPessoa(p.rosto, p.traje).catch(() => undefined); } }, [pronto]);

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
    const ultima = historia.at(-1);
    if (!ultima) return;
    setHistoria((h) => h.slice(0, -1));
    setMarco(ultima);
    setFicha(ultima);
  };
  const vai = (i: number) => { setEtapa(i); setRoda(false); palco.current?.frente(); };
  const respondeQuem = (forma: Forma) => {
    setEscolhida(forma);
    if (forma === ficha.forma) return;
    pessoas.current[ficha.forma] = ficha;
    const nova = pessoas.current[forma] ?? partida(forma);
    setFicha(nova);
    setMarco(nova);
    // o Desfazer vale para a pessoa que está no palco: ele nunca troca uma pela outra
    setHistoria([]);
    setAbas({});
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
    if (!nome.trim() || antes || proxima || jurando) return;
    const chapeu = lerPersonagem(salvo)?.chapeu ?? true;
    const personagem = personagemDe(escolhasDa(ficha, chapeu), new Date(), novoIdDoPersonagem(), detalhesDa(ficha));
    updateUser({ name: nome.trim(), personagem });
    // as fotos, de corpo inteiro e de perto, saem da pessoa que já está no palco; se não der, o app tira outra quando precisar
    for (const plano of ['corpo', 'perto'] as const) {
      const chave = chaveDoRetrato(personagem, plano);
      void palco.current?.fotografa(ficha, plano).then((foto) => { if (foto && chave) guardaRetrato(chave, foto); });
    }
    setJurando(true);
    setTimeout(() => navigate('/santuario'), palco.current?.celebra() ?? 0);
  };

  const trocando = pronto && montando && noPalco !== ficha.forma;
  const comRosto = (peca: string) => (id: string) => `${peca}-${id}-${ficha.rosto}`;
  const cabelo = () => <EscolheCor rotulo="Cor do cabelo" valor={ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(c) => arrasta({ cabelo: c })} onSoltar={solta} />;
  const corDaBarba = () => <EscolheCor rotulo="Cor da barba" valor={ficha.corDaBarba ?? ficha.cabelo} tons={TONS_DE_CABELO} onMudar={(c) => arrasta({ corDaBarba: c })} onSoltar={solta} />;
  const corDoOlho = () => <EscolheCor rotulo="Cor dos olhos" valor={ficha.olho} tons={TONS_DE_OLHO} onMudar={(olho) => arrasta({ olho })} onSoltar={solta} />;
  const naRoda = roda && (aba.id !== 'barba' || ficha.barba !== 'nenhuma');
  const comRoda = (cor: () => ReactNode, pecas: ReactNode) => (naRoda ? cor() : pecas);
  const { forma } = ficha, meus = DO_MAGO[forma];
  const rostos = pecasDe(ROSTOS, forma), trajes = pecasDe(TRAJES, forma);
  const paineis: Record<string, () => ReactNode> = {
    'rosto/rosto': () => (
      <>
        {rostos.length > 1 && <Fileira grupo="rosto" rotulo="Formato do rosto" pecas={rostos} valor={ficha.rosto} imagem={(id) => `rosto-${id}`} onEscolher={(rosto) => escolhe({ rosto })} />}
        <Rotulo>Tom de pele</Rotulo>
        <ReguaDePele valor={ficha.pele} onMudar={(pele) => arrasta({ pele })} onSoltar={solta} />
        <Rotulo>Marcas</Rotulo>
        <Fileira grupo="marca" rotulo="Marcas" pecas={MARCAS} valor={ficha.marca} imagem={comRosto('marca')} onEscolher={(marca) => escolhe({ marca })} />
      </>
    ),
    'cabelo/cabelo': () => comRoda(cabelo, (
      <>
        <Fileira grupo="corte" rotulo="Corte de cabelo" pecas={CORTES_DA_TELA} valor={ficha.corte} imagem={comRosto('corte')} onEscolher={(corte) => escolhe({ corte })} />
        <Rotulo>Cor do cabelo</Rotulo>
        <TonsRapidos rotulo="Cor do cabelo" valor={ficha.cabelo} tons={TONS_DE_CABELO} onEscolher={(c) => escolhe({ cabelo: c })} onAbrir={() => setRoda(true)} />
      </>
    )),
    'cabelo/barba': () => comRoda(corDaBarba, (
      <>
        <Fileira grupo="barba" rotulo="Barba" pecas={pecasDe(BARBAS_DA_TELA, forma)} valor={ficha.barba} imagem={comRosto('barba')} onEscolher={(barba) => escolhe({ barba })} />
        {ficha.barba !== 'nenhuma' && (
          <>
            <Rotulo>Cor da barba</Rotulo>
            <TonsRapidos rotulo="Cor da barba" valor={ficha.corDaBarba ?? ficha.cabelo} tons={TONS_DE_CABELO} onEscolher={(c) => escolhe({ corDaBarba: c })} onAbrir={() => setRoda(true)} />
          </>
        )}
      </>
    )),
    'olhos/olhos': () => comRoda(corDoOlho, (
      <>
        <Fileira grupo="sobrancelha" rotulo="Sobrancelha" pecas={SOBRANCELHAS_DA_TELA} valor={ficha.sobrancelha} imagem={comRosto('sobrancelha')} onEscolher={(sobrancelha) => escolhe({ sobrancelha })} />
        <Rotulo>Cor dos olhos</Rotulo>
        <TonsRapidos rotulo="Cor dos olhos" valor={ficha.olho} tons={TONS_DE_OLHO} onEscolher={(olho) => escolhe({ olho })} onAbrir={() => setRoda(true)} />
      </>
    )),
    'olhos/oculos': () => <Fileira grupo="oculos" rotulo="Óculos" pecas={OCULOS_DA_TELA} valor={ficha.oculos} imagem={comRosto('oculos')} onEscolher={(oculos) => escolhe({ oculos })} />,
    'corpo/altura': () => (
      <div className="cp3-solto">
        <NumeroDaAltura valor={ficha.altura} onMudar={(altura) => escolhe({ altura })} />
        <p className="cp3-nota">Arraste a régua ou toque no número para digitar.</p>
      </div>
    ),
    'traje/traje': () => (
      <div className="cp3-solto">
        <Estandartes valor={ficha.elemento} onEscolher={(elemento) => escolhe({ elemento })} />
        <p className="cp3-elemento" aria-live="polite"><b>{meus.nome} {DO_ELEMENTO[ficha.elemento]}</b>{DOMINIO(ficha.elemento)}</p>
        <p className="cp3-nota">Só muda a cor do traje: no app, todos são seus.</p>
        {trajes.length > 1 && <Segmentos grupo="traje" rotulo="Modelo do traje" pecas={trajes} valor={ficha.traje} onEscolher={(traje) => escolhe({ traje })} />}
      </div>
    ),
    'nome/nome': () => (
      <div className="cp3-solto cp3-jura">
        <label htmlFor="cp3-nome">Como {forma === 'feminino' ? 'ela' : 'ele'} vai se chamar?</label>
        <input id="cp3-nome" className="cp-nome" value={nome} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Escreva o nome" onChange={(e) => setNome(e.target.value)} />
        <p className="cp3-nota">É por este nome que o app vai te chamar.</p>
      </div>
    ),
  };
  // começar de novo volta à pessoa pronta de quem está no palco, sem trocar homem por mulher
  const zero = forma === inicio.forma ? inicio : partida(forma);
  const mudou = JSON.stringify(ficha) !== JSON.stringify(zero);
  const voluta = <svg viewBox="0 0 34 40" aria-hidden="true"><path d="M33 2.5C17 2.5 6 11.5 6 23.500c0 7.500 4.600 12.500 10.700 12.500 5 0 8.300-3.400 8.300-7.600 0-3.700-2.600-6.200-5.800-6.200-2.700 0-4.700 1.900-4.700 4.300 0 2 1.400 3.400 3.200 3.400 M6.300 20C4.200 16.800 2.300 15.400 1 15.200" /></svg>;

  return (
    <main className="cp cp3" data-element={ficha.elemento} data-etapa={etapa === CARTA ? 'carta' : antes ? 'pergunta' : atual.id}>
      <div className="cp-palco" inert={antes}>
        <div ref={cena} className="cp3-cena" data-pronta={pronto || undefined} data-troca={trocando || undefined} role="img" tabIndex={0} aria-label="Seu personagem. As setas para os lados giram, e Home volta à frente." aria-busy={montando} onKeyDown={tecla} />
        {!antes && (!pronto || trocando) && <p className="cp3-espera" role="status">{forma === 'feminino' ? 'Dando forma à sua maga…' : 'Dando forma ao seu mago…'}</p>}
        {pronto && montando && !trocando && <span className="cp3-trabalha" aria-hidden="true" />}
        {!antes && atual.id === 'corpo' && pronto && !trocando && <ReguaDeAltura caixa={regua} valor={ficha.altura} onMudar={(altura) => arrasta({ altura })} onSoltar={solta} />}
        {!antes && (
          <div className="cp3-quem">
            <h1 className="cp-titulo cp3-titulo">{voluta}{meus.seu}</h1>
            <button type="button" aria-label={`${meus.pessoa}. Trocar entre homem e mulher`} onClick={() => vai(PERGUNTA)}><ArrowLeftRight size={16} aria-hidden="true" />Trocar</button>
          </div>
        )}
        {!antes && atual.id === 'corpo' && mudou && !dica.visivel && <button type="button" className="cp3-recomeca" onClick={() => escolhe(zero)}>Começar de novo</button>}
        {dica.visivel && <DicaDeGesto className="cp3-dica" texto="arraste para girar" />}
      </div>

      {antes ? (
        <section className="cp3-pergunta" aria-labelledby="cp-titulo">
          {etapa === PERGUNTA && <h1 id="cp-titulo" className="cp-titulo cp3-titulo">{voluta}Homem ou mulher?</h1>}
          {etapa === PERGUNTA && <p className="cp3-convite">Toque em quem vai representar você. Dá para trocar depois.</p>}
          <HomemOuMulher valor={etapa === CARTA ? null : escolhida} onEscolher={respondeQuem} parado={etapa === CARTA} onAbrir={() => vai(PERGUNTA)} />
          {etapa === CARTA ? (
            <div className="cp-carta">
              <p className="cp-remetente">Uma carta do Conselho</p>
              <h1 id="cp-titulo">O Conselho te chama</h1>
              <p>Antes de entrar no Santuário, crie quem vai representar você: a pessoa, o rosto, o traje e o nome. Tudo pode mudar depois, no Camarim.</p>
              <button type="button" className="cp-fita" onClick={() => vai(PERGUNTA)}>Abrir o chamado</button>
            </div>
          ) : (
            <button type="button" className="cp-proximo cp3-segue" disabled={!escolhida} onClick={() => vai(0)}>
              {escolhida ? <>Seguir com {DO_MAGO[escolhida].seu.toLowerCase()}<ChevronRight size={18} aria-hidden="true" /></> : 'Escolha uma pessoa'}
            </button>
          )}
        </section>
      ) : (
        <form className="cp-folha" onSubmit={concluir}>
          <nav className="cp-medalhoes" aria-label="Passos da criação">
            {ETAPAS.map((e, i) => (
              <button key={e.id} type="button" className="cp3-passo" aria-current={i === etapa ? 'step' : undefined} onClick={() => vai(i)}>
                <span className="cp-medalhao" data-aceso={i === etapa || undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={e.sigilo} /></svg></span>
                {e.nome}
              </button>
            ))}
          </nav>

          {naRoda && (
            <div className="cp3-abas">
              <button type="button" className="cp3-volta" onClick={() => setRoda(false)}><ChevronLeft size={18} aria-hidden="true" />{aba.id === 'barba' ? 'Voltar às barbas' : aba.id === 'olhos' ? 'Voltar aos olhos' : 'Voltar aos cortes'}</button>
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
              <button type="button" className="cp3-ferramenta" onClick={() => escolhe({ ...sorteia(forma) })}><Dices size={20} aria-hidden="true" />Sortear</button>
              <button type="button" className="cp3-ferramenta" disabled={!historia.length} onClick={desfaz}><Undo2 size={20} aria-hidden="true" />Desfazer</button>
              <button type="button" className="cp-proximo" onClick={() => vai(etapa + 1)}>Próximo<ChevronRight size={18} aria-hidden="true" /></button>
            </div>
          ) : <button type="submit" className="cp-fita" disabled={!nome.trim()} aria-busy={jurando || undefined}>{editando ? 'Guardar no Camarim' : 'Entrar no Santuário'}</button>}
        </form>
      )}
      <button type="button" className="cp-sair cp3-sair" aria-label="Sair sem salvar" onClick={() => navigate('/santuario')}><X size={20} aria-hidden="true" /></button>
    </main>
  );
}

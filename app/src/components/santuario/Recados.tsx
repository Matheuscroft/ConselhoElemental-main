import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, BookOpen, Briefcase, CalendarHeart, CookingPot, Flower2, House, Orbit, PawPrint, Sprout, Stethoscope, Droplet, Dumbbell, GraduationCap, HeartHandshake, Languages, MoonStar, Palette, ScanFace, ScrollText, Settings2, TreePalm, Vault, Waves, X, type LucideIcon } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { AvisoDoSantuario } from './AvisoDoSantuario';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { SigiloBotica } from '@/components/botica/SigiloBotica';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { useCaldeirao } from '@/components/caldeirao/useCaldeirao';
import { lerDestaque } from '@/components/lacos/comum';
import { diaDaUltimaPratica } from '@/lib/chakras/santuario';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { guardarDispensa, lerRecados, limpar, mudarModulo } from '@/lib/recados/dispensas';
import { recadosDe } from '@/lib/recados/fontes';
import { juntarRecados } from '@/lib/recados/juntar';
import { useWeekStartsOnPreference } from '@/lib/temporal';
import { MODULOS_DE_RECADO, type ModuloDeRecado, type Recado, type RecadosGravados } from '@/lib/recados/tipos';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import '@/styles/folha-de-ajustes.css';
import './recados.css';

/** Arrasto que decide: abaixo disso o cartão volta ao lugar. */
const LIMIAR_PX = 90;
const VOO_MS = 220;

const ICONES: Record<Exclude<ModuloDeRecado, 'botica' | 'oraculo' | 'listas' | 'documentos'>, LucideIcon> = {
  nucleo: ScrollText, metas: MoonStar, mare: Waves, repouso: BedDouble, hidratacao: Droplet, alimentacao: CookingPot, cofre: Vault, lacos: HeartHandshake,
  treino: Dumbbell, oficio: Briefcase, liceu: GraduationCap, idiomas: Languages, leitura: BookOpen, atelie: Palette, morada: House, jardim: Sprout, bestiario: PawPrint, espelho: ScanFace, arcadia: TreePalm,
  enfermaria: Stethoscope, astrolabio: Orbit, chakras: Flower2, datas: CalendarHeart,
};
const nomeDo = (modulo: ModuloDeRecado) => MODULOS_DE_RECADO.find(item => item.id === modulo)?.nome ?? '';

function Sigilo({ modulo }: { modulo: ModuloDeRecado }) {
  if (modulo === 'botica') return <SigiloBotica size={16} />;
  if (modulo === 'listas' || modulo === 'documentos') return <ArcaneIcon name={modulo} size={18} />;
  if (modulo === 'oraculo') return <ArcaneIcon name="oraculo" size={18} />;
  const Icone = ICONES[modulo];
  return <Icone size={16} aria-hidden="true" />;
}

const semMovimento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Os recados do Santuário (ADR-023): uma pilha acima do painel, um cartão por vez. Arrastar para a esquerda dispensa e para a
 * direita deixa para mais tarde; o × e as setas do teclado fazem o mesmo. Os recados são calculados do estado; só a dispensa
 * fica gravada em `user.recados`. Nada aqui dá XP nem Prana.
 */
export function Recados() {
  const { now } = useLiveDate();
  const tasks = useAppStore(s => s.tasks), habits = useAppStore(s => s.habits), user = useAppStore(s => s.user);
  const metasDoCeu = useAppStore(s => s.metasDoCeu), mares = useAppStore(s => s.mares);
  const cofreItens = useAppStore(s => s.cofreItens), cofreLancamentos = useAppStore(s => s.cofreLancamentos);
  const lacosItens = useAppStore(s => s.lacosItens), lacosMomentos = useAppStore(s => s.lacosMomentos);
  const cycleSequences = useAppStore(s => s.cycleSequences), sequenceMemberships = useAppStore(s => s.sequenceMemberships);
  const workJobs = useAppStore(s => s.workJobs), workExceptions = useAppStore(s => s.workExceptions), liceuItens = useAppStore(s => s.liceuItens);
  const sleepEntries = useAppStore(s => s.sleepEntries), foodEntries = useAppStore(s => s.foodEntries), alimentosEmCasa = useAppStore(s => s.alimentosEmCasa), listasItens = useAppStore(s => s.listasItens);
  const workShifts = useAppStore(s => s.workShifts), liceuRegistros = useAppStore(s => s.liceuRegistros), idiomas = useAppStore(s => s.idiomas);
  const books = useAppStore(s => s.books), atelieItens = useAppStore(s => s.atelieItens), atelieRegistros = useAppStore(s => s.atelieRegistros);
  const moradaItens = useAppStore(s => s.moradaItens), moradaRegistros = useAppStore(s => s.moradaRegistros);
  const jardimItens = useAppStore(s => s.jardimItens), jardimRegistros = useAppStore(s => s.jardimRegistros);
  const bestiarioItens = useAppStore(s => s.bestiarioItens), bestiarioRegistros = useAppStore(s => s.bestiarioRegistros);
  const arcadiaItens = useAppStore(s => s.arcadiaItens), arcadiaRegistros = useAppStore(s => s.arcadiaRegistros);
  const espelhoItens = useAppStore(s => s.espelhoItens);
  const sessoes = useWorkoutStore(s => s.nativeHistory), templates = useWorkoutStore(s => s.templates);
  const medidas = useWorkoutStore(s => s.bodyMeasurements), catalogo = useWorkoutStore(s => s.nativeCatalog);
  const { weekStartsOn } = useWeekStartsOnPreference();
  const saudeItens = useAppStore(s => s.saudeItens), saudeRegistros = useAppStore(s => s.saudeRegistros);
  const leiturasDoOraculo = useAppStore(s => s.leiturasDoOraculo), cuidadosDoBaralho = useAppStore(s => s.cuidadosDoBaralho);
  const ultimaPraticaDosChakras = useAppStore(s => diaDaUltimaPratica(s.leiturasDosChakras));
  const { dados: dadosDoMapa, nascimento } = useAstrologia();
  const { refeicoes, metaAtual, resultado } = useCaldeirao();
  const basal = resultado.meta?.basal ?? null;
  const chaveDoCaldeirao = JSON.stringify([refeicoes, metaAtual]);
  const updateUser = useAppStore(s => s.updateUser);
  const gravado = useMemo(() => lerRecados(user.recados), [user.recados]);
  const [ajustes, setAjustes] = useState(false);
  const [anuncio, setAnuncio] = useState('');

  const pilha = useMemo(() => {
    const estado = {
      tasks, habits, user, metasDoCeu, mares, cofreItens, cofreLancamentos, lacosItens, lacosMomentos,
      cycleSequences, sequenceMemberships, workJobs, workExceptions, workShifts, liceuItens, liceuRegistros, sleepEntries, foodEntries, alimentosEmCasa, listasItens,
      idiomas, books, atelieItens, atelieRegistros, moradaItens, moradaRegistros, jardimItens, jardimRegistros, bestiarioItens, bestiarioRegistros, espelhoItens, arcadiaItens, arcadiaRegistros, treinos: { sessoes, templates, medidas, catalogo },
      saudeItens, saudeRegistros, leiturasDoOraculo, cuidadosDoBaralho, ultimaPraticaDosChakras, astrologia: { dados: dadosDoMapa, nascimento },
      caldeirao: { refeicoes, meta: metaAtual, basal },
    };
    const opcoes = { nomes: gravado.nomes, hemisferio: savedHemisphere(), destaqueDoLacos: lerDestaque(), comecoDaSemana: weekStartsOn };
    return juntarRecados(recadosDe(estado, now, opcoes), gravado, now);
    // `refeicoes` e `metaAtual` saem novos a cada render do Caldeirão: a chave deles é o conteúdo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, habits, user, metasDoCeu, mares, cofreItens, cofreLancamentos, lacosItens, lacosMomentos, cycleSequences, sequenceMemberships,
    workJobs, workExceptions, workShifts, liceuItens, liceuRegistros, sleepEntries, foodEntries, alimentosEmCasa, listasItens, idiomas, books, atelieItens, atelieRegistros, moradaItens, moradaRegistros, jardimItens, jardimRegistros, bestiarioItens, bestiarioRegistros, espelhoItens, arcadiaItens, arcadiaRegistros,
    sessoes, templates, medidas, catalogo, weekStartsOn, saudeItens, saudeRegistros, leiturasDoOraculo, cuidadosDoBaralho, ultimaPraticaDosChakras,
    dadosDoMapa, nascimento, chaveDoCaldeirao, basal, gravado, now]);

  const gravar = (proximo: RecadosGravados) => updateUser({ recados: proximo });
  const tirar = (recado: Recado, como: 'dispensar' | 'maisTarde') => {
    gravar(guardarDispensa(gravado, recado, como, new Date()));
    setAnuncio(como === 'dispensar' ? `Recado dispensado: ${recado.titulo}.` : `Para mais tarde: ${recado.titulo}.`);
  };

  return <section className="rc-recados" aria-labelledby="rc-titulo">
    <div className="ds-secao rc-cabeca">
      <h2 id="rc-titulo">Recados</h2>
      <span className="rc-conta" aria-hidden={pilha.length === 0}>{pilha.length > 0 ? `1 de ${pilha.length}` : ''}</span>
      <button type="button" className="rc-ajustar" aria-label="Ajustar recados" onClick={() => setAjustes(true)}><Settings2 size={18} aria-hidden="true" /></button>
    </div>
    <p className="rc-anuncio" role="status" aria-live="polite">{anuncio}</p>
    {pilha.length === 0
      ? <p className="rc-vazio"><ArcaneIcon name="pergaminhoLacrado" size={22} />Tudo em dia</p>
      : <Pilha recados={pilha} aoTirar={tirar} />}
    <AjustesDosRecados aberta={ajustes} aoFechar={() => setAjustes(false)} gravado={gravado} aoMudar={proximo => gravar(limpar(proximo, new Date()))} />
  </section>;
}

function Pilha({ recados, aoTirar }: { recados: readonly Recado[]; aoTirar: (recado: Recado, como: 'dispensar' | 'maisTarde') => void }) {
  const [arrasto, setArrasto] = useState<{ id: string; pointerId: number; x: number; dx: number } | null>(null);
  const [voando, setVoando] = useState<{ id: string; lado: -1 | 1 } | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const topo = recados[0];

  const soltar = (recado: Recado, lado: -1 | 1) => {
    const como = lado < 0 ? 'dispensar' : 'maisTarde';
    if (semMovimento()) { aoTirar(recado, como); return; }
    setVoando({ id: recado.id, lado });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setVoando(null); aoTirar(recado, como); }, VOO_MS);
  };

  const aoApertar = (evento: PointerEvent<HTMLElement>) => {
    if ((evento.target as HTMLElement).closest('a, button') || (evento.pointerType === 'mouse' && evento.button !== 0) || voando) return;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    setArrasto({ id: topo.id, pointerId: evento.pointerId, x: evento.clientX, dx: 0 });
  };
  const aoMover = (evento: PointerEvent<HTMLElement>) => {
    if (!arrasto || arrasto.pointerId !== evento.pointerId) return;
    setArrasto({ ...arrasto, dx: evento.clientX - arrasto.x });
  };
  const aoLargar = (evento: PointerEvent<HTMLElement>) => {
    if (!arrasto || arrasto.pointerId !== evento.pointerId) return;
    const { dx } = arrasto;
    setArrasto(null);
    if (Math.abs(dx) >= LIMIAR_PX) soltar(topo, dx < 0 ? -1 : 1);
  };
  const aoTeclar = (evento: KeyboardEvent<HTMLElement>) => {
    if (evento.target !== evento.currentTarget) return;
    if (evento.key === 'ArrowLeft') { evento.preventDefault(); soltar(topo, -1); }
    if (evento.key === 'ArrowRight') { evento.preventDefault(); soltar(topo, 1); }
  };

  const dx = arrasto?.id === topo.id ? arrasto.dx : 0;
  const forca = Math.min(1, Math.abs(dx) / LIMIAR_PX);
  return <div className="rc-pilha" data-camadas={Math.min(3, recados.length)}>
    {recados.slice(0, 3).map((recado, camada) => {
      const eTopo = camada === 0, voa = voando?.id === recado.id ? voando.lado : 0;
      const estilo = eTopo
        ? { transform: voa ? `translateX(${voa * 120}%) rotate(${voa * 14}deg)` : dx ? `translateX(${dx}px) rotate(${dx / 24}deg)` : undefined, opacity: voa ? 0 : undefined }
        : undefined;
      return <article key={recado.id} className="rc-cartao" data-modulo={recado.modulo} data-camada={camada}
        data-arrastando={eTopo && arrasto ? '' : undefined} style={estilo} aria-hidden={eTopo ? undefined : true}
        tabIndex={eTopo ? 0 : -1} aria-roledescription="recado"
        aria-label={eTopo ? `${nomeDo(recado.modulo)}: ${recado.titulo}. Seta para a esquerda dispensa; seta para a direita deixa para mais tarde.` : undefined}
        onPointerDown={eTopo ? aoApertar : undefined} onPointerMove={eTopo ? aoMover : undefined}
        onPointerUp={eTopo ? aoLargar : undefined} onPointerCancel={eTopo ? () => setArrasto(null) : undefined}
        onKeyDown={eTopo ? aoTeclar : undefined}>
        {eTopo && <>
          <header className="rc-topo"><span className="rc-sigilo"><Sigilo modulo={recado.modulo} /></span>
            <span className="rc-modulo">{nomeDo(recado.modulo)}</span>
            <button type="button" className="rc-x" aria-label={`Dispensar: ${recado.titulo}`} onClick={() => soltar(recado, -1)}><X size={18} aria-hidden="true" /></button>
          </header>
          <p className="rc-titulo">{recado.titulo}</p>
          {recado.apoio && <p className="rc-apoio">{recado.apoio}</p>}
          <Link className="ds-botao rc-acao" data-tipo="secundario" to={recado.acao.rota}>{recado.acao.rotulo}</Link>
          <span className="rc-etiqueta" data-lado="esquerda" aria-hidden="true" style={{ opacity: dx < 0 ? forca : 0 }}>Dispensar</span>
          <span className="rc-etiqueta" data-lado="direita" aria-hidden="true" style={{ opacity: dx > 0 ? forca : 0 }}>Mais tarde</span>
        </>}
      </article>;
    })}
  </div>;
}

function AjustesDosRecados({ aberta, aoFechar, gravado, aoMudar }: { aberta: boolean; aoFechar: () => void; gravado: RecadosGravados; aoMudar: (proximo: RecadosGravados) => void }) {
  return <Sheet open={aberta} onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system repouso-folha">
      <SheetHeader><SheetTitle>Ajustes dos recados</SheetTitle><SheetDescription className="sr-only">Quais módulos mandam recados e se os nomes aparecem.</SheetDescription></SheetHeader>
      <section className="ajuste" aria-labelledby="rc-nomes"><div className="ajuste-linha">
        <ScrollText size={20} aria-hidden="true" />
        <div><h3 id="rc-nomes">Nomes nos recados</h3><p>{gravado.nomes ? 'Mostra a pessoa, o item ou a conta' : 'Texto genérico, como “Um aniversário amanhã”'}</p></div>
        <button type="button" role="switch" className="ajuste-chave" aria-checked={gravado.nomes} aria-labelledby="rc-nomes" onClick={() => aoMudar({ ...gravado, nomes: !gravado.nomes })}><span /></button>
      </div></section>
      <AvisoDoSantuario />
      <section className="ajuste" aria-labelledby="rc-modulos">
        <h3 id="rc-modulos" className="rc-ajuste-titulo">Quem manda recados</h3>
        {MODULOS_DE_RECADO.map(modulo => {
          const ligado = !gravado.desligados.includes(modulo.id), id = `rc-modulo-${modulo.id}`;
          return <div key={modulo.id} className="ajuste-linha">
            <Sigilo modulo={modulo.id} />
            <div><p id={id}>{modulo.nome}</p></div>
            <button type="button" role="switch" className="ajuste-chave" aria-checked={ligado} aria-labelledby={id} onClick={() => aoMudar(mudarModulo(gravado, modulo.id, !ligado))}><span /></button>
          </div>;
        })}
        <p className="ajuste-nota">Saúde e emoções aparecem sempre com texto genérico. Recados não dão pontos.</p>
      </section>
    </SheetContent>
  </Sheet>;
}

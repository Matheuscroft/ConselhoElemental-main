import { ultimoValor } from '@/lib/alimentacao/corpo';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Coffee, Eye, EyeOff, GlassWater, Minus, Plus, Undo2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Brim, type Gole } from '@/components/hidratacao/Brim';
import { LembreteDaAgua } from '@/components/hidratacao/LembreteDaAgua';
import { miniaturas } from '@/components/hidratacao/palco-agua';
import { Recipiente3D } from '@/components/hidratacao/Recipiente3D';
import { formaDe } from '@/lib/hidratacao/brim';
import { BEBIDAS, bebidaDe, rotuloDoModo, type Modo } from '@/lib/hidratacao/bebidas';
import { useAppStore } from '@/stores/appStore';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { isHabitCompletedOnDate } from '@/stores/app/helpers';
import { findHydrationHabit } from '@/stores/app/hydration';
import {
  AREA_NUTRICAO, LIMITES, UNIDADE_AGUA, calcularMetaDiaria, metaAlcancada, passouDoLimiteNaHora, readHydrationSettings,
  type ClimaHidratacao, type PerfilHidratacao, type Recipiente, type TipoRecipiente,
} from '@/lib/hidratacao/meta';
import { areaHref } from '@/components/elemental/navigation';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import './hidratacao.css';

const ml = (value: number) => `${value.toLocaleString('pt-BR')} ml`;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const TIPOS: { valor: TipoRecipiente; rotulo: string }[] = [
  { valor: 'copo', rotulo: 'Copo' }, { valor: 'garrafa', rotulo: 'Garrafa' }, { valor: 'squeeze', rotulo: 'Squeeze' },
];
const VOLUME_MIN = 50;
const CLIMAS: { valor: ClimaHidratacao; rotulo: string }[] = [
  { valor: 'ameno', rotulo: 'Ameno' }, { valor: 'quente', rotulo: 'Quente' }, { valor: 'muito_quente', rotulo: 'Muito quente' },
];
type Secao = 'beber' | 'recipientes' | 'meta';
const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';

export function Hidratacao() {
  const id = useId();
  const user = useAppStore(state => state.user);
  const habits = useAppStore(state => state.habits);
  const { drinkBeverage, undoWater, addHydrationVessel, setHydrationVesselArchived, saveHydrationProfile } = useAppStore();
  const settings = readHydrationSettings(user.hydration);
  const habit = findHydrationHabit(habits);
  const hoje = new Date();
  // O peso mora nas medidas do Treino (ADR-011): o que foi medido lá vale aqui.
  useEffect(() => { useWorkoutStore.getState().alinharPesoDaAgua(true); }, []);
  const meta = calcularMetaDiaria(settings.perfil);
  const alvo = habit?.dailyTracking?.target ?? meta.metaMl;
  const { items, total } = dailyQuantity(habit?.dailyEntries ?? [], hoje, UNIDADE_AGUA);
  const concluido = !!habit && isHabitCompletedOnDate(habit, hoje);
  const excesso = passouDoLimiteNaHora(items, hoje);
  const alcance = metaAlcancada(items, alvo);
  // Mugs are for coffee and tea, not for water (Fábio); saved ones keep naming their old records.
  const deAgua = settings.recipientes.filter(item => item.tipo !== 'caneca');
  const visiveis = deAgua.filter(item => !item.arquivado);
  const nomeDe = (entry: { drinkId?: string; drinkMode?: string; vesselId?: string }) => {
    const bebida = bebidaDe(entry.drinkId);
    const base = entry.drinkId ? bebida.nome
      : entry.vesselId ? settings.recipientes.find(item => item.id === entry.vesselId)?.nome ?? 'Registro' : 'Água';
    return entry.drinkMode ? `${base}, ${rotuloDoModo(entry.drinkMode as Modo, bebida).toLowerCase()}` : base;
  };

  // Feedback shows in the section where the action happened.
  const [retorno, setRetorno] = useState<{ onde: Secao; aviso: string; erro: string }>({ onde: 'beber', aviso: '', erro: '' });
  const agir = (onde: Secao, acao: () => void, mensagem: string) => {
    try { acao(); setRetorno({ onde, aviso: mensagem, erro: '' }); return true; }
    catch (error) { setRetorno({ onde, aviso: '', erro: erroDe(error) }); return false; }
  };
  const retornoEm = (onde: Secao) => <>
    <p className="hidra-mensagem" role="status">{retorno.onde === onde ? retorno.aviso : ''}</p>
    {retorno.onde === onde && retorno.erro && <p className="hidra-erro" role="alert">{retorno.erro}</p>}
  </>;

  const adicionar = (gole: Gole) => {
    try {
      drinkBeverage(gole);
      setRetorno({ onde: 'beber', aviso: `${BEBIDAS.find(item => item.id === gole.drinkId)!.nome} registrado: ${ml(gole.volumeMl)}.`, erro: '' });
      return true;
    } catch (error) { setRetorno({ onde: 'beber', aviso: '', erro: erroDe(error) }); return false; }
  };
  const [ajustes, setAjustes] = useState<false | 'tudo' | 'meta'>(false);
  const navigate = useNavigate();
  const location = useLocation();
  // Back to where the person came from (Ciclos, Nutrição…); a direct visit goes to Nutrição.
  const fechar = () => { if (location.key !== 'default') navigate(-1); else navigate(areaHref('terra', AREA_NUTRICAO)); };
  const ultimo = items[items.length - 1];

  return <><main id="main-content" className="elemental-system hidratacao brim-tela" data-element="agua">
    <Brim recipientes={visiveis} total={total} alvo={alvo} inicial={ultimo && { drinkId: ultimo.drinkId, vesselId: ultimo.vesselId, mode: ultimo.drinkMode }}
      alcancada={alcance ? `Meta alcançada às ${hora(alcance.registro.recordedAt)}.${concluido ? ' O ciclo de hoje está concluído.' : ''}${alcance.excedenteMl > 0 ? ` +${ml(alcance.excedenteMl)} acima.` : ''}` : ''}
      onFechar={fechar} onAjustes={() => setAjustes('tudo')} onMeta={() => setAjustes('meta')} onAdicionar={adicionar}
      onDesfazer={() => { if (ultimo) agir('beber', () => undoWater(ultimo.id), 'Registro desfeito.'); }} />
    {excesso && <p className="hidra-alerta" role="alert">Mais de 1 litro na última hora. Os rins eliminam por volta disso por hora: vá com calma e espalhe ao longo do dia.</p>}
    <p className="sr-only" role="status">{retorno.onde === 'beber' ? retorno.aviso : ''}</p>
    {retorno.onde === 'beber' && retorno.erro && <p className="hidra-alerta" role="alert">{retorno.erro}</p>}

    <Dialog open={!!ajustes} onOpenChange={aberto => { if (!aberto) setAjustes(false); }}>
      <DialogContent className="hidra-folha ds-folha elemental-system hidratacao" onOpenAutoFocus={event => event.preventDefault()}>
        <DialogTitle className="hidra-folha-titulo ds-titulo-ornado">{ajustes === 'meta' ? 'Quanto beber por dia' : 'Sua água'}</DialogTitle>
        <DialogDescription className="sr-only">Meta diária, registros de hoje e recipientes.</DialogDescription>
        <MetaSecao perfil={settings.perfil} retorno={retornoEm('meta')} onSalvar={perfil => agir('meta', () => {
          saveHydrationProfile(perfil);
          // O peso mora nas medidas do Treino: o que for digitado aqui vira uma medida de lá.
          const treino = useWorkoutStore.getState();
          if (perfil.pesoKg !== undefined && perfil.pesoKg !== ultimoValor(treino.bodyMeasurements, 'weightKg')) treino.addBodyMeasurement({ weightKg: perfil.pesoKg });
        }, `Meta de ${ml(calcularMetaDiaria(perfil).metaMl)} salva.`)} />
        {ajustes === 'meta' ? <button type="button" className="ds-botao hidra-mais" data-tipo="secundario" onClick={() => setAjustes('tudo')}>Ver registros e recipientes</button> : <>
        <section className="ds-moldura hidra-bloco" aria-labelledby={`${id}-hoje`}>
          <h2 id={`${id}-hoje`} className="ds-titulo-ornado">Hoje</h2>
          <p className="hidra-contagem">{items.length === 1 ? '1 registro' : `${items.length} registros`}</p>
          {items.length === 0 ? <div className="ds-convite">
            <i className="ds-convite-medalhao" aria-hidden="true"><GlassWater size={26} /></i>
            <p>Nenhum registro hoje. Comece pelo que estiver à mão.</p>
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setAjustes(false)}>Registrar água</button>
          </div>
          : <ol className="hidra-registros">{[...items].reverse().map(entry => <li key={entry.id}>
            <span className="hidra-selo" aria-hidden="true">{entry.drinkId ? <Coffee size={18} /> : <GlassWater size={18} />}</span>
            <span className="hidra-quem"><strong>{nomeDe(entry)}</strong><small>{hora(entry.recordedAt)}{entry.drinkVolumeMl && entry.drinkVolumeMl !== entry.quantity ? ` · ${ml(entry.drinkVolumeMl)} no copo` : ''}</small>
              {alcance?.registro.id === entry.id && <small className="hidra-marco">Meta alcançada</small>}</span>
            <b>{ml(entry.quantity)}</b>
            <button type="button" className="hidra-icone" aria-label={`Desfazer ${nomeDe(entry)} das ${hora(entry.recordedAt)}`}
              onClick={() => agir('beber', () => undoWater(entry.id), 'Registro desfeito.')}><Undo2 size={16} aria-hidden="true" /></button>
          </li>)}</ol>}
          <div className="ds-topo-acoes"><Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link></div>
        </section>
        <LembreteDaAgua />
        <RecipientesSecao recipientes={deAgua} retorno={retornoEm('recipientes')}
          onAdd={(nome, volume, tipo) => agir('recipientes', () => { addHydrationVessel(nome, volume, tipo); }, `${nome} adicionado aos recipientes.`)}
          onArquivar={(recipiente, arquivado) => agir('recipientes', () => setHydrationVesselArchived(recipiente.id, arquivado), arquivado ? `${recipiente.nome} escondido.` : `${recipiente.nome} de volta.`)} />
        </>}
      </DialogContent>
    </Dialog>
  </main>
  <MobileBottomNav /></>;
}

const chaveDoVaso = (tipo: TipoRecipiente) => `vaso-${tipo}`;
const REFERENCIA: Record<TipoRecipiente, number> = { copo: 250, garrafa: 600, caneca: 350, squeeze: 750 };

/** The same 3D glass of the logger, one drawing per kind of vessel. */
function useVasos() {
  const [vasos] = useState(() => miniaturas(TIPOS.map(({ valor }) => ({
    chave: chaveDoVaso(valor), forma: formaDe({ tipo: valor, volumeMl: REFERENCIA[valor] }), liquido: BEBIDAS[0].liquido,
  }))));
  return (tipo: TipoRecipiente) => vasos
    ? <img src={vasos[chaveDoVaso(tipo)]} alt="" />
    : <Recipiente3D forma={formaDe({ tipo, volumeMl: REFERENCIA[tipo] })} fracao={.7} miniatura />;
}

function RecipientesSecao({ recipientes, retorno, onAdd, onArquivar }: {
  recipientes: Recipiente[]; retorno: ReactNode; onAdd: (nome: string, volume: number, tipo: TipoRecipiente) => boolean; onArquivar: (recipiente: Recipiente, arquivado: boolean) => void;
}) {
  const id = useId();
  const desenho = useVasos();
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState('');
  const [volume, setVolume] = useState(500);
  const [tipo, setTipo] = useState<TipoRecipiente>('garrafa');
  const sugerido = `${TIPOS.find(item => item.valor === tipo)!.rotulo} ${ml(volume)}`;
  const mudar = (valor: number) => setVolume(Math.min(LIMITES.volumeMaxMl, Math.max(VOLUME_MIN, valor)));
  const enviar = (event: FormEvent) => {
    event.preventDefault();
    if (!onAdd(nome.trim() || sugerido, volume, tipo)) return;
    setNome(''); setCriando(false);
  };
  return <section className="ds-moldura hidra-bloco" aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`} className="ds-titulo-ornado">Recipientes</h2>
    <p className="hidra-contagem">Esconda os que não usa</p>
    <ul className="hidra-vasos">
      {recipientes.map(recipiente => <li key={recipiente.id} data-arquivado={recipiente.arquivado ? '' : undefined}>
        {desenho(recipiente.tipo)}
        <strong>{recipiente.nome}</strong><small>{ml(recipiente.volumeMl)}</small>
        <button type="button" className="hidra-icone" aria-label={`${recipiente.arquivado ? 'Mostrar' : 'Esconder'} ${recipiente.nome}`} onClick={() => onArquivar(recipiente, !recipiente.arquivado)}>
          {recipiente.arquivado ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
        </button>
      </li>)}
      <li className="hidra-novo-cartao"><button type="button" aria-expanded={criando} onClick={() => setCriando(aberto => !aberto)}>
        {criando ? <X size={22} aria-hidden="true" /> : <Plus size={22} aria-hidden="true" />}<span>{criando ? 'Fechar' : 'Novo'}</span></button></li>
    </ul>
    {criando && <form className="hidra-criar" onSubmit={enviar} aria-labelledby={`${id}-novo`}>
      <h3 id={`${id}-novo`}>Novo recipiente</h3>
      <div className="hidra-tipos" role="radiogroup" aria-label="Tipo">{TIPOS.map(item =>
        <button key={item.valor} type="button" role="radio" aria-checked={tipo === item.valor} onClick={() => { setTipo(item.valor); setVolume(REFERENCIA[item.valor]); }}>
          {desenho(item.valor)}<span>{item.rotulo}</span></button>)}</div>
      <div className="hidra-passo">
        <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Menos 50 ml" disabled={volume <= VOLUME_MIN} onClick={() => mudar(volume - 50)}><Minus size={20} aria-hidden="true" /></button>
        <p aria-live="polite"><strong>{volume.toLocaleString('pt-BR')}</strong> <small>ml</small></p>
        <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Mais 50 ml" disabled={volume >= LIMITES.volumeMaxMl} onClick={() => mudar(volume + 50)}><Plus size={20} aria-hidden="true" /></button>
      </div>
      <input type="range" className="hidra-regua" aria-label="Volume em ml" min={VOLUME_MIN} max={LIMITES.volumeMaxMl} step={50} value={volume} onChange={event => mudar(Number(event.target.value))} />
      <label htmlFor={`${id}-nome`} className="ds-campo"><span>Nome (opcional)</span><input id={`${id}-nome`} maxLength={LIMITES.nomeMax} placeholder={sugerido} value={nome} onChange={event => setNome(event.target.value)} /></label>
      <button type="submit" className="ds-botao hidra-principal" data-tipo="primario">Adicionar {ml(volume)}</button>
    </form>}
    {retorno}
  </section>;
}

const METAS = [2000, 2500, 3000, 3500];
const litros = (valor: number) => `${(valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} L`;

/** One tap sets the goal; the estimate by weight and climate stays one step away. */
function MetaSecao({ perfil, retorno, onSalvar }: { perfil: PerfilHidratacao; retorno: ReactNode; onSalvar: (perfil: PerfilHidratacao) => void }) {
  const id = useId();
  const [peso, setPeso] = useState(perfil.pesoKg?.toString() ?? '');
  const [clima, setClima] = useState<ClimaHidratacao>(perfil.clima);
  const [gestante, setGestante] = useState(!!perfil.gestante);
  const [lactante, setLactante] = useState(!!perfil.lactante);
  const atual = calcularMetaDiaria(perfil);
  const rascunho: PerfilHidratacao = {
    clima, ...(peso.trim() ? { pesoKg: Number(peso.replace(',', '.')) } : {}), ...(gestante ? { gestante } : {}), ...(lactante ? { lactante } : {}),
  };
  const previa = (() => { try { return calcularMetaDiaria(rascunho); } catch { return null; } })();
  const definir = (valor: number) => onSalvar({ ...perfil, metaManualMl: Math.min(LIMITES.metaMaxMl, Math.max(LIMITES.metaMinMl, valor)) });
  return <section className="ds-moldura hidra-bloco" aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`} className="sr-only">Sua meta</h2>
    <div className="hidra-passo">
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Diminuir 100 ml" disabled={atual.metaMl <= LIMITES.metaMinMl} onClick={() => definir(atual.metaMl - 100)}><Minus size={20} aria-hidden="true" /></button>
      <p aria-live="polite"><strong>{atual.metaMl.toLocaleString('pt-BR')}</strong> <small>ml por dia{atual.manual ? '' : ' · calculada'}</small></p>
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Aumentar 100 ml" disabled={atual.metaMl >= LIMITES.metaMaxMl} onClick={() => definir(atual.metaMl + 100)}><Plus size={20} aria-hidden="true" /></button>
    </div>
    <div className="ds-fichas ds-fichas--linha hidra-metas" role="group" aria-label="Metas prontas">{METAS.map(valor =>
      <button key={valor} type="button" aria-pressed={perfil.metaManualMl === valor} onClick={() => definir(valor)}>{litros(valor)}</button>)}</div>
    {retorno}
    <details className="hidra-calculo">
      <summary>Calcular pelo meu peso e clima</summary>
      <form className="hidra-form" onSubmit={event => { event.preventDefault(); onSalvar(rascunho); }}>
        <label htmlFor={`${id}-peso`} className="ds-campo"><span>Peso (kg, opcional)</span><input id={`${id}-peso`} type="number" inputMode="decimal" min={LIMITES.pesoMinKg} max={LIMITES.pesoMaxKg} step={0.1} value={peso} onChange={event => setPeso(event.target.value)} /></label>
        <fieldset><legend>Clima</legend><div className="ds-fichas ds-fichas--linha">{CLIMAS.map(item => <label key={item.valor}>
          <input type="radio" name={`${id}-clima`} value={item.valor} checked={clima === item.valor} onChange={() => setClima(item.valor)} />{item.rotulo}</label>)}</div></fieldset>
        <div className="ds-fichas ds-fichas--linha">
          <label><input type="checkbox" checked={gestante} onChange={event => setGestante(event.target.checked)} />Gestação</label>
          <label><input type="checkbox" checked={lactante} onChange={event => setLactante(event.target.checked)} />Amamentação</label>
        </div>
        {previa && <ul className="hidra-partes">{previa.partes.map((parte, i) => <li key={parte.rotulo}><span>{parte.rotulo}</span><span>{parte.ml > 0 && i > 0 ? '+' : ''}{ml(parte.ml)}</span></li>)}</ul>}
        <button type="submit" className="ds-botao hidra-principal" data-tipo="primario">Usar {previa ? ml(previa.metaMl) : 'o cálculo'}</button>
      </form>
      <p className="hidra-nota">Estimativa de bem-estar a partir das referências da EFSA e das National Academies (35 ml por kg, com ajustes). Não substitui orientação médica: com doença renal ou cardíaca, siga a meta do seu médico.</p>
    </details>
  </section>;
}

export default Hidratacao;

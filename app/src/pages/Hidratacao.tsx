import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Archive, ArchiveRestore, Coffee, CupSoda, GlassWater, Milk, Minus, Plus, Undo2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Brim, type Gole } from '@/components/hidratacao/Brim';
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
import './hidratacao.css';

const ml = (value: number) => `${value.toLocaleString('pt-BR')} ml`;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const ICONES: Record<TipoRecipiente, typeof GlassWater> = { copo: GlassWater, garrafa: Milk, caneca: Coffee, squeeze: CupSoda };
const TIPOS: { valor: TipoRecipiente; rotulo: string }[] = [
  { valor: 'copo', rotulo: 'Copo' }, { valor: 'garrafa', rotulo: 'Garrafa' }, { valor: 'squeeze', rotulo: 'Squeeze' },
];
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
    try { acao(); setRetorno({ onde, aviso: mensagem, erro: '' }); } catch (error) { setRetorno({ onde, aviso: '', erro: erroDe(error) }); }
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

  return <main id="main-content" className="elemental-system hidratacao brim-tela" data-element="agua">
    <Brim recipientes={visiveis} total={total} alvo={alvo} inicial={ultimo && { drinkId: ultimo.drinkId, vesselId: ultimo.vesselId, mode: ultimo.drinkMode }}
      alcancada={alcance ? `Meta alcançada às ${hora(alcance.registro.recordedAt)}.${concluido ? ' O ciclo de hoje está concluído.' : ''}${alcance.excedenteMl > 0 ? ` +${ml(alcance.excedenteMl)} acima.` : ''}` : ''}
      onFechar={fechar} onAjustes={() => setAjustes('tudo')} onMeta={() => setAjustes('meta')} onAdicionar={adicionar}
      onDesfazer={() => { if (ultimo) agir('beber', () => undoWater(ultimo.id), 'Registro desfeito.'); }} />
    {excesso && <p className="hidra-alerta" role="alert">Mais de 1 litro na última hora. Os rins eliminam por volta disso por hora: vá com calma e espalhe ao longo do dia.</p>}
    <p className="sr-only" role="status">{retorno.onde === 'beber' ? retorno.aviso : ''}</p>
    {retorno.onde === 'beber' && retorno.erro && <p className="hidra-alerta" role="alert">{retorno.erro}</p>}

    <Dialog open={!!ajustes} onOpenChange={aberto => { if (!aberto) setAjustes(false); }}>
      <DialogContent className="hidra-folha elemental-system hidratacao" onOpenAutoFocus={event => event.preventDefault()}>
        <DialogTitle className="hidra-folha-titulo">{ajustes === 'meta' ? 'Quanto beber por dia' : 'Sua água'}</DialogTitle>
        <DialogDescription className="sr-only">Meta diária, registros de hoje e recipientes.</DialogDescription>
        <MetaSecao perfil={settings.perfil} retorno={retornoEm('meta')} onSalvar={perfil => agir('meta', () => saveHydrationProfile(perfil), `Meta de ${ml(calcularMetaDiaria(perfil).metaMl)} salva.`)} />
        {ajustes === 'meta' ? <button type="button" className="ds-botao hidra-mais" data-tipo="fantasma" onClick={() => setAjustes('tudo')}>Ver registros e recipientes</button> : <>
        <section className="hidra-bloco material-pedra" aria-labelledby={`${id}-hoje`}>
          <div className="ds-secao"><h2 id={`${id}-hoje`}>Hoje</h2><small>{items.length === 1 ? '1 registro' : `${items.length} registros`}</small></div>
          {items.length === 0 ? <p className="hidra-vazio">Nenhum registro hoje. Comece pelo que estiver à mão.</p>
          : <ol className="hidra-registros">{[...items].reverse().map(entry => <li key={entry.id} className="ds-linha">
            {entry.drinkId ? <Coffee aria-hidden="true" /> : <GlassWater aria-hidden="true" />}
            <span><strong>{nomeDe(entry)}</strong> <small>{hora(entry.recordedAt)}{entry.drinkVolumeMl && entry.drinkVolumeMl !== entry.quantity ? ` · ${ml(entry.drinkVolumeMl)} no copo` : ''}</small>
              {alcance?.registro.id === entry.id && <small className="hidra-marco">Meta alcançada</small>}</span>
            <span className="hidra-registro-acoes"><span className="ds-linha-valor">{ml(entry.quantity)}</span>
              <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer ${nomeDe(entry)} das ${hora(entry.recordedAt)}`}
                onClick={() => agir('beber', () => undoWater(entry.id), 'Registro desfeito.')}><Undo2 size={16} aria-hidden="true" /></button></span>
          </li>)}</ol>}
          <Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link>
        </section>
        <RecipientesSecao recipientes={deAgua} retorno={retornoEm('recipientes')}
          onAdd={(nome, volume, tipo) => agir('recipientes', () => { addHydrationVessel(nome, volume, tipo); }, `${nome.trim()} adicionado aos recipientes.`)}
          onArquivar={(recipiente, arquivado) => agir('recipientes', () => setHydrationVesselArchived(recipiente.id, arquivado), arquivado ? `${recipiente.nome} escondido.` : `${recipiente.nome} de volta.`)} />
        </>}
      </DialogContent>
    </Dialog>
  </main>;
}

function RecipientesSecao({ recipientes, retorno, onAdd, onArquivar }: {
  recipientes: Recipiente[]; retorno: ReactNode; onAdd: (nome: string, volume: number, tipo: TipoRecipiente) => void; onArquivar: (recipiente: Recipiente, arquivado: boolean) => void;
}) {
  const id = useId();
  const [nome, setNome] = useState('');
  const [volume, setVolume] = useState('');
  const [tipo, setTipo] = useState<TipoRecipiente>('copo');
  const enviar = (event: FormEvent) => {
    event.preventDefault();
    onAdd(nome, Number(volume), tipo);
    setNome(''); setVolume('');
  };
  return <section className="hidra-bloco material-pedra" aria-labelledby={`${id}-titulo`}>
    <div className="ds-secao"><h2 id={`${id}-titulo`}>Recipientes</h2><small>Esconda os que não usa</small></div>
    <ul className="hidra-lista">{recipientes.map(recipiente => {
      const Icone = ICONES[recipiente.tipo] ?? GlassWater;
      return <li key={recipiente.id} className="ds-linha" data-arquivado={recipiente.arquivado ? '' : undefined}>
        <Icone aria-hidden="true" />
        <span><strong>{recipiente.nome}</strong> <small>{ml(recipiente.volumeMl)}{recipiente.padrao ? '' : ' · seu'}</small></span>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => onArquivar(recipiente, !recipiente.arquivado)}>
          {recipiente.arquivado ? <><ArchiveRestore size={16} aria-hidden="true" />Mostrar</> : <><Archive size={16} aria-hidden="true" />Esconder</>}
          <span className="sr-only"> {recipiente.nome}</span>
        </button>
      </li>;
    })}</ul>
    <form className="hidra-form" onSubmit={enviar} aria-labelledby={`${id}-novo`}>
      <h3 id={`${id}-novo`}>Novo recipiente</h3>
      <label htmlFor={`${id}-nome`}>Nome<input id={`${id}-nome`} required maxLength={LIMITES.nomeMax} placeholder="Ex.: Garrafa térmica" value={nome} onChange={event => setNome(event.target.value)} /></label>
      <label htmlFor={`${id}-volume`}>Volume (ml)<input id={`${id}-volume`} required type="number" inputMode="numeric" min={LIMITES.volumeMinMl} max={LIMITES.volumeMaxMl} step={1} value={volume} onChange={event => setVolume(event.target.value)} /></label>
      <label htmlFor={`${id}-tipo`}>Tipo<select id={`${id}-tipo`} value={tipo} onChange={event => setTipo(event.target.value as TipoRecipiente)}>
        {TIPOS.map(item => <option key={item.valor} value={item.valor}>{item.rotulo}</option>)}</select></label>
      <button type="submit" className="elemental-action"><Plus size={18} aria-hidden="true" />Adicionar</button>
    </form>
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
  return <section className="hidra-bloco material-vidro" data-element="agua" aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`} className="sr-only">Sua meta</h2>
    <div className="hidra-passo">
      <button type="button" aria-label="Diminuir 100 ml" disabled={atual.metaMl <= LIMITES.metaMinMl} onClick={() => definir(atual.metaMl - 100)}><Minus size={20} aria-hidden="true" /></button>
      <p aria-live="polite"><strong>{atual.metaMl.toLocaleString('pt-BR')}</strong> <small>ml por dia{atual.manual ? '' : ' · calculada'}</small></p>
      <button type="button" aria-label="Aumentar 100 ml" disabled={atual.metaMl >= LIMITES.metaMaxMl} onClick={() => definir(atual.metaMl + 100)}><Plus size={20} aria-hidden="true" /></button>
    </div>
    <div className="hidra-metas" role="group" aria-label="Metas prontas">{METAS.map(valor =>
      <button key={valor} type="button" aria-pressed={perfil.metaManualMl === valor} onClick={() => definir(valor)}>{litros(valor)}</button>)}</div>
    {retorno}
    <details className="hidra-calculo">
      <summary>Calcular pelo meu peso e clima</summary>
      <form className="hidra-form" onSubmit={event => { event.preventDefault(); onSalvar(rascunho); }}>
        <label htmlFor={`${id}-peso`}>Peso (kg, opcional)<input id={`${id}-peso`} type="number" inputMode="decimal" min={LIMITES.pesoMinKg} max={LIMITES.pesoMaxKg} step={0.1} value={peso} onChange={event => setPeso(event.target.value)} /></label>
        <fieldset><legend>Clima</legend><div className="hidra-opcoes">{CLIMAS.map(item => <label key={item.valor}>
          <input type="radio" name={`${id}-clima`} value={item.valor} checked={clima === item.valor} onChange={() => setClima(item.valor)} />{item.rotulo}</label>)}</div></fieldset>
        <div className="hidra-opcoes">
          <label><input type="checkbox" checked={gestante} onChange={event => setGestante(event.target.checked)} />Gestação</label>
          <label><input type="checkbox" checked={lactante} onChange={event => setLactante(event.target.checked)} />Amamentação</label>
        </div>
        {previa && <ul className="hidra-partes">{previa.partes.map((parte, i) => <li key={parte.rotulo}><span>{parte.rotulo}</span><span>{parte.ml > 0 && i > 0 ? '+' : ''}{ml(parte.ml)}</span></li>)}</ul>}
        <button type="submit" className="elemental-action">Usar {previa ? ml(previa.metaMl) : 'o cálculo'}</button>
      </form>
      <p className="hidra-nota">Estimativa de bem-estar a partir das referências da EFSA e das National Academies (35 ml por kg, com ajustes). Não substitui orientação médica: com doença renal ou cardíaca, siga a meta do seu médico.</p>
    </details>
  </section>;
}

export default Hidratacao;

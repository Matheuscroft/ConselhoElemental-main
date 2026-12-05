import { useId, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Archive, ArchiveRestore, Coffee, CupSoda, GlassWater, Milk, PencilLine, Plus, Undo2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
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
  { valor: 'copo', rotulo: 'Copo' }, { valor: 'garrafa', rotulo: 'Garrafa' }, { valor: 'caneca', rotulo: 'Caneca' }, { valor: 'squeeze', rotulo: 'Squeeze' },
];
const CLIMAS: { valor: ClimaHidratacao; rotulo: string }[] = [
  { valor: 'ameno', rotulo: 'Ameno' }, { valor: 'quente', rotulo: 'Quente' }, { valor: 'muito_quente', rotulo: 'Muito quente' },
];
type Secao = 'beber' | 'recipientes' | 'meta';
const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';

/** The day's water as a glass filling up; decorative, the numbers beside it carry the meaning. */
function CopoDoDia({ nivel }: { nivel: number }) {
  return <svg className="hidra-copo" viewBox="0 0 120 160" aria-hidden="true" style={{ '--nivel': nivel } as CSSProperties}>
    <defs><clipPath id="hidra-copo-forma"><path d="M10 6 H110 L98 152 Q97 156 92 156 H28 Q23 156 22 152 Z" /></clipPath></defs>
    <g clipPath="url(#hidra-copo-forma)">
      <rect className="hidra-copo-agua" x="0" y="0" width="120" height="160" />
      <path className="hidra-copo-onda" d="M0 0 Q15 -5 30 0 T60 0 T90 0 T120 0 V6 H0 Z" />
    </g>
    <path className="hidra-copo-vidro" d="M10 6 H110 L98 152 Q97 156 92 156 H28 Q23 156 22 152 Z" />
  </svg>;
}

export function Hidratacao() {
  const id = useId();
  const user = useAppStore(state => state.user);
  const habits = useAppStore(state => state.habits);
  const { drinkWater, drinkWaterAmount, undoWater, addHydrationVessel, setHydrationVesselArchived, saveHydrationProfile } = useAppStore();
  const settings = readHydrationSettings(user.hydration);
  const habit = findHydrationHabit(habits);
  const hoje = new Date();
  const meta = calcularMetaDiaria(settings.perfil);
  const alvo = habit?.dailyTracking?.target ?? meta.metaMl;
  const { items, total } = dailyQuantity(habit?.dailyEntries ?? [], hoje, UNIDADE_AGUA);
  const concluido = !!habit && isHabitCompletedOnDate(habit, hoje);
  const excesso = passouDoLimiteNaHora(items, hoje);
  const alcance = metaAlcancada(items, alvo);
  const visiveis = settings.recipientes.filter(item => !item.arquivado);
  const nomeDe = (vesselId?: string) => vesselId ? settings.recipientes.find(item => item.id === vesselId)?.nome ?? 'Registro' : 'Valor livre';

  // Feedback shows in the section where the action happened.
  const [retorno, setRetorno] = useState<{ onde: Secao; aviso: string; erro: string }>({ onde: 'beber', aviso: '', erro: '' });
  const agir = (onde: Secao, acao: () => void, mensagem: string) => {
    try { acao(); setRetorno({ onde, aviso: mensagem, erro: '' }); } catch (error) { setRetorno({ onde, aviso: '', erro: erroDe(error) }); }
  };
  const retornoEm = (onde: Secao) => <>
    <p className="hidra-mensagem" role="status">{retorno.onde === onde ? retorno.aviso : ''}</p>
    {retorno.onde === onde && retorno.erro && <p className="hidra-erro" role="alert">{retorno.erro}</p>}
  </>;

  const beber = (recipiente: Recipiente) => agir('beber', () => { drinkWater(recipiente.id); }, `${recipiente.nome} registrado: ${ml(recipiente.volumeMl)}.`);
  const [livreAberto, setLivreAberto] = useState(false);
  const beberLivre = (volume: number) => {
    try { drinkWaterAmount(volume); setLivreAberto(false); setRetorno({ onde: 'beber', aviso: `Valor livre registrado: ${ml(volume)}.`, erro: '' }); return true; }
    catch (error) { setRetorno({ onde: 'beber', aviso: '', erro: erroDe(error) }); return false; }
  };

  return <AppLayout title="Hidratação">
    <div className="elemental-system hidratacao">
      <CapaDeAba capa="hidratacao" variante="difusa" titulo="Hidratação" subtitulo="Água do dia e sua meta" />
      <nav className="hidra-voltar" aria-label="Navegação da Hidratação">
        <Link className="ds-elo" to={areaHref('terra', AREA_NUTRICAO)}><ArrowLeft size={16} aria-hidden="true" />Nutrição</Link>
        <Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link>
      </nav>

      <section className="hidra-dia material-vidro" data-element="agua" aria-label="Total de hoje">
        <CopoDoDia nivel={alvo ? Math.min(1, total / alvo) : 0} />
        <div className="hidra-dia-texto">
          <p className="hidra-total"><strong>{ml(total)}</strong> <span>de {ml(alvo)}</span>
            {alcance && alcance.excedenteMl > 0 && <span className="hidra-excedente">+{ml(alcance.excedenteMl)} acima da meta</span>}</p>
          <p className="hidra-estado" aria-live="polite">{alcance
            ? `Meta alcançada às ${hora(alcance.registro.recordedAt)}.${concluido ? ' O ciclo de hoje está concluído.' : ''}`
            : `Faltam ${ml(alvo - total)} para a meta de hoje.`}</p>
        </div>
      </section>

      {excesso && <p className="hidra-alerta" role="alert">Mais de 1 litro na última hora. Os rins eliminam por volta disso por hora: vá com calma e espalhe ao longo do dia.</p>}

      <section className="hidra-bloco material-pedra" aria-labelledby={`${id}-beber`}>
        <div className="ds-secao"><h2 id={`${id}-beber`}>Beber</h2><small>Um toque soma ao dia</small></div>
        <div className="hidra-recipientes">{visiveis.map(recipiente => {
          const Icone = ICONES[recipiente.tipo] ?? GlassWater;
          return <button key={recipiente.id} type="button" className="hidra-recipiente elemental-press" aria-label={`Beber ${recipiente.nome}, ${ml(recipiente.volumeMl)}`} onClick={() => beber(recipiente)}>
            <Icone size={22} aria-hidden="true" /><span>{recipiente.nome}</span><strong>{ml(recipiente.volumeMl)}</strong>
          </button>;
        })}
          <button type="button" className="hidra-recipiente hidra-recipiente-livre elemental-press" aria-expanded={livreAberto} aria-controls={`${id}-livre`} onClick={() => setLivreAberto(aberto => !aberto)}>
            <PencilLine size={22} aria-hidden="true" /><span>Outro valor</span><strong>Digitar ml</strong>
          </button>
        </div>
        {livreAberto && <ValorLivre id={`${id}-livre`} onRegistrar={beberLivre} onCancelar={() => setLivreAberto(false)} />}
        {retornoEm('beber')}
      </section>

      <section className="hidra-bloco material-pedra" aria-labelledby={`${id}-hoje`}>
        <div className="ds-secao"><h2 id={`${id}-hoje`}>Hoje</h2><small>{items.length === 1 ? '1 registro' : `${items.length} registros`}</small></div>
        {items.length === 0 ? <p className="hidra-vazio">Nenhum registro hoje. Comece pelo recipiente que estiver à mão.</p>
          : <ol className="hidra-registros">{[...items].reverse().map(entry => <li key={entry.id} className="ds-linha">
            <GlassWater aria-hidden="true" />
            <span><strong>{nomeDe(entry.vesselId)}</strong> <small>{hora(entry.recordedAt)}</small>
              {alcance?.registro.id === entry.id && <small className="hidra-marco">Meta alcançada</small>}</span>
            <span className="hidra-registro-acoes"><span className="ds-linha-valor">{ml(entry.quantity)}</span>
              <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer ${nomeDe(entry.vesselId)} das ${hora(entry.recordedAt)}`}
                onClick={() => agir('beber', () => undoWater(entry.id), 'Registro desfeito.')}><Undo2 size={16} aria-hidden="true" />Desfazer</button></span>
          </li>)}</ol>}
      </section>

      <RecipientesSecao recipientes={settings.recipientes} retorno={retornoEm('recipientes')}
        onAdd={(nome, volume, tipo) => agir('recipientes', () => { addHydrationVessel(nome, volume, tipo); }, `${nome.trim()} adicionado aos recipientes.`)}
        onArquivar={(recipiente, arquivado) => agir('recipientes', () => setHydrationVesselArchived(recipiente.id, arquivado), arquivado ? `${recipiente.nome} escondido.` : `${recipiente.nome} de volta.`)} />

      <MetaSecao perfil={settings.perfil} retorno={retornoEm('meta')} onSalvar={perfil => agir('meta', () => saveHydrationProfile(perfil), 'Meta atualizada.')} />
    </div>
  </AppLayout>;
}

/** A free amount, typed in ml: for part of a bottle or a glass that is not among the vessels. */
function ValorLivre({ id, onRegistrar, onCancelar }: { id: string; onRegistrar: (volume: number) => boolean; onCancelar: () => void }) {
  const [volume, setVolume] = useState('');
  const enviar = (event: FormEvent) => { event.preventDefault(); if (onRegistrar(Number(volume))) setVolume(''); };
  return <form id={id} className="hidra-form hidra-livre" onSubmit={enviar} onKeyDown={event => { if (event.key === 'Escape') onCancelar(); }}>
    <label htmlFor={`${id}-volume`}>Quanto você bebeu (ml)<input id={`${id}-volume`} required autoFocus type="number" inputMode="numeric" min={LIMITES.volumeMinMl} max={LIMITES.volumeMaxMl} step={1} placeholder="Ex.: 250" value={volume} onChange={event => setVolume(event.target.value)} /></label>
    <div className="hidra-livre-acoes">
      <button type="submit" className="elemental-action"><Plus size={16} aria-hidden="true" />Registrar</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={onCancelar}>Cancelar</button>
    </div>
  </form>;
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

function MetaSecao({ perfil, retorno, onSalvar }: { perfil: PerfilHidratacao; retorno: ReactNode; onSalvar: (perfil: PerfilHidratacao) => void }) {
  const id = useId();
  const [peso, setPeso] = useState(perfil.pesoKg?.toString() ?? '');
  const [clima, setClima] = useState<ClimaHidratacao>(perfil.clima);
  const [gestante, setGestante] = useState(!!perfil.gestante);
  const [lactante, setLactante] = useState(!!perfil.lactante);
  const [manual, setManual] = useState(perfil.metaManualMl !== undefined);
  const [metaManual, setMetaManual] = useState(perfil.metaManualMl?.toString() ?? '');
  const rascunho: PerfilHidratacao = {
    clima, ...(peso.trim() ? { pesoKg: Number(peso.replace(',', '.')) } : {}), ...(gestante ? { gestante } : {}), ...(lactante ? { lactante } : {}),
    ...(manual && metaManual.trim() ? { metaManualMl: Number(metaManual) } : {}),
  };
  const previa = (() => { try { return calcularMetaDiaria(rascunho); } catch { return null; } })();
  return <section className="hidra-bloco material-vidro" data-element="agua" aria-labelledby={`${id}-titulo`}>
    <div className="ds-secao"><h2 id={`${id}-titulo`}>Sua meta</h2>{previa && <span className="ds-fracao">{ml(previa.metaMl)}</span>}</div>
    {previa && <ul className="hidra-partes">{previa.partes.map(parte => <li key={parte.rotulo}><span>{parte.rotulo}</span><span>{parte.ml > 0 && !previa.manual && parte !== previa.partes[0] ? '+' : ''}{ml(parte.ml)}</span></li>)}</ul>}
    <form className="hidra-form" onSubmit={event => { event.preventDefault(); onSalvar(rascunho); }}>
      <label htmlFor={`${id}-peso`}>Peso (kg, opcional)<input id={`${id}-peso`} type="number" inputMode="decimal" min={LIMITES.pesoMinKg} max={LIMITES.pesoMaxKg} step={0.1} value={peso} onChange={event => setPeso(event.target.value)} /></label>
      <fieldset><legend>Clima</legend><div className="hidra-opcoes">{CLIMAS.map(item => <label key={item.valor}>
        <input type="radio" name={`${id}-clima`} value={item.valor} checked={clima === item.valor} onChange={() => setClima(item.valor)} />{item.rotulo}</label>)}</div></fieldset>
      <div className="hidra-opcoes">
        <label><input type="checkbox" checked={gestante} onChange={event => setGestante(event.target.checked)} />Gestação</label>
        <label><input type="checkbox" checked={lactante} onChange={event => setLactante(event.target.checked)} />Amamentação</label>
        <label><input type="checkbox" checked={manual} onChange={event => setManual(event.target.checked)} />Definir a meta à mão</label>
      </div>
      {manual && <label htmlFor={`${id}-manual`}>Meta diária (ml)<input id={`${id}-manual`} required type="number" inputMode="numeric" min={LIMITES.metaMinMl} max={LIMITES.metaMaxMl} step={50} value={metaManual} onChange={event => setMetaManual(event.target.value)} /></label>}
      <button type="submit" className="elemental-action">Salvar meta</button>
    </form>
    {retorno}
    <p className="hidra-nota">Estimativa de bem-estar a partir das referências da EFSA e das National Academies (35 ml por kg, com ajustes). Não substitui orientação médica: com doença renal ou cardíaca, siga a meta do seu médico.</p>
  </section>;
}

export default Hidratacao;

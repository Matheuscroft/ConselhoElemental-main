import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { ATIVIDADES, LIMITES_DO_CORPO as L, OBJETIVOS, SODIO_DE_REFERENCIA_MG, faixaDoImc, imc, objetivosDisponiveis, type Atividade, type Objetivo, type Sexo } from '@/lib/alimentacao/metas';
import { chaveDoDia } from '@/lib/repouso/noites';
import { getBirthDatePreference } from '@/lib/sanctuary/zodiac';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useCaldeirao } from './useCaldeirao';

const texto = (valor: number | undefined) => valor === undefined ? '' : String(valor).replace('.', ',');
const n = (valor: number, casas = 0) => valor.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const SEM_META = {
  menor: 'Antes dos 18 anos o Caldeirão registra o que você come, sem calcular meta.',
  gestante: 'Na gestação o Caldeirão registra o que você come, sem calcular meta.',
  lactante: 'Na amamentação o Caldeirão registra o que você come, sem calcular meta.',
} as const;

/** Medidas, objetivo e a conta da meta, passo a passo. */
export function CorpoEMetas() {
  const id = useId();
  const { settings, corpo, idade, resultado } = useCaldeirao();
  const [campos, setCampos] = useState(() => ({
    peso: texto(corpo.pesoKg), altura: texto(corpo.alturaCm), gordura: texto(corpo.gorduraPct), cintura: texto(corpo.cinturaCm),
    kcal: texto(settings.metaKcal), proteina: texto(settings.proteinaPorKg),
  }));
  const [sexo, setSexo] = useState<Sexo>(settings.sexo ?? 'nao_informar');
  const [atividade, setAtividade] = useState<Atividade | ''>(settings.atividade ?? '');
  const [objetivo, setObjetivo] = useState<Objetivo | ''>(settings.objetivo ?? '');
  const [gestante, setGestante] = useState(!!settings.gestante);
  const [lactante, setLactante] = useState(!!settings.lactante);
  const [nascimento, setNascimento] = useState(settings.nascimento ?? '');
  const [salvo, setSalvo] = useState(false), [erro, setErro] = useState('');
  // Quem já informou a data no menu do topo não vê o campo de novo.
  const pedeNascimento = !getBirthDatePreference() && (idade === null || Boolean(settings.nascimento));

  const ler = (valor: string, minimo: number, maximo: number, nome: string): number | undefined => {
    if (!valor.trim()) return undefined;
    const numero = Number(valor.replace(',', '.'));
    if (!Number.isFinite(numero) || numero < minimo || numero > maximo) throw new Error(`${nome}: use um valor entre ${n(minimo, 1)} e ${n(maximo)}.`);
    return numero;
  };
  const rascunho = { pesoKg: Number(campos.peso.replace(',', '.')) || undefined, alturaCm: Number(campos.altura.replace(',', '.')) || undefined };
  const disponiveis = objetivosDisponiveis(rascunho);
  const indice = corpo.pesoKg && corpo.alturaCm && !resultado.semMeta ? imc(corpo.pesoKg, corpo.alturaCm) : null;

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    try {
      const medida = {
        weightKg: ler(campos.peso, L.pesoMin, L.pesoMax, 'Peso'), heightCm: ler(campos.altura, L.alturaMin, L.alturaMax, 'Altura'),
        bodyFatPercent: ler(campos.gordura, L.gorduraMin, L.gorduraMax, 'Gordura'), waistCm: ler(campos.cintura, 30, 300, 'Cintura'),
      };
      const metaKcal = ler(campos.kcal, 500, L.kcalMax, 'Meta de calorias');
      const proteinaPorKg = ler(campos.proteina, L.proteinaMin, L.proteinaMax, 'Proteína por kg');
      if (nascimento && (nascimento < '1900-01-01' || nascimento > chaveDoDia(new Date()))) throw new Error('Confira a data de nascimento.');
      // Só o que mudou vira uma medida nova no Treino.
      const antes = { weightKg: corpo.pesoKg, heightCm: corpo.alturaCm, bodyFatPercent: corpo.gorduraPct, waistCm: corpo.cinturaCm };
      const mudou = Object.fromEntries(Object.entries(medida).filter(([campo, valor]) => valor !== undefined && valor !== antes[campo as keyof typeof antes]));
      if (Object.keys(mudou).length) useWorkoutStore.getState().addBodyMeasurement(mudou);
      useAppStore.getState().saveFoodProfile({
        ...(pedeNascimento ? { nascimento: nascimento || undefined } : {}),
        sexo, atividade: atividade || undefined, objetivo: objetivo && disponiveis.includes(objetivo) ? objetivo : undefined,
        gestante: gestante || undefined, lactante: lactante || undefined, metaKcal, proteinaPorKg,
      });
      setErro(''); setSalvo(true);
    } catch (falha) { setSalvo(false); setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };
  const campo = (chave: keyof typeof campos, rotulo: string, dica?: string) => <label className="ds-campo"><span>{rotulo}</span>
    <input inputMode="decimal" placeholder={dica} value={campos[chave]} onChange={event => setCampos(atual => ({ ...atual, [chave]: event.target.value }))} /></label>;

  return <div className="caldeirao-corpo">
    {resultado.semMeta && <p className="caldeirao-aviso">{SEM_META[resultado.semMeta]} Um nutricionista pode orientar o que faz sentido para você.</p>}
    {resultado.falta && <p className="caldeirao-dica">Para calcular a meta falta: {resultado.falta.join(', ')}.</p>}
    {resultado.meta && <>
      <ol className="caldeirao-conta">{resultado.meta.passos.map(passo => <li key={passo.rotulo}><span>{passo.rotulo}</span><strong>{passo.valor}</strong></li>)}</ol>
      <p className="caldeirao-dica">Referências do dia: {n(resultado.meta.fibra)} g de fibra e até {n(SODIO_DE_REFERENCIA_MG)} mg de sódio.</p>
    </>}
    {indice !== null && <p className="caldeirao-dica">IMC {n(indice, 1)} ({faixaDoImc(indice)}, faixas da OMS). O IMC não separa músculo de gordura.</p>}
    {corpo.gorduraPct && corpo.pesoKg ? <p className="caldeirao-dica">Massa magra estimada: {n(corpo.pesoKg * (1 - corpo.gorduraPct / 100), 1)} kg.</p> : null}
    {corpo.cinturaCm && corpo.alturaCm ? <p className="caldeirao-dica">Cintura sobre altura: {n(corpo.cinturaCm / corpo.alturaCm, 2)}.</p> : null}

    <form className="caldeirao-form" onSubmit={salvar} noValidate>
      <div className="caldeirao-quanto">{campo('peso', 'Peso (kg)')}{campo('altura', 'Altura (cm)')}{campo('gordura', '% de gordura (opcional)')}{campo('cintura', 'Cintura em cm (opcional)')}</div>
      {pedeNascimento && <label className="ds-campo" htmlFor={`${id}-nascimento`}><span>Data de nascimento</span>
        <CampoDeData id={`${id}-nascimento`} rotulo="Data de nascimento" max={chaveDoDia(new Date())} value={nascimento} onChange={setNascimento} /></label>}
      <div className="ds-campo"><span>Sexo para a fórmula</span>
        <Seletor forma="trilho" rotulo="Sexo para a fórmula" value={sexo} onChange={valor => setSexo(valor as Sexo)}
          opcoes={[{ valor: 'nao_informar', rotulo: 'Não informar' }, { valor: 'feminino', rotulo: 'Feminino' }, { valor: 'masculino', rotulo: 'Masculino' }]} /></div>
      <label className="ds-campo" htmlFor={`${id}-atividade`}><span>Nível de atividade</span><Seletor id={`${id}-atividade`} rotulo="Nível de atividade" value={atividade} onChange={valor => setAtividade(valor as Atividade)}
        opcoes={ATIVIDADES.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.texto }))} /></label>
      <label className="ds-campo" htmlFor={`${id}-objetivo`}><span>Objetivo</span><Seletor id={`${id}-objetivo`} rotulo="Objetivo" value={objetivo && disponiveis.includes(objetivo) ? objetivo : ''} onChange={valor => setObjetivo(valor as Objetivo)}
        opcoes={OBJETIVOS.filter(item => disponiveis.includes(item.id)).map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <div className="ds-fichas ds-fichas--linha">
        <label><input type="checkbox" checked={gestante} onChange={event => setGestante(event.target.checked)} />Gestação</label>
        <label><input type="checkbox" checked={lactante} onChange={event => setLactante(event.target.checked)} />Amamentação</label>
      </div>
      <details className="ds-grupo"><summary>Ajustar a meta à mão<small>opcional</small><ChevronRight aria-hidden="true" /></summary>
        <div className="caldeirao-quanto">{campo('kcal', 'Calorias por dia', 'calculada')}{campo('proteina', 'Proteína em g por kg', 'pelo objetivo')}</div>
        <p className="caldeirao-dica">Em branco, vale a conta. A meta nunca fica abaixo do gasto basal.</p>
      </details>
      {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
      <p className="caldeirao-dica" role="status">{!salvo ? '' : resultado.meta ? 'Salvo. A meta vale de hoje em diante.' : resultado.falta ? `Salvo, mas a meta ainda não foi calculada. Falta: ${resultado.falta.join(', ')}.` : 'Salvo.'}</p>
      <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
    </form>
    <Link className="ds-elo" to="/treinos/corpo">Ver a evolução das medidas no Treino</Link>
    <p className="caldeirao-dica">O Caldeirão organiza o que você registra e calcula estimativas. Não é dieta nem orientação de nutricionista.</p>
  </div>;
}

import { Link } from 'react-router-dom';
import { SODIO_DE_REFERENCIA_MG, faixaDoImc } from '@/lib/alimentacao/metas';
import { AjusteAMao, CamposDasMedidas, CamposDoObjetivo, CamposDoPerfil } from './CamposDaMeta';
import { nBr as n, useFormularioDaMeta } from './useFormularioDaMeta';

const SEM_META = {
  menor: 'Antes dos 18 anos o Caldeirão registra o que você come, sem calcular meta.',
  gestante: 'Na gestação o Caldeirão registra o que você come, sem calcular meta.',
  lactante: 'Na amamentação o Caldeirão registra o que você come, sem calcular meta.',
} as const;

/** Medidas, objetivo e a conta da meta, para editar depois (os mesmos campos e a mesma gravação da folha "Calcular minha meta"). */
export function CorpoEMetas({ aoCalcular }: { aoCalcular?: () => void }) {
  const f = useFormularioDaMeta();
  const { corpo, resultado, indice, salvo, erro } = f;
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

    <form className="caldeirao-form" onSubmit={evento => { evento.preventDefault(); f.salvar(); }} noValidate>
      <CamposDasMedidas f={f} />
      <CamposDoPerfil f={f} />
      <CamposDoObjetivo f={f} />
      <AjusteAMao f={f} />
      {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
      <p className="caldeirao-dica" role="status">{!salvo ? '' : resultado.meta ? 'Salvo. A meta vale de hoje em diante.' : resultado.falta ? `Salvo, mas a meta ainda não foi calculada. Falta: ${resultado.falta.join(', ')}.` : 'Salvo.'}</p>
      <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
      {aoCalcular && <button type="button" className="ds-elo" onClick={aoCalcular}>Refazer passo a passo</button>}
    </form>
    <Link className="ds-elo" to="/treinos/corpo">Ver a evolução das medidas no Treino</Link>
  </div>;
}

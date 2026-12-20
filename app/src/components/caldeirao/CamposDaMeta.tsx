import { ChevronRight } from 'lucide-react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { ATIVIDADES, OBJETIVOS, type Atividade, type Objetivo, type Sexo } from '@/lib/alimentacao/metas';
import { chaveDoDia } from '@/lib/repouso/noites';
import type { FormularioDaMeta } from './useFormularioDaMeta';

type Chave = keyof FormularioDaMeta['campos'];
const Numero = ({ f, chave, rotulo, dica }: { f: FormularioDaMeta; chave: Chave; rotulo: string; dica?: string }) => <label className="ds-campo"><span>{rotulo}</span>
  <input inputMode="decimal" placeholder={dica} value={f.campos[chave]} onChange={event => f.setCampos(atual => ({ ...atual, [chave]: event.target.value }))} /></label>;

/** Passo 1: peso e altura, mais gordura e cintura (opcionais). */
export const CamposDasMedidas = ({ f }: { f: FormularioDaMeta }) => <div className="caldeirao-quanto">
  <Numero f={f} chave="peso" rotulo="Peso (kg)" /><Numero f={f} chave="altura" rotulo="Altura (cm)" />
  <Numero f={f} chave="gordura" rotulo="% de gordura (opcional)" /><Numero f={f} chave="cintura" rotulo="Cintura em cm (opcional)" />
</div>;

/** Passo 2: nascimento (quando falta), sexo para a fórmula e nível de atividade. */
export const CamposDoPerfil = ({ f }: { f: FormularioDaMeta }) => <>
  {f.pedeNascimento && <label className="ds-campo" htmlFor={`${f.id}-nascimento`}><span>Data de nascimento</span>
    <CampoDeData id={`${f.id}-nascimento`} rotulo="Data de nascimento" max={chaveDoDia(new Date())} value={f.nascimento} onChange={f.setNascimento} /></label>}
  <div className="ds-campo"><span>Sexo para a fórmula</span>
    <Seletor forma="trilho" rotulo="Sexo para a fórmula" value={f.sexo} onChange={valor => f.setSexo(valor as Sexo)}
      opcoes={[{ valor: 'nao_informar', rotulo: 'Não informar' }, { valor: 'feminino', rotulo: 'Feminino' }, { valor: 'masculino', rotulo: 'Masculino' }]} /></div>
  <label className="ds-campo" htmlFor={`${f.id}-atividade`}><span>Nível de atividade</span><Seletor id={`${f.id}-atividade`} rotulo="Nível de atividade" value={f.atividade} onChange={valor => f.setAtividade(valor as Atividade)}
    opcoes={ATIVIDADES.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.texto }))} /></label>
</>;

/** Passo 3: objetivo e situações especiais. */
export const CamposDoObjetivo = ({ f }: { f: FormularioDaMeta }) => <>
  <label className="ds-campo" htmlFor={`${f.id}-objetivo`}><span>Objetivo</span><Seletor id={`${f.id}-objetivo`} rotulo="Objetivo" value={f.objetivoValido} onChange={valor => f.setObjetivo(valor as Objetivo)}
    opcoes={OBJETIVOS.filter(item => f.disponiveis.includes(item.id)).map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
  <div className="ds-fichas ds-fichas--linha">
    <label><input type="checkbox" checked={f.gestante} onChange={event => f.setGestante(event.target.checked)} />Gestação</label>
    <label><input type="checkbox" checked={f.lactante} onChange={event => f.setLactante(event.target.checked)} />Amamentação</label>
  </div>
</>;

/** O ajuste à mão, opcional. */
export const AjusteAMao = ({ f }: { f: FormularioDaMeta }) => <details className="ds-grupo"><summary>Ajustar a meta à mão<small>opcional</small><ChevronRight aria-hidden="true" /></summary>
  <div className="caldeirao-quanto"><Numero f={f} chave="kcal" rotulo="Calorias por dia" dica="calculada" /><Numero f={f} chave="proteina" rotulo="Proteína em g por kg" dica="pelo objetivo" /></div>
  <p className="caldeirao-dica">Em branco, vale a conta. A meta nunca fica abaixo do gasto basal.</p>
</details>;

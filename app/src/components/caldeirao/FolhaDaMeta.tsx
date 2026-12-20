import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { SODIO_DE_REFERENCIA_MG } from '@/lib/alimentacao/metas';
import { CamposDasMedidas, CamposDoObjetivo, CamposDoPerfil, AjusteAMao } from './CamposDaMeta';
import { nBr as n, useFormularioDaMeta } from './useFormularioDaMeta';

const PASSOS = [
  { titulo: 'Peso e altura', dica: 'São a base da conta. Gordura e cintura são opcionais.' },
  { titulo: 'Sexo e atividade', dica: 'A idade e o sexo entram na fórmula do gasto em repouso. O nível de atividade diz quanto você gasta no dia.' },
  { titulo: 'Objetivo', dica: 'Escolha o que você quer do seu corpo. Gestação e amamentação não têm meta calculada.' },
  { titulo: 'Sua meta', dica: 'Confira e salve. Dá para editar depois em “Mais do Caldeirão”.' },
] as const;
const SEM_META = {
  menor: 'Antes dos 18 anos o Caldeirão registra o que você come, sem calcular meta.',
  gestante: 'Na gestação o Caldeirão registra o que você come, sem calcular meta.',
  lactante: 'Na amamentação o Caldeirão registra o que você come, sem calcular meta.',
} as const;

/** "Calcular minha meta": os mesmos campos e a mesma gravação de "Corpo e metas", em quatro passos curtos. */
export function FolhaDaMeta({ aoFechar }: { aoFechar: (mensagem?: string, salvou?: boolean) => void }) {
  const f = useFormularioDaMeta();
  const [passo, setPasso] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ultimo = passo === PASSOS.length - 1;
  const previa = ultimo ? f.previa() : null;

  useEffect(() => { if (passo > 0) titulo.current?.focus(); }, [passo]);

  const avancar = () => {
    if (passo === 0) { try { f.conferirMedidas(); } catch (falha) { f.setErro(falha instanceof Error ? falha.message : 'Confira os valores.'); return; } }
    f.setErro(''); setPasso(atual => atual + 1);
  };
  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!ultimo) { avancar(); return; }
    if (f.salvar()) aoFechar(previa?.meta ? 'Meta salva. Ela vale de hoje em diante.' : 'Dados salvos.', true);
  };

  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system caldeirao caldeirao-folha">
      <SheetTitle>Calcular minha meta</SheetTitle>
      <SheetDescription className="sr-only">Quatro passos curtos: peso e altura, sexo e atividade, objetivo, e o resumo com a meta calculada.</SheetDescription>
      <p className="caldeirao-passo-conta" role="status">Passo {passo + 1} de {PASSOS.length}</p>
      <ol className="caldeirao-passos" aria-hidden="true">{PASSOS.map((item, i) => <li key={item.titulo} data-feito={i < passo ? '' : undefined} data-atual={i === passo ? '' : undefined} />)}</ol>
      <form className="caldeirao-form" onSubmit={enviar} noValidate>
        <h3 ref={titulo} tabIndex={-1} className="caldeirao-passo-titulo">{PASSOS[passo].titulo}</h3>
        <p className="caldeirao-dica">{PASSOS[passo].dica}</p>
        {passo === 0 && <CamposDasMedidas f={f} />}
        {passo === 1 && <CamposDoPerfil f={f} />}
        {passo === 2 && <CamposDoObjetivo f={f} />}
        {passo === 3 && previa && <>
          {previa.meta && <>
            <p className="caldeirao-meta-grande"><strong>{n(previa.meta.kcal)}</strong> kcal por dia</p>
            <p className="caldeirao-dica">P {n(previa.meta.proteina)} g · C {n(previa.meta.carbo)} g · G {n(previa.meta.gordura)} g · fibra {n(previa.meta.fibra)} g · sódio até {n(SODIO_DE_REFERENCIA_MG)} mg</p>
            <details className="ds-grupo"><summary>Ver a conta<ChevronRight aria-hidden="true" /></summary>
              <ol className="caldeirao-conta">{previa.meta.passos.map(item => <li key={item.rotulo}><span>{item.rotulo}</span><strong>{item.valor}</strong></li>)}</ol></details>
          </>}
          {previa.semMeta && <p className="caldeirao-aviso">{SEM_META[previa.semMeta]} Um nutricionista pode orientar o que faz sentido para você.</p>}
          {previa.falta && <p className="caldeirao-aviso">Ainda falta: {previa.falta.join(', ')}. Dá para salvar assim e completar depois, ou voltar e preencher.</p>}
          <AjusteAMao f={f} />
        </>}
        {f.erro && <p className="caldeirao-erro" role="alert">{f.erro}</p>}
        <div className="caldeirao-folha-acoes">
          {passo > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { f.setErro(''); setPasso(atual => atual - 1); }}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
          <button type="submit" className="ds-botao" data-tipo="primario">{ultimo ? 'Salvar' : <>Continuar<ArrowRight size={16} aria-hidden="true" /></>}</button>
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}

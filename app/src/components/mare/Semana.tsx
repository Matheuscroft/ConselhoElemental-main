import { corDaAgua } from './AguaDoHumor';
import { degrauDe, semanaAte, type RegistroMare } from '@/lib/mare/registros';

const diaCurto = (chave: string) => new Date(`${chave}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

/** A semana em sete bolinhas coloridas pelo humor do dia, com o número de registros. Sem registro, a bolinha fica vazia. */
export function Semana({ registros, fim = new Date() }: { registros: readonly RegistroMare[]; fim?: Date }) {
  const dias = semanaAte(registros, fim);
  return <ol className="mare-semana" aria-label="Os sete últimos dias">
    {dias.map(dia => <li key={dia.dia} aria-label={`${diaCurto(dia.dia)}, ${dia.dia.slice(8)}: ${dia.valor === null ? 'sem registro' : `${degrauDe(dia.valor).nome}, ${dia.registros} ${dia.registros === 1 ? 'registro' : 'registros'}`}`}>
      <span className="mare-bolinha" data-vazia={dia.valor === null ? '' : undefined} style={dia.valor === null ? undefined : { background: corDaAgua(dia.valor) }} aria-hidden="true">
        {dia.registros > 0 && <b>{dia.registros}</b>}
      </span>
      <small aria-hidden="true">{diaCurto(dia.dia)}</small>
    </li>)}
  </ol>;
}

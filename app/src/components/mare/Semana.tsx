import { AguaDoHumor } from './AguaDoHumor';
import { degrauDe, semanaAte, type RegistroMare } from '@/lib/mare/registros';
import '@/pages/mare.css';

const diaCurto = (chave: string) => new Date(`${chave}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

/** A semana em sete flores, uma para o humor de cada dia. Sem registro, a água fica em repouso. */
export function Semana({ registros, fim = new Date() }: { registros: readonly RegistroMare[]; fim?: Date }) {
  const dias = semanaAte(registros, fim);
  return <ol className="mare-semana" aria-label="Os sete últimos dias">
    {dias.map(dia => <li key={dia.dia} data-vazia={dia.valor === null ? '' : undefined} aria-label={`${diaCurto(dia.dia)}, ${dia.dia.slice(8)}: ${dia.valor === null ? 'sem registro' : `${degrauDe(dia.valor).nome}, ${dia.registros} ${dia.registros === 1 ? 'registro' : 'registros'}`}`}>
      <AguaDoHumor valor={dia.valor} tamanho={34} titulo="" />
      <small aria-hidden="true">{diaCurto(dia.dia)}</small>
    </li>)}
  </ol>;
}

import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';

export interface PilulaTemporalProps {
  readonly abas: ReadonlyArray<{ label: string; to: string }>;
  readonly ceu: ReadonlyArray<{ label: string; to: string }>;
}

/**
 * A navegação do Temporal em uma pílula compacta, para as telas que começam
 * direto na cena (Estações). Mesmos destinos do cabeçalho padrão; quando não
 * cabe, rola de lado e já abre com a aba atual à vista.
 */
export function PilulaTemporal({ abas, ceu }: PilulaTemporalProps) {
  const rolo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const no = rolo.current;
    const ativa = no?.querySelector<HTMLElement>('[aria-current="page"]');
    // Só rola quando não cabe (abaixo de ~360 px): a aba atual fica ao centro.
    if (no && ativa && no.scrollWidth > no.clientWidth) no.scrollLeft = ativa.offsetLeft + ativa.offsetWidth / 2 - no.clientWidth / 2;
  }, []);
  return (
    <nav className="temporal-pilula" aria-label="Navegação temporal e céu">
      <div ref={rolo} className="temporal-pilula-rolo">
        {abas.map((aba) => <NavLink key={aba.to} to={aba.to} end>{aba.label}</NavLink>)}
        <span className="temporal-pilula-fio" aria-hidden="true" />
        {ceu.map((aba) => <NavLink key={aba.to} to={aba.to} end>{aba.label}</NavLink>)}
      </div>
    </nav>
  );
}

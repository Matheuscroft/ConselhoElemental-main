import { useMemo, useState } from 'react';
import { Folha } from '@/components/ui/Folha';
import { metaDe } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, diasEntre, periodoEm } from '@/lib/metas-do-ceu/periodos';
import { TEXTO_DO_ANO } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { LinhaDaMeta, MetaDoPeriodo } from './Pecas';
import { DiscoDoPeriodo } from './Selo';
import './metas-do-ceu.css';

/** Com menos dias que isto, o convite já fala do ano que vem. */
const QUASE_NO_FIM = 30;

/** O tema do ano civil (ADR-015, fase 3): uma linha que abre a folha dele, com o mesmo fechamento das outras metas. Não pontua. */
export function TemaDoAno({ now }: { readonly now: Date }) {
  const hoje = chaveDoDia(now), metas = useAppStore(state => state.metasDoCeu), ano = useMemo(() => periodoEm('year', hoje), [hoje]), [aberta, setAberta] = useState(false);
  const tema = metaDe(metas, ano), numero = Number(ano.inicio.slice(0, 4)), fechar = () => setAberta(false);
  return (
    <>
      <LinhaDaMeta disco={<DiscoDoPeriodo tipo="year" inicio={ano.inicio} ganho={tema?.fechamento?.como === 'cumpri'} />} nome={`Tema de ${numero}`} vazia={!tema} aoTocar={() => setAberta(true)}
        texto={tema?.texto ?? (diasEntre(hoje, ano.fim) < QUASE_NO_FIM ? `O de ${numero + 1} abre em 1º de janeiro.` : TEXTO_DO_ANO.pergunta)} />
      {aberta ? <Folha titulo={`Tema de ${numero}`} descricao="Uma frase para o ano inteiro" aoFechar={fechar} className="mc-folha">
        <MetaDoPeriodo tipo="year" meta={tema} hoje={hoje} rotulo="o tema" guardar="Guardar o tema" pergunta={TEXTO_DO_ANO.pergunta} exemplos={TEXTO_DO_ANO.exemplos} aoTerminar={fechar} />
      </Folha> : null}
    </>
  );
}

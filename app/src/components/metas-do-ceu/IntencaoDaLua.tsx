import { memo, useId, useState } from 'react';
import { toast } from 'sonner';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import { Folha } from '@/components/ui/Folha';
import { LIMITE_DA_NOTA, metaDe, paraFechar } from '@/lib/metas-do-ceu/metas';
import { MOMENTOS, chaveDoDia, dataDaChave, momentoEm, momentosDaLua, periodoEm, type MomentoId } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_DOS_MOMENTOS } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { Andamento } from './Contar';
import { LeiturasDoCiclo } from './LeiturasDoCiclo';
import { Anteriores, Cita, Escrever, MetaDoPeriodo, ParaFechar } from './Pecas';
import { dia } from './formato';
import './metas-do-ceu.css';

const curta = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(/ de |\./g, ' ').trim();

/**
 * A intenção do ciclo e os quatro momentos dela (ADR-015), numa moldura só: a frase, as quatro luas num fio e o convite do momento
 * escolhido. Escrever acontece numa folha. As fases não são metas novas. Não pontua.
 */
export const IntencaoDaLua = memo(function IntencaoDaLua({ now, south }: { readonly now: Date; readonly south: boolean }) {
  const titulo = useId(), hoje = chaveDoDia(now);
  const metas = useAppStore(state => state.metasDoCeu), anotarMomento = useAppStore(state => state.anotarMomento);
  const ciclo = periodoEm('moon', hoje), momentos = momentosDaLua(ciclo);
  const agora = momentoEm(momentos, hoje), [escolhido, setEscolhido] = useState<MomentoId | null>(null), [folha, setFolha] = useState<'meta' | 'linha' | null>(null);
  const momento = momentos.find(item => item.id === (escolhido ?? agora.id)) ?? agora, textos = TEXTOS_DOS_MOMENTOS[momento.id], ordem = MOMENTOS.indexOf(momento.id);
  const meta = metaDe(metas, ciclo), escrita = meta?.momentos?.[momento.id], chegou = momento.inicio <= hoje, semear = momento.id === 'semear';
  const fechar = () => setFolha(null), janela = `Ciclo de ${dia(ciclo.inicio)} a ${dia(ciclo.fim)}`;

  return (
    <>
      <section className="ds-moldura mc mc-lua" aria-labelledby={titulo}>
        <h2 id={titulo} className="ds-titulo-ornado">Intenção da Lua</h2>
        <ParaFechar metas={paraFechar(metas, hoje).filter(item => item.tipo === 'moon')} />
        {meta ? <Cita meta={meta} hoje={hoje} nome="Sua intenção" aoTocar={() => setFolha('meta')} />
          : <p className="mc-chama">Uma frase sua para acompanhar a Lua, de {dia(ciclo.inicio)} a {dia(ciclo.fim)}.</p>}
        {meta ? <Andamento meta={meta} /> : null}

        <div className="mc-momentos" role="group" aria-label="Momentos do ciclo">
          {momentos.map((item, i) => {
            const { verbo, fase } = TEXTOS_DOS_MOMENTOS[item.id], atual = item.id === agora.id, linha = !!meta?.momentos?.[item.id] || (item.id === 'semear' && !!meta);
            return (
              <button key={item.id} type="button" className="mc-momento elemental-press" data-atual={atual || undefined} data-passou={item.fim < hoje || undefined} data-escrita={linha || undefined}
                aria-pressed={item.id === momento.id} onClick={() => setEscolhido(item.id)}
                aria-label={`${verbo}, ${fase}, de ${dia(item.inicio)} a ${dia(item.fim)}${atual ? ', momento de agora' : ''}${linha ? ', com uma linha' : ''}`}>
                <LuaMini volta={i * 90} sul={south} /><strong>{verbo}</strong><small>{atual ? 'agora' : curta(item.inicio)}</small>
              </button>
            );
          })}
        </div>

        <div className="mc-etapa" key={momento.id} style={{ '--mc-onde': ordem } as React.CSSProperties}>
          <p className="mc-convite">{textos.convite}</p>
          {semear && meta ? <p className="mc-prazo">A sua semente é a intenção aí em cima.</p>
            : escrita ? <p className="mc-resposta"><small>{textos.pergunta}</small>{escrita}</p>
              : !chegou ? <p className="mc-prazo">Começa em {dia(momento.inicio)}, com {textos.fase === 'Lua Nova' || textos.fase === 'Lua Cheia' ? 'a' : 'o'} {textos.fase}.</p>
                : meta ? <p className="mc-prazo">{textos.pergunta}</p> : semear ? null : <p className="mc-prazo">Com a intenção escrita, cada momento guarda uma frase sua.</p>}
        </div>
        {!meta ? <button type="button" className="ds-botao mc-escreve" data-tipo="primario" onClick={() => setFolha('meta')}>Escrever a intenção</button>
          : semear || !chegou || meta.fechamento ? null
            : <button type="button" className="ds-botao mc-escreve" data-tipo={escrita || momento.id !== agora.id ? 'secundario' : 'primario'} onClick={() => setFolha('linha')}>{escrita ? 'Mudar a resposta' : 'Responder'}</button>}
        <LeiturasDoCiclo inicio={ciclo.inicio} fim={ciclo.fim} />
        <Anteriores metas={metas} tipos={['moon']} hoje={hoje} titulo="Intenções que passaram" />
      </section>

      {folha === 'meta' ? <Folha titulo="Intenção da Lua" descricao={janela} aoFechar={fechar} className="mc-folha">
        <MetaDoPeriodo tipo="moon" meta={meta} hoje={hoje} rotulo="a intenção" guardar="Guardar a intenção" pergunta={TEXTOS_DOS_MOMENTOS.semear.pergunta} aoTerminar={fechar} />
      </Folha> : null}
      {folha === 'linha' && meta ? <Folha titulo={textos.verbo} descricao={`${textos.fase}, de ${dia(momento.inicio)} a ${dia(momento.fim)}`} aoFechar={fechar} className="mc-folha">
        <Escrever rotulo={`a resposta de ${textos.verbo}`} pergunta={textos.pergunta} inicial={escrita} limite={LIMITE_DA_NOTA} guardar="Guardar"
          aoGuardar={texto => { anotarMomento(meta.id, momento.id, texto); fechar(); toast('Resposta guardada.'); }} />
      </Folha> : null}
    </>
  );
});

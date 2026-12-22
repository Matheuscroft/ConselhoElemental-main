import { useState } from 'react';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { tentar } from '@/components/liceu/comum';
import { horas } from '@/lib/arcadia/regras';
import { limiteEmTexto, usoDoTeto, usoEmTexto } from '@/lib/arcadia/teto';
import { SUBAREAS_DO_LAZER, nomeDaSubarea, tetosDe, type SubareaDoLazer, type TetoDoDia } from '@/lib/arcadia/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import type { Abrir } from './janela';

const SUGESTOES = { minutos: [60, 120, 180], registros: [1, 2, 3] } as const;

export function FormDoLimite({ teto, aoSalvar }: { teto?: TetoDoDia; aoSalvar: () => void }) {
  const tetos = tetosDe(useAppStore(state => state.arcadiaItens));
  // Um limite por subárea: a que já tem um se muda por "Editar".
  const livres = SUBAREAS_DO_LAZER.filter(({ id }) => id === teto?.subarea || !tetos.some(item => item.subarea === id));
  const [subarea, setSubarea] = useState<SubareaDoLazer | undefined>(teto?.subarea ?? livres[0]?.id), [por, setPor] = useState<TetoDoDia['por']>(teto?.por ?? 'minutos');
  const [limite, setLimite] = useState(teto ? String(teto.limite) : ''), [erro, setErro] = useState('');
  return <form className="arcadia-form" onSubmit={evento => {
    evento.preventDefault();
    if (!subarea || !limite) return setErro('Escolha quanto é o limite do dia.');
    const falha = tentar(() => useAppStore.getState().guardarTeto({ subarea, por, limite: Number(limite) }));
    setErro(falha);
    if (!falha) aoSalvar();
  }}>
    {!teto && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Limite de quê">
      {livres.map(({ id, nome }) => <button key={id} type="button" aria-pressed={subarea === id} onClick={() => setSubarea(id)}>{nome}</button>)}
    </div>}
    <fieldset className="arcadia-grupo"><legend>Contar por</legend>
      <div className="ds-fichas ds-fichas--linha">
        {([['minutos', 'Tempo'], ['registros', 'Registros']] as const).map(([id, nome]) => <button key={id} type="button" aria-pressed={por === id} onClick={() => { setPor(id); setLimite(''); }}>{nome}</button>)}
      </div>
    </fieldset>
    <fieldset className="arcadia-grupo"><legend>No máximo, por dia</legend>
      <div className="ds-fichas ds-fichas--linha">{SUGESTOES[por].map(valor => <button key={valor} type="button" aria-pressed={limite === String(valor)} onClick={() => { setLimite(String(valor)); setErro(''); }}>
        {por === 'minutos' ? horas(valor) : valor}</button>)}</div>
    </fieldset>
    <label className="ds-campo"><span>{por === 'minutos' ? 'Ou em minutos' : 'Ou outro número'}</span><input inputMode="numeric" value={limite} maxLength={4} onChange={evento => { setLimite(evento.target.value.replace(/\D/g, '')); setErro(''); }} /></label>
    <p className="arcadia-nota">{por === 'minutos' ? 'Conta só os momentos com duração anotada.' : 'Cada momento registrado no dia conta um: um episódio, um registro.'}</p>
    {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao arcadia-principal" data-tipo="primario">{teto ? 'Salvar' : 'Criar limite'}</button>
  </form>;
}

/** Opcional: a pessoa se dá um limite, e o app só lembra. Nada aqui tira ponto. */
export function Limites({ abrir }: { abrir: Abrir }) {
  const tetos = tetosDe(useAppStore(state => state.arcadiaItens)), registros = useAppStore(state => state.arcadiaRegistros);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date());
  return <section className="ds-moldura arcadia-secao" aria-labelledby="arcadia-limites">
    <h2 id="arcadia-limites" className="ds-titulo-ornado">Seus limites</h2>
    {tetos.length > 0 ? <ul className="arcadia-lista">{tetos.map(teto => {
      const nome = nomeDaSubarea(teto.subarea), uso = usoDoTeto(teto, registros, hoje);
      return <li key={teto.id} className="arcadia-item">
        <p><strong>{nome}</strong><small>{usoEmTexto(teto, uso)}{uso > teto.limite ? ' · passou do limite' : ''}</small></p>
        <div className="arcadia-acoes">
          <button type="button" className="ds-elo" aria-label={`Editar limite: ${nome}`} onClick={() => abrir({ tipo: 'limite', teto })}>Editar</button>
          <button type="button" className="ds-elo" aria-label={`Tirar limite: ${nome}`} onClick={() => abrir({
            tipo: 'confirmar', titulo: `Tirar o limite de ${limiteEmTexto(teto)}?`, texto: 'Os momentos registrados continuam.', rotulo: 'Tirar', aoConfirmar: () => useAppStore.getState().apagarTeto(teto.id),
          })}>Tirar</button>
        </div>
      </li>;
    })}</ul> : <p className="arcadia-nota">Quer se dar um limite, como 2 h de jogos por dia? O app só lembra quando passar. Não tira ponto.</p>}
    {tetos.length < SUBAREAS_DO_LAZER.length && <button type="button" className="ds-botao arcadia-principal" data-tipo="secundario" onClick={() => abrir({ tipo: 'limite' })}>Criar limite</button>}
  </section>;
}

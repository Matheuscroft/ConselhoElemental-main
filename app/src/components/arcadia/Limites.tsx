import { useState } from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { tentar } from '@/components/liceu/comum';
import { horas } from '@/lib/arcadia/regras';
import { limiteEmTexto, usoDoTeto, usoEmTexto } from '@/lib/arcadia/teto';
import { LIMITES, SUBAREAS_DO_LAZER, nomeDaSubarea, tetosDe, type SubareaDoLazer, type TetoDoDia } from '@/lib/arcadia/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { Cantos } from './Cantos';
import { Corda } from './Corda';
import { Quanto } from './Quanto';
import { useCronometro, useMinutosCorrendo } from './cronometro';
import { Miniatura } from './Miniatura';
import type { Abrir } from './janela';
import './balao.css';

/** Por tempo, de 15 em 15 minutos; por registros, de um em um. */
const MEDIDAS = { minutos: { passo: 15, maximo: LIMITES.minutos, padrao: 60, sugestoes: [30, 60, 120, 180] }, registros: { passo: 1, maximo: LIMITES.registros, padrao: 2, sugestoes: [1, 2, 3] } } as const;

export function FormDoLimite({ teto, aoSalvar, aoTirar }: { teto?: TetoDoDia; aoSalvar: () => void; aoTirar: (teto: TetoDoDia) => void }) {
  const tetos = tetosDe(useAppStore(state => state.arcadiaItens)), registros = useAppStore(state => state.arcadiaRegistros);
  // Um limite por subárea: a que já tem um se muda por "Editar".
  const livres = new Set(SUBAREAS_DO_LAZER.map(({ id }) => id).filter(id => id === teto?.subarea || !tetos.some(item => item.subarea === id)));
  const correndo = useMinutosCorrendo(useCronometro());
  const [subarea, setSubarea] = useState<SubareaDoLazer | undefined>(teto?.subarea), [por, setPor] = useState<TetoDoDia['por']>(teto?.por ?? 'minutos');
  const [limite, setLimite] = useState<number>(teto?.limite ?? MEDIDAS.minutos.padrao), [erro, setErro] = useState('');
  const { passo, maximo, sugestoes } = MEDIDAS[por], texto = (valor: number) => por === 'minutos' ? horas(valor) : `${valor} ${valor === 1 ? 'registro' : 'registros'}`;
  const rascunho = subarea && { id: '', kind: 'teto', cadastro: '', ...teto, subarea, por, limite } as TetoDoDia, uso = rascunho ? usoDoTeto(rascunho, registros, dailyDateKey(new Date())) + (por === 'minutos' && correndo?.subarea === subarea ? correndo.minutos : 0) : 0;
  return <form className="arcadia-form" onSubmit={evento => {
    evento.preventDefault();
    if (!subarea) return setErro('Escolha o que vai ter limite.');
    const falha = tentar(() => useAppStore.getState().guardarTeto({ subarea, por, limite }));
    setErro(falha);
    if (!falha) aoSalvar();
  }}>
    {!teto && <Cantos rotulo="Limite de quê" so={livres} escolhido={subarea} aoEscolher={id => { setSubarea(id); setErro(''); }} />}
    <fieldset className="arcadia-grupo"><legend>Contar por</legend>
      <div className="ds-fichas ds-fichas--linha">
        {([['minutos', 'Tempo'], ['registros', 'Registros']] as const).map(([id, nome]) => <button key={id} type="button" aria-pressed={por === id} onClick={() => { if (id === por) return; setPor(id); setLimite(teto?.por === id ? teto.limite : MEDIDAS[id].padrao); }}>{nome}</button>)}
      </div>
    </fieldset>
    <fieldset className="arcadia-grupo"><legend>No máximo, por dia</legend>
      <Quanto nome="o limite" valor={limite} texto={texto(limite)} passo={passo} maximo={maximo} aoMudar={setLimite} />
      <div className="ds-fichas ds-fichas--linha arc-sugestoes">{sugestoes.map(valor => <button key={valor} type="button" aria-pressed={limite === valor} onClick={() => setLimite(valor)}>{por === 'minutos' ? horas(valor) : valor}</button>)}</div>
    </fieldset>
    {rascunho && uso > 0 && <div className="arc-uso"><Corda uso={uso} limite={limite} por={por} /><p className="arcadia-nota">{usoEmTexto(rascunho, uso)}</p></div>}
    <p className="arcadia-nota">{por === 'minutos' ? 'Conta só os momentos com duração anotada.' : 'Cada momento registrado no dia conta um: um episódio, um registro.'}</p>
    {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao arcadia-principal" data-tipo="primario">{teto ? 'Salvar' : 'Criar limite'}</button>
    {teto && <button type="button" className="ds-botao arcadia-descartar" data-tipo="fantasma" onClick={() => aoTirar(teto)}><Trash2 size={16} aria-hidden="true" />Tirar este limite</button>}
  </form>;
}

/** Opcional: a pessoa se dá um limite, e o app só lembra. Nada aqui tira ponto. Tocar num limite abre para mudar ou tirar. */
export function Limites({ abrir }: { abrir: Abrir }) {
  const tetos = tetosDe(useAppStore(state => state.arcadiaItens)), registros = useAppStore(state => state.arcadiaRegistros);
  const correndo = useMinutosCorrendo(useCronometro());
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date());
  return <section className="ds-moldura arcadia-secao" aria-labelledby="arcadia-limites">
    <h2 id="arcadia-limites" className="ds-titulo-ornado">Seus limites</h2>
    {tetos.length > 0 ? <ul className="arcadia-lista">{tetos.map(teto => {
      const nome = nomeDaSubarea(teto.subarea), uso = usoDoTeto(teto, registros, hoje) + (teto.por === 'minutos' && correndo?.subarea === teto.subarea && correndo.dia === hoje ? correndo.minutos : 0), dito = usoEmTexto(teto, uso), passou = uso > teto.limite;
      return <li key={teto.id}><button type="button" className="arc-linha arc-limite" aria-label={`Editar limite: ${nome}, ${dito}${passou ? ', passou do limite' : ''}`} onClick={() => abrir({ tipo: 'limite', teto })}>
        <Miniatura subarea={teto.subarea} /><span><strong>{nome}</strong><Corda uso={uso} limite={teto.limite} por={teto.por} /><small>{dito}{passou && ' · passou'}</small></span><ChevronRight size={18} aria-hidden="true" />
      </button></li>;
    })}</ul> : <p className="arcadia-nota arcadia-centro">Quer se dar um limite, como 2 h de jogos por dia? O app só lembra quando passar. Não tira ponto.</p>}
    {tetos.length < SUBAREAS_DO_LAZER.length && <button type="button" className="ds-botao arcadia-principal" data-tipo="secundario" onClick={() => abrir({ tipo: 'limite' })}>Criar limite</button>}
  </section>;
}

/** O pedido de confirmação antes de tirar um limite. */
export const aoTirarLimite = (abrir: Abrir) => (teto: TetoDoDia) => abrir({
  tipo: 'confirmar', titulo: `Tirar o limite de ${limiteEmTexto(teto)}?`, texto: 'Os momentos registrados continuam.', rotulo: 'Tirar', aoConfirmar: () => useAppStore.getState().apagarTeto(teto.id),
});

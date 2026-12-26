import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PencilLine, Plus, Trash2 } from 'lucide-react';
import { dataDe } from '@/lib/cofre/datas';
import { emReais, paraCampo } from '@/lib/cofre/dinheiro';
import { LIMITE_DO_NOME, validarItem, type EntradaDeItem } from '@/lib/cofre/itens';
import { gastoFixoPorMes, situacaoDaMeta } from '@/lib/cofre/metas';
import { hojeLocal } from '@/lib/cofre/saldo';
import type { ItemDoCofre } from '@/lib/cofre/tipos';
import { useAppStore } from '@/stores/appStore';
import { fraseDoItem } from '@/lib/cofre/frase';
import { exigirPositivo, exigirValor } from './erro-de-campo';
import { CampoDeTexto, CampoDeValor, Formulario, Janela } from './Janelas';
import { CampoDeData } from '@/components/ui/CampoDeData';

type Aberta = { tipo: 'meta'; meta?: ItemDoCofre; reserva: boolean } | { tipo: 'mover'; meta: ItemDoCofre; sentido: 'guardar' | 'retirar' } | null;

/** Reserva de emergência e metas: quanto já há, quanto falta e, com prazo, quanto por mês. Não dá pontos. */
export function Metas({ oculto, aoApagar }: { oculto: boolean; aoApagar: (meta: ItemDoCofre) => void }) {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos);
  const [aberta, setAberta] = useState<Aberta>(null);
  // `?ver=metas` vem de um desejo das Listas: leva até aqui.
  const [params] = useSearchParams(), secao = useRef<HTMLElement>(null), verMetas = params.get('ver') === 'metas';
  useEffect(() => { if (verMetas) secao.current?.scrollIntoView({ block: 'start' }); }, [verMetas]);
  const hoje = hojeLocal(), fixo = gastoFixoPorMes(itens);
  const metas = itens.filter(item => item.kind === 'goal').sort((a, b) => Number(!!b.reserva) - Number(!!a.reserva));
  const reais = (valor: number) => emReais(valor, oculto);
  const temReserva = metas.some(meta => meta.reserva);

  return <section ref={secao} className="ds-moldura" aria-labelledby="cofre-metas">
    <h2 id="cofre-metas" className="ds-titulo-ornado">Reserva e metas</h2>
    {!metas.length && <p className="cofre-nota">Dinheiro separado para um imprevisto ou para algo que você quer. O que você guarda sai do saldo disponível.</p>}
    <div className="cofre-metas">
      {metas.map(meta => {
        const s = situacaoDaMeta(meta, lancamentos, hoje);
        const meses = meta.reserva && fixo > 0 ? Math.floor(s.guardado / fixo * 10) / 10 : null;
        return <article className="cofre-item" key={meta.id}>
          <header className="cofre-item-topo">
            <div><h3>{meta.nome}</h3><p>{reais(s.guardado)} de {reais(meta.valor)}</p></div>
            <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Editar ${meta.nome}`} onClick={() => setAberta({ tipo: 'meta', meta, reserva: !!meta.reserva })}><PencilLine size={18} aria-hidden="true" /></button>
          </header>
          {!oculto && <progress max={1} value={s.fracao} aria-label={`${meta.nome}: ${Math.floor(s.fracao * 100)}% guardado`} />}
          <p className="cofre-nota">{s.falta === 0 ? 'Meta alcançada.' : `Faltam ${reais(s.falta)}.`}
            {s.porMes !== null && ` Para chegar até ${dataDe(meta.prazo!).toLocaleDateString('pt-BR')}, são ${reais(s.porMes)} por mês.`}
            {s.prazoPassou && ' O prazo passou: mude a data quando quiser.'}
            {meses !== null && !oculto && ` Cobre ${String(meses).replace('.', ',')} ${meses === 1 ? 'mês' : 'meses'} dos seus gastos fixos.`}</p>
          <div className="cofre-acoes">
            <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta({ tipo: 'mover', meta, sentido: 'guardar' })}>Guardar</button>
            {s.guardado > 0 && <button type="button" className="ds-elo" onClick={() => setAberta({ tipo: 'mover', meta, sentido: 'retirar' })}>Retirar</button>}
          </div>
        </article>;
      })}
      <div className="cofre-acoes">
        {!temReserva && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta({ tipo: 'meta', reserva: true })}><Plus size={16} aria-hidden="true" />Reserva de emergência</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta({ tipo: 'meta', reserva: false })}><Plus size={16} aria-hidden="true" />Nova meta</button>
      </div>
    </div>
    {aberta?.tipo === 'meta' && <JanelaDaMeta meta={aberta.meta} reserva={aberta.reserva} fixo={fixo} oculto={oculto} aoFechar={() => setAberta(null)} aoApagar={aoApagar} />}
    {aberta?.tipo === 'mover' && <JanelaDeMover meta={aberta.meta} sentido={aberta.sentido} aoFechar={() => setAberta(null)} />}
  </section>;
}

function JanelaDaMeta({ meta, reserva, fixo, oculto, aoFechar, aoApagar }: { meta?: ItemDoCofre; reserva: boolean; fixo: number; oculto: boolean; aoFechar: () => void; aoApagar: (meta: ItemDoCofre) => void }) {
  const [nome, setNome] = useState(meta?.nome ?? (reserva ? 'Reserva de emergência' : ''));
  const [alvo, setAlvo] = useState(meta ? paraCampo(meta.valor) : '');
  const [inicial, setInicial] = useState(meta?.inicial ? paraCampo(meta.inicial) : '');
  const [prazo, setPrazo] = useState(meta?.prazo ?? '');
  const lancamentos = useAppStore(state => state.cofreLancamentos);
  const montar = (): EntradaDeItem => ({ kind: 'goal', nome, valor: exigirPositivo(alvo), repeticao: 'mensal', primeira: meta?.primeira ?? hojeLocal(),
    inicial: inicial.trim() ? exigirValor(inicial, 'inicial') : undefined, prazo: prazo || undefined, reserva });
  const frase = (() => {
    try { return fraseDoItem(validarItem({ ...montar(), nome: 'meta' }, meta?.id ?? 'nova', ''), lancamentos, hojeLocal(), valor => emReais(valor, oculto)); } catch { return null; }
  })();
  const salvar = () => {
    const entrada = montar();
    const { addItemDoCofre, updateItemDoCofre } = useAppStore.getState();
    if (meta) updateItemDoCofre(meta.id, entrada); else addItemDoCofre(entrada);
  };
  return <Janela titulo={meta ? `Editar ${meta.nome}` : reserva ? 'Reserva de emergência' : 'Nova meta'} aoFechar={aoFechar}>
    <Formulario frase={frase} acao={meta ? 'Salvar' : 'Criar'} aoFechar={aoFechar} aoSalvar={salvar}
      extra={meta && <button type="button" className="ds-botao cofre-apagar" data-tipo="fantasma" onClick={() => { aoFechar(); aoApagar(meta); }}><Trash2 size={16} aria-hidden="true" />Apagar</button>}>
      <CampoDeValor destaque rotulo="Quanto quer juntar" valor={alvo} aoMudar={setAlvo} />
      {reserva && fixo > 0 && <div className="cofre-acoes" role="group" aria-label="Preencher pelos gastos fixos">
        <span className="cofre-nota">Seus gastos fixos são cerca de {emReais(fixo, oculto)} por mês. Preencher com:</span>
        {[3, 6, 12].map(meses => <button key={meses} type="button" className="ds-elo" onClick={() => setAlvo(paraCampo(fixo * meses))}>{meses} meses</button>)}
      </div>}
      <CampoDeTexto nome="nome" rotulo="Nome" maxLength={LIMITE_DO_NOME} placeholder="Ex.: Viagem" value={nome} aoMudar={setNome} />
      <CampoDeValor nome="inicial" rotulo="Já guardado antes (opcional)" valor={inicial} aoMudar={setInicial} />
      <label className="ds-campo"><span>Até quando (opcional)</span><CampoDeData rotulo="Até quando" value={prazo} onChange={setPrazo} /></label>
    </Formulario>
  </Janela>;
}

function JanelaDeMover({ meta, sentido, aoFechar }: { meta: ItemDoCofre; sentido: 'guardar' | 'retirar'; aoFechar: () => void }) {
  const [valor, setValor] = useState('');
  return <Janela titulo={`${sentido === 'guardar' ? 'Guardar em' : 'Retirar de'} ${meta.nome}`} aoFechar={aoFechar}
    descricao={sentido === 'guardar' ? 'Sai do saldo disponível e entra no guardado.' : 'Volta para o saldo disponível.'}>
    <Formulario acao={sentido === 'guardar' ? 'Guardar' : 'Retirar'} aoFechar={aoFechar} aoSalvar={() => { useAppStore.getState().moverNaMeta(meta.id, exigirValor(valor), sentido); }}>
      <CampoDeValor destaque rotulo="Valor" valor={valor} aoMudar={setValor} />
    </Formulario>
  </Janela>;
}

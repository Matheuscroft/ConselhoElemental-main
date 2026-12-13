import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { FECHAMENTOS, LIMITE_DA_NOTA, LIMITE_DO_TEXTO, NOME_DO_FECHAMENTO, anteriores, type Fechamento, type MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { MOMENTOS, dataDaChave, periodoEm, type TipoDeMeta } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_DOS_MOMENTOS } from '@/lib/metas-do-ceu/textos';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { useAppStore } from '@/stores/appStore';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { Andamento, EscolherContagem } from './Contar';
import { LeiturasDoCiclo } from './LeiturasDoCiclo';
import { Selo } from './Selo';
import { dia, nomeDaEstacaoDaMeta, tempoRestante } from './formato';
import './metas-do-ceu.css';

const mensagem = (falha: unknown) => falha instanceof Error ? falha.message : 'Não foi possível guardar.';

/** De que período a meta é: "Verão", "Capricórnio", "Lua de 8 de dezembro" ou "Tema de 2027". */
export function nomeDoPeriodo(meta: MetaDoCeu): string {
  if (meta.tipo === 'year') return `Tema de ${meta.inicio.slice(0, 4)}`;
  if (meta.tipo === 'season') return nomeDaEstacaoDaMeta(meta.inicio, meta.hemisferio, savedHemisphere());
  if (meta.tipo === 'sign') return SIGNOS[periodoEm('sign', meta.inicio).signo ?? 0];
  return `Lua de ${dia(meta.inicio)}`;
}

export interface EscreverProps {
  readonly rotulo: string;
  readonly pergunta: string;
  readonly exemplos?: readonly string[];
  readonly inicial?: string;
  readonly limite?: number;
  readonly guardar: string;
  readonly aoGuardar: (texto: string) => void;
  readonly aoCancelar?: () => void;
  /** Só ao editar: pede confirmação no próprio lugar. */
  readonly aoApagar?: () => void;
}

/** O campo de uma meta ou de uma linha da Lua. A pergunta é o rótulo; os exemplos preenchem o campo e podem ser mudados. */
export function Escrever({ rotulo, pergunta, exemplos = [], inicial = '', limite = LIMITE_DO_TEXTO, guardar, aoGuardar, aoCancelar, aoApagar }: EscreverProps) {
  const id = useId();
  const [texto, setTexto] = useState(inicial);
  const [erro, setErro] = useState('');
  const [apagando, setApagando] = useState(false);
  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    try { aoGuardar(texto); } catch (falha) { setErro(mensagem(falha)); }
  };
  return (
    <form className="mc-escrever" onSubmit={salvar} noValidate>
      <div className="ds-campo">
        <label className="mc-pergunta" htmlFor={id}>{pergunta}</label>
        <textarea id={id} rows={2} value={texto} maxLength={limite} autoFocus={!!aoCancelar} aria-describedby={erro ? `${id}-erro` : undefined} aria-invalid={!!erro}
          onChange={evento => { setTexto(evento.target.value); setErro(''); }} />
        {erro ? <p id={`${id}-erro`} role="alert">{erro}</p> : null}
      </div>
      {exemplos.length > 0 && !texto ? (
        <ul className="mc-exemplos" aria-label="Ideias para usar e mudar">
          {exemplos.map(exemplo => <li key={exemplo}><button type="button" className="elemental-press" onClick={() => setTexto(exemplo)}>{exemplo}</button></li>)}
        </ul>
      ) : null}
      {apagando && aoApagar ? (
        <div className="mc-acoes" role="group" aria-label={`Apagar ${rotulo}`}>
          <p className="mc-aviso">Apagar de vez, em todos os aparelhos?</p>
          <button type="button" className="ds-botao" data-tipo="perigo" onClick={aoApagar}>Apagar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setApagando(false)}>Voltar</button>
        </div>
      ) : (
        <div className="mc-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">{guardar}</button>
          {aoCancelar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button> : null}
          {aoApagar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setApagando(true)}>Apagar</button> : null}
        </div>
      )}
    </form>
  );
}

const O_QUE_FAZ: Record<Fechamento, string> = {
  cumpri: 'Aconteceu, do seu jeito.',
  adiante: 'O texto vai para o próximo período.',
  soltei: 'Não cabe mais, e tudo bem.',
};

/** O fechamento, sem nota de acerto: três saídas e uma linha opcional. */
export function Fechar({ meta, aoTerminar, aoCancelar }: { readonly meta: MetaDoCeu; readonly aoTerminar?: () => void; readonly aoCancelar?: () => void }) {
  const id = useId();
  const fecharMeta = useAppStore(state => state.fecharMeta);
  const [como, setComo] = useState<Fechamento | null>(null);
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState('');
  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!como) { setErro('Escolha como esta meta termina.'); return; }
    try { fecharMeta(meta.id, como, nota, new Date(), savedHemisphere()); aoTerminar?.(); } catch (falha) { setErro(mensagem(falha)); }
  };
  return (
    <form className="mc-fechar" onSubmit={salvar} noValidate>
      <fieldset aria-describedby={erro ? `${id}-erro` : undefined}>
        <legend>Como ela termina?</legend>
        {FECHAMENTOS.map(opcao => (
          <label key={opcao} className="mc-saida" data-escolhida={como === opcao || undefined}>
            <input type="radio" name={`${id}-como`} value={opcao} checked={como === opcao} onChange={() => { setComo(opcao); setErro(''); }} />
            <span><strong>{NOME_DO_FECHAMENTO[opcao]}</strong><small>{O_QUE_FAZ[opcao]}</small></span>
          </label>
        ))}
      </fieldset>
      <div className="ds-campo">
        <label className="mc-rotulo" htmlFor={`${id}-nota`}>Uma linha sobre isso (opcional)</label>
        <textarea id={`${id}-nota`} rows={2} value={nota} maxLength={LIMITE_DA_NOTA} onChange={evento => setNota(evento.target.value)} />
      </div>
      {erro ? <p id={`${id}-erro`} className="mc-erro" role="alert">{erro}</p> : null}
      <div className="mc-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Fechar</button>
        {aoCancelar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button> : null}
      </div>
    </form>
  );
}

/** Uma meta do período atual: lê, muda, fecha e reabre. Sem meta, o campo já está aberto. */
export function MetaDoPeriodo({ tipo, meta, hoje, rotulo, pergunta, exemplos, guardar, hemisferio, children }: {
  readonly tipo: TipoDeMeta;
  readonly meta: MetaDoCeu | undefined;
  readonly hoje: string;
  readonly rotulo: string;
  readonly pergunta: string;
  readonly exemplos?: readonly string[];
  readonly guardar: string;
  readonly hemisferio?: 'north' | 'south';
  readonly children?: ReactNode;
}) {
  const definirMeta = useAppStore(state => state.definirMeta);
  const reabrirMeta = useAppStore(state => state.reabrirMeta);
  const removerMeta = useAppStore(state => state.removerMeta);
  const [modo, setModo] = useState<'ler' | 'mudar' | 'fechar' | 'contar'>('ler');

  if (!meta) return <Escrever rotulo={rotulo} pergunta={pergunta} exemplos={exemplos} guardar={guardar} aoGuardar={texto => { definirMeta(tipo, texto, hemisferio); }} />;
  if (modo === 'mudar') {
    return <Escrever rotulo={rotulo} pergunta={pergunta} inicial={meta.texto} guardar="Guardar" aoCancelar={() => setModo('ler')}
      aoGuardar={texto => { definirMeta(tipo, texto, hemisferio); setModo('ler'); }} aoApagar={() => { removerMeta(meta.id); setModo('ler'); }} />;
  }
  return (
    <div className="mc-meta" data-fechada={meta.fechamento?.como}>
      <p className="mc-texto">{meta.texto}</p>
      {meta.fechamento ? (
        <p className="mc-prazo mc-fechou"><Selo meta={meta} /><span><strong>{NOME_DO_FECHAMENTO[meta.fechamento.como]}.</strong>{meta.fechamento.nota ? ` ${meta.fechamento.nota}` : ''}</span></p>
      ) : <p className="mc-prazo">Até {dia(meta.fim)}, {tempoRestante(hoje, meta.fim)}</p>}
      <Andamento meta={meta} />
      {children}
      {modo === 'fechar' ? <Fechar meta={meta} aoTerminar={() => setModo('ler')} aoCancelar={() => setModo('ler')} />
        : modo === 'contar' ? <EscolherContagem meta={meta} aoTerminar={() => setModo('ler')} /> : (
        <div className="mc-acoes">
          {meta.fechamento
            ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => reabrirMeta(meta.id)}>Reabrir</button>
            : <>
              <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setModo('fechar')}>Fechar {rotulo}</button>
              <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setModo('mudar')}>Mudar</button>
              <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setModo('contar')}>{meta.ligacao ? 'Mudar a contagem' : 'Contar sozinha'}</button>
            </>}
        </div>
      )}
    </div>
  );
}

/** O convite para fechar o que acabou de terminar. Ignorar não custa nada. */
export function ParaFechar({ metas }: { readonly metas: readonly MetaDoCeu[] }) {
  const [aberta, setAberta] = useState<string | null>(null);
  if (!metas.length) return null;
  return (
    <ul className="mc-terminaram">
      {metas.map(meta => (
        <li key={meta.id} className="ds-pane mc-terminou">
          <p className="mc-rotulo">{nomeDoPeriodo(meta)} terminou em {dia(meta.fim)}</p>
          <p className="mc-texto" data-menor="">{meta.texto}</p>
          <Andamento meta={meta} />
          {aberta === meta.id ? <Fechar meta={meta} aoCancelar={() => setAberta(null)} />
            : <div className="mc-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta(meta.id)}>Contar como foi</button></div>}
        </li>
      ))}
    </ul>
  );
}

/** O que já passou, recolhido. Dá para fechar tarde, reabrir ou apagar. */
export function Anteriores({ metas, tipos, hoje, titulo }: { readonly metas: readonly MetaDoCeu[]; readonly tipos: readonly TipoDeMeta[]; readonly hoje: string; readonly titulo: string }) {
  const reabrirMeta = useAppStore(state => state.reabrirMeta);
  const removerMeta = useAppStore(state => state.removerMeta);
  const [fechando, setFechando] = useState<string | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const lista = anteriores(metas, tipos, hoje);
  if (!lista.length) return null;
  return (
    <details className="mc-anteriores">
      <summary>{titulo} ({lista.length})</summary>
      <ul>
        {lista.map(meta => {
          const ano = dataDaChave(meta.fim).getFullYear();
          return (
            <li key={meta.id}>
              <p className="mc-rotulo">{meta.tipo === 'year' ? nomeDoPeriodo(meta) : `${nomeDoPeriodo(meta)}, ${ano}`}</p>
              <p className="mc-texto" data-menor="">{meta.texto}</p>
              <p className="mc-prazo mc-fechou"><Selo meta={meta} /><span>{meta.fechamento ? <><strong>{NOME_DO_FECHAMENTO[meta.fechamento.como]}.</strong>{meta.fechamento.nota ? ` ${meta.fechamento.nota}` : ''}</> : 'Sem fechamento.'}</span></p>
              <Andamento meta={meta} />
              {meta.tipo === 'moon' ? <LeiturasDoCiclo inicio={meta.inicio} fim={meta.fim} /> : null}
              {meta.momentos ? <dl className="mc-linhas">{MOMENTOS.filter(id => meta.momentos?.[id]).map(id => <div key={id}><dt>{TEXTOS_DOS_MOMENTOS[id].verbo}</dt><dd>{meta.momentos?.[id]}</dd></div>)}</dl> : null}
              {fechando === meta.id ? <Fechar meta={meta} aoTerminar={() => setFechando(null)} aoCancelar={() => setFechando(null)} />
                : apagando === meta.id ? (
                  <div className="mc-acoes">
                    <p className="mc-aviso">Apagar de vez, em todos os aparelhos?</p>
                    <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => { removerMeta(meta.id); setApagando(null); }}>Apagar</button>
                    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setApagando(null)}>Voltar</button>
                  </div>
                ) : (
                  <div className="mc-acoes">
                    {meta.fechamento
                      ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => reabrirMeta(meta.id)}>Reabrir</button>
                      : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setFechando(meta.id)}>Contar como foi</button>}
                    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setApagando(meta.id)}>Apagar</button>
                  </div>
                )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

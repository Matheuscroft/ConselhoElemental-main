import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Folha } from '@/components/ui/Folha';
import { tocarSelo, vibrarDeLeve } from '@/lib/audio';
import { FECHAMENTOS, LIMITE_DA_NOTA, LIMITE_DO_TEXTO, NOME_DO_FECHAMENTO, anteriores, type Fechamento, type MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { MOMENTOS, dataDaChave, periodoEm, type TipoDeMeta } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_DOS_MOMENTOS } from '@/lib/metas-do-ceu/textos';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { useAppStore } from '@/stores/appStore';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { Andamento, EscolherContagem } from './Contar';
import { LeiturasDoCiclo } from './LeiturasDoCiclo';
import { DiscoDoPeriodo, Selo, nomeDoSelo } from './Selo';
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
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setApagando(false)}>Manter</button>
          <button type="button" className="ds-botao" data-tipo="perigo" onClick={aoApagar}>Apagar</button>
        </div>
      ) : (
        <div className="mc-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">{guardar}</button>
          {aoCancelar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button> : null}
          {aoApagar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setApagando(true)}><Trash2 size={16} aria-hidden="true" />Apagar</button> : null}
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
  const fecharMeta = useAppStore(state => state.fecharMeta), reabrirMeta = useAppStore(state => state.reabrirMeta);
  const [como, setComo] = useState<Fechamento | null>(null);
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState('');
  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!como) { setErro('Escolha como esta meta termina.'); return; }
    try { fecharMeta(meta.id, como, nota, new Date(), savedHemisphere()); } catch (falha) { setErro(mensagem(falha)); return; }
    if (como === 'cumpri') { vibrarDeLeve(); tocarSelo(); }
    toast(como === 'cumpri' ? `${nomeDoSelo(meta)} guardado.` : como === 'adiante' ? 'O texto segue para o próximo período.' : 'Fechada.', { action: { label: 'Desfazer', onClick: () => reabrirMeta(meta.id) } });
    aoTerminar?.();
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
        <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {aoCancelar ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button> : null}
      </div>
    </form>
  );
}

/** Uma meta do período atual: lê, muda, fecha e reabre. Sem meta, o campo já está aberto. */
export function MetaDoPeriodo({ tipo, meta, hoje, rotulo, pergunta, exemplos, guardar, hemisferio, aoTerminar, children }: {
  readonly tipo: TipoDeMeta;
  readonly meta: MetaDoCeu | undefined;
  readonly hoje: string;
  readonly rotulo: string;
  readonly pergunta: string;
  readonly exemplos?: readonly string[];
  readonly guardar: string;
  readonly hemisferio?: 'north' | 'south';
  /** Guardou, mudou ou apagou: a folha de quem chama pode fechar. */
  readonly aoTerminar?: () => void;
  readonly children?: ReactNode;
}) {
  const definirMeta = useAppStore(state => state.definirMeta);
  const reabrirMeta = useAppStore(state => state.reabrirMeta);
  const removerMeta = useAppStore(state => state.removerMeta);
  const [modo, setModo] = useState<'ler' | 'mudar' | 'fechar' | 'contar'>('ler');
  const pronto = () => { if (aoTerminar) { aoTerminar(); toast('Guardado.'); } };

  if (!meta) return <Escrever rotulo={rotulo} pergunta={pergunta} exemplos={exemplos} guardar={guardar} aoGuardar={texto => { definirMeta(tipo, texto, hemisferio); pronto(); }} />;
  if (modo === 'mudar') {
    return <Escrever rotulo={rotulo} pergunta={pergunta} inicial={meta.texto} guardar="Guardar" aoCancelar={() => setModo('ler')}
      aoGuardar={texto => { definirMeta(tipo, texto, hemisferio); setModo('ler'); pronto(); }} aoApagar={() => { removerMeta(meta.id); setModo('ler'); aoTerminar?.(); }} />;
  }
  return (
    <div className="mc-meta" data-fechada={meta.fechamento?.como}>
      <p className="mc-texto">{meta.texto}</p>
      {meta.fechamento ? (
        <p className="mc-prazo mc-fechou"><Selo meta={meta} /><span><strong>{NOME_DO_FECHAMENTO[meta.fechamento.como]}.</strong>{meta.fechamento.nota ? ` ${meta.fechamento.nota}` : ''}</span></p>
      ) : <p className="mc-prazo">Até {dia(meta.fim)}, {tempoRestante(hoje, meta.fim)}</p>}
      <Andamento meta={meta} />
      {children}
      {modo === 'fechar' ? <Fechar meta={meta} aoTerminar={() => { setModo('ler'); aoTerminar?.(); }} aoCancelar={() => setModo('ler')} />
        : modo === 'contar' ? <EscolherContagem meta={meta} aoTerminar={() => setModo('ler')} /> : (
        <ul className="mc-opcoes">
          {(meta.fechamento
            ? [{ nome: 'Reabrir', ajuda: 'Volta a valer até o fim do período.', fazer: () => reabrirMeta(meta.id) }]
            : [
              { nome: 'Mudar o texto', ajuda: 'Ou apagar e começar de novo.', fazer: () => setModo('mudar') },
              { nome: meta.ligacao ? 'Mudar a contagem' : 'Deixar o app contar', ajuda: 'Dias de um ciclo, treinos, livros ou encargos feitos até o fim.', fazer: () => setModo('contar') },
              { nome: `Fechar ${rotulo}`, ajuda: 'Cumpri, levo adiante ou soltei.', fazer: () => setModo('fechar') },
            ]).map(({ nome, ajuda, fazer }) => (
            <li key={nome}><button type="button" className="mc-opcao" onClick={fazer}><span><strong>{nome}</strong><small>{ajuda}</small></span><ChevronRight size={18} aria-hidden="true" /></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A frase da meta de agora, a voz mais alta da moldura: até quando ela vale ou como terminou. O toque abre a folha dela. */
export function Cita({ meta, hoje, nome, periodo, aoTocar }: { readonly meta: MetaDoCeu; readonly hoje: string; /** Para quem ouve a tela: "Sua intenção". */ readonly nome: string; /** Vem antes do prazo: "Verão". */ readonly periodo?: string; readonly aoTocar: () => void }) {
  const fim = meta.fechamento ? `${NOME_DO_FECHAMENTO[meta.fechamento.como]}. ${meta.fechamento.nota ?? ''}`.trim() : `até ${dia(meta.fim)}, ${tempoRestante(hoje, meta.fim)}`, linha = periodo ? `${periodo}, ${meta.fechamento ? fim.toLowerCase() : fim}` : fim;
  return (
    <button type="button" className="mc-cita" onClick={aoTocar} aria-label={`${nome}: ${meta.texto}. Abrir para mudar ou fechar.`}>
      <span><q>{meta.texto}</q><small>{linha.charAt(0).toUpperCase() + linha.slice(1)}</small></span>
      {meta.fechamento?.como === 'cumpri' ? <Selo meta={meta} /> : <ChevronRight size={18} aria-hidden="true" />}
    </button>
  );
}

/** Uma meta fechada na hora em que ela termina, ou mais tarde: o texto, a conta dela e as três saídas, numa folha. */
function FolhaDeFechar({ meta, aoFechar }: { readonly meta: MetaDoCeu; readonly aoFechar: () => void }) {
  return (
    <Folha titulo="Como foi?" descricao={`${meta.tipo === 'moon' ? 'Ciclo' : `${nomeDoPeriodo(meta)},`} de ${dia(meta.inicio)} a ${dia(meta.fim)}`} aoFechar={aoFechar} className="mc-folha">
      <p className="mc-texto" data-menor="">{meta.texto}</p>
      <Andamento meta={meta} />
      <Fechar meta={meta} aoTerminar={aoFechar} />
    </Folha>
  );
}

/** A linha que abre a folha de uma meta: o disco do período, o nome e o que está escrito (ou o convite). */
export function LinhaDaMeta({ disco, nome, texto, vazia = false, nota, aoTocar }: {
  readonly disco: ReactNode; readonly nome: string; readonly texto: string; /** Ainda não foi escrita: o texto é o convite. */ readonly vazia?: boolean; readonly nota?: string; readonly aoTocar: () => void;
}) {
  return (
    <button type="button" className="mc-linha" data-vazia={vazia || undefined} onClick={aoTocar}>
      {disco}<span><small>{nome}</small><strong>{texto}</strong>{nota ? <em>{nota}</em> : null}</span><ChevronRight size={18} aria-hidden="true" />
    </button>
  );
}

/** O convite para fechar o que acabou de terminar. Ignorar não custa nada. */
export function ParaFechar({ metas }: { readonly metas: readonly MetaDoCeu[] }) {
  const [aberta, setAberta] = useState<string | null>(null), meta = metas.find(item => item.id === aberta);
  if (!metas.length) return null;
  return (
    <>
      <ul className="mc-terminaram">
        {metas.map(item => <li key={item.id}><LinhaDaMeta disco={<DiscoDoPeriodo tipo={item.tipo} inicio={item.inicio} hemisferio={item.hemisferio} />} nome={`${nomeDoPeriodo(item)} terminou em ${dia(item.fim)}`} texto={item.texto} nota="Contar como foi" aoTocar={() => setAberta(item.id)} /></li>)}
      </ul>
      {meta ? <FolhaDeFechar meta={meta} aoFechar={() => setAberta(null)} /> : null}
    </>
  );
}

/** O que já passou, recolhido. Dá para fechar tarde, reabrir ou apagar. */
export function Anteriores({ metas, tipos, hoje, titulo }: { readonly metas: readonly MetaDoCeu[]; readonly tipos: readonly TipoDeMeta[]; readonly hoje: string; readonly titulo: string }) {
  const reabrirMeta = useAppStore(state => state.reabrirMeta);
  const removerMeta = useAppStore(state => state.removerMeta);
  const [fechando, setFechando] = useState<string | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const lista = anteriores(metas, tipos, hoje), meta = lista.find(item => item.id === fechando);
  if (!lista.length) return null;
  return (
    <>
      <details className="mc-anteriores ds-dobra">
        <summary>{titulo} ({lista.length})</summary>
        <ul>
          {lista.map(item => {
            const ano = dataDaChave(item.fim).getFullYear();
            return (
              <li key={item.id}>
                <p className="mc-rotulo">{item.tipo === 'year' ? nomeDoPeriodo(item) : `${nomeDoPeriodo(item)}, ${ano}`}</p>
                <p className="mc-texto" data-menor="">{item.texto}</p>
                <p className="mc-prazo mc-fechou"><Selo meta={item} /><span>{item.fechamento ? <><strong>{NOME_DO_FECHAMENTO[item.fechamento.como]}.</strong>{item.fechamento.nota ? ` ${item.fechamento.nota}` : ''}</> : 'Sem fechamento.'}</span></p>
                <Andamento meta={item} />
                {item.tipo === 'moon' ? <LeiturasDoCiclo inicio={item.inicio} fim={item.fim} /> : null}
                {item.momentos ? <dl className="mc-linhas">{MOMENTOS.filter(id => item.momentos?.[id]).map(id => <div key={id}><dt>{TEXTOS_DOS_MOMENTOS[id].verbo}</dt><dd>{item.momentos?.[id]}</dd></div>)}</dl> : null}
                {apagando === item.id ? (
                  <div className="mc-acoes">
                    <p className="mc-aviso">Apagar de vez, em todos os aparelhos?</p>
                    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setApagando(null)}>Manter</button>
                    <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => { removerMeta(item.id); setApagando(null); }}>Apagar</button>
                  </div>
                ) : (
                  <div className="mc-acoes">
                    {item.fechamento
                      ? <button type="button" className="ds-elo" onClick={() => reabrirMeta(item.id)}>Reabrir</button>
                      : <button type="button" className="ds-elo" onClick={() => setFechando(item.id)}>Contar como foi</button>}
                    <button type="button" className="ds-elo" onClick={() => setApagando(item.id)}>Apagar</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </details>
      {meta ? <FolhaDeFechar meta={meta} aoFechar={() => setFechando(null)} /> : null}
    </>
  );
}

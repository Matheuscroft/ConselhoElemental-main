import { Check, Plus, Stethoscope, Syringe, Activity, Siren, ClipboardList, Undo2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { especialidade } from '@/lib/enfermaria/corpo';
import { quando, tituloDoAtendimento, type Compromisso } from '@/lib/enfermaria/regras';
import { temCaderno } from '@/lib/enfermaria/sessoes';
import { SITUACOES, TIPOS_DE_ATENDIMENTO, nomeDaSituacao, profissionaisDe, type Atendimento, type SituacaoDoAtendimento, type SituacaoDoProblema, type TipoDeAtendimento } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { Amostra } from './Boneco';
import { useAbrirJanela, useEnfermaria } from './comum';

export const Erro = ({ texto }: { texto: string }) => texto ? <p className="enf-erro" role="alert">{texto}</p> : null;

interface OpcaoDeEscolha { id: string; nome: string; icone?: ReactNode }

/** Fichas sobre botões de rádio ou caixas nativos; a marca evita que a cor seja a única pista. */
export function Escolha({ legenda, opcoes, marcadas, aoAlternar, varias, semLegenda, figuras }: {
  legenda: string; opcoes: OpcaoDeEscolha[]; marcadas: string[]; aoAlternar: (id: string) => void; varias?: boolean; semLegenda?: boolean;
  /** Casas grandes: a figura em cima do nome, e a marca no canto. */ figuras?: boolean;
}) {
  return <fieldset className="enf-escolha">
    <legend className={semLegenda ? 'sr-only' : undefined}>{legenda}</legend>
    <div className={figuras ? 'ds-fichas enf-figuras' : 'ds-fichas ds-fichas--linha'} data-colunas={figuras ? 3 : undefined}>{opcoes.map(opcao => {
      const marcada = marcadas.includes(opcao.id);
      return <label key={opcao.id} data-marcada={marcada || undefined}>
        <input type={varias ? 'checkbox' : 'radio'} checked={marcada} onChange={() => aoAlternar(opcao.id)} />
        {figuras ? <>{opcao.icone}{marcada && <i aria-hidden="true"><Check size={12} /></i>}</> : marcada ? <Check size={16} aria-hidden="true" /> : opcao.icone}{opcao.nome}
      </label>;
    })}</div>
  </fieldset>;
}

/** Lista vazia: um convite no centro, com o medalhão de latão, a frase e a ação. */
export function Convite({ icone, texto, acao, aoAgir }: { icone: ReactNode; texto: string; acao: string; aoAgir: () => void }) {
  return <div className="ds-convite">
    <span className="ds-convite-medalhao" aria-hidden="true">{icone}</span>
    <p>{texto}</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoAgir}>{acao}</button>
  </div>;
}

/** Uma parte da tela: o título, o que há nela e, no fim, o botão que soma mais um. Vazia, uma frase diz para que serve. */
export function Secao({ titulo, acao, aoAgir, vazio, figura, children }: { titulo: string; acao: string; aoAgir: () => void; /** Quando ainda não há nada. */ vazio?: ReactNode; /** O desenho que acompanha a frase, só quando está vazia. */ figura?: ReactNode; children?: ReactNode }) {
  return <section className="ds-moldura enf-secao">
    <h2 className="ds-titulo-ornado">{titulo}</h2>
    {vazio ? <>{figura && <div className="enf-figura-vazia" aria-hidden="true">{figura}</div>}<p className="enf-nota enf-vazio-curto">{vazio}</p></> : children}
    <button type="button" className="ds-botao enf-somar" data-tipo="secundario" onClick={aoAgir}><Plus size={16} aria-hidden="true" />{acao}</button>
  </section>;
}

/** As situações como opções, cada uma com a forma que tem no corpo. */
export const opcoesDeSituacao = (): OpcaoDeEscolha[] => SITUACOES.map(s => ({ id: s.id, nome: s.nome, icone: s.id === 'resolvido' ? undefined : <Amostra situacao={s.id} /> }));

export function Selo({ situacao }: { situacao: SituacaoDoProblema }) {
  return <span className="enf-selo-situacao">{situacao !== 'resolvido' && <Amostra situacao={situacao} />}{nomeDaSituacao(situacao)}</span>;
}

const ICONES: Record<TipoDeAtendimento, typeof Stethoscope> = {
  consulta: Stethoscope, retorno: Undo2, exame: ClipboardList, sessao: Activity, procedimento: Syringe, pronto_atendimento: Siren,
};
export function IconeDoTipo({ tipo }: { tipo: TipoDeAtendimento }) {
  const Icone = ICONES[tipo];
  return <span className="enf-icone-tipo" aria-hidden="true"><Icone size={18} /></span>;
}

const RESPOSTAS: Partial<Record<SituacaoDoAtendimento, string>> = { aconteceu: 'Fui', nao_fui: 'Não fui', cancelado: 'Cancelada', a_marcar: 'A marcar' };

/** Especialidade, profissional e lugar numa linha. */
export function useDetalhe(a: Atendimento): string {
  const { itens } = useEnfermaria();
  const quem = profissionaisDe(itens).find(p => p.id === a.profissionalId)?.nome;
  const tipo = a.titulo ? TIPOS_DE_ATENDIMENTO[a.tipo] : undefined;
  return [a.exame, tipo, especialidade(a.especialidade)?.nome, quem, a.local].filter(Boolean).join(' · ');
}

/** Uma linha da agenda. Tocar abre o atendimento para editar ou anotar o que foi dito. */
export function ItemDeAtendimento({ atendimento, dia, hora, situacao }: { atendimento: Atendimento; dia?: string; hora?: string; situacao?: SituacaoDoAtendimento }) {
  const abrir = useAbrirJanela(), { hoje } = useEnfermaria(), detalhe = useDetalhe(atendimento);
  const resposta = situacao && RESPOSTAS[situacao];
  return <li><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'atendimento', id: atendimento.id })}>
    <IconeDoTipo tipo={atendimento.tipo} />
    <span><strong>{tituloDoAtendimento(atendimento)}</strong>{dia && <small className="enf-quando">{quando(dia, hoje, hora)}</small>}{detalhe && <small>{detalhe}</small>}</span>
    {resposta && <em>{resposta}</em>}
  </button></li>;
}

/**
 * Passado o dia, a pergunta aparece uma vez. Depois do "Fui" numa consulta ou retorno, a Enfermaria pergunta
 * se há retorno; a resposta cria um retorno a marcar.
 */
export function FoiAoAtendimento({ compromisso, aoIr }: { compromisso: Compromisso; aoIr?: (atendimento: Atendimento, dia: string) => void }) {
  const abrir = useAbrirJanela(), { hoje } = useEnfermaria(), detalhe = useDetalhe(compromisso.atendimento);
  const { atendimento: a, dia, doCiclo } = compromisso;
  const loja = () => useAppStore.getState();
  const pergunta = a.tipo === 'exame' ? 'Fez o exame?' : a.tipo === 'sessao' ? 'Foi à sessão?' : 'Foi à consulta?';
  const fui = () => {
    loja().responderAtendimento(a.id, 'fui', doCiclo ? dia : undefined);
    if (doCiclo ? temCaderno(a) : a.tipo === 'consulta' || a.tipo === 'retorno' || a.dentes?.length) aoIr?.(a, dia);
  };
  return <section className="ds-moldura enf-secao enf-pergunta" aria-label={`${pergunta} ${tituloDoAtendimento(a)}`}>
    <p><strong>{pergunta}</strong> <span>{tituloDoAtendimento(a)}, {quando(dia, hoje, compromisso.hora)}</span>{detalhe && <small>{detalhe}</small>}</p>
    <div className={doCiclo ? 'enf-tres' : 'enf-quatro'}>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={fui}>{a.tipo === 'exame' ? 'Feito' : 'Fui'}</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => loja().responderAtendimento(a.id, 'nao_fui', doCiclo ? dia : undefined)}>Não fui</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => loja().responderAtendimento(a.id, 'cancelado', doCiclo ? dia : undefined)}>Foi cancelada</button>
      {!doCiclo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({ tipo: 'remarcar', id: a.id })}>Remarcar</button>}
    </div>
  </section>;
}

/**
 * Depois do "Fui" numa consulta ou retorno. Fica na página, não numa janela: a celebração de pontos pode abrir por cima
 * e fecharia uma janela.
 */
export function TemRetorno({ atendimento: a, aoSair }: { atendimento: Atendimento; aoSair: () => void }) {
  const abrir = useAbrirJanela();
  return <section className="ds-moldura enf-secao enf-pergunta" aria-label={`Tem retorno? ${tituloDoAtendimento(a)}`}>
    <p><strong>Tem retorno?</strong><small>Se pediram para voltar, deixe o retorno a marcar, com prazo se houver. Ele aparece aqui duas semanas antes.</small></p>
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => {
        aoSair();
        abrir({ tipo: 'atendimento', tipoDeAtendimento: 'retorno', retornoDe: a.id, especialidade: a.especialidade, profissionalId: a.profissionalId, problemaId: a.problemas[0] });
      }}>Deixar a marcar</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoSair}>Não tem</button>
    </div>
  </section>;
}

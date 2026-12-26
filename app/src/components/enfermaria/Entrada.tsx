/** O que as telas da Enfermaria e da Boca têm em comum: o aviso antes do primeiro registro e as perguntas de quem já passou do dia. */
import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dentesPorExtenso, type FeitoNaIda } from '@/lib/enfermaria/dentes';
import { especialidade, nomeDoLocal } from '@/lib/enfermaria/corpo';
import { esperandoResposta, quando, tituloDoAtendimento, type AMarcar } from '@/lib/enfermaria/regras';
import type { Atendimento, Problema } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { FeitosPorDente } from './Dentes';
import { TextoDePrivacidade } from './Formularios';
import { FoiAoAtendimento, IconeDoTipo, Selo, TemRetorno } from './Pecas';
import { enderecoDoProblema, marcarAvisoLido, useAbrirJanela, useAvisoLido, useEnfermaria } from './comum';

/** Nada é gravado antes do sim. Quem já tem dados na conta já disse. */
export function useLiberado(): boolean {
  const { itens, registros } = useEnfermaria(), lido = useAvisoLido();
  return lido || itens.length + registros.length > 0;
}

export function Aviso({ sair }: { sair: string }) {
  return <section className="ds-moldura enf-secao enf-aviso" aria-labelledby="enf-aviso">
    <h2 id="enf-aviso" className="ds-titulo-ornado">Antes de começar</h2>
    <TextoDePrivacidade />
    <p className="enf-nota">Nada é gravado até você concordar. Você pode exportar ou apagar tudo quando quiser, em Privacidade e dados.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={marcarAvisoLido}>Concordo, começar</button>
    <Link className="ds-botao" data-tipo="fantasma" to={sair}>Agora não</Link>
  </section>;
}

/** Depois do "Fui" numa ida que tratava de dentes. O que se responde entra no mapa e não paga: a ida já pagou. */
function FizeramAlgo({ atendimento: a, aoSair }: { atendimento: Atendimento; aoSair: () => void }) {
  const [feitos, setFeitos] = useState<Record<number, FeitoNaIda[]>>({}), dentes = a.dentes ?? [], algum = Object.values(feitos).some(f => f.length);
  const anotar = () => { for (const d of dentes) useAppStore.getState().anotarFeitosDaIda([d], feitos[d] ?? [], a.dia!, a.id); aoSair(); };
  return <section className="ds-moldura enf-secao enf-pergunta" aria-label={`Fizeram algo no ${dentesPorExtenso(dentes)}?`}>
    <p><strong>{dentes.length > 1 ? 'Fizeram algo nestes dentes?' : 'Fizeram algo neste dente?'}</strong><small>Entra no mapa dos dentes, com o dia. Não muda os pontos.</small></p>
    <FeitosPorDente dentes={dentes} feitos={feitos} aoMudar={setFeitos} />
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="primario" disabled={!algum} onClick={anotar}>Anotar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>Nada desta vez</button>
    </div>
  </section>;
}

/** Depois do "Fui" num dia do que se repete: o caminho para anotar enquanto está fresco. Não paga: a ida já pagou. */
function ComoFoi({ atendimento: a, dia, aoSair }: { atendimento: Atendimento; dia: string; aoSair: () => void }) {
  const abrir = useAbrirJanela(), { hoje } = useEnfermaria(), titulo = tituloDoAtendimento(a);
  return <section className="ds-moldura enf-secao enf-pergunta" aria-label={`Quer anotar como foi? ${titulo}`}>
    <p><strong>Quer anotar como foi?</strong><small>{titulo}, {quando(dia, hoje)}: o que ficou e o combinado até a próxima. Não muda os pontos.</small></p>
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { aoSair(); abrir({ tipo: 'sessao', atendimentoId: a.id, dia, diaFixo: true }); }}>Anotar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>Agora não</button>
    </div>
  </section>;
}

/** As perguntas de quem já passou do dia e, logo depois de um "Fui", o que fizeram nos dentes, se tem retorno ou como foi a sessão. */
export function Perguntas({ so }: { /** Só as idas que passam por aqui. */ so?: (atendimento: Atendimento) => boolean }) {
  const estado = useEnfermaria(), [recente, setRecente] = useState<Atendimento | null>(null), [passo, setPasso] = useState<'dentes' | 'retorno'>('retorno'), [sessao, setSessao] = useState<{ atendimento: Atendimento; dia: string } | null>(null);
  const temRetorno = (a: Atendimento) => a.tipo === 'consulta' || a.tipo === 'retorno';
  const aoIr = (a: Atendimento, dia: string) => { if (a.repete) return setSessao({ atendimento: a, dia }); setPasso(a.dentes?.length ? 'dentes' : 'retorno'); setRecente(a); };
  return <>
    {recente && passo === 'dentes' && <FizeramAlgo key={recente.id} atendimento={recente} aoSair={() => temRetorno(recente) ? setPasso('retorno') : setRecente(null)} />}
    {recente && passo === 'retorno' && <TemRetorno atendimento={recente} aoSair={() => setRecente(null)} />}
    {sessao && <ComoFoi atendimento={sessao.atendimento} dia={sessao.dia} aoSair={() => setSessao(null)} />}
    {esperandoResposta(estado, estado.hoje).filter(c => !so || so(c.atendimento)).map(c => <FoiAoAtendimento key={`${c.atendimento.id}:${c.dia}`} compromisso={c} aoIr={aoIr} />)}
  </>;
}

export function ListaAMarcar({ lista }: { lista: AMarcar[] }) {
  const abrir = useAbrirJanela();
  const dispensar = (id: string, titulo: string) => abrir({
    tipo: 'confirmar', titulo: `Dispensar “${titulo}”?`, rotulo: 'Dispensar', cancelar: 'Manter a marcar',
    texto: 'Ele sai da lista para marcar. Não dá para desfazer.',
    aoConfirmar: () => useAppStore.getState().apagarAtendimentoDaEnfermaria(id),
  });
  return <ul className="enf-lista">{lista.map(({ atendimento: a, emDias }) => <li key={a.id} className="enf-linha enf-a-marcar">
    <IconeDoTipo tipo={a.tipo} />
    <span>{tituloDoAtendimento(a)}<small className="enf-quando">{emDias === undefined ? 'Sem prazo' : emDias < 0 ? 'O prazo passou' : emDias === 0 ? 'Prazo hoje' : `Prazo em ${emDias} ${emDias === 1 ? 'dia' : 'dias'}`}</small>{a.especialidade && <small>{especialidade(a.especialidade)?.nome}</small>}</span>
    <button type="button" className="ds-botao enf-curto" data-tipo="secundario" aria-label={`Marcar o dia: ${tituloDoAtendimento(a)}`} onClick={() => abrir({ tipo: 'atendimento', id: a.id })}>Marcar</button>
    <button type="button" className="ds-botao" data-tipo="fantasma" data-icone="" aria-label={`Dispensar: ${tituloDoAtendimento(a)}`} onClick={() => dispensar(a.id, tituloDoAtendimento(a))}><X size={18} aria-hidden="true" /></button>
  </li>)}</ul>;
}

export function LinhaDeProblema({ problema, ida }: { problema: Problema; /** A próxima ida marcada por causa dele. */ ida?: string }) {
  return <li><Link className="enf-item" to={enderecoDoProblema(problema.id)}>
    <span><strong>{problema.nome}</strong><small>{[nomeDoLocal(problema.local), dentesPorExtenso(problema.dentes ?? []), ...problema.afeta.map(nomeDoLocal)].filter(Boolean).join(', ')}</small>{ida && <small className="enf-quando">{ida}</small>}</span>
    <Selo situacao={problema.situacao} />
  </Link></li>;
}

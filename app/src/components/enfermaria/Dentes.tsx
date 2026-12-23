/**
 * Os dentes nas telas da Enfermaria (ADR-027): o mapa com a ficha do escolhido, a folha de um dente, o que se anota nele e o
 * seletor de dentes dos problemas e das idas. Nada aqui paga.
 */
import { CalendarPlus, ChevronDown, ChevronLeft, ChevronRight, Flag, HeartPulse, Pencil, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CampoDeMes } from '@/components/ui/CampoDeMes';
import {
  DENTES, FEITOS_NA_IDA, MOTIVOS, NO_LUGAR, PRESENCAS, QUADRANTES, TRABALHOS, dentesPorExtenso, descricaoDoDente, marcasDosDentes, nomeDoDente, nomeDoTrabalho,
  problemasDoDente, registroDoDente, vizinhosDoDente, type FeitoNaIda, type MarcasDoDente,
} from '@/lib/enfermaria/dentes';
import { APARELHOS, aparelhosEmUso, historiaDoDente, nomeDoAparelho, planosDoDente } from '@/lib/enfermaria/planos';
import { nomeDaSituacao, planoAberto, problemasDe, type Aparelho, type FeitoNoDente, type MotivoDaFalta, type NoLugarDoDente, type PresencaDoDente, type TrabalhoNoDente } from '@/lib/enfermaria/tipos';
import { PRIORIDADE } from '@/lib/enfermaria/regras';
import { useAppStore } from '@/stores/appStore';
import { AmostraDoAparelho, Arcadas, DenteDeAmostra } from './Arcadas';
import { Amostra } from './Boneco';
import { enderecoDoProblema, useAbrirJanela, useEnfermaria } from './comum';
import { Escolha, Selo } from './Pecas';
import { LinhaDoPlano } from './Planos';

const data = (dia: string) => dia ? dia.split('-').reverse().join('/') : 'Sem data';
const BOCA = { parte: 'boca-dentes' } as const;

/** Só os sinais que estão no mapa: uma boca sem nada anotado não precisa de legenda. */
function Legenda({ marcas, aparelhos }: { marcas: ReadonlyMap<number, MarcasDoDente>; aparelhos: readonly Aparelho[] }) {
  const todas = [...marcas.values()];
  const itens = [
    ...PRIORIDADE.filter(s => todas.some(m => m.situacao === s)).map(s => ({ id: s, nome: nomeDaSituacao(s), sinal: <Amostra situacao={s} /> })),
    ...PRESENCAS.filter(p => todas.some(m => m.presenca === p.id && !m.noLugar)).map(p => ({ id: p.id, nome: p.nome, sinal: <DenteDeAmostra presenca={p.id} /> })),
    ...NO_LUGAR.filter(n => todas.some(m => m.noLugar === n.id)).map(n => ({ id: n.id, nome: n.nome, sinal: <DenteDeAmostra presenca="ausente" noLugar={n.id} /> })),
    ...TRABALHOS.filter(t => todas.some(m => m.feitos.includes(t.id))).map(t => ({ id: t.id, nome: t.nome, sinal: <DenteDeAmostra feito={t.id} /> })),
    ...(todas.some(m => m.planos) ? [{ id: 'plano', nome: 'Plano', sinal: <DenteDeAmostra plano /> }] : []),
    ...APARELHOS.filter(t => aparelhos.some(a => a.aparelho === t.id)).map(t => ({ id: `aparelho-${t.id}`, nome: nomeDoAparelho({ aparelho: t.id }), sinal: <AmostraDoAparelho tipo={t.id} /> })),
  ];
  return itens.length ? <ul className="boca-legenda" aria-label="O que cada sinal quer dizer">{itens.map(i => <li key={i.id}>{i.sinal}{i.nome}</li>)}</ul> : null;
}

export function MapaDosDentes() {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela(), marcas = useMemo(() => marcasDosDentes(itens), [itens]), aparelhos = useMemo(() => aparelhosEmUso(itens), [itens]);
  const [escolhido, setEscolhido] = useState<number | null>(null), vizinhos = escolhido ? vizinhosDoDente(escolhido) : {};
  const escolhidos = useMemo(() => escolhido ? [escolhido] : [], [escolhido]);
  return <section className="ds-moldura enf-secao boca-mapa" aria-labelledby="boca-mapa">
    <h2 id="boca-mapa" className="ds-titulo-ornado">Seus dentes</h2>
    <Arcadas marcas={marcas} aparelhos={aparelhos} escolhidos={escolhidos} aoTocar={setEscolhido} />
    <div className="boca-ficha" aria-live="polite" data-vazia={!escolhido || undefined}>
      {escolhido ? <>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone="" disabled={!vizinhos.antes} aria-label="Dente ao lado, à esquerda na tela" onClick={() => setEscolhido(vizinhos.antes!)}><ChevronLeft size={20} aria-hidden="true" /></button>
        <p><DenteDeAmostra presenca={marcas.get(escolhido)!.presenca} noLugar={marcas.get(escolhido)!.noLugar} feito={marcas.get(escolhido)!.feitos[0]} plano={marcas.get(escolhido)!.planos > 0} tamanho={40} /><strong>{nomeDoDente(escolhido)}</strong><small>{escolhido} · {descricaoDoDente(marcas.get(escolhido)!)}</small></p>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone="" disabled={!vizinhos.depois} aria-label="Dente ao lado, à direita na tela" onClick={() => setEscolhido(vizinhos.depois!)}><ChevronRight size={20} aria-hidden="true" /></button>
        <button type="button" className="ds-botao boca-abrir" data-tipo="primario" onClick={() => abrir({ tipo: 'dente', numero: escolhido })}>Abrir este dente</button>
      </> : <><DenteDeAmostra tamanho={40} /><p>Toque num dente para ver ou anotar.</p></>}
    </div>
    <Legenda marcas={marcas} aparelhos={aparelhos} />
    <details className="boca-lista"><summary>Ver em lista</summary>
      {QUADRANTES.map(q => <section key={q.id} aria-labelledby={`boca-q${q.id}`}><h3 id={`boca-q${q.id}`}>{q.nome}</h3>
        <ul className="enf-lista">{DENTES.filter(d => d.arcada === q.arcada && d.lado === q.lado).map(d => <li key={d.numero}>
          <button type="button" className="enf-item" onClick={() => abrir({ tipo: 'dente', numero: d.numero })}><span>{d.nome}<small>{d.numero} · {descricaoDoDente(marcas.get(d.numero)!)}</small></span></button>
        </li>)}</ul></section>)}
    </details>
  </section>;
}

/** A folha de um dente: o que há nele, a história e o que dá para fazer. */
export function FolhaDoDente({ numero }: { numero: number }) {
  const estado = useEnfermaria(), abrir = useAbrirJanela(), marcas = marcasDosDentes(estado.itens).get(numero);
  if (!marcas) return null;
  const registro = registroDoDente(estado.itens, numero), linha = historiaDoDente(estado, numero), planos = planosDoDente(estado.itens, numero).filter(planoAberto), aqui = problemasDoDente(problemasDe(estado.itens), numero).filter(p => p.situacao !== 'resolvido');
  return <div className="enf-form">
    <div className="boca-estado">
      <DenteDeAmostra presenca={marcas.presenca} noLugar={marcas.noLugar} feito={marcas.feitos[0]} tamanho={52} />
      <p><strong>{descricaoDoDente({ ...marcas, situacao: undefined, planos: 0 })}</strong><small>Dente {numero}</small></p>
      <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => abrir({ tipo: 'dente-editar', numero })}><Pencil size={16} aria-hidden="true" />{registro ? 'Mudar' : 'Anotar'}</button>
    </div>
    {registro?.nota && <p className="enf-texto-livre">{registro.nota}</p>}
    {aqui.length > 0 && <ul className="enf-lista">{aqui.map(p => <li key={p.id}><Link className="enf-item" to={enderecoDoProblema(p.id)}><span><strong>{p.nome}</strong></span><Selo situacao={p.situacao} /></Link></li>)}</ul>}
    {planos.length > 0 && <ul className="enf-lista">{planos.map(p => <LinhaDoPlano key={p.id} plano={p} />)}</ul>}
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'problema', local: BOCA, dentes: [numero], especialidade: 'odontologia' })}><HeartPulse size={18} aria-hidden="true" />Problema</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'atendimento', especialidade: 'odontologia', dentes: [numero], problemaId: aqui.length === 1 ? aqui[0].id : undefined })}><CalendarPlus size={18} aria-hidden="true" />Dentista</button>
    </div>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'plano-editar', dentes: [numero] })}><Flag size={18} aria-hidden="true" />Planejar algo</button>
    {linha.length > 0 && <section aria-labelledby="boca-historia"><h3 id="boca-historia">História deste dente</h3>
      <ol className="enf-linha-do-tempo">{linha.map((ponto, i) => <li key={i}><small>{data(ponto.dia)}</small>
        {ponto.abre && ponto.abre.tipo !== 'problema' ? <button type="button" className="ds-elo" onClick={() => abrir({ tipo: ponto.abre!.tipo as 'atendimento' | 'plano', id: ponto.abre!.id })}>{ponto.texto}</button>
          : ponto.abre ? <Link className="ds-elo" to={enderecoDoProblema(ponto.abre.id)}>{ponto.texto}</Link> : <span>{ponto.texto}</span>}
      </li>)}</ol></section>}
  </div>;
}

/** O que há de diferente no dente e o que já foi feito nele. Só registro. */
export function FormDoDente({ numero, aoSalvar }: { numero: number; aoSalvar: () => void }) {
  const { itens, hoje } = useEnfermaria(), [antigo] = useState(() => registroDoDente(itens, numero));
  const [presenca, setPresenca] = useState<PresencaDoDente | undefined>(antigo?.presenca), [noLugar, setNoLugar] = useState<NoLugarDoDente | undefined>(antigo?.noLugar);
  const [motivo, setMotivo] = useState<MotivoDaFalta | undefined>(antigo?.motivo), [desde, setDesde] = useState(antigo?.desde ?? ''), [feitos, setFeitos] = useState<FeitoNoDente[]>(antigo?.feitos ?? []), [nota, setNota] = useState(antigo?.nota ?? '');
  const ausente = presenca === 'ausente', mes = (valor?: string) => valor && valor.length >= 7 ? valor.slice(0, 7) : '';
  const salvar = () => { useAppStore.getState().guardarDente(numero, { presenca, noLugar, motivo, desde: desde || undefined, feitos, nota }); aoSalvar(); };
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <Escolha legenda="Como está" marcadas={[presenca ?? 'tenho']} aoAlternar={id => setPresenca(id === 'tenho' ? undefined : id as PresencaDoDente)}
      opcoes={[{ id: 'tenho', nome: 'Tenho', icone: <DenteDeAmostra tamanho={22} /> }, ...PRESENCAS.map(p => ({ id: p.id, nome: p.nome, icone: <DenteDeAmostra presenca={p.id} tamanho={22} /> }))]} />
    {presenca && <p className="enf-nota">{PRESENCAS.find(p => p.id === presenca)!.explica}</p>}
    {ausente && <>
      <Escolha legenda="O que está no lugar" marcadas={[noLugar ?? 'nada']} aoAlternar={id => setNoLugar(id === 'nada' ? undefined : id as NoLugarDoDente)} opcoes={[{ id: 'nada', nome: 'Nada' }, ...NO_LUGAR]} />
      <Escolha legenda="O que houve (se quiser)" varias marcadas={motivo ? [motivo] : []} aoAlternar={id => setMotivo(motivo === id ? undefined : id as MotivoDaFalta)} opcoes={[...MOTIVOS]} />
      {motivo !== 'nunca' && <label className="ds-campo"><span>Desde quando (se lembrar)</span><CampoDeMes rotulo="Desde quando (se lembrar)" max={hoje.slice(0, 7)} value={mes(desde)} onChange={setDesde} /></label>}
    </>}
    {!ausente && <>
      <fieldset className="enf-escolha"><legend>O que já foi feito nele</legend>
        <div className="ds-fichas ds-fichas--linha">{TRABALHOS.map(t => <button key={t.id} type="button" aria-label={`Somar ${t.nome.toLowerCase()}`} onClick={() => setFeitos([...feitos, { tipo: t.id as TrabalhoNoDente }])}><DenteDeAmostra feito={t.id} tamanho={22} />{t.nome}</button>)}</div>
      </fieldset>
      {feitos.length > 0 && <ul className="boca-feitos">{feitos.map((f, i) => <li key={i}>
        <label className="ds-campo"><span>{nomeDoTrabalho(f.tipo)}: quando (se lembrar)</span><CampoDeMes rotulo={`${nomeDoTrabalho(f.tipo)}: quando`} max={hoje.slice(0, 7)} value={mes(f.desde)} onChange={valor => setFeitos(feitos.map((x, j) => j === i ? { ...x, desde: valor || undefined } : x))} /></label>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone="" aria-label={`Tirar ${nomeDoTrabalho(f.tipo).toLowerCase()}`} onClick={() => setFeitos(feitos.filter((_, j) => j !== i))}><X size={18} aria-hidden="true" /></button>
      </li>)}</ul>}
    </>}
    <label className="ds-campo"><span>Anotação (opcional)</span><textarea rows={2} maxLength={1000} value={nota} placeholder="Ex.: sensível ao gelado" onChange={e => setNota(e.target.value)} /></label>
    <p className="enf-nota" data-pontos>Fica só de registro: não vale pontos.</p>
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
  </form>;
}

const SEM_NADA: ReadonlyMap<number, MarcasDoDente> = new Map();
/** Escolher dentes no mapa, para um problema ou uma ida. Vazio quer dizer a boca toda. */
export function EscolherDentes({ dentes, aoMudar, vazio = 'Em qual dente? (opcional)' }: { dentes: readonly number[]; aoMudar: (dentes: number[]) => void; vazio?: string }) {
  const alternar = (numero: number) => aoMudar(dentes.includes(numero) ? dentes.filter(d => d !== numero) : DENTES.map(d => d.numero).filter(d => d === numero || dentes.includes(d)));
  return <details className="boca-escolher"><summary><DenteDeAmostra tamanho={28} /><span>{dentes.length ? `No ${dentesPorExtenso(dentes)}`.replace('No dentes', 'Nos dentes') : vazio}</span><ChevronDown size={18} aria-hidden="true" /></summary>
    <Arcadas marcas={SEM_NADA} escolhidos={dentes} aoTocar={alternar} />
    <fieldset className="enf-escolha boca-numeros"><legend>Pelo número</legend>{QUADRANTES.map(q => <div key={q.id} role="group" aria-label={q.nome}><small>{q.nome}</small>
      <div>{DENTES.filter(d => d.arcada === q.arcada && d.lado === q.lado).map(d => <button key={d.numero} type="button" aria-pressed={dentes.includes(d.numero)} aria-label={`${d.nome}, ${d.numero}`} onClick={() => alternar(d.numero)}>{d.numero}</button>)}</div></div>)}</fieldset>
  </details>;
}

/** O que fizeram em cada dente: numa mesma ida, um pode ser restaurado e outro, extraído. */
export function FeitosPorDente({ dentes, feitos, aoMudar }: { dentes: readonly number[]; feitos: Record<number, FeitoNaIda[]>; aoMudar: (feitos: Record<number, FeitoNaIda[]>) => void }) {
  return <>{dentes.map(d => { const aqui = feitos[d] ?? []; return <Escolha key={d} legenda={`O que fizeram no ${dentesPorExtenso([d])}`} varias marcadas={aqui} opcoes={[...FEITOS_NA_IDA]}
    aoAlternar={id => aoMudar({ ...feitos, [d]: aqui.includes(id as FeitoNaIda) ? aqui.filter(f => f !== id) : [...aqui, id as FeitoNaIda] })} />; })}</>;
}

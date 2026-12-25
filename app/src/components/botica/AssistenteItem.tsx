import { useState, type FormEvent } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { ArrowLeft, ArrowRight, Check, Palette, Plus } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { RoloDeHora } from '@/components/botica/RoloDeHora';
import { RecurrenceEditor, resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { PilulaIcone } from '@/components/botica/PilulaIcone';
import { CampoConcentracao } from '@/components/botica/CampoConcentracao';
import { CampoDaMesa } from '@/components/botica/CampoDaMesa';
import { SugestoesDeRemedio } from '@/components/botica/SugestoesDeRemedio';
import { compostosEscolhidos } from '@/lib/botica/medicamentos';
import { CORES, FORMATOS_COMPRIMIDO, aparenciaDe, corPorId, ehCorLivre, type AparenciaBotica } from '@/lib/botica/aparencia';
import {
  CATEGORIAS, FORMAS, LIMITES, ORDEM_DAS_FORMAS, descreverCompostos, duracaoEmDias, fimPorDuracao, formaDe, quantidadeDoTratamento, textoDasDoses, totalDeDoses, unidadeDe, validarItem,
  type CategoriaBotica, type FormaBotica,
} from '@/lib/botica/itens';
import { FASES_MAX, planoDaDose } from '@/lib/botica/fases';
import { ETAPAS, INTERVALOS, aceitaPausa, agendaDe, comHorarios, entradaDe, etapasDe, faseNova, fimDe, fimVemDasFases, horariosACada, iniciosDasFases, intervaloDosHorarios, mudarHora, validarEtapa, type EtapaId, type Rascunho } from '@/lib/botica/assistente';

const num = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const dataBr = (iso: string) => iso.split('-').reverse().join('/');

interface Props {
  rascunho: Rascunho;
  /** Cadastro novo ou edição de um item que já existe (muda o texto e trava "quando necessário"). */
  editando: boolean;
  aoMudar: (patch: Partial<Rascunho>) => void;
  /** Chamado na última tela. Devolve o texto do erro, ou nada quando salvou. */
  aoSalvar: () => string | void;
  aoCancelar: () => void;
}

const PAUSAS_PRONTAS = [['21', '7'], ['24', '4']] as const;

/** Dias seguidos com e dias seguidos sem, para o que vem em cartela ou em séries. Os números são os da receita; o app não sugere. */
function CampoDaPausa({ rascunho: r, aoMudar }: { rascunho: Rascunho; aoMudar: Props['aoMudar'] }) {
  const { pausa } = r;
  const muda = (parte: Partial<NonNullable<Rascunho['pausa']>>) => aoMudar({ pausa: { com: '21', sem: '7', desde: '', ...pausa, ...parte } });
  return <fieldset className="botica-pausa">
    <legend className="botica-sr">Dias de pausa</legend>
    <label className="botica-check"><input type="checkbox" checked={pausa !== null} onChange={event => event.target.checked ? muda({}) : aoMudar({ pausa: null })} /> Com dias de pausa (ex.: 21 dias sim, 7 não)</label>
    {pausa && <>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Pausas prontas">{PAUSAS_PRONTAS.map(([com, sem]) =>
        <button key={com} type="button" aria-pressed={pausa.com === com && pausa.sem === sem} onClick={() => muda({ com, sem })}>{com} sim, {sem} não</button>)}</div>
      <div className="botica-form-duas">
        <label className="ds-campo"><span>Dias seguidos com</span><input type="number" inputMode="numeric" required min={1} max={365} value={pausa.com} onChange={event => muda({ com: event.target.value })} /></label>
        <label className="ds-campo"><span>Dias seguidos sem</span><input type="number" inputMode="numeric" required min={1} max={365} value={pausa.sem} onChange={event => muda({ sem: event.target.value })} /></label>
        <label className="ds-campo"><span>Primeiro dia da cartela atual</span><CampoDeData rotulo="Primeiro dia da cartela atual" required value={pausa.desde || r.inicio} onChange={desde => muda({ desde: desde === r.inicio ? '' : desde })} /></label>
      </div>
      <small className="botica-limites">A conta segue sozinha a partir desse dia. Nos dias de pausa não há dose, nem aviso, nem dose esquecida.</small>
    </>}
  </fieldset>;
}

/** O tratamento do rascunho, quando já dá para montar um; serve ao plano e ao total. */
const itemDoRascunho = (r: Rascunho) => { let n = 0; try { return validarItem({ ...entradaDe(r), nome: 'x', compostos: [], mesa: undefined, instrucoes: undefined, avisoDias: undefined }, () => String(n++)); } catch { return null; } };
const totalFalado = (r: Rascunho) => { const item = itemDoRascunho(r), total = item && quantidadeDoTratamento(item); return total ? `Ao todo: ${num(total)} ${unidadeDe(r.forma, total)}.` : ''; };

/** Dose que muda por fase (desmame ou aumento). Doses e dias vêm em branco: são os da receita, o app não sugere. */
function CampoDoDesmame({ rascunho: r, aoMudar }: { rascunho: Rascunho; aoMudar: Props['aoMudar'] }) {
  const { desmame } = r, unidade = formaDe(r.forma).plural, inicios = iniciosDasFases(r), fim = fimVemDasFases(r) ? fimDe(r) : '', total = desmame ? totalFalado(r) : '';
  const fase = (i: number, parte: Partial<{ dias: string; doses: string[] }>) => desmame && aoMudar({ desmame: { ...desmame, depois: desmame.depois.map((f, k) => k === i ? { ...f, ...parte } : f) } });
  return <fieldset className="botica-pausa">
    <legend className="botica-sr">Mudança de dose</legend>
    <label className="botica-check"><input type="checkbox" checked={desmame !== null} onChange={event => aoMudar({ desmame: event.target.checked ? { dias: '', depois: [faseNova(r)] } : null })} /> A dose muda com o tempo (desmame ou aumento)</label>
    {desmame && <>
      <label className="ds-campo"><span>Dias na dose acima</span><input type="number" inputMode="numeric" required min={1} max={365} value={desmame.dias} onChange={event => aoMudar({ desmame: { ...desmame, dias: event.target.value } })} /></label>
      <ol className="botica-fases">{desmame.depois.map((f, i) => {
        const ultima = i === desmame.depois.length - 1, nome = `${i + 2}ª dose`;
        return <li key={i}>
          <strong>{nome}{inicios[i] ? `, a partir de ${dataBr(inicios[i]!)}` : ''}</strong>
          <div className="botica-form-duas">
            {r.horarios.map((h, j) => <label key={h.id ?? j} className="ds-campo"><span>{r.horarios.length > 1 ? `Às ${h.hora} (${unidade})` : `Dose (${unidade})`}</span>
              <input inputMode="decimal" required aria-label={`${nome}, ${h.hora}`} value={f.doses[j] ?? ''} onChange={event => fase(i, { doses: r.horarios.map((_, k) => k === j ? event.target.value : f.doses[k] ?? '') })} /></label>)}
            <label className="ds-campo"><span>{ultima ? 'Dias (vazio: sem fim)' : 'Dias'}</span><input type="number" inputMode="numeric" required={!ultima} min={1} max={365} aria-label={`Dias na ${nome}`} value={f.dias} onChange={event => fase(i, { dias: event.target.value })} /></label>
          </div>
          {desmame.depois.length > 1 && <button type="button" className="ds-elo" aria-label={`Remover a ${nome}`} onClick={() => aoMudar({ desmame: { ...desmame, depois: desmame.depois.filter((_, k) => k !== i) } })}>Remover</button>}
        </li>;
      })}</ol>
      {desmame.depois.length < FASES_MAX && <button type="button" className="ds-elo" onClick={() => aoMudar({ desmame: { ...desmame, depois: [...desmame.depois, faseNova(r)] } })}><Plus size={16} aria-hidden="true" />Outra mudança</button>}
      <small className="botica-limites" role="status">{[fim && `Termina em ${dataBr(fim)}.`, total, 'Copie as doses e os dias da receita.'].filter(Boolean).join(' ')}</small>
    </>}
  </fieldset>;
}

/** Cadastro por telas, uma decisão de cada vez, no estilo dos apps de saúde: tipo, nome, aparência, frequência, horários, estoque e revisão. */
export function AssistenteItem({ rascunho: r, editando, aoMudar, aoSalvar, aoCancelar }: Props) {
  const [etapaId, setEtapaId] = useState<EtapaId>('tipo');
  const [erro, setErro] = useState('');
  /** As sugestões aparecem enquanto a pessoa escreve o nome e somem depois da escolha. */
  const [digitando, setDigitando] = useState(false);
  // Item novo começa no cadastro rápido (tipo, nome e horário); "Personalizar tudo" abre as outras telas.
  const [rapido, setRapido] = useState(!editando);
  const etapas = etapasDe(r, rapido);
  const indice = Math.max(0, etapas.findIndex(e => e.id === etapaId));
  const etapa = etapas[indice];
  const ultima = indice === etapas.length - 1;
  const forma = formaDe(r.forma);
  const ir = (id: EtapaId) => { setErro(''); setEtapaId(id); };
  const avancar = () => {
    const problema = validarEtapa(etapa.id, r);
    if (problema) { setErro(problema); return; }
    if (ultima) { const falha = aoSalvar(); if (falha) setErro(falha); return; }
    ir(etapas[indice + 1].id);
  };
  const voltar = () => { if (indice > 0) ir(etapas[indice - 1].id); };
  const enviar = (event: FormEvent) => { event.preventDefault(); avancar(); };
  const muda = (parte: Partial<AparenciaBotica>) => {
    const atual = aparenciaDe(r.forma, r.aparencia);
    aoMudar({ aparencia: { cor: atual.cor, cor2: atual.cor2, ...(atual.formato ? { formato: atual.formato } : {}), ...parte } });
  };

  /** Os tipos em grupos que a pessoa reconhece: o que se engole, o que é líquido ou jato, o que vai na pele e o resto. */
  const GRUPOS: ReadonlyArray<{ titulo: string; formas: ReadonlyArray<FormaBotica> }> = [
    { titulo: 'Para engolir', formas: ['comprimido', 'capsula', 'capsula_gel', 'goma', 'po'] },
    { titulo: 'Líquidos e jatos', formas: ['liquido', 'gotas', 'spray'] },
    { titulo: 'Para a pele', formas: ['creme', 'gel', 'locao', 'pomada', 'topico', 'espuma'] },
    { titulo: 'Outros', formas: ['inalador', 'adesivo', 'injecao', 'supositorio', 'aparelho', 'outro'] },
  ];
  const legado = FORMAS.filter(f => f.legado && f.valor === r.forma).map(f => f.valor);
  const telaTipo = <div role="radiogroup" aria-label="Tipo do item" className="bot-grupos">
    {GRUPOS.map(grupo => {
      const formas = grupo.titulo === 'Outros' ? [...grupo.formas, ...legado] : grupo.formas;
      return <section key={grupo.titulo} className="bot-grupo" aria-label={grupo.titulo}>
        <h4 className="bot-grupo-titulo">{grupo.titulo}</h4>
        <div className="botica-tipos ds-fichas" data-colunas="3">
          {formas.filter(valor => ORDEM_DAS_FORMAS.includes(valor) || legado.includes(valor)).map(valor => {
            const f = formaDe(valor);
            return <button key={valor} type="button" role="radio" aria-checked={r.forma === valor} className="botica-tipo"
              onClick={() => aoMudar({ forma: valor as FormaBotica, ...(r.forma === valor ? {} : { aparencia: null }) })}>
              <span className="bot-tipo-frasco"><PilulaIcone forma={valor} tamanho={54} /></span>
              <span className="bot-tipo-nome">{f.rotulo}</span>
              {r.forma === valor && <Check size={14} className="bot-tipo-marca" aria-hidden="true" />}
            </button>;
          })}
        </div>
      </section>;
    })}
  </div>;

  const telaNome = <>
    <label className="ds-campo"><span>Nome (como você chama)</span><input autoFocus required maxLength={LIMITES.nomeMax} value={r.nome} onChange={event => { setDigitando(true); aoMudar({ nome: event.target.value }); }} /></label>
    {digitando && <SugestoesDeRemedio digitado={r.nome} aoEscolher={remedio => { setDigitando(false); aoMudar({ nome: remedio.nome.slice(0, LIMITES.nomeMax), compostos: compostosEscolhidos(remedio, r.compostos) }); }} />}
    <div role="radiogroup" aria-label="Categoria" className="ds-fichas ds-fichas--linha">
      {CATEGORIAS.map(c => <button key={c.valor} type="button" role="radio" aria-checked={r.categoria === c.valor} onClick={() => aoMudar({ categoria: c.valor as CategoriaBotica })}>{c.rotulo}</button>)}
    </div>
    <fieldset className="botica-compostos"><legend>Composto ou droga (opcional)</legend>
      {r.compostos.map((c, index) => <div key={index} className="botica-composto">
        <input aria-label={`Composto ${index + 1}`} placeholder="Ex.: Paracetamol" maxLength={LIMITES.nomeMax} value={c.nome} onChange={event => aoMudar({ compostos: r.compostos.map((x, i) => i === index ? { ...x, nome: event.target.value } : x) })} />
        <CampoConcentracao rotulo={`Concentração do composto ${index + 1}`} valor={c.concentracao} aoMudar={concentracao => aoMudar({ compostos: r.compostos.map((x, i) => i === index ? { ...x, concentracao } : x) })} />
        {r.compostos.length > 1 && <button type="button" className="ds-elo" aria-label={`Remover composto ${index + 1}`} onClick={() => aoMudar({ compostos: r.compostos.filter((_, i) => i !== index) })}>Remover</button>}
      </div>)}
      {r.compostos.length < LIMITES.compostosMax && <button type="button" className="ds-elo" onClick={() => aoMudar({ compostos: [...r.compostos, { nome: '', concentracao: '' }] })}><Plus size={16} aria-hidden="true" />Adicionar composto</button>}
    </fieldset>
  </>;

  const atual = aparenciaDe(r.forma, r.aparencia);
  const cores = (rotulo: string, valor: string, aoEscolher: (id: string) => void) => <div role="radiogroup" aria-label={rotulo} className="botica-cores">
    {CORES.map(cor => <button key={cor.id} type="button" role="radio" aria-checked={valor === cor.id} aria-label={cor.rotulo} title={cor.rotulo} className="botica-cor" style={{ background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${cor.hex} 55%, white), ${cor.hex} 70%)` }} onClick={() => aoEscolher(cor.id)} />)}
    {/* Cor livre: o seletor do aparelho escolhe qualquer tom, e o hex fica guardado no item. */}
    <label className="botica-cor botica-cor-livre" data-escolhida={ehCorLivre(valor) || undefined} title="Escolher outra cor" style={ehCorLivre(valor) ? { background: valor } : undefined}>
      <input type="color" aria-label={`${rotulo}: cor livre`} value={ehCorLivre(valor) ? valor : '#c9a24a'} onChange={event => aoEscolher(event.target.value)} />
      <Palette size={18} aria-hidden="true" />
    </label>
  </div>;
  const telaAparencia = <fieldset className="botica-aparencia">
    <legend className="botica-sr">Aparência</legend>
    <div className="botica-aparencia-topo"><span className="bot-frasco bot-frasco-grande"><PilulaIcone forma={r.forma} aparencia={r.aparencia} nome={r.nome} tamanho={84} rotulo="Prévia do ícone" /></span>
      {r.aparencia && <button type="button" className="ds-elo" onClick={() => aoMudar({ aparencia: null })}>Voltar ao padrão</button>}</div>
    {r.forma === 'comprimido' && <><small>Formato</small><div role="radiogroup" aria-label="Formato do comprimido" className="ds-fichas ds-fichas--linha">
      {FORMATOS_COMPRIMIDO.map(f => <button key={f.id} type="button" role="radio" aria-checked={atual.formato === f.id} onClick={() => muda({ formato: f.id })}>{f.rotulo}</button>)}
    </div></>}
    <small>Cor</small>{cores('Cor principal', atual.cor, id => muda({ cor: id }))}
    <small>{r.forma === 'capsula' ? 'Outra metade' : 'Detalhe (tampa, miolo)'}</small>{cores('Segunda cor', atual.cor2, id => muda({ cor2: id }))}
  </fieldset>;

  const fim = fimDe(r);
  const totalFim = fim ? totalDeDoses({ horarios: r.horarios.map(h => ({ id: '', hora: h.hora, dose: 0 })), recurrenceType: r.agenda.type, recurrenceConfig: agendaDe(r).config, inicio: r.inicio, fim, necessario: false }) : null;
  const diasFim = fim ? duracaoEmDias(r.inicio, fim) : null;
  const telaFrequencia = <>
    <label className="botica-check"><input type="checkbox" checked={r.necessario} disabled={editando} onChange={event => aoMudar({ necessario: event.target.checked })} /> Só quando necessário</label>
    {editando && <small className="botica-limites">Para trocar entre agenda e "quando necessário", crie outro item.</small>}
    {!r.necessario && <>
      <RecurrenceEditor value={r.agenda} onChange={agenda => aoMudar({ agenda })} semHorario referenceDate={new Date(`${r.inicio}T12:00:00`)} />
      {aceitaPausa(r) && <CampoDaPausa rascunho={r} aoMudar={aoMudar} />}
      <div className="botica-form-duas">
        <label className="ds-campo"><span>Início</span><CampoDeData rotulo="Início" required value={r.inicio} onChange={inicio => {
          const dias = Number(r.duracao);
          // Com duração definida, mudar o início leva a data final junto.
          aoMudar({ inicio, ...(r.duracao && fimPorDuracao(inicio, dias) ? { fim: fimPorDuracao(inicio, dias)! } : {}) });
        }} /></label>
        {!fimVemDasFases(r) && <><label className="ds-campo"><span>Duração (dias, opcional)</span><input type="number" inputMode="numeric" min={1} max={366} placeholder="ex.: 10" value={r.duracao} onChange={event => {
          const valor = event.target.value, fim = valor ? fimPorDuracao(r.inicio, Number(valor)) : '';
          aoMudar({ duracao: valor, fim: fim ?? r.fim });
        }} /></label>
        <label className="ds-campo"><span>Termina em</span><CampoDeData rotulo="Termina em" value={r.fim} min={r.inicio} onChange={fim => {
          aoMudar({ fim, duracao: fim ? String(duracaoEmDias(r.inicio, fim) ?? '') : '' });
        }} /></label></>}
      </div>
      {fim && <p className="botica-resumo-fim" role="status">{diasFim ? `Termina em ${dataBr(fim)}${fimVemDasFases(r) ? ', pelos dias de cada dose' : ''}: ${diasFim} ${diasFim === 1 ? 'dia' : 'dias'}${totalFim !== null ? `, ${totalFim} ${totalFim === 1 ? 'dose' : 'doses'} no total` : ''}.` : 'A data final vem antes do início.'}</p>}
    </>}
    {r.necessario && <p className="botica-limites">O item fica na lista para você registrar "Usei agora" quando precisar. Sem horário, sem ciclo e sem pontos.</p>}
  </>;

  const intervalo = intervaloDosHorarios(r.horarios);
  const telaHorarios = <fieldset className="botica-horarios"><legend>Horários e dose ({forma.plural})</legend>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Preencher os horários">{INTERVALOS.map(cada =>
      <button key={cada} type="button" aria-pressed={intervalo === cada} onClick={() => aoMudar(comHorarios(r, horariosACada(r.horarios, cada)))}>{cada === 24 ? '1 vez ao dia' : `${cada} em ${cada} h`}</button>)}</div>
    {intervalo !== null && intervalo < 24 && <small className="botica-limites" role="status"><strong>{r.horarios.map(h => h.hora).join(' · ')}</strong>. Mude a primeira hora e as outras acompanham.</small>}
    {r.horarios.map((h, index) => <div key={h.id ?? index} className="botica-horario">
      <RoloDeHora rotulo={`Horário ${index + 1}`} value={h.hora} onChange={hora => aoMudar({ horarios: mudarHora(r.horarios, index, hora) })} />
      <input inputMode="decimal" aria-label={`Dose do horário ${index + 1}`} required value={h.dose} onChange={event => aoMudar({ horarios: r.horarios.map((x, i) => i === index ? { ...x, dose: event.target.value } : x) })} />
      {r.horarios.length > 1 && <button type="button" className="ds-elo" aria-label={`Remover horário ${index + 1}`} onClick={() => aoMudar(comHorarios(r, r.horarios.filter((_, i) => i !== index)))}>Remover</button>}
    </div>)}
    {r.horarios.length < LIMITES.horariosMax && <button type="button" className="ds-elo" onClick={() => aoMudar(comHorarios(r, [...r.horarios, { hora: '12:00', dose: r.horarios[0]?.dose ?? '1' }]))}><Plus size={16} aria-hidden="true" />Outro horário</button>}
    <CampoDoDesmame rascunho={r} aoMudar={aoMudar} />
  </fieldset>;

  const telaEstoque = <>
    {forma.contavel
      ? <label className="ds-campo"><span>Doses restantes ({forma.plural}, opcional)</span><input inputMode="decimal" placeholder="Quanto você tem agora" value={r.estoque} onChange={event => aoMudar({ estoque: event.target.value })} /></label>
      : <p className="botica-limites">Este tipo não se conta em unidades. Depois de usar, anote quando abrir e quando acabar cada frasco: o app aprende quanto dura e avisa antes.</p>}
    <label className="botica-check"><input type="checkbox" checked={r.lembrar} onChange={event => aoMudar({ lembrar: event.target.checked })} /> Lembrete de reabastecimento</label>
    {r.lembrar && <label className="ds-campo"><span>Avisar quando durar menos de (dias)</span><input type="number" min={LIMITES.avisoMinDias} max={LIMITES.avisoMaxDias} value={r.avisoDias} onChange={event => aoMudar({ avisoDias: event.target.value })} /></label>}
    <label className="ds-campo"><span>Validade da embalagem (opcional)</span><CampoDeData rotulo="Validade da embalagem" value={r.validade} onChange={validade => aoMudar({ validade })} /></label>
    <label className="ds-campo"><span>Instruções curtas (opcional)</span><input maxLength={LIMITES.textoMax} value={r.instrucoes} onChange={event => aoMudar({ instrucoes: event.target.value })} /></label>
    {(r.categoria === 'suplemento' || r.mesa) && <CampoDaMesa valor={r.mesa} aoMudar={mesa => aoMudar({ mesa })} />}
  </>;

  const montado = r.desmame && !r.necessario ? itemDoRascunho(r) : null, plano = montado && planoDaDose(montado);
  const linhas: { id: EtapaId; rotulo: string; valor: string }[] = [
    { id: 'tipo', rotulo: 'Tipo', valor: forma.rotulo },
    { id: 'nome', rotulo: 'Categoria', valor: CATEGORIAS.find(c => c.valor === r.categoria)?.rotulo ?? '' },
    ...(descreverCompostos({ compostos: r.compostos.filter(c => c.nome.trim() || c.concentracao.trim()).map(c => ({ nome: c.nome.trim(), ...(c.concentracao.trim() ? { concentracao: c.concentracao.trim() } : {}) })) })
      ? [{ id: 'nome' as const, rotulo: 'Compostos', valor: descreverCompostos({ compostos: r.compostos.filter(c => c.nome.trim() || c.concentracao.trim()).map(c => ({ nome: c.nome.trim(), ...(c.concentracao.trim() ? { concentracao: c.concentracao.trim() } : {}) })) }) }] : []),
    { id: 'aparencia', rotulo: 'Aparência', valor: `${corPorId(atual.cor)?.rotulo ?? ''}${atual.formato ? `, ${FORMATOS_COMPRIMIDO.find(f => f.id === atual.formato)?.rotulo.toLowerCase()}` : ''}` },
    { id: 'frequencia', rotulo: 'Frequência', valor: r.necessario ? 'Só quando necessário' : resumoDaAgenda(agendaDe(r)) },
    ...(r.necessario ? [] : [
      { id: 'frequencia' as const, rotulo: 'Período', valor: fim ? `${dataBr(r.inicio)} a ${dataBr(fim)}${diasFim ? ` (${diasFim} ${diasFim === 1 ? 'dia' : 'dias'})` : ''}` : `Desde ${dataBr(r.inicio)}, sem data final` },
      { id: 'horarios' as const, rotulo: 'Horários', valor: r.horarios.map(h => { const d = Number(h.dose.replace(',', '.')); return `${h.hora} (${num(d)} ${unidadeDe(r.forma, d)})`; }).join(', ') },
      ...(plano && plano.length > 1 ? [{ id: 'horarios' as const, rotulo: 'Mudança de dose', valor: `${plano.slice(1).map(trecho => `${dataBr(trecho.de)}: ${textoDasDoses(trecho.horarios, r.forma)}`).join('; ')}. ${totalFalado(r)}`.trim() }] : []),
    ]),
    ...(forma.contavel ? [{ id: 'estoque' as const, rotulo: 'Doses restantes', valor: r.estoque.trim() ? `${r.estoque.trim()} ${forma.plural}` : 'Não informado' }] : []),
    { id: 'estoque', rotulo: 'Reabastecimento', valor: r.lembrar ? `Avisar quando durar menos de ${r.avisoDias} dias` : 'Sem aviso' },
    ...(r.validade ? [{ id: 'estoque' as const, rotulo: 'Validade', valor: dataBr(r.validade) }] : []),
    ...(r.instrucoes.trim() ? [{ id: 'estoque' as const, rotulo: 'Instruções', valor: r.instrucoes.trim() }] : []),
    ...(r.mesa?.alvo ? [{ id: 'estoque' as const, rotulo: 'Caldeirão', valor: 'Perguntar ao marcar a dose' }] : []),
  ];
  const telaRevisar = <>
    <div className="botica-revisao-topo"><span className="bot-frasco"><PilulaIcone forma={r.forma} aparencia={r.aparencia} nome={r.nome} tamanho={44} /></span><strong>{r.nome.trim() || 'Sem nome'}</strong></div>
    <dl className="botica-revisao">
      {linhas.map((linha, i) => <div key={`${linha.rotulo}${i}`}>
        <dt>{linha.rotulo}</dt><dd>{linha.valor}</dd>
        <button type="button" className="ds-elo" aria-label={`Editar ${linha.rotulo.toLowerCase()}`} onClick={() => ir(linha.id)}>Editar</button>
      </div>)}
    </dl>
  </>;

  const tela = { tipo: telaTipo, nome: telaNome, aparencia: telaAparencia, frequencia: telaFrequencia, horarios: telaHorarios, estoque: telaEstoque, revisar: telaRevisar }[etapa.id];
  const informacao = ETAPAS.find(e => e.id === etapa.id)!;

  return <form className="botica-form botica-assistente" onSubmit={enviar} noValidate>
    <div className="botica-passo-topo">
      <small className="botica-passo-numero">{editando ? 'Editar item' : 'Novo item'} · Etapa {indice + 1} de {etapas.length}</small>
      <div className="botica-progresso" role="progressbar" aria-label="Progresso do cadastro" aria-valuemin={1} aria-valuemax={etapas.length} aria-valuenow={indice + 1}>
        {etapas.map((e, i) => <span key={e.id} data-feito={i <= indice || undefined} />)}
      </div>
      {etapa.id !== 'tipo' && etapa.id !== 'revisar' && etapa.id !== 'aparencia' && <div className="bot-previa"><span className="bot-frasco"><PilulaIcone forma={r.forma} aparencia={r.aparencia} nome={r.nome} tamanho={40} /></span>
        <span className="bot-dose-texto"><strong>{r.nome.trim() || 'Sem nome ainda'}</strong><small>{forma.rotulo} · {CATEGORIAS.find(c => c.valor === r.categoria)?.rotulo}</small></span></div>}
      <h3 className="botica-passo-titulo">{informacao.titulo}</h3>
      <p className="botica-passo-dica">{informacao.dica}</p>
    </div>
    <div className="botica-passo">{tela}</div>
    {erro && <p className="botica-mensagem" role="alert" data-erro>{erro}</p>}
    <div className="botica-form-acoes">
      {rapido && ultima && <button type="button" className="ds-elo bot-personalizar" onClick={() => { setRapido(false); ir('aparencia'); }}><ArcaneIcon name="tintura" size={20} />Personalizar cor, frequência e estoque</button>}
      {indice > 0 ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={voltar}><ArrowLeft size={16} aria-hidden="true" />Voltar</button> : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button>}
      <button type="submit" className="ds-botao botica-avancar" data-tipo="primario">{ultima ? <><Check size={16} aria-hidden="true" />Salvar item</> : <>Continuar<ArrowRight size={16} aria-hidden="true" /></>}</button>
    </div>
  </form>;
}

import { useState, type ReactNode } from 'react';
import type { Carta } from '@/components/criacao/CartasDeFeitico';
import { CartoesDeValor } from '@/components/criacao/CartoesDeValor';
import { FolhaDeCriacao, type Etapa } from '@/components/criacao/FolhaDeCriacao';
import { LequeDeCartas } from '@/components/criacao/LequeDeCartas';
import { ReguaDeTempo } from '@/components/criacao/ReguaDeTempo';
import { CycleCategoryPicker } from '@/components/cycles/CycleCategoryPicker';
import { DURACOES, ESFORCOS, rotuloDuracao } from '@/components/cycles/CycleCreationWizard';
import { ELEMENTS } from '@/constants';
import type { ElementoId } from '@/lib/design/palette';
import type { Area } from '@/types';
import './ritual-create-sheet.css';

/** A fan of spell cards for step one: each suggestion already brings its element (the glyph is only the look of the card). */
export const SUGESTOES_DE_RITUAL: ReadonlyArray<{ texto: string; elemento: ElementoId; areaId: string }> = [
  { texto: 'Beber um copo d\'água e alongar o corpo', elemento: 'terra', areaId: 'area-saude' },
  { texto: 'Escrever a tarefa mais importante de hoje', elemento: 'fogo', areaId: 'area-carreira' },
  { texto: 'Mandar uma mensagem para alguém querido', elemento: 'agua', areaId: 'area-relacionamentos' },
  { texto: 'Ler uma página de algo que você quer aprender', elemento: 'ar', areaId: 'area-leitura' },
  { texto: 'Organizar a mesa', elemento: 'terra', areaId: 'area-casa' },
];

/** The sentence the foot shows on the last step. */
export function resumoDoRitual({ nome, elemento, area, esforco, minutos }: { nome: string; elemento: ElementoId | null; area?: string; esforco: number; minutos: number }) {
  const nomeEsforco = ESFORCOS.find((e) => e.pontos === esforco)?.nome ?? '';
  return [nome, elemento ? ELEMENTS[elemento].name : '', area ?? '', esforco !== 1 ? nomeEsforco : '', minutos > 0 ? rotuloDuracao(minutos) : ''].filter(Boolean).join(' · ');
}

/**
 * Creating a one-off ritual in three short steps on the Creation Sheet: what to do, which element and category rule it,
 * and how much it is worth and how long it takes (they decide the XP). Controlled: it creates nothing, the caller owns
 * the values and the command, so what is saved is exactly what it was before. It only remembers which step you are on
 * and whether you have chosen an element yet (the caller always holds one, Earth by default, which is not a choice).
 */
export function RitualCreateSheet({ name, onNameChange, areas, areaId, onElemento, onArea, esforco, onEsforco, minutos, onMinutos, onSubmit, onCancel }: {
  name: string; onNameChange: (nome: string) => void;
  areas: readonly Area[]; elemento: ElementoId | null; areaId: string | null;
  onElemento: (elemento: ElementoId | null) => void; onArea: (area: Area | null) => void;
  esforco: number; onEsforco: (pontos: number) => void;
  minutos: number; onMinutos: (minutos: number) => void;
  onSubmit: () => void; onCancel: () => void;
}) {
  // Until the person touches an element the sheet shows the four-colour ring; the element in view on step two is the chosen one.
  const [escolhido, setEscolhido] = useState<ElementoId | null>(null);
  const [emVista, setEmVista] = useState<ElementoId | null>(null);
  const [limpou, setLimpou] = useState(false);
  const nome = name.trim();
  const area = areas.find((a) => a.id === areaId);
  const alvo: ElementoId | null = escolhido ?? (limpou ? null : emVista);
  const resumo = resumoDoRitual({ nome, elemento: escolhido, area: area?.name, esforco, minutos });
  const escolher = (el: ElementoId | null) => { setEscolhido(el); setLimpou(el === null); onElemento(el); };

  const cartas: Carta<(typeof SUGESTOES_DE_RITUAL)[number]>[] = SUGESTOES_DE_RITUAL.map((s) => ({ chave: s.texto, texto: s.texto, areaId: s.areaId, elemento: s.elemento, valor: s }));
  const passo1: ReactNode = (
    <>
      <label className="cr-campo"><span className="sr-only">Nome do encargo</span>
        <input autoFocus required value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="Ex.: Organizar a mesa" enterKeyHint="next" />
      </label>
      {nome ? <button type="button" className="ds-elo rc-so-nome" onClick={onSubmit}>Criar só com o nome</button> : null}
      <LequeDeCartas titulo="Sugestões de encargo" cartas={cartas} ativa={cartas.find((c) => c.texto === nome)?.chave ?? null}
        onEscolher={(s) => { onNameChange(s.texto); escolher(s.elemento); }} />
      <p className="cr-apoio">Escolha uma carta: o elemento vem com ela.</p>
    </>
  );
  const passo3: ReactNode = (
    <>
      <h4 className="cr-subtitulo">Quanto vale?</h4>
      <CartoesDeValor rotulo="Esforço do encargo" variante="runas" valor={esforco} onChange={onEsforco} opcoes={ESFORCOS.map((e) => ({ valor: e.pontos, nome: e.nome, dica: e.dica }))} />
      <h4 className="cr-subtitulo">Quanto tempo leva?</h4>
      <ReguaDeTempo rotulo="Tempo previsto" leitura valor={minutos} onChange={onMinutos} nos={DURACOES.map((d) => (d === 0 ? { valor: d, rotulo: 'Sem', nome: rotuloDuracao(d) } : { valor: d, rotulo: rotuloDuracao(d) }))} />
    </>
  );

  const etapas: Etapa[] = [
    {
      id: 'que', rotulo: 'O quê', pergunta: 'O que você vai fazer?', apoio: 'Uma tarefa só. O que se repete é Ciclo.', pronta: Boolean(nome),
      conteudo: passo1, rodape: nome ? undefined : 'Dê um nome para continuar',
    },
    {
      id: 'elemento', rotulo: 'Elemento', pergunta: 'Qual elemento rege este encargo?', pronta: Boolean(nome), elemento: alvo,
      conteudo: (
        <CycleCategoryPicker semConfirmar rotulo="Qual elemento rege este encargo?" areas={areas} elemento={alvo} areaId={areaId} onArea={(a) => { if (a) setEscolhido(a.elementId); onArea(a); }}
          onAtivoChange={setEmVista} onElemento={escolher} />
      ),
      rodape: ({ ir }) => (
        <>Escolher o elemento é opcional ·{' '}
          <button type="button" className="ds-elo" onClick={() => { setLimpou(true); setEscolhido(null); onElemento(null); ir(2); }}>Pular</button>
        </>
      ),
    },
    { id: 'valor', rotulo: 'Valor', pergunta: 'Qual o valor deste encargo?', apoio: 'Esforço e tempo decidem o XP.', pronta: Boolean(nome), conteudo: passo3 },
  ];

  return (
    <FolhaDeCriacao tipo="ritual" madura etapas={etapas} elemento={escolhido}
      cabeca={{ nome: nome || 'Seu novo encargo', meta: [ESFORCOS.find((e) => e.pontos === esforco)?.nome ?? 'Leve', minutos > 0 ? rotuloDuracao(minutos) : 'sem tempo', `+${esforco} pts`].join(' · ') }}
      resumo={resumo} acaoFinal="Criar encargo"
      rotuloContinuar={(passo) => (passo === 1 ? (alvo ? `Continuar com ${ELEMENTS[alvo].name}` : 'Continuar sem elemento') : 'Continuar')}
      aoAvancar={(de) => { if (de === 1 && !escolhido && !limpou && emVista) escolher(emVista); }}
      onConcluir={onSubmit} onCancelar={onCancel} />
  );
}

export default RitualCreateSheet;

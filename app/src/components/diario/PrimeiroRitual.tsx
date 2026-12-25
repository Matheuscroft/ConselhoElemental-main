import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RitualCreateSheet } from '@/components/rituals/RitualCreateSheet';
import { AREAS } from '@/constants';
import { areasDoElemento } from '@/lib/sanctuary/foco-inicial';
import { getZodiacPreference } from '@/lib/sanctuary/zodiac';
import {
  AREA_DO_PRIMEIRO_RITUAL, EVENTO_DO_DIARIO, NOME_DO_ELEMENTO, PRIMEIRO_RITUAL_ESFORCO, PRIMEIRO_RITUAL_MINUTOS, TEXTO_DO_PRIMEIRO_RITUAL,
  areaDoPrimeiroRitual, elementoDoPrimeiroRitual, lerDiario, marcarPrimeiroRitual, mostrarPrimeiroRitual, mostrarProximoCapitulo, ritualPago,
  type ElementoDoRitual,
} from '@/lib/diario';
import { useAppStore } from '@/stores/appStore';
import { useDiario } from './useDiario';
import './primeiro-ritual.css';

/** "Agora não" vale só até fechar o app: como a entrada do Santuário, uma marca de sessão e não de conta. */
let agoraNaoNestaSessao = false;

export type ModoDoPrimeiroRitual = 'sugestao' | 'concluir' | 'proximo' | null;

export interface PrimeiroRitualEstado {
  modo: ModoDoPrimeiroRitual;
  elemento: ElementoDoRitual;
  areaId: string | null;
  areaNome: string | null;
  texto: string;
  tarefaId: string | null;
  tarefaTitulo: string | null;
  aceitar: () => void;
  criarOutro: (dados: { titulo: string; elemento: ElementoDoRitual; areaId: string | null; esforco: number; minutos: number }) => void;
  agoraNao: () => void;
  concluir: () => void;
  dispensarProximo: () => void;
}

/**
 * Lê o estado da conta e decide o que o bloco "Seu próximo passo" mostra. Também é aqui, na primeira vista do Santuário
 * com conta, que o Diário marca a primeira carga: quem abre o Grimório só no terceiro dia continua sendo conta nova.
 */
export function usePrimeiroRitual(): PrimeiroRitualEstado {
  const diario = useDiario();
  const tasks = useAppStore((s) => s.tasks);
  const actions = useAppStore((s) => s.actions);
  const habits = useAppStore((s) => s.habits);
  const cronometro = useAppStore((s) => s.timer.entityId !== null);
  const addTask = useAppStore((s) => s.addTask);
  const completeTask = useAppStore((s) => s.completeTask);
  const [local, setLocal] = useState(() => lerDiario());
  const [escondido, setEscondido] = useState(agoraNaoNestaSessao);

  useEffect(() => {
    const reler = () => setLocal(lerDiario());
    window.addEventListener(EVENTO_DO_DIARIO, reler);
    return () => window.removeEventListener(EVENTO_DO_DIARIO, reler);
  }, []);

  // No areas are chosen any more (01/12/2026): the element comes from the sign, the encargo starts without an area.
  const elemento = useMemo(() => elementoDoPrimeiroRitual({}, getZodiacPreference()?.element ?? null), []);
  // Sem área os pontos ficariam guardados (10/12/2026): a sugestão nasce na área que combina com ela.
  const areaId = useMemo(() => areaDoPrimeiroRitual([AREA_DO_PRIMEIRO_RITUAL[elemento]], areasDoElemento(elemento).map((a) => a.id)), [elemento]);
  const areaNome = areaId ? AREAS.find((a) => a.id === areaId)?.name ?? null : null;

  const tarefa = local.primeiroRitual?.tarefaId ? tasks.find((t) => t.id === local.primeiroRitual?.tarefaId && !t.isCompleted) ?? null : null;
  const haRitualPago = actions.some(ritualPago);
  const haCiclo = habits.some((h) => !h.parentId && h.sourceModule !== 'modulo_treino');

  const comCartao = mostrarPrimeiroRitual({ contaAntiga: diario.contaAntiga, capituloAtual: diario.atual, haRitualPago, local, cronometroEmCurso: cronometro, agoraNao: escondido });
  const comProximo = mostrarProximoCapitulo({ contaAntiga: diario.contaAntiga, local, haCiclo });
  const modo: ModoDoPrimeiroRitual = comCartao ? (tarefa ? 'concluir' : 'sugestao') : comProximo ? 'proximo' : null;

  const criar = useCallback((titulo: string, el: ElementoDoRitual, area: string | null, esforco: number, minutos: number) => {
    const nova = addTask({ title: titulo, areaId: area, baseValue: esforco, elementId: el, plannedTimeMinutes: minutos > 0 ? minutos : null });
    marcarPrimeiroRitual({ tarefaId: nova.id });
  }, [addTask]);

  return {
    modo, elemento, areaId, areaNome, texto: TEXTO_DO_PRIMEIRO_RITUAL[elemento],
    tarefaId: tarefa?.id ?? null, tarefaTitulo: tarefa?.title ?? null,
    aceitar: () => criar(TEXTO_DO_PRIMEIRO_RITUAL[elemento], elemento, areaId, PRIMEIRO_RITUAL_ESFORCO, PRIMEIRO_RITUAL_MINUTOS),
    criarOutro: (d) => criar(d.titulo, d.elemento, d.areaId, d.esforco, d.minutos),
    agoraNao: () => { agoraNaoNestaSessao = true; setEscondido(true); },
    concluir: () => { if (tarefa) completeTask(tarefa.id); },
    dispensarProximo: () => marcarPrimeiroRitual({ proximoDispensado: true }),
  };
}

const rotuloDoRitual = (e: PrimeiroRitualEstado) => [NOME_DO_ELEMENTO[e.elemento], e.areaNome, 'Leve'].filter(Boolean).join(' · ');

/** O cartão do primeiro ritual: a sugestão do elemento e, depois de aceita, o botão de concluir. Um só dourado. */
export function PrimeiroRitualCartao({ estado }: { estado: PrimeiroRitualEstado }) {
  const { elemento, modo } = estado;
  const todasAsAreas = useAppStore((s) => s.customAreas);
  const [folha, setFolha] = useState(false);
  const [nome, setNome] = useState('');
  const [el, setEl] = useState<ElementoDoRitual>(elemento);
  const [area, setArea] = useState<string | null>(null);
  const [esforco, setEsforco] = useState(PRIMEIRO_RITUAL_ESFORCO);
  const [minutos, setMinutos] = useState(PRIMEIRO_RITUAL_MINUTOS);
  const areas = useMemo(() => [...AREAS, ...todasAsAreas], [todasAsAreas]);
  if (modo !== 'sugestao' && modo !== 'concluir') return null;

  const abrirFolha = () => { setNome(estado.texto); setEl(elemento); setArea(estado.areaId); setEsforco(PRIMEIRO_RITUAL_ESFORCO); setMinutos(PRIMEIRO_RITUAL_MINUTOS); setFolha(true); };
  const criarDaFolha = () => {
    if (!nome.trim()) return;
    estado.criarOutro({ titulo: nome.trim(), elemento: el, areaId: area, esforco, minutos });
    setFolha(false);
  };

  return <article className="pr-cartao" data-modo={modo} data-element={elemento} style={{ '--pr-cor': `var(--element-${elemento})` } as CSSProperties} aria-labelledby="pr-titulo">
    <header className="pr-cabeca">
      <SeloElemental element={elemento} diametro={36} decorativo />
      <div>
        <h3 id="pr-titulo">Seu primeiro encargo</h3>
        <p className="pr-meta">{modo === 'sugestao' ? '5 minutos' : estado.tarefaTitulo}</p>
      </div>
    </header>
    {modo === 'sugestao' ? <>
      <p className="pr-texto">{estado.texto}</p>
      <p className="pr-detalhe">{rotuloDoRitual(estado)}</p>
      <div className="pr-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={estado.aceitar}>Aceitar este encargo</button>
        <button type="button" className="ds-botao" data-tipo="secundario" data-longo="" onClick={abrirFolha}>Escolher outro</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={estado.agoraNao}>Agora não</button>
      </div>
    </> : <>
      <p className="pr-texto">Faça agora e volte para concluir. O Conselho está olhando.</p>
      <div className="pr-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={estado.concluir}>Concluir</button>
      </div>
    </>}
    <Dialog open={folha} onOpenChange={setFolha}>
      <DialogContent className="cycle-dialog cycle-composer-dialog cr-dialogo" aria-labelledby="pr-folha-titulo" aria-describedby="pr-folha-descricao">
        <DialogHeader>
          <DialogTitle id="pr-folha-titulo">Novo encargo</DialogTitle>
          <DialogDescription id="pr-folha-descricao">Uma tarefa pontual. Para algo que se repete, use Ciclos; para etapas de uma meta maior, use Trilhas.</DialogDescription>
        </DialogHeader>
        <RitualCreateSheet name={nome} onNameChange={setNome} areas={areas} elemento={el} areaId={area}
          onElemento={(e) => { setEl(e ?? 'terra'); setArea(null); }}
          onArea={(a) => { setArea(a?.id ?? null); if (a) setEl(a.elementId); }}
          esforco={esforco} onEsforco={setEsforco} minutos={minutos} onMinutos={setMinutos}
          onSubmit={criarDaFolha} onCancel={() => setFolha(false)} />
      </DialogContent>
    </Dialog>
  </article>;
}

/** Depois da cerimônia: o próximo passo da jornada, num cartão quieto (o dourado fica com o resto da tela). */
export function ProximoCapitulo({ estado }: { estado: PrimeiroRitualEstado }) {
  if (estado.modo !== 'proximo') return null;
  return <article className="pr-cartao pr-proximo" aria-labelledby="pr-proximo-titulo">
    <header className="pr-cabeca">
      <div>
        <p className="pr-meta">Próximo capítulo</p>
        <h3 id="pr-proximo-titulo">Primeiro ciclo</h3>
      </div>
    </header>
    <p className="pr-texto">Um encargo se faz uma vez. Um ciclo se repete e cria constância.</p>
    <div className="pr-acoes">
      <Link className="ds-botao" data-tipo="secundario" data-longo="" to="/ciclos" onClick={estado.dispensarProximo}>Criar meu primeiro ciclo</Link>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={estado.dispensarProximo}>Depois</button>
    </div>
  </article>;
}

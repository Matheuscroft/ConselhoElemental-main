import { useState } from 'react';
import { Archive, ArrowDown, ArrowUp, Minus, Moon, Plus, Sun, SunMoon, Trash2, X } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { DIAS, tempo, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { Seletor } from '@/components/ui/Seletor';
import { usePassos } from '@/components/ui/usePassos';
import { readBoticaSettings } from '@/lib/botica/itens';
import { itensLigaveis } from '@/lib/espelho/botica';
import { modeloDeRotina, modelosVisiveis, tempoDaRotina } from '@/lib/espelho/catalogo';
import { ferramentaDaSubarea, ferramentaDoPasso } from '@/lib/espelho/ferramentas';
import { mudarMinutos } from '@/lib/espelho/rotinas';
import { SUBAREAS_DO_ESPELHO, SUBAREA_PELE, type AgendaDaRotina, type AjustesDoEspelho, type PeriodoDaRotina, type Rotina } from '@/lib/espelho/tipos';
import { cicloDaRotina } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

const PASSOS = ['Rotina', 'Passos', 'Quando'], MAIS = 20;
const PARTES = [{ id: 'manha', rotulo: 'Manhã', Icone: Sun }, { id: 'noite', rotulo: 'Noite', Icone: Moon }, { id: null, rotulo: 'Tanto faz', Icone: SunMoon }] as const;
/** `chave` identifica a linha na tela; `id` só existe no passo que já está nos Ciclos. */
interface Linha { chave: string; id?: string; titulo: string; minutos: number; remedio?: string }
const linhaNova = (titulo = '', minutos = 0): Linha => ({ chave: crypto.randomUUID(), titulo, minutos });
interface Entrada { rotina: Rotina | null; /** O modelo já escolhido na tela. */ comecarPor?: string; ajustes: AjustesDoEspelho; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }

/** Nova rotina, ou o ajuste de uma que existe, em três passos: o nome, os passos na ordem e quando ela acontece. */
export function FormularioDaRotina(props: Entrada) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) props.aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha"><Formulario {...props} /></DialogContent>
  </Dialog>;
}

function Formulario({ rotina, comecarPor, ajustes, aoFechar, aoSalvar, aoTirar }: Entrada) {
  const inicial = comecarPor ? modeloDeRotina(comecarPor) : undefined, { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), [pedir, confirmacao] = useConfirmar();
  const [modelo, setModelo] = useState<string | undefined>(rotina?.modelo ?? comecarPor), [titulo, setTitulo] = useState(rotina?.titulo ?? inicial?.titulo ?? ''), [subarea, setSubarea] = useState(rotina?.subarea ?? inicial?.subarea ?? SUBAREA_PELE);
  const [linhas, setLinhas] = useState<Linha[]>(() => rotina ? (cicloDaRotina(useAppStore.getState().habits, rotina.id)?.childHabits ?? []).map(filho => ({ chave: filho.id, id: filho.id, titulo: filho.title, minutos: filho.plannedTimeMinutes || 0, remedio: rotina.remedios?.[filho.id] })) : inicial ? inicial.passos.map(item => linhaNova(item.titulo, item.minutos)) : [linhaNova()]);
  const [agenda, setAgenda] = useState<AgendaDaRotina>(rotina?.agenda ?? inicial?.agenda ?? { tipo: 'diaria' }), [periodo, setPeriodo] = useState<PeriodoDaRotina | null>(rotina?.periodo ?? inicial?.periodo ?? null), [avisoDeOrdem, setAvisoDeOrdem] = useState('');
  const user = useAppStore(state => state.user), remedios = itensLigaveis(readBoticaSettings(user.botica));
  const escolher = (id: string) => {
    const item = modeloDeRotina(id);
    setModelo(id); setFalha(null); setTitulo(item?.titulo ?? ''); setSubarea(item?.subarea ?? SUBAREA_PELE); setAgenda(item?.agenda ?? { tipo: 'diaria' }); setPeriodo(item?.periodo ?? null); setLinhas(item ? item.passos.map(um => linhaNova(um.titulo, um.minutos)) : [linhaNova()]);
  };
  const mudar = (chave: string, parte: Partial<Linha>) => { setLinhas(antes => antes.map(linha => linha.chave === chave ? { ...linha, ...parte } : linha)); setFalha(null); };
  const mover = (de: number, para: number) => { const nova = [...linhas], [linha] = nova.splice(de, 1); nova.splice(para, 0, linha); setLinhas(nova); setAvisoDeOrdem(`${linha.titulo || 'Passo'}: agora é o ${para + 1} de ${nova.length}`); };
  const por = () => { const nova = linhaNova(); setLinhas([...linhas, nova]); setFalha(null); requestAnimationFrame(() => { const campo = raiz.current?.querySelector<HTMLInputElement>(`[data-linha="${nova.chave}"] input`); campo?.focus({ preventScroll: true }); campo?.scrollIntoView({ block: 'nearest' }); }); };
  const cheias = linhas.filter(linha => linha.titulo.trim()), dias = agenda.tipo === 'semana' ? agenda.dias : [], minutos = tempoDaRotina(cheias);

  /** O que falta em um passo do formulário, ou nada. */
  const falta = (qual: number) => qual === 0 && !titulo.trim() ? { campo: 'titulo', mensagem: 'Dê um nome à rotina.' } : qual === 1 && !cheias.length ? { campo: 'passos', mensagem: 'Ponha ao menos um passo.' } : qual === 2 && agenda.tipo === 'semana' && !dias.length ? { campo: 'dias', mensagem: 'Escolha ao menos um dia.' } : null;
  const guardar = () => {
    let id = rotina?.id ?? '';
    const erro = tentar(() => {
      const loja = useAppStore.getState(), passos = cheias.map(linha => ({ id: linha.id, titulo: linha.titulo, minutos: linha.minutos || undefined, remedio: linha.remedio ?? null }));
      if (rotina) { loja.updateRotina(rotina.id, { titulo, subarea, agenda, periodo }); loja.ajustarPassosDaRotina(rotina.id, passos); }
      else {
        id = loja.addRotina({ titulo, subarea, agenda, periodo, passos: passos.map(item => ({ titulo: item.titulo, minutos: item.minutos })), modelo }).id;
        // Só depois de criada os passos têm id; a ligação com a Botica entra por eles, na mesma ordem.
        const filhos = cicloDaRotina(useAppStore.getState().habits, id)?.childHabits ?? [];
        if (passos.some(item => item.remedio)) loja.ajustarPassosDaRotina(id, passos.map((item, i) => ({ ...item, id: filhos[i]?.id })));
      }
    });
    if (erro) setFalha({ campo: '', mensagem: erro }); else aoSalvar(id);
  };
  const salvar = () => {
    for (const qual of [0, 1, 2]) { const erro = falta(qual); if (erro) return ir(qual, erro); }
    // Tirar um passo que já tem histórico pede um sim: os pontos dele saem junto, como ao apagar um subitem nos Ciclos.
    const saem = rotina ? (cicloDaRotina(useAppStore.getState().habits, rotina.id)?.childHabits ?? []).filter(filho => filho.completions.length > 0 && !cheias.some(linha => linha.id === filho.id)) : [];
    if (!saem.length) return guardar();
    pedir({ titulo: saem.length === 1 ? `Tirar "${saem[0].title}"?` : `Tirar ${saem.length} passos?`, texto: `${saem.length === 1 ? 'O passo sai' : 'Eles saem'} daqui e dos Ciclos com o histórico e os pontos que ${saem.length === 1 ? 'ele rendeu' : 'eles renderam'}, e não dá para desfazer.`, acao: saem.length === 1 ? 'Tirar o passo' : 'Tirar os passos', aoConfirmar: guardar });
  };
  const seguir = () => { const erro = falta(passo); if (erro) return setFalha(erro); if (passo === 2) salvar(); else ir(passo + 1); };

  return <>
    <DialogHeader><DialogTitle>{rotina ? 'Ajustar a rotina' : 'Nova rotina'}</DialogTitle><DialogDescription className="sr-only">Três passos: o nome, os passos da rotina e quando ela acontece.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={PASSOS} atual={passo} aoIr={rotina ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (rotina) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{[rotina || modelo ? 'Como ela se chama?' : 'Por onde começar?', 'Quais são os passos?', 'Quando ela acontece?'][passo]}</h3>

      {passo === 0 && <>
        {!rotina && (modelo ? <button type="button" className="ev-escolhido ev-trocar" onClick={() => setModelo(undefined)}><Retrato ferramenta={linhas[0]?.titulo ? ferramentaDoPasso(linhas[0].titulo, subarea) : ferramentaDaSubarea(subarea)} /><strong>{modeloDeRotina(modelo)?.titulo ?? 'Em branco'}</strong><span>Trocar</span></button>
          : <ul className="ds-fichas ev-escolha" data-colunas="3">{modelosVisiveis(ajustes.interruptores).map(item => <li key={item.id}><button type="button" onClick={() => escolher(item.id)}><Retrato ferramenta={ferramentaDoPasso(item.passos[0].titulo, item.subarea)} />{item.titulo}</button></li>)}
            <li><button type="button" onClick={() => escolher('branco')}><Retrato ferramenta="pente" />Em branco</button></li></ul>)}
        {(modelo || rotina) && <>
          <Campo nome="titulo" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={titulo} onChange={e => { setTitulo(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Pele, manhã" {...marca} /></label>}</Campo>
          <div className="ds-campo"><span>Onde fica</span><div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Onde fica">{SUBAREAS_DO_ESPELHO.map(item => <button key={item.id} type="button" role="radio" aria-checked={subarea === item.id} onClick={() => setSubarea(item.id)}>{item.nome}</button>)}</div></div>
        </>}
      </>}

      {passo === 1 && <>
        <Campo nome="passos" falha={falha}>{() => <ol className="ev-linhas">{linhas.map((linha, i) => { const nome = linha.titulo.trim() || `passo ${i + 1}`; return <li key={linha.chave} data-linha={linha.chave}>
          <Retrato ferramenta={ferramentaDoPasso(linha.titulo, subarea)} />
          <input value={linha.titulo} aria-label={`Passo ${i + 1}`} onChange={e => mudar(linha.chave, { titulo: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (i === linhas.length - 1 && linha.titulo.trim() && linhas.length < MAIS) por(); } }} maxLength={120} autoComplete="off" enterKeyHint="next" placeholder="O que você faz" />
          <button type="button" className="ev-apagar" aria-label={`Tirar ${nome}`} onClick={() => { setLinhas(linhas.filter(outra => outra !== linha)); setFalha(null); }}><X size={18} aria-hidden="true" /></button>
          <div className="ev-minutos" role="group" aria-label={`Minutos de ${nome}`}>
            <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Menos tempo" disabled={linha.minutos <= 0} onClick={() => mudar(linha.chave, { minutos: mudarMinutos(linha.minutos, -1) })}><Minus size={16} aria-hidden="true" /></button>
            <span aria-live="polite">{linha.minutos ? tempo(linha.minutos) : 'Sem tempo'}</span>
            <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Mais tempo" disabled={linha.minutos >= 240} onClick={() => mudar(linha.chave, { minutos: mudarMinutos(linha.minutos, 1) })}><Plus size={16} aria-hidden="true" /></button>
          </div>
          {remedios.length > 0 && <div className="ev-remedio"><Seletor rotulo={`Remédio da Botica em ${nome}`} value={linha.remedio ?? ''} onChange={valor => mudar(linha.chave, { remedio: valor || undefined })}
            opcoes={[{ valor: '', rotulo: 'Sem remédio da Botica' }, ...remedios.map(item => ({ valor: item.id, rotulo: item.nome }))]} />{linha.remedio && <small>Aqui este passo não pontua: a dose paga na Botica.</small>}</div>}
          <div className="ev-ordenar">
            <button type="button" aria-label={`Subir ${nome}`} disabled={i === 0} onClick={() => mover(i, i - 1)}><ArrowUp size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Descer ${nome}`} disabled={i === linhas.length - 1} onClick={() => mover(i, i + 1)}><ArrowDown size={18} aria-hidden="true" /></button>
          </div>
        </li>; })}</ol>}</Campo>
        <p className="sr-only" aria-live="polite">{avisoDeOrdem}</p>
        <div className="ev-soma"><button type="button" className="ds-botao" data-tipo="secundario" disabled={linhas.length >= MAIS} onClick={por}><Plus size={16} aria-hidden="true" />Mais um passo</button>
          <p>{cheias.length === 1 ? '1 passo' : `${cheias.length} passos`}{minutos ? ` · ${tempo(minutos)}` : ''}</p></div>
      </>}

      {passo === 2 && <>
        <div className="ds-fichas" role="radiogroup" aria-label="Que dias">
          <button type="button" role="radio" aria-checked={agenda.tipo === 'diaria'} onClick={() => { setAgenda({ tipo: 'diaria' }); setFalha(null); }}>Todo dia</button>
          <button type="button" role="radio" aria-checked={agenda.tipo === 'semana'} onClick={() => setAgenda({ tipo: 'semana', dias })}>Dias da semana</button>
        </div>
        {agenda.tipo === 'semana' && <Campo nome="dias" falha={falha}>{() => <div className="ev-dias" role="group" aria-label="Dias da semana">{DIAS.map((nome, i) => <button key={nome} type="button" aria-pressed={dias.includes(i)} aria-label={nome} onClick={() => { setAgenda({ tipo: 'semana', dias: dias.includes(i) ? dias.filter(dia => dia !== i) : [...dias, i].sort() }); setFalha(null); }}>{nome.slice(0, 3)}</button>)}</div>}</Campo>}
        <div className="ds-campo"><span>Parte do dia</span><div className="ds-fichas" data-colunas="3" role="radiogroup" aria-label="Parte do dia">{PARTES.map(({ id, rotulo, Icone }) => <button key={rotulo} type="button" role="radio" aria-checked={periodo === id} onClick={() => setPeriodo(id)}><Icone size={22} aria-hidden="true" />{rotulo}</button>)}</div></div>
        {rotina && <div className="ev-fim">
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarRotina(rotina.id, true); aoTirar?.(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar "${rotina.titulo}"?`, texto: 'A rotina sai do Espelho e dos Ciclos, e não dá para desfazer. Os pontos já pagos ficam.', acao: 'Tirar a rotina', aoConfirmar: () => { useAppStore.getState().removerRotina(rotina.id); aoTirar?.(); } })}><Trash2 size={16} aria-hidden="true" />Tirar</button>
        </div>}
      </>}

      {(modelo || rotina) && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => rotina || passo === 0 ? aoFechar() : ir(passo - 1)}>{rotina || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{rotina ? 'Salvar' : passo < 2 ? 'Continuar' : 'Criar a rotina'}</button>
      </div>}
    </form>
    {confirmacao}
  </>;
}

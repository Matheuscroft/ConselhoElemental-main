import { useState } from 'react';
import { Archive, Home, Scissors, Trash2, UserPlus } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { tentar } from '@/components/liceu/comum';
import { Contador } from '@/components/morada/Contador';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { catalogoVisivel, itemDoCatalogo } from '@/lib/espelho/catalogo';
import { ferramentaDoCuidado, ferramentaDaFuncao } from '@/lib/espelho/ferramentas';
import { profissionaisDe, SUBAREAS_DO_ESPELHO, SUBAREA_CABELO, type AjustesDoEspelho, type Manutencao, type QuemFaz } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { useDescartarFotosDoEspelho } from './Fotos';
import { FolhaDoProfissional } from './Profissionais';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

const PASSOS = ['Cuidado', 'Intervalo', 'Quem faz'] as const;
const INTERVALOS = [7, 15, 30, 45, 90];
interface Entrada { cuidado: Manutencao | null; /** Já escolhido na tela: um item do catálogo, ou `outra`. */ comecarPor?: string; ajustes: AjustesDoEspelho; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }

/** Novo cuidado, ou o ajuste de um que existe, em três passos: qual é, de quanto em quanto tempo e quem faz. */
export function FormularioDoCuidado(props: Entrada) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) props.aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha"><Formulario {...props} /></DialogContent>
  </Dialog>;
}

function Formulario({ cuidado, comecarPor, ajustes, aoFechar, aoSalvar, aoTirar }: Entrada) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho(), [pedir, confirmacao] = useConfirmar();
  const doCatalogo = comecarPor ? itemDoCatalogo(comecarPor) : undefined;
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(doCatalogo ? 1 : 0);
  const [tipo, setTipo] = useState<string | undefined>(cuidado?.tipo ?? comecarPor), [titulo, setTitulo] = useState(cuidado?.titulo ?? doCatalogo?.titulo ?? ''), [subarea, setSubarea] = useState(cuidado?.subarea ?? doCatalogo?.subarea ?? SUBAREA_CABELO);
  const [cada, setCada] = useState(cuidado?.cadaDias ?? doCatalogo?.cadaDias ?? 30), [ultima, setUltima] = useState(cuidado?.ultimaVez ?? ''), [quem, setQuem] = useState<QuemFaz>(cuidado?.quem ?? doCatalogo?.quem ?? 'casa');
  const [profissional, setProfissional] = useState<string | null>(cuidado?.profissionalId ?? null), [cadastrando, setCadastrando] = useState(false);
  const jaTem = new Set(itens.filter((item): item is Manutencao => item.kind === 'manutencao' && !item.arquivado).map(item => item.tipo));
  const sugestoes = catalogoVisivel(ajustes.interruptores).filter(item => !jaTem.has(item.id)), daPessoa = tipo === 'outra';
  const profissionais = profissionaisDe(itens).filter(item => !item.arquivado || item.id === cuidado?.profissionalId);
  const escolher = (id: string) => {
    const item = itemDoCatalogo(id); setTipo(id); setFalha(null);
    if (item) { setTitulo(item.titulo); setCada(item.cadaDias); setSubarea(item.subarea); setQuem(item.quem); ir(1); } else setTitulo('');
  };
  const salvar = () => {
    let id = cuidado?.id ?? '';
    const erro = tentar(() => {
      const loja = useAppStore.getState(), entrada = { titulo, cadaDias: cada, subarea, quem, ultimaVez: ultima || null, tipo };
      const antes = cuidado?.profissionalId ?? null, depois = quem === 'profissional' ? profissional : null;
      if (cuidado) loja.updateManutencao(cuidado.id, entrada); else id = loja.addManutencao(entrada).id;
      if (depois !== antes) loja.definirProfissionalDaManutencao(id, depois);
    });
    if (!erro) return aoSalvar(id);
    if (/nome/i.test(erro)) ir(0, { campo: 'titulo', mensagem: erro }); else if (/dias/i.test(erro)) ir(1, { campo: 'cada', mensagem: erro }); else setFalha({ campo: '', mensagem: erro });
  };
  const seguir = () => {
    if (passo === 0 && !titulo.trim()) return setFalha({ campo: 'titulo', mensagem: 'Dê um nome ao cuidado.' });
    if (passo === 2) return salvar();
    ir(passo + 1);
  };

  return <>
    <DialogHeader><DialogTitle>{cuidado ? 'Ajustar o cuidado' : 'Novo cuidado'}</DialogTitle><DialogDescription className="sr-only">Três passos: o cuidado, o intervalo e quem faz.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={PASSOS} atual={passo} aoIr={cuidado ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (cuidado) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{[cuidado ? 'Que cuidado é este?' : 'Do que você quer cuidar?', 'De quanto em quanto tempo?', 'Quem faz?'][passo]}</h3>

      {passo === 0 && <>
        {!cuidado && <ul className="ds-fichas ev-escolha" data-colunas="3">
          {sugestoes.map(item => <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => escolher(item.id)}><Retrato ferramenta={ferramentaDoCuidado({ tipo: item.id, subarea: item.subarea })} />{item.titulo}</button></li>)}
          <li><button type="button" aria-pressed={daPessoa} onClick={() => escolher('outra')}><Retrato ferramenta="pente" />Outro cuidado</button></li>
        </ul>}
        {(cuidado || daPessoa) && <Campo nome="titulo" falha={falha}>{marca => <label className="ds-campo"><span>Nome do cuidado</span><input value={titulo} onChange={e => { setTitulo(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Limpeza de pele" {...marca} /></label>}</Campo>}
        {daPessoa && <div className="ds-campo"><span>Onde fica</span><div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Onde fica">
          {SUBAREAS_DO_ESPELHO.map(item => <button key={item.id} type="button" role="radio" aria-checked={subarea === item.id} onClick={() => setSubarea(item.id)}>{item.nome}</button>)}</div></div>}
      </>}

      {passo === 1 && <>
        {!cuidado && <p className="ev-escolhido"><Retrato ferramenta={ferramentaDoCuidado({ tipo: tipo ?? 'outra', subarea })} /><strong>{titulo}</strong></p>}
        <Campo nome="cada" falha={falha}>{() => <Contador rotulo="Dias de intervalo" valor={cada} aoMudar={setCada} />}</Campo>
        <div className="ds-fichas ds-fichas--linha ev-meio" role="group" aria-label="Intervalos comuns">{INTERVALOS.map(dias => <button key={dias} type="button" aria-pressed={cada === dias} onClick={() => setCada(dias)}>{dias} dias</button>)}</div>
        <label className="ds-campo"><span>Última vez, se você lembra</span><CampoDeData rotulo="Última vez" value={ultima} max={dailyDateKey(new Date())} vazio="Não lembro" onChange={setUltima} /><small>Só acerta o relógio; não paga pontos.</small></label>
      </>}

      {passo === 2 && <>
        <div className="ds-fichas" role="radiogroup" aria-label="Quem faz">
          <button type="button" role="radio" aria-checked={quem === 'casa'} onClick={() => setQuem('casa')}><Home size={22} aria-hidden="true" />Eu, em casa</button>
          <button type="button" role="radio" aria-checked={quem === 'profissional'} onClick={() => setQuem('profissional')}><Scissors size={22} aria-hidden="true" />Um profissional</button>
        </div>
        {quem === 'profissional' && <div className="ds-campo"><span>Quem você costuma procurar</span>
          {profissionais.length > 0 && <div className="ev-pessoas" role="group" aria-label="Quem você costuma procurar">{profissionais.map(item => <button key={item.id} type="button" aria-pressed={profissional === item.id} onClick={() => setProfissional(profissional === item.id ? null : item.id)}>
            <Retrato ferramenta={ferramentaDaFuncao(item.funcao)} /><span><strong>{item.nome}</strong>{item.lugar && <small>{item.lugar}</small>}</span></button>)}</div>}
          <button type="button" className="ds-elo ev-novo-elo" onClick={() => setCadastrando(true)}><UserPlus size={16} aria-hidden="true" />Cadastrar alguém</button>
          <small>Pode deixar sem ninguém por enquanto.</small></div>}
        {cuidado && <div className="ev-fim">
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarManutencao(cuidado.id, true); aoTirar?.(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>
          <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => pedir({ titulo: `Tirar "${cuidado.titulo}"?`, texto: 'O cuidado sai com as visitas e as fotos, e não dá para desfazer. Os pontos já pagos ficam.', acao: 'Tirar o cuidado', aoConfirmar: () => { descartar(useAppStore.getState().removerManutencao(cuidado.id)); aoTirar?.(); } })}><Trash2 size={16} aria-hidden="true" />Tirar</button>
        </div>}
      </>}

      {(tipo || cuidado) && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => cuidado || passo === 0 ? aoFechar() : ir(passo - 1)}>{cuidado || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{cuidado ? 'Salvar' : passo < 2 ? 'Continuar' : 'Criar o cuidado'}</button>
      </div>}
    </form>
    {cadastrando && <FolhaDoProfissional profissional={null} aoFechar={() => setCadastrando(false)} aoSalvar={setProfissional} />}
    {confirmacao}
  </>;
}

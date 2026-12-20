import { useState } from 'react';
import { RecurrenceEditor } from '@/components/cycles/RecurrenceEditor';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { tentar } from '@/components/liceu/comum';
import { ESFORCOS } from '@/components/liceu/JanelaDoCurso';
import { GRUPOS, MUSAS, SITUACOES_DA_ARTE, TIPOS, musaDe, tipoDe, type Arte, type Esforco, type SituacaoDaArte } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import { Seletor } from '@/components/ui/Seletor';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

/** Cadastro e edição de uma arte. O tipo sugere a musa, a subárea e os campos; tudo continua editável. */
export function JanelaDaArte({ aberta, arte, tipoInicial, aoFechar, aoSalvar }: { aberta: boolean; arte?: Arte; /** Para uma arte nova: o tipo já escolhido (pela musa do friso). */ tipoInicial?: string; aoFechar: () => void; aoSalvar: (id: string) => void }) {
  return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu atelie liceu-janela ds-folha">
      <DialogHeader>
        <DialogTitle>{arte ? 'Editar a arte' : 'Nova arte'}</DialogTitle>
        <DialogDescription>Cada arte tem a sua musa, os seus dias e os seus campos.</DialogDescription>
      </DialogHeader>
      {aberta && <Formulario arte={arte} tipoInicial={tipoInicial} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

function Formulario({ arte, tipoInicial, aoSalvar }: { arte?: Arte; tipoInicial?: string; aoSalvar: (id: string) => void }) {
  const inicial = arte?.tipo ?? tipoInicial ?? 'instrumento';
  const [tipo, setTipo] = useState(inicial), [nome, setNome] = useState(arte?.nome ?? '');
  const [musa, setMusa] = useState(arte?.musa ?? tipoDe(inicial).musa ?? '');
  const [situacao, setSituacao] = useState<SituacaoDaArte>(arte?.situacao ?? 'praticando'), [esforco, setEsforco] = useState<Esforco>(arte?.esforco ?? 1);
  const [agenda, setAgenda] = useState<{ type: RecurrenceType; config: RecurrenceConfig } | null>(arte?.dias?.length ? { type: 'WEEKLY', config: { daysOfWeek: arte.dias } } : null);
  const [minutos, setMinutos] = useState(String(arte?.minutos ?? 30)), [grupo, setGrupo] = useState(arte?.grupo ?? '');
  const [resumo, setResumo] = useState(arte?.resumoAnterior ?? ''), [campos, setCampos] = useState<Record<string, string>>(arte?.campos ?? {}), [erro, setErro] = useState('');
  const info = tipoDe(tipo);

  const trocarTipo = (id: string) => { setTipo(id); setMusa(tipoDe(id).musa ?? ''); };
  const salvar = () => {
    const entrada = {
      nome, tipo, situacao, esforco, musa: musa || undefined, grupo, resumoAnterior: resumo, campos,
      dias: agenda?.type === 'WEEKLY' ? agenda.config.daysOfWeek : undefined, minutos: Number(minutos),
    };
    let id = arte?.id ?? '';
    const falha = tentar(() => { if (arte) useAppStore.getState().updateArte(arte.id, entrada); else id = useAppStore.getState().addArte(entrada).id; });
    if (falha) setErro(falha); else aoSalvar(id);
  };

  return <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={trocarTipo}
      opcoes={GRUPOS.flatMap(grupoDoTipo => TIPOS.filter(item => item.grupo === grupoDoTipo.id).map(item => ({ valor: item.id, rotulo: item.nome, detalhe: grupoDoTipo.nome })))} /></label>
    <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={120} placeholder={`${info.nome}: violão, aquarela, jazz…`} />
      <small>Vazio vale o nome do tipo.</small></label>
    <label className="ds-campo"><span>Musa</span><Seletor rotulo="Musa" value={musa} onChange={setMusa}
      opcoes={[{ valor: '', rotulo: 'Sem musa' }, ...MUSAS.map(item => ({ valor: item.id, rotulo: `${item.nome}, ${item.de}` }))]} /></label>
    <label className="ds-campo"><span>Situação</span><Seletor rotulo="Situação" value={situacao} onChange={valor => setSituacao(valor as SituacaoDaArte)} opcoes={SITUACOES_DA_ARTE.map(item => ({ valor: item.id, rotulo: item.nome }))} />
      <small>Pausar não pune nem avisa atraso.</small></label>
    <label className="ds-campo"><span>Esforço da arte</span><Seletor rotulo="Esforço da arte" value={String(esforco)} onChange={valor => setEsforco(Number(valor) as Esforco)} opcoes={ESFORCOS.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))} />
      <small>Vale para os eventos do Palco, que já nascem com ele. A sessão de prática não muda.</small></label>
    <fieldset className="ds-campo atelie-dias"><legend>Dias de prática (opcional)</legend>
      {agenda ? <RecurrenceEditor value={agenda} onChange={setAgenda} /> : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAgenda({ type: 'WEEKLY', config: { daysOfWeek: [1, 3, 5] } })}>Escolher os dias</button>}
      {agenda && <button type="button" className="ds-elo" onClick={() => setAgenda(null)}>Sem dias marcados</button>}
    </fieldset>
    {agenda && <label className="ds-campo"><span>Minutos por dia</span><input type="number" inputMode="numeric" min={1} max={600} value={minutos} onChange={e => setMinutos(e.target.value)} /></label>}
    {info.campos.map(item => <label key={item.id} className="ds-campo"><span>{item.rotulo}</span><input value={campos[item.id] ?? ''} maxLength={500} onChange={e => setCampos(antes => ({ ...antes, [item.id]: e.target.value }))} /></label>)}
    <label className="ds-campo"><span>Grupo artístico (banda, companhia, coral)</span><input value={grupo} onChange={e => setGrupo(e.target.value)} maxLength={120} />
      <small>Só o nome. As pessoas ficam no Laços.</small></label>
    <label className="ds-campo"><span>Feito antes do cadastro (opcional, não pontua)</span><textarea value={resumo} onChange={e => setResumo(e.target.value)} maxLength={2000} placeholder="Ex.: 3 anos de violão, aulas na escola…" /></label>
    {musaDe(musa) && <small>{musaDe(musa)!.nome} protege {musaDe(musa)!.de}.</small>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
  </form>;
}

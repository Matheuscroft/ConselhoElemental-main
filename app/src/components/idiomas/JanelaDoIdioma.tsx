import { useState } from 'react';
import { Bandeira, BandeiraDe } from './Bandeira';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BANDEIRAS_DO_IDIOMA, CATALOGO, HABILIDADES, bandeiraDe, niveisDe, temMapaPronto, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { ESCALAS } from '@/lib/idiomas/mapa';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

/** `codigo` vazio: um idioma fora do catálogo, com o nome que a pessoa der. */
interface Rascunho { codigo: string; nome: string; motivo: string; nivelDesejado: string; bandeira: string; foco: Habilidade[] }

/** Cadastro e edição de um idioma. Sem `idioma`, é um novo: a pessoa escolhe pela bandeira. */
export function JanelaDoIdioma({ aberta, idioma, aoFechar, aoSalvar }: { aberta: boolean; idioma?: Idioma; aoFechar: () => void; aoSalvar: (salvo: Idioma) => void }) {
  return <Dialog open={aberta} onOpenChange={estaAberta => { if (!estaAberta) aoFechar(); }}>
    <DialogContent className="elemental-system idiomas idiomas-janela">
      <DialogHeader>
        <DialogTitle>{idioma ? `Editar ${idioma.nome}` : 'Novo idioma'}</DialogTitle>
        <DialogDescription>Por que você estuda e aonde quer chegar.</DialogDescription>
      </DialogHeader>
      {aberta && <Formulario idioma={idioma} aoFechar={aoFechar} aoSalvar={aoSalvar} />}
    </DialogContent>
  </Dialog>;
}

/** Montado só com a janela aberta: cada abertura começa do que está salvo. */
function Formulario({ idioma, aoFechar, aoSalvar }: { idioma?: Idioma; aoFechar: () => void; aoSalvar: (salvo: Idioma) => void }) {
  const idiomas = useAppStore(state => state.idiomas);
  const { addIdioma, updateIdioma } = useAppStore.getState();
  const livres = CATALOGO.filter(item => !idiomas.some(outro => outro.codigo === item.codigo));
  const [rascunho, setRascunho] = useState<Rascunho>(() => idioma
    ? { codigo: idioma.codigo ?? '', nome: idioma.nome, motivo: idioma.motivo, nivelDesejado: idioma.nivelDesejado ?? '', bandeira: bandeiraDe(idioma) ?? '', foco: idioma.foco ?? [] }
    : { codigo: livres[0]?.codigo ?? '', nome: '', motivo: '', nivelDesejado: '', bandeira: '', foco: [] });
  const [erro, setErro] = useState('');
  const escala = idioma?.escala ?? CATALOGO.find(item => item.codigo === rascunho.codigo)?.escala ?? 'cefr';
  const niveis = idioma ? niveisDe(idioma) : ESCALAS[escala];

  const opcoes = BANDEIRAS_DO_IDIOMA[rascunho.codigo] ?? [];

  const salvar = () => {
    try {
      const entrada = { codigo: rascunho.codigo || null, nome: rascunho.nome, motivo: rascunho.motivo, nivelDesejado: rascunho.nivelDesejado || null, bandeira: rascunho.bandeira || null, foco: rascunho.foco };
      aoSalvar(idioma ? updateIdioma(idioma.id, entrada) : addIdioma(entrada));
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  };

  return <form className="idiomas-form" onSubmit={event => { event.preventDefault(); salvar(); }}>
    {!idioma && <fieldset className="idiomas-escolha">
      <legend>Idioma</legend>
      {[...livres, { codigo: '', nome: 'Outro' }].map(item => <label key={item.codigo || 'outro'}>
        <input type="radio" name="idioma" value={item.codigo} checked={rascunho.codigo === item.codigo}
          onChange={() => setRascunho({ ...rascunho, codigo: item.codigo, nivelDesejado: '', bandeira: '' })} />
        <Bandeira codigo={item.codigo || null} nome="+" />
        <span>{item.nome}</span>
      </label>)}
    </fieldset>}
    {opcoes.length > 1 && <fieldset className="idiomas-escolha">
      <legend>Bandeira</legend>
      {opcoes.map(item => <label key={item.id}>
        <input type="radio" name="bandeira" value={item.id} checked={(rascunho.bandeira || opcoes[0].id) === item.id} onChange={() => setRascunho({ ...rascunho, bandeira: item.id })} />
        <BandeiraDe id={item.id} />
        <span>{item.nome}</span>
      </label>)}
    </fieldset>}
    {!idioma && temMapaPronto(rascunho.codigo) && <p className="idiomas-nota">Já vem com mapa pronto.</p>}
    {!rascunho.codigo && <label>Nome do idioma<input required maxLength={60} value={rascunho.nome} onChange={event => setRascunho({ ...rascunho, nome: event.target.value })} /></label>}
    <label>Motivo (opcional)<input maxLength={300} placeholder="Ex.: conversar numa viagem" value={rascunho.motivo} onChange={event => setRascunho({ ...rascunho, motivo: event.target.value })} /></label>
    <div role="group" aria-label="O que você quer praticar mais" className="idiomas-foco">
      <span>Quero praticar mais (opcional)</span>
      <div className="idiomas-chips">
        {HABILIDADES.map(item => <button key={item.id} type="button" className="ds-elo" aria-pressed={rascunho.foco.includes(item.id)}
          onClick={() => setRascunho({ ...rascunho, foco: rascunho.foco.includes(item.id) ? rascunho.foco.filter(outra => outra !== item.id) : [...rascunho.foco, item.id] })}>{item.nome}</button>)}
      </div>
    </div>
    <label>Nível desejado (opcional)<select value={rascunho.nivelDesejado} onChange={event => setRascunho({ ...rascunho, nivelDesejado: event.target.value })}>
      <option value="">Sem meta de nível</option>
      {niveis.map(nivel => <option key={nivel} value={nivel}>{rotuloDoNivel(escala, nivel)}</option>)}
    </select></label>
    {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
    <div className="idiomas-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">{idioma ? 'Salvar' : 'Adicionar'}</button>
      <button type="button" className="ds-elo" onClick={aoFechar}>Cancelar</button>
    </div>
  </form>;
}

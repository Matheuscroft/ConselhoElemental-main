import { useState } from 'react';
import { Bandeira, BandeiraDe } from './Bandeira';
import { Folha } from './Folha';
import { Fichas } from './pecas';
import { BANDEIRAS_DO_IDIOMA, CATALOGO, HABILIDADES, bandeiraDe, niveisDe, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { ESCALAS } from '@/lib/idiomas/mapa';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

/** `codigo` vazio: um idioma fora do catálogo, com o nome que a pessoa der. */
interface Rascunho { codigo: string; nome: string; motivo: string; nivelDesejado: string; bandeira: string; foco: Habilidade[] }

/** Cadastro e edição de um idioma. Sem `idioma`, é um novo: a pessoa escolhe pela bandeira. */
export function JanelaDoIdioma({ aberta, idioma, aoFechar, aoSalvar }: { aberta: boolean; idioma?: Idioma; aoFechar: () => void; aoSalvar: (salvo: Idioma) => void }) {
  return <Folha aberta={aberta} aoFechar={aoFechar} titulo={idioma ? `Editar ${idioma.nome}` : 'Novo idioma'} descricao={idioma ? 'Meta, motivo e o que você quer praticar mais.' : 'Só o idioma é preciso. O resto dá para mudar depois.'} mostrarDescricao>
    <Formulario idioma={idioma} aoSalvar={aoSalvar} /></Folha>;
}

/** Montado só com a folha aberta: cada abertura começa do que está salvo. */
function Formulario({ idioma, aoSalvar }: { idioma?: Idioma; aoSalvar: (salvo: Idioma) => void }) {
  const idiomas = useAppStore(state => state.idiomas);
  const { addIdioma, updateIdioma } = useAppStore.getState();
  const livres = CATALOGO.filter(item => !idiomas.some(outro => outro.codigo === item.codigo));
  const [rascunho, setRascunho] = useState<Rascunho>(() => idioma
    ? { codigo: idioma.codigo ?? '', nome: idioma.nome, motivo: idioma.motivo, nivelDesejado: idioma.nivelDesejado ?? '', bandeira: bandeiraDe(idioma) ?? '', foco: idioma.foco ?? [] }
    : { codigo: livres[0]?.codigo ?? '', nome: '', motivo: '', nivelDesejado: '', bandeira: '', foco: [] });
  const [erro, setErro] = useState('');
  const escala = idioma?.escala ?? CATALOGO.find(item => item.codigo === rascunho.codigo)?.escala ?? 'cefr';
  const niveis = idioma ? niveisDe(idioma) : ESCALAS[escala], opcoes = BANDEIRAS_DO_IDIOMA[rascunho.codigo] ?? [];

  const salvar = () => {
    try {
      const entrada = { codigo: rascunho.codigo || null, nome: rascunho.nome, motivo: rascunho.motivo, nivelDesejado: rascunho.nivelDesejado || null, bandeira: rascunho.bandeira || null, foco: rascunho.foco };
      aoSalvar(idioma ? updateIdioma(idioma.id, entrada) : addIdioma(entrada));
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  };

  return <form className="idi-form" onSubmit={event => { event.preventDefault(); salvar(); }}>
    {!idioma && <fieldset className="idi-bandeiras"><legend>Idioma</legend>
      {[...livres, { codigo: '', nome: 'Outro' }].map(item => <label key={item.codigo || 'outro'}>
        <input type="radio" name="idioma" value={item.codigo} checked={rascunho.codigo === item.codigo} onChange={() => setRascunho({ ...rascunho, codigo: item.codigo, nivelDesejado: '', bandeira: '' })} />
        <Bandeira codigo={item.codigo || null} nome="+" /><span>{item.nome}</span></label>)}
    </fieldset>}
    {!rascunho.codigo && <label className="idi-campo ds-campo"><span>Nome do idioma</span><input required maxLength={60} value={rascunho.nome} onChange={event => setRascunho({ ...rascunho, nome: event.target.value })} /></label>}
    {opcoes.length > 1 && <fieldset className="idi-bandeiras" data-pequenas=""><legend>Bandeira</legend>
      {opcoes.map(item => <label key={item.id}>
        <input type="radio" name="bandeira" value={item.id} checked={(rascunho.bandeira || opcoes[0].id) === item.id} onChange={() => setRascunho({ ...rascunho, bandeira: item.id })} />
        <BandeiraDe id={item.id} /><span>{item.nome}</span></label>)}
    </fieldset>}
    <section><h3>Aonde quer chegar</h3><Fichas rotulo="Nível desejado" unica itens={niveis.map(item => ({ id: item, nome: rotuloDoNivel(escala, item) }))} ligadas={rascunho.nivelDesejado ? [rascunho.nivelDesejado] : []}
      aoTocar={nivel => setRascunho({ ...rascunho, nivelDesejado: rascunho.nivelDesejado === nivel ? '' : nivel })} /></section>
    <section><h3>O que quer praticar mais</h3><Fichas rotulo="O que você quer praticar mais" itens={HABILIDADES} ligadas={rascunho.foco} aoTocar={item => setRascunho({ ...rascunho, foco: rascunho.foco.includes(item) ? rascunho.foco.filter(outra => outra !== item) : [...rascunho.foco, item] })} /></section>
    <label className="idi-campo ds-campo"><span>Motivo</span><input maxLength={300} placeholder="Ex.: conversar numa viagem" value={rascunho.motivo} onChange={event => setRascunho({ ...rascunho, motivo: event.target.value })} /></label>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario">{idioma ? 'Salvar' : 'Adicionar'}</button></div>
  </form>;
}

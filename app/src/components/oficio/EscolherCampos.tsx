import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Folha } from '@/components/ui/Folha';
import { Seletor } from '@/components/ui/Seletor';
import { FAMILIAS, TIPOS_DE_CAMPO, familiaDo, type IdDaFamilia, type TipoDeCampo } from '@/lib/oficio/campos';
import type { Oficio } from '@/lib/oficio/jornada';
import { useAppStore } from '@/stores/appStore';
import '@/pages/oficio.css';
import './campos.css';

const nomeDoTipo = (tipo: TipoDeCampo) => TIPOS_DE_CAMPO.find(item => item[0] === tipo)![1].toLocaleLowerCase('pt-BR');

function NovoCampo({ oficioId }: { oficioId: string }) {
  const [nome, setNome] = useState(''), [tipo, setTipo] = useState<TipoDeCampo>('numero'), [opcoes, setOpcoes] = useState(''), [erro, setErro] = useState('');
  return <form className="oficio-novo-campo" noValidate onSubmit={evento => {
    evento.preventDefault();
    try { useAppStore.getState().criarCampoDoOficio(oficioId, { nome, tipo, opcoes: opcoes.split(',') }); setNome(''); setOpcoes(''); setErro(''); }
    catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível criar.'); }
  }}>
    <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={40} placeholder="Ex.: obra, clientes, quilômetros" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
    <label className="ds-campo"><span>O que se anota</span><Seletor rotulo="O que se anota" value={tipo} onChange={valor => setTipo(valor as TipoDeCampo)} opcoes={TIPOS_DE_CAMPO.map(([valor, rotulo]) => ({ valor, rotulo }))} /></label>
    {tipo === 'escolha' && <label className="ds-campo"><span>Opções, separadas por vírgula</span><input value={opcoes} maxLength={250} placeholder="Ex.: loja, rua, casa" onChange={evento => { setOpcoes(evento.target.value); setErro(''); }} /></label>}
    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="secundario"><Plus size={16} aria-hidden="true" />Criar campo</button>
  </form>;
}

/** Quais campos aparecem no dia deste ofício: a família, o que fica ligado e os campos da pessoa. */
export function EscolherCampos({ oficio, aoFechar }: { oficio: Oficio; aoFechar: () => void }) {
  const loja = useAppStore.getState(), familia = familiaDo(oficio), daProfissao = familiaDo({ profissao: oficio.profissao }), proprios = oficio.campos?.proprios ?? [];
  return <Folha titulo="Campos do trabalho" descricao="Escolha o que anotar no dia. Nada aqui muda os pontos, e o que já foi anotado fica guardado." aoFechar={aoFechar}>
    <div className="oficio oficio-escolher">
      <label className="ds-campo"><span>Área do trabalho</span><Seletor rotulo="Área do trabalho" value={familia?.id ?? 'nenhuma'}
        onChange={valor => loja.escolherFamiliaDoOficio(oficio.id, valor === (daProfissao?.id ?? 'nenhuma') ? null : valor as IdDaFamilia | 'nenhuma')}
        opcoes={[...FAMILIAS.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.exemplo })), { valor: 'nenhuma', rotulo: 'Outra', detalhe: 'só os campos que eu criar' }]} /></label>
      {familia && <fieldset className="oficio-ligar"><legend>Aparecem no dia</legend>{familia.campos.map(campo => <label key={campo.id} className="oficio-marca">
        <input type="checkbox" checked={!oficio.campos?.desligados?.includes(campo.id)} onChange={evento => loja.ligarCampoDoOficio(oficio.id, campo.id, evento.target.checked)} />{campo.nome}</label>)}</fieldset>}
      {proprios.length > 0 && <div><h3>Seus campos</h3><ul className="oficio-lista oficio-fios">{proprios.map(campo => <li key={campo.id}><span>{campo.nome} <small className="oficio-dica">{nomeDoTipo(campo.tipo)}</small></span>
        <button type="button" className="ds-elo" aria-label={`Tirar o campo ${campo.nome}`} onClick={() => loja.tirarCampoDoOficio(oficio.id, campo.id)}><Trash2 size={14} aria-hidden="true" />Tirar</button></li>)}</ul></div>}
      <div><h3>Criar um campo seu</h3><NovoCampo oficioId={oficio.id} /></div>
    </div>
  </Folha>;
}

import { useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ANTECEDENCIAS, NUMERO_MAX, ORGAO_MAX, TIPOS_DE_DOCUMENTO, deOutraPessoa, donoDo, numeroEscondido, tipoDoDocumento, tipoPorId, validadeFalada, type Documento } from '@/lib/documentos/regras';
import { pessoasDe } from '@/lib/lacos/tipos';
import { LIMITES, type TipoDeDocumento } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

const MEU = '', OUTRA = 'outra';

/** Cadastrar ou ajustar. Só o nome é obrigatório; fotos e PDF entram pela ficha, depois de guardar. */
export function FolhaDoDocumento({ documento, aoFechar, aoGuardar }: { documento?: Documento; aoFechar: () => void; aoGuardar: (guardado: Documento) => void }) {
  const lacos = useAppStore(state => state.lacosItens), hoje = dailyDateKey(new Date()), ficha = documento?.ficha;
  // Quem está guardado no Laços só aparece se já estava escolhido.
  const pessoas = pessoasDe(lacos).filter(pessoa => !pessoa.guardada || pessoa.id === ficha?.pessoaId);
  const [tipo, setTipo] = useState<TipoDeDocumento | undefined>(documento && tipoDoDocumento(documento)), [nome, setNome] = useState(documento?.nome ?? '');
  const [quem, setQuem] = useState(pessoas.some(pessoa => pessoa.id === ficha?.pessoaId) ? ficha!.pessoaId! : documento && deOutraPessoa(documento) ? OUTRA : MEU), [dono, setDono] = useState(documento ? donoDo(documento, lacos) : '');
  const [numero, setNumero] = useState(ficha?.numero ?? ''), [mudando, setMudando] = useState(!ficha?.numero);
  const [vence, setVence] = useState(documento?.documento?.vence ?? ''), [avisar, setAvisar] = useState(documento?.documento?.avisar ?? 30);
  const [emissao, setEmissao] = useState(ficha?.emissao ?? ''), [orgao, setOrgao] = useState(ficha?.orgao ?? ''), [nota, setNota] = useState(documento?.nota ?? ''), [erro, setErro] = useState('');
  const mudar = <T,>(por: (valor: T) => void) => (valor: T) => { por(valor); setErro(''); };
  const escolherTipo = (novo: TipoDeDocumento) => {
    // O nome acompanha o tipo enquanto a pessoa não escreveu o dela.
    if (!nome.trim() || (tipo && nome === tipoPorId(tipo).nome)) setNome(tipoPorId(novo).nome);
    if (!vence) setAvisar(tipoPorId(novo).avisar);
    setTipo(novo); setErro('');
  };
  const salvar = () => {
    if (quem === OUTRA && !dono.trim()) return setErro('Diga de quem é.');
    const escolhida = pessoas.find(pessoa => pessoa.id === quem);
    let guardado: Documento | undefined;
    const falha = tentar(() => {
      guardado = useAppStore.getState().guardarDocumento({ nome, tipo, numero, orgao, emissao, vence, avisar, nota, pessoaId: escolhida?.id, dono: escolhida?.apelido ?? (quem === OUTRA ? dono : undefined) }, documento?.id);
    });
    if (falha || !guardado) setErro(falha); else aoGuardar(guardado);
  };
  return <Folha titulo={documento ? 'Ajustar documento' : 'Novo documento'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Tipo de documento">{TIPOS_DE_DOCUMENTO.map(item => <button key={item.id} type="button" aria-pressed={tipo === item.id} onClick={() => escolherTipo(item.id)}>{item.curto}</button>)}</div>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Passaporte" onChange={evento => mudar(setNome)(evento.target.value)} /></label>
      <label className="ds-campo"><span>De quem é</span><Seletor rotulo="De quem é" value={quem} onChange={mudar(setQuem)}
        opcoes={[{ valor: MEU, rotulo: 'Meu' }, ...pessoas.map(pessoa => ({ valor: pessoa.id, rotulo: pessoa.apelido })), { valor: OUTRA, rotulo: 'De outra pessoa' }]} /></label>
      {quem === OUTRA && <label className="ds-campo"><span>Nome da pessoa</span><input value={dono} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => mudar(setDono)(evento.target.value)} /></label>}
      {mudando ? <label className="ds-campo"><span>Número (opcional)</span><input value={numero} maxLength={NUMERO_MAX} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={evento => mudar(setNumero)(evento.target.value)} /></label>
        : <div className="ds-campo"><span>Número</span><p className="doc-escondido"><span>{numeroEscondido(numero)}</span><button type="button" className="ds-elo" onClick={() => setMudando(true)}>Mostrar e mudar</button></p></div>}
      <div className="ds-campo"><span>Vale até (opcional)</span><CampoDeData rotulo="Vale até" value={vence} vazio="Não vence" onChange={mudar(setVence)} /></div>
      {vence && <label className="ds-campo"><span>Avisar antes</span><Seletor rotulo="Avisar antes" value={String(avisar)} onChange={valor => mudar(setAvisar)(Number(valor))} opcoes={ANTECEDENCIAS.map(item => ({ valor: String(item.dias), rotulo: item.nome }))} /></label>}
      <div className="ds-campo"><span>Emitido em (opcional)</span><CampoDeData rotulo="Emitido em" value={emissao} max={hoje} vazio="Sem data" onChange={mudar(setEmissao)} /></div>
      <label className="ds-campo"><span>Quem emitiu (opcional)</span><input value={orgao} maxLength={ORGAO_MAX} autoComplete="off" placeholder="Polícia Federal" onChange={evento => mudar(setOrgao)(evento.target.value)} /></label>
      <label className="ds-campo"><span>Observação (opcional)</span><input value={nota} maxLength={LIMITES.nota} autoComplete="off" placeholder="O original está na gaveta do quarto" onChange={evento => mudar(setNota)(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

/** Renovou: entra o que mudou, e o que valia até aqui fica guardado com os arquivos dele. */
export function FolhaDeRenovar({ documento, aoFechar, aoRenovar }: { documento: Documento; aoFechar: () => void; aoRenovar: () => void }) {
  const hoje = dailyDateKey(new Date()), [vence, setVence] = useState(''), [numero, setNumero] = useState(''), [emissao, setEmissao] = useState(''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().renovarDocumento(documento.id, { vence, numero, emissao })); setErro(falha); if (!falha) aoRenovar(); };
  return <Folha titulo={`Renovar ${documento.nome}`} descricao="O de agora fica guardado em Anteriores, com as fotos e os PDF dele." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      {documento.documento && <p className="liceu-nota">{validadeFalada(documento.documento, hoje)}</p>}
      <div className="ds-campo"><span>O novo vale até</span><CampoDeData rotulo="O novo vale até" value={vence} vazio="Não vence" onChange={dia => { setVence(dia); setErro(''); }} /></div>
      <label className="ds-campo"><span>Novo número</span><input value={numero} maxLength={NUMERO_MAX} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={documento.ficha?.numero ? 'Vazio, continua o mesmo' : ''} onChange={evento => { setNumero(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Emitido em (opcional)</span><CampoDeData rotulo="Emitido em" value={emissao} max={hoje} vazio="Sem data" onChange={dia => { setEmissao(dia); setErro(''); }} /></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Renovar</button>
    </form>
  </Folha>;
}

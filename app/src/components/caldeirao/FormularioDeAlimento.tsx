import { useState } from 'react';
import { CAMPOS_DO_ROTULO, caloriasEstranhas, type Alimento, type Base, type EntradaDeAlimento, type Nutrientes } from '@/lib/alimentacao/alimentos';
import type { RascunhoDeAlimento } from '@/lib/alimentacao/codigo';
import { useAppStore } from '@/stores/appStore';
import { LerRotulo } from './LerRotulo';
import { Seletor } from '@/components/ui/Seletor';

const numero = (texto: string): number | null => texto.trim() === '' ? null : Number(texto.replace(',', '.'));
const texto = (valor: number | null | undefined) => valor === null || valor === undefined ? '' : String(valor).replace('.', ',');

/** O cadastro imita a tabela nutricional do rótulo, na coluna "por 100 g" ou "por 100 ml", para copiar linha por linha. */
export function FormularioDeAlimento({ editando, inicial, nomeInicial = '', aoSalvar }: {
  editando?: Alimento; /** O que o código de barras ou a foto trouxeram, para conferir. */ inicial?: RascunhoDeAlimento;
  nomeInicial?: string; aoSalvar: (alimento: Alimento) => void;
}) {
  const fonte: RascunhoDeAlimento | undefined = editando ?? inicial;
  const [nome, setNome] = useState(fonte?.nome || nomeInicial);
  const [marca, setMarca] = useState(fonte?.marca ?? '');
  const [base, setBase] = useState<Base>(fonte?.base ?? 'g');
  const [valores, setValores] = useState<Record<string, string>>(() => Object.fromEntries(CAMPOS_DO_ROTULO.map(campo => [campo.id, texto(fonte?.[campo.id])])));
  const [medidas, setMedidas] = useState(() => (fonte?.medidas?.length ? fonte.medidas : [{ nome: '', quantidade: 0 }]).map(item => ({ nome: item.nome, quantidade: texto(item.quantidade || null) })));
  const [erro, setErro] = useState('');
  const [lidoDaFoto, setLidoDaFoto] = useState(false);

  const nutrientes = Object.fromEntries(CAMPOS_DO_ROTULO.map(campo => [campo.id, numero(valores[campo.id])])) as unknown as Nutrientes;
  const estranhas = numero(valores.kcal) === null ? null : caloriasEstranhas(nutrientes);
  const mudarMedida = (indice: number, patch: { nome?: string; quantidade?: string }) => setMedidas(atual => atual.map((item, i) => i === indice ? { ...item, ...patch } : item));

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const entrada: EntradaDeAlimento = { ...nutrientes, nome, marca, base, codigo: fonte?.codigo, medidas: medidas.map(item => ({ nome: item.nome, quantidade: numero(item.quantidade) ?? 0 })) };
    try { aoSalvar(useAppStore.getState().savePantryFood(entrada, editando?.id)); }
    catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  /** O que a foto leu entra nos campos; nome e marca já digitados ficam. */
  const preencher = (lido: RascunhoDeAlimento) => {
    if (lido.nome && !nome.trim()) setNome(lido.nome);
    if (lido.base) setBase(lido.base);
    setValores(Object.fromEntries(CAMPOS_DO_ROTULO.map(campo => [campo.id, texto(lido[campo.id])])));
    if (lido.medidas?.length) setMedidas(lido.medidas.map(item => ({ nome: item.nome, quantidade: texto(item.quantidade) })));
    setLidoDaFoto(true);
  };

  return <form className="caldeirao-form" onSubmit={salvar} noValidate>
    <LerRotulo aoLer={preencher} />
    {lidoDaFoto && <p className="caldeirao-aviso" role="status">Preenchido pela foto. Confira número por número com o rótulo antes de salvar.</p>}
    <label className="ds-campo"><span>Nome</span><input value={nome} onChange={event => setNome(event.target.value)} maxLength={80} required /></label>
    <label className="ds-campo"><span>Marca (opcional)</span><input value={marca} onChange={event => setMarca(event.target.value)} maxLength={60} /></label>

    <fieldset className="caldeirao-rotulo">
      <legend>Informação nutricional</legend>
      <div className="caldeirao-linha"><span>Os valores abaixo são por</span>
        <Seletor forma="trilho" rotulo="Os valores são por 100 g ou 100 ml" value={base} onChange={valor => setBase(valor as Base)} opcoes={[{ valor: 'g', rotulo: '100 g' }, { valor: 'ml', rotulo: '100 ml' }]} /></div>
      {CAMPOS_DO_ROTULO.map(campo => <label key={campo.id} className="caldeirao-linha" data-recuo={campo.recuo ? '' : undefined}>
        <span>{campo.nome} ({campo.unidade})</span>
        <input inputMode="decimal" value={valores[campo.id]} onChange={event => setValores(atual => ({ ...atual, [campo.id]: event.target.value }))} required={campo.id === 'kcal'} />
      </label>)}
    </fieldset>
    {estranhas !== null && <p className="caldeirao-aviso" role="status">As calorias parecem diferentes dos macros (que dão cerca de {estranhas} kcal). Vale conferir o rótulo; dá para salvar assim mesmo.</p>}

    <fieldset className="caldeirao-rotulo">
      <legend>Porção e medidas (opcional)</legend>
      {medidas.map((medida, indice) => <div key={indice} className="caldeirao-medida">
        <input aria-label={`Nome da medida ${indice + 1}`} placeholder={indice === 0 ? '1 fatia' : '1 colher de sopa'} maxLength={40} value={medida.nome} onChange={event => mudarMedida(indice, { nome: event.target.value })} />
        <input aria-label={`Quantos ${base} tem a medida ${indice + 1}`} inputMode="decimal" placeholder={base} value={medida.quantidade} onChange={event => mudarMedida(indice, { quantidade: event.target.value })} />
      </div>)}
      {medidas.length < 6 && <button type="button" className="ds-elo" onClick={() => setMedidas(atual => [...atual, { nome: '', quantidade: '' }])}>Outra medida</button>}
    </fieldset>

    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar na despensa</button>
  </form>;
}

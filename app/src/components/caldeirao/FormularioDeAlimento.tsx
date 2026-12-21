import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CAMPOS_DO_ROTULO, caloriasEstranhas, type Alimento, type Base, type EntradaDeAlimento, type Nutrientes } from '@/lib/alimentacao/alimentos';
import type { RascunhoDeAlimento } from '@/lib/alimentacao/codigo';
import { useAppStore } from '@/stores/appStore';
import { LerRotulo } from './LerRotulo';
import { Seletor } from '@/components/ui/Seletor';
import './rotulo-vivo.css';

const numero = (texto: string): number | null => texto.trim() === '' ? null : Number(texto.replace(',', '.'));
const texto = (valor: number | null | undefined) => valor === null || valor === undefined ? '' : String(valor).replace('.', ',');
const valido = (valor: number | null): valor is number => valor !== null && Number.isFinite(valor) && valor >= 0;
const mostrar = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: valor < 10 ? 1 : 0 });

/** Atalhos para as medidas mais comuns; a porção da embalagem entra sempre como a primeira.
 *  O nome vai sem o "1": o app já escreve "1 copo", "2 × copo" ao lançar. */
const ATALHOS = [
  { nome: 'porção', rotulo: 'Porção da embalagem', primeira: true },
  { nome: 'copo', rotulo: 'Copo' },
  { nome: 'colher de sopa', rotulo: 'Colher de sopa' },
  { nome: 'unidade', rotulo: 'Unidade' },
] as const;
/** "1 fatia" digitado vira "fatia", para não aparecer "1 1 fatia" depois. */
const semUm = (nome: string) => nome.trim().replace(/^1\s+/, '');

/** O cadastro imita a tabela nutricional do rótulo, na coluna "por 100 g" ou "por 100 ml", para copiar linha por linha.
 *  Enquanto a pessoa digita, o resumo e a conta de cada medida mostram o que vai ficar salvo. */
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
  const quantidades = useRef<Array<HTMLInputElement | null>>([]);
  const focarDepois = useRef<number | null>(null);

  const nutrientes = Object.fromEntries(CAMPOS_DO_ROTULO.map(campo => [campo.id, numero(valores[campo.id])])) as unknown as Nutrientes;
  const estranhas = numero(valores.kcal) === null ? null : caloriasEstranhas(nutrientes);
  const mudarMedida = (indice: number, patch: { nome?: string; quantidade?: string }) => setMedidas(atual => atual.map((item, i) => i === indice ? { ...item, ...patch } : item));
  const kcal = numero(valores.kcal);

  /** "por 100 ml: 45 kcal · P 1 g · C 7 g · G 1,5 g", só com o que já foi preenchido. */
  const resumo = valido(kcal) ? [
    `${mostrar(kcal)} kcal`,
    ...([['P', nutrientes.proteina], ['C', nutrientes.carbo], ['G', nutrientes.gordura]] as const)
      .filter(([, valor]) => valido(valor)).map(([letra, valor]) => `${letra} ${mostrar(valor as number)} g`),
  ].join(' · ') : null;

  const usarAtalho = (atalho: typeof ATALHOS[number]) => {
    const vazia = medidas.findIndex(item => !item.nome.trim() && !item.quantidade.trim());
    let indice: number;
    if ('primeira' in atalho && atalho.primeira) {
      indice = 0;
      if (vazia === 0) setMedidas(atual => atual.map((item, i) => i === 0 ? { ...item, nome: atalho.nome } : item));
      else setMedidas(atual => [{ nome: atalho.nome, quantidade: '' }, ...atual.filter(item => item.nome.trim() || item.quantidade.trim())]);
    } else if (vazia >= 0) {
      indice = vazia;
      mudarMedida(vazia, { nome: atalho.nome });
    } else {
      indice = medidas.length;
      setMedidas(atual => [...atual, { nome: atalho.nome, quantidade: '' }]);
    }
    focarDepois.current = indice;
    requestAnimationFrame(() => { if (focarDepois.current !== null) quantidades.current[focarDepois.current]?.focus(); focarDepois.current = null; });
  };
  const nomesUsados = new Set(medidas.map(item => semUm(item.nome).toLowerCase()));
  const atalhos = ATALHOS.filter(atalho => !nomesUsados.has(atalho.nome));
  const cabeOutra = medidas.length < 6;

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const entrada: EntradaDeAlimento = { ...nutrientes, nome, marca, base, codigo: fonte?.codigo, medidas: medidas.map(item => ({ nome: semUm(item.nome), quantidade: numero(item.quantidade) ?? 0 })) };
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

  return <form className="caldeirao-form rotulo-vivo" onSubmit={salvar} noValidate>
    <LerRotulo aoLer={preencher} />
    {lidoDaFoto && <p className="caldeirao-aviso" role="status">Preenchido pela foto. Confira número por número com o rótulo antes de salvar.</p>}

    <section className="rotulo-bloco" aria-labelledby="rotulo-o-que">
      <h3 id="rotulo-o-que" className="rotulo-titulo">O que é</h3>
      <label className="ds-campo"><span>Nome</span><input value={nome} onChange={event => setNome(event.target.value)} maxLength={80} required /></label>
      <label className="ds-campo"><span>Marca (opcional)</span><input value={marca} onChange={event => setMarca(event.target.value)} maxLength={60} /></label>
    </section>

    <fieldset className="rotulo-tabela">
      <legend className="rotulo-titulo">Informação nutricional</legend>
      <p className="rotulo-dica">Copie da tabela da embalagem, linha por linha. Só as calorias são obrigatórias.</p>
      <div className="rotulo-base">
        <span>Valores por</span>
        <Seletor forma="trilho" rotulo="Os valores são por 100 g ou 100 ml" value={base} onChange={valor => setBase(valor as Base)} opcoes={[{ valor: 'g', rotulo: '100 g' }, { valor: 'ml', rotulo: '100 ml' }]} />
      </div>
      <div className="rotulo-linhas">
        {CAMPOS_DO_ROTULO.map(campo => <label key={campo.id} className="rotulo-linha" data-recuo={campo.recuo ? '' : undefined}>
          <span className="rotulo-nome">{campo.nome}{campo.id === 'kcal' && <em className="rotulo-obrigatorio">obrigatório</em>}</span>
          <span className="rotulo-valor">
            <input inputMode="decimal" value={valores[campo.id]} aria-label={`${campo.nome} em ${campo.unidade}`} aria-required={campo.id === 'kcal' || undefined}
              onChange={event => setValores(atual => ({ ...atual, [campo.id]: event.target.value }))} />
            <span className="rotulo-unidade" aria-hidden="true">{campo.unidade}</span>
          </span>
        </label>)}
      </div>
      <p className="rotulo-resumo" aria-live="polite" data-vazio={resumo ? undefined : ''}>
        {resumo ? <><span>Por 100 {base}</span><strong>{resumo}</strong></> : 'Preencha ao menos as calorias para ver o resumo.'}
      </p>
    </fieldset>
    {estranhas !== null && <p className="caldeirao-aviso" role="status">As calorias parecem diferentes dos macros (que dão cerca de {estranhas} kcal). Vale conferir o rótulo; dá para salvar assim mesmo.</p>}

    <fieldset className="rotulo-tabela rotulo-porcoes">
      <legend className="rotulo-titulo">Porção e medidas <small>(opcional)</small></legend>
      <p className="rotulo-dica">Assim você lança "1 copo" em vez de pesar. No rótulo, a porção aparece como "Porção de 200 ml (1 copo)": a medida é "copo" e tem 200 ml.</p>
      {atalhos.length > 0 && cabeOutra && <div className="rotulo-atalhos" role="group" aria-label="Atalhos de medida">
        {atalhos.map(atalho => <button key={atalho.nome} type="button" onClick={() => usarAtalho(atalho)}>{atalho.rotulo}</button>)}
      </div>}
      <ul className="rotulo-medidas">
        {medidas.map((medida, indice) => {
          const quanto = numero(medida.quantidade);
          const conta = valido(kcal) && quanto !== null && quanto > 0 ? kcal * quanto / 100 : null;
          return <li key={indice} className="rotulo-medida">
            <label><span>Medida</span>
              <input placeholder={indice === 0 ? 'fatia' : 'colher de sopa'} maxLength={40} value={medida.nome} onChange={event => mudarMedida(indice, { nome: event.target.value })} /></label>
            <label><span>Quanto tem ({base})</span>
              <input ref={elemento => { quantidades.current[indice] = elemento; }} inputMode="decimal" placeholder={base === 'ml' ? '200' : '30'} value={medida.quantidade}
                onChange={event => mudarMedida(indice, { quantidade: event.target.value })} /></label>
            {medidas.length > 1 && <button type="button" className="rotulo-tirar" aria-label={`Tirar a medida ${semUm(medida.nome) || indice + 1}`}
              onClick={() => setMedidas(atual => atual.filter((_, i) => i !== indice))}><X size={18} aria-hidden="true" /></button>}
            <p className="rotulo-conta" aria-live="polite">{conta !== null ? `${semUm(medida.nome) ? `1 ${semUm(medida.nome)}` : 'Essa medida'} = ${mostrar(conta)} kcal` : ''}</p>
          </li>;
        })}
      </ul>
      {cabeOutra && <button type="button" className="ds-elo" onClick={() => setMedidas(atual => [...atual, { nome: '', quantidade: '' }])}>Outra medida</button>}
    </fieldset>

    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar na despensa</button>
  </form>;
}

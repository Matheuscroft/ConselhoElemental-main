import { useEffect, useId, useMemo, useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { buscarCidades, carregarCidades, type ListaDeCidades } from '@/lib/astrologia/cidades';
import { instanteDe, textoDoDeslocamento } from '@/lib/astrologia/fuso';
import { APELIDO_MAXIMO } from '@/lib/astrologia/relacoes';
import { ANO_MINIMO, horaValida, lerCidade, lerData, type AstrologiaSettings, type Cidade } from '@/lib/astrologia/nascimento';

interface Props {
  dados: AstrologiaSettings;
  nascimento: string | null;
  onSalvar: (data: string, novos: Omit<AstrologiaSettings, 'nascimento'>, apelido: string) => void;
  onCancelar?: () => void;
  /** Presente quando o cadastro é de outra pessoa; `apelido` vazio numa pessoa nova. */
  pessoa?: { apelido: string };
}

const nomeDaCidade = (cidade: Cidade) => [cidade.nome, cidade.regiao].filter(Boolean).join(', ');
const fusos = (): string[] => (Intl as { supportedValuesOf?: (chave: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
const numero = (texto: string) => texto.trim() ? Number(texto.trim().replace(',', '.')) : NaN;

export function CadastroDoNascimento({ dados, nascimento, onSalvar, onCancelar, pessoa }: Props) {
  const id = useId();
  const [apelido, setApelido] = useState(pessoa?.apelido ?? '');
  const [data, setData] = useState(nascimento ?? '');
  const [hora, setHora] = useState(dados.hora ?? '');
  const [semHora, setSemHora] = useState(dados.semHora ?? false);
  const [cidade, setCidade] = useState<Cidade | null>(dados.cidade ?? null);
  const [segunda, setSegunda] = useState(dados.ocorrencia === 'segunda');
  const [busca, setBusca] = useState('');
  const [lista, setLista] = useState<ListaDeCidades | null>(null);
  const [falhouALista, setFalhouALista] = useState(false);
  const [aMao, setAMao] = useState(false);
  const [manual, setManual] = useState({ nome: '', latitude: '', longitude: '', fuso: 'America/Sao_Paulo' });
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    carregarCidades().then(resultado => { if (vivo) setLista(resultado); }, () => { if (vivo) setFalhouALista(true); });
    return () => { vivo = false; };
  }, []);

  const achadas = useMemo(() => lista ? buscarCidades(lista, busca) : [], [lista, busca]);
  const opcoesDeFuso = useMemo(() => fusos(), []);
  const manualLida = lerCidade({ nome: manual.nome, regiao: '', latitude: numero(manual.latitude), longitude: numero(manual.longitude), fuso: manual.fuso });
  const escolhida = aMao ? manualLida : cidade;

  const quando = lerData(data);
  const virada = !semHora && quando && horaValida(hora) && escolhida
    ? instanteDe({ ...quando, hora: Number(hora.slice(0, 2)), minuto: Number(hora.slice(3)) }, escolhida.fuso, segunda ? 'segunda' : 'primeira')
    : null;

  const salvar = (event: React.FormEvent) => {
    event.preventDefault();
    if (pessoa && !apelido.trim()) return setErro('Dê um apelido para reconhecer essa pessoa.');
    if (!quando) return setErro(`Informe uma data de nascimento entre ${ANO_MINIMO} e hoje.`);
    if (!semHora && !horaValida(hora)) return setErro('Informe a hora ou marque "Não sei a hora".');
    if (aMao && !manualLida) return setErro('Confira o nome, a latitude (de -90 a 90), a longitude (de -180 a 180) e o fuso.');
    if (!semHora && !escolhida) return setErro(`Escolha a cidade onde ${pessoa ? 'essa pessoa' : 'você'} nasceu. Ela define o fuso e o horizonte.`);
    onSalvar(data, {
      ...(semHora ? { semHora: true } : { hora }),
      ...(escolhida ? { cidade: escolhida } : {}),
      ...(virada?.situacao === 'repetida' && segunda ? { ocorrencia: 'segunda' as const } : {}),
    }, apelido.trim());
  };

  return <form className="astro-cadastro" onSubmit={salvar} noValidate aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`}>{pessoa ? 'Dados da pessoa' : 'Dados do seu nascimento'}</h2>
    <p className="astro-nota">{pessoa
      ? 'Cadastre com o conhecimento dela. Fica só na sua conta, não é enviado a ninguém e pode ser apagado quando você quiser.'
      : 'O cálculo é feito neste aparelho. A data, a hora e a cidade ficam na sua conta, para o mapa abrir nos outros aparelhos, e podem ser apagadas quando você quiser.'}</p>

    {pessoa && <>
      <label htmlFor={`${id}-apelido`}>Apelido (não precisa do nome completo)</label>
      <input id={`${id}-apelido`} autoComplete="off" maxLength={APELIDO_MAXIMO} value={apelido} onChange={event => { setApelido(event.target.value); setErro(''); }} />
    </>}

    <label htmlFor={`${id}-data`}>Data</label>
    <CampoDeData id={`${id}-data`} rotulo="Data" required min={`${ANO_MINIMO}-01-01`} value={data} onChange={valor => { setData(valor); setErro(''); }} />

    <div className="astro-hora"><span id={`${id}-hora-rotulo`}>Hora, como está na certidão</span>
      {semHora ? <p className="astro-nota">Sem hora.</p>
        : <CarrosselDeHora rotulo="Hora de nascimento" value={hora} onChange={valor => { setHora(valor); setErro(''); }} />}</div>
    <label className="astro-marcar">
      <input type="checkbox" checked={semHora} onChange={event => { setSemHora(event.target.checked); setErro(''); }} />
      Não sei a hora
    </label>
    {semHora && <p className="astro-nota">Sem a hora o mapa mostra os astros e os aspectos. Ascendente, Meio do Céu e casas ficam de fora.</p>}

    {!aMao ? <div className="astro-cidade">
      <label htmlFor={`${id}-cidade`}>Cidade{semHora && ' (se souber)'}</label>
      {cidade ? <p className="astro-escolhida"><span>{nomeDaCidade(cidade)}</span><button type="button" onClick={() => { setCidade(null); setBusca(''); }}>Trocar</button></p>
        : <>
          <input id={`${id}-cidade`} type="search" autoComplete="off" placeholder="Digite o começo do nome" value={busca} onChange={event => { setBusca(event.target.value); setErro(''); }} />
          {achadas.length > 0 && <ul aria-label="Cidades encontradas">{achadas.map(item => <li key={`${item.nome}-${item.latitude}-${item.longitude}`}>
            <button type="button" onClick={() => setCidade(item)}>{nomeDaCidade(item)}</button>
          </li>)}</ul>}
          <p className="astro-nota" aria-live="polite">{falhouALista ? 'Não foi possível carregar a lista de cidades. Informe as coordenadas à mão.'
            : !lista && busca ? 'Carregando as cidades…' : busca.trim().length >= 2 && !achadas.length ? 'Nenhuma cidade com esse nome na lista.' : ''}</p>
        </>}
      <button type="button" className="astro-link" onClick={() => setAMao(true)}>{pessoa ? 'Não achei a cidade' : 'Não achei minha cidade'}</button>
    </div> : <fieldset className="astro-manual">
      <legend>Cidade informada à mão</legend>
      <label htmlFor={`${id}-nome`}>Nome do lugar</label>
      <input id={`${id}-nome`} value={manual.nome} onChange={event => setManual({ ...manual, nome: event.target.value })} />
      <label htmlFor={`${id}-lat`}>Latitude, em graus (sul é negativo)</label>
      <input id={`${id}-lat`} inputMode="text" placeholder="-8,05" value={manual.latitude} onChange={event => setManual({ ...manual, latitude: event.target.value })} />
      <label htmlFor={`${id}-lon`}>Longitude, em graus (oeste é negativo)</label>
      <input id={`${id}-lon`} inputMode="text" placeholder="-34,88" value={manual.longitude} onChange={event => setManual({ ...manual, longitude: event.target.value })} />
      <label htmlFor={`${id}-fuso`}>Fuso do lugar</label>
      <input id={`${id}-fuso`} list={`${id}-fusos`} value={manual.fuso} onChange={event => setManual({ ...manual, fuso: event.target.value })} />
      <datalist id={`${id}-fusos`}>{opcoesDeFuso.map(fuso => <option key={fuso} value={fuso} />)}</datalist>
      <button type="button" className="astro-link" onClick={() => setAMao(false)}>Voltar para a lista de cidades</button>
    </fieldset>}

    {virada?.situacao === 'repetida' && <fieldset className="astro-manual">
      <legend>Nesse dia o relógio voltou e essa hora aconteceu duas vezes. Qual foi?</legend>
      <label className="astro-marcar"><input type="radio" name={`${id}-virada`} checked={!segunda} onChange={() => setSegunda(false)} />A primeira, ainda no horário de verão</label>
      <label className="astro-marcar"><input type="radio" name={`${id}-virada`} checked={segunda} onChange={() => setSegunda(true)} />A segunda, já no horário comum</label>
    </fieldset>}
    {virada?.situacao === 'pulada' && <p className="astro-aviso">Nesse dia o relógio adiantou e essa hora não existiu. O mapa usa {textoDoDeslocamento(virada.deslocamentoMinutos)}, como se o relógio já tivesse saltado. Confira a certidão.</p>}

    {erro && <p className="astro-erro" role="alert">{erro}</p>}
    <div className="astro-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">{pessoa ? 'Salvar' : 'Ver meu mapa'}</button>
      {onCancelar && <button type="button" data-tipo="secundario" className="ds-botao" onClick={onCancelar}>Cancelar</button>}
    </div>
    <p className="astro-nota">Cidades: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>, licença <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, com recorte e ajustes.</p>
  </form>;
}

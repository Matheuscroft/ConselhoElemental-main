import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { dataCurta } from '@/components/liceu/comum';
import { ORIGENS, lerOrigens, nomeDaOrigem, reunir, type OrigemDoTrecho } from '@/lib/meu-diario/regras';
import { useAppStore } from '@/stores/appStore';

const POR_VEZ = 30, CHAVE = 'diario:reunidos';
// A escolha fica no aparelho, como a de esconder valores do Cofre: num celular emprestado, o íntimo volta desligado.
const ler = () => { try { return lerOrigens(JSON.parse(localStorage.getItem(CHAVE) ?? 'null')); } catch { return lerOrigens(null); } };
const guardar = (origens: readonly OrigemDoTrecho[]) => { try { localStorage.setItem(CHAVE, JSON.stringify(origens)); } catch { /* sem armazenamento: vale só a tela */ } };

/** O que a pessoa já escreveu pelo app, num lugar só. Só leitura: para mudar, abre-se o lugar de origem. */
export function Reunidos() {
  const fontes = useAppStore(useShallow(({ listasItens, books, liceuItens, sleepEntries, mares, diarioDoCeu, leiturasDoOraculo, altarRegistros, saudeRegistros }) => ({ listasItens, books, liceuItens, sleepEntries, mares, diarioDoCeu, leiturasDoOraculo, altarRegistros, saudeRegistros })));
  const [origens, setOrigens] = useState(ler), [busca, setBusca] = useState(''), [quantos, setQuantos] = useState(POR_VEZ), trechos = reunir(fontes, origens, busca), visiveis = trechos.slice(0, quantos), dias = [...new Set(visiveis.map(item => item.dia))];
  const alternar = (id: OrigemDoTrecho) => { const novas = lerOrigens(origens.includes(id) ? origens.filter(outra => outra !== id) : [...origens, id]); setOrigens(novas); guardar(novas); setQuantos(POR_VEZ); };
  return <>
    <fieldset className="ds-fichas ds-fichas--linha md-origens"><legend>De onde</legend>{ORIGENS.map(origem => <button key={origem.id} type="button" aria-pressed={origens.includes(origem.id)} onClick={() => alternar(origem.id)}>{origem.nome}</button>)}</fieldset>
    <p className="liceu-nota">O que é mais íntimo só aparece se você ligar. A escolha vale para este aparelho.</p>
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} autoComplete="off" onChange={evento => { setBusca(evento.target.value); setQuantos(POR_VEZ); }} /></label>
    {!trechos.length && <section className="ds-moldura" aria-label="Reunidos"><p className="liceu-nota">{busca.trim() ? 'Nada com essa busca.' : origens.length ? 'Ainda não há nada escrito aí. O que você aprender num livro ou anotar numa aula aparece aqui.' : 'Escolha de onde mostrar.'}</p></section>}
    {dias.map(dia => <section key={dia} className="ds-moldura" aria-labelledby={`md-dia-${dia}`}><h2 id={`md-dia-${dia}`} className="ds-titulo-ornado">{dataCurta(dia)}</h2>
      <ul className="liceu-lista liceu-fios">{visiveis.filter(item => item.dia === dia).map(item => <li key={`${item.origem}:${item.id}`} className="md-trecho"><small>{nomeDaOrigem(item.origem)}</small>{item.titulo && <strong>{item.titulo}</strong>}<p className="carr-texto">{item.texto}</p>
        <Link className="ds-elo" to={item.rota} aria-label={`Abrir em ${nomeDaOrigem(item.origem)}${item.titulo ? `: ${item.titulo}` : ''}`}>Abrir</Link></li>)}</ul></section>)}
    {trechos.length > quantos && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setQuantos(quantos + POR_VEZ)}>Mostrar mais</button></div>}
  </>;
}

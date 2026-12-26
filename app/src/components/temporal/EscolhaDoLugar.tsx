/** De onde a pessoa olha o céu: pela localização do aparelho ou por uma cidade escolhida. Usada na entrada e nas preferências. */
import { useEffect, useId, useMemo, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { buscarCidades, carregarCidades, type ListaDeCidades } from '@/lib/astrologia/cidades';
import { buscarLocalizacao, type ResultadoDaBusca } from '@/lib/temporal/localizacao';
import { guardarLugar, useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';
import './escolha-do-lugar.css';

const AVISO: Readonly<Record<Exclude<ResultadoDaBusca, 'ok'>, string>> = {
  negada: 'O navegador não liberou a localização. Procure a sua cidade abaixo.',
  falhou: 'Não deu para achar a sua localização agora. Procure a sua cidade abaixo.',
};

export function EscolhaDoLugar() {
  const { city, origem } = useSanctuaryCityPreference(), id = useId();
  const [busca, setBusca] = useState(''), [lista, setLista] = useState<ListaDeCidades | null>(null), [procurando, setProcurando] = useState(false), [aviso, setAviso] = useState('');
  const digitou = busca.trim().length > 1;
  useEffect(() => { if (!digitou || lista) return; let vivo = true; carregarCidades().then(nova => { if (vivo) setLista(nova); }, () => { if (vivo) setAviso('Não deu para abrir a lista de cidades. Tente de novo.'); }); return () => { vivo = false; }; }, [digitou, lista]);
  const achadas = useMemo(() => lista && digitou ? buscarCidades(lista, busca, 6) : [], [lista, digitou, busca]);
  const localizar = async () => { setProcurando(true); setAviso(''); const resultado = await buscarLocalizacao(); setProcurando(false); if (resultado !== 'ok') setAviso(AVISO[resultado]); };
  const onde = [city.name, city.region].filter(Boolean).join(', ');
  return <div className="lugar">
    <p className="lugar-atual" role="status">{origem === 'padrao' ? <>Por enquanto, o céu é o de <strong>{city.name}</strong>.</> : <><strong>{onde}</strong> <small>{origem === 'localizacao' ? 'pela sua localização' : 'escolhida por você'}</small></>}</p>
    <button type="button" className="ds-botao" data-tipo="secundario" data-foco="" disabled={procurando} onClick={() => void localizar()}><LocateFixed size={18} aria-hidden="true" />{procurando ? 'Procurando…' : 'Usar minha localização'}</button>
    <label className="lugar-busca" htmlFor={id}><span>Ou procure a cidade</span>
      <input id={id} type="search" autoComplete="off" enterKeyHint="search" value={busca} placeholder="Belo Horizonte" onChange={evento => setBusca(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter') evento.preventDefault(); }} /></label>
    {achadas.length > 0 && <ul className="lugar-achadas" aria-label="Cidades encontradas">{achadas.map(item => <li key={`${item.nome}:${item.latitude}:${item.longitude}`}>
      <button type="button" onClick={() => { guardarLugar({ name: item.nome, region: item.regiao, latitude: item.latitude, longitude: item.longitude, timeZone: item.fuso }, 'escolha'); setBusca(''); setAviso(''); }}>{item.nome} <small>{item.regiao}</small></button></li>)}</ul>}
    {digitou && lista && !achadas.length && <p className="lugar-nota">Nenhuma cidade com esse nome. Tente uma cidade maior por perto.</p>}
    {aviso && <p className="lugar-nota" role="alert">{aviso}</p>}
    <p className="lugar-nota">O app guarda só a cidade, neste aparelho. A posição exata não é guardada nem enviada.</p>
  </div>;
}

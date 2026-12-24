import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive } from 'lucide-react';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { rotinaAberta } from '@/lib/bestiario/rotina';
import { arquivosDosBichos, retratoDoBicho } from '@/lib/bestiario/memoria';
import { ESPECIES, type Bicho } from '@/lib/bestiario/tipos';
import { proximaOcorrencia } from '@/lib/lacos/datas';
import { plantasDe } from '@/lib/jardim/tipos';
import { toxicidadeDaPlanta } from '@/lib/jardim/toxicas';
import { useAppStore } from '@/stores/appStore';
import { RetratoDoBicho } from './Fotos';
import { useDescartarFotosDosBichos } from './useDescartarFotos';

/** "Gato, siamês · 4 anos". */
export function descricaoDoBicho({ ficha, nascimento }: Bicho, hoje: string): string {
  const proxima = nascimento && proximaOcorrencia(nascimento, hoje), anos = proxima?.anos === undefined ? 0 : proxima.emDias === 0 ? proxima.anos : proxima.anos - 1;
  return [[ESPECIES.find(especie => especie.id === ficha?.especie)?.nome, ficha?.raca].filter(Boolean).join(', '), anos > 0 && `${anos} ${anos === 1 ? 'ano' : 'anos'}`].filter(Boolean).join(' · ');
}

/** A aba Bichos: quem mora aqui; os guardados ficam no fim. */
export function Bichos({ bichos, hoje, aoAbrir }: { bichos: readonly Bicho[]; hoje: string; aoAbrir: (id: string) => void }) {
  const itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), descartar = useDescartarFotosDosBichos(), [pedir, confirmacao] = useConfirmar(), [verGuardados, setVerGuardados] = useState(false);
  const presentes = bichos.filter(bicho => !bicho.guardado), guardados = bichos.filter(bicho => bicho.guardado);
  const plantas = useAppStore(state => state.jardimItens), arriscadas = plantasDe(plantas).filter(planta => !planta.guardada).filter(planta => { const { toxica, sugestoes } = toxicidadeDaPlanta(planta); return toxica || sugestoes.length > 0; }).length;
  const linha = (bicho: Bicho) => {
    const itensDaRotina = rotinaAberta(itens, bicho.id).length;
    return <li key={bicho.id} className="bestiario-linha bestiario-quem">
      <RetratoDoBicho foto={retratoDoBicho(registros, bicho.id)} />
      <div><strong>{bicho.apelido}</strong><small>{[descricaoDoBicho(bicho, hoje), bicho.guardado ? 'O histórico continua aqui' : itensDaRotina ? `${itensDaRotina} ${itensDaRotina === 1 ? 'item' : 'itens'} na rotina` : 'Ainda sem rotina'].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Abrir ${bicho.apelido}`} onClick={() => aoAbrir(bicho.id)}>Abrir</button>
    </li>;
  };
  return <>
    <section className="ds-moldura" aria-labelledby="bestiario-bichos">
      <h2 id="bestiario-bichos" className="ds-titulo-ornado">Seus bichos</h2>
      {presentes.length ? <ul className="liceu-lista liceu-fios">{presentes.map(linha)}</ul> : <p className="liceu-nota bestiario-quieto">Todos estão guardados.</p>}
      <p className="liceu-nota">São os mesmos do círculo Bichos, no Laços.</p>
      {presentes.length > 0 && arriscadas > 0 && <p className="liceu-nota">{arriscadas === 1 ? 'Uma planta do Jardim pode' : `${arriscadas} plantas do Jardim podem`} fazer mal a eles. <Link className="ds-elo" to="/jardim?aba=plantas">Ver no Jardim</Link></p>}
    </section>
    {guardados.length > 0 && <section className="ds-moldura" aria-labelledby="bestiario-guardados">
      <h2 id="bestiario-guardados" className="ds-titulo-ornado">Guardados</h2>
      <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={verGuardados} onClick={() => setVerGuardados(!verGuardados)}><Archive size={16} aria-hidden="true" />{verGuardados ? 'Esconder' : 'Ver'} guardados ({guardados.length})</button></div>
      {verGuardados && <ul className="liceu-lista liceu-fios">{guardados.map(linha)}</ul>}
    </section>}
    {itens.length > 0 && <div className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => pedir({
      titulo: 'Apagar tudo do Bestiário?', texto: 'Saem as fichas, a rotina, os cuidados, as vacinas, as consultas, o peso e as fotos. Não dá para desfazer. Os bichos continuam no Laços e os pontos já ganhos ficam.', acao: 'Apagar tudo', aoConfirmar: () => { const fotos = arquivosDosBichos(registros); useAppStore.getState().apagarTudoDoBestiario(); descartar(fotos); },
    })}>Apagar tudo do Bestiário</button></div>}
    {confirmacao}
  </>;
}

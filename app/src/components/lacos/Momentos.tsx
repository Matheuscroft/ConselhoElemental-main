import { CalendarDays, DoorOpen, MessageCircle, PartyPopper, Phone, Plane } from 'lucide-react';
import { createElement } from 'react';
import { Link } from 'react-router-dom';
import { dataCurta, quandoSera } from '@/lib/lacos/datas';
import { comQuem, maisNovosPrimeiro } from '@/lib/lacos/regras';
import { TIPOS_DE_MOMENTO, type Momento, type TipoDeMomento } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { useAbrirJanela, useLacos } from './comum';

const ICONES: Record<TipoDeMomento, typeof Phone> = {
  role: CalendarDays, visita: DoorOpen, festa: PartyPopper, viagem: Plane, ligacao: Phone, mensagem: MessageCircle,
};

export function ItemDeMomento({ momento }: { momento: Momento }) {
  const lacos = useLacos();
  const quando = momento.situacao === 'combinado' && momento.dia >= lacos.hoje ? quandoSera(momento.dia, lacos.hoje) : dataCurta(momento.dia, lacos.hoje);
  const situacao = momento.situacao === 'nao_rolou' ? 'não rolou' : momento.situacao === 'combinado' ? 'combinado' : '';
  return <li><Link className="lacos-item" to={`/lacos/momento/${momento.id}`}>
    <span className="lacos-selo" aria-hidden="true">{createElement(ICONES[momento.tipo], { size: 18 })}</span>
    <span>
      <strong>{momento.titulo || TIPOS_DE_MOMENTO[momento.tipo]}</strong>
      <small>{[quando + (momento.hora ? ` às ${momento.hora}` : ''), momento.titulo ? TIPOS_DE_MOMENTO[momento.tipo].toLowerCase() : '', situacao].filter(Boolean).join(', ')}</small>
      <small>{comQuem(lacos, momento)}</small>
      {momento.nota && <span>{momento.nota}</span>}
    </span>
  </Link></li>;
}

export function LinhaDoTempo({ momentos }: { momentos: Momento[] }) {
  if (!momentos.length) return <p className="lacos-nota">Sem registro ainda. Os momentos aparecem aqui, do mais novo ao mais antigo.</p>;
  return <ol className="lacos-lista">{maisNovosPrimeiro(momentos).map(momento => <ItemDeMomento key={momento.id} momento={momento} />)}</ol>;
}

/** Perguntado depois que o dia combinado passou. Sem resposta, não conta como encontro. */
export function Rolou({ momento }: { momento: Momento }) {
  const lacos = useLacos(), abrir = useAbrirJanela();
  const titulo = momento.titulo || TIPOS_DE_MOMENTO[momento.tipo];
  const responder = (situacao: 'aconteceu' | 'nao_rolou') => useAppStore.getState().guardarMomentoDoLacos({ ...momento, situacao });
  return <section className="ds-moldura lacos-secao" aria-label={`Rolou? ${titulo}`}>
    <h2 className="ds-titulo-ornado">Rolou?</h2>
    <p>{titulo}<small>{[comQuem(lacos, momento), dataCurta(momento.dia, lacos.hoje)].filter(Boolean).join(', ')}</small></p>
    <div className="lacos-tres">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder('aconteceu')}>Sim</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder('nao_rolou')}>Não rolou</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'remarcar', id: momento.id })}>Remarcar</button>
    </div>
  </section>;
}

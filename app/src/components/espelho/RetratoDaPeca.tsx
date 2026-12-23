import type { CSSProperties } from 'react';
import type { Peca } from '@/lib/espelho/tipos';
import { LINHO_CRU, corDaRoupa, retratoDaRoupa, roupaDaPeca, type TipoDeRoupa } from '@/lib/espelho/roupas';
import { useEnderecoDaFoto } from './Fotos';
import './espelho-vivo.css';
import './guarda-roupa.css';

/** O retrato de um tipo de roupa na cor pedida: o tecido em cinza, tingido pelo CSS, e os botões e solados por cima. Decorativo. */
export function RetratoDaRoupa({ tipo, cor = LINHO_CRU, tamanho, foto }: { tipo: TipoDeRoupa; cor?: string; tamanho?: 'grande' | 'pequeno'; /** A foto da pessoa, no lugar do desenho. */ foto?: string }) {
  const { tecido, detalhe } = retratoDaRoupa(tipo);
  return <span className="ev-retrato" data-roupa="" data-tamanho={tamanho} aria-hidden="true" style={{ '--roupa-cor': cor, '--roupa-tecido': `url("${tecido}")` } as CSSProperties}>
    <i /><img src={detalhe} alt="" width={240} height={240} decoding="async" draggable={false} />
    {foto && <FotoNoRetrato key={foto} foto={foto} />}
  </span>;
}
/** Enquanto a foto não abre (sem conta, sem internet), fica o desenho. */
function FotoNoRetrato({ foto }: { foto: string }) {
  const { url } = useEnderecoDaFoto(foto);
  return url ? <img className="gr-foto" src={url} alt="" decoding="async" draggable={false} /> : null;
}
export function RetratoDaPeca({ peca, tamanho }: { peca: Pick<Peca, 'nome' | 'categoria' | 'cor' | 'foto'>; tamanho?: 'grande' | 'pequeno' }) {
  return <RetratoDaRoupa tipo={roupaDaPeca(peca)} cor={corDaRoupa(peca)} foto={peca.foto} tamanho={tamanho} />;
}
/** Várias peças em fila, uma encostada na outra. */
export function FilaDeRetratos({ pecas, ate = 5 }: { pecas: readonly Peca[]; ate?: number }) {
  return <span className="gr-fila" aria-hidden="true">{pecas.slice(0, ate).map(peca => <RetratoDaPeca key={peca.id} peca={peca} tamanho="pequeno" />)}{pecas.length > ate && <b>+{pecas.length - ate}</b>}</span>;
}

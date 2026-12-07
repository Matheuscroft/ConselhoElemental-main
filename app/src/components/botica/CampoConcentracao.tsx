import { useState } from 'react';
import { UNIDADES_CONCENTRACAO, juntarConcentracao, separarConcentracao, type UnidadeConcentracao } from '@/lib/botica/concentracao';

/** Concentração em dois campos: o número e a unidade. "Outra" deixa escrever o texto como está na embalagem. */
export function CampoConcentracao({ valor, rotulo, aoMudar }: { valor: string; rotulo: string; aoMudar: (texto: string) => void }) {
  // Sem número ainda não há texto para guardar a unidade escolhida; ela fica aqui até o número chegar.
  const [escolhida, setEscolhida] = useState<UnidadeConcentracao | ''>('mg');
  const lido = separarConcentracao(valor);
  const unidade = valor ? lido.unidade : escolhida;
  const numero = valor ? lido.valor : '';
  const mudarUnidade = (nova: UnidadeConcentracao | '') => {
    setEscolhida(nova);
    // Ao passar para "Outra", o texto atual fica para ser completado.
    aoMudar(nova ? juntarConcentracao({ valor: numero, unidade: nova }) : valor);
  };
  return <>
    <input aria-label={rotulo} inputMode={unidade ? 'decimal' : 'text'} placeholder={unidade ? 'Ex.: 500' : 'Como está na embalagem'} maxLength={unidade ? 12 : 40}
      value={numero} onChange={event => aoMudar(juntarConcentracao({ valor: event.target.value, unidade }))} />
    <select aria-label={`Unidade: ${rotulo}`} value={unidade} onChange={event => mudarUnidade(event.target.value as UnidadeConcentracao | '')}>
      {UNIDADES_CONCENTRACAO.map(u => <option key={u} value={u}>{u}</option>)}
      <option value="">Outra</option>
    </select>
  </>;
}

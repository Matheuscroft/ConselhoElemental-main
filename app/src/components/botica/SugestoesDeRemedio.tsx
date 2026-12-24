import { useEffect, useMemo, useState } from 'react';
import { LETRAS_PARA_BUSCAR, buscarMedicamentos, carregarMedicamentos, type ListaDeMedicamentos, type Medicamento } from '@/lib/botica/medicamentos';

/** Debaixo do nome, os remédios que casam com o que foi digitado. Tocar preenche o nome e os compostos; ignorar não custa nada. */
export function SugestoesDeRemedio({ digitado, aoEscolher }: { digitado: string; aoEscolher: (remedio: Medicamento) => void }) {
  const [lista, setLista] = useState<ListaDeMedicamentos | null>(null);
  const buscar = digitado.trim().length >= LETRAS_PARA_BUSCAR;
  useEffect(() => {
    if (!buscar || lista) return;
    let vivo = true;
    void carregarMedicamentos().then(chegou => { if (vivo) setLista(chegou); });
    return () => { vivo = false; };
  }, [buscar, lista]);
  const achados = useMemo(() => lista ? buscarMedicamentos(lista, digitado) : [], [lista, digitado]);
  if (!lista || !achados.length) return null;
  return <div className="bot-sugestoes">
    <ul aria-label="Remédios com esse nome">{achados.map(remedio => <li key={`${remedio.nome}:${remedio.compostos.join('+')}`}>
      <button type="button" onClick={() => aoEscolher(remedio)}><strong>{remedio.nome}</strong><small>{remedio.compostos.join(' + ')}</small></button></li>)}</ul>
    <small>Lista pública da ANVISA, de {lista.atualizado.split('-').reverse().join('/')}. Confira na embalagem.</small>
  </div>;
}

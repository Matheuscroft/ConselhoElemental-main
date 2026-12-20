import { useState, type CSSProperties } from 'react';

/** Conta quantas vezes o valor mudou depois da primeira leitura (comparando o anterior com o atual, sem tocar no store). */
function useReimpressao(valor: number | null) {
  const [visto, setVisto] = useState({ valor, vezes: 0 });
  if (visto.valor !== valor) setVisto({ valor, vezes: visto.vezes + 1 });
  return visto.vezes;
}

type Props = {
  saldo: number | null;
  aindaEntra: number;
  aindaSai: number;
  sobra: number | null;
  entrou: number;
  saiu: number;
  mesNome: string;
  oculto: boolean;
  reais: (valor: number) => string;
  aoEntrar: () => void;
  aoSair: () => void;
  aoAcertar: () => void;
  aoInformar: () => void;
};

/** O número de uma linha do recibo: quando muda, a linha é impressa de novo (o papel avança e o número troca). */
function Linha({ valor, ordem, children, className }: { valor: number | null; ordem: number; children: React.ReactNode; className?: string }) {
  const vezes = useReimpressao(valor);
  return <li key={vezes} className={className} data-impressao={vezes ? 'de-novo' : 'inicial'} style={{ '--ordem': ordem } as CSSProperties}>{children}</li>;
}

/** A caixa registradora do Cofre: visor com o saldo, teclas que chamam os handlers de sempre e o recibo da conta do mês. */
export function CaixaRegistradora(p: Props) {
  const { saldo, oculto, reais } = p;
  const visor = saldo === null || oculto ? '– – – – –' : reais(saldo);
  const rotulo = `Caixa do Cofre. Saldo de hoje: ${saldo === null ? 'não informado' : reais(saldo)}`;
  return <section className="ds-moldura cofre-caixa" aria-label="A conta do mês">
    <div className="cofre-aparelho ds-pane" role="group" aria-label={rotulo}>
      <span className="cofre-parafuso" data-canto="a" aria-hidden="true" /><span className="cofre-parafuso" data-canto="b" aria-hidden="true" />
      <div className="cofre-visor" data-oculto={oculto || undefined}>
        <small aria-hidden="true">Saldo de hoje</small>
        <output aria-hidden="true" className="cofre-digitos">{visor}</output>
      </div>
      {saldo === null && <p className="cofre-ajuda">
        <button type="button" className="ds-elo" onClick={p.aoInformar}>Informar</button>
        <span>Diga quanto você tem hoje para o Cofre acompanhar o saldo. É a soma do que há para usar, sem separar por banco.</span></p>}
      <div className="cofre-teclas">
        <button type="button" className="cofre-tecla" onClick={p.aoEntrar}><i aria-hidden="true">+</i>Entrou</button>
        <button type="button" className="cofre-tecla" onClick={p.aoSair}><i aria-hidden="true">−</i>Saiu</button>
        <button type="button" className="cofre-tecla" onClick={p.aoAcertar}><i aria-hidden="true">=</i>Acertar saldo</button>
      </div>
      <span className="cofre-boca" aria-hidden="true" />
    </div>
    <div className="cofre-papel">
      <ul className="cofre-recibo" aria-label="Recibo da conta do mês">
        <Linha valor={p.aindaEntra} ordem={0} className="cofre-recibo-linha"><span>+ Ainda entra</span><b>{reais(p.aindaEntra)}</b></Linha>
        <Linha valor={p.aindaSai} ordem={1} className="cofre-recibo-linha"><span>− Ainda sai</span><b>{reais(p.aindaSai)}</b></Linha>
        <Linha valor={p.sobra} ordem={2} className="cofre-recibo-linha cofre-sobra" ><span>= Sobra no fim de {p.mesNome}</span>
          <b data-negativo={p.sobra !== null && p.sobra < 0 && !oculto || undefined}>{p.sobra === null ? '—' : reais(p.sobra)}</b></Linha>
        <Linha valor={p.entrou * 1e9 + p.saiu} ordem={3} className="cofre-recibo-nota"><span>Neste mês já entraram {reais(p.entrou)} e saíram {reais(p.saiu)}.</span></Linha>
      </ul>
    </div>
  </section>;
}

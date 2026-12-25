import { useState } from 'react';
import { toast } from 'sonner';
import { LIMITE_DO_ARQUIVO, decodificar, lerExtrato, repetidas, sugerirAssinaturas, type Extrato } from '@/lib/cofre/extrato';
import { emReais } from '@/lib/cofre/dinheiro';
import { somarDias } from '@/lib/cofre/datas';
import { hojeLocal, movimentos } from '@/lib/cofre/saldo';
import { useAppStore } from '@/stores/appStore';
import { mensagemDe } from './avisos';
import { Janela } from './Janelas';

const curto = (chave: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}/${chave.slice(2, 4)}`;

/** Lê o extrato no aparelho. Nada é gravado até a pessoa marcar e confirmar; o arquivo não é guardado. */
export function Importar({ oculto, aoFechar }: { oculto: boolean; aoFechar: () => void }) {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos);
  const [extrato, setExtrato] = useState<Extrato | null>(null);
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [usarSaldo, setUsarSaldo] = useState(false);
  const [erro, setErro] = useState('');
  const hoje = hojeLocal(), reais = (valor: number) => emReais(valor, oculto);

  const ler = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setErro(''); setExtrato(null); setMarcadas(new Set()); setUsarSaldo(false);
    try {
      if (arquivo.size > LIMITE_DO_ARQUIVO) throw new Error('O arquivo passa de 2 MB. Exporte um período menor.');
      setExtrato(lerExtrato(decodificar(await arquivo.arrayBuffer())));
    } catch (falha) { setErro(mensagemDe(falha)); }
  };

  const linhas = extrato?.linhas.filter(linha => linha.dia <= hoje) ?? [];
  const jaEstao = linhas.length ? repetidas(linhas, movimentos(itens, lancamentos, somarDias(linhas[0].dia, -2), hoje)) : new Set<string>();
  const novas = linhas.filter(linha => !jaEstao.has(linha.id));
  const sugestoes = extrato ? sugerirAssinaturas(linhas, itens, hoje) : [];
  const trocar = (id: string) => setMarcadas(atual => { const novo = new Set(atual); if (!novo.delete(id)) novo.add(id); return novo; });

  const salvar = () => {
    try {
      const escolhidas = extrato!.cartao ? [] : novas.filter(linha => marcadas.has(linha.id));
      useAppStore.getState().importarExtrato(escolhidas, usarSaldo ? extrato!.saldo : undefined);
      toast(escolhidas.length === 1 ? '1 lançamento anotado.' : `${escolhidas.length} lançamentos anotados.`);
      aoFechar();
    } catch (falha) { setErro(mensagemDe(falha)); }
  };

  return <Janela titulo="Importar extrato" descricao="Arquivo OFX ou CSV do banco. Ele é lido neste aparelho, não é enviado nem guardado." aoFechar={aoFechar}>
    <div className="cofre-form">
      <label className="ds-campo"><span>Arquivo</span><input type="file" accept=".ofx,.csv,text/csv" onChange={event => void ler(event.target.files?.[0])} /></label>
      {erro && <p className="cofre-erro" role="alert">{erro}</p>}
      {extrato && <>
        {extrato.saldo && extrato.saldo.dia <= hoje && <label className="cofre-marcar"><input type="checkbox" checked={usarSaldo} onChange={event => setUsarSaldo(event.target.checked)} />
          <span>Acertar o saldo para {reais(extrato.saldo.valor)} (em {curto(extrato.saldo.dia)}). Marque se esta é a sua única conta.</span></label>}
        {sugestoes.length > 0 && <>
          <h3>Parecem assinaturas</h3>
          <ul className="cofre-linhas">{sugestoes.map(s => <li key={s.nome}>
            <span><strong>{s.nome}</strong><small>{s.vezes} cobranças, a próxima por volta de {curto(s.proxima)}</small></span>
            <b>{reais(s.valor)}</b>
            <button type="button" className="ds-elo" aria-label={`Cadastrar ${s.nome} como assinatura`} onClick={() => {
              try { useAppStore.getState().addItemDoCofre({ kind: 'subscription', nome: s.nome, valor: s.valor, repeticao: 'mensal', primeira: s.proxima }); }
              catch (falha) { setErro(mensagemDe(falha)); }
            }}>Cadastrar</button>
          </li>)}</ul>
        </>}
        {extrato.cartao
          ? <p className="cofre-nota">É uma fatura de cartão: as compras não saem do saldo uma a uma. O valor sai quando você paga a fatura.</p>
          : <>
            <h3>O que anotar</h3>
            <p className="cofre-nota">{novas.length ? 'Marque só o que você quer no Cofre.' : 'Tudo deste arquivo já está no Cofre.'}{jaEstao.size > 0 && ` ${jaEstao.size} já ${jaEstao.size === 1 ? 'estava' : 'estavam'} lá.`}</p>
            {novas.length > 0 && <button type="button" className="ds-elo" onClick={() => setMarcadas(marcadas.size === novas.length ? new Set() : new Set(novas.map(l => l.id)))}>
              {marcadas.size === novas.length ? 'Desmarcar tudo' : 'Marcar tudo'}</button>}
            <ul className="cofre-linhas">{novas.map(linha => <li key={linha.id}>
              <label className="cofre-marcar cofre-linha-do-extrato"><input type="checkbox" checked={marcadas.has(linha.id)} onChange={() => trocar(linha.id)} />
                <span><strong>{linha.descricao || (linha.valor > 0 ? 'Entrada' : 'Saída')}</strong><small>{curto(linha.dia)}</small></span>
                <b data-sentido={linha.valor > 0 ? 'in' : 'out'}>{linha.valor > 0 ? '+' : '−'} {reais(Math.abs(linha.valor))}</b></label>
            </li>)}</ul>
          </>}
        <div className="cofre-acoes">
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Fechar</button>
          <button type="button" className="ds-botao" data-tipo="primario" disabled={!usarSaldo && !marcadas.size} onClick={salvar}>{marcadas.size ? `Anotar ${marcadas.size}` : 'Confirmar'}</button>
        </div>
      </>}
    </div>
  </Janela>;
}

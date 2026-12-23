import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { usePassos } from '@/components/ui/usePassos';
import { lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { metaDoDesejo } from '@/lib/listas/cofre';
import { LIMITES, QUERERES, type Desejo, type Querer } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { EstrelaDoQuerer } from './Retrato';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import '@/pages/listas.css';
import './banca.css';

interface Entrada { desejo: Desejo | null; aoFechar: () => void; aoApagar: () => void }
const TITULOS = ['O desejo', 'Detalhes'];

/** Um desejo novo, ou o ajuste de um que existe, em dois passos: o que é e o quanto quer, que já bastam para guardar, e os detalhes, que são opcionais. */
export function FormularioDoDesejo(props: Entrada) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) props.aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva listas listas-folha ds-folha"><Formulario {...props} /></DialogContent>
  </Dialog>;
}

function Formulario({ desejo, aoFechar, aoApagar }: Entrada) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos();
  const [nome, setNome] = useState(desejo?.nome ?? ''), [querer, setQuerer] = useState<Querer>(desejo?.querer ?? 'medio'), [link, setLink] = useState(desejo?.link ?? '');
  const [preco, setPreco] = useState(desejo?.preco ? paraCampo(desejo.preco) : ''), [nota, setNota] = useState(desejo?.nota ?? ''), loja = useAppStore.getState, [confirmar, janela] = useConfirmar();
  const salvar = () => {
    if (!nome.trim()) return ir(0, { campo: 'nome', mensagem: 'Diga o que você quer.' });
    const centavos = preco.trim() ? lerCentavos(preco) : undefined;
    if (centavos === null) return ir(1, { campo: 'preco', mensagem: 'Informe um preço válido.' });
    const entrada = { nome, querer, link, preco: centavos, nota }, erro = tentar(() => desejo ? loja().updateDesejoDaLista(desejo.id, entrada) : loja().addDesejoDaLista(entrada));
    if (!erro) return aoFechar();
    if (/link|endere/i.test(erro)) ir(1, { campo: 'link', mensagem: erro }); else setFalha({ campo: '', mensagem: erro });
  };
  const detalhar = () => { if (!nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Diga o que você quer.' }); ir(1); };
  return <>
    <DialogHeader><DialogTitle>{desejo ? 'Ajustar o desejo' : 'Novo desejo'}</DialogTitle><DialogDescription className="sr-only">O nome já basta para guardar. Preço, link e nota são opcionais.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={TITULOS} atual={passo} aoIr={desejo ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{['O que você quer?', 'Quer guardar mais alguma coisa?'][passo]}</h3>
      {passo === 0 && <><Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Fone sem fio" onChange={evento => { setNome(evento.target.value); setFalha(null); }} {...marca} /></label>}</Campo>
      <div className="ds-campo"><span>O quanto você quer</span><div className="ds-fichas li-quereres" data-colunas="3" role="radiogroup" aria-label="O quanto quer">{QUERERES.map(item => <button key={item.id} type="button" role="radio" aria-checked={querer === item.id} onClick={() => setQuerer(item.id)}><EstrelaDoQuerer querer={item.id} />{item.nome}</button>)}</div></div></>}
      {passo === 1 && <>
        <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Preço (opcional)</span><input value={preco} inputMode="decimal" autoComplete="off" placeholder="199,90" onChange={evento => { setPreco(evento.target.value); setFalha(null); }} {...marca} /></label>}</Campo>
        <Campo nome="link" falha={falha}>{marca => <label className="ds-campo"><span>Link (opcional)</span><input value={link} inputMode="url" maxLength={LIMITES.link} autoComplete="off" placeholder="loja.com.br/produto" onChange={evento => { setLink(evento.target.value); setFalha(null); }} {...marca} /></label>}</Campo>
        <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} placeholder="Cor, tamanho, por que quer…" onChange={evento => setNota(evento.target.value)} /></label>
        {desejo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => confirmar({ titulo: `Apagar "${desejo.nome}"?`, texto: `O desejo some de vez, sem ir para o histórico.${metaDoDesejo(desejo, loja().cofreItens) ? ' A meta continua no Cofre, com o que você guardou.' : ''}`, acao: 'Apagar', aoConfirmar: () => { loja().removerDesejoDaLista(desejo.id); aoApagar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
      </>}
      <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => passo === 0 ? detalhar() : ir(0)}>{passo === 0 ? 'Preço e link' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{desejo ? 'Salvar' : 'Guardar'}</button>
      </div>
    </form>
    {janela}
  </>;
}

import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { CATEGORIAS_DE_PECA, ESTACOES_DA_PECA, OCASIOES, idDoUso, nomeNaLista } from '@/lib/espelho/guarda-roupa';
import { CORES_DE_ROUPA, arrumarNoVarao, corDaRoupa, corEscrita, roupaDaPeca } from '@/lib/espelho/roupas';
import type { Desejo, Look, Peca, Uso } from '@/lib/espelho/tipos';
import { TIPOS_DE_MOMENTO } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { FilaDeRetratos, RetratoDaPeca, RetratoDaRoupa } from './RetratoDaPeca';
import { Escolha, Janela, SEM, useFotoDaJanela } from './roupa-comum';
import { emCentavos } from './Servicos';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import './guarda-roupa.css';

const loja = () => useAppStore.getState();
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.toLowerCase();

/** As nove categorias, cada uma com a sua roupa, já na cor da peça. */
function Categorias({ valor, cor, aoMudar }: { valor: string; cor?: string; aoMudar: (id: string) => void }) {
  return <ul className="ds-fichas ev-escolha" data-colunas="3" aria-label="Categoria">{CATEGORIAS_DE_PECA.map(item => <li key={item.id}><button type="button" aria-pressed={valor === item.id} onClick={() => aoMudar(item.id)}>
    <RetratoDaRoupa tipo={roupaDaPeca({ nome: '', categoria: item.id })} cor={cor} />{item.nome}</button></li>)}</ul>;
}

/** Nova peça, ou o ajuste de uma que existe, em três passos: o que é, a cor e os detalhes. */
export function FormularioDaPeca({ peca, comecarPor, aoFechar, aoSalvar, aoTirar }: { peca: Peca | null; comecarPor?: string; aoFechar: () => void; aoSalvar: (id: string) => void; aoTirar?: () => void }) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), [pedir, confirmacao] = useConfirmar(), foto = useFotoDaJanela(peca?.foto), hoje = dailyDateKey(new Date());
  const [categoria, setCategoria] = useState<string>(peca?.categoria ?? comecarPor ?? ''), [nome, setNome] = useState(peca?.nome ?? ''), [cor, setCor] = useState(peca?.cor ?? '');
  const [ocasiao, setOcasiao] = useState(peca?.ocasiao ?? SEM), [estacao, setEstacao] = useState(peca?.estacao ?? SEM), [onde, setOnde] = useState(peca?.onde ?? ''), [compradaEm, setCompradaEm] = useState(peca?.compradaEm ?? '');
  const desenho = { nome, categoria: categoria || 'outro', cor };
  const fechar = () => { foto.fechar(false); aoFechar(); };
  const salvar = () => {
    if (!nome.trim()) return ir(0, { campo: 'nome', mensagem: 'Dê um nome à peça.' });
    let id = peca?.id ?? '', soltas: string[] = [];
    const erro = tentar(() => { const entrada = { nome, categoria, cor, estacao, ocasiao, onde, compradaEm, foto: foto.foto }; if (peca) soltas = loja().updatePeca(peca.id, entrada); else id = loja().addPeca(entrada).id; });
    if (!erro) { foto.fechar(true, soltas); return aoSalvar(id); }
    if (/nome/i.test(erro)) ir(0, { campo: 'nome', mensagem: erro }); else ir(2, { campo: /data/i.test(erro) ? 'quando' : '', mensagem: erro });
  };
  const seguir = () => { if (passo === 0 && !nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Dê um nome à peça.' }); if (passo === 2) return salvar(); ir(passo + 1); };
  return <Janela aoFechar={fechar}>
    <DialogHeader><DialogTitle>{peca ? 'Ajustar a peça' : 'Nova peça'}</DialogTitle><DialogDescription className="sr-only">Três passos: a peça, a cor e os detalhes. Só o nome e a categoria são necessários.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={['Peça', 'Cor', 'Detalhes']} atual={passo} aoIr={peca ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (peca) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{[categoria && !peca ? 'Como você chama ela?' : 'O que é?', 'De que cor ela é?', 'O que mais vale guardar?'][passo]}</h3>

      {passo === 0 && <>
        {categoria && !peca ? <button type="button" className="ev-escolhido ev-trocar" onClick={() => setCategoria('')}><RetratoDaPeca peca={desenho} /><strong>{nomeNaLista(CATEGORIAS_DE_PECA, categoria)}</strong><span>Trocar</span></button>
          : <Categorias valor={categoria} cor={peca ? corDaRoupa(desenho) : undefined} aoMudar={id => { setCategoria(id); setFalha(null); }} />}
        {categoria && <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Calça azul" {...marca} />{categoria === 'acessorio' && <small>Chapéu, cinto, bolsa, cachecol e gravata ganham o desenho certo pelo nome.</small>}</label>}</Campo>}
      </>}

      {passo === 1 && <>
        <div className="gr-prova"><RetratoDaRoupa tipo={roupaDaPeca(desenho)} cor={corDaRoupa(desenho)} tamanho="grande" /><strong>{nome}</strong></div>
        <div className="gr-cores" role="group" aria-label="Cores">{CORES_DE_ROUPA.map(item => <button key={item.nome} type="button" aria-label={item.nome} aria-pressed={igual(cor, item.nome)} style={{ backgroundColor: item.hex }} onClick={() => setCor(igual(cor, item.nome) ? '' : item.nome)} />)}</div>
        <label className="ds-campo"><span>Ou escreva a cor</span><input value={cor} onChange={e => setCor(e.target.value)} maxLength={40} autoComplete="off" placeholder="Azul com listras" />{cor.trim() && !corEscrita({ nome: '', cor }) && <small>Guardo esse nome. No desenho, ela aparece em linho cru.</small>}</label>
      </>}

      {passo === 2 && <>
        <Escolha rotulo="Ocasião, se quiser" opcoes={OCASIOES} valor={ocasiao as ''} aoMudar={setOcasiao} livre />
        <Escolha rotulo="Estação, se quiser" opcoes={ESTACOES_DA_PECA} valor={estacao as ''} aoMudar={setEstacao} livre />
        <label className="ds-campo"><span>Onde comprou, se quiser</span><input value={onde} onChange={e => setOnde(e.target.value)} maxLength={80} autoComplete="off" /></label>
        <Campo nome="quando" falha={falha}>{marca => <label className="ds-campo" {...marca}><span>Quando comprou, se quiser</span><CampoDeData rotulo="Quando comprou" value={compradaEm} max={hoje} vazio="Escolher o dia" onChange={valor => { setCompradaEm(valor); setFalha(null); }} /></label>}</Campo>
        {foto.campo}
        {peca && <div className="ev-fim"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${peca.nome}"?`, texto: 'Ela sai também dos looks e do diário, e não dá para desfazer. Se ela só deixou o armário, use "Saiu do armário" na ficha: o histórico fica.', acao: 'Apagar a peça', aoConfirmar: () => { foto.fechar(false, loja().removerPeca(peca.id)); aoTirar?.(); } })}><Trash2 size={16} aria-hidden="true" />Apagar a peça</button></div>}
      </>}

      {(categoria || peca) && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => peca || passo === 0 ? fechar() : ir(passo - 1)}>{peca || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{peca ? 'Salvar' : passo < 2 ? 'Continuar' : 'Guardar'}</button>
      </div>}
    </form>
    {confirmacao}
  </Janela>;
}

/** As peças do armário em retratos, para marcar quais entram. */
function EscolhaDePecas({ escolhidas, aoMudar }: { escolhidas: readonly string[]; aoMudar: (ids: string[]) => void }) {
  const itens = useAppStore(state => state.espelhoItens), [categoria, setCategoria] = useState('');
  const todas = useMemo(() => arrumarNoVarao(itens.filter((item): item is Peca => item.kind === 'peca')), [itens]), disponiveis = todas.filter(peca => !peca.saida || escolhidas.includes(peca.id));
  const categorias = CATEGORIAS_DE_PECA.filter(item => disponiveis.some(peca => peca.categoria === item.id)), filtra = disponiveis.length > 9 && categorias.length > 1;
  return <>
    {filtra && <div className="ds-fichas ds-fichas--linha ev-de-hoje" role="group" aria-label="Mostrar">{[{ id: '', nome: 'Todas' }, ...categorias].map(item => <button key={item.id} type="button" aria-pressed={categoria === item.id} onClick={() => setCategoria(item.id)}>{item.nome}</button>)}</div>}
    <ul className="ds-fichas ev-escolha" data-colunas="3" aria-label="Peças">{disponiveis.filter(peca => !filtra || !categoria || peca.categoria === categoria).map(peca => { const dentro = escolhidas.includes(peca.id); return <li key={peca.id}><button type="button" aria-pressed={dentro} onClick={() => aoMudar(dentro ? escolhidas.filter(id => id !== peca.id) : [...escolhidas, peca.id])}><RetratoDaPeca peca={peca} />{peca.nome}</button></li>; })}</ul>
  </>;
}
const useAsPecas = (ids: readonly string[]) => { const itens = useAppStore(state => state.espelhoItens); return arrumarNoVarao(itens.filter((item): item is Peca => item.kind === 'peca' && ids.includes(item.id))); };

/** Um look: as peças que vão juntas e, depois, o nome dele. */
export function FormularioDoLook({ look, aoFechar, aoSalvar, aoTirar }: { look: Look | null; aoFechar: () => void; aoSalvar: (id: string | null) => void; aoTirar?: () => void }) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), [pedir, confirmacao] = useConfirmar(), foto = useFotoDaJanela(look?.foto);
  const [nome, setNome] = useState(look?.nome ?? ''), [pecaIds, setPecaIds] = useState<string[]>(look?.pecaIds ?? []), pecas = useAsPecas(pecaIds);
  const fechar = () => { foto.fechar(false); aoFechar(); };
  const salvar = () => {
    if (!pecaIds.length) return ir(0, { campo: 'pecas', mensagem: 'Escolha ao menos uma peça.' });
    if (!nome.trim()) return ir(1, { campo: 'nome', mensagem: 'Dê um nome ao look.' });
    let soltas: string[] = []; const erro = tentar(() => { soltas = loja().salvarLook({ nome, pecaIds, foto: foto.foto }, look?.id); });
    if (erro) return setFalha({ campo: '', mensagem: erro });
    foto.fechar(true, soltas); aoSalvar(look?.id ?? loja().espelhoItens.filter(item => item.kind === 'look').at(-1)?.id ?? null);
  };
  const seguir = () => { if (passo === 1) return salvar(); if (!pecaIds.length) return setFalha({ campo: 'pecas', mensagem: 'Escolha ao menos uma peça.' }); ir(1); };
  return <Janela aoFechar={fechar}>
    <DialogHeader><DialogTitle>{look ? 'Ajustar o look' : 'Novo look'}</DialogTitle><DialogDescription className="sr-only">Dois passos: as peças e o nome.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={['Peças', 'Nome']} atual={passo} aoIr={look ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); if (look) salvar(); else seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{passo === 0 ? 'O que vai junto?' : 'Quando você usa esse look?'}</h3>
      {passo === 0 && <Campo nome="pecas" falha={falha}>{() => <EscolhaDePecas escolhidas={pecaIds} aoMudar={ids => { setPecaIds(ids); setFalha(null); }} />}</Campo>}
      {passo === 1 && <>
        <div className="gr-prova"><FilaDeRetratos pecas={pecas} /></div>
        <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Reunião de segunda" {...marca} /></label>}</Campo>
        {foto.campo}
        {look && <div className="ev-fim"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${look.nome}"?`, texto: 'As peças continuam no armário e o diário não muda. O look sai, e não dá para desfazer.', acao: 'Apagar o look', aoConfirmar: () => { foto.fechar(false, loja().removerLook(look.id)); aoTirar?.(); } })}><Trash2 size={16} aria-hidden="true" />Apagar o look</button></div>}
      </>}
      <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => look || passo === 0 ? fechar() : ir(0)}>{look || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{look ? 'Salvar' : passo === 0 ? pecaIds.length ? `Continuar com ${pecaIds.length}` : 'Continuar' : 'Guardar'}</button>
      </div>
    </form>
    {confirmacao}
  </Janela>;
}

/** O que vesti num dia. Sem `dia`, a pessoa escolhe qual. */
export function FormularioDoDia({ dia: fixo, aoFechar, aoSalvar }: { dia?: string; aoFechar: () => void; aoSalvar: () => void }) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), itens = useAppStore(state => state.espelhoItens), momentos = useAppStore(state => state.lacosMomentos), hoje = dailyDateKey(new Date());
  const anotadoEm = (qual: string) => itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(qual)), inicial = anotadoEm(fixo ?? hoje);
  const [dia, setDia] = useState(fixo ?? hoje), [pecaIds, setPecaIds] = useState<string[]>(inicial?.pecaIds ?? []), [ocasiao, setOcasiao] = useState(inicial?.ocasiao ?? SEM), [momentoId, setMomentoId] = useState(inicial?.momentoId ?? SEM), [nota, setNota] = useState(inicial?.nota ?? '');
  const looks = itens.filter((item): item is Look => item.kind === 'look'), doDia = momentos.filter(momento => momento.dia === dia && momento.situacao !== 'nao_rolou'), anotado = anotadoEm(dia), pecas = useAsPecas(pecaIds);
  // Ao trocar de dia, a janela mostra o que já está anotado nele, para não apagar sem querer.
  const trocarDia = (novo: string) => { const la = anotadoEm(novo); setDia(novo); setPecaIds(la?.pecaIds ?? []); setOcasiao(la?.ocasiao ?? SEM); setMomentoId(la?.momentoId ?? SEM); setNota(la?.nota ?? ''); setFalha(null); };
  const gravar = (ids: string[]) => { const erro = tentar(() => loja().salvarUso({ dia, pecaIds: ids, ocasiao, momentoId: doDia.some(item => item.id === momentoId) ? momentoId : undefined, nota })); if (erro) setFalha({ campo: '', mensagem: erro }); else aoSalvar(); };
  const seguir = () => { if (!pecaIds.length) return ir(0, { campo: 'pecas', mensagem: 'Escolha ao menos uma peça.' }); if (passo === 0) ir(1); else gravar(pecaIds); };
  return <Janela aoFechar={aoFechar}>
    <DialogHeader><DialogTitle>{fixo ? fixo === hoje ? 'O que vesti hoje' : `O que vesti em ${dataCurta(fixo)}` : 'Anotar um dia'}</DialogTitle><DialogDescription className="sr-only">Dois passos: as peças do dia e, se quiser, a ocasião.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={['Peças', 'O dia']} atual={passo} aoIr={anotado ? qual => ir(qual) : undefined} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{passo === 0 ? 'O que você vestiu?' : 'Como foi o dia?'}</h3>
      {passo === 0 && <>
        {!fixo && <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" value={dia} max={hoje} required onChange={trocarDia} /></label>}
        {looks.length > 0 && <div className="ds-campo"><span>Partir de um look</span><div className="ds-fichas ds-fichas--linha ev-de-hoje" role="group" aria-label="Partir de um look">{looks.map(look => <button key={look.id} type="button" aria-pressed={look.pecaIds.length === pecaIds.length && look.pecaIds.every(id => pecaIds.includes(id))} onClick={() => { setPecaIds([...look.pecaIds]); setFalha(null); }}>{look.nome}</button>)}</div></div>}
        <Campo nome="pecas" falha={falha}>{() => <EscolhaDePecas escolhidas={pecaIds} aoMudar={ids => { setPecaIds(ids); setFalha(null); }} />}</Campo>
        {anotado && <div className="ev-fim"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => gravar([])}><Trash2 size={16} aria-hidden="true" />Tirar este dia do diário</button></div>}
      </>}
      {passo === 1 && <>
        <div className="gr-prova"><FilaDeRetratos pecas={pecas} /></div>
        <Escolha rotulo="Ocasião, se quiser" opcoes={OCASIOES} valor={ocasiao as ''} aoMudar={setOcasiao} livre />
        {doDia.length > 0 && <Escolha rotulo="Foi num rolê do Laços?" opcoes={doDia.map(item => ({ id: item.id, nome: item.titulo || TIPOS_DE_MOMENTO[item.tipo] }))} valor={momentoId} aoMudar={setMomentoId} livre />}
        <label className="ds-campo"><span>Nota, se quiser</span><textarea value={nota} onChange={e => setNota(e.target.value)} maxLength={300} rows={2} placeholder="Elogiaram o casaco" /></label>
      </>}
      <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => passo === 0 ? aoFechar() : ir(0)}>{passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{passo === 0 ? 'Continuar' : 'Guardar'}</button>
      </div>
    </form>
  </Janela>;
}

/** Um desejo novo: o que é, com o link e o preço para não comprar por impulso duas vezes. */
export function FormularioDoDesejo({ aoFechar, aoSalvar }: { aoFechar: () => void; aoSalvar: (desejo: Desejo) => void }) {
  const { passo, ir, falha, setFalha, raiz, pergunta } = usePassos(), [nome, setNome] = useState(''), [categoria, setCategoria] = useState(''), [link, setLink] = useState(''), [preco, setPreco] = useState('');
  const salvar = () => {
    const valor = emCentavos(preco); if (Number.isNaN(valor)) return setFalha({ campo: 'preco', mensagem: 'Informe um valor válido, como 89,90.' });
    let novo: Desejo | undefined; const erro = tentar(() => { novo = loja().addDesejo({ nome, categoria, link, preco: valor }); });
    if (novo) aoSalvar(novo); else setFalha({ campo: /link/i.test(erro) ? 'link' : /valor/i.test(erro) ? 'preco' : '', mensagem: erro });
  };
  const seguir = () => { if (!nome.trim()) return setFalha({ campo: 'nome', mensagem: 'Diga o que você quer.' }); if (passo === 0) ir(1); else salvar(); };
  return <Janela aoFechar={aoFechar}>
    <DialogHeader><DialogTitle>Novo desejo</DialogTitle><DialogDescription className="sr-only">Dois passos: o que você quer e, se quiser, o link e o preço.</DialogDescription></DialogHeader>
    <PassosDoGuia titulos={['O quê', 'Detalhes']} atual={passo} />
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); seguir(); }}>
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{passo === 1 ? 'Onde achou e por quanto?' : categoria ? 'O que você quer?' : 'Que tipo de peça?'}</h3>
      {passo === 0 && <>
        {categoria ? <button type="button" className="ev-escolhido ev-trocar" onClick={() => setCategoria('')}><RetratoDaPeca peca={{ nome, categoria }} /><strong>{nomeNaLista(CATEGORIAS_DE_PECA, categoria)}</strong><span>Trocar</span></button> : <Categorias valor="" aoMudar={setCategoria} />}
        {categoria && <Campo nome="nome" falha={falha}>{marca => <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => { setNome(e.target.value); setFalha(null); }} maxLength={80} autoComplete="off" placeholder="Jaqueta jeans" {...marca} /></label>}</Campo>}
      </>}
      {passo === 1 && <>
        <Campo nome="link" falha={falha}>{marca => <label className="ds-campo"><span>Link, se quiser</span><input type="url" inputMode="url" value={link} onChange={e => { setLink(e.target.value); setFalha(null); }} maxLength={500} autoComplete="off" placeholder="https://" {...marca} /></label>}</Campo>
        <Campo nome="preco" falha={falha}>{marca => <label className="ds-campo"><span>Preço, se quiser</span><input value={preco} onChange={e => { setPreco(e.target.value); setFalha(null); }} inputMode="decimal" autoComplete="off" placeholder="89,90" {...marca} /></label>}</Campo>
      </>}
      {categoria && <div className="ds-folha-pe liceu-pe">
        {falha && !falha.campo && <p className="liceu-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => passo === 0 ? aoFechar() : ir(0)}>{passo === 0 ? 'Cancelar' : 'Voltar'}</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{passo === 0 ? 'Continuar' : 'Guardar'}</button>
      </div>}
    </form>
  </Janela>;
}

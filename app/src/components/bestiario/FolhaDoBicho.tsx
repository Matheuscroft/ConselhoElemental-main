import { useState } from 'react';
import { CampoData, lerData, paraDigitar } from '@/components/lacos/CampoData';
import { tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ESPECIES, TIPOS_DA_ROTINA, type Bicho, type Especie, type Sexo } from '@/lib/bestiario/tipos';
import { useAppStore } from '@/stores/appStore';

/** Cadastrar ou editar um bicho. Só o nome é obrigatório; a espécie sugere o começo da rotina. */
export function FolhaDoBicho({ bicho, aoFechar, aoCriar }: { bicho: Bicho | null; aoFechar: () => void; aoCriar?: (id: string) => void }) {
  const ficha = bicho?.ficha, [apelido, setApelido] = useState(bicho?.apelido ?? ''), [especie, setEspecie] = useState<Especie | ''>(ficha?.especie ?? ''), [fora, setFora] = useState<string[]>([]);
  const [mais, setMais] = useState(!!bicho), [raca, setRaca] = useState(ficha?.raca ?? ''), [sexo, setSexo] = useState<Sexo | undefined>(ficha?.sexo), [castrado, setCastrado] = useState(ficha?.castrado);
  const [nascimento, setNascimento] = useState(paraDigitar(bicho?.nascimento)), [chegada, setChegada] = useState(paraDigitar(bicho?.chegada));
  const [veterinario, setVeterinario] = useState(ficha?.veterinario ?? ''), [ondeFica, setOndeFica] = useState(ficha?.ondeFica ?? ''), [lembrar, setLembrar] = useState((bicho?.lembrar ?? []).join('\n')), [erro, setErro] = useState('');
  const sugestoes = bicho ? [] : (ESPECIES.find(item => item.id === especie)?.rotina ?? []).map(item => ({ ...item, titulo: item.titulo ?? TIPOS_DA_ROTINA.find(tipo => tipo.id === item.tipo)!.titulo }));

  const salvar = () => {
    let criado = '';
    const falha = tentar(() => {
      const nasceu = lerData(nascimento), chegou = lerData(chegada);
      if (nasceu === null) throw new Error('Confira o nascimento: dia e mês, e o ano se souber.');
      if (chegou === null) throw new Error('Confira o dia da chegada: dia e mês, e o ano se souber.');
      const entrada = { apelido, especie: especie || undefined, raca, sexo, castrado, veterinario, ondeFica, nascimento: nasceu, chegada: chegou, lembrar: lembrar.split('\n') };
      if (bicho) useAppStore.getState().updateBicho(bicho.id, entrada);
      else criado = useAppStore.getState().addBicho(entrada, sugestoes.filter(item => !fora.includes(item.titulo)));
    });
    setErro(falha);
    if (falha) return;
    aoFechar();
    if (criado) aoCriar?.(criado);
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>{bicho ? `Editar ${bicho.apelido}` : 'Novo bicho'}</SheetTitle><SheetDescription>{bicho ? 'O nome, as datas e o que lembrar valem também no Laços.' : 'Só o nome basta. Ele aparece também no Laços, no círculo Bichos.'}</SheetDescription></SheetHeader>
      <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={apelido} onChange={e => setApelido(e.target.value)} maxLength={40} placeholder="Como você chama" /></label>
        <label className="ds-campo"><span>Espécie (opcional)</span><Seletor rotulo="Espécie" value={especie} vazio="Escolha" onChange={valor => { setEspecie(valor as Especie); setFora([]); }} opcoes={ESPECIES.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
        {sugestoes.length > 0 && <fieldset className="ds-campo"><legend>Começar a rotina com</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Começar a rotina com">{sugestoes.map(({ titulo, vezes }) => <button key={titulo} type="button" aria-pressed={!fora.includes(titulo)} onClick={() => setFora(fora.includes(titulo) ? fora.filter(item => item !== titulo) : [...fora, titulo])}>{titulo}{vezes > 1 && `, ${vezes}× ao dia`}</button>)}</div>
          <small>Dá para mudar tudo depois.</small></fieldset>}
        {!mais ? <button type="button" className="ds-elo" onClick={() => setMais(true)}>Adicionar mais</button> : <>
          <label className="ds-campo"><span>Raça (opcional)</span><input value={raca} onChange={e => setRaca(e.target.value)} maxLength={60} /></label>
          <fieldset className="ds-campo"><legend>Sexo (opcional)</legend><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Sexo">
            <button type="button" aria-pressed={sexo === 'femea'} onClick={() => setSexo(sexo === 'femea' ? undefined : 'femea')}>Fêmea</button>
            <button type="button" aria-pressed={sexo === 'macho'} onClick={() => setSexo(sexo === 'macho' ? undefined : 'macho')}>Macho</button>
          </div></fieldset>
          <fieldset className="ds-campo"><legend>Castração (opcional)</legend><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Castração">
            <button type="button" aria-pressed={castrado === true} onClick={() => setCastrado(castrado === true ? undefined : true)}>Já fez</button>
            <button type="button" aria-pressed={castrado === false} onClick={() => setCastrado(castrado === false ? undefined : false)}>Ainda não</button>
          </div></fieldset>
          <CampoData legenda="Nascimento (o ano é opcional)" valor={nascimento} aoMudar={setNascimento} />
          <CampoData legenda="Dia em que chegou (opcional)" valor={chegada} aoMudar={setChegada} />
          <label className="ds-campo"><span>Quem é o veterinário (opcional)</span><input value={veterinario} onChange={e => setVeterinario(e.target.value)} maxLength={80} placeholder="Nome ou clínica" /></label>
          <label className="ds-campo"><span>Onde fica (opcional)</span><input value={ondeFica} onChange={e => setOndeFica(e.target.value)} maxLength={120} placeholder="Quintal, aquário da sala…" /></label>
          <label className="ds-campo"><span>Para lembrar (opcional)</span><textarea rows={3} value={lembrar} onChange={e => setLembrar(e.target.value)} maxLength={2000} placeholder="Medo de fogos" /><small>Uma lembrança por linha.</small></label>
        </>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}

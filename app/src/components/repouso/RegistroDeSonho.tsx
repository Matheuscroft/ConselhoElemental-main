import { useId, useState } from 'react';
import { ArrowLeft, Plus, Sparkles, X } from 'lucide-react';
import { DIAS_PARA_TRAS, chaveDoDia, dataDaChave, diasAntes, type RegistroDeSono } from '@/lib/repouso/noites';
import { BASE_DO_SONHO, ETIQUETAS_SUGERIDAS, LIMITES_DO_SONHO, TONS, limparEtiqueta, type TomDoSonho } from '@/lib/repouso/sonhos';
import { preparoDaNoite } from '@/lib/sopro/ligacoes';
import { lerPendente } from '@/lib/sopro/pendente';
import { sonhosNosCiclos } from '@/stores/app/repouso';
import { useAppStore } from '@/stores/appStore';

const nomeDoDia = (chave: string, hoje: string, ontem: string) => chave === hoje ? 'Hoje' : chave === ontem ? 'Ontem'
  : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '');

/** O registro do sonho: o texto é o que vale; etiquetas, tom e selos são opcionais. Nada aqui interpreta o sonho. */
export function RegistroDeSonho({ dia: diaInicial, editando, aoFechar }: { dia: string; editando?: RegistroDeSono; aoFechar: (dia?: string, mensagem?: string) => void }) {
  const id = useId();
  const hoje = chaveDoDia(new Date()), ontem = chaveDoDia(diasAntes(new Date(), 1));
  const dias = Array.from({ length: DIAS_PARA_TRAS + 1 }, (_, i) => chaveDoDia(diasAntes(new Date(), i)));
  const dados = editando?.sonho;
  const [dia, setDia] = useState(editando?.dia ?? (dias.includes(diaInicial) ? diaInicial : hoje));
  const [texto, setTexto] = useState(dados?.texto ?? '');
  const [etiquetas, setEtiquetas] = useState<string[]>(dados?.etiquetas ?? []);
  const [nova, setNova] = useState('');
  const [tom, setTom] = useState<TomDoSonho | null>(dados?.tom ?? null);
  const [lucido, setLucido] = useState(dados?.lucido ?? false), [recorrente, setRecorrente] = useState(dados?.recorrente ?? false), [projecao, setProjecao] = useState(dados?.projecao ?? false);
  const [erro, setErro] = useState('');
  // O preparo feito no Sopro na véspera traz a pergunta para cima. Quem marca o selo é a pessoa: preparar não é ter acontecido.
  const registros = useAppStore(state => state.altarRegistros), dono = useAppStore(state => state.user.id), [pendente] = useState(() => lerPendente(dono));
  const preparo = editando ? undefined : preparoDaNoite(registros, pendente, dia), aconteceu = preparo?.id === 'lucido' ? lucido : projecao, mudarPreparo = preparo?.id === 'lucido' ? setLucido : setProjecao;

  const juntar = (bruta: string) => {
    const etiqueta = limparEtiqueta(bruta);
    if (!etiqueta) return;
    if (etiquetas.includes(etiqueta)) { setNova(''); return; }
    if (etiquetas.length >= LIMITES_DO_SONHO.etiquetas) { setErro(`Use até ${LIMITES_DO_SONHO.etiquetas} etiquetas.`); return; }
    setEtiquetas([...etiquetas, etiqueta.slice(0, LIMITES_DO_SONHO.etiqueta)]); setNova(''); setErro('');
  };

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    // Uma etiqueta que ficou escrita no campo entra junto.
    const todas = nova.trim() ? [...new Set([...etiquetas, limparEtiqueta(nova)])] : etiquetas;
    try {
      const entrada = { texto, etiquetas: todas, tom, lucido, recorrente, projecao };
      if (editando) useAppStore.getState().updateSonho(editando.id, entrada); else useAppStore.getState().addSonho({ ...entrada, dia });
      const ciclo = sonhosNosCiclos(useAppStore.getState().habits);
      aoFechar(dia, editando ? 'Sonho corrigido.' : ciclo ? `Sonho guardado: +${BASE_DO_SONHO} de Água no ciclo.` : 'Sonho guardado.');
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  return <form className="repouso-registro repouso-sonho-form" onSubmit={salvar} noValidate>
    <button type="button" className="ds-elo" onClick={() => aoFechar()}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
    <header className="ds-topo-guia"><h1>{editando ? 'Corrigir o sonho' : 'Anotar o sonho'}</h1><p>Escreva enquanto ainda lembra. Ele escapa rápido.</p></header>

    <label className="ds-campo" htmlFor={`${id}-texto`}><span>O sonho</span>
      <textarea id={`${id}-texto`} rows={7} maxLength={LIMITES_DO_SONHO.texto} value={texto} autoFocus={!editando}
        placeholder="Onde você estava? Quem apareceu? O que sentiu?" onChange={evento => { setTexto(evento.target.value); setErro(''); }} /></label>

    {!editando && <fieldset className="repouso-dias"><legend>Dia em que acordou</legend>
      <div>{dias.map(chave => <button key={chave} type="button" aria-pressed={dia === chave} aria-label={chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setDia(chave)}>
        <span aria-hidden="true">{nomeDoDia(chave, hoje, ontem)}</span></button>)}</div>
    </fieldset>}

    {preparo && <fieldset className="repouso-qualidade"><legend>{preparo.id === 'lucido' ? 'Você se preparou para um sonho lúcido. Percebeu que estava sonhando?' : 'Você fez o preparo da projeção. Sentiu que saiu do corpo?'}</legend>
      <div data-um=""><button type="button" aria-pressed={aconteceu} onClick={() => mudarPreparo(!aconteceu)}>Sim, aconteceu</button></div>
      <p className="repouso-dica">Se não aconteceu, siga em frente. É assim na maioria das noites.</p>
    </fieldset>}

    <fieldset className="repouso-qualidade"><legend>Tom <span>(opcional)</span></legend>
      <div>{TONS.map(([chave, nome]) => <button key={chave} type="button" aria-pressed={tom === chave} onClick={() => setTom(tom === chave ? null : chave)}>{nome}</button>)}</div>
    </fieldset>

    <fieldset className="repouso-etiquetas"><legend>Etiquetas <span>(opcional)</span></legend>
      {etiquetas.length > 0 && <ul aria-label="Etiquetas do sonho">{etiquetas.map(etiqueta => <li key={etiqueta}>
        <button type="button" aria-label={`Tirar a etiqueta ${etiqueta}`} onClick={() => setEtiquetas(etiquetas.filter(item => item !== etiqueta))}>{etiqueta}<X size={14} aria-hidden="true" /></button></li>)}</ul>}
      <div className="repouso-etiquetas-nova">
        <input type="text" aria-label="Nova etiqueta" value={nova} maxLength={LIMITES_DO_SONHO.etiqueta} placeholder="lugar, pessoa, símbolo…"
          onChange={evento => setNova(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter' || evento.key === ',') { evento.preventDefault(); juntar(nova); } }} />
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => juntar(nova)} disabled={!nova.trim()}><Plus size={16} aria-hidden="true" />Juntar</button>
      </div>
      <p className="repouso-sugestoes">{ETIQUETAS_SUGERIDAS.filter(item => !etiquetas.includes(item)).map(item => <button key={item} type="button" onClick={() => juntar(item)}>{item}</button>)}</p>
    </fieldset>

    <fieldset className="repouso-selos"><legend>Selos <span>(opcional)</span></legend>
      <div className="ds-fichas ds-fichas--linha">
        <button type="button" aria-pressed={lucido} onClick={() => setLucido(!lucido)}><Sparkles size={16} aria-hidden="true" />Lúcido</button>
        <button type="button" aria-pressed={recorrente} onClick={() => setRecorrente(!recorrente)}>Recorrente</button>
        <button type="button" aria-pressed={projecao} onClick={() => setProjecao(!projecao)}>Projeção</button>
      </div>
      <p className="repouso-dica">Lúcido é quando você sabia que estava sonhando. Recorrente é um sonho que volta. Projeção é quando você sentiu que saiu do corpo.</p>
      {projecao && <details className="repouso-ficha"><summary>Acordou sem conseguir se mexer?</summary>
        <p>Pode ser paralisia do sono: o corpo continua relaxado, como no sonho, enquanto você já acordou. É comum sentir peso no peito ou alguém no quarto. Assusta, dura de segundos a poucos minutos e passa sozinha.</p>
        <p>Ajuda respirar devagar e tentar mexer um dedo ou a língua. Dormir pouco, em horários irregulares ou de barriga para cima aumenta a chance.</p>
        <p>Se acontece muito, atrapalha o sono ou vem com muita sonolência de dia, fale com um médico.</p></details>}
    </fieldset>

    {erro && <p className="repouso-erro" role="alert">{erro}</p>}
    <div className="ds-pe-fixo"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
  </form>;
}

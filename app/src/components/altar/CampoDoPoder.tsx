/** O que o objeto faz no app, e o que a pessoa completa ao escolher. Na ficha do objeto e antes da cerimônia. */
import { Seletor } from '@/components/ui/Seletor';
import { caminhoDoCatalogo } from '@/lib/altar/caminhos';
import { PODERES, poderDe } from '@/lib/altar/consagrados';
import { LIMITES, caminhosDe, type Consagrado, type PoderId } from '@/lib/altar/tipos';
import { pessoasDe } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { nomeDaLembranca } from './lembranca';

const LIVRE = 'nenhum';
export interface EscolhaDoPoder { poder?: PoderId; frase: string; hora: string; alvoId?: string }
export const poderInicial = (objeto?: Consagrado): EscolhaDoPoder => ({ poder: objeto?.poder, frase: objeto?.frase ?? '', hora: objeto?.hora ?? '22:30', alvoId: objeto?.alvoId });

export function CampoDoPoder({ valor, aoMudar }: { valor: EscolhaDoPoder; aoMudar: (valor: EscolhaDoPoder) => void }) {
  const estado = useAppStore.getState(), cristao = caminhosDe(useAppStore(state => state.altarItens)).some(caminho => caminhoDoCatalogo(caminho.catalogo)?.grupo === 'crista'), { poder } = valor, escolhido = poderDe(poder);
  const alvos = escolhido?.pede === 'pessoa' ? pessoasDe(estado.lacosItens).filter(item => !item.guardada).map(item => ({ valor: item.id, rotulo: item.apelido }))
    : escolhido?.pede === 'meta' ? estado.cofreItens.filter(item => item.kind === 'goal').map(item => ({ valor: item.id, rotulo: item.nome }))
      : escolhido?.pede === 'lembranca' ? estado.lacosMomentos.filter(item => item.situacao === 'aconteceu').sort((a, b) => b.dia.localeCompare(a.dia)).map(item => ({ valor: item.id, rotulo: nomeDaLembranca(item) })) : [];
  const rotulo = escolhido?.pede === 'pessoa' ? 'Quem lembrar' : escolhido?.pede === 'meta' ? 'Qual meta' : 'Qual lembrança', livre = escolhido?.pede === 'pessoa' ? 'Quem o Laços sugerir' : escolhido?.pede === 'meta' ? 'A primeira meta' : 'A mais recente';
  return <>
    <fieldset className="ds-campo altar-poderes"><legend>O que ele faz no dia em que está com você</legend>
      {cristao && <p className="liceu-nota">Se for um compromisso de fé, escolha “Compromisso”: ele só lembra a oração.</p>}
      <div role="group" aria-label="O que ele faz">{PODERES.map(item => <button key={item.id} type="button" className="altar-poder" aria-pressed={poder === item.id} onClick={() => aoMudar({ ...valor, poder: poder === item.id ? undefined : item.id, alvoId: undefined })}><strong>{item.nome}</strong><small>{item.oQueFaz}</small></button>)}</div>
    </fieldset>
    {escolhido?.pede === 'frase' && <label className="ds-campo"><span>{poder === 'foco' ? 'A intenção' : 'A frase ou a oração'}</span><textarea rows={3} maxLength={LIMITES.texto} value={valor.frase} onChange={e => aoMudar({ ...valor, frase: e.target.value })} /></label>}
    {escolhido?.pede === 'hora' && <label className="ds-campo"><span>Hora de desligar</span><input type="time" value={valor.hora} onChange={e => aoMudar({ ...valor, hora: e.target.value })} /></label>}
    {(escolhido?.pede === 'pessoa' || escolhido?.pede === 'meta' || escolhido?.pede === 'lembranca') && <div className="ds-campo"><span>{rotulo}</span><Seletor rotulo={rotulo} opcoes={[{ valor: LIVRE, rotulo: livre }, ...alvos]} value={valor.alvoId ?? LIVRE} onChange={alvo => aoMudar({ ...valor, alvoId: alvo === LIVRE ? undefined : alvo })} />
      {!alvos.length && <small>{escolhido.pede === 'meta' ? 'Você ainda não tem meta no Cofre.' : escolhido.pede === 'pessoa' ? 'Você ainda não tem ninguém no Laços.' : 'Você ainda não tem lembrança no Laços.'}</small>}</div>}
  </>;
}

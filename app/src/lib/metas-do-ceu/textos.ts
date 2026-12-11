import type { MomentoId } from './periodos';

/**
 * Os textos das metas (ADR-015), escritos para o app, em tom de convite e sem previsão. Em revisão por Matheus.
 * O tema é sugestão: o app não classifica nem corrige o que a pessoa escreve.
 */
/** Vira `false` quando Matheus conferir os textos; as telas tiram o aviso sozinhas. */
export const TEXTOS_EM_REVISAO: boolean = true;

export interface TextoDoSigno {
  readonly verbo: string;
  readonly convite: string;
  readonly pergunta: string;
  readonly exemplos: readonly string[];
}

/** Na ordem do zodíaco: 0 é Áries. */
export const TEXTOS_DOS_SIGNOS: readonly TextoDoSigno[] = [
  { verbo: 'Iniciar', convite: 'Dar o primeiro passo no que está esperando a hora certa.', pergunta: 'O que você vem adiando começar?', exemplos: ['Fazer a primeira aula', 'Enviar aquele pedido'] },
  { verbo: 'Cultivar', convite: 'Repetir o simples até ele ficar firme. Corpo, casa e dinheiro gostam de constância.', pergunta: 'O que cresce se você cuidar um pouco por dia?', exemplos: ['Cozinhar em casa 3 vezes por semana', 'Anotar os gastos do mês'] },
  { verbo: 'Conversar', convite: 'Perguntar, ler, trocar ideias e levar adiante o que fizer sentido.', pergunta: 'Que conversa ou assunto está chamando você?', exemplos: ['Terminar um livro', 'Estudar um idioma 10 dias'] },
  { verbo: 'Cuidar', convite: 'Olhar para a casa, para quem está perto e para o que faz você se sentir em casa.', pergunta: 'Quem ou o que precisa do seu cuidado agora?', exemplos: ['Arrumar um cômodo', 'Visitar alguém da família'] },
  { verbo: 'Criar', convite: 'Fazer algo com a sua cara e deixar que outras pessoas vejam.', pergunta: 'O que você quer mostrar ao mundo?', exemplos: ['Terminar um desenho ou uma música', 'Apresentar um projeto'] },
  { verbo: 'Aprimorar', convite: 'Ajustar os detalhes da rotina: tirar o que sobra e consertar o que trava.', pergunta: 'Que pequeno ajuste deixaria seus dias mais leves?', exemplos: ['Marcar os exames atrasados', 'Rever os ciclos que não funcionam'] },
  { verbo: 'Equilibrar', convite: 'Rever acordos e a medida entre o que você dá e o que recebe.', pergunta: 'Que relação ou acordo pede uma conversa?', exemplos: ['Combinar a divisão da casa', 'Encontrar um amigo por semana'] },
  { verbo: 'Aprofundar', convite: 'Ficar com um assunto só e ir até o fundo dele, mesmo o que é desconfortável.', pergunta: 'O que você já sabe que precisa encarar?', exemplos: ['Resolver uma pendência antiga', 'Estudar um tema a fundo'] },
  { verbo: 'Expandir', convite: 'Olhar para longe, aprender com o caminho e fechar a estação sabendo aonde ir.', pergunta: 'Para onde você quer ir depois daqui?', exemplos: ['Planejar uma viagem', 'Conhecer um lugar novo'] },
  { verbo: 'Estruturar', convite: 'Montar a base do que você quer que dure: um plano, um horário, um primeiro degrau.', pergunta: 'O que precisa de estrutura para durar?', exemplos: ['Escolher os dias de treino e cumprir 8', 'Organizar os papéis do trabalho'] },
  { verbo: 'Experimentar', convite: 'Testar outro jeito de fazer e ficar nele tempo suficiente para saber se serve.', pergunta: 'O que você faria diferente se fosse só um teste?', exemplos: ['Provar uma modalidade nova 4 vezes', 'Entrar num grupo de estudo'] },
  { verbo: 'Recolher', convite: 'Diminuir o ritmo e juntar o que a estação deixou, antes de começar outra coisa.', pergunta: 'O que pede descanso antes de um novo começo?', exemplos: ['Uma noite por semana sem tela', 'Reler as anotações dos últimos meses'] },
];

/** O papel do signo dentro da estação: cardinal, fixo, mutável. */
export const papelDoSigno = (signo: number): string => ['Começar', 'Sustentar', 'Encerrar'][signo % 3];

export const CONVITE_DA_ESTACAO: Record<string, string> = {
  'Verão': 'O que você quer colocar em movimento até o outono?',
  'Outono': 'O que você quer colher ou reorganizar até o inverno?',
  'Inverno': 'Que base você quer fortalecer até a primavera?',
  'Primavera': 'O que você quer ver nascer até o verão?',
};

/** O tema do ano (fase 3): uma frase que dá o tom do ano civil. */
export const TEXTO_DO_ANO = {
  pergunta: 'Que frase você quer que dê o tom deste ano?',
  exemplos: ['Um ano de base firme', 'Menos pressa, mais presença', 'Cuidar do corpo'],
} as const;

export interface TextoDoMomento { readonly verbo: string; readonly fase: string; readonly convite: string; readonly pergunta: string }
export const TEXTOS_DOS_MOMENTOS: Record<MomentoId, TextoDoMomento> = {
  semear: { verbo: 'Semear', fase: 'Lua Nova', convite: 'Escolha uma intenção só. Pequena serve.', pergunta: 'O que você quer cultivar neste ciclo?' },
  agir: { verbo: 'Agir', fase: 'Quarto Crescente', convite: 'Um gesto concreto vale mais que um plano perfeito.', pergunta: 'Qual é o próximo gesto?' },
  ver: { verbo: 'Ver', fase: 'Lua Cheia', convite: 'Olhe para o que apareceu, inclusive o que você não esperava.', pergunta: 'O que ficou mais claro?' },
  soltar: { verbo: 'Soltar', fase: 'Quarto Minguante', convite: 'Agradeça, descanse e deixe ir o que não serve mais.', pergunta: 'O que você não precisa levar para o próximo ciclo?' },
};

/** Os rituais dos oito sabás (ADR-031, seção 13). Pontos de partida, em rascunho: a pessoa copia e muda. Puro. */
import type { Modelo } from './modelos';

const p = (tipo: Modelo['passos'][number]['tipo'], texto: string, minutos?: number): Modelo['passos'][number] => ({ tipo, texto, ...(minutos ? { minutos } : {}) });
const VELA = 'Acenda a vela num lugar firme, longe de tecido.';
/** Um ritual para cada sabá. Ficam fora da lista de modelos da aba Rituais, que ficaria longa demais: abrem pela página da Roda. */
export const RITUAIS_DA_RODA: readonly Modelo[] = [
  { id: 'saba-samhain', nome: 'Samhain', resumo: 'Uma luz para quem partiu.', intencao: 'Memória', passos: [
    p('gesto', 'Ponha à sua frente uma foto ou um objeto de quem você quer lembrar.'), p('gesto', VELA), p('palavra', 'Diga o nome dessa pessoa e conte uma lembrança.'),
    p('escrita', 'Escreva algo que acabou e que você deixa neste ano.'), p('silencio', 'Fique um instante com a luz.', 2), p('gesto', 'Agradeça, se despeça e apague a vela.'),
  ] },
  { id: 'saba-yule', nome: 'Yule', resumo: 'Do escuro à primeira luz.', intencao: 'Renovação', passos: [
    p('gesto', 'Apague as luzes. Deixe o caminho livre, para não tropeçar.'), p('silencio', 'Fique no escuro e note o que aparece.', 2), p('gesto', `${VELA} É a luz que volta.`),
    p('palavra', 'Diga o que sustentou você até aqui.'), p('escrita', 'Escreva o que você quer ver crescer com os dias.'), p('oferenda', 'Divida algo quente com alguém, ou tome com calma.'), p('gesto', 'Acenda as luzes da casa e apague a vela.'),
  ] },
  { id: 'saba-imbolc', nome: 'Imbolc', resumo: 'Limpar e acender.', intencao: 'Começo', passos: [
    p('gesto', 'Abra as janelas e limpe um canto da casa.'), p('gesto', 'Lave as mãos com calma, pensando no que a água leva.'), p('gesto', VELA),
    p('palavra', 'Diga o que está começando e precisa de cuidado.'), p('escrita', 'Escreva um cuidado pequeno para esta semana.'), p('gesto', 'Apague a vela.'),
  ] },
  { id: 'saba-ostara', nome: 'Ostara', resumo: 'Uma semente e um equilíbrio.', intencao: 'Crescimento', passos: [
    p('gesto', 'Fique de pé e passe o peso de um pé para o outro, até achar o meio.', 1), p('escrita', 'Escreva o que anda demais e o que anda de menos.'), p('gesto', 'Plante uma semente. Se não tiver, segure algo que brotou.'),
    p('palavra', 'Diga o que você quer ver crescer.'), p('visualizacao', 'Imagine isso no verão, já crescido.', 1), p('oferenda', 'Regue a terra.'),
  ] },
  { id: 'saba-beltane', nome: 'Beltane', resumo: 'Flores, música e corpo.', intencao: 'Alegria', passos: [
    p('gesto', 'Ponha flores ou folhas à sua volta.'), p('canto', 'Escolha uma música e deixe tocar.'), p('movimento', 'Dance do jeito que o corpo pedir.', 3), p('palavra', 'Diga o que faz você se sentir vivo.'), p('oferenda', 'Dê uma flor ou um elogio a alguém.'),
  ] },
  { id: 'saba-litha', nome: 'Litha', resumo: 'Receber a luz do dia mais longo.', intencao: 'Força', passos: [
    p('gesto', 'Vá para perto da luz do dia, sem olhar direto para o Sol.'), p('respiracao', 'Respire e sinta o calor na pele.', 2), p('palavra', 'Diga o que está no auge na sua vida.'), p('escrita', 'Escreva como você quer usar essa força.'), p('oferenda', 'Divida uma fruta da estação.'),
  ] },
  { id: 'saba-lughnasadh', nome: 'Lughnasadh', resumo: 'O pão e o que você já colheu.', intencao: 'Gratidão', passos: [
    p('gesto', 'Ponha à sua frente um pão, um grão ou algo que você fez.'), p('escrita', 'Escreva três coisas que você colheu neste ano.'), p('palavra', 'Agradeça a quem ajudou, pelo nome.'), p('oferenda', 'Parta o pão e divida.'), p('silencio', 'Coma devagar.', 2),
  ] },
  { id: 'saba-mabon', nome: 'Mabon', resumo: 'Agradecer, dividir e guardar.', intencao: 'Equilíbrio', passos: [
    p('gesto', 'Ponha na mesa frutas ou folhas da estação.'), p('palavra', 'Diga três agradecimentos.'), p('escrita', 'Faça duas listas: o que vai dividir e o que vai guardar.'), p('oferenda', 'Separe agora uma coisa para dar.'), p('silencio', 'Note o dia e a noite do mesmo tamanho.', 1),
  ] },
];

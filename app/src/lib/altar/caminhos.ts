/**
 * Os caminhos que a pessoa pode escolher (ADR-031): todos os nomes do levantamento (docs/01-Domain-Core/05, seções 1 a 9), no mesmo
 * grupo e na mesma ordem. O teste compara as duas listas: tradição nova entra nos dois lugares. O que falta, a pessoa cria. Puro.
 */
export type GrupoDeCaminho = 'hermetica' | 'bruxaria' | 'moderna' | 'popular' | 'afro' | 'indigena' | 'crista' | 'asiatica' | 'antiga';

/** `verbo`: como se diz "consagrar" ali. A pessoa troca pelo dela. */
export const GRUPOS_DE_CAMINHO: readonly { id: GrupoDeCaminho; nome: string; verbo: string }[] = [
  { id: 'hermetica', nome: 'Hermética e cerimonial', verbo: 'consagrar' },
  { id: 'bruxaria', nome: 'Bruxaria e paganismo', verbo: 'consagrar' },
  { id: 'moderna', nome: 'Moderna e mental', verbo: 'consagrar' },
  { id: 'popular', nome: 'Popular', verbo: 'benzer' },
  { id: 'afro', nome: 'Afro-brasileira e diáspora', verbo: 'consagrar' },
  { id: 'indigena', nome: 'Indígena e xamânica', verbo: 'consagrar' },
  { id: 'crista', nome: 'Cristã, espírita, judaica e islâmica', verbo: 'abençoar' },
  { id: 'asiatica', nome: 'Asiática', verbo: 'consagrar' },
  { id: 'antiga', nome: 'Antiga', verbo: 'consagrar' },
];

const NOMES: Record<GrupoDeCaminho, readonly string[]> = {
  hermetica: [
    'Hermetismo', 'Corpus Hermeticum', 'Tábua de Esmeralda', 'Caibalion', 'Alquimia ocidental', 'Paracelsismo', 'Magia natural', 'Teurgia', 'Magia cerimonial',
    'Magia salomônica', 'Goétia', 'Abramelin', 'Magia enoquiana', 'Magia planetária', 'Cabala hermética', 'Golden Dawn', 'Thelema',
    'Rosacruz', 'Martinismo', 'Teosofia', 'Caminhos da mão esquerda e direita', 'Satanismo de LaVey', 'Luciferianismo', 'Satanismo teísta',
    'Picatrix e magia astral', 'Geomancia', 'Franz Bardon', 'Maçonaria', 'Gnosticismo', 'Gnose de Samael Aun Weor', 'Quarto Caminho', 'Antroposofia',
  ],
  bruxaria: [
    'Paganismo', 'Paganismo celta', 'Paganismo romano',
    'Wicca', 'Bruxaria tradicional', 'Bruxaria verde', 'Bruxaria de cozinha', 'Bruxaria lunar', 'Bruxaria do mar', 'Bruxaria de cristais',
    'Bruxaria hedge (da cerca)', 'Bruxaria eclética', 'Magia elemental', 'Stregheria', 'Druidismo moderno', 'Paganismo nórdico (Heathenry, Ásatrú)',
    'Helenismo', 'Kemetismo', 'Feitiçaria', 'Wicca diânica, Feri e Reclaiming', 'Fé nativa eslava e Romuva', 'Povos fino-bálticos',
    'Discordianismo',
  ],
  moderna: [
    'Magia do caos', 'Sigilos', 'Servidores', 'Tulpa', 'Egrégora', 'Tecnomagia e tecnopaganismo', 'Novo Pensamento', 'Lei da atração',
    'Visualização criativa', 'Psíquica e intuitiva', 'Nova Era', 'Projeção astral', 'Conscienciologia', 'Eckankar', 'Unitário-universalismo',
    'Mestres ascensos e chama violeta', 'Registros akáshicos', 'Apometria', 'Radiônica', 'Constelação familiar', 'Florais e aromaterapia',
  ],
  popular: [
    'Benzimento', 'Simpatias', 'São Cipriano', 'Mau-olhado e figa', 'Carranca', 'Promessa e ex-voto', 'Fitinha, Círio e lavagem',
    'Banho de ervas', 'Defumação', 'Curandeirismo', 'Hoodoo', 'Braucherei', 'Cunning folk', 'Tradições ciganas (romani)',
  ],
  afro: [
    'Candomblé', 'Umbanda', 'Quimbanda', 'Batuque', 'Tambor de Mina', 'Terecô', 'Xangô do Nordeste', 'Encantaria', 'Catimbó e Jurema Sagrada',
    'Ifá', 'Santería (Lucumí)', 'Palo', 'Vodu haitiano', 'Vodum da África Ocidental', 'Voodoo da Louisiana', 'Umbandaime', 'Rastafári',
    'Iorubá e outras religiões africanas', 'Akan (Gana e Costa do Marfim)', 'Curadores do sul da África', 'Obeah, Winti e Orisha de Trinidad',
    'María Lionza', 'Espiritismo latino e caribenho',
  ],
  indigena: [
    'Xamanismo', 'Pajelança', 'Andina', 'Povos da América do Norte', 'Igreja Nativa Americana', 'Neoxamanismo', 'Santo Daime',
    'União do Vegetal', 'Barquinha', 'Toré', 'Mapuche (machi)', 'Asteca e maia', 'Havaiana (hoʻoponopono)', 'Maori (tohunga)',
    'Filipina (babaylan) e indonésia (dukun)', 'Javanesa (Kejawèn) e hinduísmo de Bali', 'Aborígene australiana', 'Guarani', 'Inuíte e sámi',
    'Tengrismo', 'Animismo', 'Coreana (Musok)',
  ],
  crista: [
    'Cristianismo', 'Judaísmo', 'Islã', 'Fé bahá’í', 'Católica popular', 'Sacramentais', 'Unção dos enfermos', 'Imposição das mãos',
    'Jejum', 'Hesicasmo', 'Mística e oração contemplativa', 'Via-sacra, adoração, romaria', 'Pentecostal e carismática', 'Cabala cristã',
    'Espiritismo', 'Passe espírita', 'Mediunidade e psicografia', 'Racionalismo Cristão', 'Cultura Racional', 'Vale do Amanhecer', 'Cabala judaica',
    'Cabala prática', 'Dhikr', 'Ruqyah', 'Marabuto e zār', 'Zoroastrismo', 'Samaritanos, drusos, iazidis e mandeus', 'Santos dos Últimos Dias (mórmons)',
    'Santa Muerte', 'Amuleto escrito islâmico (ta\'wiz)',
  ],
  asiatica: [
    'Taoismo', 'Yin-yang e cinco fases (wuxing)', 'Tai chi', 'Religião popular chinesa', 'Confucionismo', 'Hinduísmo', 'Budismo',
    'Mantra', 'Yantra', 'Mudra', 'Pranayama', 'Tantra', 'Kundalini', 'Shaktipat', 'Vajrayana', 'Yoga dos sonhos', 'Bön', 'Talismãs taoistas (fulu)',
    'Alquimia interna (neidan)', 'Qigong', 'Feng shui', 'Reiki', 'Xintoísmo, omamori e ofuda', 'Onmyōdō', 'Kuji-in', 'Shugendō',
    'Sak yant', 'Puja e homa', 'Aghori', 'Budismo: zen, vipassana, metta', 'Siquismo e jainismo', 'Ayurveda', 'Tummo', 'Johrei (Igreja Messiânica)',
    'Seicho-No-Ie', 'Soka Gakkai', 'Tenrikyo, Mahikari e Perfect Liberty', 'Hare Krishna', 'Meditação Transcendental e Brahma Kumaris',
    'Falun Gong', 'Caodaísmo e Đạo Mẫu', 'Nats de Mianmar',
  ],
  antiga: [
    'Egípcia (heka)', 'Mesopotâmica', 'Greco-romana', 'Papiros mágicos gregos', 'Seiðr', 'Galdr', 'Magia rúnica', 'Bastões mágicos islandeses',
    'Necromancia', 'Culto aos antepassados', 'Romana, etrusca e celta antigas', 'Druidas antigos', 'Merkabah',
  ],
};

export interface CaminhoDoCatalogo { id: string; nome: string; grupo: GrupoDeCaminho }
export const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const chave = (nome: string) => semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CAMINHOS: readonly CaminhoDoCatalogo[] = GRUPOS_DE_CAMINHO.flatMap(({ id: grupo }) => NOMES[grupo].map(nome => ({ id: chave(nome), nome, grupo })));
export const caminhoDoCatalogo = (id: string | undefined) => CAMINHOS.find(caminho => caminho.id === id);
export const verboDoCaminho = (catalogo: string | undefined) => GRUPOS_DE_CAMINHO.find(grupo => grupo.id === caminhoDoCatalogo(catalogo)?.grupo)?.verbo ?? 'consagrar';

/** Busca sem acento, no nome da tradição ou do grupo. Vazia, traz tudo. */
export function buscarCaminhos(busca: string): CaminhoDoCatalogo[] {
  const alvo = semAcento(busca.trim());
  return CAMINHOS.filter(({ nome, grupo }) => !alvo || semAcento(nome).includes(alvo) || semAcento(GRUPOS_DE_CAMINHO.find(item => item.id === grupo)!.nome).includes(alvo));
}

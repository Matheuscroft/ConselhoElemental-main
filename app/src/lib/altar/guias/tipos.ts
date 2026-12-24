/** O que uma tradição mostra por dentro, além da ficha: ideias, vertentes e o uso na vida real. Só tipos. */
export interface Atalho { rotulo: string; para: string }

/** Uma cena de uma sequência: uma lei, uma esfera. O que o livro diz fica em `diz`; o resto é nosso. */
export interface Cena {
  id: string; nome: string; /** Curto, abaixo do nome. */ tema: string; diz: string; /** Uma situação comum em que isso aparece. */ exemplo: string;
  /** Uma pergunta para olhar em si. */ observe: string; /** Gestos pequenos, prontos para virar encargo. */ gestos: readonly string[]; /** O limite da ideia. */ cuidado?: string; atalho?: Atalho; /** Um modelo de ritual próprio; sem ele, vale o geral. */ modelo?: string;
}
export interface Sequencia {
  tipo: 'leis' | 'esferas'; nome: string; /** O nome de uma: "lei", "esfera". */ uma: string; abertura: string; /** O que é do livro e o que é do app. */ deOnde: string;
  /** A cena de cada dia da semana, de domingo a sábado. */ semana: readonly string[]; cenas: readonly Cena[];
}
/** "O que você está vivendo" leva à cena que ajuda a olhar para isso. */
export interface Situacao { frase: string; ficha: string; cena: string }
export interface Guia {
  abertura: string; ideias: readonly { nome: string; texto: string }[]; situacoes: readonly Situacao[];
  /** Tradições próprias que beberam desta. */ legado: readonly { id: string; texto: string }[]; fontes: readonly { nome: string; url: string }[];
}

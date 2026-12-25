/** O que uma tradição mostra por dentro, além da ficha: ideias, vertentes e o uso na vida real. Só tipos. */
export interface Atalho { rotulo: string; para: string }

/** Uma cena de uma sequência: uma lei, uma esfera. O que o livro diz fica em `diz`; o resto é nosso. */
export interface Cena {
  id: string; nome: string; /** Curto, abaixo do nome. */ tema: string; diz: string; /** Uma situação comum em que isso aparece. */ exemplo: string;
  /** Como aparece quando falta e quando passa da medida. */ falta?: string; sobra?: string;
  /** Uma pergunta para olhar em si. */ observe: string; /** Gestos pequenos, prontos para virar encargo. */ gestos: readonly string[]; /** O limite da ideia. */ cuidado?: string; atalho?: Atalho; /** Um modelo de ritual próprio; sem ele, vale o geral. */ modelo?: string;
}
export interface Sequencia {
  tipo: 'leis' | 'esferas' | 'arvore' | 'fases'; nome: string; /** O nome de uma: "lei", "esfera", "sefirá". */ uma: string; abertura: string; /** O que é do livro e o que é do app. */ deOnde: string; /** Para quem nunca ouviu falar: o que se acha na tela. Vai no cartão da tradição de origem. */ convite?: string;
  /** A cena de cada dia da semana, de domingo a sábado. Pode deixar cenas de fora. */ semana: readonly string[]; cenas: readonly Cena[];
}
/** "O que você está vivendo" leva à cena que ajuda a olhar para isso. */
export interface Situacao { frase: string; ficha: string; cena: string }
export interface Guia {
  abertura: string; ideias: readonly { nome: string; texto: string }[]; situacoes: readonly Situacao[];
  /** Uma sequência de perguntas que vira ritual: os passos saem do modelo. */ roteiro?: { nome: string; texto: string; modelo: string };
  /** De onde vem, quando as irmãs são tradições próprias, e não vertentes. */ origem?: { titulo: string; texto: string; itens: readonly { id: string; epoca: string }[] };
  /** Tradições próprias que beberam desta. */ legadoTitulo?: string; legado: readonly { id: string; texto: string }[]; fontes: readonly { nome: string; url: string }[];
}

/** A parte longa de uma ficha do Compêndio: história e crenças, em palavras nossas, só com o que as fontes da ficha dizem. */
export interface TextoLongo { historia: string; crencas: string; /** Fontes lidas além das do levantamento. */ fontes?: readonly { nome: string; url: string }[] }

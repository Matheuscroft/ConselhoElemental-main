/**
 * Textos próprios das ligações entre duas pessoas (ADR-013) que faltavam: os astros pessoais entre si e com os
 * planetas lentos (29 pares). Cada par tem três textos, como a tela agrupa as ligações: afinidade (sextil e trígono),
 * encontro (conjunção) e tensão (quadratura e oposição). "O de um e o do outro" porque o aspecto vale nos dois
 * sentidos. Reflexão, sem previsão. Em revisão.
 */
export type GrupoDeLigacao = 'afinidade' | 'encontro' | 'tensao';
export type TextosDaLigacao = Readonly<Record<GrupoDeLigacao, string>>;

export const LIGACAO_DOS_PESSOAIS: Readonly<Record<string, TextosDaLigacao>> = {
  'sol-mercurio': {
    afinidade: 'O Sol de um e o Mercúrio do outro se entendem: conversa que valoriza quem o outro é, com boa escuta. Vale dizer em voz alta o que se admira.',
    encontro: 'O Sol de um e o Mercúrio do outro no mesmo ponto: o outro dá voz ao que o primeiro é, e as conversas ganham peso. Vale ouvir tanto quanto se fala.',
    tensao: 'O Sol de um e o Mercúrio do outro se atritam: o que um é pode ser questionado pelo jeito de pensar do outro. Vale discordar sem desmerecer.',
  },
  'lua-mercurio': {
    afinidade: 'A Lua de um e o Mercúrio do outro se entendem: conversa que acolhe e escuta que percebe o que não foi dito. Vale falar do que se sente.',
    encontro: 'A Lua de um e o Mercúrio do outro no mesmo ponto: o outro dá palavras ao que o primeiro sente, às vezes cedo demais. Vale perguntar antes de interpretar.',
    tensao: 'A Lua de um e o Mercúrio do outro se atritam: a razão de um pode soar fria para a emoção do outro. Vale ouvir o sentimento antes de explicar.',
  },
  'mercurio-venus': {
    afinidade: 'O Mercúrio de um e a Vênus do outro se entendem: conversa agradável, elogios e gosto por ideias bonitas. Vale usar a palavra para aproximar.',
    encontro: 'O Mercúrio de um e a Vênus do outro no mesmo ponto: palavras e afeto se misturam, com charme na conversa. Vale dizer também o que não agrada.',
    tensao: 'O Mercúrio de um e a Vênus do outro se atritam: o que se diz e o que se espera de carinho divergem. Vale combinar o jeito de conversar sobre afeto.',
  },
  'mercurio-marte': {
    afinidade: 'O Mercúrio de um e o Marte do outro se entendem: conversa direta e estimulante, com ideias que viram ação. Vale debater com respeito.',
    encontro: 'O Mercúrio de um e o Marte do outro no mesmo ponto: conversa rápida e acesa, com vontade de convencer. Vale medir o tom.',
    tensao: 'O Mercúrio de um e o Marte do outro se atritam: discussões, palavras duras e pressa. Vale respirar antes de responder.',
  },
  'sol-jupiter': {
    afinidade: 'O Sol de um e o Júpiter do outro se entendem: incentivo, generosidade e confiança no que o outro é. Vale agradecer o apoio.',
    encontro: 'O Sol de um e o Júpiter do outro no mesmo ponto: o outro amplia a confiança do primeiro, com entusiasmo e otimismo. Vale cuidar do exagero.',
    tensao: 'O Sol de um e o Júpiter do outro se atritam: o entusiasmo de um pode inflar ou ofuscar o outro. Vale medir promessas e expectativas.',
  },
  'sol-saturno': {
    afinidade: 'O Sol de um e o Saturno do outro se entendem: apoio firme, estabilidade e respeito a quem o outro é. Vale demonstrar o afeto, além do compromisso.',
    encontro: 'O Sol de um e o Saturno do outro no mesmo ponto: o outro traz estrutura e seriedade, e pode soar como cobrança. Vale equilibrar limite e incentivo.',
    tensao: 'O Sol de um e o Saturno do outro se atritam: sensação de ser cobrado ou limitado. Vale conversar sobre expectativas, em vez de calar.',
  },
  'sol-urano': {
    afinidade: 'O Sol de um e o Urano do outro se entendem: estímulo à originalidade e à liberdade. Vale incentivar o que há de diferente no outro.',
    encontro: 'O Sol de um e o Urano do outro no mesmo ponto: o outro sacode o jeito de ser do primeiro, com novidade e surpresa. Vale combinar espaço e presença.',
    tensao: 'O Sol de um e o Urano do outro se atritam: instabilidade, surpresas e vontade de liberdade que incomodam. Vale conversar sobre o espaço de que cada um precisa.',
  },
  'sol-netuno': {
    afinidade: 'O Sol de um e o Netuno do outro se entendem: sensibilidade e inspiração mútuas. Vale dar forma ao que se sonha juntos.',
    encontro: 'O Sol de um e o Netuno do outro no mesmo ponto: encanto e idealização, com o outro vendo o melhor do primeiro. Vale conferir a realidade com ternura.',
    tensao: 'O Sol de um e o Netuno do outro se atritam: confusão, idealização ou decepção. Vale conversar com clareza e conferir os fatos.',
  },
  'sol-plutao': {
    afinidade: 'O Sol de um e o Plutão do outro se entendem: intensidade que fortalece e transforma. Vale usar a profundidade para se apoiar.',
    encontro: 'O Sol de um e o Plutão do outro no mesmo ponto: o outro desperta o poder do primeiro, com intensidade marcante. Vale cuidar para não dominar.',
    tensao: 'O Sol de um e o Plutão do outro se atritam: disputas de poder e de controle. Vale reconhecer o que se teme perder e conversar sobre limites.',
  },
  'lua-jupiter': {
    afinidade: 'A Lua de um e o Júpiter do outro se entendem: acolhimento generoso e otimismo que conforta. Vale retribuir o cuidado.',
    encontro: 'A Lua de um e o Júpiter do outro no mesmo ponto: o outro amplia o conforto do primeiro, com calor e abundância afetiva. Vale cuidar do excesso.',
    tensao: 'A Lua de um e o Júpiter do outro se atritam: o entusiasmo de um pode atropelar a sensibilidade do outro. Vale respeitar o ritmo da emoção.',
  },
  'lua-saturno': {
    afinidade: 'A Lua de um e o Saturno do outro se entendem: segurança, constância e apoio prático. Vale mostrar também a ternura.',
    encontro: 'A Lua de um e o Saturno do outro no mesmo ponto: o outro traz estrutura à emoção do primeiro, e pode soar frio. Vale pedir e oferecer acolhimento.',
    tensao: 'A Lua de um e o Saturno do outro se atritam: sensação de distância ou de cobrança emocional. Vale dizer o que se sente, em vez de se retrair.',
  },
  'lua-urano': {
    afinidade: 'A Lua de um e o Urano do outro se entendem: leveza, novidade e espaço para sentir de modo livre. Vale combinar liberdade e presença.',
    encontro: 'A Lua de um e o Urano do outro no mesmo ponto: o outro agita as emoções do primeiro, com imprevisto e estímulo. Vale respeitar a necessidade de segurança.',
    tensao: 'A Lua de um e o Urano do outro se atritam: inquietação, surpresas e dificuldade de constância. Vale combinar o que dá segurança a cada um.',
  },
  'lua-netuno': {
    afinidade: 'A Lua de um e o Netuno do outro se entendem: empatia, sensibilidade e sensação de ser compreendido sem palavras. Vale ancorar a ternura em gestos concretos.',
    encontro: 'A Lua de um e o Netuno do outro no mesmo ponto: fusão e compaixão, com limites que se misturam. Vale preservar o espaço de cada um.',
    tensao: 'A Lua de um e o Netuno do outro se atritam: confusão emocional e idealização. Vale falar com clareza do que se sente e do que se espera.',
  },
  'lua-plutao': {
    afinidade: 'A Lua de um e o Plutão do outro se entendem: vínculo profundo, que transforma. Vale usar a intensidade para aprofundar a confiança.',
    encontro: 'A Lua de um e o Plutão do outro no mesmo ponto: o outro mexe fundo nas emoções do primeiro, com intensidade e apego. Vale falar do que pesa.',
    tensao: 'A Lua de um e o Plutão do outro se atritam: ciúme, controle e medo de perda. Vale reconhecer o medo e conversar sem exigir domínio.',
  },
  'mercurio-jupiter': {
    afinidade: 'O Mercúrio de um e o Júpiter do outro se entendem: conversa que amplia horizontes, com troca de ideias e incentivo ao aprendizado. Vale seguir aprendendo juntos.',
    encontro: 'O Mercúrio de um e o Júpiter do outro no mesmo ponto: ideias que crescem na conversa, com entusiasmo e visão ampla. Vale conferir os detalhes.',
    tensao: 'O Mercúrio de um e o Júpiter do outro se atritam: exagero, promessas e discordância sobre o que é essencial. Vale checar fatos e prazos.',
  },
  'mercurio-saturno': {
    afinidade: 'O Mercúrio de um e o Saturno do outro se entendem: conversa séria e organizada, com bom senso. Vale deixar espaço para a leveza.',
    encontro: 'O Mercúrio de um e o Saturno do outro no mesmo ponto: o outro dá rigor ao pensamento do primeiro, e pode soar crítico. Vale ouvir sem se defender.',
    tensao: 'O Mercúrio de um e o Saturno do outro se atritam: críticas, silêncios e sensação de ser julgado. Vale falar de modo claro e gentil.',
  },
  'mercurio-urano': {
    afinidade: 'O Mercúrio de um e o Urano do outro se entendem: conversa criativa e ideias novas. Vale registrar o que surge.',
    encontro: 'O Mercúrio de um e o Urano do outro no mesmo ponto: o outro sacode as ideias do primeiro, com surpresa e estímulo. Vale concluir o que se começa.',
    tensao: 'O Mercúrio de um e o Urano do outro se atritam: opiniões bruscas e discordâncias. Vale ouvir o diferente sem se fechar.',
  },
  'mercurio-netuno': {
    afinidade: 'O Mercúrio de um e o Netuno do outro se entendem: conversa sensível e imaginativa. Vale dar forma ao que se intui.',
    encontro: 'O Mercúrio de um e o Netuno do outro no mesmo ponto: palavras que sugerem mais do que dizem, com risco de mal-entendido. Vale confirmar o que foi entendido.',
    tensao: 'O Mercúrio de um e o Netuno do outro se atritam: vagueza e confusão na comunicação. Vale simplificar e registrar os acordos.',
  },
  'mercurio-plutao': {
    afinidade: 'O Mercúrio de um e o Plutão do outro se entendem: conversa profunda e perspicaz. Vale usar a franqueza com cuidado.',
    encontro: 'O Mercúrio de um e o Plutão do outro no mesmo ponto: conversa intensa, em que o outro mergulha nas ideias do primeiro. Vale respeitar o que não se quer dizer.',
    tensao: 'O Mercúrio de um e o Plutão do outro se atritam: disputas de versão e palavras duras. Vale distinguir diálogo de convencimento.',
  },
  'venus-jupiter': {
    afinidade: 'A Vênus de um e o Júpiter do outro se entendem: generosidade, alegria e carinho que cresce. Vale celebrar o que existe entre os dois.',
    encontro: 'A Vênus de um e o Júpiter do outro no mesmo ponto: o outro amplia o afeto do primeiro, com calor e abundância. Vale cuidar do excesso.',
    tensao: 'A Vênus de um e o Júpiter do outro se atritam: expectativas altas e exagero nos gestos. Vale medir o que se promete.',
  },
  'venus-saturno': {
    afinidade: 'A Vênus de um e o Saturno do outro se entendem: lealdade, constância e vínculo que amadurece. Vale mostrar o afeto com gestos.',
    encontro: 'A Vênus de um e o Saturno do outro no mesmo ponto: o outro traz seriedade ao afeto do primeiro, com compromisso e cautela. Vale permitir leveza.',
    tensao: 'A Vênus de um e o Saturno do outro se atritam: frieza, receio de rejeição e cobrança. Vale conversar sobre o que cada um precisa.',
  },
  'venus-urano': {
    afinidade: 'A Vênus de um e o Urano do outro se entendem: afeto leve, novidade e amizade. Vale garantir presença junto com a liberdade.',
    encontro: 'A Vênus de um e o Urano do outro no mesmo ponto: atração súbita e fora do padrão. Vale combinar o que cada um espera.',
    tensao: 'A Vênus de um e o Urano do outro se atritam: inconstância, surpresas e necessidade de espaço. Vale dizer o que se precisa antes que vire corte.',
  },
  'venus-netuno': {
    afinidade: 'A Vênus de um e o Netuno do outro se entendem: romantismo, ternura e sensibilidade artística. Vale expressar o afeto de modo concreto.',
    encontro: 'A Vênus de um e o Netuno do outro no mesmo ponto: encanto e idealização. Vale ver a pessoa como ela é, sem perder a ternura.',
    tensao: 'A Vênus de um e o Netuno do outro se atritam: ilusão e decepção. Vale observar atitudes, mais do que promessas.',
  },
  'venus-plutao': {
    afinidade: 'A Vênus de um e o Plutão do outro se entendem: atração profunda e vínculo que transforma. Vale usar a intensidade para criar intimidade.',
    encontro: 'A Vênus de um e o Plutão do outro no mesmo ponto: paixão intensa e marcante, com risco de possessividade. Vale amar sem controlar.',
    tensao: 'A Vênus de um e o Plutão do outro se atritam: ciúme, posse e disputas. Vale falar do medo de perder, em vez de controlar.',
  },
  'marte-jupiter': {
    afinidade: 'O Marte de um e o Júpiter do outro se entendem: entusiasmo e iniciativa, com energia que anima. Vale escolher um projeto em comum.',
    encontro: 'O Marte de um e o Júpiter do outro no mesmo ponto: o outro amplia a energia do primeiro, com coragem e exagero. Vale medir o passo.',
    tensao: 'O Marte de um e o Júpiter do outro se atritam: impulsividade e excesso de promessas. Vale combinar quanto de cada um cabe no plano.',
  },
  'marte-saturno': {
    afinidade: 'O Marte de um e o Saturno do outro se entendem: energia disciplinada, com método e persistência. Vale permitir o espontâneo.',
    encontro: 'O Marte de um e o Saturno do outro no mesmo ponto: o outro freia ou estrutura a ação do primeiro, e pode haver frustração. Vale alinhar o ritmo.',
    tensao: 'O Marte de um e o Saturno do outro se atritam: pressão, irritação e sensação de ser travado. Vale conversar sobre ritmo e limites.',
  },
  'marte-urano': {
    afinidade: 'O Marte de um e o Urano do outro se entendem: estímulo, ousadia e liberdade para agir. Vale usar a energia em algo novo.',
    encontro: 'O Marte de um e o Urano do outro no mesmo ponto: energia súbita e imprevista, com atração por riscos. Vale combinar o que cabe a cada um.',
    tensao: 'O Marte de um e o Urano do outro se atritam: reações bruscas, tensão e impaciência. Vale contar até três antes de reagir.',
  },
  'marte-netuno': {
    afinidade: 'O Marte de um e o Netuno do outro se entendem: ação inspirada, com compaixão e imaginação. Vale firmar prazos.',
    encontro: 'O Marte de um e o Netuno do outro no mesmo ponto: a energia de um se dissolve ou se inspira no outro, com ambiguidade. Vale dizer com clareza o que se quer fazer.',
    tensao: 'O Marte de um e o Netuno do outro se atritam: confusão sobre quem faz o quê, com cansaço e dispersão. Vale combinar as tarefas de forma simples.',
  },
  'marte-plutao': {
    afinidade: 'O Marte de um e o Plutão do outro se entendem: determinação em conjunto, com foco e força. Vale usar a intensidade a favor de algo que importe.',
    encontro: 'O Marte de um e o Plutão do outro no mesmo ponto: intensidade e poder marcantes, com risco de confronto. Vale negociar, em vez de vencer.',
    tensao: 'O Marte de um e o Plutão do outro se atritam: disputas de poder e raiva. Vale dar ao corpo um escoadouro e conversar com calma.',
  },
};

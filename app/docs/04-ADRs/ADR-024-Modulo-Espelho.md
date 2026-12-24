---
title: "ADR-024: Módulo Espelho (aparência e cuidado pessoal)"
date: "2026-12-20"
status: "Aceito — Matheus, 20/12/2026: nome Espelho (o editor do mago passa a ser Camarim, 21/12/2026), área nova Terra › Cuidado pessoal, pontuação proposta, fase 1 com manutenções e rotinas, Lua desligada por padrão, guarda-roupa dentro do módulo. Fases 1 a 5 publicadas em 22/12/2026 (ver "como foi construída" de cada uma); SQL sync_espelho, sync_espelho_servicos, fotos_do_espelho, sync_espelho_produtos, sync_espelho_guarda_roupa e sync_espelho_progresso aprovados por ele e aplicados em 22/12/2026. Apagar tudo, visita única, atalho da Enfermaria e passo ligado à Botica publicados em 23/12/2026."
---

# ADR-024: Módulo Espelho (aparência e cuidado pessoal)

## Contexto

Matheus quer um módulo para aparência e cuidado pessoal: cortar o cabelo, aparar a barba, roupas, skincare e outros cuidados.

O que mais atrapalha nesse assunto é esquecer: quando foi o último corte, há quanto tempo a barba não é aparada, quando o protetor solar acaba, qual corte deu certo e com quem. Hoje cada coisa vira um ciclo solto, a foto do corte fica perdida na galeria e o produto aberto vence no armário.

O módulo junta tudo em volta de um caminho:

**rotina → manutenção → registro → lembrete**

Celular primeiro, sem IA (funcionalidade futura no app inteiro).

**XP e pontuação só mudam com aprovação de Matheus.** A seção "Pontuação" abaixo foi aprovada por ele em 20/12/2026, como estava proposta.

## Princípios

1. **Registra, não julga.** Nada de nota de beleza, porcentagem de pele boa, "antes ruim, depois bom" ou comparação com outras pessoas.
2. **Para qualquer pessoa.** Barba, maquiagem, depilação e unhas são opcionais e se ligam na primeira abertura, sem perguntar o gênero. Quem não liga a barba nunca vê a barba.
3. **Não diagnostica.** O app guarda o que a pessoa ou o profissional disse. Não indica produto, não diz se dois ativos combinam e não interpreta foto.
4. **Não duplicar.** Problema clínico (acne, queda de cabelo, dermatite, micose de unha) fica na Enfermaria. Remédio (minoxidil, isotretinoína, antifúngico) fica na Botica. Gasto fica no Cofre. O Espelho aponta para eles.
5. **Cuidado, não consumo.** O app não premia comprar produto ou roupa.

## O que já existe e serve

Boa parte do módulo já tem peça pronta no app. Nada aqui pede regra nova de recorrência.

| Precisa | Já existe |
|---|---|
| "Corto o cabelo a cada ~30 dias, contando do último corte" | Ciclo "A cada N dias" com **"Contar da última vez que fiz"** (`recurrenceConfig.fromLast`, [ADR-009](ADR-009-Tarefas-de-Periodo.md) §8). Vence N dias depois da última conclusão e espera na lista, fora da Harmonia |
| Skincare de manhã com passos | Ciclo com passos |
| Rotina encadeada (limpar → tratar → hidratar → protetor) como um conjunto | **Ritual**, reservado em [00-Entidades](../01-Domain-Core/00-Entidades.md) para conjuntos de ciclos feitos juntos, ainda não construído |
| Produto que acaba | Estoque e estimativa da Botica (`situacaoDoEstoque`) como modelo; o item não vira item da Botica |
| Fotos privadas | Espaços privados do Liceu, da Enfermaria e do Ateliê: foto redesenhada no aparelho, sem o local, nome sorteado |
| Gasto com corte e produtos | Cofre |
| "Faz tempo que…" | Recados do Santuário ([ADR-023](ADR-023-Recados-do-Santuario.md)) |
| Lua para cortar o cabelo | Astrologia (fase da Lua já calculada) |

## Desenho

### Primeira abertura

Uma tela com interruptores: **Cabelo, Barba, Pele, Unhas, Sobrancelha e pelos, Maquiagem, Roupas, Perfume.** Liga o que usa. Dá para mudar depois. Nada mais é perguntado.

### 1. Rotinas

- Skincare da manhã e da noite, banho, cuidado com o cabelo (hidratação, máscara), barba diária.
- Cada rotina é **um ciclo com passos**, criado pelo Espelho com `sourceModule: 'modulo_espelho'`, com modelos prontos para começar ("Pele, manhã: limpar, hidratar, protetor").
- Um passo pode apontar para um produto da prateleira ("Hidratante X"). Concluir o passo não mexe no estoque: o produto é estimado por tempo, não por uso (ver "Prateleira").
- Se o Ritual for construído, as rotinas podem virar rituais depois. O Espelho não espera por ele.

### 2. Manutenções por intervalo

É o coração do módulo.

- **Catálogo inicial:** corte de cabelo, aparar a barba, desenhar a barba, sobrancelha, unha da mão, unha do pé, raiz ou tintura, hidratação profunda, depilação, troca da lâmina, troca da escova de dentes, lavar os pincéis de maquiagem. **Desde 22/12/2026 a troca da escova só aparece na Boca** ([ADR-027](ADR-027-Boca-na-Enfermaria.md), decisão de Matheus): o registro e o ciclo continuam aqui, com os mesmos pontos.
- Cada manutenção é um **ciclo "A cada N dias", contando da última vez**. O app sugere o N (corte 30, barba 7, lâmina 14, escova 90) e a pessoa troca.
- **O relógio:** cada manutenção mostra "último corte há 24 dias · próximo por volta do dia 26". Com três registros ou mais, o app mostra a média real ("você costuma cortar a cada 34 dias") e oferece ajustar o N; nunca ajusta sozinho.
- **Em casa ou com profissional:** a manutenção diz qual dos dois. Com profissional, o registro abre o "Serviço" (abaixo).
- **Lua (desligada por padrão, Matheus, 20/12/2026):** uma linha "Lua crescente: na tradição popular, bom para o cabelo crescer". Sempre como tradição, nunca como conselho, e nunca muda o prazo.

### 3. Profissionais e serviços

- **Profissional:** nome, lugar, contato, o que faz (barbeiro, cabeleireiro, manicure, esteticista, depiladora, maquiador), preço de referência.
- **Serviço:** data, profissional, o que foi feito, **o que você pediu** (texto livre: "máquina 2 dos lados, tesoura em cima"), preço, nota curta de como ficou.
- **Foto de referência e foto do resultado.** O uso principal é abrir na cadeira e mostrar "esse aqui, igual da última vez". O serviço marcado com estrela vira **"o corte que deu certo"** e fica no topo.
- O preço pode ir para o Cofre como gasto, se a pessoa quiser. O Espelho não guarda soma de gastos própria.

### 4. Prateleira (produtos)

- **Produto:** nome, tipo (limpador, hidratante, protetor, sérum, shampoo, condicionador, pomada, óleo de barba, perfume, maquiagem…), ativo principal em texto livre, para que parte é.
- **Validade depois de aberto:** a pessoa digita o que está no potinho da embalagem (6M, 12M, 24M) e a data em que abriu. O app avisa quando passar.
- **Quando acaba:** a pessoa diz quanto costuma durar ("uns 2 meses"). O app estima, avisa perto do fim e oferece pôr na lista de compras. Com dois ou mais potes registrados, usa a duração real.
- **Funcionou?** Sim, mais ou menos, não, com nota. Quem marcou "não" vê o produto riscado na próxima compra.
- O app **não** diz se dois ativos combinam (princípio 3). Se a pessoa quiser lembrar disso, escreve na nota do produto.

### 5. Guarda-roupa

Fica dentro do Espelho, na subárea Roupas e estilo, e não vira módulo próprio (Matheus, 20/12/2026).


- **Peça:** foto, categoria (camisa, calça, sapato, acessório…), cor, estação, ocasião (dia a dia, trabalho, festa, treino), onde comprou, data.
- **Usei hoje:** um toque marca a peça ou o look. Daí saem "última vez que usei" e **"peças paradas há 6 meses"**, para decidir o que doar, vender ou consertar.
- **Looks:** combinações salvas, com foto opcional.
- **Diário do que vesti:** o look de um dia, com a ocasião. Ligado a um rolê do Laços, responde "o que eu usei no aniversário dela no ano passado?".
- **Cuidados:** costureira (ajuste, barra), lavanderia, sapateiro. Viram encargos comuns com a peça anotada.
- **Lista de desejos:** peça que quer, com link e preço. Comprar não paga.

### 6. Fotos de progresso (fase futura)

- Rosto, cabelo, barba crescendo, pele: fotos guiadas com a mesma moldura e um lembrete de luz e ângulo.
- Comparação lado a lado por data, sem nota e sem legenda automática.
- Só aparecem dentro do Espelho, nunca no painel nem em recado.

### Peça viva e painel

- **Cartão no Santuário:** a próxima manutenção ("Corte em 6 dias") e o produto mais perto de acabar.
- **Peça viva** (na linha das peças vivas dos Treinos e da Enfermaria): um espelho de mão cuja moldura se completa até a próxima manutenção, ou um frasco que esvazia. Visual com Fábio.

### Recados (entram no catálogo do ADR-023, fase 2 dele)

| Recado | Tipo |
|---|---|
| "Faz 34 dias do último corte" (passou do N) | convite |
| "O protetor solar acaba por volta de sexta" | atenção |
| "O sérum aberto em junho passou da validade" | atenção |
| "6 peças paradas há meio ano" (no máximo 1× por mês) | convite |

O texto não leva nome de profissional nem de produto quando "Nomes nos recados" estiver desligado.

## Área

Nenhuma área atual serve bem:

- **Saúde Física › Saúde da pele** é clínica e continua sendo da Enfermaria.
- **Emoções › Autocuidado** é emocional.
- **Marca Pessoal** (Fogo) é posicionamento e redes sociais.
- **Casa** é o espaço, não a pessoa.

No Ateliê, Matheus preferiu área nova a subárea forçada (Terra › Técnica, 19/12/2026). Aqui seguiu o mesmo caminho (Matheus, 20/12/2026):

**Terra › Cuidado pessoal** (`area-cuidado-pessoal`), no catálogo universal, com glifo novo, e subáreas:

| Subárea | Exemplos |
|---|---|
| Cabelo | corte, hidratação, tintura |
| Barba e pelos | barba, sobrancelha, depilação |
| Pele | skincare, protetor solar |
| Unhas | mão, pé |
| Higiene | banho, escova, lâmina |
| Maquiagem | rotina, pincéis |
| Roupas e estilo | guarda-roupa, costureira, lavanderia |
| Perfume | — |

Terra porque é cuidado concreto e repetido com o corpo e as coisas, como Saúde Física e Casa.

## Sem pagar duas vezes

1. **Problema de pele, cabelo ou unha que pede médico** é registro da Enfermaria (dermatologista). O Espelho mostra um atalho "Registrar na Enfermaria", e não guarda o problema.
2. **Remédio** é item da Botica, mesmo que se passe na pele. O passo da rotina pode apontar para o item da Botica, mas a dose paga pela regra da Botica.
3. **Procedimento estético com médico** (peeling médico, laser, toxina) é atendimento da Enfermaria. Com esteticista, é serviço do Espelho.
4. **Gasto** é do Cofre; o Espelho só envia.

## Pontuação (aprovada por Matheus, 20/12/2026)

Nenhuma fórmula nova: só regras que já existem.

| O quê | Como entra | Paga |
|---|---|---|
| Rotina (skincare, banho, cabelo) | Ciclo com passos | Pela régua dos Ciclos, com o tempo previsto da rotina |
| Manutenção em casa (barba, lâmina, unha) | Ciclo "a cada N, da última vez" | Como um ciclo comum, base 5, sem tempo previsto, como as contas do Cofre |
| Serviço com profissional (corte, manicure) | Ciclo "a cada N, da última vez" | Base 5, só no "Fui", como a consulta da Enfermaria |
| Serviço único (corte para um casamento) | Encargo | Como qualquer encargo |
| Costureira, lavanderia, sapateiro | Encargo | Como qualquer encargo |
| Produto, peça, look, foto, "usei hoje", lista de desejos, compra | Só registro | Não paga |

- **Área:** Terra › Cuidado pessoal, na subárea da rotina ou da manutenção. Sem divisão por padrão.
- **Harmonia do dia:** rotina com dias fixos entra como ciclo comum. Manutenção "da última vez" fica de fora (já é a regra do ADR-009).
- **Prana:** nada.
- Faísca de Fogo, marcos e equilíbrio elemental como em qualquer ciclo.

## Privacidade

Aparência não é dado de saúde, mas foto do rosto e do corpo é sensível para a pessoa.

- Fotos num **espaço privado** próprio, nas mesmas regras do Liceu, da Enfermaria e do Ateliê: cada conta só vê a própria pasta, foto redesenhada no aparelho (sem local), nome sorteado, endereço temporário.
- Foto não vai para recado, notificação, URL nem log. As fotos de progresso nunca aparecem fora do Espelho.
- Nada vai para IA nem para serviço externo.
- Dá para apagar tudo do módulo, inclusive as fotos, e exportar em JSON. Fotos fora da cópia de segurança, como no Liceu.
- Excluir a conta apaga as fotos antes.

## Ligações com outros módulos

- **Ciclos e encargos:** `sourceModule: 'modulo_espelho'`; a manutenção e a rotina guardam o ciclo de que fazem parte.
- **Enfermaria:** atalho de ida; nenhuma leitura automática.
- **Botica:** o passo da rotina pode apontar para um item; a Botica não muda.
- **Cofre:** "Lançar no Cofre" no serviço e na compra de produto.
- **Laços:** o look do dia pode apontar para um rolê.
- **Astrologia:** fase da Lua, só leitura, desligada por padrão.
- **Recados:** catálogo acima.

## Dados

Registros novos no modelo por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), numa migração `sync_espelho` a mostrar a Matheus antes. A fase 1 usa uma tabela só, `self_care_items`, com os tipos `ajustes`, `manutencao` e `rotina`; as fases seguintes ampliam os tipos e criam a tabela de registros. O desenho completo:

- **ajustes** do módulo (interruptores, lua);
- **manutenção** (tipo, em casa ou profissional, ciclo ligado, profissional preferido);
- **profissional**;
- **serviço** (data, profissional, manutenção, pedido, preço, nota, estrela, fotos);
- **produto** (tipo, ativo, aberto em, validade depois de aberto, duração, situação, nota);
- **peça**, **look** e **uso** (peça ou look, data, rolê do Laços);
- **foto de progresso** (fase 5).

Fotos num espaço privado `espelho`, em outra migração, como o `saude` da Enfermaria.

## Fase 1, como foi construída (21/12/2026)

O que o código fez diferente ou além do texto acima; onde divergiu, vale o código.

- **Dados:** uma tabela `self_care_items` (SQL `20261225120000_sync_espelho.sql`) com os tipos `ajustes` (um registro: interruptores e Lua), `manutencao` e `rotina`. Não há tabela de registros: quando cada cuidado foi feito vive só nas conclusões do ciclo, como na Morada.
- **Manutenção:** ciclo `espelho-manutencao-<id>`, `INTERVAL` com `fromLast`, base 5, sem tempo previsto, `sourceModule: 'modulo_espelho'`. "Em casa ou com profissional" é só um rótulo na fase 1 (paga igual); o serviço, com data, preço e foto, é da fase 2. O relógio é o de `lib/temporal/ultima-vez.ts`, o mesmo da Morada.
- **N sugeridos:** do ADR, corte 30, barba 7, lâmina 14 e escova 90; propostos pelo módulo, para Matheus conferir: raiz ou tintura 45, hidratação profunda 15, desenhar a barba 14, sobrancelha 21, depilação 28, unha da mão 14, unha do pé 21, pincéis 14. A lâmina aparece com Barba ou com Sobrancelha e pelos; a escova de dentes aparece sempre.
- **Interruptores:** os oito são guardados, mas Roupas e Perfume ainda não têm tela (fases 4 e 3). Desligar um item só deixa de sugeri-lo: o que já foi cadastrado fica.
- **Rotina:** ciclo `espelho-rotina-<id>` com passos (`childHabits`, 1 ponto cada, com o tempo previsto), pela régua dos Ciclos, sem regra de pontos própria. Como em qualquer ciclo com passos, a subárea mora nos passos (o pai fica sem subárea) e o tempo do pai é a soma dos passos. Os passos se ajustam em Ciclos; o Espelho edita nome, subárea, dias e parte do dia. Modelos: Pele manhã, Pele noite, Banho, Cabelo da semana (domingo) e Barba de todo dia; textos propostos para Matheus conferir.
- **Lua:** ajuste desligado por padrão; liga uma linha de tradição popular no corte de cabelo (quatro quartos, pela longitude da Lua que a Astrologia calcula). Nunca entra no relógio nem no ciclo.
- **Cartão no Santuário:** a próxima manutenção; o produto mais perto de acabar entra com a prateleira (fase 3). Em Ciclos, a manutenção mostra o relógio.
- **Glifo:** provisório (espelho de mão); o desenho final é do Fábio. O sigilo `espelho` já existia na `main` (desenho definitivo) e foi mantido.
- **Ficou para depois:** recados do Espelho (catálogo do [ADR-023](ADR-023-Recados-do-Santuario.md)), serviços e fotos, prateleira, guarda-roupa e fotos de progresso.

## Fase 2, como foi construída (22/12/2026)

Profissionais e serviços, com as fotos num espaço privado novo. Nenhuma regra de pontos nova: o que paga é o ciclo da manutenção, como na fase 1.

- **Mesma tabela:** profissional e serviço entram em `progress_sync.self_care_items` (`kind` passa a aceitar `profissional` e `servico`; migração `sync_espelho_servicos`). A manutenção ganha `profissionalId` (o de sempre).
- **O "Fui":** numa manutenção com profissional o botão vira "Fui" e abre a folha do serviço (dia, com quem, o que foi feito, **o que você pediu**, fotos, preço, como ficou). Registrar conclui o ciclo (base 5, um por dia). Um segundo serviço no mesmo dia registra e não paga de novo. "Outro dia" some nesses cuidados: o dia é um campo da folha.
- **Só com manutenção:** o serviço sempre pertence a uma manutenção com profissional. Serviço único (corte para um casamento) é encargo e fica fora, como já dizia a tabela de pontos.
- **O corte que deu certo:** uma estrela por cuidado (marcar outro tira a anterior); o serviço com estrela fica no topo, com as fotos, para abrir na cadeira.
- **Fotos:** até 3 de referência e 3 de resultado por serviço, no balde privado `espelho` (migração `fotos_do_espelho`, 1 MB, só JPEG, pasta da própria conta, mesmas regras do Ateliê). Redesenhadas no aparelho, nome sorteado, endereço temporário; só com conta. Apagar o serviço, tirar a foto ou tirar o cuidado apaga os arquivos; excluir a conta apaga a pasta inteira antes. Fora da cópia de segurança.
- **Lançar no Cofre:** o preço do serviço vira gasto, uma vez só (fica marcado), como na Morada. Depois de lançado, o valor do serviço trava; o Espelho não guarda soma própria.
- **Apagar o serviço não desfaz o "Fui":** os pontos ficam; para desfazer o dia, o Histórico do cuidado.
- **Profissionais:** nome, o que faz, lugar, contato e preço de referência (só lembrança). Arquivar guarda o histórico; tirar solta o nome dos serviços e do cuidado, sem apagá-los.
- **Fica para depois:** serviço único como encargo, recados do Espelho (ADR-023), "Registrar na Enfermaria" e a ligação do passo da rotina com a Botica.

## Fase 3, como foi construída (22/12/2026)

A prateleira, numa aba do Espelho. Nada paga. Publicada em 22/12/2026; SQL aprovado por Matheus e aplicado no mesmo dia.

- **Mesma tabela:** produto entra em `progress_sync.self_care_items` (`kind` passa a aceitar `produto`; migração `sync_espelho_produtos`). Os potes moram dentro do produto.
- **Produto:** nome, tipo (13 tipos, cada um preso a um interruptor; higiene e "outro" sempre aparecem), ativo em texto livre, validade do potinho (3 a 36 meses), duração que a pessoa estima, "Funcionou?" e nota. Perfume ganhou tela aqui.
- **Potes:** "Abri um" (data e preço opcional) e "Acabou". Abrir outro fecha o anterior. Com dois potes acabados, a previsão usa a média real. "Perto de acabar" começa 7 dias antes.
- **Lista de compras:** fica na própria prateleira (o app não tem uma lista geral). Sai da lista ao abrir um pote novo. Quem marcou "não" aparece riscado.
- **Cofre:** o preço do pote pode ser lançado uma vez.
- **Santuário:** o cartão mostra o produto perto de acabar; sem próxima manutenção, ele vira a frase principal.
- **Recados (ADR-023), módulo `espelho`:** manutenção que passou do prazo (convite), produto perto de acabar e produto vencido depois de aberto (atenção). Nomes de produto e de cuidado seguem "Nomes nos recados"; nome de profissional nunca aparece.
- **Fica para depois:** serviço único como encargo, "Registrar na Enfermaria" e a ligação do passo da rotina com a Botica.

## Fase 4, como foi construída (22/12/2026)

O guarda-roupa, numa aba do Espelho que só aparece com o interruptor Roupas ligado. Publicada em 22/12/2026; SQL aprovado por Matheus e aplicado no mesmo dia.

- **Mesma tabela:** `kind` passa a aceitar `peca`, `look`, `uso` e `desejo` (migração `sync_espelho_guarda_roupa`). As fotos usam o balde `espelho` que já existe (uma por peça e uma por look).
- **Peça:** nome e categoria obrigatórios; cor, ocasião, estação, onde e quando comprou, foto. "Separar para doar" põe a peça na lista das [Listas](ADR-028-Modulo-Listas.md) e a deixa no armário até a entrega; "Doei", "Vendi" e "Guardei longe" tiram do armário e guardam o histórico; apagar tira também dos looks e do diário.
- **Diário:** um registro por dia; "Usei hoje" (na peça ou no look) junta as peças nele. Pode levar ocasião, nota e o rolê do Laços daquele dia.
- **Paradas:** 182 dias sem uso anotado; peça nunca usada conta do cadastro. Recado no máximo um por mês, sem nome de peça.
- **Costureira, lavanderia, sapateiro:** encargo comum com data e o nome da peça, um aberto por peça. Paga como qualquer encargo.
- **Desejos:** nome, categoria, link e preço. "Comprei" vira peça; não paga e não vai ao Cofre.
- **Fica para depois:** a peça viva (visual com Fábio).

## Fase 5, como foi construída (22/12/2026)

As fotos de progresso, numa aba do Espelho. Nada paga. Publicada em 22/12/2026; SQL aprovado por Matheus e aplicado no mesmo dia.

- **Mesma tabela:** `kind` passa a aceitar `progresso` (migração `sync_espelho_progresso`). Os arquivos usam o balde privado `espelho`, então excluir a conta já apaga tudo.
- **Assuntos:** rosto (sempre), cabelo, barba e pele, cada um atrás do seu interruptor, com o lembrete de luz e ângulo.
- **Moldura guiada:** câmera dentro do app com o contorno do assunto e, se quiser, a foto anterior por cima, bem clara. Sem câmera, escolhe-se uma foto do aparelho. A foto só é enviada no "Guardar".
- **Lado a lado:** duas datas à escolha, no mesmo quadro 3:4. Sem nota e sem legenda.
- **Privacidade:** não aparecem no Santuário nem em recado; dá para apagar uma ou todas. Só com conta.

## Apagar tudo do Espelho (22/12/2026)

Cumpre a promessa de "Privacidade". Em Ajustes, em dois passos: primeiro a pasta de fotos da conta (se o servidor não confirmar, nada é apagado), depois todos os registros do módulo. Os ciclos dele encerram; pontos, histórico, encargos e gastos do Cofre ficam. Não pede SQL. A exportação em JSON já leva os registros do Espelho.

## O que tinha ficado para depois (23/12/2026)

Sem SQL.

- **Visita única:** botão em Cuidados; cria um encargo comum na subárea escolhida, com o nome de quem atende se a pessoa quiser. Não cria cuidado nem registro no Espelho.
- **Atalho para a Enfermaria:** na ficha dos cuidados de cabelo, barba e pelos, pele e unhas. Só leva até lá.
- **Passo ligado à Botica:** o passo guarda o item (`remedios` na rotina). Matheus, 23/12/2026: **só a Botica paga**. O passo ligado vira estrutural (sem ponto e sem tempo); "Feito" na aba Rotinas também marca a próxima dose do dia. Marcar pelos Ciclos não marca a dose, e desfazer o passo não a desmarca. Só itens com agenda. O que já foi feito antes de ligar mantém os pontos.

## Fases

0. **Decisões** — tomadas por Matheus em 20/12/2026 (abaixo).
1. **Base** — primeira abertura, área nova, manutenções com o relógio, rotinas com modelos, cartão no Santuário. Sem fotos.
2. **Profissionais e serviços** — com fotos de referência e resultado, estrela, "Lançar no Cofre".
3. **Prateleira** — produtos, validade depois de aberto, quando acaba, lista de compras, recados.
4. **Guarda-roupa** — peças, "usei hoje", paradas, looks, diário, ligação com o Laços.
5. **Fotos de progresso** — moldura guiada e lado a lado.

## Decisões de Matheus (20/12/2026)

1. **Nome: Espelho.** O editor do mago, que se chamava Espelho (pedido de Fábio, 14/12/2026), passa a se chamar **Camarim**: "Camarim · editar mago" no Grimório e "Tudo pode mudar depois, no Camarim" na criação de personagem. Assim, Espelho fica só para este módulo. A prova "O Espelho" do Diário do Aprendiz (abrir um elemento por dentro) passa a se chamar **"O Coração do Elemento"** (Matheus, 21/12/2026); o id interno `grimorio.espelho` fica, para não perder o progresso.
2. **Área nova Terra › Cuidado pessoal** (`area-cuidado-pessoal`), no catálogo universal, com as oito subáreas da seção "Área". O glifo novo passa por Fábio.
3. **Pontuação como proposta:** rotina pela régua dos Ciclos; manutenção em casa e serviço com profissional a base 5, o serviço só no "Fui"; serviço único e costureira como encargo; produto, peça, look, foto, uso e compra não pagam; sem Prana.
4. **Fase 1:** manutenções e rotinas, sem fotos. Serviços e fotos ficam na fase 2, com o SQL do espaço privado.
5. **Lua para cortar o cabelo:** entra, desligada por padrão, só como tradição e sem mudar prazo.
6. **Guarda-roupa dentro do Espelho**, como fase 4.

## Fora do escopo

- Indicar produto, rotina ou corte; dizer se ativos combinam; analisar foto.
- Provador virtual, simulação de corte, reconhecimento da peça pela foto (IA, futura).
- Loja, preço comparado, cupom.
- Cálculo de gasto próprio (é do Cofre).

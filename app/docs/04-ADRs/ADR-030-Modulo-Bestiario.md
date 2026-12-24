---
title: "ADR-030: Módulo Bestiário (animais de estimação)"
date: "2026-12-23"
status: "Aceito — nome, módulo próprio e regras de pontos aprovados por Matheus em 23/12/2026. Fases 1 a 3 publicadas em 23/12/2026, com os dois SQL aplicados; o passeio no Treinos, valendo 10 pontos, veio em seguida; a fase 4 (folha para quem cuida, resumo da consulta, gráfico do peso e referência de vacinas) foi pedida por ele no mesmo dia"
---

# ADR-030: Módulo Bestiário (animais de estimação)

## Contexto

Matheus quer cuidar dos animais pelo app: comida, vacinas e o resto do que eles pedem.

O que já existe:

- a subárea **Água › Família › Animal de estimação** (`sub-familia-animal-estimacao`), sem módulo;
- o círculo **Bichos** no Laços ([ADR-019](ADR-019-Modulo-Lacos.md)): o bicho usa o mesmo cadastro de uma pessoa (apelido, aniversário, datas, para lembrar, presentes e momentos) e só começa sem ritmo. Não há comida, vacina, peso nem cuidado;
- o corredor e a lista **Pet** em Listas ([ADR-028](ADR-028-Modulo-Listas.md)).

A Morada deixou os pets de fora de propósito: "seres sob cuidado pedem desenho próprio" ([ADR-026](ADR-026-Modulo-Morada.md)).

**Por que Água:** a ração e a vacina são práticas, mas o motivo delas é o vínculo.

**XP e pontuação só mudam com aprovação de Matheus.**

## Decisões de Matheus (23/12/2026)

1. **Nome:** Bestiário.
2. **Módulo próprio**, com página e entrada no menu. Dentro do Laços ficaria confuso de gerenciar.
3. **A rotina paga um ciclo por dia**, e não cada pote de ração nem cada bicho.
4. **O passeio paga no Treinos ou no Bestiário**, nunca nos dois.
5. **Quando a rotina paga:** com o dia resolvido e ao menos um item feito por você. Base 5.
6. **A rotina fica fora da Harmonia.**
7. **Cuidado paga por bicho:** antipulgas em três gatos vale por três. Base 5 cada.

## Princípios

1. **O bicho não vira número.** Sem nota de tutor, sem nível e sem barra de felicidade.
2. **Convite, nunca cobrança.** Nada de culpa por um cuidado atrasado.
3. **O veterinário manda.** O app guarda datas e doses que a pessoa informa. Mostra uma referência geral de vacinas, com a fonte, mas não diz qual o bicho precisa nem quando; não sugere dose nem intervalo de remédio, e não interpreta peso ou sintoma.
4. **Cuidar é dividido.** Muita casa tem mais de um tutor, e o app precisa aceitar que outra pessoa fez.
5. **Um cadastro só** com o Laços.

## Desenho

### Bicho

| Campo | Detalhe |
|---|---|
| Apelido | Obrigatório |
| Espécie | Cachorro, gato, ave, peixe, roedor, réptil ou outro; sugere a rotina |
| Raça, sexo, castrado | Opcionais |
| Nascimento e dia em que chegou | Opcionais; são as datas do Laços |
| Veterinário | Nome e lugar, opcionais |
| Para lembrar | "Tem medo de fogos", "alérgico a frango" |
| Situação | *Presente* ou *guardado* |

### Com o Laços

- O bicho é **a mesma pessoa** do círculo Bichos. Apelido, datas, "para lembrar" e situação moram no Laços; a ficha do Bestiário aponta para ela e guarda o resto.
- Criar num lugar aparece no outro. Os bichos que já estão no Laços aparecem no Bestiário com a ficha em branco, sem nada para digitar de novo. A ficha só é gravada quando a pessoa guarda algo do bicho aqui.
- No Laços, a página do bicho mantém aniversário e lembranças e ganha "Abrir no Bestiário".
- **Apagar** avisa que sai dos dois lugares e mostra o que vai junto. Guardar vale nos dois. "Apagar tudo do Laços" não leva o Bestiário: a ficha mantém uma cópia do apelido para não ficar órfã, e editar o bicho o traz de volta ao Laços. "Apagar tudo do Bestiário" deixa os bichos no Laços.

### Rotina

- **Itens por bicho**, com quantas vezes por dia e em quais dias: comida, água, passeio, areia, limpar a gaiola ou o aquário, brincar, escovar, remédio em uso (com começo e fim).
- **O dia numa tela só:** os itens de todos os bichos juntos, agrupados por tarefa, com um toque para marcar. "Fiz para todos" marca uma rodada: quem já comeu de manhã não ganha a marca da noite enquanto falta alguém na de manhã.
- **"Outra pessoa fez"** resolve o item sem dizer que foi você.
- **Mudar a rotina vale de hoje em diante:** os dias passados continuam como eram.
- A espécie sugere só o começo, no cadastro; a pessoa marca o que usa.

### Saúde

- **Vacinas:** nome, dia da dose, próxima dose (a data dada pelo veterinário), lote e valor. A próxima dose vira um encargo com data; registrar a dose conclui esse encargo e abre o seguinte.
- **Vermífugo, antipulgas, banho, unhas:** cuidados "a cada N dias, da última vez", com o N da pessoa.
- **Consultas:** data, motivo, o que o veterinário disse e valor.
- **Peso:** registro, linha do tempo e, com dois registros ou mais, um gráfico (fase 4), sem faixa ideal e sem alerta.

### Papéis para levar e referência de vacinas (fase 4)

- **Deixar com alguém:** uma folha para quem fica com os bichos e as plantas, com ida e volta de até 90 dias. Traz a rotina que vale no período, os cuidados, vacinas e consultas que caem nele, onde o bicho fica, o que lembrar, o veterinário e os dias de regar. Abre pelo Bestiário e pelo Jardim (que começa só com as plantas).
- **Resumo para levar:** ficha, últimos pesos, última dose de cada vacina, remédios de agora, última vez de cada cuidado, rotina e últimas consultas. Sem valores em dinheiro e sem dizer o que está atrasado.
- Os dois são texto montado na hora: a pessoa lê, escolhe o que vai e manda, copia ou imprime. O recado e "o que você notou" não ficam guardados. O app não manda nada sozinho.
- **Vacinas:** referência só para cachorro e gato, com o que cada uma protege, para quem costuma ser e a dose que a pessoa já anotou. Não monta calendário, não marca data e não diz o que falta. Fontes: resumo das diretrizes da WSAVA (2024) e Prefeitura de São Paulo (raiva), em palavras nossas. Os nomes V3 a V10 são os usados no Brasil, não os das fontes. Falta um veterinário ler.

### Fotos e carteirinha (fase 2)

- **Fotos do bicho:** a mais nova vira o retrato, na ficha e na lista. Com três ou mais, dá para ver o tempo passar. Cada foto tem dia e uma nota opcional.
- **Carteirinha:** as páginas ficam separadas das fotos, inteiras, sem recorte, e abrem em tamanho maior para ler o lote.
- Bicho guardado ainda recebe fotos: é lembrança.

### Linha do tempo (fase 3)

- Junta o nascimento e a chegada (com o ano), as fotos, as doses, as consultas que aconteceram, as mudanças de peso e as lembranças do Laços. Não guarda nada novo.
- A rotina, os cuidados que se repetem e o que só está marcado ficam de fora.
- Fica fechada até a pessoa abrir.

### Perda

- **Guardado** pausa na hora a rotina, os cuidados, os encargos abertos, os recados e os pedidos em Listas. A história fica. Tirar do guardado retoma a rotina daquele dia em diante, sem contar os dias parados.
- O app não pergunta o motivo, não faz piada e não mostra o bicho em resumos, a não ser que a pessoa abra.

### Onde aparece

- **Página `/bestiario`:** o dia, os bichos e os próximos cuidados. Entrada no menu, em Água, e pela subárea Animal de estimação.
- **Santuário:** um cartão, como o dos outros módulos: fica no painel, diz o que falta ou "Rotina feita hoje", e a pessoa pode tirá-lo. Sem apelido por padrão: segue a escolha feita no Laços.
- **Ciclos:** a rotina do dia é uma linha, e abre o Bestiário. Os cuidados "a cada N" aparecem em "Desta semana" e se marcam ali mesmo.
- **Temporal:** vacinas e consultas no dia delas.
- **Recados ([ADR-023](ADR-023-Recados-do-Santuario.md)):** vacina ou cuidado que vence em até 7 dias, agrupados, com texto genérico quando "Nomes nos recados" está desligada. A rotina do dia não manda recado.
- A peça viva e o visual ficam com Fábio.

## Pontuação

### Aprovado em 23/12/2026

- **A rotina do dia é um ciclo só**, com um ou com cinco bichos. Base 5, sem tempo e sem esforço.
- **Ela paga** quando todos os itens do dia estão resolvidos **e ao menos um foi feito por você**. Dia em que outra pessoa fez tudo não paga.
- **Fora da Harmonia**, como a Hidratação: o gato que outra pessoa alimentou não impede um dia impecável.
- **Cuidado "a cada N"** (vermífugo, antipulgas, banho, unhas): base 5 **por bicho**. Três gatos no mesmo dia são três cuidados.
- **O passeio paga num lugar só.**

### Como fica no app

- **Onde paga:** Família › Animal de estimação. Os marcos da rotina seguem a regra comum.
- **Passeio no Treinos: 10 pontos de Terra** (Matheus, 23/12/2026). "Contar no Treinos", no passeio de hoje, pergunta quem foi e quantos minutos (5 a 600) e registra uma sessão de "Caminhada" em esforço 1. É a conta comum do Treinos, sem fórmula nova. Um passeio com vários bichos é uma sessão só; dois passeios no dia são duas.
  - Ele resolve o item, mas não serve como o "ao menos um feito por você": uma rotina só de passeio contado no Treinos não paga aqui.
  - Desfazer a marca do último bicho tira a sessão e os pontos dela. Apagar o bicho não tira.
  - Quem registra uma caminhada direto no Treinos escolhe o esforço, como em qualquer exercício, e ela paga por ele. O passeio longo não entra nos recordes de corrida.
- **Vacina e consulta:** encargo com data, paga como qualquer encargo. Registrar uma dose ou uma consulta que não estava marcada não paga.
- **Não pagam:** cadastro, peso, foto, nota e remédio em separado (ele é item da rotina).
- **Prana:** nada.

Vale a regra geral do app: apagar um bicho não tira pontos; só desmarcar o que foi feito tira. Guardar ou mexer na rotina também não tira.

Os dois tipos de ciclo usam o motor comum, sem regra de pontos própria.

## Ligações com outros módulos

- **Listas:** "Falta comprar algo?", na aba Rotina, leva o que a pessoa escrever ao corredor Pet, com o selo "Do Bestiário".
- **Cofre:** "Lançar no Cofre" na consulta e na vacina, uma vez só; depois disso o valor se acerta lá. No cuidado (banho, antipulgas), o valor vai direto e não fica cópia aqui. Lançar não rende ponto.
- **Laços:** o ciclo "Cultivar um laço" não é concluído pela rotina do bicho.
- **Jardim ([ADR-029](ADR-029-Modulo-Jardim.md)):** aviso de planta que faz mal aos bichos, conforme as espécies que moram na casa (fase 3 dele, pronta em 23/12/2026).
- **Ofício:** passear ou cuidar de animais como trabalho paga só lá.

## Privacidade

- O app não pede endereço, telefone nem número do microchip. Se a pessoa escrever na nota, fica só na nota.
- Fotos num espaço privado da conta. Nada vai para IA nem para serviço externo.

## Dados

Duas listas no app (`bestiarioItens` e `bestiarioRegistros`), sincronizadas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), com duas tabelas novas (`supabase/migrations/20270105120000_sync_bestiario.sql`). O nome Bestiário não entra nelas.

| Tabela | `kind` | O que guarda |
|---|---|---|
| `pet_items` | `bicho` | referência à pessoa do Laços, cópia do apelido, espécie, raça, sexo, castrado, veterinário |
| | `rotina` | bicho, item, vezes por dia, dias, começo e fim do remédio, e de quando a quando a versão valeu |
| | `cuidado` | bicho, título, intervalo, última vez informada |
| `pet_records` | `feito` | item da rotina, dia, qual vez do dia, quem (eu ou outra pessoa); na fase 2, se foi ao Treinos |
| | `vacina` | bicho, nome, dia, próxima dose, lote, valor, encargo, lançamento do Cofre |
| | `consulta` | bicho, dia, motivo, nota, valor, lançamento do Cofre |
| | `peso` | bicho, dia, gramas |
| | `foto` | bicho, dia, se é do bicho ou da carteirinha, nota e o endereço no espaço privado (fase 2) |

- A ficha tem o **mesmo id da pessoa** do Laços, para dois aparelhos não criarem duas. As marcas da rotina têm id fixo (item, dia e vez) pelo mesmo motivo.
- Ciclo da rotina: um só, que conclui quando os registros do dia dizem que ele paga. Se dois aparelhos completam o dia juntos, ele se conclui ao abrir o app.
- Cuidado "a cada N": um ciclo por bicho, e é ele quem guarda os dias em que foi feito.
- Bicho apagado: os itens da rotina ficam fechados por 30 dias, sem o nome dele, para um dia passado incompleto não parecer completo; depois saem.
- **SQL:** `sync_bestiario` aplicado em 23/12/2026, com o "sim" de Matheus. O arquivo não muda mais: ajuste novo pede outra migração.
- **SQL da fase 2:** `20270106120000_fotos_dos_bichos.sql` cria o espaço privado `bichos` e aceita o tipo `foto` em `pet_records`. Aplicado no servidor em 23/12/2026, com o "sim" de Matheus; ajuste novo pede outra migração.
- Código: regras em `src/lib/bestiario/`, loja em `src/stores/app/bestiario.ts`, telas em `src/components/bestiario/`, testes em `tests/bestiario/`.

## Fases

1. **Base:** bichos ligados ao Laços, rotina do dia, vacinas, cuidados "a cada N", consultas, peso, guardado, cartão no Santuário, linha em Ciclos, Temporal, recados, sincronização, cópia de segurança e apagar tudo.
2. **Carteirinha e ligações:** foto da carteirinha, fotos do bicho, Listas, Cofre e passeio no Treinos.
3. **Memória:** a linha do tempo do bicho, com as lembranças do Laços.
4. **Papéis:** folha para quem cuida na ausência, resumo da consulta, gráfico do peso e referência de vacinas. Sem pontos, sem dado novo e sem SQL.

O passeio no Treinos veio por último, depois que Matheus disse quanto ele vale.

## Fora do escopo

Orientação veterinária, dose, calendário de vacinas montado para o bicho, rastreador, adoção, perfil visível a outras pessoas, dividir a rotina com a conta de outro tutor e IA.

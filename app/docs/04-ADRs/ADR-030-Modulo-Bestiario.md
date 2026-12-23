---
title: "ADR-030: Módulo Bestiário (animais de estimação)"
date: "2026-12-23"
status: "Rascunho — Matheus aprovou em 23/12/2026 o nome, o módulo próprio em Água, e as regras de pontos da rotina, dos cuidados e do passeio. O desenho do resto é proposta. Nada construído"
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
3. **O veterinário manda.** O app guarda datas e doses que a pessoa informa. Não sugere vacina, dose nem intervalo de remédio, e não interpreta peso ou sintoma.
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
- Criar num lugar aparece no outro. Os bichos que já estão no Laços aparecem no Bestiário com a ficha em branco, sem nada para digitar de novo.
- No Laços, a página do bicho mantém aniversário e lembranças e ganha "Abrir no Bestiário".
- **Apagar** avisa que sai dos dois lugares e mostra o que vai junto. Guardar vale nos dois. "Apagar tudo do Laços" não leva o Bestiário: a ficha mantém uma cópia do apelido para não ficar órfã.

### Rotina

- **Itens por bicho**, com quantas vezes por dia e em quais dias: comida, água, passeio, areia, limpar a gaiola ou o aquário, brincar, escovar, remédio em uso (com começo e fim).
- **O dia numa tela só:** os itens de todos os bichos juntos, com um toque para marcar. "Comida para todos" marca de uma vez.
- **"Outra pessoa fez"** resolve o item sem dizer que foi você.

### Saúde

- **Vacinas:** nome, dia da dose, próxima dose (a data dada pelo veterinário), lote e foto da carteirinha (fase 2). A próxima dose vira um encargo com data.
- **Vermífugo, antipulgas, banho, unhas:** cuidados "a cada N dias, da última vez", com o N da pessoa.
- **Consultas:** data, motivo, o que o veterinário disse e valor.
- **Peso:** registro e linha do tempo, sem faixa ideal e sem alerta.

### Perda

- **Guardado** para na hora a rotina, os cuidados, os encargos abertos, os recados e os pedidos em Listas. A história fica.
- O app não pergunta o motivo, não faz piada e não mostra o bicho em resumos, a não ser que a pessoa abra.

### Onde aparece

- **Página `/bestiario`:** o dia, os bichos e os próximos cuidados. Entrada no menu, em Água, e pela subárea Animal de estimação.
- **Santuário:** um cartão, só para quem tem bicho e só quando há algo a fazer. Sem apelido por padrão, como no Laços.
- **Ciclos:** a rotina do dia é uma linha, e abre o Bestiário.
- **Temporal:** vacinas e consultas no dia delas.
- **Recados ([ADR-023](ADR-023-Recados-do-Santuario.md)):** vacina ou cuidado que vence em até 7 dias, agrupados, com texto genérico quando "Nomes nos recados" está desligada.
- A peça viva e o visual ficam com Fábio.

## Pontuação

### Aprovado em 23/12/2026

- **A rotina do dia é um ciclo só**, com um ou com cinco bichos. Base 5, sem tempo e sem esforço.
- **Ela paga** quando todos os itens do dia estão resolvidos **e ao menos um foi feito por você**. Dia em que outra pessoa fez tudo não paga.
- **Fora da Harmonia**, como a Hidratação: o gato que outra pessoa alimentou não impede um dia impecável.
- **Cuidado "a cada N"** (vermífugo, antipulgas, banho, unhas): base 5 **por bicho**. Três gatos no mesmo dia são três cuidados.
- **O passeio paga num lugar só.**

### Como fica no app (leitura do rascunho)

- **Onde paga:** Família › Animal de estimação. Os marcos da rotina seguem a regra comum.
- **Passeio:** ao marcar, a pessoa pode escolher "Contar no Treinos". Ele resolve o item, mas não serve como o "ao menos um feito por você". Uma rotina só de passeio, contado no Treinos, não paga aqui. Hoje o Treinos só tem "Corrida e caminhada"; a caminhada simples precisa entrar no catálogo antes.
- **Vacina e consulta:** encargo com data, paga como qualquer encargo.
- **Não pagam:** cadastro, peso, foto, nota e remédio em separado (ele é item da rotina).
- **Prana:** nada.

Vale a regra geral do app: apagar um bicho não tira pontos; só desmarcar o que foi feito tira.

## Ligações com outros módulos

- **Listas:** "ração acabando" pede o item no corredor Pet, com a origem e sem cópia, como fazem os outros módulos.
- **Cofre:** "Lançar no Cofre" na consulta, na vacina e no banho. O valor mora lá, e pagar não rende ponto a mais.
- **Laços:** o ciclo "Cultivar um laço" não é concluído pela rotina do bicho.
- **Jardim ([ADR-029](ADR-029-Modulo-Jardim.md)):** aviso de planta tóxica, na fase 3 dele.
- **Ofício:** passear ou cuidar de animais como trabalho paga só lá.

## Privacidade

- O app não pede endereço, telefone nem número do microchip. Se a pessoa escrever na nota, fica só na nota.
- Fotos num espaço privado da conta. Nada vai para IA nem para serviço externo.

## Dados (a desenhar na fase 1)

Duas listas no app (`bestiarioItens` e `bestiarioRegistros`), sincronizadas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), com duas tabelas novas. O nome Bestiário não entra nelas.

| Tabela | `kind` | O que guarda |
|---|---|---|
| `pet_items` | `bicho` | referência à pessoa do Laços, cópia do apelido, espécie, raça, sexo, castrado, veterinário |
| | `rotina` | bicho, item, vezes por dia, dias, começo e fim |
| | `cuidado` | bicho, título, intervalo, última vez informada |
| `pet_records` | `feito` | item ou cuidado, dia, qual vez do dia, quem (eu ou outra pessoa), se foi ao Treinos |
| | `vacina` | bicho, nome, dia, próxima dose, lote, encargo |
| | `consulta` | bicho, dia, motivo, nota, valor, lançamento do Cofre |
| | `peso` | bicho, dia, gramas |

- A ficha tem id previsível a partir do id da pessoa, para dois aparelhos não criarem duas.
- Ciclo da rotina: um só, com a conclusão do dia **calculada** a partir dos registros. Marcar a linha em Ciclos abre o Bestiário.
- **SQL:** a escrever e mostrar a Matheus na fase 1. Nada vai ao servidor sem o "sim" dele.

## Fases

1. **Base:** bichos ligados ao Laços, rotina do dia, vacinas, cuidados "a cada N", consultas, peso, guardado, cartão no Santuário, linha em Ciclos, Temporal, recados, sincronização, cópia de segurança e apagar tudo.
2. **Carteirinha e ligações:** foto da carteirinha, fotos do bicho, Listas, Cofre e passeio no Treinos.
3. **Memória:** a linha do tempo do bicho, com as lembranças do Laços.

Até a fase 2, o passeio é só um item da rotina.

## Fora do escopo

Orientação veterinária, dose e calendário de vacinas sugeridos pelo app, rastreador, adoção, perfil visível a outras pessoas, dividir a rotina com a conta de outro tutor e IA.

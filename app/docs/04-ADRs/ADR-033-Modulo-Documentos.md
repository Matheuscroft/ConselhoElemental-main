---
title: "ADR-033: Módulo Documentos"
date: "2026-12-24"
status: "Proposta — pedido por Matheus em 24/12/2026; nada construído. Nome, proteção e SQL esperam a aprovação dele"
---

# ADR-033: Módulo Documentos

## Contexto

Matheus, 24/12/2026: um módulo onde a pessoa põe fotos e arquivos dos documentos (passaporte etc.) e vê ali a numeração, o vencimento e o resto.

O que já existe:

- **Documentos pessoais em Listas › "Para vencer"** ([ADR-028](ADR-028-Modulo-Listas.md)): só o nome e a validade, com aviso. O número não é pedido, de propósito.
- **Arquivos em outros módulos**, cada um no seu: receitas e exames na Enfermaria ([ADR-020](ADR-020-Modulo-Enfermaria.md)), nota fiscal e documento do veículo na Morada ([ADR-026](ADR-026-Modulo-Morada.md)).
- **Contas de luz, água e outras** são do Cofre: repetição, vencimento, ciclo e pagamento. A fatura e o comprovante não têm onde ficar.

## Proposta

### O que cada documento guarda

Só o nome é obrigatório.

- **Tipo:** RG, CPF, CNH, passaporte, visto, título de eleitor, certidão, carteira de trabalho, diploma, contrato, seguro ou outro.
- **Número**, órgão que emitiu, dia da emissão e validade, com quantos dias antes avisar.
- **Arquivos:** fotos (frente e verso) ou PDF.
- **De quem é:** da própria pessoa ou de alguém da casa, como um filho.
- **Observação:** onde está o original, por exemplo.

### As telas

- **Início:** o que vence primeiro no topo; depois os documentos por tipo, com busca.
- **Ficha:** número com botão de copiar, validade e arquivos, que abrem em tela cheia.
- **Renovar:** troca número, validade e arquivos, e guarda o anterior como vencido.

### Ligações

- **Listas:** os que hoje estão em "Para vencer" passam para o módulo, sem perder nada. A aba continua mostrando a validade, com link para a ficha.
- **Cofre:** cada pagamento pode ter a fatura e o comprovante. A conta continua no Cofre; o arquivo abre dali.
- **Viagens:** a viagem mostra o passaporte ou o visto que vence antes da volta.
- **Enfermaria e Morada** continuam com os arquivos delas. Aqui aparece só um link, sem cópia.

### Proteção

São os dados mais sensíveis do app: servem para fraude.

1. **Arquivos num espaço privado**, com as regras da Enfermaria: cada conta só vê, envia e apaga o que é dela, por endereço temporário e com nome sorteado. A foto é redesenhada no aparelho, o que tira o local em que foi feita.
2. **Número escondido** (só os últimos dígitos) até a pessoa tocar em "Mostrar".
3. **Fora de recados, notificações, busca geral e do que se compartilha:** o aviso diz "Um documento vence em 30 dias", sem tipo nem número.
4. **A cópia de segurança** leva os dados sem o número, e a tela diz isso. Os arquivos também não entram, como nos outros módulos.
5. **Apagar** o documento apaga os arquivos; excluir a conta apaga tudo antes.
6. **Limite honesto, dito na tela:** isso protege de outras contas, mas quem administra o servidor consegue, tecnicamente, ler os dados.

**Opção mais forte, para decidir:** uma senha só dos documentos, que embaralha número e arquivos no aparelho antes de enviar. Nem o servidor lê. O custo: quem esquece a senha perde os arquivos, e ninguém recupera.

**Recomendação:** começar pelos itens 1 a 6 e deixar a senha para uma fase própria.

### Pontos

Nenhum. Guardar documento é registro. Se renovar der trabalho, a pessoa cria um encargo comum pela ficha.

## Fases

1. **Documentos:** cadastro, arquivos, número escondido, avisos e a mudança dos que estão em Listas. Pede SQL.
2. **Ligações:** fatura e comprovante no Cofre, viagem e links dos outros módulos.
3. **Senha dos documentos**, se for aprovada.

## Decisões em aberto (Matheus)

1. **Nome:** "Documentos" é provisório.
2. **Proteção:** começar sem a senha extra ou já com ela.
3. **Documentos de outras pessoas da casa:** entram na fase 1?
4. **SQL** da fase 1, quando estiver escrito.

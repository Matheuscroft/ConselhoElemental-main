---
title: "ADR-033: Módulo Documentos"
date: "2026-12-24"
status: "Aceito — pedido por Matheus em 24/12/2026. Fase 1 construída, aprovada e com o SQL aplicado no mesmo dia; fase 2 construída em seguida. Nome provisório, sem senha extra"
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
- **De quem é:** da própria pessoa ou de outra (Matheus, 24/12/2026), como um filho ou os pais. O nome pode vir do Laços; a lista filtra por pessoa.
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
4. **A cópia de segurança** leva os dados sem o número, e a tela diz isso. Os arquivos também não entram, como nos outros módulos. Exceção: a cópia oferecida antes de importar um arquivo e a de recuperação do aparelho vão inteiras, com os números, porque servem para voltar atrás.
5. **Apagar** o documento apaga os arquivos; excluir a conta apaga tudo antes.
6. **Limite honesto, dito na tela:** isso protege de outras contas, mas quem administra o servidor consegue, tecnicamente, ler os dados.

**Senha só dos documentos: fica para depois** (Matheus, 24/12/2026). Seria uma senha que embaralha número e arquivos no aparelho antes de enviar. Nem o servidor lê. O custo: quem esquece a senha perde os arquivos, e ninguém recupera.

### Pontos

Nenhum. Guardar documento é registro. Se renovar der trabalho, a pessoa cria um encargo comum pela ficha.

## Fases

1. **Documentos:** cadastro, arquivos, número escondido, avisos e a mudança dos que estão em Listas. Pede SQL.
2. **Ligações:** fatura e comprovante no Cofre, viagem e links dos outros módulos.
3. **Senha dos documentos**, se um dia ele quiser.

## Como ficou a fase 1 (24/12/2026)

- **Dados:** o documento continua sendo um item de `list_items` com `parent_id` `documentos`, o mesmo de antes. Por isso os que estavam em "Para vencer" já aparecem no módulo, sem mudança neles, e a tabela não muda. A validade fica em `documento`, como antes; o resto, em `ficha` (tipo, número, órgão, emissão, dono, arquivos e anteriores).
- **Limite conhecido:** um aparelho com o app aberto na versão anterior não conhece `ficha`. Se a pessoa ajustar um documento nele antes de atualizar, o número e os arquivos daquele documento se perdem.
- **Tipo pelo nome:** quem foi guardado antes não tem tipo; o app reconhece pelo nome ("Passaporte", "Carteira de motorista") e a pessoa pode mudar.
- **Arquivos:** até 6 por documento, foto reduzida a 2400 px ou PDF de até 5 MB. A lista só diz "Foto 1"; a imagem aparece ao abrir, em tela cheia, e tocar aproxima.
- **Renovar:** pede a nova validade ou o novo número. Número vazio continua o mesmo. O anterior guarda número, datas e arquivos, e pode ser apagado sozinho.
- **Busca da tela:** nome, tipo, pessoa, quem emitiu e observação. O número não entra.
- **Recado:** módulo próprio nos ajustes, "Documentos". Não diz qual documento nem de quem, nem com "Nomes nos recados" ligado.
- **SQL:** `20270112120000_arquivos_dos_documentos.sql`, só o espaço privado `documentos` e as três regras dele. Precisa entrar antes do app: sem ele, juntar arquivo falha e excluir a conta pode parar.
- **Não ficou:** o atalho para criar um encargo de renovação pela ficha. Hoje a pessoa cria o encargo em Invocar.

## Como ficou a fase 2 (24/12/2026)

- **Fatura e comprovante:** um registro por pagamento em `list_items`, com `parent_id` `comprovantes`, à parte do lançamento. Assim a fatura entra antes de pagar, e corrigir ou desfazer o pagamento não apaga os arquivos. Até 4 de cada, no espaço privado `documentos`. Entrada só tem comprovante.
- **Juntar um arquivo não marca como pago** nem muda o saldo.
- **Faturas e comprovantes:** janela do Cofre (`/cofre?ver=comprovantes`) com tudo por mês e filtro por conta. Apagar a conta não apaga os papéis dela. Apagar um lançamento avulso apaga, depois de perguntar; "Apagar tudo do Cofre" também.
- **Viagem:** só passaporte e visto com validade anotada, de quem usa e de outras pessoas. Avisa o que venceu ou vence antes do fim e, no passaporte, o que vence menos de 6 meses depois da volta. Outro passaporte da mesma pessoa que cubra a viagem cala o aviso. O app não sabe se a viagem é para fora: sem a resposta, escreve "se for para fora do Brasil"; marcada como no Brasil, não avisa.
- **Em outros módulos:** a tela dos Documentos mostra o caminho para receitas e exames, notas fiscais, encargos do veículo e comprovantes, só com a quantidade e só quando há algum.
- **SQL:** nenhum.

## Decisões em aberto (Matheus)

1. **Nome:** "Documentos" por enquanto. Ele perguntou por um nome místico. Sugestões: **Tabulário** (o arquivo oficial da Roma antiga), **Pergaminhos** ou **Relicário**.
2. **SQL** da fase 1: aprovado e aplicado em 24/12/2026.

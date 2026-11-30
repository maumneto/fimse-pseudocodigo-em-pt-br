# Changelog

## [1.1.0] — 2026-11-29

Primeira parte da execução (Parte II do documento de requisitos, v1.1).

### Adicionado
- **Executar algoritmo** (botão ▶, `Ctrl+F9`/`Cmd+F9`): o algoritmo roda num terminal próprio, com `leia` e `escreva` (RF17, RF18).
- **Parar** (botão ⏹, `Ctrl+C`), inclusive em laço infinito, sem travar o editor (RF22).
- `leia` com edição de linha, conversão por tipo e nova pergunta quando o valor não serve (RF19).
- `escreva`/`escreval` com formato `x:largura:decimais` e as regras de saída da §2.10 (RF20).
- Erros de execução EXE01–EXE12 com a linha destacada no editor, diagnóstico no painel Problemas e link clicável no terminal (RF21).
- Limites de passos e de recursão configuráveis (RF23, RF28).
- `limpatela` e `pausa`; `aleatorio` e `timer` aparecem como aviso (RF26).
- Analisador completo com árvore do programa e verificação de tipos: novos avisos PSC011–PSC017 no editor (RF16).
- Funções nativas `rand` e `randi`.
- Arquivos `.entrada`/`.saida` de referência para os 10 exemplos.

### Alterado
- `on`, `off`, `pausa` e `timer` só têm significado especial nas posições previstas; fora delas continuam sendo nomes de variáveis.
- Documento de requisitos atualizado para a versão 2.2.

## [1.0.0] — 2026-11-24

Primeira versão, implementando o documento de requisitos v1.0.

### Adicionado
- Linguagem `pseudocodigo` para `.alg`, `.pseudo`, `.por` e `.psc` (RF01).
- Realce de sintaxe tolerante a maiúsculas e acentos, com escopos TextMate padrão (RF02).
- Indentação automática, comentários, pares de parênteses/colchetes (RF03).
- 18 estruturas prontas (snippets), também no estilo configurado (RF04).
- Comandos: Novo algoritmo, Inserir estrutura…, Envolver seleção com…, Formatar documento (RF05).
- Dobra de blocos, seções, comentários e `// #regiao` (RF06).
- Destaque de pares de blocos e de ocorrências de variáveis (RF07).
- Diagnósticos PSC001–PSC010 com correções automáticas (RF08).
- Outline / breadcrumb / Ir para símbolo (RF09).
- Formatador de documento e de trecho, idempotente (RF10).
- Documentação ao passar o mouse para todas as palavras-chave e funções nativas (RF11).
- Configurações de dialeto, estilo, diagnósticos e separador decimal (RF12).
- Autocompletar contextual (RF13).
- Versão web (vscode.dev).
- 10 algoritmos de exemplo.

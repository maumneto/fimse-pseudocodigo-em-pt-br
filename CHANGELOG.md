# Changelog

## [1.2.1] — 2026-12-14

### Adicionado
- Link para o site do FimSe ([maumneto.github.io/fimse](https://maumneto.github.io/fimse/)): no Marketplace e na tela da extensão no VS Code (campo `homepage`), no README e no novo comando **FimSe: Abrir o site do FimSe** (Paleta de Comandos e submenu do editor).

## [1.2.0] — 2026-12-11

Início do módulo de depuração e melhorias internas.

### Adicionado
- **Teste de mesa** (botão de tabela ao lado do ▶, comando *FimSe: Gerar teste de mesa*): executa o algoritmo e mostra uma tabela com cada comando executado, as variáveis que receberam valor, o resultado das condições e a saída da tela (RF27, primeira etapa).
  - Entradas do `leia` em caixas de texto validadas pelo tipo; as da última vez vêm preenchidas em **Refazer teste**.
  - Clique numa linha da tabela para ver o comando no editor; ↑ ↓ percorrem os passos.
  - Copiar a tabela como Markdown ou CSV; opção de repetir os valores que não mudaram.
  - Nesta versão: estruturas sequenciais, de decisão (`se`, `escolha`) e de repetição (`enquanto`, `para`, `repita`) com variáveis simples. Funções, procedimentos, vetores e registros recebem uma mensagem explicativa.
- Configuração `pseudocodigo.testeDeMesa.limiteLinhas` (padrão 500).
- Novos ícones: `fs_` para a extensão e `f_` para os arquivos `.alg` no Explorer.
- **CI/CD no GitHub Actions:** testes e pacote a cada push e pull request (com o teste de integração no Linux, Windows e macOS); publicação automática na Release do GitHub, no Marketplace (por Trusted Publishing, sem token) e no Open VSX ao enviar uma tag de versão; Dependabot para manter as dependências em dia.

### Melhorado (sem mudança de comportamento)
- Teste de integração: usava o ID antigo da extensão (`mauriciomoreira.pseudocodigo-ptbr`) e não conferia o comando do teste de mesa.
- `@vscode/test-electron` 3.1: o teste de integração voltou a abrir o VS Code no macOS (a partir do VS Code 1.110 o executável se chama `Code`, não mais `Electron`). Para desenvolver, agora é preciso Node.js 22 ou superior.
- Interpretador: a avaliação de expressões, que se repetia em 21 lugares, virou um único auxiliar (`avaliarDepois`).
- `config.ts`: os dois caches por documento (análise e compilação) agora usam a mesma classe `CacheDeDocumento`.
- `saida.ts` usa a função `normalizar` de `keywords.ts` em vez de uma cópia.
- Funções comuns ao Executar e ao Teste de mesa (achar o documento, avisar sobre erros, ir para uma linha) saíram do controlador para `execucao/documento.ts`.
- Testes: 170 (eram 143). O VS Code simulado dos testes ganhou caixas de texto, painéis e área de transferência, e o URI dos documentos falsos passou a ser estável.
- Conferido antes e depois de cada mudança: a mesma saída, os mesmos erros (código, linha e mensagem) e o mesmo número de passos em 18 algoritmos, e o mesmo desempenho.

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

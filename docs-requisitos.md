# Especificação de Requisitos — Extensão VS Code para Pseudocódigo

> **Versão do documento:** 1.0
> **Data:** 24/11/2026
> **Autor:** Maurício Moreira Neto
> **Status:** Rascunho para implementação

---

## 1. Visão geral

### 1.1 Objetivo

Desenvolver uma extensão para o Visual Studio Code que dê suporte completo à escrita de **pseudocódigo em português** (estilo VisuAlg/Portugol). A extensão deve:

1. **Destacar** os elementos do pseudocódigo (palavras-chave, tipos, operadores, literais, comentários, funções nativas);
2. **Criar estruturas** prontas (algoritmo, condicionais, laços, funções etc.) por snippets e comandos;
3. **Apoiar o aprendizado**, com indentação automática, dobra de blocos, documentação ao passar o mouse e avisos de erros estruturais simples.

### 1.2 Público-alvo

- Estudantes de disciplinas introdutórias (Lógica de Programação, Algoritmos, Fundamentos de Programação).
- Professores que preparam material, listas de exercícios e provas com pseudocódigo.

### 1.3 Nome e identificadores sugeridos

| Item | Valor sugerido |
|---|---|
| Nome de exibição | `Pseudocódigo PT-BR` |
| `name` (package.json) | `pseudocodigo-ptbr` |
| `languageId` | `pseudocodigo` |
| Extensões de arquivo | `.alg`, `.pseudo`, `.por`, `.psc` |
| Prefixo de comandos | `pseudocodigo.` |
| Prefixo de configurações | `pseudocodigo.` |

### 1.4 Fora do escopo (versão 1)

- Executar ou interpretar o pseudocódigo (fica como evolução futura, ver §10).
- Depuração (breakpoints, inspeção de variáveis).
- Conversão automática para linguagens reais (Python, C, Java).
- Language Server Protocol (LSP) completo; a v1 usa *providers* diretos da API do VS Code.

---

## 2. Especificação da linguagem suportada

### 2.1 Regras gerais

- **Insensível a maiúsculas/minúsculas:** `SE`, `Se` e `se` são equivalentes. Todas as palavras-chave, tipos, operadores lógicos, literais e funções nativas listados nesta seção são reconhecidos e destacados **também em MAIÚSCULAS** (ex.: `ALGORITMO`, `INICIO`, `SE ... ENTAO`, `FIMSE`, `INTEIRO`, `VERDADEIRO`, `ESCREVAL`), além da forma minúscula e da forma mista (`Fimse`, `FimSe`). As tabelas abaixo trazem as duas grafias de referência.
- **Maiúsculas com acento:** as formas acentuadas também valem em caixa alta (`ENTÃO`, `INÍCIO`, `SENÃO`, `NÃO`, `LÓGICO`, `ATÉ`, `FAÇA`, `FUNÇÃO`).
- **Tolerante a acentos:** as duas grafias são aceitas (`então`/`entao`, `início`/`inicio`, `não`/`nao`, `lógico`/`logico`, `senão`/`senao`, `até`/`ate`, `faça`/`faca`, `função`/`funcao`).
- **Codificação:** UTF-8.
- **Fim de instrução:** quebra de linha (sem `;` obrigatório; se houver `;`, ele é aceito e não gera erro).

### 2.2 Palavras-chave

| Categoria | Minúsculas | MAIÚSCULAS |
|---|---|---|
| Estrutura do programa | `algoritmo`, `var`, `inicio`, `fimalgoritmo` | `ALGORITMO`, `VAR`, `INICIO`, `FIMALGORITMO` |
| Condicional | `se`, `entao`, `senao`, `fimse` | `SE`, `ENTAO`, `SENAO`, `FIMSE` |
| Seleção múltipla | `escolha`, `caso`, `outrocaso`, `fimescolha` | `ESCOLHA`, `CASO`, `OUTROCASO`, `FIMESCOLHA` |
| Laço `enquanto` | `enquanto`, `faca`, `fimenquanto` | `ENQUANTO`, `FACA`, `FIMENQUANTO` |
| Laço `para` | `para`, `de`, `ate`, `passo`, `faca`, `fimpara` | `PARA`, `DE`, `ATE`, `PASSO`, `FACA`, `FIMPARA` |
| Laço `repita` | `repita`, `ate` | `REPITA`, `ATE` |
| Sub-rotinas | `funcao`, `fimfuncao`, `procedimento`, `fimprocedimento`, `retorne` | `FUNCAO`, `FIMFUNCAO`, `PROCEDIMENTO`, `FIMPROCEDIMENTO`, `RETORNE` |
| Controle | `interrompa` | `INTERROMPA` |
| Declaração | `const`, `tipo`, `registro`, `fimregistro` | `CONST`, `TIPO`, `REGISTRO`, `FIMREGISTRO` |

> Variantes acentuadas em maiúsculas também são aceitas: `INÍCIO`, `ENTÃO`, `SENÃO`, `FAÇA`, `ATÉ`, `FUNÇÃO`.

### 2.3 Tipos de dados

| Minúsculas | MAIÚSCULAS |
|---|---|
| `inteiro`, `real`, `caractere`, `cadeia`, `logico`, `vetor`, `matriz` | `INTEIRO`, `REAL`, `CARACTERE`, `CADEIA`, `LOGICO` (`LÓGICO`), `VETOR`, `MATRIZ` |

Forma de declaração de vetor: `vetor[1..10] de inteiro` ou `VETOR[1..10] DE INTEIRO`.

### 2.4 Operadores

| Categoria | Operadores |
|---|---|
| Atribuição | `<-`, `←`, `:=` |
| Aritméticos | `+`, `-`, `*`, `/`, `\`, `^`, `mod`, `div`, `%` |
| Relacionais | `=`, `<>`, `!=`, `<`, `>`, `<=`, `>=` |
| Lógicos | `e`, `ou`, `nao`, `xou` · `E`, `OU`, `NAO` (`NÃO`), `XOU` |
| Aritméticos por palavra | `mod`, `div` · `MOD`, `DIV` |
| Intervalo | `..` |

### 2.5 Literais

- **Lógicos:** `verdadeiro`, `falso` · `VERDADEIRO`, `FALSO`
- **Numéricos:** inteiros (`42`) e reais (`3.14`, `3,14` *configurável*)
- **Texto:** entre aspas duplas (`"Olá"`); caractere entre aspas simples (`'a'`)

### 2.6 Comentários

- Linha: `// comentário`
- Bloco: `{ comentário }` e `/* comentário */`

### 2.7 Funções e procedimentos nativos

| Categoria | Itens |
|---|---|
| Entrada/Saída | `leia`, `escreva`, `escreval`, `limpatela` |
| Matemáticas | `abs`, `raizq`, `quad`, `exp`, `log`, `logn`, `sen`, `cos`, `tan`, `int`, `arredonda`, `aleatorio`, `pi` |
| Texto | `compr`, `copia`, `maiusc`, `minusc`, `pos`, `asc`, `carac`, `numpcarac`, `caracpnum` |

Todas as funções nativas também valem em maiúsculas: `LEIA`, `ESCREVA`, `ESCREVAL`, `LIMPATELA`, `ABS`, `RAIZQ`, `QUAD`, `EXP`, `LOG`, `LOGN`, `SEN`, `COS`, `TAN`, `INT`, `ARREDONDA`, `ALEATORIO`, `PI`, `COMPR`, `COPIA`, `MAIUSC`, `MINUSC`, `POS`, `ASC`, `CARAC`, `NUMPCARAC`, `CARACPNUM`.

### 2.8 Pares de abertura/fechamento de blocos

| Abre | Intermediários | Fecha |
|---|---|---|
| `algoritmo` | `var`, `inicio` | `fimalgoritmo` |
| `se ... entao` | `senao` | `fimse` |
| `escolha` | `caso`, `outrocaso` | `fimescolha` |
| `enquanto ... faca` | — | `fimenquanto` |
| `para ... faca` | — | `fimpara` |
| `repita` | — | `ate <condição>` |
| `funcao` | `var`, `inicio` | `fimfuncao` |
| `procedimento` | `var`, `inicio` | `fimprocedimento` |
| `registro` | — | `fimregistro` |

> Essa tabela é a **fonte única** usada por: indentação (§3.3), dobra (RF06), destaque de pares (RF07), diagnósticos (RF08) e formatação (RF10). Deve ficar num único módulo (`src/language/blocks.ts`).

### 2.9 Gramática resumida (EBNF)

```ebnf
programa      = "algoritmo" texto , [ secao_var ] , [ subrotinas ] ,
                "inicio" , { comando } , "fimalgoritmo" ;
secao_var     = "var" , { declaracao } ;
declaracao    = ident , { "," , ident } , ":" , tipo ;
tipo          = "inteiro" | "real" | "caractere" | "cadeia" | "logico"
              | "vetor" "[" intervalo { "," intervalo } "]" "de" tipo ;
intervalo     = numero ".." numero ;
subrotinas    = { funcao | procedimento } ;
funcao        = "funcao" ident "(" [ params ] ")" ":" tipo ,
                [ secao_var ] "inicio" { comando } "fimfuncao" ;
procedimento  = "procedimento" ident "(" [ params ] ")" ,
                [ secao_var ] "inicio" { comando } "fimprocedimento" ;
comando       = atribuicao | se | escolha | enquanto | para | repita
              | chamada | "retorne" expr | "interrompa" ;
atribuicao    = alvo ( "<-" | "←" | ":=" ) expr ;
se            = "se" expr "entao" { comando } [ "senao" { comando } ] "fimse" ;
enquanto      = "enquanto" expr "faca" { comando } "fimenquanto" ;
para          = "para" ident "de" expr "ate" expr [ "passo" expr ] "faca"
                { comando } "fimpara" ;
repita        = "repita" { comando } "ate" expr ;
escolha       = "escolha" expr { "caso" lista_valores { comando } }
                [ "outrocaso" { comando } ] "fimescolha" ;
```

---

## 3. Requisitos funcionais

Prioridade: **M** = obrigatório no MVP · **D** = desejável na v1 · **F** = futuro.

### RF01 — Registro da linguagem (M)

A extensão deve registrar a linguagem `pseudocodigo` em `contributes.languages`, associada às extensões da §1.3, com ícone de arquivo próprio e `firstLine` reconhecendo `^\s*algoritmo\b` (para arquivos sem extensão).

**Critérios de aceitação**
- Ao abrir `exemplo.alg`, a barra de status mostra "Pseudocódigo".
- Um arquivo `.txt` que começa com `algoritmo "x"` pode ser trocado para a linguagem pelo seletor.

### RF02 — Realce de sintaxe (M)

Implementar gramática **TextMate** (`syntaxes/pseudocodigo.tmLanguage.json`) cobrindo todos os elementos da §2, com escopos padrão para que **qualquer tema** do VS Code funcione sem configuração extra.

| Elemento | Escopo TextMate |
|---|---|
| Palavras-chave de controle (`se`, `enquanto`, `para`…) | `keyword.control.pseudocodigo` |
| Estrutura (`algoritmo`, `inicio`, `fimalgoritmo`, `var`) | `keyword.other.structure.pseudocodigo` |
| Declaração de sub-rotina (`funcao`, `procedimento`) | `storage.type.function.pseudocodigo` |
| Nome da função/procedimento declarado | `entity.name.function.pseudocodigo` |
| Tipos | `storage.type.pseudocodigo` |
| Operador de atribuição | `keyword.operator.assignment.pseudocodigo` |
| Operadores aritméticos | `keyword.operator.arithmetic.pseudocodigo` |
| Operadores relacionais | `keyword.operator.comparison.pseudocodigo` |
| Operadores lógicos (`e`, `ou`, `nao`, `xou`) | `keyword.operator.logical.pseudocodigo` |
| `verdadeiro` / `falso` | `constant.language.boolean.pseudocodigo` |
| Números | `constant.numeric.pseudocodigo` |
| Strings | `string.quoted.double.pseudocodigo` |
| Caractere | `string.quoted.single.pseudocodigo` |
| Comentário de linha | `comment.line.double-slash.pseudocodigo` |
| Comentário de bloco | `comment.block.pseudocodigo` |
| Funções nativas | `support.function.builtin.pseudocodigo` |
| Chamada de função do usuário | `entity.name.function.call.pseudocodigo` |
| Nome do algoritmo (string após `algoritmo`) | `entity.name.type.program.pseudocodigo` |

**Regras de implementação**
- Usar `(?i)` nos padrões para ignorar maiúsculas/minúsculas.
- Delimitar palavras com `(?<![\p{L}\p{N}_])` e `(?![\p{L}\p{N}_])` em vez de `\b`, para tratar corretamente letras acentuadas (evita que `e` destaque dentro de `então`).
- Palavras compostas (`fimse`, `fimenquanto`) devem ser casadas **antes** das simples (`se`, `enquanto`).
- `e`, `ou`, `de`, `ate` só são destacados como palavra inteira.
- Conteúdo dentro de strings e comentários nunca é destacado como palavra-chave.

**Critérios de aceitação**
- Arquivo de teste `test/fixtures/realce.alg` com todos os elementos; testes de snapshot de escopos (ver §6) passam.
- `escreval("se entao")` → `se entao` fica com escopo de string, não de palavra-chave.
- `fimse` recebe um único token, e não `fim` + `se`.
- O mesmo arquivo reescrito **todo em MAIÚSCULAS** (`test/fixtures/realce-maiusculas.alg`) produz exatamente os mesmos escopos da versão em minúsculas.
- `FIMSE`, `FimSe` e `fimse` recebem o mesmo escopo; `ENTÃO` e `entao` também.
- Identificadores do usuário em maiúsculas que **contêm** palavras-chave (`SEQUENCIA`, `ENTRADA`, `PARAMETRO`) não são destacados como palavra-chave.

### RF03 — Configuração da linguagem (M)

Arquivo `language-configuration.json` com:

- `comments`: `lineComment: "//"`, `blockComment: ["{", "}"]`.
- `brackets`: `()`, `[]`.
- `autoClosingPairs` e `surroundingPairs`: `()`, `[]`, `""`, `''`, `{}` (apenas fora de string).
- `wordPattern` que inclua letras acentuadas: `[\p{L}_][\p{L}\p{N}_]*`.
- `indentationRules` derivadas da tabela §2.8:
  - **aumenta** após linhas que abrem bloco (`se ... entao`, `senao`, `enquanto ... faca`, `para ... faca`, `repita`, `escolha`, `caso`, `outrocaso`, `inicio`, `var`, `funcao`, `procedimento`, `registro`);
  - **diminui** em linhas que fecham ou são intermediárias (`fim*`, `senao`, `caso`, `outrocaso`, `ate`, `inicio`).
- `onEnterRules` para manter a indentação ao pressionar Enter.

**Critérios de aceitação**
- Digitar `se x > 0 entao` + Enter indenta a próxima linha.
- Digitar `fimse` numa linha indentada desfaz a indentação automaticamente.
- `Ctrl+/` comenta/descomenta com `//`.

### RF04 — Snippets de estruturas (M)

Arquivo `snippets/pseudocodigo.json` com *tab stops* e *placeholders*.

| Prefixo | Gera |
|---|---|
| `algoritmo` / `alg` | Esqueleto completo (algoritmo, var, inicio, fimalgoritmo) |
| `var` | Declaração `${1:nome}: ${2|inteiro,real,caractere,logico|}` |
| `se` | `se ... entao ... fimse` |
| `sesenao` | `se ... entao ... senao ... fimse` |
| `escolha` | `escolha` com dois `caso` e `outrocaso` |
| `enquanto` | `enquanto ... faca ... fimenquanto` |
| `para` | `para i de 1 ate n faca ... fimpara` |
| `parapasso` | `para` com `passo` |
| `repita` | `repita ... ate` |
| `funcao` | Função com parâmetros, tipo de retorno e `retorne` |
| `procedimento` | Procedimento com parâmetros |
| `vetor` | `nome: vetor[1..${1:10}] de ${2:inteiro}` |
| `matriz` | `nome: vetor[1..L, 1..C] de tipo` |
| `leia` | `leia(${1:variavel})` |
| `escreva` / `escreval` | Saída de dados |
| `lervetor` | Laço `para` que lê todos os elementos de um vetor |
| `somavetor` | Padrão acumulador sobre vetor |

Exemplo (snippet `se`):

```json
"Se-Então": {
  "prefix": ["se"],
  "body": [
    "se ${1:condicao} entao",
    "\t$0",
    "fimse"
  ],
  "description": "Estrutura condicional simples"
}
```

**Critérios de aceitação**
- Todos os snippets aparecem no IntelliSense com descrição em português.
- A indentação gerada respeita `editor.tabSize`/`insertSpaces`.
- A grafia dos snippets segue a configuração `pseudocodigo.estilo.acentos` (RF12): com acentos (`então`) ou sem (`entao`). Por isso, snippets que dependem disso são gerados em tempo de execução via `CompletionItemProvider`, e não só pelo JSON estático.

### RF05 — Comandos de criação de estruturas (M)

Comandos registrados em `contributes.commands` e disponíveis na Paleta de Comandos (`Ctrl+Shift+P`):

| ID | Título | Comportamento |
|---|---|---|
| `pseudocodigo.novoAlgoritmo` | Pseudocódigo: Novo algoritmo | Pergunta o nome (InputBox), cria documento sem título com o esqueleto e a linguagem já definida |
| `pseudocodigo.inserirEstrutura` | Pseudocódigo: Inserir estrutura… | Abre QuickPick com as estruturas do RF04 (ícone + descrição) e insere no cursor |
| `pseudocodigo.envolverCom` | Pseudocódigo: Envolver seleção com… | Envolve as linhas selecionadas com `se`, `enquanto`, `para` ou `repita`, reindentando o conteúdo |
| `pseudocodigo.formatar` | Pseudocódigo: Formatar documento | Atalho para o RF10 |

- Menu de contexto do editor (`editor/context`) com o submenu **Pseudocódigo** contendo "Inserir estrutura…" e "Envolver seleção com…" (visível só quando `editorLangId == pseudocodigo`).
- Atalho sugerido: `Ctrl+Alt+P` → Inserir estrutura (apenas para a linguagem).

**Critérios de aceitação**
- "Envolver seleção com → se" em três linhas gera `se condicao entao`, as três linhas com um nível a mais de indentação e `fimse`, com o cursor em `condicao`.

### RF06 — Dobra de blocos (M)

`FoldingRangeProvider` que usa a tabela §2.8 para permitir dobrar cada bloco (algoritmo, var, se, laços, sub-rotinas, escolha/caso) e comentários de bloco. Também aceitar regiões marcadas por `// #regiao` e `// #fimregiao`.

### RF07 — Destaque de pares de blocos (M)

`DocumentHighlightProvider`: com o cursor em qualquer palavra de um bloco (`se`, `entao`, `senao`, `fimse`), **todas as palavras do mesmo bloco** ficam destacadas. Deve funcionar com blocos aninhados.

**Critérios de aceitação**
- Em `se` externo com `se` interno, posicionar o cursor no `fimse` externo destaca somente o `se`/`entao`/`senao`/`fimse` externos.

### RF08 — Diagnósticos estruturais (D)

Analisador léxico + verificador de blocos (pilha) que publica `Diagnostic` via `DiagnosticCollection`, atualizado ao editar (com *debounce* de 300 ms) e ao abrir o arquivo.

| Código | Severidade | Situação |
|---|---|---|
| `PSC001` | Erro | Bloco aberto sem fechamento (`se` sem `fimse`) |
| `PSC002` | Erro | Fechamento sem abertura (`fimpara` sobrando) |
| `PSC003` | Erro | Fechamento trocado (`se` fechado com `fimenquanto`) |
| `PSC004` | Erro | `se` sem `entao` / `enquanto` ou `para` sem `faca` |
| `PSC005` | Aviso | Variável usada sem estar declarada em `var` |
| `PSC006` | Aviso | Variável declarada e nunca usada |
| `PSC007` | Aviso | Função sem `retorne` |
| `PSC008` | Informação | Atribuição com `=` (sugere `<-`) |
| `PSC009` | Erro | String não fechada |

- As mensagens devem ser didáticas, em português. Exemplo: *"O bloco 'se' aberto na linha 12 não foi fechado. Adicione 'fimse'."*
- Os diagnósticos podem ser desativados por configuração (RF12).

**Code Actions (D):** quick fixes para `PSC001` (inserir o fechamento correto), `PSC003` (trocar o fechamento), `PSC005` (declarar a variável em `var` com tipo a escolher) e `PSC008` (trocar `=` por `<-`).

### RF09 — Estrutura do documento / Outline (D)

`DocumentSymbolProvider` exibindo na visão **Outline** e no *breadcrumb*:
- Algoritmo (`SymbolKind.Module`)
- Variáveis globais (`SymbolKind.Variable`)
- Funções (`SymbolKind.Function`) e procedimentos (`SymbolKind.Method`), com suas variáveis locais como filhos.

Também habilita `Ctrl+Shift+O` (ir para símbolo).

### RF10 — Formatação (D)

`DocumentFormattingEditProvider` e `DocumentRangeFormattingEditProvider`:
- Reindentar todo o código conforme os blocos;
- Normalizar a caixa das palavras-chave (minúsculas, MAIÚSCULAS ou preservar, por configuração);
- Normalizar o operador de atribuição (`<-`, `←` ou `:=`, por configuração);
- Espaço ao redor dos operadores binários e após vírgulas;
- Nunca alterar conteúdo de strings e comentários;
- Ser **idempotente**: formatar duas vezes dá o mesmo resultado.

### RF11 — Hover com documentação (D)

`HoverProvider` que, sobre uma palavra-chave ou função nativa, mostra em Markdown: descrição curta, sintaxe e um exemplo. Sobre uma variável ou função do usuário, mostra a declaração (`idade: inteiro`).

Os textos de documentação ficam em `src/docs/referencia.json`, para facilitar edição por professores.

### RF12 — Configurações do usuário (M)

`contributes.configuration`:

| Chave | Tipo | Padrão | Descrição |
|---|---|---|---|
| `pseudocodigo.dialeto` | enum `visualg` \| `portugol` \| `livre` | `visualg` | Conjunto de palavras-chave/funções reconhecidas |
| `pseudocodigo.estilo.acentos` | boolean | `false` | Snippets e formatação usam acentos (`então`) |
| `pseudocodigo.estilo.caixaPalavrasChave` | enum `minusculas` \| `maiusculas` \| `preservar` | `minusculas` | Usado pelo formatador e snippets |
| `pseudocodigo.estilo.atribuicao` | enum `<-` \| `←` \| `:=` | `<-` | Operador usado em snippets/formatador |
| `pseudocodigo.diagnosticos.habilitado` | boolean | `true` | Liga/desliga o RF08 |
| `pseudocodigo.diagnosticos.variaveisNaoDeclaradas` | boolean | `true` | Liga/desliga `PSC005` |
| `pseudocodigo.decimal` | enum `ponto` \| `virgula` | `ponto` | Separador decimal aceito |

Mudanças de configuração valem sem recarregar a janela (`onDidChangeConfiguration`).

### RF13 — Autocompletar contextual (D)

`CompletionItemProvider` que sugere:
- Palavras-chave adequadas ao contexto (depois de `se ...` sugerir `entao`; dentro de `escolha` sugerir `caso`/`outrocaso`);
- Variáveis declaradas no escopo atual;
- Funções e procedimentos do usuário, com assinatura;
- Funções nativas, com documentação.

### RF14 — Tokens semânticos (F)

`DocumentSemanticTokensProvider` para diferenciar variáveis, parâmetros, funções do usuário e constantes, além do que a gramática TextMate consegue.

### RF15 — Exportar (F)

Comando "Pseudocódigo: Copiar como HTML/LaTeX colorido", para levar trechos para slides, provas e Overleaf (por exemplo, gerando ambiente `lstlisting` com definição de linguagem).

---

## 4. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF01 | **Compatibilidade:** VS Code `^1.85.0`; também funcionar no VSCodium e no `vscode.dev` (extensão web, sem APIs Node no caminho principal). |
| RNF02 | **Desempenho:** análise de um arquivo de 2.000 linhas em menos de 50 ms; ativação em menos de 100 ms. |
| RNF03 | **Ativação preguiçosa:** ativar apenas ao abrir arquivo da linguagem ou executar um comando da extensão. |
| RNF04 | **Sem rede:** nenhuma chamada externa ou telemetria própria. |
| RNF05 | **Idioma:** interface, mensagens e documentação em pt-BR, com estrutura `package.nls.json` / `l10n` pronta para inglês. |
| RNF06 | **Acessibilidade:** não depender só de cor (diagnósticos com mensagem textual); testar com tema de alto contraste. |
| RNF07 | **Qualidade:** TypeScript em modo `strict`, ESLint, cobertura mínima de 80% no analisador e no formatador. |
| RNF08 | **Tamanho:** pacote `.vsix` com menos de 1 MB, empacotado com esbuild. |
| RNF09 | **Licença:** MIT (sugestão), com código aberto no GitHub. |
| RNF10 | **Publicação:** Visual Studio Marketplace e Open VSX. |

---

## 5. Arquitetura sugerida

### 5.1 Stack

- TypeScript + API de extensões do VS Code
- Empacotamento: `esbuild` (bundle para `node` e `browser`)
- Testes: `@vscode/test-cli` + `@vscode/test-electron` (integração), Mocha (unidade), `vscode-tmgrammar-test` (gramática)
- Publicação: `@vscode/vsce` e `ovsx`

### 5.2 Estrutura de pastas

```
pseudocodigo-ptbr/
├── package.json
├── language-configuration.json
├── syntaxes/
│   └── pseudocodigo.tmLanguage.json
├── snippets/
│   └── pseudocodigo.json
├── icons/
│   └── pseudocodigo.svg
├── src/
│   ├── extension.ts            # activate(): registra tudo
│   ├── language/
│   │   ├── blocks.ts           # tabela §2.8 (fonte única)
│   │   ├── keywords.ts         # palavras-chave, tipos, nativas por dialeto
│   │   ├── lexer.ts            # tokens com posição (linha/coluna)
│   │   └── parser.ts           # árvore de blocos + tabela de símbolos
│   ├── providers/
│   │   ├── folding.ts          # RF06
│   │   ├── highlight.ts        # RF07
│   │   ├── diagnostics.ts      # RF08
│   │   ├── codeActions.ts      # RF08
│   │   ├── symbols.ts          # RF09
│   │   ├── formatter.ts        # RF10
│   │   ├── hover.ts            # RF11
│   │   └── completion.ts       # RF04 dinâmico + RF13
│   ├── commands/
│   │   ├── novoAlgoritmo.ts
│   │   ├── inserirEstrutura.ts
│   │   └── envolverCom.ts
│   ├── templates/
│   │   └── estruturas.ts       # modelos usados por snippets e comandos
│   ├── docs/
│   │   └── referencia.json     # textos do hover
│   └── config.ts               # leitura tipada das configurações
└── test/
    ├── fixtures/               # arquivos .alg de exemplo
    ├── grammar/                # testes de escopo TextMate
    ├── unit/                   # lexer, parser, formatter
    └── integration/            # providers e comandos no VS Code
```

### 5.3 Fluxo de dados

```
TextDocument ──► lexer ──► tokens ──► parser ──► { blocos, símbolos, erros }
                                                    │
        ┌──────────────┬──────────────┬─────────────┼──────────────┬──────────────┐
        ▼              ▼              ▼             ▼              ▼              ▼
     folding      highlight     diagnostics      symbols       formatter     completion/hover
```

- O resultado do parser fica em **cache por `document.uri` + `document.version`** para não reprocessar o mesmo texto em cada provider.
- O parser deve ser **tolerante a erros**: código incompleto (aluno digitando) não pode quebrar os providers.

### 5.4 Trecho de referência do `package.json`

```json
{
  "name": "pseudocodigo-ptbr",
  "displayName": "Pseudocódigo PT-BR",
  "engines": { "vscode": "^1.85.0" },
  "categories": ["Programming Languages", "Snippets", "Formatters", "Education"],
  "main": "./dist/extension.js",
  "browser": "./dist/web/extension.js",
  "contributes": {
    "languages": [{
      "id": "pseudocodigo",
      "aliases": ["Pseudocódigo", "pseudocodigo", "Portugol", "VisuAlg"],
      "extensions": [".alg", ".pseudo", ".por", ".psc"],
      "firstLine": "^\\s*algoritmo\\b",
      "configuration": "./language-configuration.json",
      "icon": { "light": "./icons/pseudocodigo.svg", "dark": "./icons/pseudocodigo.svg" }
    }],
    "grammars": [{
      "language": "pseudocodigo",
      "scopeName": "source.pseudocodigo",
      "path": "./syntaxes/pseudocodigo.tmLanguage.json"
    }],
    "snippets": [{ "language": "pseudocodigo", "path": "./snippets/pseudocodigo.json" }],
    "commands": [
      { "command": "pseudocodigo.novoAlgoritmo", "title": "Novo algoritmo", "category": "Pseudocódigo" },
      { "command": "pseudocodigo.inserirEstrutura", "title": "Inserir estrutura…", "category": "Pseudocódigo" },
      { "command": "pseudocodigo.envolverCom", "title": "Envolver seleção com…", "category": "Pseudocódigo" }
    ]
  }
}
```

---

## 6. Estratégia de testes

| Nível | O que testar | Ferramenta |
|---|---|---|
| Gramática | Escopo de cada token em `test/grammar/*.alg` (comentários `// ^^^ keyword.control...`) | `vscode-tmgrammar-test` |
| Unidade | Lexer (acentos, caixa, strings, comentários), parser (aninhamento, erros), formatador (idempotência) | Mocha |
| Integração | Providers e comandos rodando numa instância do VS Code | `@vscode/test-cli` |
| Manual | Checklist com 5 temas (Dark+, Light+, Alto Contraste, Monokai, One Dark) | — |

### 6.1 Arquivo de exemplo obrigatório (`test/fixtures/completo.alg`)

```
algoritmo "MediaDaTurma"
// Calcula a média de N notas e informa quem ficou acima dela
var
   notas: vetor[1..50] de real
   n, i: inteiro
   soma, media: real
   aprovado: logico

funcao calcularMedia(total: real; qtd: inteiro): real
inicio
   retorne total / qtd
fimfuncao

inicio
   escreva("Quantos alunos? ")
   leia(n)
   soma <- 0
   para i de 1 ate n faca
      escreva("Nota ", i, ": ")
      leia(notas[i])
      soma <- soma + notas[i]
   fimpara

   media <- calcularMedia(soma, n)
   escreval("Média: ", media:5:2)

   para i de 1 ate n faca
      se notas[i] >= media entao
         escreval("Aluno ", i, " acima da média")
      senao
         escreval("Aluno ", i, " abaixo da média")
      fimse
   fimpara
fimalgoritmo
```

### 6.2 Casos de borda que precisam de teste

- Blocos com 5+ níveis de aninhamento.
- `ate` do `repita` × `ate` do `para` na mesma região.
- Palavras-chave em maiúsculas, mistas e com acento (incluindo `ENTÃO`, `INÍCIO`, `FAÇA` em caixa alta).
- Algoritmo completo escrito só em MAIÚSCULAS (versão de `completo.alg` em caixa alta) passando em todos os providers: realce, dobra, pares, diagnósticos, Outline e formatação.
- Arquivo misturando caixas no mesmo bloco (`SE x > 0 entao ... FimSe`) é aceito sem erro.
- Identificadores que contêm palavras-chave (`sequencia`, `entrada`, `fimDoJogo`, `eleitor`).
- Strings contendo `//` e `{`.
- Arquivo vazio, arquivo só com comentários, arquivo com CRLF.
- Arquivo grande (10.000 linhas) para o RNF02.

---

## 7. Roadmap de entrega

| Fase | Conteúdo | Requisitos |
|---|---|---|
| **MVP (v0.1)** | Linguagem, realce, configuração, snippets, comandos de criação, dobra, pares, configurações básicas | RF01–RF07, RF12 |
| **v0.5** | Diagnósticos + quick fixes, Outline, hover | RF08, RF09, RF11 |
| **v1.0** | Formatador, autocompletar contextual, versão web, publicação | RF10, RF13, RNF01, RNF10 |
| **Futuro** | Tokens semânticos, exportação HTML/LaTeX, interpretador com saída no terminal, fluxograma gerado a partir do código | RF14, RF15 |

---

## 8. Checklist de definição de pronto (por requisito)

- [ ] Implementação concluída e revisada
- [ ] Testes de unidade/integração cobrindo os critérios de aceitação
- [ ] Funciona com acentos e sem acentos, em minúsculas, MAIÚSCULAS e caixa mista
- [ ] Mensagens e textos em pt-BR
- [ ] Testado em tema claro, escuro e alto contraste
- [ ] README atualizado com GIF de demonstração
- [ ] Entrada no `CHANGELOG.md`

---

## 9. Entregáveis

1. Código-fonte no repositório GitHub.
2. Pacote `.vsix`.
3. `README.md` com instalação, lista de snippets, comandos, configurações e GIFs.
4. `CHANGELOG.md`.
5. Pasta `exemplos/` com 10 algoritmos clássicos (média, fatorial, Fibonacci, maior de três, tabuada, busca linear, ordenação bolha, menu com `escolha`, conversão de temperatura, contagem de vogais).

---

## 10. Questões em aberto

1. **Dialeto principal:** VisuAlg é o padrão adotado aqui. É preciso suportar também o Portugol Studio (`programa { funcao inicio() { ... } }`), que tem sintaxe com chaves bem diferente? Se sim, como **segunda linguagem** (`portugol-studio`) com gramática própria.
2. **Separador de parâmetros:** `;` (VisuAlg) ou `,`? Proposta: aceitar os dois.
3. **Interpretador:** existe interesse em executar o pseudocódigo dentro do VS Code numa versão futura? Isso muda a arquitetura (o parser teria de gerar uma AST completa desde o início).
4. **Uso em sala:** a extensão será indicada para alunos de uma disciplina específica? Nesse caso, vale incluir um conjunto de snippets/exemplos alinhado ao plano de ensino.

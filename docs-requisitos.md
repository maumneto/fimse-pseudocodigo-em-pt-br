# Especificação de Requisitos — FimSe: Pseudocódigo em Português (extensão VS Code)

> **Versão do documento:** 2.3
> **Data:** 11/12/2026
> **Autor:** Maurício Moreira Neto
> **Status:** Parte I (edição, RF01–RF13) implementada · Parte II: v1.1 (execução) e v1.2 (teste de mesa, etapa 1 do RF27) implementadas; depurador (v1.3) a fazer

### Histórico de versões

| Versão | Data | Alterações |
|---|---|---|
| 1.0 | 24/11/2026 | Primeira versão: edição de pseudocódigo (RF01–RF15), com palavras-chave também em MAIÚSCULAS |
| 2.0 | 28/11/2026 | Nome FimSe; nova **Parte II — Execução e depuração**: semântica de execução (§2.10), RF16–RF28, RNF11–RNF15, arquitetura do interpretador (§5.4), testes de execução (§6.3), roadmap e questões em aberto atualizados |
| 2.1 | 29/11/2026 | Revisão para início da v1.1: `inteiro ← real` decidido (erro EXE03); formato padrão de `real` no `escreva`; gramática completada (parâmetros, `caso`, `const`/`tipo`, formato `x:5:2`, chamadas sem parênteses, limites de vetor com constantes); execução exige declarações (inclusive no dialeto `livre`); limite de inteiros (EXE11); novos códigos PSC016, PSC017 e EXE12; regras para `mod` com negativos, comparação de textos, `leia` em texto e `aleatorio`; `on`/`off` só como palavras de contexto; PSC010 e dialetos documentados; §5.2 e §5.5 atualizadas com o que foi implementado; questões em aberto sincronizadas |
| 2.2 | 29/11/2026 | Conferido no VisuAlg: `^` entre inteiros dá `inteiro`; `-2 ^ 2` = `-4` (gramática ajustada: o menos unário fica abaixo da potência); comparação de textos diferencia maiúsculas de minúsculas |
| 2.3 | 11/12/2026 | RF27 (teste de mesa) antecipado para a v1.2 e dividido em etapas; etapa 1 especificada e implementada (estruturas básicas, painel com tabela, entradas validadas, cópia em Markdown/CSV); nova configuração `pseudocodigo.testeDeMesa.limiteLinhas`; novos ícones (RF01); pasta `src/depuracao/` na §5.4; roadmap atualizado |

---

## 1. Visão geral

### 1.1 Objetivo

Desenvolver uma extensão para o Visual Studio Code que dê suporte completo à escrita de **pseudocódigo em português** (estilo VisuAlg/Portugol). A extensão deve:

1. **Destacar** os elementos do pseudocódigo (palavras-chave, tipos, operadores, literais, comentários, funções nativas);
2. **Criar estruturas** prontas (algoritmo, condicionais, laços, funções etc.) por snippets e comandos;
3. **Apoiar o aprendizado**, com indentação automática, dobra de blocos, documentação ao passar o mouse e avisos de erros estruturais simples;
4. **Executar e depurar** o algoritmo dentro do VS Code (Parte II), com entrada e saída num terminal integrado, erros de execução didáticos e execução passo a passo com o valor das variáveis à vista, no papel do "quadro de variáveis" do VisuAlg.

### 1.2 Público-alvo

- Estudantes de disciplinas introdutórias (Lógica de Programação, Algoritmos, Fundamentos de Programação).
- Professores que preparam material, listas de exercícios e provas com pseudocódigo.

### 1.3 Nome e identificadores

| Item | Valor |
|---|---|
| Nome de exibição | `FimSe: Pseudocódigo em Português` |
| `name` (package.json) | `fimse-pseudocodigo` |
| `languageId` | `pseudocodigo` |
| Extensões de arquivo | `.alg`, `.pseudo`, `.por`, `.psc` |
| Prefixo de comandos | `pseudocodigo.` |
| Prefixo de configurações | `pseudocodigo.` |

### 1.4 Fora do escopo

- Conversão automática para linguagens reais (Python, C, Java).
- Language Server Protocol (LSP) completo; a extensão usa *providers* diretos da API do VS Code.
- Executar pseudocódigo no formato do Portugol Studio (`programa { ... }`).
- Comando `arquivo` do VisuAlg (entrada de dados lida de arquivo texto) e leitura/escrita de arquivos em geral.
- Execução por transpilação para JavaScript/Python, ou com `eval`/`new Function` (ver RNF11).

> A execução e a depuração, que estavam fora do escopo na versão 1.0, passaram a fazer parte do projeto na Parte II (RF16–RF28).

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
| Matemáticas | `abs`, `raizq`, `quad`, `exp`, `log`, `logn`, `sen`, `cos`, `tan`, `int`, `arredonda`, `pi`, `rand`, `randi` |
| Comandos | `aleatorio` (liga/desliga a geração automática de valores no `leia`; ver RF26) |

> `aleatorio` é um **comando**, não uma função: não devolve valor e não pode ser usado em expressões. Para sortear números dentro de uma expressão, use `rand` (real entre 0 e 1) ou `randi(n)` (inteiro de 0 a n − 1) ⚠ (conferir nomes e faixas no VisuAlg).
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

> Essa tabela é a **fonte única** usada por: indentação (RF03), dobra (RF06), destaque de pares (RF07), diagnósticos (RF08) e formatação (RF10). Deve ficar num único módulo (`src/language/blocks.ts`).

### 2.9 Gramática resumida (EBNF)

```ebnf
programa      = "algoritmo" texto ,
                [ secao_const ] , [ secao_tipo ] , [ secao_var ] , [ subrotinas ] ,
                "inicio" , { comando } , "fimalgoritmo" ;

secao_const   = "const" , { ident ( "=" | "<-" ) expr_const } ;
secao_tipo    = "tipo" , { ident "=" registro } ;
registro      = "registro" , { declaracao } , "fimregistro" ;
secao_var     = "var" , { declaracao } ;
declaracao    = ident , { "," , ident } , ":" , tipo ;
tipo          = "inteiro" | "real" | "caractere" | "cadeia" | "logico"
              | ident                                  (* nome de registro definido em "tipo" *)
              | "vetor" "[" intervalo { "," intervalo } "]" "de" tipo ;
intervalo     = limite ".." limite ;
limite        = [ "-" ] ( numero | ident ) ;           (* ident = constante inteira de "const" *)
expr_const    = expressão só com literais e constantes já declaradas ;

subrotinas    = { funcao | procedimento } ;
funcao        = "funcao" ident [ "(" [ params ] ")" ] ":" tipo ,
                [ secao_var ] "inicio" { comando } "fimfuncao" ;
procedimento  = "procedimento" ident [ "(" [ params ] ")" ] ,
                [ secao_var ] "inicio" { comando } "fimprocedimento" ;
params        = grupo_param { ( ";" | "," ) grupo_param } ;
grupo_param   = [ "var" ] ident { "," ident } ":" tipo ;   (* "var" = por referência *)

comando       = atribuicao | se | escolha | enquanto | para | repita
              | chamada_proc | saida | entrada
              | "retorne" expr | "interrompa" | "limpatela" | comando_especial ;
atribuicao    = alvo ( "<-" | "←" | ":=" ) expr ;
chamada_proc  = ident [ "(" [ expr { "," expr } ] ")" ] ;  (* sem argumentos: com ou sem "()" *)
saida         = ( "escreva" | "escreval" ) [ "(" [ arg_escreva { "," arg_escreva } ] ")" ] ;
arg_escreva   = expr [ ":" expr [ ":" expr ] ] ;      (* valor:largura:decimais *)
entrada       = "leia" "(" alvo { "," alvo } ")" ;
comando_especial = "pausa"
              | "aleatorio" [ "on" | "off" | expr [ "," expr ] ]
              | "timer" ( "on" | "off" | expr ) ;     (* RF26 *)

se            = "se" expr "entao" { comando } [ "senao" { comando } ] "fimse" ;
enquanto      = "enquanto" expr "faca" { comando } "fimenquanto" ;
para          = "para" ident "de" expr "ate" expr [ "passo" expr ] "faca"
                { comando } "fimpara" ;
repita        = "repita" { comando } "ate" expr ;
escolha       = "escolha" expr { "caso" lista_valores { comando } }
                [ "outrocaso" { comando } ] "fimescolha" ;
lista_valores = valor_caso { "," valor_caso } ;
valor_caso    = expr [ ".." expr ] ;                  (* faixa: caso 1..5 (ver §10, questão 12) *)
```

Observações:
- `on`, `off`, `pausa` e `timer` só são palavras especiais **nas posições acima** (palavras de contexto). Em qualquer outro lugar continuam sendo identificadores comuns, para não quebrar algoritmos que já usam variáveis com esses nomes.
- O formato `:largura:decimais` só vale dentro de `escreva`/`escreval`. Em qualquer outro lugar, `:` depois de uma expressão é erro de sintaxe (PSC011).

Gramática das expressões, necessária para a execução (RF16), da menor para a maior precedência:

```ebnf
expr          = expr_ou ;
expr_ou       = expr_e { ( "ou" | "xou" ) expr_e } ;
expr_e        = expr_nao { "e" expr_nao } ;
expr_nao      = [ "nao" ] relacional ;
relacional    = aditiva [ ( "=" | "<>" | "!=" | "<" | ">" | "<=" | ">=" ) aditiva ] ;
aditiva       = multiplic { ( "+" | "-" ) multiplic } ;
multiplic     = unaria { ( "*" | "/" | "\" | "div" | "mod" | "%" ) unaria } ;
unaria        = [ "-" | "+" ] potencia ;              (* -2 ^ 2 = -(2 ^ 2) = -4 *)
potencia      = primaria [ "^" unaria ] ;             (* associativa à direita; aceita 2 ^ -1 *)
primaria      = numero | texto | caractere | "verdadeiro" | "falso"
              | alvo | chamada | "(" expr ")" ;
alvo          = ident { "[" expr { "," expr } "]" | "." ident } ;
chamada       = ident "(" [ expr { "," expr } ] ")" ;
```

> A potência tem precedência **maior** que o menos unário, como no VisuAlg: `-2 ^ 2` é `-(2 ^ 2)` = `-4`. Para elevar um número negativo, use parênteses: `(-2) ^ 2` = `4`. O expoente pode ser negativo (`2 ^ -1`), e `2 ^ 3 ^ 2` é `2 ^ (3 ^ 2)` = `512`.

### 2.10 Semântica de execução (Parte II)

Regras que o interpretador deve seguir. A referência é o **VisuAlg 3.0**. Os itens marcados com ⚠ precisam ser conferidos contra saídas geradas no próprio VisuAlg antes da implementação (§6.3 e §10).

**Tipos e valores iniciais**

| Tipo | Valores | Valor inicial |
|---|---|---|
| `inteiro` | números sem casas decimais, de −9.007.199.254.740.991 a 9.007.199.254.740.991 (2⁵³ − 1) | `0` |
| `real` | números com casas decimais (precisão de `double`) | `0.0` |
| `caractere` / `cadeia` | texto de qualquer tamanho | `""` |
| `logico` | `verdadeiro` / `falso` | `falso` |
| `vetor[a..b] de T` | `b − a + 1` elementos do tipo `T`; índices de `a` a `b` | cada elemento com o valor inicial de `T` |
| `vetor[a..b, c..d] de T` | matriz | idem |
| registro | campos com os tipos declarados | cada campo com o valor inicial do seu tipo |

- Toda variável começa com o valor inicial do seu tipo, como no VisuAlg. O aviso de "variável usada antes de receber valor" é uma decisão em aberto (§10).
- Nomes de variáveis e funções são **insensíveis a maiúsculas e acentos**, como as palavras-chave: `Media`, `MEDIA` e `média` são a mesma variável.
- **Limite dos inteiros:** o interpretador usa números de ponto flutuante de 64 bits, exatos para inteiros só até 2⁵³ − 1. Qualquer operação inteira cujo resultado passe desse limite gera o erro **EXE11** ("número grande demais para o tipo inteiro"), em vez de dar um resultado errado em silêncio. Exemplo: com resultado `inteiro`, `fatorial(18)` funciona e `fatorial(19)` já passa do limite. O aluno pode usar `real` quando precisar de valores maiores, aceitando a perda de precisão.
- **Execução exige declarações.** Toda variável usada precisa estar declarada em `var` (ou ser parâmetro), em **qualquer dialeto**. No dialeto `livre`, o editor não mostra o PSC005, mas ao executar, uma variável não declarada impede a execução com a mensagem: *"Para executar, declare a variável `x` em `var` (o tipo diz como guardar o valor)."*. A dedução automática de tipos fica para o futuro.
- **Constantes** (`const`) não podem receber valor depois de declaradas: atribuir a uma constante é erro estático (**PSC017**).

**Operadores**

| Operação | Regra |
|---|---|
| `+ - *` | `inteiro` com `inteiro` dá `inteiro` (com o limite de 2⁵³ − 1, senão EXE11); se um dos lados é `real`, o resultado é `real` |
| `/` | divisão real: sempre dá `real` (`7 / 2` = `3.5`) |
| `\` e `div` | divisão inteira (`7 \ 2` = `3`); exige operandos inteiros; o resultado é truncado em direção a zero (`-7 \ 2` = `-3`) |
| `mod` e `%` | resto da divisão inteira; exige operandos inteiros; o sinal do resultado é o do **dividendo**, como no Pascal: `7 mod 2` = `1`, `-7 mod 2` = `-1`, `7 mod -2` = `1`. Sempre vale `a = (a \ b) * b + (a mod b)` |
| `^` | potência. `inteiro ^ inteiro` com expoente ≥ 0 dá **`inteiro`** (`2 ^ 3` = `8`, com o limite de 2⁵³ − 1, senão EXE11); se um dos lados é `real`, ou o expoente é negativo (`2 ^ -1` = `0.5`), o resultado é `real`. `0 ^ 0` = `1`; base negativa com expoente real não inteiro (`(-8) ^ 0.5`) gera EXE06 |
| `+` com textos | concatenação (`"a" + "b"` = `"ab"`) |
| `= <> < > <= >=` | números com números e textos com textos. A comparação de textos **diferencia maiúsculas de minúsculas**, como no VisuAlg: `"a" = "A"` é `falso`. Textos são comparados caractere a caractere pelo código Unicode: `"A" < "B" < "a" < "b"`, e letras acentuadas vêm depois das sem acento (`"e" < "z" < "é"`). Para comparar sem diferenciar, use `maiusc()`/`minusc()` nos dois lados |
| `e ou nao xou` | só com valores lógicos; `e` e `ou` avaliam os dois lados (sem curto-circuito, como no VisuAlg) |

**Atribuição**

- `inteiro ← real`: **erro de execução EXE03**, com mensagem didática: *"Não é possível guardar 2.5 na variável inteira `n`. Use `int()` para descartar as casas decimais ou `arredonda()` para arredondar."* Vale também quando o real não tem parte fracionária (`n <- 6 / 2` dá erro, porque `/` sempre dá real). **Diferença intencional em relação ao VisuAlg**, que trunca o valor em silêncio; deve ser listada no README. No editor, o aviso estático **PSC013** antecipa o problema quando dá para detectar antes de executar.
- `real ← inteiro`: converte automaticamente.
- Atribuir entre tipos incompatíveis (texto em número, lógico em texto etc.): erro de execução EXE03.
- As mesmas regras valem na passagem de argumentos para parâmetros (um `real` passado para parâmetro `inteiro` gera EXE03) e no valor de `retorne` em relação ao tipo da função.
- Vetores e registros inteiros não podem ser atribuídos de uma vez na v1.1, só elemento por elemento (decisão em aberto).
- **Índices de vetor** precisam ser inteiros: `v[1.5]` gera EXE12; fora da faixa declarada, EXE02.

**Estruturas de controle**

- `para v de a ate b [passo p] faca`: `a`, `b` e `p` são avaliados **uma vez**, no início. Com `passo` positivo, repete enquanto `v <= b`; com negativo, enquanto `v >= b`. `passo 0` gera erro de execução. Alterar `v` dentro do laço gera erro de execução.
- `repita ... ate cond`: executa pelo menos uma vez e para quando `cond` fica **verdadeira**.
- `escolha`: compara a expressão com cada valor dos `caso` em ordem e executa só o primeiro que casar (não há "queda" para o caso seguinte); `outrocaso` quando nenhum casar.
- `interrompa`: sai do laço mais interno. Fora de um laço, gera erro.

**Sub-rotinas**

- Parâmetros são passados **por valor**; com `var` antes do nome, **por referência** (alterar o parâmetro altera a variável de quem chamou).
- Para um parâmetro `var`, o argumento precisa ser uma **variável**, um elemento de vetor ou um campo de registro. Passar uma expressão (`p(x + 1)`) ou um literal (`p(5)`) é erro estático **PSC016**: *"O parâmetro `n` de `p` é por referência (`var`): passe uma variável, não um valor."*
- Funções devolvem o valor de `retorne`. Uma função que termina sem passar por `retorne` gera erro de execução (além do aviso estático PSC007).
- Recursão é permitida, com limite de profundidade (RF21).
- Variáveis locais são criadas a cada chamada, com o valor inicial do tipo.

**Saída — `escreva` / `escreval`**

| Valor | Saída padrão | Com formato |
|---|---|---|
| `inteiro` | `42`, `-7` | `x:5` → alinhado à direita em 5 colunas (`   42`) |
| `real` | até 6 casas decimais, sem zeros à direita (regras abaixo) | `x:8:2` → 8 colunas, exatamente 2 casas (`    3.50`); `x:8` → 8 colunas com a saída padrão |
| `caractere` | o texto, sem aspas | `t:10` → alinhado **à direita** em 10 colunas, como os números ⚠ |
| `logico` | `VERDADEIRO` / `FALSO` | `b:12` → alinhado à direita em 12 colunas |

Regras do `real` sem formato:
- arredonda para **6 casas decimais** e remove os zeros à direita: `3.5` → `3.5`, `1 / 3` → `0.333333`, `2 / 3` → `0.666667`;
- se não sobra parte decimal, sai **sem ponto**: `2.0` → `2`, `6 / 2` → `3`;
- números muito pequenos que arredondam para zero saem `0` (nunca `-0`);
- o separador decimal na saída é sempre o **ponto**, mesmo com `pseudocodigo.decimal = virgula` (essa configuração só afeta a leitura do código e do `leia`).

Regras do formato `:largura:decimais`:
- arredondamento **comum** (metade para longe do zero): `2.345:4:2` → `2.35`, `-2.345:5:2` → `-2.35`; para evitar erros de representação binária (como 2.345 guardado como 2.34499…), o arredondamento é feito sobre a representação decimal do número;
- se o valor não cabe na largura, é escrito **inteiro**, sem cortar nada (`12345:3` → `12345`);
- largura ou casas negativas, ou que não sejam inteiras, geram EXE04;
- em `inteiro`, `x:5:2` escreve com 2 casas (`42:6:2` → ` 42.00`).

Vários argumentos são escritos em sequência, sem separador. `escreval` pula linha no fim; `escreva` não. `escreval` sem argumentos (ou com `()`) só pula linha. Escrever um vetor ou registro inteiro (`escreva(v)`) é erro estático PSC012.

**Entrada — `leia`**

- Cada variável do `leia` lê **uma linha** digitada (até o Enter).
- Em `caractere`/`cadeia`, a variável recebe **a linha inteira, exatamente como digitada**, inclusive espaços no meio e nas pontas (`Ana Maria` → `"Ana Maria"`). Linha vazia é aceita (texto vazio).
- Em números e lógicos, os espaços nas pontas são ignorados (` 42 ` → `42`); linha vazia é entrada inválida.
- A linha é convertida para o tipo da variável. `real` aceita ponto (`3.5`) e, com `pseudocodigo.decimal = virgula`, também vírgula. `logico` aceita `verdadeiro`/`falso`, `v`/`f` e `sim`/`nao`, em qualquer caixa.
- Entrada inválida (por exemplo, "abc" numa variável inteira): mostra uma mensagem e **pede de novo**, sem encerrar a execução (configurável, RF19).
- `leia` aceita elementos de vetor (`leia(v[i])`) e campos de registro (`leia(aluno.nome)`).

**Funções nativas**

Todas as da §2.7, com os erros de domínio tratados como erros de execução (raiz de negativo, `log` de zero ou negativo, `copia` fora do texto, `caracpnum` de texto que não é número etc.).

---

## 3. Requisitos funcionais

Prioridade: **M** = obrigatório na fase em que o requisito entra · **D** = desejável · **F** = futuro.

A Parte I (RF01–RF15) trata da **edição** do pseudocódigo; a Parte II (RF16–RF28), da **execução e depuração**.

## Parte I — Edição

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
| `PSC010` | Erro | Comentário de bloco `{` ou `/*` sem fechamento |

- As mensagens devem ser didáticas, em português. Exemplo: *"O bloco 'se' aberto na linha 12 não foi fechado. Adicione 'fimse'."*
- Os diagnósticos podem ser desativados por configuração (RF12).
- Os códigos `PSC011` a `PSC017` vêm do analisador completo da Parte II (RF16).

**Code Actions (D):** quick fixes para `PSC001` (inserir o fechamento correto), `PSC003` (trocar o fechamento), `PSC004` (acrescentar `entao`/`faca` no fim da linha), `PSC005` (declarar a variável em `var` com tipo a escolher), `PSC008` (trocar `=` por `<-`) e `PSC009` (fechar as aspas).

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
| `pseudocodigo.dialeto` | enum `visualg` \| `portugol` \| `livre` | `visualg` | `visualg`: funções nativas do VisuAlg e todos os diagnósticos. `portugol`: aceita também `escrever`, `ler`, `imprima`, `imprimir`, `potencia` e `tamanho`. `livre`: não exige declarar variáveis no editor (desliga PSC005, PSC006 e PSC007) e aceita chamadas a funções não declaradas; **para executar, as declarações continuam obrigatórias** (§2.10) |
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

## Parte II — Execução e depuração

### RF16 — Analisador completo e árvore do programa (M)

O analisador atual reconhece blocos, declarações e símbolos, mas não monta as expressões. Para executar, é preciso um **analisador completo** que gere a árvore do programa (AST), seguindo a gramática da §2.9, incluindo a das expressões.

- Reaproveitar o lexer existente (`src/language/lexer.ts`) e a tabela de blocos (`blocks.ts`).
- Cada nó da árvore guarda linha e coluna de origem, para erros de execução, pontos de parada e destaque da linha atual.
- Precedência e associatividade conforme a §2.9 (`^` associativa à direita e mais forte que o `-` unário; `-` unário mais forte que `*`).
- **Tolerante a erros:** com erro de sintaxe, a análise continua e devolve a lista de erros com posição, para o editor mostrar todos de uma vez.
- Erros de sintaxe de expressão viram novos diagnósticos estáticos:

| Código | Severidade | Situação |
|---|---|---|
| `PSC011` | Erro | Expressão incompleta ou inválida (`x <- 3 +`, parêntese sem par) |
| `PSC012` | Erro | Operação entre tipos incompatíveis detectável antes de executar (`"a" * 2`, `se 5 entao`) |
| `PSC013` | Aviso | Atribuição de `real` em variável `inteiro` (`n <- 7 / 2`) |
| `PSC014` | Erro | Chamada de função com número errado de argumentos |
| `PSC015` | Erro | `interrompa` fora de laço / `retorne` fora de função |
| `PSC016` | Erro | Expressão ou literal passado para parâmetro por referência (`var`) |
| `PSC017` | Erro | Atribuição ou `leia` em uma constante |

**Critérios de aceitação**
- Os 10 exemplos e `completo.alg` geram árvores sem erros.
- `2 + 3 * 4 ^ 2 ^ 1` é avaliado como `2 + (3 * (4 ^ (2 ^ 1)))` = `50`.
- `-2 ^ 2` = `-4`; `(-2) ^ 2` = `4`; `2 ^ 3 ^ 2` = `512`; `2 ^ -1` = `0.5`.
- `vetor[1..TAM]`, com `TAM` declarado em `const`, é aceito; com `TAM` sendo variável, gera PSC012.
- `escreval(media:5:2)` é aceito; `x <- media:5:2` gera PSC011.
- Uma variável chamada `on`, `off`, `timer` ou `pausa` continua funcionando fora das posições da §2.9.
- Código em MAIÚSCULAS, minúsculas e caixa mista gera a mesma árvore.
- Analisar 2.000 linhas continua abaixo de 50 ms (RNF02).

### RF17 — Comando Executar (M)

| ID | Título | Comportamento |
|---|---|---|
| `pseudocodigo.executar` | FimSe: Executar algoritmo | Executa o documento ativo no terminal de execução (RF18) |
| `pseudocodigo.parar` | FimSe: Parar execução | Interrompe a execução em andamento (RF22) |

- Botão **▶ Executar** na barra de título do editor (`editor/title`, `navigation`), visível quando `editorLangId == pseudocodigo`. Durante a execução, o botão vira **⏹ Parar** (contexto `pseudocodigo.executando`).
- Atalho sugerido: `Ctrl+F9` (`Cmd+F9` no Mac), lembrando o F9 do VisuAlg. O F9 sozinho já liga/desliga ponto de parada no VS Code, por isso não foi usado (decisão em aberto, §10).
- Executa o texto **como está no editor**, mesmo sem salvar.
- Se houver **erros** (PSC001–PSC004, PSC009–PSC012, PSC014–PSC017, ou variável não declarada, em qualquer dialeto), não executa: mostra a mensagem *"O algoritmo tem N erro(s). Corrija antes de executar."* com o botão **Ver problemas**, que abre o painel Problemas. **Avisos não impedem** a execução.
- Se já houver uma execução em andamento, pergunta se deve pará-la e começar de novo.
- Também disponível no menu de contexto (submenu FimSe) e na Paleta de Comandos.

**Critérios de aceitação**
- Com `01-media.alg` aberto e sem salvar, clicar em ▶ abre o terminal e mostra "Primeira nota:".
- Com um `se` sem `fimse`, a execução não começa e o painel Problemas mostra o PSC001.
- Com só o aviso PSC006 (variável não usada), a execução acontece normalmente.

### RF18 — Terminal de execução (M)

Terminal integrado próprio, implementado com `vscode.Pseudoterminal` (funciona também no vscode.dev, sem processo externo).

- Nome do terminal: **FimSe: <nome do algoritmo>**. Uma nova execução reaproveita o mesmo terminal e limpa a tela antes (configurável: `pseudocodigo.execucao.limparTerminal`).
- Cabeçalho e rodapé, em cor discreta:
  ```
  ▶ Executando "MediaDaTurma"…
  (saída do algoritmo)
  ■ Fim da execução — 0,42 s
  ```
- Edição da linha durante o `leia`: digitar, apagar (Backspace), mover o cursor (← →), colar texto e confirmar com Enter.
- `Ctrl+C` no terminal para a execução (RF22).
- Ao terminar, o terminal continua aberto com a saída, até o usuário fechar ou executar de novo.
- Mensagens de erro de execução (RF21) aparecem em vermelho, e o trecho "linha 12" é um **link clicável** que leva à linha no editor (`TerminalLinkProvider`).
- O terminal recebe o foco quando o algoritmo chega a um `leia`.

**Critérios de aceitação**
- `escreva("A")` seguido de `escreval("B")` mostra `AB` e pula linha.
- Durante um `leia`, Backspace apaga o último caractere digitado e colar um número funciona.
- Clicar em "linha 12" numa mensagem de erro posiciona o cursor na linha 12 do arquivo.

### RF19 — Entrada de dados `leia` (M)

Segue a §2.10 (Entrada).

- Com entrada inválida, mostra *"'abc' não é um número inteiro. Digite novamente:"* e espera nova linha. Configuração `pseudocodigo.execucao.entradaInvalida`: `perguntarNovamente` (padrão) ou `erro` (encerra com erro de execução, como em algumas versões do VisuAlg).
- `leia(a, b, c)` lê três linhas, uma por variável.
- Antes de cada leitura, nenhum texto automático é escrito (o próprio algoritmo escreve a pergunta com `escreva`).

**Critérios de aceitação**
- Em `leia(idade)` com `idade: inteiro`, digitar `3.5` mostra a mensagem e pede de novo; digitar `20` segue a execução.
- Em `leia(x)` com `x: real`, `3.5` é aceito; `3,5` só é aceito com `decimal = virgula`.
- Em `leia(ok)` com `ok: logico`, `V`, `verdadeiro`, `SIM` e `s` dão `verdadeiro`.

### RF20 — Saída de dados `escreva` / `escreval` (M)

Segue a §2.10 (Saída), incluindo o formato `valor:largura` e `valor:largura:decimais`.

**Critérios de aceitação**
- `escreval(3.14159:6:2)` mostra `  3.14` (6 colunas, 2 casas).
- `escreval(7 / 2)` mostra `3.5`; `escreval(7 \ 2)` mostra `3`.
- A saída dos 10 exemplos, com as entradas de teste da §6.3, é **idêntica** à do VisuAlg 3.0 (RNF13).

### RF21 — Erros de execução didáticos (M)

Ao encontrar um erro, a execução para e a extensão:
1. escreve no terminal, em vermelho: **"Erro na linha 12: \<mensagem\>"**, com o link para a linha;
2. destaca a linha no editor (fundo vermelho claro, decoração removida na próxima edição ou execução);
3. publica um diagnóstico no painel Problemas com a fonte **"execução"**, apagado na próxima execução.

| Código | Situação | Mensagem (exemplo) |
|---|---|---|
| `EXE01` | Divisão por zero (`/`, `\`, `div`, `mod`) | "Divisão por zero: o valor de `qtd` é 0." |
| `EXE02` | Índice fora do vetor | "Índice 11 fora do vetor `notas[1..10]`." |
| `EXE03` | Atribuição entre tipos incompatíveis | "Não é possível guardar 2.5 na variável inteira `n`. Use `int()` ou `arredonda()`." |
| `EXE04` | Operação entre tipos incompatíveis | "Não é possível multiplicar um texto por um número." |
| `EXE05` | Função terminou sem `retorne` | "A função `dobro` terminou sem `retorne`." |
| `EXE06` | Erro de domínio de função nativa | "`raizq` de número negativo (-4)." |
| `EXE07` | Recursão muito profunda | "Muitas chamadas uma dentro da outra (mais de 1.000). Verifique se a recursão tem condição de parada." |
| `EXE08` | Limite de passos atingido (RF23) | "O algoritmo executou 10.000.000 de passos sem terminar. Pode haver um laço infinito na linha 8." |
| `EXE09` | `passo 0` no `para` / contador alterado dentro do `para` | "O `passo` do `para` não pode ser 0." |
| `EXE10` | Entrada inválida com `entradaInvalida = erro` | "'abc' não é um número inteiro." |
| `EXE11` | Resultado inteiro passa de 2⁵³ − 1 | "O resultado (mais de 9 quatrilhões) é grande demais para o tipo inteiro. Use `real` se precisar de valores maiores." |
| `EXE12` | Índice de vetor não inteiro | "O índice de `v` precisa ser inteiro, mas o valor é 1.5." |

- Toda mensagem diz **o que** aconteceu, **onde** (linha e, quando houver, o nome da variável) e, quando possível, **como corrigir**.
- Nenhum erro interno do interpretador (exceção JavaScript) pode chegar ao aluno: falhas inesperadas aparecem como *"Erro interno do FimSe na linha N. Por favor, relate o problema."* Quando o repositório do projeto estiver definido (campo `repository` do `package.json`), a mensagem inclui o link para abrir uma issue; até lá, sai sem link.

**Critérios de aceitação**
- Um algoritmo de teste para cada código `EXE01`–`EXE12` produz a mensagem esperada, na linha esperada.
- Após o erro, o terminal mostra "■ Execução interrompida por erro" e o botão volta a ser ▶.

### RF22 — Parar a execução (M)

- Pelo botão ⏹, pelo comando `pseudocodigo.parar`, por `Ctrl+C` no terminal ou fechando o terminal.
- A parada acontece em **menos de 1 segundo**, inclusive num laço infinito sem `leia`.
- O VS Code **não pode travar** durante a execução: o interpretador devolve o controle ao editor periodicamente (RNF12).
- Ao parar, o terminal mostra "■ Execução interrompida pelo usuário".

**Critérios de aceitação**
- `enquanto verdadeiro faca` / `x <- x + 1` / `fimenquanto`: o editor continua respondendo (dá para digitar e rolar) e o ⏹ para a execução em menos de 1 s.

### RF23 — Proteção contra laço infinito (D)

- Configuração `pseudocodigo.execucao.limitePassos` (padrão sugerido: `10000000`; `0` = sem limite). Um "passo" é a execução de um comando.
- Ao atingir o limite, encerra com `EXE08`, informando a linha do laço que mais executou.
- Configuração `pseudocodigo.execucao.limiteRecursao` (padrão: `1000`) para `EXE07`.

### RF24 — Depurador: passo a passo e variáveis (D)

Integração com o depurador do VS Code pelo **Debug Adapter Protocol**, com o adaptador rodando dentro da própria extensão (`vscode.DebugAdapterInlineImplementation`), sem processo externo, para funcionar também no vscode.dev.

- Tipo de depuração `fimse`. **F5** num arquivo `.alg` inicia a depuração sem precisar criar `launch.json` (configuração dinâmica). Botão **Depurar** ao lado do ▶.
- Entrada e saída continuam no terminal de execução (RF18). O Console de Depuração mostra só mensagens da depuração.
- Recursos:

| Recurso | Comportamento |
|---|---|
| Pontos de parada | Clique na margem; só em linhas com comando (pontos em linhas vazias ou de comentário vão para o próximo comando) |
| Pontos de parada condicionais | Condição escrita em pseudocódigo (`i = 5`) |
| Continuar / Pausar | F5 / F6 |
| Passo a passo | Próximo passo (F10), entrar na sub-rotina (F11), sair da sub-rotina (Shift+F11) |
| Variáveis | Grupos **Globais** e **Locais** (da sub-rotina atual), com tipo e valor; vetores, matrizes e registros expansíveis; valores alterados no último passo destacados |
| Pilha de chamadas | Uma linha por chamada de função/procedimento, com os argumentos |
| Inspeção | Expressões em pseudocódigo no painel Inspeção e valor da variável ao passar o mouse enquanto pausado |
| Alterar valor | Editar o valor de uma variável no painel durante a pausa |

**Critérios de aceitação**
- Em `02-fatorial.alg`, com ponto de parada em `resultado <- resultado * i`, F5 para na linha; a cada F5 o painel mostra `i` e `resultado` atualizados.
- F11 na chamada `fatorial(n)` entra na função e a pilha mostra `fatorial(x = 5)` sobre o algoritmo principal.
- Um vetor de 10 posições aparece expansível, com índices de 1 a 10.

### RF25 — Execução animada (F)

- Configuração `pseudocodigo.execucao.intervaloMs` (padrão `0`). Com valor maior que zero, a execução destaca a linha atual no editor e espera esse intervalo entre os comandos, como o "executar com timer" do VisuAlg.
- Comando **FimSe: Executar passo a passo animado**, que pergunta o intervalo (250 ms, 500 ms, 1 s).

### RF26 — Comandos especiais do VisuAlg (D/F)

| Comando | Prioridade | Comportamento |
|---|---|---|
| `pausa` | D | Funciona como ponto de parada: pausa a depuração naquela linha (na execução normal, mostra "Pausado — pressione Enter para continuar") |
| `aleatorio [on \| off \| a, b]` | F | Comando (não é função): liga a geração automática de valores nos `leia` seguintes (números entre `a` e `b`, padrão 0 a 100) até `aleatorio off`; o valor gerado é mostrado no terminal. Para sortear dentro de expressões, há as funções `rand` e `randi` (§2.7) |
| `timer on` / `timer off` / `timer N` | F | Liga a execução animada (RF25) a partir daquele ponto |
| `limpatela` | M | Limpa o terminal de execução |
| `eco`, `cronometro`, `debug`, `arquivo` | — | Fora do escopo; geram o aviso "comando do VisuAlg não suportado" e são ignorados |

As palavras novas (`pausa`, `timer`, `on`, `off`) entram na gramática, no realce e na documentação do hover **como palavras de contexto**: só têm significado especial nas posições da §2.9 (`pausa` sozinho na linha, `on`/`off` logo depois de `aleatorio` ou `timer`). Em qualquer outro lugar são identificadores comuns, e o realce também segue essa regra.

### RF27 — Teste de mesa automático (M na v1.2, em etapas)

Comando **FimSe: Gerar teste de mesa** (botão de tabela ao lado do ▶, Paleta de Comandos e submenu do editor): executa o algoritmo com o mesmo interpretador do RF17 e gera a tabela que o aluno faria no papel. É a primeira etapa do módulo de depuração.

**Etapa 1 — estruturas básicas (v1.2, implementada)**

- **Escopo:** estruturas sequenciais (atribuição, `leia`, `escreva`), de decisão (`se`, `escolha`) e de repetição (`enquanto`, `para`, `repita`) com variáveis simples (`inteiro`, `real`, `caractere`, `logico`) e constantes. Se o algoritmo tiver funções, procedimentos, vetores ou registros, o comando não executa e explica o que ainda não é aceito, citando o nome e a linha.
- **Entradas:** cada `leia` abre uma caixa de texto validada com as regras do RF19 (o valor inválido não é aceito e a mensagem aparece na própria caixa). As entradas da última vez, por documento, vêm preenchidas. Esc cancela o teste.
- **Tabela** (painel ao lado do editor, nas cores do tema): uma linha por comando executado, com as colunas Passo, Linha, Instrução, uma por variável (com o tipo), Condição e Tela; antes da primeira, a linha "valores iniciais".
  - A célula da variável aparece em destaque no passo em que ela recebe valor por atribuição ou `leia`, **mesmo que o valor não mude**; nos demais passos fica vazia (opção "Repetir os valores que não mudaram").
  - Condição: `se`, `enquanto` e `ate` mostram a condição e o resultado por extenso (`media >= 7 → verdadeiro`); o `para` mostra o teste do contador (`i <= 5: 3 <= 5 → verdadeiro`), com a mudança do contador na linha do `para`; o `escolha` mostra o caso escolhido, `outrocaso` ou "nenhum caso".
  - Tela: o que o `escreva` mostrou naquele passo, e o valor digitado (⌨) nos passos de `leia`.
  - Clicar numa linha (ou percorrer com ↑ ↓) leva ao comando no editor, com a linha destacada.
- **Fim:** "Fim do algoritmo em N passo(s)"; erro de execução com linha e mensagem (RF21); ou aviso de que a tabela parou no limite (`pseudocodigo.testeDeMesa.limiteLinhas`, padrão 500), indicando possível laço infinito.
- **Exportar:** Copiar como Markdown e Copiar como CSV (separador `;`), respeitando a opção de repetir valores.

**Critérios de aceitação (etapa 1)**
- `01-media.alg` com as entradas 7.5 e 9 gera 8 passos, com `media = 8.25` no passo 5 e `media >= 7 → verdadeiro` no passo 7.
- `03-fibonacci.alg` com 5 gera 31 passos; em MAIÚSCULAS, a mesma tabela.
- `02-fatorial.alg` mostra a mensagem citando a função `fatorial` (linha 6) e não abre o painel.
- `enquanto verdadeiro faca` para no limite de linhas com o aviso.

**Próximas etapas (a fazer)**
- Etapa 2: vetores e matrizes (uma coluna por vetor, com o elemento alterado em destaque) e registros.
- Etapa 3: funções e procedimentos (colunas por chamada, pilha de chamadas, parâmetros por valor e por referência).
- Abrir a tabela como documento Markdown numa aba do editor.

### RF28 — Configurações da execução (M)

Acrescentar ao RF12:

| Chave | Tipo | Padrão | Descrição |
|---|---|---|---|
| `pseudocodigo.execucao.limparTerminal` | boolean | `true` | Limpa o terminal a cada execução |
| `pseudocodigo.execucao.entradaInvalida` | enum `perguntarNovamente` \| `erro` | `perguntarNovamente` | O que fazer com entrada inválida no `leia` |
| `pseudocodigo.execucao.limitePassos` | number | `10000000` | Máximo de comandos executados (0 = sem limite) |
| `pseudocodigo.execucao.limiteRecursao` | number | `1000` | Máximo de chamadas aninhadas |
| `pseudocodigo.execucao.intervaloMs` | number | `0` | Intervalo entre comandos na execução animada |
| `pseudocodigo.execucao.salvarAntes` | boolean | `false` | Salva o arquivo antes de executar |
| `pseudocodigo.testeDeMesa.limiteLinhas` | number | `500` | Máximo de passos na tabela do teste de mesa (RF27) |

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
| RNF11 | **Segurança da execução:** o interpretador percorre a árvore do programa; nunca usa `eval`, `new Function` nem gera código JavaScript. Também não usa APIs do Node, para funcionar no vscode.dev. |
| RNF12 | **Desempenho da execução:** pelo menos 1 milhão de comandos simples por segundo num computador comum; o interpretador devolve o controle ao VS Code pelo menos a cada 20 ms, para o editor não travar; a parada (RF22) responde em menos de 1 s. |
| RNF13 | **Compatibilidade com o VisuAlg:** para os 10 exemplos e os testes de semântica (§6.3), a saída deve ser idêntica à do VisuAlg 3.0. Toda diferença intencional fica documentada no README (seção "Diferenças em relação ao VisuAlg"). |
| RNF14 | **Determinismo nos testes:** `aleatorio` usa um gerador com semente configurável internamente, para que os testes sejam reproduzíveis. |
| RNF15 | **Qualidade do interpretador:** cobertura mínima de 85% em `src/runtime/`; cada código `EXE01`–`EXE12` e `PSC011`–`PSC017` tem ao menos um teste. |

---

## 5. Arquitetura sugerida

### 5.1 Stack

- TypeScript + API de extensões do VS Code
- Empacotamento: `esbuild` (bundle para `node` e `browser`)
- Testes: `@vscode/test-cli` + `@vscode/test-electron` (integração), Mocha (unidade), `vscode-tmgrammar-test` (gramática)
- Publicação: `@vscode/vsce` e `ovsx`

### 5.2 Estrutura de pastas

Estrutura implementada na v1.0 (Parte I). As pastas da Parte II estão na §5.4.

```
fimse-pseudocodigo/
├── package.json · package.nls.json      # manifesto e textos em pt-BR
├── language-configuration.json
├── esbuild.mjs                          # bundle para desktop (Node) e web
├── syntaxes/pseudocodigo.tmLanguage.json   # GERADO por scripts/gerar-artefatos.ts
├── snippets/pseudocodigo.json              # GERADO por scripts/gerar-artefatos.ts
├── icons/                               # icone.svg e icone.png (256×256, "fs_") da extensão; icone-simples.svg ("f_") para os arquivos
├── exemplos/                            # 10 algoritmos clássicos
├── scripts/gerar-artefatos.ts           # gera gramática e snippets a partir das listas
├── src/
│   ├── extension.ts                     # activate(): registra providers e comandos
│   ├── config.ts                        # configurações + cache da análise por documento
│   ├── language/
│   │   ├── keywords.ts                  # vocabulário (fonte única) e estilo de escrita
│   │   ├── blocks.ts                    # tabela §2.8 (fonte única)
│   │   ├── lexer.ts                     # tokens com posição (linha/coluna)
│   │   ├── parser.ts                    # blocos, indentação, símbolos e problemas
│   │   └── formatter.ts                 # formatador (função pura)
│   ├── providers/
│   │   ├── folding.ts                   # RF06
│   │   ├── highlight.ts                 # RF07
│   │   ├── diagnostics.ts               # RF08
│   │   ├── codeActions.ts               # RF08
│   │   ├── symbols.ts                   # RF09
│   │   ├── formatter.ts                 # RF10
│   │   ├── hover.ts                     # RF11
│   │   ├── completion.ts                # RF04 dinâmico + RF13
│   │   └── util.ts
│   ├── commands/comandos.ts             # RF05: novo algoritmo, inserir estrutura, envolver seleção, formatar
│   ├── templates/estruturas.ts          # modelos das estruturas (snippets e comandos)
│   └── docs/
│       ├── referencia.json              # textos do hover (editáveis por professores)
│       └── referencia.ts
└── test/
    ├── fixtures/                        # completo.alg e completo-maiusculas.alg
    ├── grammar/                         # testes de escopo TextMate (minúsculas e MAIÚSCULAS)
    ├── unit/                            # lexer, parser, formatador, modelos e providers (API simulada)
    └── integration/                     # testes num VS Code real (@vscode/test-cli)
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

### 5.4 Arquitetura da execução (Parte II)

```
                    ┌───────────────────────────────────────────────┐
 Arquivo .alg ──►   │ lexer ──► analisador completo (RF16) ──► AST   │
                    └──────────────────────────────┬────────────────┘
                                                   ▼
                    ┌───────────────────────────────────────────────┐
                    │ Interpretador (gerador de passos)             │
                    │  memória · escopos · nativas · erros EXE      │
                    └───────┬───────────────────────────┬───────────┘
              eventos de passo / leia / escreva          │ controle (continuar, passo, parar)
                    ┌───────▼─────────┐        ┌─────────▼──────────────┐
                    │ Controlador de  │◄──────►│ Adaptador de depuração │
                    │ execução (RF17) │        │ DAP inline (RF24)      │
                    └───────┬─────────┘        └─────────┬──────────────┘
                            ▼                            ▼
                 Terminal (Pseudoterminal)       Painéis Variáveis, Pilha,
                 leia / escreva (RF18)           Pontos de parada do VS Code
```

**Decisões de projeto**

1. **Interpretador como gerador de passos.** A execução é uma função geradora (`function*`) que percorre a árvore e **produz um evento a cada comando**: `{ tipo: 'passo', linha }`, `{ tipo: 'escreva', texto }`, `{ tipo: 'leia', alvo, tipoEsperado }`, `{ tipo: 'fim' }`, `{ tipo: 'erro', codigo, mensagem, linha }`. Quem controla o gerador (execução normal ou depurador) decide quando pedir o próximo passo. Isso resolve de uma vez:
   - o `leia`, que pausa a execução até o aluno digitar, sem bloquear o editor;
   - o passo a passo e os pontos de parada do depurador;
   - a parada imediata (basta não pedir o próximo passo);
   - a execução animada (esperar entre um passo e outro).
2. **Fatias de tempo.** Na execução normal, o controlador consome passos em fatias de até ~15 ms e devolve o controle ao VS Code (`setTimeout(…, 0)`) entre as fatias (RNF12).
3. **Memória explícita.** Cada valor tem tipo (`{ tipo: 'inteiro', valor: 3 }`); vetores são arrays com deslocamento do índice inicial; parâmetros `var` são referências para a célula da variável de quem chamou. O depurador lê essa mesma estrutura para montar o painel Variáveis.
4. **Mesma análise para editor e execução.** O analisador completo (RF16) substitui gradualmente o analisador estrutural atual; os providers da Parte I passam a usar a mesma árvore, para que um erro de sintaxe apareça igual no editor e na tentativa de executar.
5. **Adaptador de depuração sem dependências do Node.** O adaptador implementa a interface `vscode.DebugAdapter` (troca de mensagens DAP) dentro da extensão. A biblioteca `@vscode/debugadapter` só deve ser usada se o bundle para navegador funcionar.

**Novas pastas**

```
src/
├── runtime/
│   ├── ast.ts              # tipos dos nós da árvore
│   ├── analisador.ts       # analisador completo (RF16)
│   ├── tipos.ts            # valores, conversões e regras da §2.10
│   ├── interpretador.ts    # gerador de passos
│   ├── nativas.ts          # funções nativas
│   ├── saida.ts            # formatação do escreva (x:5:2)
│   └── erros.ts            # códigos EXE e mensagens
├── execucao/
│   ├── controlador.ts      # executar/parar, fatias de tempo, limite de passos
│   ├── terminal.ts         # Pseudoterminal: leia/escreva, edição da linha, Ctrl+C
│   ├── links.ts            # TerminalLinkProvider ("linha 12")
│   └── decoracoes.ts       # destaque da linha com erro / linha atual
├── depuracao/              # implementado na v1.2
│   ├── testeDeMesa.ts      # geração da tabela e exportação (sem API do VS Code)
│   ├── htmlTesteDeMesa.ts  # página da tabela (webview)
│   └── painelTesteDeMesa.ts # comando, entradas e painel
└── depurador/
    ├── adaptador.ts        # DebugAdapter inline (DAP)
    └── configuracao.ts     # configuração dinâmica (F5 sem launch.json)
```

### 5.5 Trecho de referência do `package.json`

```json
{
  "name": "fimse-pseudocodigo",
  "displayName": "FimSe: Pseudocódigo em Português",
  "description": "%ext.description%",
  "engines": { "vscode": "^1.85.0" },
  "categories": ["Programming Languages", "Snippets", "Formatters", "Education", "Debuggers"],
  "main": "./dist/extension.js",
  "browser": "./dist/web/extension.js",
  "contributes": {
    "languages": [{
      "id": "pseudocodigo",
      "aliases": ["Pseudocódigo", "pseudocodigo", "Portugol", "VisuAlg"],
      "extensions": [".alg", ".pseudo", ".por", ".psc"],
      "firstLine": "^\\s*[Aa][Ll][Gg][Oo][Rr][Ii][Tt][Mm][Oo]\\b",
      "configuration": "./language-configuration.json",
      "icon": { "light": "./icons/icone-simples.svg", "dark": "./icons/icone-simples.svg" }
    }],
    "grammars": [{
      "language": "pseudocodigo",
      "scopeName": "source.pseudocodigo",
      "path": "./syntaxes/pseudocodigo.tmLanguage.json"
    }],
    "snippets": [{ "language": "pseudocodigo", "path": "./snippets/pseudocodigo.json" }],
    "commands": [
      { "command": "pseudocodigo.novoAlgoritmo", "title": "%cmd.novoAlgoritmo%", "category": "%cmd.categoria%" },
      { "command": "pseudocodigo.inserirEstrutura", "title": "%cmd.inserirEstrutura%", "category": "%cmd.categoria%" },
      { "command": "pseudocodigo.envolverCom", "title": "%cmd.envolverCom%", "category": "%cmd.categoria%" },
      { "command": "pseudocodigo.formatar", "title": "%cmd.formatar%", "category": "%cmd.categoria%" },
      { "command": "pseudocodigo.executar", "title": "Executar algoritmo", "category": "FimSe", "icon": "$(play)" },
      { "command": "pseudocodigo.parar", "title": "Parar execução", "category": "FimSe", "icon": "$(debug-stop)" }
    ],
    "menus": {
      "editor/title": [
        { "command": "pseudocodigo.executar", "when": "editorLangId == pseudocodigo && !pseudocodigo.executando", "group": "navigation" },
        { "command": "pseudocodigo.parar", "when": "editorLangId == pseudocodigo && pseudocodigo.executando", "group": "navigation" }
      ]
    },
    "debuggers": [{ "type": "fimse", "label": "FimSe", "languages": ["pseudocodigo"] }]
  }
}
```

> Os comandos `executar`/`parar` e o depurador `fimse` são da Parte II (v1.1 e v1.3).

---

## 6. Estratégia de testes

| Nível | O que testar | Ferramenta |
|---|---|---|
| Gramática | Escopo de cada token em `test/grammar/*.alg` (comentários `// ^^^ keyword.control...`) | `vscode-tmgrammar-test` |
| Unidade | Lexer (acentos, caixa, strings, comentários), parser (aninhamento, erros), formatador (idempotência) | Mocha |
| Integração | Providers e comandos rodando numa instância do VS Code | `@vscode/test-cli` |
| Manual | Checklist com 5 temas (Dark+, Light+, Alto Contraste, Monokai, One Dark) | — |
| Execução (Parte II) | Semântica, entrada/saída, erros de execução e compatibilidade com o VisuAlg (ver §6.3) | Mocha |
| Depurador (Parte II) | Sequência de mensagens DAP: pontos de parada, passos, variáveis | Mocha (adaptador isolado) + `@vscode/test-cli` |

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

### 6.3 Testes de execução (Parte II)

**Testes de referência (saída idêntica ao VisuAlg).** Para cada exemplo de `exemplos/`, criar dois arquivos ao lado do `.alg`:

```
exemplos/
├── 01-media.alg
├── 01-media.entrada     # o que o aluno digitaria, uma linha por leia
└── 01-media.saida       # saída gerada no VisuAlg 3.0 com essa entrada
```

O teste executa o `.alg` com o `.entrada` e compara a saída, caractere por caractere, com o `.saida`. Os arquivos `.saida` precisam ser gerados **no VisuAlg**, por quem tem o programa instalado (§10, questão 6).

**Testes de semântica** (`test/execucao/semantica/*.alg`), um arquivo por regra da §2.10:

- aritmética: `/` real, `\`/`div`/`mod` inteiros, `^` (`2 ^ 3` inteiro = `8`; `2 ^ -1` = `0.5`; `2.0 ^ 2` real), precedência, menos unário (`-2 ^ 2` = `-4`, `(-2) ^ 2` = `4`);
- comparação de textos diferenciando maiúsculas (`"a" = "A"` é `falso`; `maiusc("a") = "A"` é `verdadeiro`);
- conversões em atribuição e erro `EXE03`;
- comparação e concatenação de textos;
- `para` com passo positivo, negativo e limites avaliados uma vez;
- `repita`, `escolha` sem queda entre casos, `interrompa`;
- passagem por valor e por referência (`var`), recursão (fatorial, Fibonacci);
- vetores, matrizes e registros, inclusive índice inicial diferente de 1 (`vetor[0..9]`);
- todas as funções nativas, com valores comuns e de borda;
- formatação de saída `x:n` e `x:n:d` para inteiro, real e texto;
- `leia` com entrada válida, inválida e lógica.

**Testes de erros de execução:** um algoritmo por código `EXE01`–`EXE12`, verificando código, linha e mensagem.

**Testes de saída** (regras da §2.10): `1/3` → `0.333333`; `6/2` → `3`; `2.345:4:2` → `2.35`; `-2.345:5:2` → `-2.35`; `12345:3` → `12345`; `42:6:2` → ` 42.00`; `-0.0000001` → `0`; `VERDADEIRO:12`.

**Testes de aritmética de borda:** `-7 \ 2` = `-3`; `-7 mod 2` = `-1`; `7 mod -2` = `1`; `2⁵³ − 1 + 1` em inteiro gera EXE11; `fatorial(18)` funciona e `fatorial(19)` em inteiro gera EXE11. `2 ^ 53` em inteiro gera EXE11; `2 ^ 52` funciona.

**Testes de controle:**
- laço infinito parado em menos de 1 s, com o editor respondendo;
- limite de passos (`EXE08`) com `limitePassos = 1000`;
- algoritmo em MAIÚSCULAS com a mesma saída da versão em minúsculas;
- desempenho: 1 milhão de comandos simples em menos de 1 s (RNF12).

**Testes do depurador:** sequências de mensagens DAP (`setBreakpoints`, `continue`, `next`, `stepIn`, `variables`) contra `02-fatorial.alg`, conferindo linha de parada, pilha e valores.

---

## 7. Roadmap de entrega

| Fase | Conteúdo | Requisitos | Situação |
|---|---|---|---|
| **MVP (v0.1)** | Linguagem, realce, configuração, snippets, comandos de criação, dobra, pares, configurações básicas | RF01–RF07, RF12 | ✅ Concluída |
| **v0.5** | Diagnósticos + quick fixes, Outline, hover | RF08, RF09, RF11 | ✅ Concluída |
| **v1.0** | Formatador, autocompletar contextual, versão web, publicação | RF10, RF13, RNF01, RNF10 | ✅ Implementada (falta publicar) |
| **v1.1 — Executar** | Analisador completo, interpretador, terminal com `leia`/`escreva`, botões Executar e Parar, `limpatela` | RF16–RF20, RF22, RF26 (`limpatela`), RF28, RNF11, RNF12 | ✅ Implementada (também adiantou os erros EXE01–EXE12, o destaque da linha, o limite de passos e o `pausa`) |
| **v1.2 — Teste de mesa e qualidade** | Teste de mesa para estruturas básicas (etapa 1 do RF27), novos ícones, melhorias internas sem mudança de comportamento | RF27 (etapa 1), RF01 | ✅ Implementada |
| **v1.2.x — Erros e compatibilidade** | Revisão das mensagens de erro com alunos, testes de referência com saídas do VisuAlg | RF21, RF23, RNF13–RNF15 | Parcial: erros, limite de passos e cobertura prontos; falta trocar os `.saida` pelos do VisuAlg |
| **v1.3 — Depurador** | Teste de mesa com vetores, registros e sub-rotinas (etapas 2 e 3 do RF27); pontos de parada, passo a passo, painel de variáveis e pilha, comando `pausa` | RF24, RF26 (`pausa`), RF27 | A fazer |
| **v2.0 — Extras** | Execução animada, `aleatorio`, `timer`, tokens semânticos, exportação HTML/LaTeX | RF14, RF15, RF25, RF26 | Futuro |
| **Futuro** | Fluxograma gerado a partir do código | — | Ideia |

---

## 8. Checklist de definição de pronto (por requisito)

- [ ] Implementação concluída e revisada
- [ ] Testes de unidade/integração cobrindo os critérios de aceitação
- [ ] Funciona com acentos e sem acentos, em minúsculas, MAIÚSCULAS e caixa mista
- [ ] Mensagens e textos em pt-BR
- [ ] Testado em tema claro, escuro e alto contraste
- [ ] README atualizado com GIF de demonstração
- [ ] Entrada no `CHANGELOG.md`

Para requisitos da Parte II, também:

- [ ] Testado na versão desktop **e** no vscode.dev
- [ ] Testado com entrada inválida no `leia` e com o botão Parar no meio da execução
- [ ] Mensagens de erro revisadas quanto à clareza para um aluno iniciante
- [ ] Saída conferida com o VisuAlg (ou diferença documentada no README)

---

## 9. Entregáveis

1. Código-fonte no repositório GitHub.
2. Pacote `.vsix`.
3. `README.md` com instalação, lista de snippets, comandos, configurações e GIFs.
4. `CHANGELOG.md`.
5. Pasta `exemplos/` com 10 algoritmos clássicos (média, fatorial, Fibonacci, maior de três, tabuada, busca linear, ordenação bolha, menu com `escolha`, conversão de temperatura, contagem de vogais).
6. (Parte II) Para cada exemplo, os arquivos `.entrada` e `.saida` de referência (§6.3).
7. (Parte II) README com as seções "Executar e depurar" e "Diferenças em relação ao VisuAlg", com GIF da execução e do passo a passo.

---

## 10. Questões em aberto

1. **Dialeto principal:** VisuAlg é o padrão adotado aqui. É preciso suportar também o Portugol Studio (`programa { funcao inicio() { ... } }`), que tem sintaxe com chaves bem diferente? Se sim, como **segunda linguagem** (`portugol-studio`) com gramática própria.
2. **Separador de parâmetros:** `;` (VisuAlg) ou `,`? Proposta: aceitar os dois.
3. ~~**Interpretador:** existe interesse em executar o pseudocódigo dentro do VS Code?~~ **Resolvida (v2.0):** sim, com interpretador próprio (Parte II).
4. **Uso em sala:** a extensão será indicada para alunos de uma disciplina específica? Nesse caso, vale incluir um conjunto de snippets/exemplos alinhado ao plano de ensino.

**Execução (Parte II)**

5. ~~**Fidelidade ao VisuAlg × regras mais didáticas.**~~ **Resolvida (v2.1):** erro didático nas atribuições `inteiro ← real` (EXE03), diferente do VisuAlg, que trunca; saída idêntica ao VisuAlg em todo o resto, com as diferenças listadas no README.
6. **Saídas de referência.** Quem gera os arquivos `.saida` no VisuAlg 3.0 (§6.3)? Os formatos de saída padrão (inteiro sem espaço, real com até 6 casas, `VERDADEIRO`/`FALSO`), o contador do `para` e o curto-circuito foram decididos na v2.1; o tipo de `^`, `-2 ^ 2` e a comparação de textos com maiúsculas foram conferidos no VisuAlg na v2.2. Falta conferir só os itens que ainda têm ⚠:
   - alinhamento de textos com largura (`t:10`): à direita ou à esquerda;
   - nomes e faixas das funções `rand` e `randi`.
7. **Variável usada antes de receber valor.** Inicializar com o valor padrão em silêncio (como o VisuAlg) ou também mostrar um aviso estático? Proposta: inicializar como o VisuAlg e criar um aviso opcional (desligado por padrão).
8. **Limite de passos padrão.** 10 milhões é suficiente para exercícios de aula e para um laço infinito parar em poucos segundos? Ou é melhor deixar sem limite e contar só com o botão Parar?
9. **Atalho de teclado.** `Ctrl+F9` para executar é uma boa escolha para a turma, ou é melhor `Ctrl+F5` (o "executar sem depurar" padrão do VS Code)?
10. **Atribuição de vetores e registros inteiros** (`a <- b`, com `a` e `b` vetores): permitir desde a v1.1 ou deixar para depois?
11. **Nome dos comandos.** Os comandos novos usam a categoria "FimSe" na Paleta de Comandos. Os comandos da Parte I (hoje "Pseudocódigo: …") devem ser renomeados também, para manter tudo igual?
12. **Faixas no `caso`.** A gramática (§2.9) aceita `caso 1..5` e `caso "a".."z"`, comum em Pascal. Confirmar se o VisuAlg aceita; se não aceitar, manter assim mesmo como extensão do FimSe (listada no README) ou retirar?
13. ~~**Execução no dialeto `livre`.**~~ **Resolvida (v2.1):** a execução exige declarações em qualquer dialeto (§2.10).

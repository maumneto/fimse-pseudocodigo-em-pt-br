# FimSe: Pseudocódigo em Português Brasileiro

Extensão do VS Code para escrever **pseudocódigo em português** (estilo VisuAlg/Portugol) com realce de sintaxe, estruturas prontas, avisos didáticos e formatação automática. Feita para disciplinas de Lógica de Programação, Algoritmos e Fundamentos de Programação.

Funciona com palavras-chave em **minúsculas, MAIÚSCULAS ou caixa mista**, com ou sem acentos: `se`, `SE`, `Se`, `então`, `ENTÃO` e `entao` são todos reconhecidos.

```
algoritmo "MediaDaTurma"
var
   notas: vetor[1..50] de real
   i, n: inteiro
inicio
   para i de 1 ate n faca
      leia(notas[i])
   fimpara
fimalgoritmo
```

## Recursos

| Recurso | O que faz |
|---|---|
| **Realce de sintaxe** | Cores para palavras-chave, tipos, operadores, textos, números, comentários e funções nativas, em qualquer tema |
| **Estruturas prontas** | Digite `se`, `para`, `enquanto`, `funcao`… e pressione Tab |
| **Novo algoritmo** | Cria um arquivo já com o esqueleto `algoritmo … fimalgoritmo` |
| **Inserir estrutura** | `Ctrl+Alt+P` (`Cmd+Alt+P` no Mac) abre a lista de estruturas |
| **Envolver seleção** | Coloca as linhas selecionadas dentro de um `se`, `enquanto`, `para` ou `repita` |
| **Pares de blocos** | Com o cursor em `fimse`, destaca o `se`, o `entao` e o `senao` correspondentes |
| **Dobra de blocos** | Recolhe blocos, seções `var`/`inicio`, `senao`, `caso` e regiões `// #regiao` |
| **Avisos didáticos** | Bloco sem fechamento, variável não declarada, `=` no lugar de `<-` etc., com correção automática |
| **Outline** | Algoritmo, variáveis, funções e procedimentos na visão Estrutura e no `Ctrl+Shift+O` |
| **Formatação** | Reindenta, ajusta espaços e padroniza a caixa das palavras-chave (`Shift+Alt+F`) |
| **Documentação no mouse** | Explicação, sintaxe e exemplo de cada palavra-chave e função nativa |
| **Autocompletar** | Sugere o fechamento do bloco aberto, `entao`/`faca`, variáveis do escopo e funções nativas |

Arquivos reconhecidos: `.alg`, `.pseudo`, `.por`, `.psc`, e também qualquer arquivo cuja primeira linha comece com `algoritmo`.

## Estruturas prontas (snippets)

| Prefixo | Gera |
|---|---|
| `algoritmo` / `alg` | Esqueleto completo |
| `var` | `nome: tipo` |
| `se` | `se … entao … fimse` |
| `sesenao` | `se … entao … senao … fimse` |
| `escolha` | `escolha` com dois `caso` e `outrocaso` |
| `enquanto` | `enquanto … faca … fimenquanto` |
| `para` / `parapasso` | `para i de 1 ate n faca … fimpara` (com ou sem `passo`) |
| `repita` | `repita … ate` |
| `funcao` / `procedimento` | Sub-rotinas com parâmetros |
| `vetor` / `matriz` | Declarações de vetor e matriz |
| `leia` / `escreva` / `escreval` | Entrada e saída |
| `lervetor` | Laço que preenche um vetor |
| `somavetor` | Padrão acumulador sobre um vetor |

Com a caixa configurada em MAIÚSCULAS, ou com acentos ligados, as estruturas saem nesse estilo (`SE … ENTÃO … FIMSE`).

## Comandos

| Comando | Atalho |
|---|---|
| Pseudocódigo: Novo algoritmo | — |
| Pseudocódigo: Inserir estrutura… | `Ctrl+Alt+P` / `Cmd+Alt+P` |
| Pseudocódigo: Envolver seleção com… | — |
| Pseudocódigo: Formatar documento | `Shift+Alt+F` (formatação padrão do VS Code) |

Os três últimos também ficam no menu de contexto do editor, no submenu **Pseudocódigo**.

## Avisos e correções

| Código | Severidade | Situação | Correção automática |
|---|---|---|---|
| PSC001 | Erro | Bloco aberto sem fechamento (`se` sem `fimse`) | Insere o fechamento |
| PSC002 | Erro | Fechamento ou intermediária sem abertura (`fimpara` sobrando, `senao` fora de `se`) | — |
| PSC003 | Erro | Fechamento trocado (`se` fechado com `fimenquanto`) | Troca pelo fechamento certo |
| PSC004 | Erro | `se` sem `entao`, `enquanto`/`para` sem `faca` | Acrescenta a palavra |
| PSC005 | Aviso | Variável ou função usada sem declaração | Declara em `var` (escolha o tipo) |
| PSC006 | Aviso | Variável declarada e nunca usada | — |
| PSC007 | Aviso | Função sem `retorne` | — |
| PSC008 | Informação | Atribuição com `=` | Troca por `<-` |
| PSC009 | Erro | Texto sem aspas de fechamento | Fecha as aspas |
| PSC010 | Erro | Comentário de bloco `{` sem `}` | — |

## Configurações

| Configuração | Padrão | Descrição |
|---|---|---|
| `pseudocodigo.dialeto` | `visualg` | `visualg`; `portugol` (aceita também `escrever`, `ler`, `imprima`, `imprimir`, `potencia`, `tamanho`); `livre` (não exige declarar variáveis) |
| `pseudocodigo.estilo.caixaPalavrasChave` | `minusculas` | `minusculas`, `maiusculas` ou `preservar` (no autocompletar, segue o que você digitou) |
| `pseudocodigo.estilo.acentos` | `false` | Estruturas, autocompletar e formatação usam `então`, `início`, `faça`… |
| `pseudocodigo.estilo.atribuicao` | `<-` | `<-`, `←` ou `:=` |
| `pseudocodigo.diagnosticos.habilitado` | `true` | Liga/desliga todos os avisos |
| `pseudocodigo.diagnosticos.variaveisNaoDeclaradas` | `true` | Liga/desliga o PSC005 |
| `pseudocodigo.decimal` | `ponto` | `ponto` ou `virgula` (com vírgula, `f(1,2)` também vira um número só) |

Exemplo para uma turma que escreve tudo em MAIÚSCULAS e com acentos (`settings.json`):

```json
{
  "pseudocodigo.estilo.caixaPalavrasChave": "maiusculas",
  "pseudocodigo.estilo.acentos": true
}
```

> **Atenção:** a formatação aplica as configurações de estilo. Com `acentos: false` (padrão), formatar troca `então` por `entao`.

## Exemplos

A pasta `exemplos/` traz 10 algoritmos clássicos: média, fatorial, Fibonacci, maior de três, tabuada, busca linear, ordenação bolha, menu com `escolha`, conversão de temperatura (todo em MAIÚSCULAS) e contagem de vogais.

## Desenvolvimento

Requisitos: Node.js 18 ou superior.

```bash
npm install
npm run compile        # gera gramática/snippets e empacota em dist/
npm test               # testes de unidade + gramática
npm run test:coverage  # cobertura do analisador
npm run test:integration  # abre um VS Code de teste (baixa na 1ª vez)
npm run lint
npm run package        # gera o .vsix
```

Para testar no editor, abra a pasta no VS Code e pressione **F5** ("Executar extensão"). Uma nova janela abre com a pasta `exemplos/` e a extensão carregada. A configuração "Executar extensão (web)" testa a versão para o vscode.dev.

### Organização

```
src/
├── extension.ts            ativação: registra providers e comandos
├── config.ts               configurações e cache da análise por documento
├── language/
│   ├── keywords.ts         vocabulário (fonte única) e estilo de escrita
│   ├── blocks.ts           tabela de blocos (fonte única)
│   ├── lexer.ts            tokens com posição
│   ├── parser.ts           blocos, indentação, símbolos e problemas
│   └── formatter.ts        formatador (função pura)
├── providers/              dobra, pares, diagnósticos, correções, outline,
│                           formatação, hover e autocompletar
├── commands/comandos.ts    novo algoritmo, inserir estrutura, envolver seleção
├── templates/estruturas.ts modelos das estruturas (snippets e comandos)
└── docs/referencia.json    textos do hover (editáveis)
scripts/gerar-artefatos.ts  gera syntaxes/*.tmLanguage.json e snippets/*.json
```

A gramática TextMate e o arquivo de snippets são **gerados** a partir de `keywords.ts` e `estruturas.ts` (`npm run gerar`). Para acrescentar uma palavra-chave ou estrutura, altere esses arquivos e não os JSON gerados. Os textos de ajuda do hover podem ser editados direto em `src/docs/referencia.json`.

## Licença

MIT © Maurício Moreira Neto

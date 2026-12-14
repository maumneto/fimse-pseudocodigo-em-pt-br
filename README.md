# FimSe: Pseudocódigo em Português Brasileiro

[![CI](https://github.com/maumneto/fimse-pseudocodigo-em-pt-br/actions/workflows/ci.yml/badge.svg)](https://github.com/maumneto/fimse-pseudocodigo-em-pt-br/actions/workflows/ci.yml)

Extensão do VS Code para escrever **pseudocódigo em português** (estilo VisuAlg/Portugol) com realce de sintaxe, estruturas prontas, avisos didáticos, formatação automática, execução no terminal e teste de mesa. Feita para disciplinas de Lógica de Programação, Algoritmos e Fundamentos de Programação.

**Site:** [maumneto.github.io/fimse](https://maumneto.github.io/fimse/), com os recursos, exemplos e o passo a passo de instalação.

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
| **Executar** ▶ | Executa o algoritmo num terminal dentro do VS Code, com `leia` e `escreva` (`Ctrl+F9` / `Cmd+F9`) |
| **Erros de execução didáticos** | Divisão por zero, índice fora do vetor etc. com a linha destacada no editor e link clicável no terminal |

Arquivos reconhecidos: `.alg`, `.pseudo`, `.por`, `.psc`, e também qualquer arquivo cuja primeira linha comece com `algoritmo`.

## Executar

Com um arquivo `.alg` aberto, clique em **▶** no canto superior direito do editor ou pressione `Ctrl+F9` (`Cmd+F9` no Mac). O algoritmo roda no terminal **FimSe: \<nome do algoritmo\>**:

```
▶ Executando "Media"…
Primeira nota: 7.5
Segunda nota: 9
Média:  8.25
Aprovado
■ Fim da execução — 3,21 s
```

- **`leia`**: o terminal espera você digitar e apertar Enter. Dá para apagar, mover o cursor com as setas e colar. Se o valor não servir para o tipo da variável (ex.: `abc` num `inteiro`), aparece uma explicação e o valor é pedido de novo.
- **Parar**: clique em **⏹** (o ▶ vira ⏹ durante a execução) ou aperte `Ctrl+C` no terminal. Funciona mesmo num laço infinito, e o VS Code não trava.
- **Antes de executar**, a extensão confere o algoritmo. Se houver erros (bloco sem fechamento, variável não declarada, tipos incompatíveis…), a execução não começa e o painel Problemas mostra o que corrigir. Avisos não impedem a execução.
- **Erros durante a execução** aparecem em vermelho no terminal (*"Erro na linha 12: …"*). Clicar em "linha 12" leva até a linha, que fica destacada no editor.
- `limpatela` limpa o terminal; `pausa` espera um Enter para continuar.

| Código | Erro de execução |
|---|---|
| EXE01 | Divisão por zero |
| EXE02 | Índice fora do vetor |
| EXE03 | Valor real guardado em variável inteira (use `int()` ou `arredonda()`) |
| EXE04 | Formato inválido no `escreva` (largura ou casas negativas) |
| EXE05 | Função terminou sem `retorne` |
| EXE06 | Valor inválido para uma função nativa (ex.: `raizq(-4)`) |
| EXE07 | Recursão profunda demais (padrão: 1.000 chamadas) |
| EXE08 | Passos demais: possível laço infinito (padrão: 10 milhões de comandos) |
| EXE09 | `passo 0` no `para`, ou contador do `para` alterado dentro do laço |
| EXE10 | Entrada inválida no `leia` (só com `entradaInvalida = erro`) |
| EXE11 | Número grande demais para o tipo inteiro (acima de 9 quatrilhões) |
| EXE12 | Índice de vetor não inteiro |

### Diferenças em relação ao VisuAlg

O FimSe segue o VisuAlg 3.0, com estas diferenças intencionais:

- **Guardar um real numa variável inteira é erro (EXE03)**, mesmo quando o real não tem casas decimais (`n <- 6 / 2`). O VisuAlg trunca o valor sem avisar. No editor, o aviso PSC013 antecipa o problema.
- **Variáveis precisam ser declaradas para executar**, inclusive no dialeto `livre`.
- **Inteiros vão até 9.007.199.254.740.991** (2⁵³ − 1). Acima disso, erro EXE11 em vez de resultado errado.
- **Faixas no `caso`** (`caso 1..5`) são aceitas.
- Os comandos `aleatorio`, `timer`, `eco`, `cronometro`, `debug` e `arquivo` ainda não são suportados: aparecem como aviso e são ignorados.
- Alinhamento de texto com largura (`t:10`) e as funções `rand`/`randi` ainda precisam ser conferidos com o VisuAlg.

## Teste de mesa

Clique no ícone de tabela ao lado do ▶ (ou use **FimSe: Gerar teste de mesa** na Paleta de Comandos). O FimSe executa o algoritmo e monta a tabela que se faz no papel: uma linha por comando executado, uma coluna por variável, o resultado de cada condição e o que apareceu na tela.

![Teste de mesa do exemplo de Fibonacci](imagens/teste-de-mesa.png)

- **Entradas:** cada `leia` abre uma caixa de texto, que aceita só valores válidos para o tipo da variável. Em **Refazer teste**, as entradas da última vez já vêm preenchidas. Esc cancela.
- **Variáveis:** a célula aparece em destaque no passo em que a variável recebe valor, mesmo que o valor não mude (`x <- 0` com `x` já valendo 0). Marque **Repetir os valores que não mudaram** para ver a tabela completa.
- **Condições:** `se`, `enquanto` e `ate` mostram a condição e o resultado (`media >= 7 → verdadeiro`); o `para` mostra o teste do contador (`i <= 5: 3 <= 5 → verdadeiro`); o `escolha` mostra o caso escolhido.
- **Clique numa linha** da tabela para ver o comando destacado no editor. As setas ↑ ↓ percorrem os passos.
- **Copiar como Markdown** ou **como CSV** (separado por `;`, para Excel e Google Planilhas), para usar em listas de exercício e provas.
- Erros de execução encerram a tabela com a mensagem e a linha. Um laço infinito para no limite de passos (`pseudocodigo.testeDeMesa.limiteLinhas`, padrão 500).

> **Nesta versão**, o teste de mesa funciona com estruturas **sequenciais**, de **decisão** (`se`, `escolha`) e de **repetição** (`enquanto`, `para`, `repita`) usando variáveis simples (`inteiro`, `real`, `caractere`, `logico`). Algoritmos com funções, procedimentos, vetores ou registros recebem uma mensagem explicando o que ainda não é aceito; esses casos entram nas próximas versões.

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
| FimSe: Executar algoritmo | `Ctrl+F9` / `Cmd+F9` (ou o botão ▶ do editor) |
| FimSe: Parar execução | botão ⏹ ou `Ctrl+C` no terminal |
| FimSe: Gerar teste de mesa | botão de tabela ao lado do ▶ |
| FimSe: Abrir o site do FimSe | — |

Executar, Parar, Gerar teste de mesa, Inserir estrutura, Envolver seleção, Formatar e Abrir o site também ficam no menu de contexto do editor, no submenu **Pseudocódigo**.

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
| PSC011 | Erro | Comando ou expressão inválida (`x <- 3 +`, parêntese sem par) | — |
| PSC012 | Erro | Tipos incompatíveis (`"a" * 2`, `se 5 entao`, limite de vetor que não é constante) | — |
| PSC013 | Aviso | Valor real guardado em variável inteira (vai dar erro ao executar) | — |
| PSC014 | Erro | Número errado de argumentos numa chamada | — |
| PSC015 | Erro | `interrompa` fora de laço ou `retorne` fora de função | — |
| PSC016 | Erro | Expressão passada para parâmetro por referência (`var`) | — |
| PSC017 | Erro | Valor atribuído a uma constante | — |

Os avisos PSC011 a PSC017 só aparecem quando a estrutura dos blocos está correta, para não gerar uma cascata de erros.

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
| `pseudocodigo.execucao.limparTerminal` | `true` | Limpa o terminal a cada execução |
| `pseudocodigo.execucao.entradaInvalida` | `perguntarNovamente` | `perguntarNovamente` ou `erro` (EXE10) quando o valor digitado no `leia` não serve |
| `pseudocodigo.execucao.limitePassos` | `10000000` | Máximo de comandos antes do aviso de laço infinito (`0` = sem limite) |
| `pseudocodigo.execucao.limiteRecursao` | `1000` | Máximo de chamadas uma dentro da outra |
| `pseudocodigo.execucao.salvarAntes` | `false` | Salva o arquivo antes de executar |
| `pseudocodigo.testeDeMesa.limiteLinhas` | `500` | Máximo de passos na tabela do teste de mesa |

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

Cada exemplo tem um `.entrada` (o que seria digitado, uma linha por `leia`) e um `.saida` (o que aparece no terminal, incluindo o que foi digitado). Os testes executam cada exemplo e comparam com o `.saida`. As saídas atuais foram **geradas pelo FimSe**; para validar a compatibilidade com o VisuAlg (RNF13), substitua-as pelas saídas do VisuAlg 3.0 com a mesma entrada e rode `npm test`.

## Desenvolvimento

Requisitos: Node.js 22 ou superior (o CI usa o 24).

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

### Integração e publicação contínuas (GitHub Actions)

- **CI** (`.github/workflows/ci.yml`): a cada push na `main` e a cada pull request, confere se a gramática e os snippets gerados estão em dia, roda a checagem de tipos, o lint, os testes de unidade (com cobertura no resumo da execução) e os da gramática; depois roda o teste de integração num VS Code real no Linux, Windows e macOS e gera o `.vsix` (baixável na aba **Actions**, por 30 dias).
- **Publicação** (`.github/workflows/publicar.yml`): ao enviar uma tag de versão, roda o CI inteiro, confere se a tag é igual à versão do `package.json`, cria a Release no GitHub com o `.vsix` e as notas do `CHANGELOG.md` e publica no Visual Studio Marketplace e no Open VSX.
- **Dependabot** (`.github/dependabot.yml`): pull requests semanais para atualizar as ações e as dependências.

#### Publicar uma nova versão

Configuração (uma vez só):

1. **Marketplace, por Trusted Publishing (sem token):** em [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage), entre com a conta do publisher `maumneto` e crie uma política de Trusted Publishing para o GitHub Actions com: dono `maumneto`, repositório `fimse-pseudocodigo-em-pt-br`, workflow `publicar.yml` e ambiente `marketplace`. Os tokens globais (PAT) do Azure DevOps deixaram de funcionar para publicar em 1º de dezembro de 2026.
2. **Open VSX (opcional):** em [open-vsx.org](https://open-vsx.org), entre com o GitHub, conecte a conta Eclipse e assine o Publisher Agreement no perfil; crie o namespace `maumneto` e um Access Token. Guarde o token em **Settings → Secrets and variables → Actions → New repository secret** com o nome `OVSX_PAT`. Sem ele, a publicação no Open VSX é pulada.
3. **(Opcional)** Em **Settings → Environments**, crie o ambiente `marketplace` e marque *Required reviewers*, para aprovar cada publicação antes de ela ir ao Marketplace.

A cada versão:

```bash
# 1. atualize "version" no package.json e a seção "## [x.y.z]" do CHANGELOG.md
git commit -am "versão x.y.z"
git tag x.y.z
git push origin main
git push origin x.y.z   # dispara a publicação
```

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
├── runtime/                execução: analisador completo (AST), semântica,
│                           interpretador (gerador de passos), saída, nativas
├── execucao/               terminal, edição da linha do leia, controlador
├── depuracao/              teste de mesa: geração da tabela (testeDeMesa.ts),
│                           página da tabela e painel do VS Code
├── commands/comandos.ts    novo algoritmo, inserir estrutura, envolver seleção
├── templates/estruturas.ts modelos das estruturas (snippets e comandos)
└── docs/referencia.json    textos do hover (editáveis)
scripts/gerar-artefatos.ts  gera syntaxes/*.tmLanguage.json e snippets/*.json
```

A gramática TextMate e o arquivo de snippets são **gerados** a partir de `keywords.ts` e `estruturas.ts` (`npm run gerar`). Para acrescentar uma palavra-chave ou estrutura, altere esses arquivos e não os JSON gerados. Os textos de ajuda do hover podem ser editados direto em `src/docs/referencia.json`.

## Licença

MIT © Maurício Moreira Neto · [Site do FimSe](https://maumneto.github.io/fimse/)

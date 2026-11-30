// SYNTAX TEST "source.pseudocodigo" "realce com palavras-chave em MAIÚSCULAS"
ALGORITMO "TESTE"
// <--------- keyword.other.structure.pseudocodigo
//        ^^^^^^^ entity.name.type.program.pseudocodigo
VAR
// <--- keyword.other.structure.pseudocodigo
   X, TOTAL: INTEIRO
// ^ variable.other.pseudocodigo
//           ^^^^^^^ storage.type.pseudocodigo
   OK: LOGICO
//     ^^^^^^ storage.type.pseudocodigo
   NOME: CARACTERE
//       ^^^^^^^^^ storage.type.pseudocodigo
   V: VETOR[1..10] DE REAL
//    ^^^^^ storage.type.pseudocodigo
//          ^ constant.numeric.pseudocodigo
//           ^^ keyword.operator.range.pseudocodigo
//                 ^^ keyword.control.pseudocodigo
//                    ^^^^ storage.type.pseudocodigo
   SEQUENCIA, ENTRADA, PARAMETRO, ELEITOR: INTEIRO
// ^^^^^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
//            ^^^^^^^ variable.other.pseudocodigo - keyword.operator.logical.pseudocodigo
//                     ^^^^^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
//                                ^^^^^^^ variable.other.pseudocodigo
FUNCAO DOBRO(N: INTEIRO): INTEIRO
// <------ storage.type.function.pseudocodigo
//     ^^^^^ entity.name.function.pseudocodigo
INICIO
// <------ keyword.other.structure.pseudocodigo
   RETORNE N * 2
// ^^^^^^^ keyword.control.pseudocodigo
//           ^ keyword.operator.arithmetic.pseudocodigo
FIMFUNCAO
// <--------- storage.type.function.pseudocodigo
INICIO
// <------ keyword.other.structure.pseudocodigo
   X <- 10
//   ^^ keyword.operator.assignment.pseudocodigo
//      ^^ constant.numeric.pseudocodigo
   SE (X > 5) E NAO OK ENTAO
// ^^ keyword.control.pseudocodigo
//       ^ keyword.operator.comparison.pseudocodigo
//            ^ keyword.operator.logical.pseudocodigo
//              ^^^ keyword.operator.logical.pseudocodigo
//                     ^^^^^ keyword.control.pseudocodigo
      ESCREVAL("SE ENTAO FIMSE")
//    ^^^^^^^^ support.function.builtin.pseudocodigo
//              ^^ string.quoted.double.pseudocodigo - keyword.control.pseudocodigo
//                       ^^^^^ string.quoted.double.pseudocodigo - keyword.control.pseudocodigo
   SENAO
// ^^^^^ keyword.control.pseudocodigo
      OK <- VERDADEIRO
//          ^^^^^^^^^^ constant.language.boolean.pseudocodigo
   FIMSE
// ^^^^^ keyword.control.pseudocodigo
   SE NÃO OK ENTÃO
// ^^ keyword.control.pseudocodigo
//    ^^^ keyword.operator.logical.pseudocodigo
//           ^^^^^ keyword.control.pseudocodigo
      X ← 1
//      ^ keyword.operator.assignment.pseudocodigo
   SENÃO
// ^^^^^ keyword.control.pseudocodigo
   FIMSE
// ^^^^^ keyword.control.pseudocodigo
   PARA X DE 1 ATE 10 PASSO 2 FACA
// ^^^^ keyword.control.pseudocodigo
//        ^^ keyword.control.pseudocodigo
//             ^^^ keyword.control.pseudocodigo
//                    ^^^^^ keyword.control.pseudocodigo
//                            ^^^^ keyword.control.pseudocodigo
   FIMPARA
// ^^^^^^^ keyword.control.pseudocodigo
   ENQUANTO X MOD 2 = 0 FAÇA
// ^^^^^^^^ keyword.control.pseudocodigo
//            ^^^ keyword.operator.arithmetic.pseudocodigo
//                  ^ keyword.operator.comparison.pseudocodigo
//                      ^^^^ keyword.control.pseudocodigo
      X <- DOBRO(X)  // COMENTÁRIO COM SE E ENTAO
//         ^^^^^ entity.name.function.call.pseudocodigo
//                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^ comment.line.double-slash.pseudocodigo
   FIMENQUANTO
// ^^^^^^^^^^^ keyword.control.pseudocodigo
   REPITA
// ^^^^^^ keyword.control.pseudocodigo
      X := X - 1
//      ^^ keyword.operator.assignment.pseudocodigo
//           ^ keyword.operator.arithmetic.pseudocodigo
   ATÉ X <= 0
// ^^^ keyword.control.pseudocodigo
//       ^^ keyword.operator.comparison.pseudocodigo
   { COMENTÁRIO DE BLOCO COM FIMSE }
// ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ comment.block.pseudocodigo
   ESCOLHA X
// ^^^^^^^ keyword.control.pseudocodigo
      CASO 1
//    ^^^^ keyword.control.pseudocodigo
      OUTROCASO
//    ^^^^^^^^^ keyword.control.pseudocodigo
   FIMESCOLHA
// ^^^^^^^^^^ keyword.control.pseudocodigo
   SE X <> 1 ENTAO FIMSE
//      ^^ keyword.operator.comparison.pseudocodigo
//                 ^^^^^ keyword.control.pseudocodigo
   ESCREVAL(COMPR(NOME), RAIZQ(16), X DIV 2)
//          ^^^^^ support.function.builtin.pseudocodigo
//                       ^^^^^ support.function.builtin.pseudocodigo
//                                    ^^^ keyword.operator.arithmetic.pseudocodigo
   PAUSA
// ^^^^^ keyword.control.pseudocodigo
   PAUSA <- 1
// ^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
   TIMER ON
// ^^^^^ keyword.control.pseudocodigo
//       ^^ constant.language.pseudocodigo
   ALEATORIO OFF
// ^^^^^^^^^ support.function.builtin.pseudocodigo
//           ^^^ constant.language.pseudocodigo
   ON <- OFF + 1
// ^^ variable.other.pseudocodigo
//       ^^^ variable.other.pseudocodigo
   X <- RANDI(6) + RAND
//      ^^^^^ support.function.builtin.pseudocodigo
//                 ^^^^ support.function.builtin.pseudocodigo
FIMALGORITMO
// <------------ keyword.other.structure.pseudocodigo

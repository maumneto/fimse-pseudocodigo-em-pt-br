// SYNTAX TEST "source.pseudocodigo" "realce com palavras-chave em minúsculas"
algoritmo "Teste"
// <--------- keyword.other.structure.pseudocodigo
//        ^^^^^^^ entity.name.type.program.pseudocodigo
var
// <--- keyword.other.structure.pseudocodigo
   x, total: inteiro
// ^ variable.other.pseudocodigo
//           ^^^^^^^ storage.type.pseudocodigo
   ok: logico
//     ^^^^^^ storage.type.pseudocodigo
   nome: caractere
//       ^^^^^^^^^ storage.type.pseudocodigo
   v: vetor[1..10] de real
//    ^^^^^ storage.type.pseudocodigo
//          ^ constant.numeric.pseudocodigo
//           ^^ keyword.operator.range.pseudocodigo
//                 ^^ keyword.control.pseudocodigo
//                    ^^^^ storage.type.pseudocodigo
   sequencia, entrada, parametro, eleitor: inteiro
// ^^^^^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
//            ^^^^^^^ variable.other.pseudocodigo - keyword.operator.logical.pseudocodigo
//                     ^^^^^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
//                                ^^^^^^^ variable.other.pseudocodigo
funcao dobro(n: inteiro): inteiro
// <------ storage.type.function.pseudocodigo
//     ^^^^^ entity.name.function.pseudocodigo
inicio
// <------ keyword.other.structure.pseudocodigo
   retorne n * 2
// ^^^^^^^ keyword.control.pseudocodigo
//           ^ keyword.operator.arithmetic.pseudocodigo
fimfuncao
// <--------- storage.type.function.pseudocodigo
inicio
// <------ keyword.other.structure.pseudocodigo
   x <- 10
//   ^^ keyword.operator.assignment.pseudocodigo
//      ^^ constant.numeric.pseudocodigo
   se (x > 5) e nao ok entao
// ^^ keyword.control.pseudocodigo
//       ^ keyword.operator.comparison.pseudocodigo
//            ^ keyword.operator.logical.pseudocodigo
//              ^^^ keyword.operator.logical.pseudocodigo
//                     ^^^^^ keyword.control.pseudocodigo
      escreval("se entao fimse")
//    ^^^^^^^^ support.function.builtin.pseudocodigo
//              ^^ string.quoted.double.pseudocodigo - keyword.control.pseudocodigo
//                       ^^^^^ string.quoted.double.pseudocodigo - keyword.control.pseudocodigo
   senao
// ^^^^^ keyword.control.pseudocodigo
      ok <- verdadeiro
//          ^^^^^^^^^^ constant.language.boolean.pseudocodigo
   fimse
// ^^^^^ keyword.control.pseudocodigo
   se não ok então
// ^^ keyword.control.pseudocodigo
//    ^^^ keyword.operator.logical.pseudocodigo
//           ^^^^^ keyword.control.pseudocodigo
      x ← 1
//      ^ keyword.operator.assignment.pseudocodigo
   senão
// ^^^^^ keyword.control.pseudocodigo
   fimse
// ^^^^^ keyword.control.pseudocodigo
   para x de 1 ate 10 passo 2 faca
// ^^^^ keyword.control.pseudocodigo
//        ^^ keyword.control.pseudocodigo
//             ^^^ keyword.control.pseudocodigo
//                    ^^^^^ keyword.control.pseudocodigo
//                            ^^^^ keyword.control.pseudocodigo
   fimpara
// ^^^^^^^ keyword.control.pseudocodigo
   enquanto x mod 2 = 0 faça
// ^^^^^^^^ keyword.control.pseudocodigo
//            ^^^ keyword.operator.arithmetic.pseudocodigo
//                  ^ keyword.operator.comparison.pseudocodigo
//                      ^^^^ keyword.control.pseudocodigo
      x <- dobro(x)  // comentário com se e entao
//         ^^^^^ entity.name.function.call.pseudocodigo
//                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^ comment.line.double-slash.pseudocodigo
   fimenquanto
// ^^^^^^^^^^^ keyword.control.pseudocodigo
   repita
// ^^^^^^ keyword.control.pseudocodigo
      x := x - 1
//      ^^ keyword.operator.assignment.pseudocodigo
//           ^ keyword.operator.arithmetic.pseudocodigo
   até x <= 0
// ^^^ keyword.control.pseudocodigo
//       ^^ keyword.operator.comparison.pseudocodigo
   { comentário de bloco com fimse }
// ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ comment.block.pseudocodigo
   escolha x
// ^^^^^^^ keyword.control.pseudocodigo
      caso 1
//    ^^^^ keyword.control.pseudocodigo
      outrocaso
//    ^^^^^^^^^ keyword.control.pseudocodigo
   fimescolha
// ^^^^^^^^^^ keyword.control.pseudocodigo
   se x <> 1 entao fimse
//      ^^ keyword.operator.comparison.pseudocodigo
//                 ^^^^^ keyword.control.pseudocodigo
   escreval(compr(nome), raizq(16), x div 2)
//          ^^^^^ support.function.builtin.pseudocodigo
//                       ^^^^^ support.function.builtin.pseudocodigo
//                                    ^^^ keyword.operator.arithmetic.pseudocodigo
   pausa
// ^^^^^ keyword.control.pseudocodigo
   pausa <- 1
// ^^^^^ variable.other.pseudocodigo - keyword.control.pseudocodigo
   timer on
// ^^^^^ keyword.control.pseudocodigo
//       ^^ constant.language.pseudocodigo
   aleatorio off
// ^^^^^^^^^ support.function.builtin.pseudocodigo
//           ^^^ constant.language.pseudocodigo
   on <- off + 1
// ^^ variable.other.pseudocodigo
//       ^^^ variable.other.pseudocodigo
   x <- randi(6) + rand
//      ^^^^^ support.function.builtin.pseudocodigo
//                 ^^^^ support.function.builtin.pseudocodigo
fimalgoritmo
// <------------ keyword.other.structure.pseudocodigo

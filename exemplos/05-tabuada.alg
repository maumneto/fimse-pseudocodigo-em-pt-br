algoritmo "Tabuada"
// Tabuada de um número usando um procedimento
var
   numero: inteiro

procedimento mostrarTabuada(n: inteiro)
var
   i: inteiro
inicio
   para i de 1 ate 10 faca
      escreval(n, " x ", i, " = ", n * i)
   fimpara
fimprocedimento

inicio
   escreva("Tabuada de: ")
   leia(numero)
   mostrarTabuada(numero)
fimalgoritmo

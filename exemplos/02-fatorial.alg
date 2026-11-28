algoritmo "Fatorial"
// Calcula n! com uma função
var
   n: inteiro

funcao fatorial(x: inteiro): inteiro
var
   i, resultado: inteiro
inicio
   resultado <- 1
   para i de 2 ate x faca
      resultado <- resultado * i
   fimpara
   retorne resultado
fimfuncao

inicio
   escreva("Número: ")
   leia(n)
   escreval(n, "! = ", fatorial(n))
fimalgoritmo

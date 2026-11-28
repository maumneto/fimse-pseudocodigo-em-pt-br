algoritmo "Fibonacci"
// Mostra os n primeiros termos da sequência de Fibonacci
var
   n, i, anterior, atual, proximo: inteiro
inicio
   escreva("Quantos termos? ")
   leia(n)
   anterior <- 0
   atual <- 1
   para i de 1 ate n faca
      escreva(anterior, " ")
      proximo <- anterior + atual
      anterior <- atual
      atual <- proximo
   fimpara
   escreval("")
fimalgoritmo

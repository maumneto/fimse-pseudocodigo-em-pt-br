algoritmo "MaiorDeTres"
// Descobre o maior entre três números
var
   a, b, c, maior: inteiro
inicio
   escreva("Digite três números: ")
   leia(a, b, c)
   maior <- a
   se b > maior entao
      maior <- b
   fimse
   se c > maior entao
      maior <- c
   fimse
   escreval("Maior: ", maior)
fimalgoritmo

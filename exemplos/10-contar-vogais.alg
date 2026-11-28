algoritmo "ContarVogais"
// Conta quantas vogais existem em uma frase
var
   frase, letra: caractere
   i, vogais: inteiro
inicio
   escreva("Digite uma frase: ")
   leia(frase)
   vogais <- 0
   para i de 1 ate compr(frase) faca
      letra <- minusc(copia(frase, i, 1))
      se (letra = "a") ou (letra = "e") ou (letra = "i") ou (letra = "o") ou (letra = "u") entao
         vogais <- vogais + 1
      fimse
   fimpara
   escreval("Vogais: ", vogais)
fimalgoritmo

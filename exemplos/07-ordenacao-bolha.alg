algoritmo "OrdenacaoBolha"
// Ordena um vetor com o método da bolha (bubble sort)
const
   TAM = 5
var
   v: vetor[1..TAM] de inteiro
   i, j, aux: inteiro
inicio
   para i de 1 ate TAM faca
      leia(v[i])
   fimpara
   para i de 1 ate TAM - 1 faca
      para j de 1 ate TAM - i faca
         se v[j] > v[j + 1] entao
            aux <- v[j]
            v[j] <- v[j + 1]
            v[j + 1] <- aux
         fimse
      fimpara
   fimpara
   para i de 1 ate TAM faca
      escreva(v[i], " ")
   fimpara
   escreval("")
fimalgoritmo

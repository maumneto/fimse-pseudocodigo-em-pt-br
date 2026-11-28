algoritmo "BuscaLinear"
// Procura um valor em um vetor e informa a posição
var
   v: vetor[1..10] de inteiro
   i, procurado, posicao: inteiro
   achou: logico
inicio
   para i de 1 ate 10 faca
      escreva("v[", i, "] = ")
      leia(v[i])
   fimpara
   escreva("Valor procurado: ")
   leia(procurado)
   achou <- falso
   i <- 1
   enquanto (i <= 10) e (nao achou) faca
      se v[i] = procurado entao
         achou <- verdadeiro
         posicao <- i
      fimse
      i <- i + 1
   fimenquanto
   se achou entao
      escreval("Encontrado na posição ", posicao)
   senao
      escreval("Não encontrado")
   fimse
fimalgoritmo

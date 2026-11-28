algoritmo "MediaDaTurma"
// Calcula a média de N notas e informa quem ficou acima dela
var
   notas: vetor[1..50] de real
   n, i: inteiro
   soma, media: real
   aprovado: logico

funcao calcularMedia(total: real; qtd: inteiro): real
inicio
   retorne total / qtd
fimfuncao

inicio
   escreva("Quantos alunos? ")
   leia(n)
   soma <- 0
   para i de 1 ate n faca
      escreva("Nota ", i, ": ")
      leia(notas[i])
      soma <- soma + notas[i]
   fimpara

   media <- calcularMedia(soma, n)
   escreval("Média: ", media:5:2)

   para i de 1 ate n faca
      se notas[i] >= media entao
         escreval("Aluno ", i, " acima da média")
      senao
         escreval("Aluno ", i, " abaixo da média")
      fimse
   fimpara
fimalgoritmo

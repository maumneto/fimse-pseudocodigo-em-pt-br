algoritmo "Media"
// Lê duas notas e mostra a média e a situação do aluno
var
   nota1, nota2, media: real
inicio
   escreva("Primeira nota: ")
   leia(nota1)
   escreva("Segunda nota: ")
   leia(nota2)
   media <- (nota1 + nota2) / 2
   escreval("Média: ", media:5:2)
   se media >= 7 entao
      escreval("Aprovado")
   senao
      escreval("Reprovado")
   fimse
fimalgoritmo

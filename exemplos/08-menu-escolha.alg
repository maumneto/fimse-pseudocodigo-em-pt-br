algoritmo "Calculadora"
// Menu com escolha-caso, repetido até o usuário sair
var
   opcao: inteiro
   a, b: real
inicio
   repita
      escreval("1 - Somar")
      escreval("2 - Subtrair")
      escreval("3 - Multiplicar")
      escreval("0 - Sair")
      leia(opcao)
      escolha opcao
         caso 1, 2, 3
            escreva("Dois números: ")
            leia(a, b)
            se opcao = 1 entao
               escreval(a + b)
            senao
               se opcao = 2 entao
                  escreval(a - b)
               senao
                  escreval(a * b)
               fimse
            fimse
         caso 0
            escreval("Até logo!")
         outrocaso
            escreval("Opção inválida")
      fimescolha
   ate opcao = 0
fimalgoritmo

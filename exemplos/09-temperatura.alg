ALGORITMO "ConversaoDeTemperatura"
// Exemplo escrito todo em MAIÚSCULAS: converte Celsius em Fahrenheit
VAR
   CELSIUS, FAHRENHEIT: REAL
INÍCIO
   ESCREVA("Temperatura em °C: ")
   LEIA(CELSIUS)
   FAHRENHEIT <- CELSIUS * 9 / 5 + 32
   ESCREVAL(CELSIUS:5:1, " °C = ", FAHRENHEIT:5:1, " °F")
   SE FAHRENHEIT > 86 ENTÃO
      ESCREVAL("Está quente!")
   FIMSE
FIMALGORITMO

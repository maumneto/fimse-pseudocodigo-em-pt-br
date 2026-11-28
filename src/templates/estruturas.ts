/**
 * Modelos de estruturas (RF04/RF05). Fonte única para:
 *  - o arquivo estático snippets/pseudocodigo.json (gerado por script);
 *  - os snippets dinâmicos do autocompletar (quando o estilo não é o padrão);
 *  - o comando "Inserir estrutura…" e "Novo algoritmo".
 *
 * No corpo, palavras da linguagem ficam entre ⟨ ⟩ para receberem o estilo
 * configurado (caixa e acentos). ⟨<-⟩ vira o operador de atribuição configurado.
 * O restante segue a sintaxe de snippets do VS Code (${1:...}, $0).
 */
import { ESTILO_PADRAO, Estilo, escreverPalavra } from '../language/keywords';

export interface Estrutura {
  id: string;
  prefixos: string[];
  nome: string;
  descricao: string;
  /** Ícone (codicon) usado no QuickPick. */
  icone: string;
  corpo: string[];
}

export const ESTRUTURAS: readonly Estrutura[] = [
  {
    id: 'algoritmo',
    prefixos: ['algoritmo', 'alg'],
    nome: 'Algoritmo completo',
    descricao: 'Esqueleto com algoritmo, var, inicio e fimalgoritmo',
    icone: 'file-code',
    corpo: [
      '⟨algoritmo⟩ "${1:NomeDoAlgoritmo}"',
      '// ${2:Descrição do algoritmo}',
      '⟨var⟩',
      '\t${3:nome}: ${4|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}',
      '⟨inicio⟩',
      '\t$0',
      '⟨fimalgoritmo⟩',
    ],
  },
  {
    id: 'var',
    prefixos: ['var', 'declarar'],
    nome: 'Declaração de variável',
    descricao: 'nome: tipo',
    icone: 'symbol-variable',
    corpo: ['${1:nome}: ${2|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}'],
  },
  {
    id: 'se',
    prefixos: ['se'],
    nome: 'Se-Então',
    descricao: 'Estrutura condicional simples',
    icone: 'git-compare',
    corpo: ['⟨se⟩ ${1:condicao} ⟨entao⟩', '\t$0', '⟨fimse⟩'],
  },
  {
    id: 'sesenao',
    prefixos: ['sesenao', 'senao'],
    nome: 'Se-Então-Senão',
    descricao: 'Estrutura condicional composta',
    icone: 'git-compare',
    corpo: ['⟨se⟩ ${1:condicao} ⟨entao⟩', '\t${2}', '⟨senao⟩', '\t$0', '⟨fimse⟩'],
  },
  {
    id: 'escolha',
    prefixos: ['escolha', 'caso'],
    nome: 'Escolha-Caso',
    descricao: 'Seleção múltipla com outrocaso',
    icone: 'list-selection',
    corpo: [
      '⟨escolha⟩ ${1:variavel}',
      '\t⟨caso⟩ ${2:1}',
      '\t\t${3}',
      '\t⟨caso⟩ ${4:2}',
      '\t\t${5}',
      '\t⟨outrocaso⟩',
      '\t\t$0',
      '⟨fimescolha⟩',
    ],
  },
  {
    id: 'enquanto',
    prefixos: ['enquanto'],
    nome: 'Enquanto-Faça',
    descricao: 'Repetição com teste no início',
    icone: 'sync',
    corpo: ['⟨enquanto⟩ ${1:condicao} ⟨faca⟩', '\t$0', '⟨fimenquanto⟩'],
  },
  {
    id: 'para',
    prefixos: ['para'],
    nome: 'Para-Faça',
    descricao: 'Repetição com contador',
    icone: 'list-ordered',
    corpo: ['⟨para⟩ ${1:i} ⟨de⟩ ${2:1} ⟨ate⟩ ${3:n} ⟨faca⟩', '\t$0', '⟨fimpara⟩'],
  },
  {
    id: 'parapasso',
    prefixos: ['parapasso'],
    nome: 'Para-Faça com passo',
    descricao: 'Repetição com contador e incremento definido',
    icone: 'list-ordered',
    corpo: ['⟨para⟩ ${1:i} ⟨de⟩ ${2:1} ⟨ate⟩ ${3:n} ⟨passo⟩ ${4:2} ⟨faca⟩', '\t$0', '⟨fimpara⟩'],
  },
  {
    id: 'repita',
    prefixos: ['repita'],
    nome: 'Repita-Até',
    descricao: 'Repetição com teste no fim',
    icone: 'debug-restart',
    corpo: ['⟨repita⟩', '\t$0', '⟨ate⟩ ${1:condicao}'],
  },
  {
    id: 'funcao',
    prefixos: ['funcao'],
    nome: 'Função',
    descricao: 'Função com parâmetros, tipo de retorno e retorne',
    icone: 'symbol-function',
    corpo: [
      '⟨funcao⟩ ${1:nome}(${2:parametro}: ${3|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}): ${4|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}',
      '⟨var⟩',
      '\t${5:resultado}: ${4}',
      '⟨inicio⟩',
      '\t$0',
      '\t⟨retorne⟩ ${5}',
      '⟨fimfuncao⟩',
    ],
  },
  {
    id: 'procedimento',
    prefixos: ['procedimento', 'proc'],
    nome: 'Procedimento',
    descricao: 'Procedimento com parâmetros',
    icone: 'symbol-method',
    corpo: [
      '⟨procedimento⟩ ${1:nome}(${2:parametro}: ${3|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|})',
      '⟨inicio⟩',
      '\t$0',
      '⟨fimprocedimento⟩',
    ],
  },
  {
    id: 'vetor',
    prefixos: ['vetor'],
    nome: 'Declaração de vetor',
    descricao: 'nome: vetor[1..10] de tipo',
    icone: 'symbol-array',
    corpo: ['${1:nome}: ⟨vetor⟩[1..${2:10}] ⟨de⟩ ${3|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}'],
  },
  {
    id: 'matriz',
    prefixos: ['matriz'],
    nome: 'Declaração de matriz',
    descricao: 'nome: vetor[1..L, 1..C] de tipo',
    icone: 'table',
    corpo: ['${1:nome}: ⟨vetor⟩[1..${2:3}, 1..${3:3}] ⟨de⟩ ${4|⟨inteiro⟩,⟨real⟩,⟨caractere⟩,⟨logico⟩|}'],
  },
  {
    id: 'leia',
    prefixos: ['leia'],
    nome: 'Leia',
    descricao: 'Entrada de dados',
    icone: 'arrow-down',
    corpo: ['⟨leia⟩(${1:variavel})'],
  },
  {
    id: 'escreva',
    prefixos: ['escreva'],
    nome: 'Escreva',
    descricao: 'Saída de dados sem quebra de linha',
    icone: 'arrow-up',
    corpo: ['⟨escreva⟩("${1:texto}")'],
  },
  {
    id: 'escreval',
    prefixos: ['escreval'],
    nome: 'Escreval',
    descricao: 'Saída de dados com quebra de linha',
    icone: 'arrow-up',
    corpo: ['⟨escreval⟩("${1:texto}")'],
  },
  {
    id: 'lervetor',
    prefixos: ['lervetor'],
    nome: 'Ler todos os elementos de um vetor',
    descricao: 'Laço para que preenche um vetor com leia',
    icone: 'symbol-array',
    corpo: [
      '⟨para⟩ ${1:i} ⟨de⟩ 1 ⟨ate⟩ ${2:n} ⟨faca⟩',
      '\t⟨escreva⟩("${3:Valor} ", ${1}, ": ")',
      '\t⟨leia⟩(${4:vetor}[${1}])',
      '⟨fimpara⟩',
      '$0',
    ],
  },
  {
    id: 'somavetor',
    prefixos: ['somavetor', 'acumulador'],
    nome: 'Somar os elementos de um vetor',
    descricao: 'Padrão acumulador sobre um vetor',
    icone: 'symbol-operator',
    corpo: [
      '${1:soma} ⟨<-⟩ 0',
      '⟨para⟩ ${2:i} ⟨de⟩ 1 ⟨ate⟩ ${3:n} ⟨faca⟩',
      '\t${1} ⟨<-⟩ ${1} + ${4:vetor}[${2}]',
      '⟨fimpara⟩',
      '$0',
    ],
  },
];

/** Aplica o estilo (caixa, acentos e atribuição) ao corpo de um modelo. */
export function renderizarCorpo(corpo: readonly string[], estilo: Estilo = ESTILO_PADRAO): string[] {
  return corpo.map((linha) =>
    linha.replace(/⟨([^⟩]+)⟩/g, (_, palavra: string) =>
      palavra === '<-' ? estilo.atribuicao : escreverPalavra(palavra, estilo),
    ),
  );
}

export function estiloEhPadrao(estilo: Estilo): boolean {
  return (
    estilo.caixa !== 'maiusculas' && !estilo.acentos && estilo.atribuicao === ESTILO_PADRAO.atribuicao
  );
}

/** Conteúdo do arquivo snippets/pseudocodigo.json (estilo padrão). */
export function gerarArquivoDeSnippets(): Record<string, { prefix: string[]; body: string[]; description: string }> {
  const res: Record<string, { prefix: string[]; body: string[]; description: string }> = {};
  for (const e of ESTRUTURAS) {
    res[e.nome] = { prefix: e.prefixos, body: renderizarCorpo(e.corpo), description: e.descricao };
  }
  return res;
}

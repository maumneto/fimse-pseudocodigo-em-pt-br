/**
 * Vocabulário da linguagem (§2 do documento de requisitos).
 *
 * Todas as listas usam a forma CANÔNICA: minúsculas e sem acento.
 * O reconhecimento é insensível a maiúsculas/minúsculas e a acentos,
 * portanto `SE`, `Se`, `se`, `ENTÃO`, `então` e `entao` são equivalentes.
 */

export type Dialeto = 'visualg' | 'portugol' | 'livre';

export type ClassePalavra =
  | 'estrutura'
  | 'controle'
  | 'subrotina'
  | 'tipo'
  | 'logico'
  | 'aritmetico'
  | 'booleano'
  | 'nativa'
  | 'ident';

/** algoritmo, var, inicio, ... (§2.2 — estrutura e declaração) */
export const PALAVRAS_ESTRUTURA = [
  'algoritmo',
  'var',
  'inicio',
  'fimalgoritmo',
  'const',
  'tipo',
  'registro',
  'fimregistro',
] as const;

/** se, enquanto, para, ... (§2.2 — controle de fluxo) */
export const PALAVRAS_CONTROLE = [
  'se',
  'entao',
  'senao',
  'fimse',
  'escolha',
  'caso',
  'outrocaso',
  'fimescolha',
  'enquanto',
  'faca',
  'fimenquanto',
  'para',
  'de',
  'ate',
  'passo',
  'fimpara',
  'repita',
  'retorne',
  'interrompa',
] as const;

/** funcao, procedimento e seus fechamentos (§2.2 — sub-rotinas) */
export const PALAVRAS_SUBROTINA = ['funcao', 'fimfuncao', 'procedimento', 'fimprocedimento'] as const;

/** §2.3 */
export const TIPOS = ['inteiro', 'real', 'caractere', 'cadeia', 'logico', 'vetor', 'matriz'] as const;

/** §2.4 — operadores lógicos escritos por extenso */
export const OPERADORES_LOGICOS = ['e', 'ou', 'nao', 'xou'] as const;

/** §2.4 — operadores aritméticos escritos por extenso */
export const OPERADORES_ARITMETICOS_PALAVRA = ['mod', 'div'] as const;

/** §2.5 */
export const BOOLEANOS = ['verdadeiro', 'falso'] as const;

/** §2.7 — funções e procedimentos nativos do VisuAlg */
export const NATIVAS_VISUALG = [
  // Entrada/Saída
  'leia',
  'escreva',
  'escreval',
  'limpatela',
  // Matemáticas
  'abs',
  'raizq',
  'quad',
  'exp',
  'log',
  'logn',
  'sen',
  'cos',
  'tan',
  'int',
  'arredonda',
  'aleatorio',
  'pi',
  'rand',
  'randi',
  // Texto
  'compr',
  'copia',
  'maiusc',
  'minusc',
  'pos',
  'asc',
  'carac',
  'numpcarac',
  'caracpnum',
] as const;

/** Nomes alternativos comuns em livros-texto de Portugol. */
export const NATIVAS_PORTUGOL_EXTRAS = ['escrever', 'ler', 'imprima', 'imprimir', 'potencia', 'tamanho'] as const;

/**
 * Grafias acentuadas oficiais. Usadas para:
 *  - gerar a gramática TextMate tolerante a acentos;
 *  - escrever snippets/formatação quando `pseudocodigo.estilo.acentos` = true.
 */
export const FORMAS_ACENTUADAS: Readonly<Record<string, string>> = {
  inicio: 'início',
  entao: 'então',
  senao: 'senão',
  faca: 'faça',
  ate: 'até',
  nao: 'não',
  logico: 'lógico',
  funcao: 'função',
  fimfuncao: 'fimfunção',
};

/** Todas as palavras reservadas (não podem ser usadas como identificador). */
export const PALAVRAS_RESERVADAS = new Set<string>([
  ...PALAVRAS_ESTRUTURA,
  ...PALAVRAS_CONTROLE,
  ...PALAVRAS_SUBROTINA,
  ...TIPOS,
  ...OPERADORES_LOGICOS,
  ...OPERADORES_ARITMETICOS_PALAVRA,
  ...BOOLEANOS,
]);

/** Remove acentos e passa para minúsculas: `ENTÃO` → `entao`. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function nativasDoDialeto(dialeto: Dialeto): ReadonlySet<string> {
  if (dialeto === 'visualg') {
    return new Set(NATIVAS_VISUALG);
  }
  return new Set<string>([...NATIVAS_VISUALG, ...NATIVAS_PORTUGOL_EXTRAS]);
}

const CLASSE_FIXA = new Map<string, ClassePalavra>();
for (const p of PALAVRAS_ESTRUTURA) CLASSE_FIXA.set(p, 'estrutura');
for (const p of PALAVRAS_CONTROLE) CLASSE_FIXA.set(p, 'controle');
for (const p of PALAVRAS_SUBROTINA) CLASSE_FIXA.set(p, 'subrotina');
// `logico` é tipo; `nao` é operador lógico — nenhum conflito entre listas.
for (const p of TIPOS) CLASSE_FIXA.set(p, 'tipo');
for (const p of OPERADORES_LOGICOS) CLASSE_FIXA.set(p, 'logico');
for (const p of OPERADORES_ARITMETICOS_PALAVRA) CLASSE_FIXA.set(p, 'aritmetico');
for (const p of BOOLEANOS) CLASSE_FIXA.set(p, 'booleano');

/** Classifica uma palavra já normalizada. */
export function classificar(norm: string, nativas: ReadonlySet<string>): ClassePalavra {
  return CLASSE_FIXA.get(norm) ?? (nativas.has(norm) ? 'nativa' : 'ident');
}

/** Classes que o formatador/autocompletar tratam como "palavra reservada" (caixa e acentos ajustáveis). */
export function ehPalavraDaLinguagem(classe: ClassePalavra): boolean {
  return classe !== 'ident';
}

export type Caixa = 'minusculas' | 'maiusculas' | 'preservar';

export interface Estilo {
  caixa: Caixa;
  acentos: boolean;
  atribuicao: '<-' | '←' | ':=';
}

export const ESTILO_PADRAO: Estilo = { caixa: 'minusculas', acentos: false, atribuicao: '<-' };

/**
 * Escreve uma palavra canônica conforme o estilo.
 * `modelo` é a grafia original (usada quando caixa = 'preservar').
 */
export function escreverPalavra(canonica: string, estilo: Estilo, modelo?: string): string {
  const base = estilo.acentos ? (FORMAS_ACENTUADAS[canonica] ?? canonica) : canonica;
  switch (estilo.caixa) {
    case 'maiusculas':
      return base.toUpperCase();
    case 'minusculas':
      return base;
    case 'preservar':
      return aplicarCaixaDe(modelo ?? canonica, base);
  }
}

/** Copia o padrão de caixa de `modelo` (TUDO MAIÚSCULO, tudo minúsculo ou Capitalizado). */
export function aplicarCaixaDe(modelo: string, alvo: string): string {
  const letras = modelo.replace(/[^\p{L}]/gu, '');
  if (letras.length === 0) return alvo;
  if (letras === letras.toUpperCase() && letras !== letras.toLowerCase()) return alvo.toUpperCase();
  if (letras === letras.toLowerCase()) return alvo.toLowerCase();
  const primeira = letras[0];
  const resto = letras.slice(1);
  if (primeira === primeira.toUpperCase() && resto === resto.toLowerCase()) {
    return alvo.charAt(0).toUpperCase() + alvo.slice(1).toLowerCase();
  }
  // Caixa mista (ex.: FimSe): mantém o original se ele já é a palavra pedida, senão minúsculas.
  return normalizar(modelo) === normalizar(alvo) && modelo.length === alvo.length ? modelo : alvo.toLowerCase();
}

/** Acesso aos textos de documentação (src/docs/referencia.json), editáveis por professores. */
import dados from './referencia.json';
import { FORMAS_ACENTUADAS } from '../language/keywords';

export interface EntradaReferencia {
  descricao: string;
  sintaxe: string;
  exemplo: string;
}

type Bruto = Partial<EntradaReferencia> & { ver?: string };

const tabela = dados as Record<string, Bruto>;

/** Busca a documentação pela forma canônica, seguindo os apelidos ("ver"). */
export function referencia(canonica: string): (EntradaReferencia & { chave: string }) | undefined {
  let chave = canonica;
  for (let i = 0; i < 3; i++) {
    const e = tabela[chave];
    if (!e) return undefined;
    if (e.ver) {
      chave = e.ver;
      continue;
    }
    return { chave, descricao: e.descricao ?? '', sintaxe: e.sintaxe ?? '', exemplo: e.exemplo ?? '' };
  }
  return undefined;
}

export function rotuloDaPalavra(canonica: string): string {
  const ac = FORMAS_ACENTUADAS[canonica];
  return ac && ac !== canonica ? `${canonica} / ${ac}` : canonica;
}

export function chavesDocumentadas(): string[] {
  return Object.keys(tabela);
}

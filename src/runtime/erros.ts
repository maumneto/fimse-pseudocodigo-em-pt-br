/** Erros de execução (RF21). */

export type CodigoExecucao =
  | 'EXE01'
  | 'EXE02'
  | 'EXE03'
  | 'EXE04'
  | 'EXE05'
  | 'EXE06'
  | 'EXE07'
  | 'EXE08'
  | 'EXE09'
  | 'EXE10'
  | 'EXE11'
  | 'EXE12';

export class ErroExecucao extends Error {
  constructor(
    readonly codigo: CodigoExecucao,
    mensagem: string,
    /** Linha (base 0); preenchida pelo interpretador quando a função que falhou não sabe a linha. */
    public linha?: number,
  ) {
    super(mensagem);
  }
}

export const erro = (codigo: CodigoExecucao, mensagem: string, linha?: number): never => {
  throw new ErroExecucao(codigo, mensagem, linha);
};

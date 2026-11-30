/**
 * Edição da linha digitada durante um `leia` (RF18): digitar, apagar, mover o
 * cursor, colar e confirmar com Enter. Função pura (sem API do VS Code):
 * recebe os dados que o terminal mandou e devolve o eco (sequências ANSI) e,
 * quando o aluno aperta Enter, a linha completa.
 */

export interface ResultadoEdicao {
  /** Texto a escrever no terminal para mostrar a edição. */
  eco: string;
  /** Linha confirmada com Enter (se houve). */
  linha?: string;
  /** Dados recebidos depois do Enter (ex.: colar várias linhas), para a próxima leitura. */
  resto: string;
  /** Ctrl+C foi pressionado. */
  interromper: boolean;
}

const ESQUERDA = (n: number) => (n > 0 ? `\x1b[${n}D` : '');

export class EditorDeLinha {
  private chars: string[] = [];
  private cursor = 0;

  get texto(): string {
    return this.chars.join('');
  }

  reiniciar(): void {
    this.chars = [];
    this.cursor = 0;
  }

  processar(dados: string): ResultadoEdicao {
    let eco = '';
    const cps = Array.from(dados);
    for (let i = 0; i < cps.length; i++) {
      const c = cps[i];
      if (c === '\x03') return { eco, resto: '', interromper: true };

      if (c === '\r' || c === '\n') {
        // \r\n conta como um só Enter
        if (c === '\r' && cps[i + 1] === '\n') i++;
        eco += '\r\n';
        const linha = this.texto;
        this.reiniciar();
        return { eco, linha, resto: cps.slice(i + 1).join(''), interromper: false };
      }

      if (c === '\x7f' || c === '\b') {
        if (this.cursor > 0) {
          this.chars.splice(this.cursor - 1, 1);
          this.cursor--;
          const resto = this.chars.slice(this.cursor).join('');
          eco += '\b' + resto + ' ' + ESQUERDA(resto.length + 1);
        }
        continue;
      }

      if (c === '\x1b') {
        // Sequências de escape: ESC [ ... letra   ou   ESC O letra
        let j = i + 1;
        if (cps[j] === '[' || cps[j] === 'O') {
          j++;
          while (j < cps.length && !/[A-Za-z~]/.test(cps[j])) j++;
        }
        const seq = cps.slice(i, j + 1).join('');
        i = j;
        eco += this.tecla(seq);
        continue;
      }

      if (c < ' ' && c !== '\t') continue; // outros caracteres de controle

      this.chars.splice(this.cursor, 0, c);
      this.cursor++;
      const resto = this.chars.slice(this.cursor).join('');
      eco += c + resto + ESQUERDA(resto.length);
    }
    return { eco, resto: '', interromper: false };
  }

  private tecla(seq: string): string {
    switch (seq) {
      case '\x1b[D':
      case '\x1bOD':
        if (this.cursor > 0) {
          this.cursor--;
          return '\x1b[D';
        }
        return '';
      case '\x1b[C':
      case '\x1bOC':
        if (this.cursor < this.chars.length) {
          this.cursor++;
          return '\x1b[C';
        }
        return '';
      case '\x1b[H':
      case '\x1bOH':
      case '\x1b[1~': {
        const n = this.cursor;
        this.cursor = 0;
        return ESQUERDA(n);
      }
      case '\x1b[F':
      case '\x1bOF':
      case '\x1b[4~': {
        const n = this.chars.length - this.cursor;
        this.cursor = this.chars.length;
        return n > 0 ? `\x1b[${n}C` : '';
      }
      case '\x1b[3~': {
        if (this.cursor >= this.chars.length) return '';
        this.chars.splice(this.cursor, 1);
        const resto = this.chars.slice(this.cursor).join('');
        return resto + ' ' + ESQUERDA(resto.length + 1);
      }
      default:
        return ''; // setas para cima/baixo e outras teclas: ignoradas
    }
  }
}

/**
 * CSV (RFC 4180): escrita e leitura no mesmo arquivo, para o par ficar junto.
 *
 * Separado do export e do import porque é puro - sem banco, sem arquivo, sem React Native - e por
 * isso testável em Node (`scripts/conferir-csv.mjs`). O que a escrita produz, a leitura tem que
 * devolver igual: é o que torna o backup confiável.
 */

/** O texto não é um CSV legível (aspas sem fechar). A tela traduz isto para a pessoa. */
export class CsvMalformado extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "CsvMalformado";
  }
}

/**
 * Um valor do banco vira uma célula de CSV.
 *
 * Aspas duplicadas e o campo inteiro entre aspas quando há vírgula, aspas ou quebra de linha - a
 * regra do RFC 4180. Sem isso, uma observação com vírgula ("tomar em jejum, com água") desloca
 * todas as colunas seguintes daquela linha, e a planilha abre torta sem dizer por quê.
 */
export function celulaCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  const texto = String(valor);
  if (!/[",\n\r]/.test(texto)) return texto;
  return `"${texto.replaceAll('"', '""')}"`;
}

/** As linhas de uma tabela viram um CSV com cabeçalho. Vazia, vira só um aviso legível. */
export function tabelaParaCsv(linhas: Record<string, unknown>[]): string {
  if (linhas.length === 0) return "(sem registros)\n";

  /**
   * As colunas saem da **união** das chaves, e não da primeira linha.
   *
   * O SQLite devolve as colunas da tabela, então na prática todas as linhas têm as mesmas chaves -
   * mas se uma migração deixar uma coluna nova só nos registros recentes, ler apenas a primeira
   * linha silenciaria esse campo no arquivo inteiro.
   */
  const colunas = [...new Set(linhas.flatMap((linha) => Object.keys(linha)))];

  const cabecalho = colunas.map(celulaCsv).join(",");
  const corpo = linhas.map((linha) => colunas.map((c) => celulaCsv(linha[c])).join(","));

  // CRLF: é o que o Excel espera, e o LibreOffice aceita os dois.
  return [cabecalho, ...corpo].join("\r\n") + "\r\n";
}

/**
 * CSV (RFC 4180) → linhas de células.
 *
 * É o par de `celulaCsv`, em `exportar-dados.ts`: aspas duplicadas dentro de campo entre aspas,
 * vírgula e quebra de linha dentro do campo, CRLF ou LF entre linhas. Escrito à mão porque o
 * formato é pequeno, e porque uma dependência a mais para ler um arquivo que o próprio app gera não
 * se paga.
 */
export function lerCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let entreAspas = false;
  // Distingue "linha vazia" de "linha com uma célula vazia", que o parser precisa devolver.
  let linhaTemConteudo = false;

  for (let i = 0; i < texto.length; i += 1) {
    const caractere = texto[i];

    if (entreAspas) {
      if (caractere === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i += 1;
        } else {
          entreAspas = false;
        }
      } else {
        campo += caractere;
      }
      continue;
    }

    if (caractere === '"') {
      entreAspas = true;
      linhaTemConteudo = true;
    } else if (caractere === ",") {
      linha.push(campo);
      campo = "";
      linhaTemConteudo = true;
    } else if (caractere === "\n" || caractere === "\r") {
      if (caractere === "\r" && texto[i + 1] === "\n") i += 1;
      if (linhaTemConteudo || campo.length > 0) {
        linha.push(campo);
        linhas.push(linha);
      }
      linha = [];
      campo = "";
      linhaTemConteudo = false;
    } else {
      campo += caractere;
      linhaTemConteudo = true;
    }
  }

  if (entreAspas) {
    throw new CsvMalformado("Aspas sem fechar: o arquivo está cortado ou corrompido.");
  }
  if (linhaTemConteudo || campo.length > 0) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas;
}


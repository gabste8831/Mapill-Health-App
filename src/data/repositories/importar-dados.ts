import { File } from "expo-file-system";
import { unzipSync } from "fflate";
import { Platform } from "react-native";

import { escreverEmTransacao, getDatabase } from "../local/database";
import { lerCsv, CsvMalformado } from "@/shared/csv";
import { nomeDoArquivo, TABELAS_EXPORTAVEIS } from "./exportar-dados";

/**
 * A ordem em que as tabelas entram, pai antes de filho.
 *
 * O SQLite do app não impõe as chaves estrangeiras, mas inserir na ordem das dependências mantém o
 * banco coerente em qualquer instante - inclusive se o processo for morto no meio de uma
 * importação (o que a transação abaixo já cobre, mas a ordem não custa nada).
 */
const ORDEM_DE_IMPORTACAO = [
  "patient_profiles",
  "consent_records",
  "medications",
  "appointments",
  "prescriptions",
  "inventory_items",
  "dose_schedules",
  "inventory_adjustments",
  "intake_logs",
] as const;

/**
 * Colunas cujo conteúdo é um caminho de arquivo **neste aparelho**. Um caminho do aparelho antigo
 * não abre no novo (o pacote exportado leva só o caminho, nunca a imagem), então ele só é mantido
 * quando o arquivo existe de verdade - o que vale para quem reimporta no mesmo aparelho.
 */
const COLUNAS_DE_ARQUIVO_LOCAL: Record<string, { coluna: string; dependentes: string[] }[]> = {
  patient_profiles: [{ coluna: "photo_uri", dependentes: [] }],
  medications: [{ coluna: "photo_uri", dependentes: [] }],
  prescriptions: [{ coluna: "attachment_uri", dependentes: ["attachment_kind"] }],
};

export type ResultadoDaImportacao = {
  /** Registros gravados (novos, ou mais recentes que os que já estavam aqui). */
  importados: number;
  /** Registros que já existiam aqui com a mesma data ou mais novos, e por isso ficaram como estão. */
  mantidos: number;
};

/** Erro de um arquivo que não é um backup utilizável - a mensagem é escrita para a pessoa ler. */
export class ArquivoDeBackupInvalido extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ArquivoDeBackupInvalido";
  }
}

type InfoDaColuna = {
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
};

/** Valor de célula → valor do SQLite, de acordo com o que a coluna aceita. `undefined` = omitir. */
function converterCelula(
  celula: string,
  coluna: InfoDaColuna,
  tabela: string,
  numeroDaLinha: number,
): string | number | null | undefined {
  const tipo = coluna.type.toUpperCase();
  const ehNumero = tipo.includes("INT") || tipo.includes("REAL") || tipo.includes("NUM");

  if (celula === "") {
    // O export escreve `null` como célula vazia. **Ausência é `null`, nunca `""`**: o repositório de
    // cada entidade faz essa conversão na leitura (ver `PatientProfileRepository.toRow`).
    if (coluna.notnull === 0) return null;
    // NOT NULL com default: omitir deixa o banco aplicar o dele, em vez de adivinhar um aqui.
    if (coluna.dflt_value !== null) return undefined;
    // NOT NULL sem default: texto vazio é um valor legítimo (`full_name` de ficha incompleta).
    if (!ehNumero) return "";
    throw new ArquivoDeBackupInvalido(
      `A planilha "${tabela}" tem um valor faltando em "${coluna.name}" (linha ${numeroDaLinha}).`,
    );
  }

  if (!ehNumero) return celula;

  const numero = Number(celula);
  if (!Number.isFinite(numero)) {
    throw new ArquivoDeBackupInvalido(
      `A planilha "${tabela}" tem um valor inválido em "${coluna.name}" (linha ${numeroDaLinha}).`,
    );
  }
  return numero;
}

/**
 * Anula o caminho de foto ou anexo que não existe neste aparelho.
 *
 * Sem isto o app restaurado acreditaria ter uma foto e mostraria um quadro quebrado. As fotos e a
 * receita **não viajam no backup** - o LEIA-ME do pacote já avisa -, então é esperado que sumam.
 */
function limparArquivosInexistentes(tabela: string, linha: Record<string, string | number | null>) {
  for (const { coluna, dependentes } of COLUNAS_DE_ARQUIVO_LOCAL[tabela] ?? []) {
    const caminho = linha[coluna];
    if (typeof caminho !== "string" || caminho.length === 0) continue;

    let existe = false;
    try {
      existe = new File(caminho).exists;
    } catch {
      // Caminho malformado (de outro sistema de arquivos) também não abre.
    }
    if (existe) continue;

    linha[coluna] = null;
    for (const dependente of dependentes) {
      if (dependente in linha) linha[dependente] = null;
    }
  }
}

type LinhaPreparada = Record<string, string | number | null>;
type TabelaPreparada = { tabela: string; linhas: LinhaPreparada[] };

/**
 * Lê e valida **tudo** antes de tocar no banco. Qualquer problema aborta aqui, com o banco intacto:
 * importar metade de um backup deixaria tratamento sem medicamento e dose sem tratamento.
 */
async function prepararTabelas(arquivos: Record<string, Uint8Array>): Promise<TabelaPreparada[]> {
  const database = getDatabase();
  const decodificador = new TextDecoder("utf-8");
  const preparadas: TabelaPreparada[] = [];

  const nomesPorTabela = new Map(
    TABELAS_EXPORTAVEIS.map(({ tabela, rotulo }) => [tabela, nomeDoArquivo(rotulo)] as const),
  );

  for (const tabela of ORDEM_DE_IMPORTACAO) {
    const nome = nomesPorTabela.get(tabela);
    const bytes = nome === undefined ? undefined : arquivos[nome];
    if (bytes === undefined) continue;

    // O BOM que o export coloca para o Excel não pode virar parte do nome da primeira coluna.
    const texto = decodificador.decode(bytes).replace(/^﻿/, "");
    let celulas: string[][];
    try {
      celulas = lerCsv(texto);
    } catch (cause) {
      if (!(cause instanceof CsvMalformado)) throw cause;
      throw new ArquivoDeBackupInvalido(`A planilha "${nome}" está cortada ou corrompida.`);
    }
    // Tabela sem registros sai do export só com o aviso "(sem registros)".
    if (celulas.length < 2) continue;

    const [cabecalho, ...corpo] = celulas;
    const informacoes = await database.getAllAsync<InfoDaColuna>(`PRAGMA table_info(${tabela})`);
    const porNome = new Map(informacoes.map((coluna) => [coluna.name, coluna] as const));

    if (!cabecalho.includes("id") || !cabecalho.includes("updated_at")) {
      throw new ArquivoDeBackupInvalido(
        `A planilha "${nome}" não tem as colunas "id" e "updated_at". Este arquivo não é um backup do Mapill.`,
      );
    }

    // Colunas que o banco deste app conhece. As outras (de uma versão mais nova ou mais antiga do
    // app) são ignoradas, e não derrubam a importação.
    const colunasConhecidas = cabecalho
      .map((nomeDaColuna, indice) => ({ nomeDaColuna, indice, info: porNome.get(nomeDaColuna) }))
      // `synced_at` é carimbo local: o de outro aparelho não diz nada sobre este.
      .filter((c) => c.info !== undefined && c.nomeDaColuna !== "synced_at");

    const linhas: LinhaPreparada[] = [];
    corpo.forEach((celulasDaLinha, posicao) => {
      // +2: a linha 1 é o cabeçalho, e a pessoa conta a partir de 1.
      const numeroDaLinha = posicao + 2;
      if (celulasDaLinha.length !== cabecalho.length) {
        throw new ArquivoDeBackupInvalido(
          `A planilha "${nome}" tem a linha ${numeroDaLinha} incompleta.`,
        );
      }

      const linha: LinhaPreparada = {};
      for (const { nomeDaColuna, indice, info } of colunasConhecidas) {
        const valor = converterCelula(celulasDaLinha[indice], info!, tabela, numeroDaLinha);
        if (valor !== undefined) linha[nomeDaColuna] = valor;
      }
      if (typeof linha.id !== "string" || typeof linha.updated_at !== "string") {
        throw new ArquivoDeBackupInvalido(
          `A planilha "${nome}" tem a linha ${numeroDaLinha} sem identificador ou sem data.`,
        );
      }

      limparArquivosInexistentes(tabela, linha);
      // Marcada como nunca enviada: não há nuvem, mas o carimbo é só de controle local.
      linha.synced_at = null;
      linhas.push(linha);
    });

    preparadas.push({ tabela, linhas });
  }

  return preparadas;
}

/**
 * Restaura um backup gerado por `exportarDados`: o `.zip` com uma planilha CSV por tabela, ou uma
 * dessas planilhas solta (o nome do arquivo diz de qual tabela ela é).
 *
 * **Junta, e não substitui.** Cada registro entra pelo `id`; se já existe um com o mesmo `id`, vence
 * o de `updated_at` mais recente - a mesma regra Last-Write-Wins que o app sempre usou (§2.9.3), e
 * que torna a importação **idempotente**: importar o mesmo arquivo duas vezes não duplica nada, e
 * importar um backup antigo por cima de dados novos não desfaz o que foi editado depois. Quem quer
 * substituir tudo usa "Apagar tudo" antes - o que é o caminho natural num aparelho novo, onde o
 * banco já está vazio.
 *
 * **Tudo ou nada.** A leitura e a validação do arquivo inteiro vêm antes da primeira escrita, e as
 * escritas vão numa transação só.
 *
 * Registros apagados (`deleted_at` preenchido) também voltam, como foram exportados: a linha
 * apagada é a que impede um registro velho de ressuscitar quando dois backups se encontram.
 *
 * As fotos e a receita anexada **não** estão no pacote, então os caminhos delas são descartados.
 */
export async function importarDados(
  bytes: Uint8Array,
  nomeDoArquivoEscolhido = "",
): Promise<ResultadoDaImportacao> {
  if (Platform.OS === "web") {
    throw new ArquivoDeBackupInvalido("A importação está disponível apenas no aplicativo.");
  }

  let arquivos: Record<string, Uint8Array>;
  if (nomeDoArquivoEscolhido.toLowerCase().endsWith(".csv")) {
    // Uma planilha solta, de quem abriu o pacote e guardou só ela: entra pelo nome, como se viesse
    // de dentro do zip.
    arquivos = { [nomeDoArquivoEscolhido]: bytes };
  } else {
    try {
      arquivos = unzipSync(bytes);
    } catch {
      throw new ArquivoDeBackupInvalido(
        "Não foi possível abrir este arquivo. Escolha o .zip (ou uma das planilhas .csv) que o Mapill gerou em “Baixar uma cópia dos meus dados”.",
      );
    }
  }

  // Nomes dentro do zip podem vir com pasta na frente, dependendo de quem o recompactou.
  const planos: Record<string, Uint8Array> = {};
  for (const [caminho, conteudo] of Object.entries(arquivos)) {
    planos[caminho.split("/").pop() ?? caminho] = conteudo;
  }

  const tabelas = await prepararTabelas(planos);
  if (tabelas.length === 0) {
    throw new ArquivoDeBackupInvalido(
      "Este arquivo não parece ser um backup do Mapill, ou não tem nenhum registro.",
    );
  }

  let importados = 0;
  let mantidos = 0;

  await escreverEmTransacao(async (database) => {
    for (const { tabela, linhas } of tabelas) {
      for (const linha of linhas) {
        const local = await database.getFirstAsync<{ updated_at: string }>(
          `SELECT updated_at FROM ${tabela} WHERE id = ?`,
          [linha.id as string],
        );
        // Local igual ou mais novo vence; o empate fica com o local porque só acontece quando os
        // dois lados já têm a mesma coisa.
        if (local !== null && local.updated_at >= (linha.updated_at as string)) {
          mantidos += 1;
          continue;
        }

        const colunas = Object.keys(linha);
        const atribuicoes = colunas
          .filter((coluna) => coluna !== "id")
          .map((coluna) => `${coluna} = excluded.${coluna}`)
          .join(", ");

        await database.runAsync(
          `INSERT INTO ${tabela} (${colunas.join(", ")})
           VALUES (${colunas.map(() => "?").join(", ")})
           ON CONFLICT(id) DO UPDATE SET ${atribuicoes}`,
          colunas.map((coluna) => linha[coluna]),
        );
        importados += 1;
      }
    }
  });

  /**
   * O agendamento vive no sistema operacional, e o Android do aparelho novo não conhece os alarmes
   * do antigo: sem isto o app restaurado mostraria os remédios e não tocaria nenhum.
   *
   * `catch`: os dados já estão gravados, e é isso que a importação promete. Um erro do agendador
   * não pode fazer a pessoa achar que a restauração falhou - o reagendamento também roda a cada
   * abertura do app.
   *
   * `import` dinâmico pelo mesmo motivo do `LocalDataRepository`: o módulo de avisos carrega o
   * Notifee, que só existe no aparelho.
   */
  if (importados > 0) {
    try {
      const { reagendarTodosOsAvisos } = await import("@/notifications/reagendar-avisos");
      await reagendarTodosOsAvisos();
    } catch (cause) {
      console.error("Backup importado, mas não foi possível reagendar os avisos:", cause);
    }
  }

  return { importados, mantidos };
}

/** Lê o arquivo escolhido pela pessoa e o importa. */
export async function importarArquivo(uri: string, nome: string): Promise<ResultadoDaImportacao> {
  const bytes = new Uint8Array(await new File(uri).arrayBuffer());
  return importarDados(bytes, nome);
}

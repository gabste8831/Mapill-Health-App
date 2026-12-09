import * as DocumentPicker from "expo-document-picker";

import { importarArquivo, type ResultadoDaImportacao } from "@/data/repositories/importar-dados";

export type EscolhaDeBackup =
  | { status: "cancelado" }
  | { status: "importado"; resultado: ResultadoDaImportacao };

/**
 * Abre o seletor de arquivos e importa o backup escolhido.
 *
 * **Qualquer tipo de arquivo**, e não só `application/zip`: cada gerenciador de arquivos do Android
 * rotula o `.zip` de um jeito (`application/zip`, `application/x-zip-compressed`,
 * `application/octet-stream`), e um filtro estrito escondia o backup justamente de quem o recebeu
 * por WhatsApp ou e-mail. Quem decide se o arquivo serve é `importarDados`, que o valida inteiro.
 *
 * Lança `ArquivoDeBackupInvalido` (mensagem já escrita para a pessoa) quando o arquivo não é um
 * backup do Mapill; quem chama mostra o texto.
 */
export async function escolherEImportarBackup(): Promise<EscolhaDeBackup> {
  const escolha = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    // Cópia local garantida: sem isto o arquivo pode vir de um provedor de nuvem sem URI legível.
    copyToCacheDirectory: true,
    multiple: false,
  });
  const arquivo = escolha.canceled ? undefined : escolha.assets[0];
  if (arquivo === undefined) return { status: "cancelado" };

  return { status: "importado", resultado: await importarArquivo(arquivo.uri, arquivo.name) };
}

/** A frase que diz à pessoa o que a importação fez, no tom de um recibo. */
export function resumoDaImportacao({ importados, mantidos }: ResultadoDaImportacao): string {
  if (importados === 0) {
    return `Nada novo para trazer: os ${mantidos} registro(s) do arquivo já estavam neste aparelho.`;
  }
  const mantidosTexto =
    mantidos > 0 ? ` ${mantidos} já estavam aqui, com a mesma data ou mais recentes, e ficaram como estão.` : "";
  return `${importados} registro(s) importado(s).${mantidosTexto} As fotos e a receita anexada não vão no backup, então precisam ser adicionadas de novo.`;
}

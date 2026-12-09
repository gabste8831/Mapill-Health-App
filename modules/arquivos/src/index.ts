import { NativeModule, requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

type ModuloDeArquivos = NativeModule & {
  salvarEmDownloads(uri: string, nome: string, tipo: string): Promise<boolean>;
};

/** Opcional: no web, no iOS e no Expo Go o módulo não existe, e importar não pode derrubar o app. */
const modulo = requireOptionalNativeModule<ModuloDeArquivos>("Arquivos");

/** Gravar em Downloads sem permissão só existe a partir do Android 10 (API 29). */
export const podeSalvarEmDownloads =
  Platform.OS === "android" && Number(Platform.Version) >= 29 && modulo !== null;

/** Copia um arquivo do app para a pasta Downloads. `false` quando não foi possível. */
export async function salvarEmDownloads(uri: string, nome: string, tipo: string): Promise<boolean> {
  if (!podeSalvarEmDownloads || modulo === null) return false;
  return modulo.salvarEmDownloads(uri, nome, tipo).catch(() => false);
}

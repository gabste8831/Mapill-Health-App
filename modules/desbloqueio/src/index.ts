import { NativeModule, requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

type ModuloDeDesbloqueio = NativeModule & {
  estaBloqueado(): Promise<boolean>;
  telaLigada(): Promise<boolean | null>;
  telaDoAlarmeNaFrente(): Promise<boolean | null>;
  pedirDesbloqueio(): Promise<boolean>;
  fecharTelaDoAlarme(): Promise<boolean>;
  podeSobreporApps(): Promise<boolean | null>;
  inicioAutomaticoLigado(): Promise<boolean | null>;
  abrirTelaDoApp(acao: string): Promise<boolean>;
};

/**
 * `requireOptional…` e não `requireNativeModule`: no Expo Go e no web o módulo não existe, e a
 * versão estrita derrubaria o app na importação - antes de qualquer tela poder tratar a ausência.
 */
const modulo = requireOptionalNativeModule<ModuloDeDesbloqueio>("Desbloqueio");

/**
 * Se a tela de bloqueio está na frente agora - `null` quando não há como perguntar.
 *
 * **Os três estados importam, e reduzi-los a dois já custou caro.** `false` significa "o aparelho
 * está destravado"; `null` significa "não sei" - build sem o módulo nativo, Expo Go, web. Quem
 * chama decide o que fazer com a dúvida, e a resposta costuma ser diferente da do `false`.
 *
 * O caso concreto: a tela cheia do alarme só sobe com o aparelho bloqueado. Tratar "não sei" como
 * "destravado" faria ela parar de subir em toda build que ainda não tem o módulo - o alarme
 * deixaria de aparecer justamente onde ele mais importa, por causa de uma pergunta sem resposta.
 */
export async function estaBloqueado(): Promise<boolean | null> {
  if (Platform.OS !== "android" || modulo === null) return null;
  return modulo.estaBloqueado().catch(() => null);
}

/** Se a tela do aparelho está acesa - `null` quando não há como perguntar. */
export async function telaLigada(): Promise<boolean | null> {
  if (Platform.OS !== "android" || modulo === null) return null;
  return modulo.telaLigada().catch(() => null);
}

/**
 * Se a Activity do alarme é a que está na frente - `null` quando não há Activity do alarme viva ou
 * não há como perguntar.
 *
 * Existe porque o `AppState` não responde isto: a `MainActivity` e a do alarme dividem o mesmo
 * React, e `active` pode ser qualquer uma das duas.
 */
export async function telaDoAlarmeNaFrente(): Promise<boolean | null> {
  if (Platform.OS !== "android" || modulo === null) return null;
  return modulo.telaDoAlarmeNaFrente().catch(() => null);
}

/** Se o app pode abrir janelas sobre outros - `null` quando não há como perguntar. */
export async function podeSobreporApps(): Promise<boolean | null> {
  if (Platform.OS !== "android" || modulo === null) return null;
  return modulo.podeSobreporApps().catch(() => null);
}

/** Se o início automático está ligado - `null` fora da Xiaomi ou quando a leitura falha. */
export async function inicioAutomaticoLigado(): Promise<boolean | null> {
  if (Platform.OS !== "android" || modulo === null) return null;
  return modulo.inicioAutomaticoLigado().catch(() => null);
}

/** Abre uma tela do sistema já na página do Mapill. `false` quando ela não existe neste aparelho. */
export async function abrirTelaDoApp(acao: string): Promise<boolean> {
  if (Platform.OS !== "android" || modulo === null) return false;
  return modulo.abrirTelaDoApp(acao).catch(() => false);
}

/**
 * Pede o desbloqueio e diz se ele aconteceu. `false` quando a pessoa desiste.
 *
 * **Sem o módulo nativo, responde `true`** - Expo Go, web, e toda build anterior a 14/09. Não é
 * "deixar passar": é que ali não existe nem o pedido nem a tela cheia sobre o bloqueio que o
 * justifica, e recusar tornaria o botão de abrir o app inerte em toda build sem o módulo, sem nada
 * na tela explicando por quê.
 *
 * Quem chama trata a dúvida do `estaBloqueado` (o `null`) pedindo assim mesmo - e é lá, na soma das
 * duas respostas, que a decisão de segurança acontece.
 */
export async function pedirDesbloqueio(): Promise<boolean> {
  if (Platform.OS !== "android" || modulo === null) return true;
  return modulo.pedirDesbloqueio().catch(() => false);
}

/**
 * **Não há como reimpor o bloqueio**, e esta nota existe para quem vier procurar a função.
 *
 * Tentado em 15/09 com `finishAndRemoveTask`, e não resolve: o Android **já dispensou o keyguard**
 * quando a Activity do alarme sobe com `showWhenLocked` e `turnScreenOn`, e remover a task depois
 * não desfaz isso. Não existe API de re-bloqueio para app nenhum.
 *
 * A saída foi arquitetural: a `AlarmeActivity`, com o `showWhenLocked` nela e não na
 * `MainActivity`. Ver `.claude/skills/mapill-dev/references/alarm.md`.
 */

/**
 * Fecha a Activity do alarme e a tira dos recentes - **sem matar o processo**.
 *
 * `BackHandler.exitApp()` fazia isso antes, e deixou de servir quando a tela ganhou Activity
 * própria (16/09): ele encerra o processo inteiro, levando junto o app que pode estar aberto atrás
 * e o serviço que toca o som.
 *
 * **`false` quando não há módulo nativo** - Expo Go, web, build antiga. Quem chama cai no
 * `BackHandler.exitApp()`, que é o comportamento de antes: pior, mas melhor que uma tela de alarme
 * que não fecha.
 */
export async function fecharTelaDoAlarme(): Promise<boolean> {
  if (Platform.OS !== "android" || modulo === null) return false;
  return modulo.fecharTelaDoAlarme().catch(() => false);
}

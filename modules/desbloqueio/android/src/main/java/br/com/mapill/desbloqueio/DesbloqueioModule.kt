package br.com.mapill.desbloqueio

import android.app.Activity
import android.app.AppOpsManager
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Pede o desbloqueio antes de a tela azul deixar alguém entrar no app.
 *
 * ## Por que existe
 *
 * O `showWhenLocked` vale para a **MainActivity**, e o `index.js` monta a tela do alarme e o app
 * inteiro no mesmo processo. A permissão de aparecer sobre o bloqueio, então, é do app todo: sair
 * da tela azul para dentro do app revelava medicamentos, histórico e ficha de saúde sem que
 * ninguém digitasse a senha.
 *
 * Nem o Expo 57 nem o Notifee expõem o keyguard, então o pedido precisa ser feito daqui.
 *
 * ## O que ele não faz
 *
 * Não desbloqueia nada por conta própria - só **pede**, e quem decide é o sistema, com a senha ou a
 * biometria que a pessoa já configurou. Num aparelho sem bloqueio o Android dispensa na hora, que é
 * o certo: não há segredo a proteger onde a pessoa optou por não ter um.
 */
class DesbloqueioModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Desbloqueio")

    /**
     * `true` quando a tela de bloqueio está na frente agora.
     *
     * Serve para a tela do alarme não pedir autenticação a quem já está com o aparelho aberto -
     * pedir ali seria atrito sem ganho, já que a pessoa acabou de passar pelo bloqueio.
     */
    AsyncFunction("estaBloqueado") {
      return@AsyncFunction keyguardManager()?.isKeyguardLocked ?: false
    }

    // Tela apagada sem bloqueio (Smart Lock, aparelho sem senha) também não é alguém saindo do alarme.
    AsyncFunction("telaLigada") {
      val energia =
        appContext.reactContext?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      return@AsyncFunction energia?.isInteractive
    }

    /** Se o app pode abrir janelas sobre outros. Nenhuma biblioteca do projeto expõe esta leitura. */
    AsyncFunction("podeSobreporApps") {
      val contexto = appContext.reactContext ?: return@AsyncFunction null
      return@AsyncFunction Settings.canDrawOverlays(contexto)
    }

    /**
     * Se o início automático da Xiaomi está ligado - `null` em outro fabricante ou se não deu para ler.
     *
     * Não existe API pública para isto: a MIUI e o HyperOS guardam a chave como uma operação própria
     * do `AppOpsManager`, e só por reflexão se chega ao método que aceita o código numérico. Se a
     * Xiaomi mudar isso, a resposta vira `null` e a tela volta a pedir que a pessoa confira.
     */
    AsyncFunction("inicioAutomaticoLigado") {
      if (!Build.MANUFACTURER.equals("xiaomi", ignoreCase = true)) return@AsyncFunction null
      val contexto = appContext.reactContext ?: return@AsyncFunction null
      return@AsyncFunction try {
        val gerente = contexto.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val metodo =
          AppOpsManager::class.java.getMethod(
            "checkOpNoThrow",
            Int::class.javaPrimitiveType,
            Int::class.javaPrimitiveType,
            String::class.java,
          )
        val modo =
          metodo.invoke(gerente, OP_INICIO_AUTOMATICO, Process.myUid(), contexto.packageName) as Int
        modo == AppOpsManager.MODE_ALLOWED
      } catch (_: Throwable) {
        null
      }
    }

    /**
     * Abre uma tela do sistema já na página do Mapill, e responde se ela existia.
     *
     * O `Linking.sendIntent` não leva o `package:` no intent, e sem ele o Android abre a lista com
     * todos os apps do aparelho.
     */
    AsyncFunction("abrirTelaDoApp") { acao: String ->
      val contexto = appContext.reactContext ?: return@AsyncFunction false
      return@AsyncFunction try {
        contexto.startActivity(
          Intent(acao, Uri.parse("package:${contexto.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        true
      } catch (_: Exception) {
        false
      }
    }

    AsyncFunction("telaDoAlarmeNaFrente") {
      return@AsyncFunction TelaDoAlarme.estaNaFrente()
    }

    /**
     * Encerra a Activity do alarme e a tira dos recentes - sem matar o processo.
     *
     * A tela do alarme vive numa Activity própria, em task própria (`AlarmeActivity`,
     * `launchMode=singleInstance`). `BackHandler.exitApp()` não serve aqui: ele encerra o processo
     * inteiro, e com ele o app que pode estar aberto atrás - além de derrubar o serviço que toca o
     * som antes de ele se despedir.
     *
     * `finishAndRemoveTask` fecha a task do alarme e devolve o aparelho ao que estava antes: o
     * bloqueio, se era dali que a tela veio. É o que torna "Tomei" com o celular bloqueado não
     * revelar o app - junto com o `showWhenLocked` ter saído da `MainActivity`.
     *
     * Mira a Activity registrada em `TelaDoAlarme`, e não o `currentActivity`, que pode ser a
     * `MainActivity`. Sem Activity do alarme viva não há o que fechar, e isso não é falha.
     */
    AsyncFunction("fecharTelaDoAlarme") {
      val atual = appContext.currentActivity
      val activity =
        TelaDoAlarme.activity()
          ?: atual?.takeIf { it.javaClass.simpleName == "AlarmeActivity" }
          ?: return@AsyncFunction true
      activity.runOnUiThread { activity.finishAndRemoveTask() }
      return@AsyncFunction true
    }

    /**
     * **Não existe função para reimpor o bloqueio**, e isto é uma nota para quem vier procurá-la.
     *
     * `finishAndRemoveTask` foi tentado em 15/09 e não resolve: quando a Activity sobe com
     * `showWhenLocked` e `turnScreenOn`, o Android **já dispensou o keyguard** para ela, e remover a
     * task depois não desfaz isso. O Android não expõe API de re-bloqueio para app nenhum.
     *
     * A causa do problema (responder a dose deixa o app acessível) é a do topo deste arquivo: o
     * `showWhenLocked` vale para a `MainActivity`, onde o app inteiro vive. A saída foi a
     * `AlarmeActivity`, separada só para o alarme - ver `.claude/skills/mapill-dev/references/alarm.md`.
     */

    /**
     * Pede o desbloqueio e responde se ele aconteceu.
     *
     * **Resolve `false` em vez de rejeitar quando a pessoa desiste.** Cancelar não é erro: é uma
     * resposta legítima, e quem chama precisa apenas não abrir o app. Rejeitar obrigaria cada
     * chamador a distinguir "desistiu" de "quebrou" dentro de um `catch`, e o risco de alguém tratar
     * os dois como sucesso é exatamente o defeito que este módulo existe para fechar.
     */
    AsyncFunction("pedirDesbloqueio") { promise: Promise ->
      val activity = appContext.currentActivity
      val keyguard = keyguardManager()

      if (activity == null || keyguard == null) {
        // Sem Activity não há a quem pedir. Negar é a resposta segura: o chamador não abre o app.
        promise.resolve(false)
        return@AsyncFunction
      }

      if (!keyguard.isKeyguardLocked) {
        promise.resolve(true)
        return@AsyncFunction
      }

      /**
       * `requestDismissKeyguard` só existe da API 26 em diante, e o app atende a partir da 24.
       *
       * No 24 e no 25 a resposta é `false`, e não `true`: sem como pedir a autenticação, deixar
       * passar seria entregar o dado - e é melhor a pessoa desbloquear por fora e abrir o app pela
       * própria mão do que o alarme abrir sozinho por cima do bloqueio.
       */
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
        promise.resolve(false)
        return@AsyncFunction
      }

      // O callback do keyguard chega na thread principal, e é de lá que o Android quer o pedido.
      activity.runOnUiThread {
        keyguard.requestDismissKeyguard(
          activity,
          object : KeyguardManager.KeyguardDismissCallback() {
            override fun onDismissSucceeded() {
              promise.resolve(true)
            }

            override fun onDismissCancelled() {
              promise.resolve(false)
            }

            override fun onDismissError() {
              promise.resolve(false)
            }
          },
        )
      }
    }
  }

  private companion object {
    /** `OP_AUTO_START` da MIUI e do HyperOS. */
    const val OP_INICIO_AUTOMATICO = 10008
  }

  private fun keyguardManager(): KeyguardManager? =
    appContext.reactContext?.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
}

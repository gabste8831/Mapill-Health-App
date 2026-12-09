package br.com.mapill.arquivos

import android.content.ContentValues
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Guarda um arquivo gerado pelo app na pasta Downloads do aparelho.
 *
 * A folha de compartilhar do Android só envia para outros apps, e em muitos aparelhos nenhum deles é
 * "salvar aqui". O `MediaStore` grava em Downloads sem pedir permissão, a partir do Android 10.
 */
class ArquivosModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Arquivos")

    /** `false` quando não deu para salvar; o arquivo pela metade não fica para trás. */
    AsyncFunction("salvarEmDownloads") { uri: String, nome: String, tipo: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return@AsyncFunction false
      val resolver = appContext.reactContext?.contentResolver ?: return@AsyncFunction false
      val origem = File(Uri.parse(uri).path ?: return@AsyncFunction false)

      val valores =
        ContentValues().apply {
          put(MediaStore.Downloads.DISPLAY_NAME, nome)
          put(MediaStore.Downloads.MIME_TYPE, tipo)
          put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
          put(MediaStore.Downloads.IS_PENDING, 1)
        }
      val destino =
        resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores)
          ?: return@AsyncFunction false

      return@AsyncFunction try {
        val saida = resolver.openOutputStream(destino) ?: error("sem saída para $destino")
        saida.use { s -> origem.inputStream().use { it.copyTo(s) } }
        valores.clear()
        valores.put(MediaStore.Downloads.IS_PENDING, 0)
        resolver.update(destino, valores, null, null)
        true
      } catch (_: Exception) {
        resolver.delete(destino, null, null)
        false
      }
    }
  }
}

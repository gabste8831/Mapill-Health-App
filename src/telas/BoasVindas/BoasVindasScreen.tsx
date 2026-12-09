import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, LogoDoMapill } from "@/ui";
import { useEstilos } from "@/shared/theme";
import { criarEstilos } from "./BoasVindasScreen.styles";

type BoasVindasScreenProps = {
  /** Segue para o consentimento e a ficha, num app vazio. */
  onComecar: () => void;
  /** Abre o seletor de arquivos para restaurar um backup exportado pelo app. */
  onRestaurarBackup: () => void;
};

/**
 * A primeira tela do app.
 *
 * Não há conta nem login: o Mapill guarda tudo no aparelho. Existem só dois caminhos, e o segundo
 * é o que substitui a antiga sincronização - quem trocou de celular exporta o backup no aparelho
 * antigo (Conta e dados > Baixar uma cópia dos meus dados) e o restaura aqui, antes de qualquer
 * pergunta, para o app não pedir de novo a ficha que já existe.
 */
export function BoasVindasScreen({ onComecar, onRestaurarBackup }: BoasVindasScreenProps) {
  const styles = useEstilos(criarEstilos);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.brand}>
          {/* O lockup por esquema de tema. O PNG anterior tinha a palavra em preto congelado e
              sumia no tema escuro. */}
          <LogoDoMapill largura={220} />
          <Text style={styles.brandSubtitle}>Sua saúde organizada em um só lugar.</Text>
        </View>

        <View style={styles.form}>
          <Button label="Começar" onPress={onComecar} style={styles.actionButtonWidth} />
          <Button
            variant="outline"
            label="Restaurar um backup"
            onPress={onRestaurarBackup}
            style={styles.actionButtonWidth}
          />
        </View>

        <View style={styles.footer}>
          <View style={styles.footerDivider} />
          <Text style={styles.footerCaption}>
            Seus dados ficam só neste aparelho, e o app funciona sem internet. Trocou de celular?
            Restaure aqui o arquivo que você baixou no aparelho antigo, em Conta e dados.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

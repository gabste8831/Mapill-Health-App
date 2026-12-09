import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, LogoDoMapill } from "@/ui";
import { estadoDePressao, useEstilos } from "@/shared/theme";
import { criarEstilos } from "./BoasVindasScreen.styles";

type BoasVindasScreenProps = {
  /** Segue para o consentimento e a ficha. */
  onComecar: () => void;
  /** Abre o seletor de arquivos para importar os dados de um uso anterior. */
  onRestaurarBackup: () => void;
};

/**
 * A primeira tela do app - a mesma de antes, sem o login com Google.
 *
 * O Mapill é inteiramente local. O botão do Google deu lugar ao de importar: quem já usou o app
 * (em outro celular, ou antes de reinstalar) traz de volta o arquivo que baixou em Conta e dados,
 * antes de qualquer pergunta, para o app não pedir de novo a ficha que já existe.
 *
 * As duas ações não têm o mesmo peso: quase todo mundo chega aqui pela primeira vez, então só o
 * começo é botão. Importar é a exceção, e fica no rodapé como link, depois da frase que diz para
 * quem ele serve.
 */
export function BoasVindasScreen({ onComecar, onRestaurarBackup }: BoasVindasScreenProps) {
  const styles = useEstilos(criarEstilos);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          {/* O lockup por esquema de tema. O PNG anterior tinha a palavra em preto congelado e
              sumia no tema escuro. */}
          <LogoDoMapill largura={220} />
          <Text style={styles.brandSubtitle}>Sua saúde organizada em um só lugar.</Text>
        </View>

        <View style={styles.form}>
          <Button
            label="Vamos começar"
            onPress={onComecar}
            style={styles.actionButtonWidth}
          />
          <Text style={styles.footerCaption}>Seus dados ficam somente neste aparelho.</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerDivider} />
          <Text style={styles.footerCaption}>
            Já usou o Mapill antes? Importe o arquivo com seus dados e continue de onde parou.
          </Text>
          <Pressable
            onPress={onRestaurarBackup}
            accessibilityRole="button"
            style={estadoDePressao(styles.importLink)}>
            <Text style={styles.importLinkLabel}>Importar meus dados</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { exportarDados } from "@/data/repositories/exportar-dados";
import { estadoDePressao, useCores, useEstilos } from "@/shared/theme";
import { Card, Header } from "@/ui";
import { criarEstilos } from "./ContaScreen.styles";

export type ContaScreenProps = {
  onBack: () => void;
  onOpenTerms: () => void;
  /** Abre o seletor de arquivos e restaura um backup exportado pelo app. */
  onImportBackup: () => void;
  /** `true` enquanto a restauração está em curso - desliga o toque repetido. */
  importando: boolean;
  /** Apaga medicamentos, tratamentos, histórico e estoque. Ficha e consentimento ficam. */
  onEraseHealthData: () => void;
  /** Apaga tudo e devolve o app à primeira execução. */
  onEraseEverything: () => void;
};

type LinhaProps = {
  label: string;
  hint?: string;
  icon: ReactNode;
  /** Pinta o rótulo na cor de erro. Para o que apaga dado, não para o que só navega. */
  destrutiva?: boolean;
  onPress: () => void;
};

function Linha({ label, hint, icon, destrutiva = false, onPress }: LinhaProps) {
  const styles = useEstilos(criarEstilos);
  const cores = useCores();

  return (
    // Linha de largura total: escurece, mas não encolhe - escalar faria o texto vizinho tremer.
    <Pressable style={estadoDePressao(styles.row)} onPress={onPress} accessibilityRole="button">
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, destrutiva && styles.rowLabelDestrutiva]}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={cores.outline} />
    </Pressable>
  );
}

/**
 * Tudo que é do **dado**, numa tela só: ler o que foi consentido, levar uma cópia embora, trazer
 * uma de volta e apagar.
 *
 * Não há conta: o app é inteiramente local. O backup em arquivo é o jeito de trocar de celular -
 * baixa-se a cópia no aparelho antigo e restaura-se no novo.
 *
 * Estava espalhado em seções dentro de Ajustes, no meio de coisas de uso diário. Juntar não é
 * arrumação: são as decisões das quais não se volta - apagar não tem desfazer, e o consentimento é
 * a base legal do app inteiro. Tirá-las do caminho de quem só queria editar a ficha reduz o toque
 * acidental, e dá a elas o espaço de explicar o que fazem.
 */
export function ContaScreen({
  onBack,
  onOpenTerms,
  onImportBackup,
  importando,
  onEraseHealthData,
  onEraseEverything,
}: ContaScreenProps) {
  const styles = useEstilos(criarEstilos);
  const cores = useCores();

  const [exportando, setExportando] = useState(false);

  /**
   * Gera o arquivo e abre a folha de compartilhamento do sistema.
   *
   * **Compartilhar, e não "salvar em Downloads".** O app não escolhe o destino: quem escolhe é a
   * pessoa, no menu do Android - Drive, e-mail para si mesma, WhatsApp, arquivos locais. Escolher
   * por ela criaria um arquivo com dado de saúde num lugar que ela talvez não esperasse.
   */
  async function exportar() {
    if (exportando) return;
    setExportando(true);
    try {
      const resultado = await exportarDados();

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(
          "Arquivo gerado",
          `Seus dados foram salvos em ${resultado.nome}, mas este aparelho não oferece a tela de compartilhamento.`,
        );
        return;
      }

      await Sharing.shareAsync(resultado.uri, {
        mimeType: "application/zip",
        dialogTitle: "Salvar meus dados do Mapill",
      });
    } catch (cause) {
      Alert.alert(
        "Não foi possível exportar",
        cause instanceof Error ? cause.message : "Tente novamente em instantes.",
      );
    } finally {
      setExportando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Header title="Meus dados" onBack={onBack} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* A abertura da tela, antes da primeira seção.

            Sem ela a tela começava direto num rótulo de seção em maiúsculas, e o assunto - que é
            delicado: conta, privacidade, apagar dados - chegava sem uma frase que o enquadrasse.
            Diz o que se resolve aqui, e a cor tira o topo do aspecto de lista uniforme, como a
            faixa do hero faz na tela de Ajustes. */}
        <View style={styles.intro}>
          <View style={styles.introIcone}>
            <Ionicons name="shield-checkmark" size={22} color={cores.corDeDestaque} />
          </View>
          <Text style={styles.introTexto}>
            Aqui você lê os termos que aceitou e decide o que fazer com os seus dados: baixar uma cópia,
            restaurá-la em outro aparelho ou apagar tudo.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacidade</Text>
          <Card>
            <Linha
              icon={
                <Ionicons name="document-text-outline" size={22} color={cores.onSurfaceVariant} />
              }
              label="Termos e privacidade"
              hint="Ler os termos aceitos e ver a data do seu aceite"
              onPress={onOpenTerms}
            />
          </Card>
        </View>

        {/* Separado da conta de propósito: apagar dado e desvincular conta são coisas diferentes,
            e juntá-las na mesma seção sugeriria que uma implica a outra. */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Meus dados</Text>
          <Card>
            {/* Exportar vem **antes** de apagar, e não é ordem arbitrária: é a última chance de
                levar os dados embora, e quem chega nesta seção decidido a apagar tudo precisa
                passar o olho por ela primeiro. */}
            <Linha
              icon={
                <Ionicons name="download-outline" size={22} color={cores.onSurfaceVariant} />
              }
              label={exportando ? "Preparando o arquivo…" : "Baixar uma cópia dos meus dados"}
              hint="Um arquivo .zip com tudo que o app guarda sobre você, para salvar onde quiser."
              onPress={() => void exportar()}
            />
            {/* Logo depois de exportar, porque são as duas metades da troca de aparelho. */}
            <Linha
              icon={<Ionicons name="push-outline" size={22} color={cores.onSurfaceVariant} />}
              label={importando ? "Restaurando o backup…" : "Restaurar um backup"}
              hint="Traz de volta o arquivo que você baixou. O que já está aqui não é apagado."
              onPress={onImportBackup}
            />
            <Linha
              icon={<Ionicons name="trash-outline" size={22} color={cores.error} />}
              label="Apagar meus dados de saúde"
              hint="Medicamentos, tratamentos, horários, histórico e estoque. Sua ficha continua."
              destrutiva
              onPress={onEraseHealthData}
            />
            <Linha
              icon={<Ionicons name="nuclear-outline" size={22} color={cores.error} />}
              label="Apagar tudo e recomeçar"
              hint="Inclui a ficha e o consentimento. O app volta como recém-instalado."
              destrutiva
              onPress={onEraseEverything}
            />
          </Card>
          <Text style={styles.sectionFooter}>
            O apagamento é definitivo e acontece neste aparelho. Não há como desfazer. Baixe uma
            cópia antes se quiser guardar alguma coisa.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

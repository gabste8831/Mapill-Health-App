import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import { LocalDataRepository } from "@/data/repositories/local-data-repository";
import { ArquivoDeBackupInvalido } from "@/data/repositories/importar-dados";
import { escolherEImportarBackup, resumoDaImportacao } from "@/hooks/escolher-backup";
import { restartFirstRun } from "@/hooks/use-first-run-gate";
import { ContaScreen } from "@/telas/Conta/ContaScreen";

export default function ContaRoute() {
  const router = useRouter();
  const [importando, setImportando] = useState(false);

  /**
   * Explica o que a restauração faz **antes** de abrir o seletor: ela junta o backup ao que já
   * existe, e quem não sabe disso teme perder dados - ou, ao contrário, espera que o app volte
   * exatamente ao estado do arquivo.
   */
  function handleImportBackup() {
    if (importando) return;
    Alert.alert(
      "Importar meus dados",
      "Escolha o arquivo que você baixou em “Baixar uma cópia dos meus dados”, num uso anterior do Mapill. Se ele não aparecer, abra o menu ☰ e toque em Downloads.\n\nO que está no arquivo é somado ao que já existe neste aparelho, e nada é apagado. Se o mesmo registro existir nos dois, vale o editado por último.\n\nAs fotos e a receita anexada não vão no backup.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Escolher arquivo", onPress: () => void importar() },
      ],
    );
  }

  async function importar() {
    setImportando(true);
    try {
      const escolha = await escolherEImportarBackup();
      if (escolha.status === "importado") {
        Alert.alert("Dados importados", resumoDaImportacao(escolha.resultado));
      }
    } catch (error) {
      Alert.alert(
        "Não foi possível importar",
        error instanceof ArquivoDeBackupInvalido
          ? error.message
          : "Algo deu errado ao ler o arquivo. Tente novamente em instantes.",
      );
    } finally {
      setImportando(false);
    }
  }

  /**
   * Apagar é irreversível, então o diálogo diz **o que some e o que fica** - é a distinção que
   * decide se a pessoa toca ou não, e sem ela o medo de perder a ficha faria abandonar a ação que
   * ela realmente queria.
   */
  function handleEraseHealthData() {
    Alert.alert(
      "Apagar seus dados de saúde?",
      "Some: medicamentos, tratamentos, horários, histórico de doses e estoque.\nFica: sua ficha de saúde e o consentimento.\n\nNão há como desfazer.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Apagar", style: "destructive", onPress: () => void executarApagamento("saude") },
      ],
    );
  }

  /**
   * Duas etapas, e não uma. Esta é a ação que devolve o app ao estado de recém-instalado; um toque
   * acidental num item de lista não pode custar a ficha inteira. A segunda etapa existe pra ser
   * lida, então ela repete o que some em vez de só perguntar "tem certeza?".
   */
  function handleEraseEverything() {
    Alert.alert(
      "Apagar tudo e recomeçar?",
      "Some tudo que está neste aparelho: medicamentos, tratamentos, histórico, estoque, sua ficha de saúde, as fotos e as receitas anexadas, e o registro do seu consentimento.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Continuar", style: "destructive", onPress: confirmarApagamentoTotal },
      ],
    );
  }

  function confirmarApagamentoTotal() {
    Alert.alert(
      "Tem certeza?",
      "O app volta como recém-instalado.\n\nNão há como desfazer.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Apagar tudo", style: "destructive", onPress: () => void executarApagamento("tudo") },
      ],
    );
  }

  async function executarApagamento(alcance: "saude" | "tudo") {
    try {
      const localData = new LocalDataRepository();
      if (alcance === "saude") {
        await localData.eraseHealthData();
        Alert.alert("Pronto", "Seus dados de saúde foram apagados deste aparelho.");
        return;
      }

      await localData.eraseEverything();
      // Sem ficha nem consentimento, nenhuma tela do app tem o que desenhar - e seguir em uso sem
      // consentimento registrado é justamente o que a LGPD não admite.
      restartFirstRun();
    } catch (error) {
      Alert.alert(
        "Não foi possível apagar",
        error instanceof Error ? error.message : "Tente novamente em instantes.",
      );
    }
  }

  return (
    <ContaScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/ajustes"))}
      onOpenTerms={() => router.push("/termos")}
      onImportBackup={handleImportBackup}
      importando={importando}
      onEraseHealthData={handleEraseHealthData}
      onEraseEverything={handleEraseEverything}
    />
  );
}

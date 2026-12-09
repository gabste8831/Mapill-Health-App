import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import { CHAVE_DO_FUSO_DA_GRADE } from "../local/migrations/019-app-state";
import { escreverEmTransacao } from "../local/database";

/**
 * Tabelas com dado clínico, na ordem em que precisam morrer: filhas antes das mães. As chaves
 * estrangeiras não são impostas pelo SQLite aqui, mas apagar de baixo para cima mantém o banco
 * consistente em qualquer instante intermediário - inclusive se o processo for morto no meio.
 */
const TABELAS_CLINICAS = [
  "intake_logs",
  "dose_schedules",
  "inventory_adjustments",
  "inventory_items",
  "prescriptions",
  "medications",
  "appointments",
];

/** Quem o paciente é e o que ele consentiu. Só some no apagamento total. */
const TABELAS_DE_IDENTIDADE = ["patient_profiles", "consent_records"];

/**
 * Desmarca do sistema os avisos que acabaram de perder o dado que os justificava.
 *
 * Apagar as tabelas não desagenda nada: o agendamento vive no Android, não no banco. Sem isto, o
 * alarme toca depois do apagamento e **anuncia pelo nome** um remédio que a pessoa mandou apagar -
 * o dado sensível volta pela tela de bloqueio, que é justamente o que o apagamento deveria impedir.
 *
 * **A falha aqui não derruba o apagamento.** O dado já morreu quando esta função roda, e é ele que
 * a LGPD protege; um aviso órfão que sobreviva a um erro do agendador é ruim, mas desfazer a
 * exclusão por causa dele seria pior. Por isso o `catch` engole - e é a única razão para engolir.
 *
 * O import é dinâmico porque o módulo de avisos carrega o Notifee, que só existe no aparelho: no
 * topo do arquivo ele quebraria o repositório em ambiente sem nativo.
 */
async function cancelarAvisosOrfaos(): Promise<void> {
  if (Platform.OS !== "android") return;

  try {
    const { NotifeeGateway } = await import("../../notifications/notifee-gateway");
    await new NotifeeGateway().cancelarTodosOsAgendamentos();
  } catch {
    // Ver acima: o apagamento vale mesmo que o agendador falhe.
  }
}

/**
 * Prefixos que `persistPickedFile` usa ao gravar no diretório de documentos. Apagar por prefixo,
 * e não o diretório inteiro, é o que impede levar junto arquivo de outra origem (banco do
 * `expo-sqlite`, cache de biblioteca) que também mora ali.
 */
const PREFIXOS_DE_ARQUIVO = ["ficha-foto", "medicamento-caixa", "medicamento-receita"];

/**
 * Apagamento real dos dados locais - o direito de exclusão da LGPD (art. 18) do lado que existe
 * hoje, e também o botão que torna o app testável sem desinstalar.
 *
 * É **hard delete**, não `deleted_at`. Exclusão lógica é a ferramenta certa para o item que o
 * paciente removeu da lista, porque o histórico de ingestão ainda aponta para ele e a
 * sincronização precisa da linha marcada para contar ao servidor que ela morreu. Aqui a intenção
 * é oposta: o dado sensível não pode continuar no aparelho. Manter a linha "escondida" seria
 * exatamente o que a lei chama de tratamento, e o que o plano proíbe em "purge local real, não só
 * ocultar da UI".
 */
export class LocalDataRepository {
  /** Medicamentos, tratamentos, horários, histórico, estoque e compromissos. Ficha e consentimento ficam. */
  async eraseHealthData(): Promise<void> {
    await this.eraseTables(TABELAS_CLINICAS);
    this.eraseFiles(["medicamento-caixa", "medicamento-receita"]);
    await cancelarAvisosOrfaos();
  }

  /** Tudo: o clínico, a ficha, o consentimento e os arquivos. O app volta à primeira execução. */
  async eraseEverything(): Promise<void> {
    await this.eraseTables([...TABELAS_CLINICAS, ...TABELAS_DE_IDENTIDADE]);
    this.eraseFiles(PREFIXOS_DE_ARQUIVO);
    await cancelarAvisosOrfaos();
  }

  /**
   * Numa transação só: apagar metade deixaria o app num estado que nenhuma tela sabe desenhar -
   * tratamento sem medicamento, dose sem tratamento.
   */
  private async eraseTables(tabelas: string[]): Promise<void> {
    await escreverEmTransacao(async (database) => {
      for (const tabela of tabelas) {
        await database.runAsync(`DELETE FROM ${tabela}`);
      }
      /**
       * Resto da tentativa de regerar a grade por fuso, abandonada.
       *
       * Nada escreve nesta chave hoje, mas os aparelhos que rodaram aquela versao tem a linha
       * gravada, e ela descrevia as doses que este apagamento remove. O `catch` cobre quem nao tem
       * a tabela.
       */
      await database
        .runAsync("DELETE FROM app_state WHERE key = ?", [CHAVE_DO_FUSO_DA_GRADE])
        .catch(() => {});
    });
  }

  /**
   * As fotos e as receitas anexadas. Ficam fora da transação de propósito: sistema de arquivos não
   * participa dela, e falhar em apagar um arquivo não pode desfazer o apagamento do banco - o
   * arquivo órfão é recuperável, o banco meio apagado não.
   */
  private eraseFiles(prefixos: string[]): void {
    if (Platform.OS === "web") return;
    try {
      for (const entrada of new Directory(Paths.document).list()) {
        if (entrada instanceof File && prefixos.some((prefixo) => entrada.name.startsWith(prefixo))) {
          entrada.delete();
        }
      }
    } catch {
      // Diretório inacessível: o banco já foi apagado, que é o que carrega o dado clínico.
      // Derrubar a tela aqui faria a pessoa achar que nada aconteceu, e tentar de novo.
    }
  }
}

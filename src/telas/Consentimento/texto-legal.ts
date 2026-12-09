/**
 * Propósito do app, termos de uso e política de privacidade - mostrados no
 * ConsentimentoScreen, entre a tela de início e a ficha de saúde.
 *
 * IMPORTANTE: este texto foi redigido alinhado aos princípios da LGPD (finalidade específica,
 * minimização, base legal de consentimento explícito para dado sensível - art. 7º, I e art.
 * 11, I), mas não é uma peça jurídica revisada por um advogado. Vale validá-lo com um
 * profissional qualificado antes da publicação na loja.
 *
 * Cada afirmação daqui descreve o que o app faz. Mudar o que é guardado, exportado, apagado ou
 * enviado para fora do aparelho exige revisar este texto junto.
 *
 * Editar TERMS_OF_USE_SECTIONS ou PRIVACY_POLICY_SECTIONS muda o que o paciente consentiu:
 * bumpar CURRENT_TERMS_VERSION junto, senão o aceite antigo continua valendo para um texto
 * que ele nunca leu.
 */

import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import type { LegalSection } from "@/ui";

/**
 * Bump ao editar TERMS_OF_USE_SECTIONS ou PRIVACY_POLICY_SECTIONS - força re-consentimento.
 *
 * **1.3.0**: a cópia em nuvem (conta do Google e Supabase) deixou de existir. O app passou a ser
 * inteiramente local, e o texto anterior descrevia envio de dados a um provedor que já não
 * participa de nada. Quem aceitou a 1.2.0 aceitou outra coisa, então aceita de novo.
 *
 * **1.4.0**: textos enxugados para a publicação, sem a menção ao trabalho acadêmico. Os caminhos
 * citados passaram a ser os que existem na tela, e entraram três pontos que faltavam: o arquivo
 * baixado não tem senha, o item excluído continua guardado até o apagamento, e a cópia é
 * responsabilidade de quem usa.
 */
export const CURRENT_TERMS_VERSION = "1.4.0";

export const APP_PURPOSE_TEXT =
  "O Mapill existe para ajudar você a manter sua rotina de medicamentos, estoque e " +
  "compromissos de saúde organizados em um só lugar. Ele funciona sem internet, e os seus dados " +
  "ficam salvos somente no seu aparelho. Saiba mais sobre como usamos seus dados em Termos de Uso e Política de Privacidade.";

export type DataPracticeHighlight = {
  title: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>["name"];
};

export const DATA_PRACTICE_HIGHLIGHTS: DataPracticeHighlight[] = [
  {
    icon: "locate-outline",
    title: "Finalidade específica",
    description:
      "Usamos seus dados só para o que o Mapill se propõe a fazer: lembrar você de tomar " +
      "seus medicamentos, controlar estoque e organizar seus compromissos.",
  },
  {
    icon: "lock-closed-outline",
    title: "Dados sensíveis",
    description:
      "Informações de saúde (medicamentos, alergias, tipo sanguíneo etc.) são dados " +
      "sensíveis por lei. Elas só são usadas com o seu consentimento, conforme a LGPD (Lei Geral " +
      "de Proteção de Dados).",
  },
  {
    icon: "phone-portrait-outline",
    title: "Tudo fica no seu aparelho",
    description:
      "Não há conta, servidor nem envio de dados. Para trocar de celular, você baixa uma cópia " +
      "e a importa no aparelho novo, quando quiser.",
  },
  {
    icon: "key-outline",
    title: "Seus dados, suas regras",
    description:
      "Você pode acessar, corrigir ou excluir seus dados quando quiser, em Ajustes.",
  },
];

export const TERMS_OF_USE_SECTIONS: LegalSection[] = [
  {
    title: "1. O que é o Mapill",
    paragraphs: [
      "O Mapill é um aplicativo de organização pessoal. Ele ajuda você a registrar medicamentos, " +
        "lembrar das doses, controlar o estoque, anotar compromissos de saúde e manter uma ficha " +
        "com as informações que costumam ser pedidas em atendimentos.",
      "O Mapill NÃO é um dispositivo médico. Ele não faz diagnóstico, não prescreve medicamentos " +
        "e não substitui a orientação de um profissional de saúde. Em caso de dúvida sobre um " +
        "tratamento, procure seu médico ou farmacêutico. Em uma emergência, ligue 192 (SAMU).",
    ],
  },
  {
    title: "2. Quem pode usar",
    paragraphs: [
      "O app pode ser usado pelo próprio paciente ou por um familiar ou cuidador que o acompanhe. " +
        "Menores de idade devem usar com a supervisão de um responsável legal.",
    ],
  },
  {
    title: "3. Suas responsabilidades",
    paragraphs: [
      "Você é responsável por preencher as informações corretamente e mantê-las atualizadas. O " +
        "Mapill organiza e lembra, mas não confere se a dose, o horário ou a quantidade " +
        "correspondem ao que foi prescrito.",
      "Os alarmes dependem das permissões concedidas e do funcionamento do aparelho. Bateria " +
        "descarregada, economia de energia ou celular desligado podem atrasar ou impedir um aviso. " +
        "Por isso, não use o Mapill como única forma de lembrar de um medicamento essencial.",
      "Como os dados ficam no seu aparelho, guardar uma cópia deles também cabe a você. Se o " +
        "celular for perdido ou o app for desinstalado sem uma cópia, não temos como recuperá-los.",
    ],
  },
  {
    title: "4. Mudanças nestes termos",
    paragraphs: [
      "Se este texto mudar de forma relevante, o app mostrará a nova versão e pedirá seu aceite " +
        "antes de você continuar.",
    ],
  },
];

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
  {
    title: "1. Quais dados o app guarda",
    paragraphs: [
      "Somente o que você informa: ficha de saúde (nome, data de nascimento, sexo biológico, tipo " +
        "sanguíneo, alergias, contatos de emergência e observações), medicamentos, horários, " +
        "registros de doses, estoque, compromissos, fotos e receitas anexadas. O app também " +
        "registra a data e a versão do seu aceite destes textos.",
      "Não há conta nem login, e o app não usa publicidade nem ferramentas de rastreamento.",
      "A câmera e as fotos são usadas apenas quando você decide ler um código de barras ou anexar " +
        "uma imagem.",
    ],
  },
  {
    title: "2. Para que os dados são usados",
    paragraphs: [
      "Para lembrar você das doses e dos compromissos, controlar o estoque e mostrar seu histórico. " +
        "Nada além disso.",
      "Dados de saúde são sensíveis por lei, e o tratamento se baseia no seu consentimento (art. " +
        "11, I da Lei Geral de Proteção de Dados - Lei nº 13.709/2018). Você pode revogá-lo quando " +
        "quiser, em Ajustes > Conta e dados > Apagar tudo e recomeçar.",
    ],
  },
  {
    title: "3. Onde os dados ficam",
    paragraphs: [
      "No seu aparelho. O Mapill funciona sem internet e não envia seus dados a nenhum servidor, " +
        "nem a nós nem a terceiros.",
      "Os dados só saem do aparelho se você baixar uma cópia ou compartilhar um relatório. Nesse " +
        "caso, é você quem escolhe o destino, e o arquivo passa a seguir as regras do serviço " +
        "escolhido.",
    ],
  },
  {
    title: "4. Cópia e importação",
    paragraphs: [
      "Em Ajustes > Conta e dados, você pode baixar uma cópia dos seus dados e importá-la depois, " +
        "por exemplo em um celular novo. A cópia é um arquivo .zip com planilhas e não inclui as " +
        "fotos nem as receitas anexadas.",
      "O arquivo não tem senha e contém informações de saúde. Guarde-o em um lugar seguro.",
    ],
  },
  {
    title: "5. Por quanto tempo e como apagar",
    paragraphs: [
      "Os dados ficam guardados enquanto você usar o app. Um item excluído individualmente some das " +
        "telas, mas seu registro continua no aparelho e na cópia baixada até você apagar os dados.",
      "Em Ajustes > Conta e dados, você pode apagar só os dados de saúde ou apagar tudo, incluindo " +
        "a ficha, as fotos e as receitas. O apagamento é definitivo.",
      "Cópias e relatórios que você já salvou ou compartilhou precisam ser apagados por você. Os " +
        "arquivos temporários usados para gerá-los são removidos pelo sistema do aparelho ou ao " +
        "desinstalar o app.",
    ],
  },
  {
    title: "6. Seus direitos",
    paragraphs: [
      "A LGPD (art. 18) garante a você o direito de acessar, corrigir, levar consigo e excluir seus " +
        "dados, além de revogar o consentimento. Tudo isso pode ser feito no próprio app.",
    ],
  },
  {
    title: "7. Responsável e contato",
    paragraphs: [
      "O responsável pelo Mapill é Gabriel Steffens. Dúvidas sobre privacidade podem ser enviadas " +
        "para gabrielsteffens2003@gmail.com.",
    ],
  },
  {
    title: "8. Mudanças nesta política",
    paragraphs: [
      `Versão vigente: ${CURRENT_TERMS_VERSION}. Se o texto mudar de forma relevante, o app pedirá ` +
        "um novo aceite antes de você continuar.",
    ],
  },
];

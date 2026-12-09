/**
 * Propósito do app, termos de uso e política de privacidade - mostrados no
 * ConsentimentoScreen, entre a tela de início e a ficha de saúde.
 *
 * IMPORTANTE: este texto foi redigido alinhado aos princípios da LGPD (finalidade específica,
 * minimização, base legal de consentimento explícito para dado sensível - art. 7º, I e art.
 * 11, I) para fins de TCC, mas não é uma peça jurídica revisada por um advogado. Antes de
 * qualquer uso além de demonstração acadêmica, vale validar o texto com o orientador/banca ou
 * um profissional qualificado.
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
 */
export const CURRENT_TERMS_VERSION = "1.3.0";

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
      "sensíveis por lei. Tratamos essas informações com cuidado, seguindo todas as disposições " +
      "da LGPD (Lei Geral de Proteção de Dados).",
  },
  {
    icon: "phone-portrait-outline",
    title: "Tudo fica no seu aparelho",
    description:
      "Não há conta, servidor nem envio de dados. Para trocar de celular, você baixa uma cópia " +
      "e a restaura no aparelho novo, quando quiser.",
  },
  {
    icon: "key-outline",
    title: "Seus dados, suas regras",
    description:
      "Você pode acessar, corrigir ou excluir seus dados quando quiser, em Configurações.",
  },
];

export const TERMS_OF_USE_SECTIONS: LegalSection[] = [
  {
    title: "1. Sobre o Mapill",
    paragraphs: [
      "O Mapill é um aplicativo de apoio à rotina terapêutica, desenvolvido como Trabalho de " +
        "Conclusão de Curso do curso de Sistemas de Informação pela UNIDAVI. Ele ajuda " +
        "você a registrar medicamentos, controlar estoque, acompanhar doses e organizar " +
        "compromissos de saúde (consultas, exames, renovação de receita). Serve também como " +
        "uma central das suas anotações clínicas - a ficha de saúde reúne informações que " +
        "costumam ser pedidas em atendimentos e que raramente estão anotadas em algum lugar.",
      "O Mapill NÃO é um dispositivo médico, não fornece diagnóstico, não prescreve " +
        "medicamentos e não substitui orientação de um profissional de saúde qualificado. " +
        "As informações inseridas são de responsabilidade do próprio usuário (ou de quem o " +
        "auxilia no tratamento) e podem ter origem em receitas ou orientações médicas prévias.",
    ],
  },
  {
    title: "2. Quem pode usar",
    paragraphs: [
      "O Mapill se destina ao uso pessoal do paciente ou de um cuidador/familiar que o " +
        "acompanhe, sempre pela mesma conta - não existe papel de usuário separado para " +
        "cuidador. Se você é menor de idade, o uso deve ser supervisionado por um " +
        "responsável legal.",
    ],
  },
  {
    title: "3. Sua responsabilidade ao usar o app",
    paragraphs: [
      "Você é responsável por manter as informações inseridas atualizadas e corretas - o " +
        "Mapill organiza e lembra, mas não valida se uma dose, horário ou quantidade " +
        "corresponde ao que foi de fato prescrito por um profissional.",
      "Alarmes e notificações dependem de permissões do sistema operacional e de o " +
        "aparelho estar em condições normais de funcionamento (bateria, sem economia de " +
        "energia agressiva etc.). Não garantimos entrega perfeita de lembretes em todas as " +
        "condições - o Mapill é uma ferramenta de apoio, não um substituto de " +
        "acompanhamento clínico responsável.",
    ],
  },
  {
    title: "4. Alterações destes termos",
    paragraphs: [
      "Se este texto mudar de forma relevante, uma nova versão será apresentada e um novo " +
        "consentimento será solicitado antes de você continuar usando o app.",
    ],
  },
];

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
  {
    title: "1. Quais dados coletamos",
    paragraphs: [
      "Não há conta, cadastro nem login: o Mapill não sabe quem você é além do que você mesmo " +
        "digita na ficha de saúde.",
      "Dados de saúde inseridos por você: ficha de saúde (nome, data de nascimento, sexo " +
        "biológico, tipo sanguíneo, alergias, contatos de emergência, observações livres), " +
        "medicamentos, posologia, horários, registros de ingestão, estoque e compromissos " +
        "clínicos.",
      "Não coletamos dado nenhum sem que você o digite ou envie ativamente no app - não há " +
        "rastreamento de terceiros, publicidade ou venda de dados.",
    ],
  },
  {
    title: "2. Base legal para o tratamento",
    paragraphs: [
      "Tratamos seus dados de saúde com base no seu consentimento explícito e específico " +
        "(art. 7º, I e art. 11, I da Lei Geral de Proteção de Dados - Lei nº 13.709/2018), " +
        "dado neste momento. Você pode revogar esse consentimento a qualquer momento - o " +
        "que implica não poder mais usar as funcionalidades que dependem dele.",
    ],
  },
  {
    title: "3. Onde seus dados ficam armazenados",
    paragraphs: [
      "Todos os dados ficam no seu aparelho, num banco de dados local (SQLite) - é a única cópia " +
        "e funciona sem internet.",
      "Seus dados de saúde não saem do aparelho: o app não os envia para servidor nenhum. A única " +
        "forma de eles saírem é você mesmo baixar uma cópia (ver seção 5) e decidir para onde " +
        "levá-la.",
      "As fotos e os arquivos (foto da ficha, da caixa do remédio e a receita anexada) também ficam " +
        "só neste aparelho, e não entram na cópia que você baixa.",
    ],
  },
  {
    title: "4. Compartilhamento com terceiros",
    paragraphs: [
      "Não vendemos, alugamos ou compartilhamos seus dados com ninguém, e não há terceiro " +
        "envolvido no tratamento: nenhum servidor, provedor de nuvem, analytics ou publicidade.",
    ],
  },
  {
    title: "5. Retenção e exclusão",
    paragraphs: [
      "Seus dados ficam armazenados enquanto você usar o app. Em Ajustes, na seção Meus dados, " +
        "você pode apagar a qualquer momento só os dados de saúde (mantendo sua ficha) ou tudo, " +
        "incluindo ficha, consentimento, fotos e receitas anexadas.",
      "A exclusão é real: os registros são removidos do banco do aparelho e os arquivos " +
        "apagados, não apenas ocultados da tela. Apagar tudo devolve o app ao estado de " +
        "recém-instalado.",
      "Como os dados só existem aqui, a exclusão é definitiva: não há cópia em lugar nenhum para " +
        "recuperar. Cópias que você mesmo baixou, e guardou em outro lugar, continuam sob o seu " +
        "controle e precisam ser apagadas por você.",
      "Você pode baixar uma cópia completa dos seus dados a qualquer momento, em Ajustes > Meus " +
        "dados > Baixar uma cópia dos meus dados. O arquivo sai em formato aberto (planilhas CSV " +
        "num .zip), para você guardar onde quiser, abrir no Excel ou levar para outro serviço. Para " +
        "trazer a cópia de volta, por exemplo num celular novo, use Restaurar um backup.",
    ],
  },
  {
    title: "6. Seus direitos como titular dos dados",
    paragraphs: [
      "Conforme o art. 18 da LGPD, você pode a qualquer momento: confirmar a existência de " +
        "tratamento, acessar seus dados, corrigir dados incompletos ou desatualizados, " +
        "solicitar a exclusão, revogar o consentimento, e obter informação sobre com quem " +
        "compartilhamos seus dados (com ninguém, ver seção 4). Tudo isso está disponível " +
        "diretamente no app, sem precisar entrar em contato.",
    ],
  },
  {
    title: "7. Responsável pelo tratamento e contato",
    paragraphs: [
      "O Mapill é um projeto acadêmico do curso de Sistemas de Informação pela " +
        "UNIDAVI, desenvolvido por Gabriel Steffens (gabrielsteffens2003@gmail.com).",
    ],
  },
  {
    title: "8. Alterações desta política",
    paragraphs: [
      `Versão vigente: ${CURRENT_TERMS_VERSION}. Se o texto mudar de forma relevante, um ` +
        "novo consentimento será solicitado antes de você continuar usando o app.",
    ],
  },
];

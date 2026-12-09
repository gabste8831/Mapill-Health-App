import * as Crypto from "expo-crypto";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";

import { CURRENT_TERMS_VERSION } from "@/telas/Consentimento/texto-legal";
import type { PatientProfileDraft } from "@/domain/entities/patient-profile";
import { importarCatalogoCmed } from "@/data/local/importar-cmed";
import { ConsentRepository } from "@/data/repositories/consent-repository";
import { PatientProfileRepository } from "@/data/repositories/patient-profile-repository";
import type { ResultadoDaImportacao } from "@/data/repositories/importar-dados";
import { escolherEImportarBackup } from "@/hooks/escolher-backup";
import { savePatientProfileDraft } from "@/hooks/use-patient-profile";

/**
 * Etapas obrigatórias antes do app propriamente dito, na ordem em que acontecem.
 *
 * `indeciso` é o estado antes de o SQLite ter sido lido: ainda não se sabe se há ficha e
 * consentimento. Existe porque começar em `inicio` fazia a tela de boas-vindas **piscar** por um quadro
 * em toda abertura de quem já tinha passado por ela - o gate corrigia em seguida, mas o susto já
 * tinha acontecido. Nenhuma tela desenha nesse estado; quem espera é o splash, que já está lá.
 */
export type FirstRunStep = "indeciso" | "inicio" | "consent" | "profile" | "app";

export type FirstRunGate = {
  step: FirstRunStep;
  /**
   * A restauração de um backup está em curso.
   *
   * A tela usa isto para cobrir a espera: a ficha só chega quando a importação termina, e sem
   * cobrir, a tela de boas-vindas ficaria visível alguns segundos por baixo de um app que já
   * decidiu para onde ir.
   */
  restaurando: boolean;
  /** O catálogo de medicamentos sendo carregado, na primeira execução. */
  preparando: boolean;
  /** Segue para o consentimento e a ficha, sem restaurar nada. */
  comecar: () => Promise<void>;
  /**
   * Restaura um backup (`.zip` exportado pelo app) e segue para onde o onboarding parou.
   * Devolve `null` se a pessoa cancelou o seletor. Lança se o arquivo não for um backup válido.
   */
  restaurarBackup: () => Promise<ResultadoDaImportacao | null>;
  acceptConsent: () => Promise<void>;
  saveProfile: (draft: PatientProfileDraft) => Promise<void>;
  /** Volta uma etapa. No-op em `inicio` (não há pra onde voltar) e em `app` (gate encerrado). */
  goBack: () => void;
  /** A tela usa isso pra decidir se desenha o botão de voltar. */
  canGoBack: boolean;
};

/**
 * Assinatura viva do gate, para quem está longe dele na árvore poder mandá-lo recomeçar.
 *
 * Existe por causa do apagamento de dados: quem apaga a ficha e o consentimento pela tela de
 * Ajustes deixa o app num estado que nenhuma tela sabe desenhar - a aba Home abriria consultando
 * um paciente que não existe mais, e pior, o app seguiria em uso **sem consentimento registrado**,
 * que é exatamente o que a LGPD não admite.
 *
 * Um ouvinte só, e não uma lista: o gate é único no app, montado no layout raiz. Uma lista
 * sugeriria que pode haver dois, e dois gates discordando sobre a etapa atual seria pior que o
 * problema que ela resolveria.
 */
let restartListener: (() => void) | null = null;

/** Devolve o app à primeira execução. Chamar **depois** que o dado local já foi apagado. */
export function restartFirstRun(): void {
  restartListener?.();
}

/** Etapa anterior de cada passo - `null` quando não há retorno possível. */
const PREVIOUS_STEP: Record<FirstRunStep, FirstRunStep | null> = {
  // Ninguém volta para "ainda não sei": é estado de leitura, não etapa do fluxo.
  indeciso: null,
  inicio: null,
  consent: "inicio",
  profile: "consent",
  // O gate termina em `app`: a partir daí quem manda na navegação é o expo-router.
  app: null,
};

/** Web nunca persiste no SQLite (ver `useDatabaseReady`), então lá o fluxo é sempre completo. */
const persistsLocally = Platform.OS !== "web";

/**
 * "Ficha completa" = tem nome. É o único campo obrigatório, então serve como marcador estável
 * de "o paciente já passou por essa tela", sem quebrar em bancos de versões antigas.
 */
async function hasCompletedProfile(): Promise<boolean> {
  if (!persistsLocally) return false;
  const profileRepository = new PatientProfileRepository();
  const existingProfile = await profileRepository.getCurrent();
  return (existingProfile?.fullName.trim().length ?? 0) > 0;
}

async function hasValidConsent(): Promise<boolean> {
  if (!persistsLocally) return false;
  const consentRepository = new ConsentRepository();
  const currentConsent = await consentRepository.getCurrent();
  // Bump em CURRENT_TERMS_VERSION invalida o consentimento anterior e força reconsentimento -
  // exigência da LGPD quando a finalidade/texto do tratamento muda.
  return currentConsent?.termsVersion === CURRENT_TERMS_VERSION;
}

/**
 * Máquina de estados da primeira execução: início → consentimento LGPD → ficha de saúde → app.
 * Cada etapa é pulada se já tiver sido cumprida numa abertura anterior.
 *
 * Fica isolada num hook (e não dentro do layout) porque é regra de fluxo, não de renderização:
 * o layout só decide qual tela desenhar para o `step` atual.
 *
 * @param isDatabaseReady só consulta o SQLite depois das migrations rodarem.
 */
export function useFirstRunGate(isDatabaseReady: boolean): FirstRunGate {
  const [step, setStep] = useState<FirstRunStep>("indeciso");
  const [restaurando, setRestaurando] = useState(false);
  /** A carga do catálogo, que acontece uma vez e trava a tela de propósito. */
  const [preparando, setPreparando] = useState(false);

  /**
   * Se a etapa inicial já foi decidida uma vez.
   *
   * O efeito abaixo existe para responder **uma** pergunta, na abertura: onde esta pessoa está no
   * onboarding. Sem esta trava ele reavaliava a cada mudança de `step` - e como o próprio efeito
   * chama `setStep`, ele se reexecutava sozinho e atropelava decisões tomadas pela pessoa.
   *
   * `useRef` e não estado: mudar isto não deve provocar render, e ele não participa do que a tela
   * desenha.
   */
  const jaDecidiu = useRef(false);

  /**
   * Decide o destino depois da tela de início, respeitando o que já foi cumprido.
   *
   * **É aqui que o catálogo da CMED entra**, e não na abertura do app. Ele já carregou de três
   * jeitos diferentes, e os dois primeiros falharam pela mesma razão: escrevia ao mesmo tempo que
   * outra coisa. Antes da tela abrir, disputava consigo mesmo, com o efeito montado duas vezes em
   * desenvolvimento.
   *
   * Este ponto é o único do app em que nada mais escreve: a escolha de começar (ou a importação do
   * backup) já terminou, e nenhuma tela subiu ainda. São ~20 mil inserções, medidas em ~100 ms fora
   * do aparelho, e só na primeira execução - depois a função sai na primeira linha, vendo a tabela
   * cheia.
   *
   * `catch` e não `throw`: sem catálogo o campo de busca apenas não sugere, e o cadastro manual
   * funciona igual. Falhar aqui não pode impedir alguém de entrar no app.
   */
  const continuarDepoisDoInicio = useCallback(async () => {
    setPreparando(true);
    try {
      await importarCatalogoCmed();
    } catch (cause) {
      console.error("Falha ao importar o catálogo da CMED:", cause);
    } finally {
      setPreparando(false);
    }

    if (!(await hasValidConsent())) {
      setStep("consent");
      return;
    }
    setStep((await hasCompletedProfile()) ? "app" : "profile");
  }, []);

  /**
   * O que decide pular a primeira execução é o **onboarding cumprido**: ficha preenchida mais
   * consentimento na versão vigente. Só existem porque alguém passou por aqui e respondeu.
   */
  useEffect(() => {
    if (!isDatabaseReady) return;
    // Uma decisão por abertura. Depois dela, quem move o gate são as ações da pessoa (começar,
    // aceitar, salvar a ficha) e o `restartFirstRun` do "apagar tudo".
    if (jaDecidiu.current) return;
    jaDecidiu.current = true;

    let ativo = true;
    void (async () => {
      try {
        if (await hasCompletedProfile()) {
          // Reconsentimento por bump de versão ainda passa pelo `continuarDepoisDoInicio`, que checa a
          // versão aceita antes de liberar o app.
          if (ativo) await continuarDepoisDoInicio();
          return;
        }
        if (ativo) setStep("inicio");
      } catch (cause) {
        /**
         * Qualquer falha aqui **precisa sair de `indeciso`**. Nenhuma tela desenha nesse estado, e
         * o layout devolve `null` enquanto ele durar - então uma promessa rejeitada deixava o app
         * parado na splash azul para sempre, sem erro visível e sem saída.
         *
         * O destino é `inicio`, o mesmo de quem abre o app pela primeira vez: se não deu para ler
         * ficha, tratar como instalação nova é a suposição mais conservadora - pede de novo o que
         * já foi respondido, mas nunca libera o app pulando o consentimento.
         */
        console.error("Falha ao decidir a etapa inicial:", cause);
        if (ativo) setStep("inicio");
      }
    })();
    return () => {
      ativo = false;
    };
  }, [isDatabaseReady, continuarDepoisDoInicio]);

  /**
   * Restaura o backup **antes** de decidir o que perguntar.
   *
   * Num aparelho novo o banco está vazio, e perguntar primeiro "tem ficha? tem consentimento?"
   * mandaria preencher tudo de novo. Importando antes, o `continuarDepoisDoInicio` encontra a ficha e
   * pula direto para o que falta (em geral, só o consentimento da versão vigente).
   *
   * O erro sobe para a tela, que escreve a mensagem: este hook não conhece `Alert`.
   */
  const restaurarBackup = useCallback(async (): Promise<ResultadoDaImportacao | null> => {
    setRestaurando(true);
    try {
      const escolha = await escolherEImportarBackup();
      if (escolha.status === "cancelado") return null;
      await continuarDepoisDoInicio();
      return escolha.resultado;
    } finally {
      // `finally`: se a importação falhar, o overlay não pode ficar preso por cima da tela.
      setRestaurando(false);
    }
  }, [continuarDepoisDoInicio]);

  const acceptConsent = useCallback(async () => {
    // Voltar da ficha pro consentimento e aceitar de novo não pode gerar um segundo registro:
    // o que a LGPD exige é a prova de consentimento da versão vigente, e ela já existe.
    if (persistsLocally && !(await hasValidConsent())) {
      const consentRepository = new ConsentRepository();
      const now = new Date().toISOString();
      // Prova de consentimento persistida e versionada - é o registro que comprova o
      // cumprimento do art. 11 da LGPD (tratamento de dado sensível de saúde).
      await consentRepository.save({
        id: Crypto.randomUUID(),
        termsVersion: CURRENT_TERMS_VERSION,
        acceptedAt: now,
        updatedAt: now,
        syncedAt: null,
        deletedAt: null,
      });
    }
    // Cobre reconsentimento (termos mudaram de versão) de quem já tinha ficha preenchida -
    // não faz sentido pedir a ficha de novo só porque o texto legal mudou.
    setStep((await hasCompletedProfile()) ? "app" : "profile");
  }, []);

  const saveProfile = useCallback(async (draft: PatientProfileDraft) => {
    await savePatientProfileDraft(draft);
    setStep("app");
  }, []);

  // Volta pro início, e não direto pro consentimento: sem ficha nem consentimento o app está no
  // mesmo estado de uma instalação nova, e a escolha de começar ou restaurar um backup faz parte dele.
  useEffect(() => {
    restartListener = () => setStep("inicio");
    return () => {
      restartListener = null;
    };
  }, []);

  const canGoBack = PREVIOUS_STEP[step] !== null;

  /**
   * Retorno explícito entre as etapas da primeira execução. Existe porque a escolha de entrada
   * é arrependível: quem clicou em "Começar" precisa poder voltar e restaurar um backup sem
   * reinstalar o app. Nada é desfeito ao voltar - o consentimento já registrado
   * continua válido (ver `acceptConsent`), só a tela exibida muda.
   *
   * Heurística de Nielsen nº3 ("controle e liberdade do usuário"): saída de emergência clara
   * de um fluxo obrigatório.
   */
  const goBack = useCallback(() => {
    setStep((current) => PREVIOUS_STEP[current] ?? current);
  }, []);

  // No Android o botão físico de voltar precisa fazer a mesma coisa que o botão da tela -
  // sem isso ele fecharia o app no meio do onboarding, que é justamente o que o usuário não
  // espera. Só registramos o handler quando há pra onde voltar, pra não sequestrar o gesto
  // na tela de início (lá fechar o app é o comportamento correto).
  useEffect(() => {
    if (Platform.OS !== "android" || !canGoBack) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true; // evento consumido: impede o comportamento padrão de encerrar a activity.
    });
    return () => subscription.remove();
  }, [canGoBack, goBack]);

  return {
    step,
    restaurando,
    preparando,
    comecar: continuarDepoisDoInicio,
    restaurarBackup,
    acceptConsent,
    saveProfile,
    goBack,
    canGoBack,
  };
}

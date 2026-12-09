import { Redirect, useRouter } from "expo-router";

import { DiagnosticoScreen } from "@/telas/Diagnostico/DiagnosticoScreen";

/** A mesma condição que mostra o atalho em Ajustes - resolvida em compilação. */
const DISPONIVEL = __DEV__ || process.env.EXPO_PUBLIC_DIAGNOSTICO === "1";

/**
 * Na build de cliente a rota existe, porque vem do arquivo, mas não abre: sem esta guarda, esconder
 * o atalho em Ajustes ainda deixava a tela acessível por `mapillapp://diagnostico`.
 */
export default function DiagnosticoRoute() {
  const router = useRouter();

  if (!DISPONIVEL) return <Redirect href="/" />;

  return (
    <DiagnosticoScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/ajustes"))}
    />
  );
}

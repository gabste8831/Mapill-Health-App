
import { estilosDoTema, spacing, typography } from "@/shared/theme";

export const criarEstilos = estilosDoTema(({ cores }) => ({
  safeArea: {
    flex: 1,
    backgroundColor: cores.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.md,
    justifyContent: "center",
    gap: spacing.lg,
  },
  brand: {
    alignItems: "center",
    gap: spacing.sm,
  },
  brandSubtitle: {
    ...typography.bodyMd,
    color: cores.onSurfaceVariant,
    textAlign: "center",
    maxWidth: 400,
  },
  form: {
    alignItems: "center",
    gap: spacing.md,
  },
  // Largura máxima acompanhando a logo (os mesmos 220 do `LogoDoMapill`) - o botão de ação
  // fica visualmente ancorado à marca em vez de esticar a largura toda da tela.
  actionButtonWidth: {
    width: "100%",
    maxWidth: 350,
  },
  footer: {
    alignItems: "center",
  },
  footerDivider: {
    width: "100%",
    maxWidth: 350,
    height: 1,
    backgroundColor: cores.outlineVariant,
    opacity: 0.6,
    marginBottom: spacing.lg,
  },
  footerCaption: {
    ...typography.bodySm,
    color: cores.onSurfaceVariant,
    textAlign: "center",
    maxWidth: 350,
  },
  // Parece link, mas o alvo de toque continua com 44 de altura.
  importLink: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  importLinkLabel: {
    ...typography.label,
    color: cores.corDeDestaque,
    textDecorationLine: "underline",
  },
}));

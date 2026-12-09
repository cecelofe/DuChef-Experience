# Design Android — Material 3

## Navegação

- `app/client/_layout.android.tsx` usa Tabs com aparência Material 3.
- Ícones Material (`MaterialIcons`), indicador por estado ativo, elevação e altura nativa.
- Sem SF Symbols ou Liquid Glass.
- Rotas e deep links idênticos ao iOS/Web.

## Componentes

- Superfícies sólidas com elevação/tonal elevation.
- Tipografia sans-serif do sistema.
- Botões com 52 pt, estados pressionados e feedback de toque.
- Bottom sheets e filtros em sheet no mobile.
- Cores e tokens compartilhados com o Design System.

## Testes

- Bundle Android gerado com sucesso (`npx expo export --platform android`).
- **Emulator/ADB não disponíveis nesta máquina**; não houve execução nativa Android.
- Não declaramos Android visualmente aprovado sem execução.
- Bloqueador documentado em `MATRIZ_DISPOSITIVOS.md` e `TESTES_NATIVOS.md`.

## Pendências antes da aprovação Android

1. Executar em Pixel/Samsung com Android 14+ e TalkBack.
2. Validar edge-to-edge, navigation bar e back gesture.
3. Validar teclado, fontes ampliadas e orientação.
4. Ajustar tokens de elevação e ripple após teste real.

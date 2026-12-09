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
- **Executado no Android Emulator API 36 / Android 16**, 1080×1920, Expo Go 58.
- Bundle Android (Hermes) também gerado com sucesso.
- TalkBack ativado e foco acessível verificado; fonte do sistema em 1,3× testada.
- Não testado em Samsung Galaxy/Pixel físico; aprovação Android fica pendente de hardware real.

## Pendências antes da aprovação Android

1. Executar em Pixel/Samsung com Android 14+ e TalkBack.
2. Validar edge-to-edge, navigation bar e back gesture.
3. Validar teclado, fontes ampliadas e orientação.
4. Ajustar tokens de elevação e ripple após teste real.

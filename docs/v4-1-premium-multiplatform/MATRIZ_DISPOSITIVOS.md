# Matriz de dispositivos

## Executado

| Plataforma | Dispositivo/ambiente | Dimensão | Resultado |
|---|---|---|---|
| iOS | iPhone 18 Pro, iOS 27.2, Expo Go 58.0.7 | 402×874 pt aprox. | Entrada, Home, Explorar, Chef, Admin executados; NativeTabs e Liquid Glass presentes |
| Web | Chromium headless | 1440×900 | Entrada, Home, Explore, Chef, Admin capturados |
| Web | Chromium headless | 390×844 | Capturado |
| Web | Chromium headless | 834×1194 | Capturado |
| Web | Chromium headless | 1194×834 (paisagem tablet) | Capturado |
| Web | Playwright matriz | 320×568 até 1920×1080, 15 viewports | Regressão de overflow em execução |
| Android | Android Emulator API 36 / Android 16 | 1080×1920 | Entrada, Home, Explorar, Chef e Admin executados; TalkBack e fonte 1,3× testados |

## Bloqueado / não executado

- **Android nativo**: executado no emulador API 36/Android 16; hardware Samsung/Pixel físico não disponível.
- **iPad nativo**: Expo Go instalado, mas o iOS solicitou confirmação “Abrir com Expo Go?” sem automação de toque disponível. Evidência de tablet é Web.
- **Samsung Galaxy S24 Ultra / Pixel físico**: não disponíveis; emulador Android 16 executado.
- **Safari, Firefox, Edge**: não executados; regressão em Chromium.
- **iPhone compacto/Pro Max**: não executados individualmente nesta rodada; matriz Web cobre larguras, e o iPhone 18 Pro cobre o layout nativo principal.

## Próximos passos após aprovação

1. Executar Android em Pixel/Samsung com TalkBack.
2. Executar iPad em modo retrato/paisagem e multitarefa.
3. Executar iPhone compacto e Pro Max com Dynamic Type ampliado.
4. Capturar Safari/Firefox/Edge.

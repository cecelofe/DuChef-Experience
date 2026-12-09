# Matriz de dispositivos

## Executado

| Plataforma | Dispositivo/ambiente | Dimensão | Resultado |
|---|---|---|---|
| iOS | iPhone 18 Pro, iOS 27.2, Expo Go 58.0.7 | 402×874 pt aprox. | Entrada, Home, Explorar, Chef, Admin executados; NativeTabs e Liquid Glass presentes |
| Web | Chromium headless | 1440×900 | Entrada, Home, Explore, Chef, Admin capturados |
| Web | Chromium headless | 390×844 | Capturado |
| Web | Chromium headless | 834×1194 | Capturado |
| Web | Playwright matriz | 320×568 até 1920×1080, 15 viewports | Regressão de overflow em execução |
| Android | Bundle JS | — | Build gerado; sem Emulator/ADB |

## Bloqueado / não executado

- **Android nativo**: `adb` e `emulator` ausentes. Não declaramos aprovação Android.
- **iPad nativo**: Expo Go instalado, mas o iOS solicitou confirmação “Abrir com Expo Go?” sem automação de toque disponível. Evidência de tablet é Web.
- **Samsung Galaxy S24 Ultra / Pixel**: não disponíveis.
- **Safari, Firefox, Edge**: não executados; regressão em Chromium.
- **iPhone compacto/Pro Max**: não executados individualmente nesta rodada; matriz Web cobre larguras, e o iPhone 18 Pro cobre o layout nativo principal.

## Próximos passos após aprovação

1. Executar Android em Pixel/Samsung com TalkBack.
2. Executar iPad em modo retrato/paisagem e multitarefa.
3. Executar iPhone compacto e Pro Max com Dynamic Type ampliado.
4. Capturar Safari/Firefox/Edge.

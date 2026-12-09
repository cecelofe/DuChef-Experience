# Testes nativos

## iOS Simulator

- Dispositivo: iPhone 18 Pro, iOS 27.2.
- Runtime: Expo Go 58.0.7, Metro SDK 58.
- Rotas executadas: entrada, `/client`, `/client/explore`, `/chef/chef-1`, `/admin`.
- Resultado: app abriu, NativeTabs renderizou, Liquid Glass nativo apareceu na tab bar e nos controles flutuantes.
- Deep links funcionaram para `/client`, `/client/explore`, `/chef/chef-1`, `/admin`.
- Modo claro e escuro capturados.
- Sem crash de `expo-glass-effect` no iOS 27.2.

## Android

- SDK encontrado em `/opt/homebrew/share/android-commandlinetools` e AVD `DuChef_API36`.
- Executado no Android Emulator API 36 / Android 16, 1080×1920, Expo Go 58.
- Entrada, Home, Explorar, Chef e Admin capturados nativamente.
- TalkBack ativado: foco acessível verde visível na localização.
- Fonte do sistema em 1,3× validada sem overflow horizontal.
- Bundle Android Hermes também gerado (4,4 MB).
- Hardware Samsung/Pixel físico não disponível; aprovação Android permanece pendente de aparelho real.

## iPad

- Expo Go instalado no iPad Pro 11" simulado.
- O iOS mostrou confirmação de abertura de deep link; sem ferramenta de toque automatizada, a captura nativa ficou bloqueada.
- Evidência de tablet é Web responsiva.

## Observação

A aprovação técnica (build, typecheck, testes) não substitui a aprovação visual do proprietário. Esta entrega está no checkpoint de seis telas para revisão.

# Guia de Execução — DuChef V3.5

## Requisitos

- Node.js 24 (testado) · npm 11
- Xcode/iOS Simulator 27.2 (opcional, nativo)
- Navegador Chromium para Playwright

## Instalação

```bash
cd ~/Downloads/DuChef-V3.5
npm install
```

## Desenvolvimento web

```bash
npm run web
# ou
npx expo start --web
```

A porta padrão do Metro é `8081`. A V3.5 foi validada com export estático em `:8090`.

## Export e E2E

```bash
npx expo export --platform web
npx playwright test
```

O Playwright sobe automaticamente um servidor em `http://127.0.0.1:8090` servindo `dist/`.

## Qualidade

```bash
npm run typecheck
npm run lint
npm test
```

## Relay DuChef Live (opcional)

```bash
node server/duchef-live-relay.mjs
# porta padrão 8091
```

O app só usa o relay se `EXPO_PUBLIC_DUCHEF_LIVE_RELAY` estiver definido no build:

```bash
EXPO_PUBLIC_DUCHEF_LIVE_RELAY=http://127.0.0.1:8091 npx expo start --web
```

Sem essa variável, o app permanece 100% local e mostra “Relay local não configurado”.
Tokens de publicação e leitura são distintos; sessões existentes não são sobrescritas.

## Providers reais (stub)

```bash
EXPO_PUBLIC_DUCHEF_PROVIDER=api npm run web
```

Nesta missão o modo `api` falha de forma explícita (`ProviderNotConfiguredError`) — não há backend conectado. Use `demo` (padrão).

## Demo Center e reset

- Abra `/demo-center` pela home, entrada ou perfil.
- “Restaurar demonstração” apaga apenas as chaves demo do AsyncStorage e reinicia a sacola.
- Nenhum reset toca dados fora do app.

## Backup

```bash
cd ~/Downloads
zip -r "DuChef-Backups/DuChef-V3.5-$(date +%F).zip" DuChef-V3.5 \
  -x "DuChef-V3.5/node_modules/*" -x "DuChef-V3.5/dist/*"
shasum -a 256 DuChef-Backups/DuChef-V3.5-$(date +%F).zip
```

Backup V3 anterior: `DuChef-Backups/DuChef-V3-smart-marketplace-360-2026-12-01.zip` (SHA `91746fc3…6d52e5`).

## Portas

| Serviço | Porta |
|---|---|
| Expo/Metro | 8081 |
| Export web E2E | 8090 |
| Relay SSE | 8091 |
| Script de evidências | 8093 (temporário) |

## Troubleshooting

- **Cliques perdidos em E2E**: aguarde a hidratação; a V3.5 bloqueia a UI até `hydrated`.
- **Sidebar estreita/larga**: tokens `Layout.sidebarWidth`; React Navigation aplica `minWidth`.
- **Overflow horizontal**: use `ResponsiveGrid` e `ScreenScroll`; não fixe larguras.
- **Dataset**: geração determinística; limpe o AsyncStorage para ver a base inicial.
- **Imagens externas**: fallback elegante `CleanImage`; sem rede, aparecem placeholders.

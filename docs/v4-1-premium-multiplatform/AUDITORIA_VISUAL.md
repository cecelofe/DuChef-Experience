# Auditoria visual — antes do redesign

## Método

- Capturas reais Web em 1440×900, 390×844 e 834×1194 com Playwright.
- Capturas reais iOS no iPhone 18 Pro (iOS 27.2) com Expo Go.
- Rotas fundamentais: entrada, Home, Explorar, Perfil do chef, navegação e Admin.
- Nada foi concluído apenas por screenshot Web em viewport de celular.

## Problemas identificados

1. **Entrada**: pilha de cards genéricos, texto institucional longo, sem hierarquia editorial; a mesma composição em Web e iOS.
2. **Home**: quantidade excessiva de módulos e seções, cards com contornos, chamadas duplicadas e navegação pouco previsível. O usuário não identificava rapidamente a ação “contratar chef”.
3. **Categorias**: fileira de botões e ícones com pesos diferentes, sem linguagem gastronômica premium consistente.
4. **Cards**: fotografia com proporção variável, metadados espremidos, botões e coração concorrendo com o card; bordas e superfícies genéricas.
5. **Explorar**: filtros abertos permanentemente, controles de formulário web no celular, mapa e lista sem hierarquia clara.
6. **Perfil do chef**: página longa, cabeçalho e conteúdo desconectados, CTA diluído; fotos sem tratamento editorial.
7. **Navegação**: `Tabs` JavaScript também no iOS, sem NativeTabs nem Liquid Glass; ícones Ionicons genéricos; barra sem relação com a plataforma.
8. **Admin**: cabeçalho duplicado, chips de RBAC extensos, dashboard com aparência de painel empresarial genérico.
9. **Tipografia**: uma única fonte Plus Jakarta em todas as plataformas, sem SF Pro no iOS nem Roboto no Android.
10. **Espaçamento e safe area**: rolagem extensa, ações inferiores sem tratamento consistente, conteúdo sob barras nativas.

## Evidências “antes”

- `before/desktop/01-entry.png` … `06-admin-dashboard.png`
- `before/mobile/…`
- `before/tablet/…`
- `before/ios/01-entry.png`, `02-home.png`, `03-explore.png`, `04-chef.png`, `06-admin-dashboard.png`

## Direção adotada

- Menos densidade, mais fotografia e hierarquia.
- Verde floresta + branco quente + grafite + dourado discreto.
- Cantos amplos, sombras suaves, sem excesso de bordas.
- SF Pro no iOS; Roboto no Android; tipografia de sistema na Web.
- Navegação nativa no iOS; Material 3 no Android; sidebar/tab bar responsiva na Web.
- Seis telas fundamentais primeiro; nenhuma replicação em massa antes da aprovação.

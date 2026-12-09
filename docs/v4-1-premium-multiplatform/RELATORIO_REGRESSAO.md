# Relatório de regressão

## Comandos

```bash
npx tsc --noEmit
npm run lint
npm test
npx expo export --platform web
npx expo export --platform android
npx playwright test
```

## Resultados

- TypeScript: **OK**.
- ESLint: **OK**, zero erros e zero warnings.
- Testes de domínio: **27/27**.
- Bundle Web: **OK**.
- Bundle Android: **OK** (Hermes 4.4 MB).
- E2E: **36/36** testes passaram em execução integral de 8,8 min, incluindo 47 cenários, 29 módulos Admin, responsive 15 viewports e fluxos V4.
- Cenários Demo Center: 47 preservados.
- Matriz Web 320–1920: preservada.

## O que foi preservado

- 29 módulos administrativos e suas ações.
- 92 tabelas SQL, migrações, RLS e exportação/importação (sem alteração nesta missão).
- Persistência local, financeiro, segurança, permissões e providers.
- Rotas, deep links, testes e 47 cenários.
- Backups e tags anteriores; PRs #6 e #7.

## Falhas encontradas e corrigidas durante o redesign

- Barra inferior do perfil do chef quebrava no mobile (texto vertical); corrigida com layout em duas linhas.
- Ícones de topo do iOS ficaram empilhados; `GlassContainer` recebeu direção horizontal.
- Conteúdo ficava atrás da NativeTabs; padding inferior iOS ajustado.
- Marca da entrada desktop ficou escura sobre foto; contraste corrigido.
- Categorias truncadas; labels curtos explícitos.
- Texto de localização exigido pelo E2E preservado (“Atendendo … e arredores”).
- Toast de sacola preservado com a mensagem original.

## Pendências

- Android nativo e iPad nativo bloqueados por ambiente.
- Aprovação visual do proprietário.

# DuChef V4 — Offline Complete Admin & SQL Migration Ready

**Branch:** `feature/duchef-v4-offline-admin-sql`
**Worktree:** `~/Downloads/DuChef-V4-Offline`
**Base aprovada:** `quality/duchef-v3-5-final-gate` @ `60473ff05902f0ce8a26ba5d1b47518c501cbb0c`
**Aplicativo:** Expo SDK 58 / React Native 0.88 / React Native Web
**Modo:** 100% demonstrativo e offline. Nenhum banco, PSP, API externa ou serviço real conectado.

## Entregas principais

- Auditoria funcional do cliente, Pro, Admin, entregador, empresas, família, eventos/equipes, sacola, agenda, financeiro, benefícios, chat, Live, segurança e Demo Center.
- Admin modular com **29 módulos** e componentes compartilhados (busca, tabela responsiva, paginação, filtros, modais, confirmações, detalhes, gráficos SVG).
- **Dashboard executivo** com recortes por período, cidade e modalidade; GMV, receita, ticket médio, cancelamentos, clientes ativos e gráficos derivados dos dados.
- Novos módulos: **Pedidos**, **Entregadores**, **Eventos & Equipes**, **Empresas**, **Catálogo**, **Campanhas** e **Dados & Migração**.
- Persistência local tipada V4 (`DemoDataContext`) para famílias, empresas, eventos, equipes, campanhas, vales, fidelidade, estoque, receitas, sacola, chamados, entregadores, configurações, auditoria e histórico de exportações.
- Integrações reais de demonstração: Home com campanha, Família, Benefícios, Sacola, Eventos/Equipes, Painel do entregador e Estoque/Fichas técnicas do Pro.
- Pacote SQL em `database/`: **13 migrações**, **92 `CREATE TABLE`**, **95 políticas RLS**, **9 views**, funções/triggers, seeds de referência e seed demo opcional.
- Exportação JSON/CSV/SQL no app, UUID determinístico, validação, dry-run, checksum e histórico local.
- **47 cenários** no Demo Center (42 da V3.5 preservados + 5 novos).
- **24 testes de domínio** e **32 testes E2E**; Web export gerado; evidências em screenshots.

## Limitações declaradas

- **SQL executado em PostgreSQL 17.6 descartável local** (container Supabase, 2026-12-09): schema, RLS genérica, seed, integridade, financeiro e RLS passaram; `INSTALL_SUPABASE.sql` e RLS Supabase também passaram com JWT simulado. Não houve execução em PostgreSQL 14/15/16, Supabase Cloud ou banco remoto. O container foi destruído.
- Android Emulator/ADB não está disponível; iOS Simulator existe, mas a V4 não foi reexecutada nele nesta rodada. A evidência visual V4 é Web (desktop/tablet/mobile viewport).
- Nenhum dado real, pagamento real, Supabase Cloud, PostgreSQL remoto ou API externa foi usado.
- Serviços futuros (Asaas, Maps, Expo Push, Resend, Gemini, DeepSeek, ViaCEP, WhatsApp, Storage, monitoramento) estão apenas documentados e tipados.

## Como validar

```bash
npm install
npx tsc --noEmit
npm run lint
npm test
npx expo export --platform web
npx playwright test
```

O servidor de E2E usa a porta **8090** e o build em `dist/`.

## Documentos

1. [Auditoria do sistema](AUDITORIA_SISTEMA.md)
2. [Matriz de funcionalidades](MATRIZ_FUNCIONALIDADES.md)
3. [Admin modular e dashboard](ADMIN_MODULOS.md)
4. [Persistência local](PERSISTENCIA_LOCAL.md)
5. [Regras de negócio e motores](REGRAS_NEGOCIO_MOTORES.md)
6. [SQL e migração](SQL_MIGRACAO.md)
7. [Exportação e importação](EXPORTACAO_IMPORTACAO.md)
8. [RBAC, segurança e LGPD](RBAC_SEGURANCA_LGPD.md)
9. [APIs futuras](APIS_FUTURAS.md)
10. [Testes e evidências](TESTES_E_EVIDENCIAS.md)
11. [Demo Center e 47 cenários](DEMO_CENTER_47_CENARIOS.md)
12. [Backlog de produção](BACKLOG_PRODUCAO.md)
13. [Checkpoints](CHECKPOINTS_PROGRESSO.md)
14. [Entrega, backup e manifesto](ENTREGA_BACKUP_MANIFESTO.md)
15. [Diagrama ER](ER_DIAGRAM.md)

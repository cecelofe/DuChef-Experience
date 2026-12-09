# Relatório final — V4 Final Integrity

## Escopo

Auditoria independente da V4 aprovada (`a27730e`), em worktree próprio `~/Downloads/DuChef-V4-QA`, branch `quality/duchef-v4-final-integrity`. Sem merge, sem banco remoto, sem API externa e sem alteração em outros projetos.

## Correções efetivas

- Exportação com SHA-256 real, serialização canônica, UUID v5, manifesto por entidade e rejeições explícitas.
- SQL de importação com upsert apenas das colunas presentes, por `id`, sem `ON CONFLICT DO NOTHING`.
- Snapshot local com checksum, prévia, validação e aplicação após confirmação.
- Campanha do Admin reflete na Home via prioridade editável.
- Empresa ativa do Admin aparece nos eventos corporativos.
- Pedido da sacola cria assignment e aparece na fila do entregador.
- Ficha técnica do Pro exibe disponibilidade derivada do estoque.
- RLS reforçada: recursão de `company_users`, aprovação de chef, campos de perfil, verificação, entregador encerrado, financeiro e grants.
- Gerador reproduzível dos arquivos SQL consolidados.

## Validação

- 27 testes de domínio.
- **36/36 testes E2E** executados; 47 cenários; iOS Home/Admin capturados.
- 47 cenários Demo Center.
- PostgreSQL 15/16/17 descartáveis locais: schema, RLS, hardening, seeds, integridade, financeiro, segurança e round-trip.
- Backup/restore validado.
- Nenhum SQL remoto executado.

## Pendências declaradas

- Cadastro/edição completa de clientes, profissionais e catálogo no Admin permanece parcial; ver `MATRIZ_ACOES.md`.
- Suporte ainda não notifica cliente por push/e-mail.
- Integrações reais (PSP, mapas, push, IA, storage) não foram conectadas.
- iOS Simulator executado (Home/Admin); Android não executado por ausência de Emulator/ADB.
- Testes de trigger Supabase cobrem os fluxos principais com JWT simulado, não todos os papéis.

## Entrega

- Pacote SQL: `DuChef-V4-Final-Integrity-SQL-2026-12-09.zip`.
- Backup completo do app: separado, com manifesto SHA-256.
- Branch e PR independentes; sem merge automático.
- Commit/PR/hash finais registrados na resposta de entrega e no PR.

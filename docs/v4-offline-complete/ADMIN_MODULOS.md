# Admin modular, dashboard e permissões

## Componentes compartilhados

`src/components/admin/AdminUI.tsx`:

- `AdminModuleHeader` — cabeçalho de módulo com kicker, subtítulo e ações.
- `AdminToolbar` — busca controlada.
- `AdminTable<T>` — tabela desktop, cards em telefone, paginação e estado vazio.
- `AdminPagination`, `AdminFilterChips`, `AdminDetailModal`, `AdminConfirmModal`.
- `AdminBarChart` — SVG sem dependência externa, valores derivados.
- `InfoRow`, `AdminSection`, `StatusPill` (reutilizado do design system).

## 29 módulos

**Operação:** Visão geral, Clientes, Profissionais, Verificação, Serviços (13), Reservas, **Pedidos**, Entregas, **Entregadores**, **Eventos & Equipes**, **Empresas**, Live Operacional.
**Gestão de valores:** Financeiro, Comissões, Repasses demo, Cancelamentos, Estornos demo.
**Marketplace:** Cupons, Categorias, **Catálogo**, **Campanhas**, Avaliações.
**Suporte & disputas:** Suporte, Denúncias, Disputas.
**Conformidade:** Auditoria, Segurança.
**Plataforma:** Configurações, **Dados & Migração**.

## Dashboard executivo

- Filtros por período (30/90/365 dias ou tudo), cidade e modalidade.
- KPIs derivados de `overviewBookings`: GMV, comissões, ticket médio, reservas no recorte, cancelamentos, clientes ativos e repasses pendentes.
- Gráfico de GMV mensal (6 meses) e distribuição por status.
- Nenhum indicador é um número decorativo independente: todos vêm das coleções.
- O recorte preserva os textos E2E existentes (“Volume total (GMV)”, “GMV Demonstrativo”).

## Módulos novos

| Módulo | Operações |
|---|---|
| Pedidos | Unifica reservas, sacola, propostas e eventos; busca/status/paginação; detalhes; cancelamento e avanço com transições válidas; CSV |
| Entregadores | Cadastro, status, fila, atribuição, aceite, retirada, rota, entrega/falha, PIN, ganhos, CSV, auditoria |
| Eventos & Equipes | Criação de evento, equipes/funções, status, detalhes, CSV, auditoria |
| Empresas | Criar/editar, suspender/ativar, centros de custo, usuários, filiais, CSV, auditoria |
| Catálogo | Visão somente leitura de categorias/pratos/taxas, sem exclusão destrutiva |
| Campanhas | Criar/editar, ativar/pausar/encerrar, prévia na Home, CSV |
| Dados & Migração | Inventário, validação, export JSON/CSV/SQL, dry-run, histórico, guia e APIs futuras; banner permanente de ausência de banco externo |

## RBAC

- Papéis: `super_admin`, `operacoes`, `financeiro`, `atendimento`, `marketing`, `verificacao`, `seguranca`, `auditoria`, `suporte_seguranca`.
- `ADMIN_ROLE_MODULES` controla módulos visíveis.
- `canAdminPerform(role, resource, action)` controla ações sensíveis.
- Exemplos: auditoria lê/exporta e não altera; financeiro vê financeiro/exporta migração e não cria empresas; marketing gerencia campanhas e não vê financeiro.
- A matriz do app deve ser replicada no backend; RLS é a última linha de defesa no SQL.

## Evidências

- `e2e/quality-gate-permissions.spec.ts` — módulos, filtros, isolamento, Live, eventos, cozinha.
- `e2e/v4-offline.spec.ts` — exportação, empresa, família, estoque e entregador.
- `docs/complete-experience-v3-5/quality-gate/screenshots/*/30…35-*.png`.

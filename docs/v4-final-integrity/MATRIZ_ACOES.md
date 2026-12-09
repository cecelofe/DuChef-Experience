# Matriz de ações administrativas

Legenda: **F** funcional; **P** parcial; **A** ausente; **S** simulada; **I** dependente de integração futura.

| Módulo | Cadastro | Edição | Arquivar/Status | Busca/Filtro | Paginação | Detalhe | Permissão | Export | Auditoria | Persistência | Estado |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Visão geral | — | — | — | F (período/cidade/modalidade) | — | F | F | — | — | F (derivado) | F |
| Clientes | A | A | F (ativar/inativar) | F | P | F | F | — | P | F | P |
| Profissionais | A | A | F (aprovar/suspender) | F | P | F | F | — | P | F | P |
| Verificação | A | A | F (revisão) | F | P | F | F | — | P | F | F |
| Serviços (13) | A | A | P | F | — | F | F | — | — | F | P |
| Reservas | A | P | F (status/pagamento) | F | P | F | F | — | P | F | F |
| Pedidos | A | P | F (cancelar/avançar) | F | F | F | F | F | F | F | F |
| Entregas | A | A | F (status) | F | P | F | F | — | P | F | P |
| Entregadores | F | F | F | F | F | F | F | F | F | F | F |
| Eventos & Equipes | F | P | F | F | P | F | F | F | F | F | P/F |
| Empresas | F | F | F (suspender/ativar) | F | F | F | F | F | F | F | F |
| Live Operacional | — | — | P | F | — | F | F | — | — | S | S/P |
| Financeiro | — | — | S | F | P | F | F | F | P | S | S |
| Comissões | A | S | S | F | — | F | F | — | P | S | S/P |
| Repasses demo | — | — | S (marcar pago demo) | F | P | F | F | — | P | S | S |
| Cancelamentos | — | — | F (leitura/ação demo) | F | P | F | F | — | P | F | F/P |
| Estornos demo | — | — | S | F | P | F | F | — | P | S | S |
| Cupons | F | P | F (ativar/desativar) | F | P | F | F | — | P | F | F |
| Categorias | A | A | F (ativar/desativar) | F | — | F | F | — | P | F | P |
| Catálogo | A | A | A | F | — | F | F | — | — | F (leitura) | P |
| Campanhas | F | F | F (ativar/pausar/encerrar) | F | P | F | F | F | F | F | F |
| Avaliações | A | A | F (moderar) | F | F | F | F | — | P | F | P |
| Suporte | A | P | F (reabrir/encerrar) | F | P | F (thread) | F | — | P | F | F/P |
| Denúncias | A | A | F | F | P | F | F | — | P | F | P |
| Disputas | A | A | F | F | P | F | F | — | P | F | P |
| Auditoria | — | — | — | F | P | F | F | — | F | F | F |
| Segurança | — | — | F (bloqueios demo) | F | P | F | F | — | P | F | P/F |
| Configurações | — | F (toggles/versão) | F | — | — | F | F | — | F | F | F |
| Dados & Migração | — | — | — | — | — | F | F | F (JSON/CSV/SQL/schema/snapshot) | F | F | F |

## Regras transversalmente verificadas

- Ações sensíveis exigem `canAdminPerform`; auditoria não altera, financeiro não cria empresa, marketing não acessa financeiro.
- Alterações persistem em `DemoDataContext` e sobrevivem a reload.
- Exportações não contêm credenciais e não fazem upload.
- Ações fora do escopo são declaradas como futuras, não simuladas silenciosamente.
- Nenhuma exclusão destrutiva de histórico foi introduzida.

# Regras de negócio e motores compartilhados

## Reservas e agenda

- Estados principais: `solicitado → proposta_recebida → aceito → pago_simulado → preparo → em_andamento → concluido`, com variações de entrega e cancelamento/reembolso.
- Preparo/execução só é permitido com `payment_status = simulado_pago`.
- Janela do chef = preparo + duração + deslocamento; o SQL usa `EXCLUDE USING gist` para impedir sobreposição.
- Cancelamento não apaga histórico; gera status e lançamento compensatório.
- Idempotência em pagamentos, aceites, saques, repasses e cancelamentos repetidos.

## Sacola e pedidos

- Totais: `subtotal = Σ itens`; `total = subtotal + entrega + taxa − desconto`.
- Checkout grava `cartOrders` com snapshot imutável de itens/preços.
- Admin → Pedidos unifica reservas, sacola, propostas e eventos; transições inválidas são bloqueadas.
- Modo de atendimento: entrega do chef, entrega parceira demo ou retirada.

## Eventos e equipes

- `generateQuotes` cria evento + equipe, funções e código.
- `teamId` é vinculado ao evento; o status da equipe evolui `formacao → confirmada → concluida`.
- Admin pode criar evento e atualizar equipe/funções, com CSV e auditoria.

## Benefícios, cupons e fidelidade

- Cupom: tipo percentual/fixo, mínimo, desconto máximo, limite global e por usuário, validade, categorias/chefs e regra de custeio.
- Fidelidade: crédito/resgate com ledger local e extrato; pontos da cliente Camila = 101 (preserva o E2E).
- Vales: emissão, saldo e histórico; resgates de demonstração não movimentam dinheiro real.
- Concorrência: a versão de produção deve reservar cupom no servidor e validar novamente no checkout.

## Estoque, receitas e compras

- Item: categoria, unidade, quantidade, mínimo, custo unitário.
- Lote: código, validade, quantidade; alerta de vencimento em 7 dias.
- Movimentos: entrada, saída, ajuste, perda, consumo.
- Ficha técnica: rendimento, tempo, ingredientes, etapas, alergênicos.
- Lista de compras derivada de itens abaixo do mínimo; nenhuma compra real.

## Entregas

- Fila → aceite → retirada → em rota → entregue/falha.
- PIN demonstrativo exibido no app; em produção deve ser hash e conhecido apenas pelo cliente.
- Tentativas, ausência, reagendamento e ganhos simulados.
- Nenhuma transportadora/logística real é acionada.

## Live

- Modos `demo` e `real_gps`; demo é o padrão.
- Sessão tem token de acesso/publicação com hash, participantes, retenção e encerramento.
- GPS real é opcional e honesto: sem fix, o app não inventa posição.
- Mapa é ilustrativo quando `map_illustrative = true`.

## Financeiro

- Valores em centavos; comissão + líquido = bruto; total = bruto + taxa − desconto.
- Precedência de comissão: chef > modalidade > categoria > plataforma.
- Repasse idempotente; ledger append-only; conciliação compara reserva, pagamento e payout.
- Relatórios SQL: `v_admin_gmv`, `v_admin_financial_reconciliation`, `v_admin_pending_payouts`.

## Notificações e atendimento

- Preferências por canal/tipo (reservas, propostas, pagamentos, Live, atrasos, suporte, marketing).
- Ticket: aberto → respondido → fechado/reaberto; mensagem interna não aparece ao cliente.
- Thread persistida localmente no Admin; suporte de produção deve usar outbox/notificações.

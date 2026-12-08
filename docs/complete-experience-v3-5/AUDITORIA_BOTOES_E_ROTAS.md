# Auditoria de Botões e Rotas — V3.5

Evidências automatizadas: `npx playwright test` (14 testes) e `npm test` (22 testes de domínio). Ações sem teste automatizado foram inspecionadas no código e exercitadas manualmente no build web.

## Rotas

| Rota | Tela | Status | Acesso |
|---|---|---|---|
| `/` | Entrada/perfis | Funcional | Pública |
| `/onboarding` | Preferências | Funcional | Pública |
| `/client` | Home | Funcional | Tab |
| `/client/explore` | Explorar | Funcional | Tab/param `q`, `category`, `view` |
| `/client/bookings` | Pedidos | Funcional | Tab/param `tab` |
| `/client/messages` | Chat lista | Funcional | Tab |
| `/client/profile` | Perfil/LGPD | Funcional | Tab |
| `/find-chef` | Recomendador | Funcional | Stack |
| `/chef/[id]` | Perfil | Funcional | Stack |
| `/experience/[id]` | Experiência | Funcional | Stack |
| `/booking/new` | Wizard | Funcional | Stack/params chefId, menuId, date |
| `/booking/[id]` | Reserva | Funcional | Stack |
| `/chat/[id]` | Conversa | Funcional | Stack |
| `/live/[bookingId]` | DuChef Live | Funcional/demo | Stack |
| `/help` | Central de ajuda | Funcional | Stack/param bookingId |
| `/pro` | Hoje | Funcional | Tab |
| `/pro/agenda` | Agenda | Funcional | Tab |
| `/pro/services` | Serviços | Funcional | Tab |
| `/pro/messages` | Mensagens | Funcional | Tab |
| `/pro/profile` | Perfil Pro | Funcional | Tab |
| `/kitchen` | Modo cozinha | Demonstrativa | Stack |
| `/admin` | Painel | Funcional | Stack/param module |
| `/demo-center` | Demo Center | Funcional | Stack |
| `/cart` | Sacola/checkout | Demonstrativa | Stack |
| `/agora` | DuChef Agora | Demonstrativa | Stack |
| `/events` | Eventos/Equipes/Empresas | Demonstrativa | Stack/param mode |
| `/family` | Família/Chef fixo | Funcional/demo | Stack |
| `/benefits` | Benefícios | Demonstrativa | Stack |

## Matriz de ações essenciais

| Tela | Ação | Resultado observado | Evidência |
|---|---|---|---|
| Entrada | Entrar como Cliente | `/client` | E2E V2-1 |
| Home | Buscar | abre Explorar com `q` | Manual |
| Home | Trocar localização | perfil atualizado + toast | E2E V2-1 |
| Home | Notificações | modal lista e marca lidas | Manual |
| Home | Sacola | abre `/cart` | E2E V3.5-2 |
| Home | Atalhos de jornadas | navega para cada módulo | Manual |
| Explorar | Filtros/ordenação | lista recalculada | Manual |
| Explorar | Comparar/favoritar | seleção respeitada | Manual |
| Explorar | Carregar mais | +24 cards | Manual |
| Perfil | Abas internas | troca conteúdo sem rolagem total | E2E V3.5-2 |
| Perfil | Adicionar prato à sacola | item persistido + toast | E2E V3.5-2 |
| Perfil | Contratar chef | wizard | E2E V2-3 |
| Wizard | Continuar/Voltar | etapas 1→4 | E2E V2-3 |
| Wizard | Aplicar cupom | desconto recalculado | E2E V2-3 |
| Wizard | Enviar solicitação | reserva `solicitado` | E2E V2-3 |
| Reserva | Simular aceite | status `aceito` | E2E V3-1 |
| Reserva | Confirmar pagamento | `pago_simulado` idempotente | E2E V3-1 |
| Reserva | Cancelar | `cancelado` + estorno demo | E2E V2-3 |
| Live | Iniciar demo | sessão ativa | E2E V3-1 |
| Live | Avançar rota | distância atualizada | E2E V3-1 |
| Live | Validar PIN | entrega concluída | E2E V3-1 |
| Live | Simular rede | estado offline/lento visível | Manual |
| Admin | Trocar módulo | conteúdo muda | E2E V2-4/V3-3 |
| Admin | Trocar RBAC | módulos filtrados | E2E V3-3 |
| Admin | Ações financeiras | repasses/pagamentos demo | Manual |
| Demo Center | Iniciar cenário | rota/perfil corretos | E2E V3.5-1 |
| Demo Center | Restaurar | reset com confirmação | Manual |
| Sacola | Revisar/confirmar | pedido demo + código | E2E V3.5-2 |
| Agora | Solicitar | aceite após ~2s | E2E V3.5-3 |
| Família | Criar recorrência | código REC gerado | E2E V3.5-4 |
| Benefícios | Gerar vale/indicar | código local + compartilhar | Manual |

## Botões sem ação real declarados

- Compartilhamentos usam `Share` nativo/web; quando indisponível, exibem toast de limitação.
- QR Code é ilustrativo e não escaneável.
- Voz no Modo Cozinha é simulada explicitamente.
- Exportação de dados é JSON local (LGPD demo), não PDF assinado.
- Integrações de pagamento/mapa/notificação reais não estão conectadas.

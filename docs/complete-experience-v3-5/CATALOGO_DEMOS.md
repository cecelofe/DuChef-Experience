# Catálogo de Cenários — Demo Center

Rota: `/demo-center` · Implementação: `app/demo-center.tsx` · 42 cenários.

Cada cenário define grupo, perfil inicial, ícone, descrição, rota e, quando aplicável, estado de rede. O lançamento troca o perfil ativo, registra o cenário e navega para a jornada real do aplicativo.

## Cliente (23)

| ID | Cenário | Rota |
|---|---|---|
| cliente-novo | Cliente novo | `/onboarding` |
| cliente-historico | Cliente com histórico | `/client/bookings` |
| busca-chef | Busca de chef | `/client/explore` |
| contratacao-imediata | Contratação imediata | `/agora` |
| orcamento-concorrente | Orçamento concorrente | `/client/bookings?tab=proposals` |
| evento-completo | Evento completo | `/events` |
| equipe | Contratação de equipe | `/events?mode=team` |
| pedido-refeicao | Pedido de refeição | `/cart` |
| carrinho | Carrinho e checkout | `/cart` |
| cupom | Cupom e benefícios | `/benefits` |
| pagamento-simulado | Pagamento simulado | `/booking/:id` |
| pagamento-aprovado | Pagamento aprovado | `/booking/:id` |
| chef-fixo | Chef fixo | `/family` |
| familia | DuChef Família | `/family` |
| empresa | DuChef Empresas | `/events?mode=company` |
| restricao-alimentar | Restrição alimentar | `/find-chef` |
| pedido-concluido | Pedido concluído | `/booking/:id` |
| avaliacao | Avaliação | `/booking/:id` |
| cancelamento | Cancelamento | `/booking/:id` |
| estorno | Estorno | `/client/bookings?tab=history` |
| problema-entrega | Problema de entrega | `/help?bookingId=…` |
| suporte | Suporte | `/help` |
| privacidade | Privacidade e LGPD | `/client/profile` |

## Profissional (8)

| ID | Cenário | Rota |
|---|---|---|
| chef-recem-cadastrado | Chef recém-cadastrado | `/pro/profile?state=new` |
| chef-verificacao | Chef aguardando verificação | `/pro/profile?state=pending` |
| agenda-cheia | Chef com agenda cheia | `/pro/agenda` |
| solicitacoes | Chef com solicitações | `/pro` |
| em-atendimento | Profissional em atendimento | `/pro` |
| modo-cozinha | Modo cozinha | `/kitchen` |
| carteira | Carteira profissional | `/pro/profile` |
| repasse | Repasse pendente | `/pro/profile` |

## Administração (4)

| ID | Cenário | Rota |
|---|---|---|
| operacao | Operação administrativa | `/admin` |
| auditoria | Auditoria | `/admin?module=audit` |
| seguranca | Segurança | `/admin?module=security` |
| disputa | Disputa | `/admin?module=disputes` |

## Ao vivo (7)

| ID | Cenário | Rede simulada |
|---|---|---|
| live-chef-caminho | Chef a caminho | online |
| live-entrega | Entrega ao vivo | online |
| live-atraso | Profissional atrasado | slow |
| live-offline | Perda de conexão | offline |
| live-reconexao | Reconexão | online |
| live-ausente | Destinatário ausente | online |
| live-concluida | Entrega concluída | online |

## Controles

- Trocar perfil: Cliente / Profissional / Administrador.
- Simulação de rede: Online / Conexão lenta / Sem conexão (afeta apenas a sessão).
- Reiniciar cenário: limpa o cenário ativo e volta a rede para online.
- Restaurar demonstração: apaga somente dados demo do dispositivo (AsyncStorage), sacola e runtime; exige confirmação.
- Busca textual por cenário e filtro por grupo.

Nenhum reset toca dados fora do ambiente demonstrativo.

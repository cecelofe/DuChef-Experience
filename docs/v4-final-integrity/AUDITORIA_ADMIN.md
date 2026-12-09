# Auditoria administrativa — 29 módulos

## Método

1. Leitura de cada módulo em `app/admin/index.tsx` e `src/components/admin/modules/`.
2. Execução dos 29 módulos no navegador (E2E).
3. Execução de ações destrutivas/sensíveis em testes isolados.
4. Verificação de persistência após reload e de reflexo em Cliente/Pro/Entregador.
5. Classificação: **funcional**, **parcial**, **ausente**, **simulada** ou **dependente de integração futura**.

## Correções realizadas na QA

- Campanha ganhou campo de **prioridade** para que uma campanha recém-criada possa aparecer na Home; antes a prioridade era sempre maior que a das seeds.
- Eventos corporativos passaram a consumir **empresas reais do repositório local** (Admin → Empresas), com seleção de empresa ativa e centro de custo; antes usavam texto livre.
- Checkout da sacola passou a criar **assignment de entrega** para o primeiro entregador disponível, com PIN determinístico; o pedido aparece no Admin e na fila do entregador.
- Ficha técnica do Pro passou a exibir **disponibilidade derivada do estoque**.
- Central de Migração passou a exibir manifesto, checksum, rejeições, exportação por domínio/schema e snapshot local importável.

## Lacunas declaradas (não escondidas)

- **Clientes**: leitura, busca, filtro e ativação/inativação; não há cadastro/edição completo no Admin.
- **Profissionais**: aprovação/suspensão e detalhe; edição cadastral completa permanece no Pro.
- **Catálogo**: visão somente leitura no Admin; sem edição de pratos no backoffice.
- **Serviços**: visão de modalidades; configuração avançada futura.
- **Entregas/Live**: acompanhamento e status; sem despacho logístico real.
- **Financeiro/Comissões/Repasses/Estornos**: simulação local; sem PSP ou ledger de produção.
- **Avaliações/Denúncias/Disputas**: moderação local; sem SLA externo.
- **Suporte**: thread local no Admin; cliente ainda não recebe notificação push/e-mail.
- **Segurança/Auditoria**: RBAC e trilha locais; backend real futuro.
- **Dados e Migração**: importa snapshot local e gera SQL; não executa SQL remoto.

## Ações testadas

- Criação/edição/ativação de empresa.
- Criação de campanha e reflexo na Home.
- Criação de evento corporativo com empresa ativa.
- Pedido da sacola → Admin/Entregador.
- Exportação JSON/SQL/CSV/manifesto/snapshot.
- Importação de snapshot com checksum.
- Fila do entregador: aceite, retirada, rota, PIN e conclusão.
- Estoque do Pro: item persistido e disponibilidade de ficha.
- Módulos administrativos abertos individualmente (29/29).

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  Divider,
  ErrorBanner,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon, GastronomyIconName } from '@/src/components/ui/GastronomyIcon';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useCart } from '@/src/store/CartContext';
import { DemoNetworkMode, useDemoRuntime } from '@/src/store/DemoRuntimeContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';
import { Booking, LiveTrackingSession, ProSettings, UserProfile, UserRole } from '@/src/types/duchef';

type DemoGroup = 'Cliente' | 'Profissional' | 'Administração' | 'Ao vivo';

interface ScenarioContext {
  bookings: Booking[];
  liveSessions: LiveTrackingSession[];
  userProfile: UserProfile;
  proSettings: ProSettings;
}

interface DemoScenario {
  id: string;
  title: string;
  description: string;
  icon: GastronomyIconName;
  role: UserRole;
  group: DemoGroup;
  network?: DemoNetworkMode;
  resolve: (ctx: ScenarioContext) => string;
}

const isActive = (b: Booking) => b.status !== 'cancelado' && b.status !== 'concluido';

const firstBooking = (ctx: ScenarioContext, predicate?: (b: Booking) => boolean) =>
  ctx.bookings.find(predicate ?? (() => true)) ??
  ctx.bookings.find((b) => b.clientName === ctx.userProfile.name) ??
  ctx.bookings[0];

/** Prefer the demo client's own booking so participant permissions stay intact. */
const clientBooking = (ctx: ScenarioContext, predicate: (b: Booking) => boolean = () => true) =>
  ctx.bookings.find((b) => b.clientName === ctx.userProfile.name && predicate(b));

const LIVE_CAPABLE_STATUSES: Booking['status'][] = [
  'pago_simulado',
  'preparo',
  'embalando',
  'saiu_entrega',
  'a_caminho',
  'chegou',
  'em_andamento',
];
const isLiveCapable = (booking: Booking) => LIVE_CAPABLE_STATUSES.includes(booking.status);

const SCENARIOS: DemoScenario[] = [
  {
    id: 'cliente-novo',
    title: 'Cliente novo',
    description: 'Onboarding, preferências e primeira busca sem histórico.',
    icon: 'chef_home',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/onboarding',
  },
  {
    id: 'cliente-historico',
    title: 'Cliente com histórico',
    description: 'Pedidos, orçamentos e contratações anteriores.',
    icon: 'pedidos',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/client/bookings',
  },
  {
    id: 'busca-chef',
    title: 'Busca de chef',
    description: 'Explorar com filtros de cidade, distância, preço e restrições.',
    icon: 'localizacao',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/client/explore',
  },
  {
    id: 'contratacao-imediata',
    title: 'Contratação imediata',
    description: 'DuChef Agora: profissionais disponíveis agora com aceite e expiração.',
    icon: 'cozinha',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/agora',
  },
  {
    id: 'orcamento-concorrente',
    title: 'Orçamento concorrente',
    description: 'Solicitações abertas, propostas concorrentes e negociação.',
    icon: 'pdf',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/client/bookings?tab=proposals',
  },
  {
    id: 'evento-completo',
    title: 'Evento completo',
    description: 'Aniversário, casamento ou corporativo com orçamento consolidado.',
    icon: 'eventos',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/events',
  },
  {
    id: 'equipe',
    title: 'Contratação de equipe',
    description: 'Chef, churrasqueiro, garçons, bartender e auxiliares em conjunto.',
    icon: 'garcom',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/events?mode=team',
  },
  {
    id: 'pedido-refeicao',
    title: 'Pedido de refeição',
    description: 'Sacola com pratos, quantidades, entrega ou retirada.',
    icon: 'marmitas',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/cart',
  },
  {
    id: 'carrinho',
    title: 'Carrinho e checkout',
    description: 'Revisão, endereço, agendamento, cupom e pagamento simulado.',
    icon: 'compras',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/cart',
  },
  {
    id: 'cupom',
    title: 'Cupom e benefícios',
    description: 'Vale-presente, fidelidade, indicação e clube demonstrativo.',
    icon: 'fidelidade',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/benefits',
  },
  {
    id: 'pagamento-simulado',
    title: 'Pagamento simulado',
    description: 'Aceite do chef, confirmação alimentar e pagamento demo em centavos.',
    icon: 'pagamentos',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const booking =
        ctx.bookings.find(
          (b) => b.clientName === ctx.userProfile.name && (b.status === 'aceito' || b.status === 'solicitado')
        ) ?? firstBooking(ctx);
      return booking ? `/booking/${booking.id}` : '/client/bookings';
    },
  },
  {
    id: 'pagamento-aprovado',
    title: 'Pagamento aprovado',
    description: 'Reserva já paga na demo, com etapas e rastreamento liberados.',
    icon: 'pagamentos',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const booking = clientBooking(
        ctx,
        (b) => b.paymentStatus === 'simulado_pago' && isLiveCapable(b)
      );
      return booking ? `/booking/${booking.id}` : '/client/bookings';
    },
  },
  {
    id: 'chef-fixo',
    title: 'Chef fixo',
    description: 'Recorrência semanal, quinzenal ou mensal com pausa e reagendamento.',
    icon: 'familia',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/family',
  },
  {
    id: 'familia',
    title: 'DuChef Família',
    description: 'Perfis familiares, restrições individuais e planejamento semanal.',
    icon: 'familia',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/family',
  },
  {
    id: 'empresa',
    title: 'DuChef Empresas',
    description: 'Centros de custo, aprovação interna, coffee breaks e relatórios.',
    icon: 'empresas',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/events?mode=company',
  },
  {
    id: 'restricao-alimentar',
    title: 'Restrição alimentar',
    description: 'Recomendador rigoroso com confirmação obrigatória do chef.',
    icon: 'seguranca_alimentar',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/find-chef',
  },
  {
    id: 'pedido-concluido',
    title: 'Pedido concluído',
    description: 'Histórico, recibo demonstrativo e contratação novamente.',
    icon: 'pedidos',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const done = clientBooking(ctx, (b) => b.status === 'concluido');
      return done ? `/booking/${done.id}` : '/client/bookings';
    },
  },
  {
    id: 'avaliacao',
    title: 'Avaliação',
    description: 'Publicação de nota e comentário após conclusão.',
    icon: 'avaliacoes',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const done = clientBooking(ctx, (b) => b.status === 'concluido');
      return done ? `/booking/${done.id}` : '/client/bookings';
    },
  },
  {
    id: 'cancelamento',
    title: 'Cancelamento',
    description: 'Motivo, política e estorno demonstrativo sem cobrança real.',
    icon: 'sair',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const active = ctx.bookings.find(
        (b) => b.clientName === ctx.userProfile.name && isActive(b)
      );
      return active ? `/booking/${active.id}` : '/client/bookings';
    },
  },
  {
    id: 'estorno',
    title: 'Estorno',
    description: 'Carteira, extrato e estorno em centavos inteiros.',
    icon: 'carteira',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/client/bookings?tab=history',
  },
  {
    id: 'problema-entrega',
    title: 'Problema de entrega',
    description: 'Destinatário ausente, entrega não recebida e tentativas.',
    icon: 'delivery',
    role: 'client',
    group: 'Cliente',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => bk.flowKind === 'entrega');
      return b ? `/help?bookingId=${b.id}&category=entrega_nao_recebida` : '/help';
    },
  },
  {
    id: 'suporte',
    title: 'Suporte',
    description: 'Central de ajuda com protocolos e acompanhamento.',
    icon: 'suporte',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/help',
  },
  {
    id: 'disputa',
    title: 'Disputa',
    description: 'Mediação administrativa entre cliente e profissional.',
    icon: 'seguranca_alimentar',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=disputes',
  },
  {
    id: 'chef-recem-cadastrado',
    title: 'Chef recém-cadastrado',
    description: 'Perfil em construção, portfólio e primeiro cardápio.',
    icon: 'chef',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro/profile?state=new',
  },
  {
    id: 'chef-verificacao',
    title: 'Chef aguardando verificação',
    description: 'Documentos demo, revisão administrativa e aprovação.',
    icon: 'seguranca_alimentar',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro/profile?state=pending',
  },
  {
    id: 'agenda-cheia',
    title: 'Chef com agenda cheia',
    description: 'Conflito de janelas, preparo e deslocamento.',
    icon: 'agenda',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro/agenda',
  },
  {
    id: 'solicitacoes',
    title: 'Chef com solicitações',
    description: 'Pedidos aguardando aceite e propostas.',
    icon: 'pedidos',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro',
  },
  {
    id: 'em-atendimento',
    title: 'Profissional em atendimento',
    description: 'Hoje, etapas e acompanhamento operacional.',
    icon: 'cozinha',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro',
  },
  {
    id: 'modo-cozinha',
    title: 'Modo cozinha',
    description: 'Receitas, etapas, timers e checklist em botões grandes.',
    icon: 'receitas',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/kitchen',
  },
  {
    id: 'estoque-chef',
    title: 'Estoque e fichas técnicas',
    description: 'Lotes, validade, receitas, custos e lista de compras do Pro.',
    icon: 'estoque',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro-inventory',
  },
  {
    id: 'carteira',
    title: 'Carteira profissional',
    description: 'Saldo disponível, extrato e repasses demo.',
    icon: 'carteira',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro/profile',
  },
  {
    id: 'repasse',
    title: 'Repasse pendente',
    description: 'Valores a liberar com comportamento idempotente.',
    icon: 'pagamentos',
    role: 'pro',
    group: 'Profissional',
    resolve: () => '/pro/profile',
  },
  {
    id: 'operacao',
    title: 'Operação administrativa',
    description: 'Visão geral, reservas, entregas e rastreamento.',
    icon: 'configuracoes',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin',
  },
  {
    id: 'empresas-admin',
    title: 'Empresas e centros de custo',
    description: 'Contas corporativas, limites, usuários e aprovações.',
    icon: 'empresas',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=companies',
  },
  {
    id: 'marketing-admin',
    title: 'Campanhas de marketing',
    description: 'Banners, ofertas e conteúdo refletindo na Home do cliente.',
    icon: 'ia',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=marketing',
  },
  {
    id: 'entregador-demo',
    title: 'Painel do entregador',
    description: 'Fila, aceite, retirada, rota, PIN e ganhos demonstrativos.',
    icon: 'delivery',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/courier',
  },
  {
    id: 'dados-migracao',
    title: 'Dados e migração',
    description: 'Inventário, exportação JSON/CSV/SQL e dry-run offline.',
    icon: 'pdf',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=data_migration',
  },
  {
    id: 'auditoria',
    title: 'Auditoria',
    description: 'Trilha de ações com RBAC demonstrativo.',
    icon: 'seguranca_alimentar',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=audit',
  },
  {
    id: 'seguranca',
    title: 'Segurança',
    description: 'Permissões, consentimentos e incidentes.',
    icon: 'seguranca_alimentar',
    role: 'admin',
    group: 'Administração',
    resolve: () => '/admin?module=security',
  },
  {
    id: 'privacidade',
    title: 'Privacidade e LGPD',
    description: 'Exportação, consentimentos e anonimização local.',
    icon: 'configuracoes',
    role: 'client',
    group: 'Cliente',
    resolve: () => '/client/profile',
  },
  {
    id: 'live-chef-caminho',
    title: 'Chef a caminho',
    description: 'DuChef Live demonstrativo com rota e ETA aproximado.',
    icon: 'rastreamento',
    role: 'client',
    group: 'Ao vivo',
    resolve: (ctx) => {
      const b =
        clientBooking(ctx, (bk) => bk.status === 'a_caminho') ??
        clientBooking(ctx, (bk) => bk.flowKind !== 'entrega' && isActive(bk));
      return b ? `/live/${b.id}` : '/client/bookings';
    },
  },
  {
    id: 'live-entrega',
    title: 'Entrega ao vivo',
    description: 'Pedido em rota, PIN de entrega e confirmação.',
    icon: 'delivery',
    role: 'client',
    group: 'Ao vivo',
    resolve: (ctx) => {
      const b =
        clientBooking(ctx, (bk) => bk.status === 'saiu_entrega') ??
        clientBooking(ctx, (bk) => bk.flowKind === 'entrega');
      return b ? `/live/${b.id}` : '/client/bookings';
    },
  },
  {
    id: 'live-atraso',
    title: 'Profissional atrasado',
    description: 'Aviso de atraso com motivo e atualização de ETA.',
    icon: 'agenda',
    role: 'client',
    group: 'Ao vivo',
    network: 'slow',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => isLiveCapable(bk));
      return b ? `/live/${b.id}` : '/client/bookings';
    },
  },
  {
    id: 'live-offline',
    title: 'Perda de conexão',
    description: 'Estado offline visível sem coordenadas falsas.',
    icon: 'suporte',
    role: 'client',
    group: 'Ao vivo',
    network: 'offline',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => isLiveCapable(bk));
      return b ? `/live/${b.id}` : '/client/bookings';
    },
  },
  {
    id: 'live-reconexao',
    title: 'Reconexão',
    description: 'Retorno do sinal com atualização do mapa.',
    icon: 'rastreamento',
    role: 'client',
    group: 'Ao vivo',
    network: 'online',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => isLiveCapable(bk));
      return b ? `/live/${b.id}` : '/client/bookings';
    },
  },
  {
    id: 'live-ausente',
    title: 'Destinatário ausente',
    description: 'Tentativa registrada e ação combinada.',
    icon: 'retirada',
    role: 'client',
    group: 'Ao vivo',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => bk.flowKind === 'entrega');
      return b ? `/help?bookingId=${b.id}&category=ausencia` : '/help';
    },
  },
  {
    id: 'live-concluida',
    title: 'Entrega concluída',
    description: 'PIN validado, histórico e avaliação.',
    icon: 'avaliacoes',
    role: 'client',
    group: 'Ao vivo',
    resolve: (ctx) => {
      const b = clientBooking(ctx, (bk) => bk.flowKind === 'entrega');
      return b ? `/booking/${b.id}` : '/client/bookings';
    },
  },
];

const GROUPS: DemoGroup[] = ['Cliente', 'Profissional', 'Administração', 'Ao vivo'];

export default function DemoCenterScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const {
    palette,
    role,
    setRole,
    userProfile,
    bookings,
    proposals,
    conversations,
    chefs,
    liveSessions,
    proSettings,
    resetDemoData,
    showToast,
  } = useDuChef();
  const { clearCart } = useCart();
  const { resetV4Data } = useDemoData();
  const { networkMode, setNetworkMode, activeScenarioId, setActiveScenarioId, resetRuntime } =
    useDemoRuntime();

  const [group, setGroup] = useState<DemoGroup>('Cliente');
  const [search, setSearch] = useState('');
  const [resetModal, setResetModal] = useState(false);

  const ctx: ScenarioContext = { bookings, liveSessions, userProfile, proSettings };

  const scenarios = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SCENARIOS.filter((scenario) => {
      if (q) return `${scenario.title} ${scenario.description}`.toLowerCase().includes(q);
      return scenario.group === group;
    });
  }, [group, search]);

  const launch = (scenario: DemoScenario) => {
    setRole(scenario.role);
    setActiveScenarioId(scenario.id);
    if (scenario.network) setNetworkMode(scenario.network);
    const route = scenario.resolve(ctx);
    showToast('Cenário iniciado', scenario.title, 'info');
    router.push(route as never);
  };

  const handleReset = async () => {
    await resetDemoData();
    await resetV4Data();
    clearCart();
    resetRuntime();
    setResetModal(false);
    showToast('Demonstração restaurada', 'Dados demo e sacola voltaram ao estado inicial.', 'success');
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="Central de Demonstração"
          kicker="DUCHEF V3.5 · COMPLETE EXPERIENCE 360"
          subtitle="Inicie jornadas completas com um clique. Nenhum pagamento ou dado real é utilizado."
          icon="ia"
          onBack={() => router.back()}
          right={<StatusPill label={`${chefs.length} profissionais`} tone="success" />}
        />

        <View style={styles.statsGrid}>
          <ResponsiveGrid columns={isDesktop ? 4 : 2} gap={12}>
            <StatTile label="Profissionais" value={String(chefs.length)} icon="chef" tone="primary" />
            <StatTile label="Reservas demo" value={String(bookings.length)} icon="pedidos" />
            <StatTile label="Propostas" value={String(proposals.length)} icon="pdf" />
            <StatTile label="Conversas" value={String(conversations.length)} icon="suporte" />
          </ResponsiveGrid>
        </View>

        <SectionCard title="Perfil ativo" subtitle="Troque entre Cliente, Profissional e Administrador" icon="crm">
          <View style={styles.wrapRow}>
            {(['client', 'pro', 'admin'] as UserRole[]).map((item) => (
              <Chip
                key={item}
                label={item === 'client' ? 'Cliente' : item === 'pro' ? 'Profissional' : 'Administrador'}
                selected={role === item}
                onPress={() => {
                  setRole(item);
                  showToast('Perfil alterado', `Agora você está como ${item}.`, 'info');
                }}
              />
            ))}
          </View>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            Conta local: {userProfile.name} · {userProfile.neighborhood}, {userProfile.city}. Alterações
            de perfil não criam contas reais.
          </Text>
        </SectionCard>

        <SectionCard
          title="Simulação de rede"
          subtitle="Afeta apenas cenários ao vivo desta sessão"
          icon="rastreamento"
        >
          <View style={styles.wrapRow}>
            <Chip
              label="Online"
              selected={networkMode === 'online'}
              onPress={() => setNetworkMode('online')}
            />
            <Chip
              label="Conexão lenta"
              selected={networkMode === 'slow'}
              onPress={() => setNetworkMode('slow')}
            />
            <Chip
              label="Sem conexão"
              selected={networkMode === 'offline'}
              onPress={() => setNetworkMode('offline')}
            />
          </View>
          {networkMode === 'offline' ? (
            <ErrorBanner
              title="Modo offline demonstrativo"
              message="O DuChef Live exibirá estado offline e não simulará coordenadas como GPS real."
              tone="warning"
            />
          ) : null}
          <View style={styles.actionsRow}>
            <Button
              label="Reiniciar cenário"
              variant="outline"
              size="sm"
              icon="refresh-outline"
              onPress={() => {
                setActiveScenarioId(null);
                setNetworkMode('online');
                showToast('Cenário reiniciado', 'Nenhum dado foi apagado.', 'info');
              }}
            />
            <Button
              label="Restaurar demonstração"
              variant="danger"
              size="sm"
              icon="trash-outline"
              onPress={() => setResetModal(true)}
            />
          </View>
          {activeScenarioId ? (
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Cenário ativo: {SCENARIOS.find((s) => s.id === activeScenarioId)?.title ?? activeScenarioId}
            </Text>
          ) : null}
        </SectionCard>

        <View>
          <SectionTitle
            title="Cenários"
            subtitle="Jornadas obrigatórias do ambiente demonstrativo"
          />
          <View style={styles.wrapRow}>
            {GROUPS.map((item) => (
              <Chip
                key={item}
                label={item}
                accessibilityLabel={`Grupo de cenários: ${item}`}
                selected={!search && group === item}
                onPress={() => {
                  setGroup(item);
                  setSearch('');
                }}
              />
            ))}
          </View>
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={palette.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar cenário (ex.: entrega, cupom, auditoria...)"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <View style={{ marginTop: 12 }}>
            <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
              {scenarios.map((scenario) => (
                <Pressable
                  key={scenario.id}
                  onPress={() => launch(scenario)}
                  accessibilityRole="button"
                  accessibilityLabel={`Iniciar cenário ${scenario.title}`}
                  style={({ pressed }) => [
                    styles.scenarioCard,
                    {
                      backgroundColor: palette.surface,
                      borderColor:
                        activeScenarioId === scenario.id ? palette.primary : palette.border,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.scenarioIcon, { backgroundColor: palette.primarySoft }]}>
                    <SemanticIcon name={scenario.icon} size={20} color={palette.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.scenarioTop}>
                      <Text style={[styles.scenarioTitle, { color: palette.text }]} numberOfLines={1}>
                        {scenario.title}
                      </Text>
                      <StatusPill
                        label={scenario.role === 'client' ? 'Cliente' : scenario.role === 'pro' ? 'Pro' : 'Admin'}
                        tone={scenario.role === 'client' ? 'primary' : scenario.role === 'pro' ? 'info' : 'warning'}
                      />
                    </View>
                    <Text style={[styles.scenarioDesc, { color: palette.textSecondary }]}>
                      {scenario.description}
                    </Text>
                  </View>
                  <Ionicons name="play-circle-outline" size={22} color={palette.primary} />
                </Pressable>
              ))}
            </ResponsiveGrid>
            {scenarios.length === 0 ? (
              <Text style={[styles.hint, { color: palette.textMuted }]}>
                Nenhum cenário encontrado para “{search}”.
              </Text>
            ) : null}
          </View>
        </View>

        <SectionCard title="Dados da demonstração" icon="estoque" tone="secondary">
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            A base local combina profissionais das cidades de São Paulo, Rio de Janeiro, Porto Alegre,
            Curitiba, Florianópolis, Goiânia, Brasília, Belo Horizonte, Caxias do Sul, Nova Petrópolis,
            Gramado e Canela. Endereços são sintéticos e nenhum documento real é usado.
          </Text>
          <Divider />
          <View style={styles.wrapRow}>
            {DEMO_LOCATIONS.slice(0, 6).map((loc) => (
              <StatusPill key={loc.neighborhood} label={`${loc.neighborhood} · ${loc.city}`} tone="neutral" />
            ))}
          </View>
        </SectionCard>
      </ScreenScroll>

      <Modal
        visible={resetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.text }]}>Restaurar demonstração?</Text>
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              Isso apaga apenas os dados demo armazenados localmente: reservas, propostas, conversas,
              sacola e preferências. Nenhum dado fora do ambiente demonstrativo é afetado.
            </Text>
            <View style={styles.modalFooter}>
              <Button label="Cancelar" variant="outline" onPress={() => setResetModal(false)} />
              <Button label="Restaurar agora" variant="danger" onPress={handleReset} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: { marginBottom: 14 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginTop: 12,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 15 },
  scenarioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
    minHeight: 92,
  },
  scenarioIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scenarioTitle: { fontFamily: Fonts.semiBold, fontSize: 14, flex: 1 },
  scenarioDesc: { fontFamily: Fonts.regular, fontSize: 12.2, lineHeight: 17, marginTop: 2 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 420, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' },
});

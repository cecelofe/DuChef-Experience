import { FulfillmentMode, PlatformSettings } from '@/src/types/duchef';

/** ============================================================
 *  DuChef V4 — Offline Complete
 *  Tipos persistidos localmente (SQL-ready, sem banco conectado).
 *  Valores monetários usam centavos inteiros (BIGINT no PostgreSQL).
 *  ============================================================ */

export interface FamilyMemberRecord {
  id: string;
  name: string;
  ageGroup: 'adulto' | 'crianca' | 'idoso';
  restrictions: string[];
  preferences: string[];
}

export interface FamilyProfileRecord {
  id: string;
  ownerName: string;
  label: string;
  city: string;
  members: FamilyMemberRecord[];
  preferences: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CostCenterRecord {
  id: string;
  label: string;
  monthlyLimitCents: number;
  usedCents: number;
}

export interface CompanyUserRecord {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'aprovador' | 'solicitante';
}

export interface CompanyRecord {
  id: string;
  name: string;
  legalName: string;
  city: string;
  segment: string;
  responsibleName: string;
  email: string;
  status: 'ativa' | 'suspensa' | 'em_analise';
  approvalRequired: boolean;
  costCenters: CostCenterRecord[];
  users: CompanyUserRecord[];
  branches: string[];
  createdAt: string;
  updatedAt: string;
}

export type DemoEventKind =
  | 'aniversario'
  | 'casamento'
  | 'churrasco'
  | 'confraternizacao'
  | 'jantar'
  | 'corporativo';

export interface EventTeamRoleRecord {
  id: string;
  role: string;
  professionalId?: string;
  professionalName: string;
  status: 'confirmado' | 'pendente' | 'substituido';
  feeCents: number;
}

export interface EventTeamRecord {
  id: string;
  eventId: string;
  leadChefId: string;
  roles: EventTeamRoleRecord[];
  status: 'formacao' | 'confirmada' | 'concluida' | 'cancelada';
  createdAt: string;
  updatedAt: string;
}

export interface DemoEventRecord {
  id: string;
  code: string;
  kind: DemoEventKind;
  title: string;
  clientName: string;
  companyId?: string;
  city: string;
  date: string;
  time: string;
  guests: number;
  budgetCents: number;
  status: 'planejado' | 'confirmado' | 'concluido' | 'cancelado';
  teamId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type CampaignType = 'banner' | 'offer' | 'featured' | 'notice';
export type CampaignStatus = 'ativa' | 'pausada' | 'encerrada';

export interface MarketingCampaignRecord {
  id: string;
  title: string;
  subtitle: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  segmentCity: string;
  ctaLabel: string;
  route: string;
  imageUrl?: string;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface GiftCardRecord {
  id: string;
  code: string;
  amountCents: number;
  balanceCents: number;
  recipientName: string;
  recipientEmail: string;
  status: 'ativo' | 'utilizado' | 'expirado';
  expiresAt: string;
  createdAt: string;
  history: { id: string; date: string; description: string; amountCents: number }[];
}

export interface LoyaltyEntryRecord {
  id: string;
  date: string;
  points: number;
  type: 'credito' | 'resgate' | 'expiracao' | 'ajuste';
  reason: string;
  reference?: string;
}

export interface LoyaltyAccountRecord {
  id: string;
  ownerName: string;
  points: number;
  level: 'Bronze' | 'Prata' | 'Ouro' | 'Diamante';
  entries: LoyaltyEntryRecord[];
  updatedAt: string;
}

export interface InventoryItemRecord {
  id: string;
  chefId: string;
  name: string;
  category: 'Hortifruti' | 'Proteínas' | 'Laticínios' | 'Mercearia' | 'Bebidas' | 'Equipamentos';
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCostCents: number;
  lot?: string;
  expiresAt?: string;
  supplier?: string;
  updatedAt: string;
}

export interface RecipeIngredientRecord {
  id: string;
  name: string;
  quantity: string;
  unitCostCents: number;
  allergens: string[];
}

export interface RecipeRecord {
  id: string;
  chefId: string;
  menuId?: string;
  name: string;
  yieldPortions: number;
  prepMinutes: number;
  ingredients: RecipeIngredientRecord[];
  steps: string[];
  allergens: string[];
  notes?: string;
  updatedAt: string;
}

export type V4OrderStatus =
  | 'confirmado'
  | 'em_preparo'
  | 'saiu_entrega'
  | 'entregue'
  | 'cancelado';

export interface V4OrderItem {
  dishId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
}

export interface V4CartOrderRecord {
  id: string;
  code: string;
  clientName: string;
  city: string;
  items: V4OrderItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  serviceFeeCents: number;
  discountCents: number;
  totalCents: number;
  fulfillmentMode: FulfillmentMode;
  paymentStatus: 'simulado_pago' | 'pendente' | 'reembolsado_demo';
  status: V4OrderStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessageRecord {
  id: string;
  ticketId: string;
  authorRole: 'admin' | 'client' | 'pro' | 'system';
  authorName: string;
  text: string;
  internal: boolean;
  createdAt: string;
}

export interface CourierRecord {
  id: string;
  name: string;
  phone: string;
  city: string;
  vehicle: 'moto' | 'carro' | 'bicicleta';
  status: 'disponivel' | 'em_entrega' | 'offline';
  rating: number;
  deliveries: number;
  earningsCents: number;
  createdAt: string;
  updatedAt: string;
}

export type DeliveryAssignmentStatus =
  | 'pendente'
  | 'aceita'
  | 'recusada'
  | 'retirada'
  | 'em_rota'
  | 'entregue'
  | 'falha';

export interface DeliveryAssignmentRecord {
  id: string;
  orderCode: string;
  courierId: string;
  status: DeliveryAssignmentStatus;
  pin: string;
  attempts: number;
  notes: string;
  city: string;
  assignedAt: string;
  updatedAt: string;
}

export type ExportKind = 'json' | 'csv' | 'sql' | 'validation';

export interface ExportHistoryRecord {
  id: string;
  kind: ExportKind;
  createdAt: string;
  records: number;
  note: string;
  checksum: string;
}

export interface SettingsVersionRecord {
  id: string;
  version: number;
  createdAt: string;
  actorRole: string;
  summary: string;
  settings: PlatformSettings;
}

export interface AdminActionRecord {
  id: string;
  timestamp: string;
  actorRole: string;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
}

export interface DemoStoreState {
  version: number;
  families: FamilyProfileRecord[];
  companies: CompanyRecord[];
  events: DemoEventRecord[];
  teams: EventTeamRecord[];
  campaigns: MarketingCampaignRecord[];
  giftCards: GiftCardRecord[];
  loyalty: LoyaltyAccountRecord[];
  inventory: InventoryItemRecord[];
  recipes: RecipeRecord[];
  cartOrders: V4CartOrderRecord[];
  ticketMessages: TicketMessageRecord[];
  couriers: CourierRecord[];
  deliveryAssignments: DeliveryAssignmentRecord[];
  exportHistory: ExportHistoryRecord[];
  settingsVersions: SettingsVersionRecord[];
  adminActions: AdminActionRecord[];
}

export type UserRole = 'client' | 'pro' | 'admin';

export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  image: string;
  homePrimary: boolean;
  active: boolean;
}

export interface ChefMenu {
  id: string;
  title: string;
  subtitle: string;
  pricePerGuest: number;
  minGuests: number;
  courses: string[];
  dietaryTags: string[];
  durationHours: number;
  ingredientsSummary?: string[];
  crossContaminationRisks?: string[];
  storageInstructions?: string;
}

export interface Chef {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  avatar: string;
  coverImage: string;
  city: string;
  neighborhood: string;
  distanceKm: number;
  mapX: number;
  mapY: number;
  /** Demo curation indicator — never represents real platform verification */
  demoCurated: boolean;
  approvalStatus: 'approved' | 'pending' | 'suspended';
  rating: number;
  reviewCount: number;
  yearsExperience: number;
  completedEvents: number;
  responseTime: string;
  availableToday: boolean;
  recommended: boolean;
  startingPrice: number;
  maxGuests: number;
  verifiedDietaryTags: string[];
  ingredientPolicy: string;
  categories: string[];
  specialties: string[];
  languages: string[];
  credentials: string[];
  availableDates: string[];
  menus: ChefMenu[];
  services: string[];
}

export interface Dish {
  id: string;
  chefId: string;
  categoryId: string;
  name: string;
  description: string;
  image: string;
  course: 'Entrada' | 'Principal' | 'Sobremesa' | 'Assado' | 'Degustação' | 'Saudável';
  priceEstimate: number;
  prepTimeMin: number;
  dietaryTags: string[];
  ingredients?: string[];
  crossContaminationRisks?: string[];
  substitutions?: string[];
  storageInstructions?: string;
}

export interface Experience {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  chefId: string;
  categoryId: string;
  image: string;
  pricePerGuest: number;
  minGuests: number;
  maxGuests: number;
  duration: string;
  rating: number;
  locationLabel: string;
  included: string[];
}

export interface Review {
  id: string;
  chefId: string;
  bookingId?: string;
  authorName: string;
  authorCity: string;
  rating: number;
  date: string;
  eventType: string;
  comment: string;
  tags: string[];
  visible: boolean;
}

export type ServiceModalityId =
  | 'chef_em_casa'
  | 'churrasqueiro'
  | 'cozinheiro_residencial'
  | 'festas_eventos'
  | 'jantar_romantico'
  | 'buffet'
  | 'confeitaria'
  | 'refeicoes_personalizadas'
  | 'marmitas'
  | 'entregas_gastronomicas'
  | 'experiencias_culinarias'
  | 'aulas_gastronomia'
  | 'contratacao_recorrente';

export type BookingFlowKind = 'presencial' | 'entrega';

export type BookingStatus =
  | 'solicitado'
  | 'proposta_recebida'
  | 'aceito'
  | 'pago_simulado'
  | 'preparo'
  | 'embalando'
  | 'saiu_entrega'
  | 'entregue'
  | 'a_caminho'
  | 'chegou'
  | 'em_andamento'
  | 'concluido'
  | 'cancelado';

export type PaymentStatus = 'pendente' | 'simulado_pago' | 'reembolsado_demo';

export type IngredientProvider = 'chef' | 'cliente' | 'conjunto';
export type PaymentMethod = 'cartao_simulado' | 'pix_simulado' | 'apple_pay_simulado';

export interface BookingAddon {
  id: string;
  label: string;
  price: number;
}

export type FulfillmentMode = 'entrega_chef' | 'entrega_parceiro_demo' | 'retirada';

export interface DeliveryAttemptRecord {
  id: string;
  timestamp: string;
  outcome: 'entregue' | 'destinatario_ausente' | 'reagendado';
  note: string;
}

export interface DeliveryDetails {
  fulfillmentMode: FulfillmentMode;
  recipientName: string;
  instructions: string;
  scheduledWindowLabel?: string;
  deliveryFeeCents: number;
  radiusKm: number;
  proofNote?: string;
  absentAction?: 'aguardar_15_min' | 'deixar_portaria' | 'reagendar';
  attempts: DeliveryAttemptRecord[];
}

export interface ConfirmationCodeRecord {
  code: string;
  purpose: 'chegada' | 'entrega';
  expiresAt: string;
  attempts: number;
  maxAttempts: number;
  verifiedAt?: string;
  locked?: boolean;
}

export interface CheckInOutRecord {
  checkedInAt?: string;
  checkedOutAt?: string;
  clientConfirmedCompletionAt?: string;
}

export interface TrustedContactShare {
  contactName: string;
  contactPhone: string;
  sharedAt: string;
  summaryText: string;
}

export interface ExtraExpenseRequest {
  id: string;
  description: string;
  amount: number;
  amountCents: number;
  receiptLabel?: string;
  status: 'pendente' | 'aprovada' | 'recusada';
  requestedAt: string;
  decidedAt?: string;
}

export interface FoodSafetyProfile {
  allergens: string[];
  intolerances: string[];
  crossContaminationRisks: string[];
  substitutions: string[];
  storageInstructions: string;
}

export interface Booking {
  id: string;
  code: string;
  chefId: string;
  clientName: string;
  serviceType: string;
  modalityId?: ServiceModalityId;
  flowKind?: BookingFlowKind;
  menuId: string;
  menuTitle: string;
  selectedDishIds: string[];
  date: string;
  time: string;
  endTime: string;
  durationHours: number;
  prepMinutes: number;
  travelMinutes: number;
  guests: number;
  address: string;
  dietaryNotes: string;
  allergies: string[];
  foodSafety?: FoodSafetyProfile;
  dietaryConfirmationRequired?: boolean;
  dietaryConfirmedByChef?: boolean;
  dietaryConfirmedAt?: string;
  proposalId?: string;
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  extraExpenses?: ExtraExpenseRequest[];
  deliveryDetails?: DeliveryDetails;
  arrivalCode?: ConfirmationCodeRecord;
  deliveryCode?: ConfirmationCodeRecord;
  checkInOut?: CheckInOutRecord;
  trustedContact?: TrustedContactShare;
  recurrencePlanId?: string;
  baseSubtotal: number;
  ingredientsCost: number;
  travelFee: number;
  deliveryFee?: number;
  addonsTotal: number;
  extraExpensesTotal?: number;
  tipAmount?: number;
  platformFee: number;
  platformCommission: number;
  discountAmount: number;
  couponCode?: string;
  totalPrice: number;
  chefNetPayout: number;
  baseSubtotalCents: number;
  ingredientsCostCents: number;
  travelFeeCents: number;
  deliveryFeeCents?: number;
  addonsTotalCents: number;
  extraExpensesTotalCents?: number;
  tipAmountCents?: number;
  platformFeeCents: number;
  platformCommissionCents: number;
  discountAmountCents: number;
  totalPriceCents: number;
  chefNetPayoutCents: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  cancelReason?: string;
  createdAt: string;
  reviewed?: boolean;
}

export interface QuoteProposal {
  id: string;
  code: string;
  chefId: string;
  clientName: string;
  serviceType: string;
  menuId?: string;
  menuTitle?: string;
  durationHours?: number;
  date: string;
  time: string;
  guests: number;
  address: string;
  dietaryNotes: string;
  allergies: string[];
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  estimatedTotal: number;
  estimatedTotalCents: number;
  chefNote: string;
  status: 'solicitado' | 'enviada' | 'aceita' | 'recusada';
  acceptedBookingId?: string;
  acceptedAt?: string;
  createdAt: string;
}

export type MessageKind =
  | 'text'
  | 'image'
  | 'voice'
  | 'proposal'
  | 'menu'
  | 'status_update'
  | 'extra_expense'
  | 'change_request';

export type MessageDeliveryState = 'sending' | 'sent' | 'failed';

export interface ChatMessage {
  id: string;
  sender: 'client' | 'pro' | 'system';
  kind: MessageKind;
  text: string;
  timestamp: string;
  read: boolean;
  deliveryState?: MessageDeliveryState;
  imageUrl?: string;
  voiceDurationSec?: number;
  extraExpenseData?: {
    expenseId: string;
    description: string;
    amount: number;
    receiptLabel?: string;
    status: 'pendente' | 'aprovada' | 'recusada';
  };
  proposalData?: {
    proposalId?: string;
    title: string;
    date: string;
    guests: number;
    totalPrice: number;
    status: 'enviada' | 'aceita';
  };
  menuData?: {
    title: string;
    pricePerGuest: number;
    courses: string[];
  };
}

export interface Conversation {
  id: string;
  chefId: string;
  clientName: string;
  clientAvatar: string;
  bookingCode?: string;
  unreadCount: number;
  lastUpdated: string;
  messages: ChatMessage[];
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  audience: 'client' | 'pro' | 'all';
  route?: string;
}

export interface ProPlan {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  commissionRate: number;
  badge?: string;
  features: string[];
}

export interface Coupon {
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  usageCount: number;
}

export interface AdminClient {
  id: string;
  name: string;
  email: string;
  city: string;
  joinedAt: string;
  bookingsCount: number;
  totalSpent: number;
  status: 'ativo' | 'inativo';
}

export interface AdminPayout {
  id: string;
  chefId: string;
  chefName: string;
  bookingCode: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  date: string;
  status: 'pendente' | 'pago';
}

export interface SupportTicket {
  id: string;
  requester: string;
  role: 'Cliente' | 'Chef';
  subject: string;
  priority: 'baixa' | 'media' | 'alta';
  date: string;
  status: 'aberto' | 'respondido' | 'fechado';
}

export interface AdminReport {
  id: string;
  reporter: string;
  target: string;
  reason: string;
  severity: 'baixa' | 'media' | 'alta';
  date: string;
  status: 'aberto' | 'em_analise' | 'resolvido';
}

export interface AdminDispute {
  id: string;
  bookingCode: string;
  clientName: string;
  chefName: string;
  amount: number;
  reason: string;
  date: string;
  status: 'aberta' | 'mediacao' | 'resolvida';
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: 'Hortifruti' | 'Proteínas' | 'Laticínios' | 'Mercearia' | 'Bebidas';
  estimatedCost: number;
  checked: boolean;
  bookingCode?: string;
}

export interface WalletTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'credito' | 'saque' | 'assinatura' | 'estorno' | 'gorjeta' | 'despesa_extra';
  status: 'disponivel' | 'processando' | 'concluido';
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  city: string;
  neighborhood: string;
  address: string;
  preferences: string[];
}

export interface ProSettings {
  activeChefId: string;
  activePlanId: string;
  walletBalance: number;
  pendingBalance: number;
  transactions: WalletTransaction[];
  shoppingList: ShoppingItem[];
  acceptanceRate: number;
}

export interface PlatformSettings {
  commissionPercent: number;
  clientServiceFeePercent: number;
  autoApproveDemo: boolean;
  maintenanceMode: boolean;
  discountFundingRule: 'platform' | 'split_50_50';
  activeAdminRole: AdminRole;
}

// ==========================================
// DuChef V3 — Smart Marketplace 360 Types
// ==========================================

export type LiveTrackingMode = 'demo' | 'real_gps';
export type LiveTrackingModality = 'chef_a_caminho' | 'entrega_refeicao' | 'entrega_encomenda';
export type LiveConnectionState = 'connected' | 'reconnecting' | 'offline' | 'permission_denied';

export interface LiveCoordinate {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  timestamp: number;
  source: LiveTrackingMode;
}

export interface LiveTrackingSession {
  id: string;
  bookingId: string;
  bookingCode: string;
  chefId: string;
  clientName: string;
  modality: LiveTrackingModality;
  mode: LiveTrackingMode;
  status: 'ativa' | 'pausada' | 'encerrada';
  connectionState: LiveConnectionState;
  accessToken: string;
  participantIds: string[];
  origin: LiveCoordinate;
  destination: LiveCoordinate;
  destinationLabel: string;
  currentPosition: LiveCoordinate;
  routeWaypoints: { latitude: number; longitude: number }[];
  demoProgress: number;
  distanceRemainingKm: number;
  etaMinutes: number;
  etaApproximate: true;
  estimatedArrivalClock: string;
  lastUpdatedAt: number;
  staleThresholdMs: number;
  delayMinutes?: number;
  delayReason?: string;
  retentionExpiresAt: string;
  endedAt?: string;
  endReason?: 'arrived' | 'delivered' | 'cancelled' | 'manual_stop';
  /** True whenever the base map/anchors are illustrative and must never be labeled as real GPS. */
  mapIllustrative?: boolean;
  /** Real GPS session created but still waiting for the first genuine position fix. */
  gpsAwaitingFirstFix?: boolean;
  /** Coordinates were scrubbed after the retention window elapsed. */
  retentionScrubbed?: boolean;
  /** Publisher credential for the optional local SSE relay (never shown as viewer token). */
  publisherToken?: string;
}

export interface FavoriteAddress {
  id: string;
  label: string;
  street: string;
  neighborhood: string;
  city: string;
  instructions?: string;
}

export type RecurrenceFrequency =
  | 'semanal'
  | 'quinzenal'
  | 'mensal'
  | 'refeicoes_semana'
  | 'entregas_recorrentes'
  | 'evento_repetido';

export interface RecurrenceOccurrence {
  id: string;
  date: string;
  time: string;
  status: 'agendada' | 'pausada' | 'cancelada' | 'convertida_demo';
  conflictReason?: string;
}

export interface RecurringPlan {
  id: string;
  code: string;
  chefId: string;
  clientName: string;
  modalityId: ServiceModalityId;
  menuTitle: string;
  frequency: RecurrenceFrequency;
  time: string;
  guests: number;
  estimatedPerOccurrence: number;
  status: 'ativa' | 'pausada' | 'cancelada';
  occurrences: RecurrenceOccurrence[];
  createdAt: string;
}

export interface ProfessionalVerificationProfile {
  chefId: string;
  legalName: string;
  documentType: 'CPF_DEMO' | 'CNPJ_DEMO';
  documentMasked: string;
  training: string;
  certifications: string[];
  sanitaryDocStatus: 'nao_enviado' | 'pendente_demo' | 'revisado_demo';
  bankInfoMasked: string;
  serviceAreaKm: number;
  termsAcceptedAt?: string;
  reviewerNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SafetyIncident {
  id: string;
  bookingCode: string;
  reporterRole: 'client' | 'pro';
  reporterName: string;
  category: 'atraso' | 'ausencia' | 'entrega_nao_recebida' | 'servico_incompleto' | 'alergia_alimentar' | 'conduta' | 'outro';
  description: string;
  attachmentLabel?: string;
  status: 'aberto' | 'em_analise' | 'resolvido';
  createdAt: string;
}

export interface BlockedUserRecord {
  id: string;
  targetId: string;
  targetName: string;
  targetRole: 'client' | 'pro';
  reason: string;
  createdAt: string;
}

export interface WasteCostLog {
  id: string;
  bookingCode?: string;
  item: string;
  wastedQty: string;
  estimatedLoss: number;
  reason: string;
  date: string;
}

export interface NotificationPreferences {
  bookings: boolean;
  proposals: boolean;
  payments: boolean;
  liveTracking: boolean;
  delays: boolean;
  support: boolean;
}

export interface ConsentRecord {
  key: 'termos_uso' | 'politica_privacidade' | 'localizacao_foreground' | 'notificacoes';
  granted: boolean;
  version: string;
  recordedAt: string;
}

export type AdminRole =
  | 'super_admin'
  | 'operacoes'
  | 'financeiro'
  | 'atendimento'
  | 'marketing'
  | 'verificacao'
  | 'seguranca'
  | 'auditoria'
  | 'suporte_seguranca';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: 'client' | 'pro' | 'admin';
  adminRole?: AdminRole;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}

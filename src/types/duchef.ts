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

export type BookingStatus =
  | 'solicitado'
  | 'proposta_recebida'
  | 'aceito'
  | 'pago_simulado'
  | 'preparo'
  | 'a_caminho'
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

export interface Booking {
  id: string;
  code: string;
  chefId: string;
  clientName: string;
  serviceType: string;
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
  dietaryConfirmationRequired?: boolean;
  dietaryConfirmedByChef?: boolean;
  dietaryConfirmedAt?: string;
  proposalId?: string;
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  baseSubtotal: number;
  ingredientsCost: number;
  travelFee: number;
  addonsTotal: number;
  platformFee: number;
  platformCommission: number;
  discountAmount: number;
  couponCode?: string;
  totalPrice: number;
  chefNetPayout: number;
  baseSubtotalCents: number;
  ingredientsCostCents: number;
  travelFeeCents: number;
  addonsTotalCents: number;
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

export type MessageKind = 'text' | 'image' | 'voice' | 'proposal' | 'menu';

export interface ChatMessage {
  id: string;
  sender: 'client' | 'pro';
  kind: MessageKind;
  text: string;
  timestamp: string;
  read: boolean;
  imageUrl?: string;
  voiceDurationSec?: number;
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
  type: 'credito' | 'saque' | 'assinatura' | 'estorno';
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
}

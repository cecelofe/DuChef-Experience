import { BookingFlowKind, LiveTrackingModality, ServiceModalityId } from '@/src/types/duchef';

export interface ModalityRule {
  id: ServiceModalityId;
  label: string;
  shortDesc: string;
  flowKind: BookingFlowKind;
  liveModality: LiveTrackingModality;
  minGuests: number;
  maxGuests: number;
  defaultDurationHours: number;
  prepMinutes: number;
  supportsIngredientProvider: boolean;
  supportsAddons: boolean;
  supportsDeliveryMode: boolean;
  supportsPickup: boolean;
  supportsRecurrence: boolean;
  baseDeliveryFee: number;
  defaultRadiusKm: number;
}

export const SERVICE_MODALITIES: Record<ServiceModalityId, ModalityRule> = {
  chef_em_casa: {
    id: 'chef_em_casa',
    label: 'Chef particular em casa',
    shortDesc: 'Menu completo preparado e empratado na sua cozinha.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 2,
    maxGuests: 24,
    defaultDurationHours: 4,
    prepMinutes: 60,
    supportsIngredientProvider: true,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 20,
  },
  churrasqueiro: {
    id: 'churrasqueiro',
    label: 'Churrasqueiro',
    shortDesc: 'Assador especializado em parrilla, fogo de chão e cortes nobres.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 6,
    maxGuests: 60,
    defaultDurationHours: 5,
    prepMinutes: 75,
    supportsIngredientProvider: true,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 25,
  },
  cozinheiro_residencial: {
    id: 'cozinheiro_residencial',
    label: 'Cozinheiro residencial',
    shortDesc: 'Rotina culinária prática, saudável e organizada na sua casa.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 1,
    maxGuests: 12,
    defaultDurationHours: 4,
    prepMinutes: 45,
    supportsIngredientProvider: true,
    supportsAddons: false,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 18,
  },
  festas_eventos: {
    id: 'festas_eventos',
    label: 'Chef para festas e eventos',
    shortDesc: 'Recepções, aniversários e celebrações corporativas sob medida.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 10,
    maxGuests: 120,
    defaultDurationHours: 6,
    prepMinutes: 90,
    supportsIngredientProvider: true,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: false,
    baseDeliveryFee: 0,
    defaultRadiusKm: 30,
  },
  jantar_romantico: {
    id: 'jantar_romantico',
    label: 'Jantar romântico',
    shortDesc: 'Experiência intimista a dois com apresentação autoral.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 2,
    maxGuests: 4,
    defaultDurationHours: 3.5,
    prepMinutes: 60,
    supportsIngredientProvider: true,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: false,
    baseDeliveryFee: 0,
    defaultRadiusKm: 20,
  },
  buffet: {
    id: 'buffet',
    label: 'Buffet',
    shortDesc: 'Estações gastronômicas completas com equipe demonstrativa.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 15,
    maxGuests: 120,
    defaultDurationHours: 6,
    prepMinutes: 90,
    supportsIngredientProvider: true,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: false,
    baseDeliveryFee: 0,
    defaultRadiusKm: 30,
  },
  confeitaria: {
    id: 'confeitaria',
    label: 'Confeitaria',
    shortDesc: 'Bolos autorais, sobremesas finas e mesas doces sob encomenda.',
    flowKind: 'entrega',
    liveModality: 'entrega_encomenda',
    minGuests: 1,
    maxGuests: 80,
    defaultDurationHours: 2,
    prepMinutes: 60,
    supportsIngredientProvider: false,
    supportsAddons: true,
    supportsDeliveryMode: true,
    supportsPickup: true,
    supportsRecurrence: false,
    baseDeliveryFee: 24,
    defaultRadiusKm: 15,
  },
  refeicoes_personalizadas: {
    id: 'refeicoes_personalizadas',
    label: 'Refeições personalizadas',
    shortDesc: 'Preparo ou entrega planejada conforme restrições e objetivos.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 1,
    maxGuests: 12,
    defaultDurationHours: 3.5,
    prepMinutes: 45,
    supportsIngredientProvider: true,
    supportsAddons: false,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 18,
  },
  marmitas: {
    id: 'marmitas',
    label: 'Marmitas',
    shortDesc: 'Kits semanais porcionados, etiquetados e prontos para conservar.',
    flowKind: 'entrega',
    liveModality: 'entrega_refeicao',
    minGuests: 1,
    maxGuests: 30,
    defaultDurationHours: 1.5,
    prepMinutes: 45,
    supportsIngredientProvider: false,
    supportsAddons: false,
    supportsDeliveryMode: true,
    supportsPickup: true,
    supportsRecurrence: true,
    baseDeliveryFee: 18,
    defaultRadiusKm: 14,
  },
  entregas_gastronomicas: {
    id: 'entregas_gastronomicas',
    label: 'Entregas gastronômicas',
    shortDesc: 'Pratos finalizados na cozinha do chef entregues prontos para servir.',
    flowKind: 'entrega',
    liveModality: 'entrega_encomenda',
    minGuests: 1,
    maxGuests: 40,
    defaultDurationHours: 1.5,
    prepMinutes: 45,
    supportsIngredientProvider: false,
    supportsAddons: true,
    supportsDeliveryMode: true,
    supportsPickup: true,
    supportsRecurrence: true,
    baseDeliveryFee: 22,
    defaultRadiusKm: 16,
  },
  experiencias_culinarias: {
    id: 'experiencias_culinarias',
    label: 'Experiências culinárias',
    shortDesc: 'Degustações guiadas, omakase e harmonizações temáticas.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 2,
    maxGuests: 20,
    defaultDurationHours: 4,
    prepMinutes: 60,
    supportsIngredientProvider: false,
    supportsAddons: true,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: false,
    baseDeliveryFee: 0,
    defaultRadiusKm: 20,
  },
  aulas_gastronomia: {
    id: 'aulas_gastronomia',
    label: 'Aulas de gastronomia',
    shortDesc: 'Oficina prática privada de massas, cortes, pães ou confeitaria.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 1,
    maxGuests: 12,
    defaultDurationHours: 3,
    prepMinutes: 45,
    supportsIngredientProvider: true,
    supportsAddons: false,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 20,
  },
  contratacao_recorrente: {
    id: 'contratacao_recorrente',
    label: 'Contratação recorrente',
    shortDesc: 'Plano periódico semanal, quinzenal ou mensal com chef fixo.',
    flowKind: 'presencial',
    liveModality: 'chef_a_caminho',
    minGuests: 1,
    maxGuests: 16,
    defaultDurationHours: 4,
    prepMinutes: 45,
    supportsIngredientProvider: true,
    supportsAddons: false,
    supportsDeliveryMode: false,
    supportsPickup: false,
    supportsRecurrence: true,
    baseDeliveryFee: 0,
    defaultRadiusKm: 18,
  },
};

export const ALL_SERVICE_MODALITIES: ModalityRule[] = Object.values(SERVICE_MODALITIES);

export function getModalityRule(modalityId?: ServiceModalityId): ModalityRule {
  if (modalityId && SERVICE_MODALITIES[modalityId]) {
    return SERVICE_MODALITIES[modalityId];
  }
  return SERVICE_MODALITIES.chef_em_casa;
}

export function inferModalityFromServiceText(serviceType: string, categoryIds: string[] = []): ServiceModalityId {
  const lower = serviceType.toLowerCase();
  if (lower.includes('marmita')) return 'marmitas';
  if (lower.includes('entrega') || lower.includes('encomenda')) return 'entregas_gastronomicas';
  if (lower.includes('confeit') || lower.includes('bolo') || lower.includes('doce')) return 'confeitaria';
  if (lower.includes('churras') || lower.includes('parrilla') || categoryIds.includes('churrasqueiro')) return 'churrasqueiro';
  if (lower.includes('românt') || lower.includes('romantic')) return 'jantar_romantico';
  if (lower.includes('buffet')) return 'buffet';
  if (lower.includes('aula') || lower.includes('oficina')) return 'aulas_gastronomia';
  if (lower.includes('recorrente') || lower.includes('semanal')) return 'contratacao_recorrente';
  if (lower.includes('evento') || lower.includes('festa') || categoryIds.includes('festas-e-eventos')) return 'festas_eventos';
  if (lower.includes('personalizada') || lower.includes('saudável')) return 'refeicoes_personalizadas';
  if (lower.includes('residencial')) return 'cozinheiro_residencial';
  if (lower.includes('experi') || lower.includes('degusta') || lower.includes('omakase')) return 'experiencias_culinarias';
  return 'chef_em_casa';
}

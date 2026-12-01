import { generateUniqueId } from '@/src/services/bookingRules';
import {
  Booking,
  Chef,
  ChefMenu,
  ConfirmationCodeRecord,
  FoodSafetyProfile,
  ShoppingItem,
} from '@/src/types/duchef';

/** Generate a deterministic-length 4-digit confirmation code with expiry & 3-attempt limit. */
export function generateConfirmationCode(
  purpose: 'chegada' | 'entrega',
  nowMs: number = Date.now(),
  ttlMinutes = 240
): ConfirmationCodeRecord {
  const numeric = String(1000 + Math.floor(Math.random() * 9000));
  return {
    code: numeric,
    purpose,
    expiresAt: new Date(nowMs + Math.max(5, ttlMinutes) * 60_000).toISOString(),
    attempts: 0,
    maxAttempts: 3,
    locked: false,
  };
}

/** Verify arrival or delivery confirmation code with expiry, attempt counter, and reuse protection. */
export function verifyConfirmationCode(
  record: ConfirmationCodeRecord | undefined,
  submittedCode: string,
  nowMs: number = Date.now()
): { ok: true; updated: ConfirmationCodeRecord } | { ok: false; error: string; updated?: ConfirmationCodeRecord } {
  if (!record) {
    return { ok: false, error: 'Código de confirmação não gerado para esta contratação.' };
  }
  if (record.verifiedAt) {
    return { ok: false, error: 'Este código já foi utilizado e não pode ser reutilizado.' };
  }
  if (record.locked || record.attempts >= record.maxAttempts) {
    return {
      ok: false,
      error: 'Código bloqueado após excesso de tentativas incorretas. Gere novo código ou acione o suporte.',
      updated: { ...record, locked: true },
    };
  }
  const expiresMs = Date.parse(record.expiresAt);
  if (Number.isFinite(expiresMs) && nowMs > expiresMs) {
    return {
      ok: false,
      error: 'Código expirado. Solicite um novo código de confirmação na tela de acompanhamento.',
      updated: { ...record, locked: true },
    };
  }

  const clean = submittedCode.trim();
  if (clean !== record.code) {
    const nextAttempts = record.attempts + 1;
    const locked = nextAttempts >= record.maxAttempts;
    return {
      ok: false,
      error: locked
        ? 'Código bloqueado após 3 tentativas inválidas.'
        : `Código incorreto. Tentativas restantes: ${record.maxAttempts - nextAttempts}.`,
      updated: { ...record, attempts: nextAttempts, locked },
    };
  }

  return {
    ok: true,
    updated: {
      ...record,
      attempts: record.attempts + 1,
      verifiedAt: new Date(nowMs).toISOString(),
    },
  };
}

/** Build non-sensitive booking summary for voluntary trusted-contact sharing (Demo). */
export function buildTrustedContactSummary(booking: Booking, chef?: Chef): string {
  return (
    `[DuChef Segurança Demo] Atendimento ${booking.code} · Chef ${chef?.name ?? 'Profissional'} · ` +
    `Data ${booking.date} das ${booking.time} às ${booking.endTime} · Região do evento registrada na plataforma.`
  );
}

/** Build structured food-safety dossier preserving all client allergies and cross-contamination alerts. */
export function buildFoodSafetyProfile(
  menu: ChefMenu | undefined,
  allergies: string[]
): FoodSafetyProfile {
  const cleanAllergies = Array.from(new Set(allergies.map((a) => a.trim()).filter(Boolean)));
  const ingredients = menu?.ingredientsSummary ?? menu?.courses ?? ['Ingredientes frescos selecionados'];
  const crossRisks =
    menu?.crossContaminationRisks ??
    (cleanAllergies.length > 0
      ? ['Cozinha compartilhada: higienizar utensílios, tábuas e chapas antes do preparo.']
      : ['Manter cadeia fria até o preparo.']);
  const substitutions = cleanAllergies.map(
    (tag) => `Substituição sugerida para "${tag}": validar insumos certificados sem traços com o chef.`
  );

  return {
    allergens: cleanAllergies,
    intolerances: cleanAllergies.filter((a) => /lactose|glúten|gluten/i.test(a)),
    crossContaminationRisks: [
      ...crossRisks,
      ...(ingredients.length > 0 ? [`Insumos previstos no menu: ${ingredients.join(', ')}.`] : []),
    ],
    substitutions,
    storageInstructions:
      menu?.storageInstructions ??
      'Conservar itens refrigerados entre 2°C e 5°C; consumir preparações prontas em até 72h ou congelar conforme orientação.',
  };
}

/** Scale menu ingredient shopping items proportionally by guest count. */
export function scaleMenuShoppingList(
  menu: ChefMenu,
  guests: number,
  bookingCode?: string
): ShoppingItem[] {
  const safeGuests = Math.max(1, Math.round(guests));
  return [
    {
      id: generateUniqueId('shop'),
      name: `Proteína / Base (${menu.title})`,
      quantity: `${(safeGuests * 0.28).toFixed(1)} kg`,
      category: 'Proteínas',
      estimatedCost: Number((safeGuests * 22).toFixed(2)),
      checked: false,
      bookingCode,
    },
    {
      id: generateUniqueId('shop'),
      name: 'Hortifruti, ervas e aromáticos frescos',
      quantity: `${safeGuests * 180} g`,
      category: 'Hortifruti',
      estimatedCost: Number((safeGuests * 7.5).toFixed(2)),
      checked: false,
      bookingCode,
    },
    {
      id: generateUniqueId('shop'),
      name: 'Laticínios / bases e acompanhamentos',
      quantity: `${safeGuests * 90} g`,
      category: 'Laticínios',
      estimatedCost: Number((safeGuests * 6.5).toFixed(2)),
      checked: false,
      bookingCode,
    },
  ];
}

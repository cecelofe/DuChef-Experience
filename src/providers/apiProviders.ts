import {
  AIProvider,
  AuthProvider,
  DemoDataProvider,
  LocationProvider,
  MapProvider,
  NotificationProvider,
  PaymentProvider,
  ProviderBundle,
  ProviderNotConfiguredError,
  RealtimeProvider,
  StorageProvider,
} from '@/src/providers/contracts';

/**
 * Real API contracts are intentionally unimplemented in this mission. Selecting
 * the `api` mode fails loudly instead of silently faking production behavior.
 */
const apiAuth: AuthProvider = {
  async getSession() {
    throw new ProviderNotConfiguredError('AuthProvider');
  },
  async signInDemo() {
    throw new ProviderNotConfiguredError('AuthProvider');
  },
  async signOut() {
    throw new ProviderNotConfiguredError('AuthProvider');
  },
};

const apiPayment: PaymentProvider = {
  async authorize() {
    throw new ProviderNotConfiguredError('PaymentProvider');
  },
  async refund() {
    throw new ProviderNotConfiguredError('PaymentProvider');
  },
};

const apiMap: MapProvider = {
  async getRoute() {
    throw new ProviderNotConfiguredError('MapProvider');
  },
  attribution() {
    return 'Provedor de mapas real não configurado.';
  },
};

const apiLocation: LocationProvider = {
  async requestPermission() {
    throw new ProviderNotConfiguredError('LocationProvider');
  },
  async watch() {
    throw new ProviderNotConfiguredError('LocationProvider');
  },
};

const apiRealtime: RealtimeProvider = {
  isConfigured() {
    return false;
  },
  async connect() {
    throw new ProviderNotConfiguredError('RealtimeProvider');
  },
  onCoordinate() {
    return () => {};
  },
  onState() {
    return () => {};
  },
  disconnect() {},
};

const apiNotifications: NotificationProvider = {
  async notify() {
    throw new ProviderNotConfiguredError('NotificationProvider');
  },
};

const apiStorage: StorageProvider = {
  async get() {
    throw new ProviderNotConfiguredError('StorageProvider');
  },
  async set() {
    throw new ProviderNotConfiguredError('StorageProvider');
  },
  async remove() {
    throw new ProviderNotConfiguredError('StorageProvider');
  },
};

const apiAI: AIProvider = {
  async recommendChefs() {
    throw new ProviderNotConfiguredError('AIProvider');
  },
};

const emptyData: DemoDataProvider = {
  label: 'Provider de dados real não configurado',
  chefs: {
    async list() {
      throw new ProviderNotConfiguredError('ApiDataProvider');
    },
    async getById() {
      throw new ProviderNotConfiguredError('ApiDataProvider');
    },
  },
};

export const apiProviders: ProviderBundle = {
  mode: 'api',
  auth: apiAuth,
  payment: apiPayment,
  map: apiMap,
  location: apiLocation,
  realtime: apiRealtime,
  notifications: apiNotifications,
  storage: apiStorage,
  ai: apiAI,
  data: emptyData,
};

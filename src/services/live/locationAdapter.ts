import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { LiveCoordinate } from '@/src/types/duchef';

export type LocationPermissionResult =
  | { status: 'granted' }
  | { status: 'denied'; reason: string }
  | { status: 'unavailable'; reason: string };

export interface LocationWatchHandle {
  stop: () => void;
}

/**
 * Request foreground-only location permission cleanly across iOS, Android, and Web.
 * Never claims background tracking without native capability/build setup.
 */
export async function requestForegroundLocationAccess(): Promise<LocationPermissionResult> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { status: 'unavailable', reason: 'Geolocalização não disponível neste navegador.' };
    }
    return { status: 'granted' };
  }
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return { status: 'unavailable', reason: 'Serviço de GPS do dispositivo está desativado.' };
    }
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return {
        status: 'denied',
        reason: 'Permissão de localização recusada. Ative o GPS em primeiro plano nas configurações.',
      };
    }
    return { status: 'granted' };
  } catch (err) {
    return {
      status: 'unavailable',
      reason: err instanceof Error ? err.message : 'Falha ao verificar permissão de GPS.',
    };
  }
}

/**
 * Start foreground GPS watch when user explicitly authorizes real GPS sharing.
 * Cleanly reports permission denial, GPS disabled, or signal errors without faking coordinates.
 */
export async function startForegroundGpsWatch(callbacks: {
  onCoordinate: (coord: LiveCoordinate) => void;
  onError: (code: 'permission_denied' | 'signal_lost' | 'unavailable', message: string) => void;
}): Promise<LocationWatchHandle | null> {
  const perm = await requestForegroundLocationAccess();
  if (perm.status === 'denied') {
    callbacks.onError('permission_denied', perm.reason);
    return null;
  }
  if (perm.status === 'unavailable') {
    callbacks.onError('unavailable', perm.reason);
    return null;
  }

  if (Platform.OS === 'web') {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        callbacks.onCoordinate({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: pos.coords.accuracy ?? undefined,
          timestamp: pos.timestamp || Date.now(),
          source: 'real_gps',
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          callbacks.onError('permission_denied', 'Permissão de GPS negada pelo navegador.');
        } else {
          callbacks.onError('signal_lost', 'Sinal de localização indisponível ou expirado no navegador.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
    return {
      stop: () => navigator.geolocation.clearWatch(watchId),
    };
  }

  try {
    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 4000,
        distanceInterval: 15,
      },
      (loc) => {
        callbacks.onCoordinate({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          accuracyMeters: loc.coords.accuracy ?? undefined,
          timestamp: loc.timestamp || Date.now(),
          source: 'real_gps',
        });
      }
    );
    return {
      stop: () => sub.remove(),
    };
  } catch (err) {
    callbacks.onError(
      'signal_lost',
      err instanceof Error ? err.message : 'Sinal GPS perdido no dispositivo.'
    );
    return null;
  }
}

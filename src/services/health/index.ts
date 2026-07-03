import { Platform } from 'react-native';
import { HealthService, UnavailableHealthService } from './HealthService';

export type { HealthService };

let cached: HealthService | null = null;

/**
 * Returns the platform-appropriate HealthService. If the native module can't
 * be loaded (e.g. running in Expo Go), we fall back to an unavailable service
 * so the app switches to manual-target mode instead of crashing.
 */
export function getHealthService(): HealthService {
  if (cached) return cached;
  try {
    if (Platform.OS === 'ios') {
      const { HealthKitService } = require('./healthkit');
      cached = new HealthKitService();
    } else if (Platform.OS === 'android') {
      const { HealthConnectService } = require('./healthConnect');
      cached = new HealthConnectService();
    } else {
      cached = new UnavailableHealthService();
    }
  } catch {
    cached = new UnavailableHealthService();
  }
  return cached ?? new UnavailableHealthService();
}

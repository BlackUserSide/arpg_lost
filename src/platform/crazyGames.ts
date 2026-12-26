import { createSafeStorage } from './localPlatform';
import type { Platform } from './platform';

// Basic Launch only. This build keeps saves local and does not offer the dev login.
type GameEvent = 'loadingStart' | 'loadingStop' | 'gameplayStart' | 'gameplayStop';
interface PortalSDK {
  init(): Promise<void>;
  readonly environment: string;
  readonly user?: { readonly systemInfo?: { readonly locale?: string } };
  readonly game: Record<GameEvent, () => void>;
}

async function loadSDK(): Promise<PortalSDK> {
  const host = window as Window & { CrazyGames?: { SDK?: PortalSDK } };
  if (!host.CrazyGames?.SDK) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('CrazyGames SDK unavailable'));
      document.head.appendChild(script);
    });
  }
  const sdk = host.CrazyGames?.SDK;
  if (!sdk) throw new Error('Missing CrazyGames SDK');
  return sdk;
}

export class CrazyGamesPlatform implements Platform {
  readonly name = 'crazygames';
  readonly storage = createSafeStorage();
  private sdk?: PortalSDK;

  constructor(private readonly load = loadSDK) {}

  async init(): Promise<void> {
    // A blocked or unresponsive SDK must not strand the player on the loading screen.
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const sdk = await Promise.race([
        this.load().then(async (portal) => {
          await portal.init();
          return portal;
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('CrazyGames SDK timeout')), 10000);
        }),
      ]);
      if (sdk.environment === 'crazygames' || sdk.environment === 'local') this.sdk = sdk;
    } catch (error) {
      console.warn('Playing offline without portal events', error);
    } finally {
      clearTimeout(timer);
    }
  }

  private send(event: GameEvent): void {
    try {
      this.sdk?.game[event]();
    } catch (error) {
      console.warn('CrazyGames event failed', event, error);
    }
  }

  loadingStart(): void { this.send('loadingStart'); }
  loadingStop(): void { this.send('loadingStop'); }
  gameplayStart(): void { this.send('gameplayStart'); }
  gameplayStop(): void { this.send('gameplayStop'); }

  getLanguages(): readonly string[] {
    try {
      const locale = this.sdk?.user?.systemInfo?.locale;
      return typeof locale === 'string' ? [locale] : [];
    } catch {
      return [];
    }
  }

  async getUser(): Promise<null> { return null; }
  isLoginAvailable(): boolean { return false; }
  async showLogin(): Promise<null> { return null; }
  onAuthChange(): void {}
}

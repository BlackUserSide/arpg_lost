import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveLocale } from '../i18n';
import { loadSettings, saveSettings } from '../save/settingsStore';
import { LocalPlatform } from './localPlatform';
import { CrazyGamesPlatform } from './crazyGames';
import { EventGuardPlatform } from './eventGuard';

function portal(environment: string, locale?: string) {
  const events: string[] = [];
  const sdk = {
    environment,
    user: { systemInfo: locale === undefined ? {} : { locale } },
    init: async () => { events.push('init'); },
    game: {
      loadingStart: () => events.push('load'),
      loadingStop: () => events.push('ready'),
      gameplayStart: () => events.push('play'),
      gameplayStop: () => events.push('pause'),
    },
  };
  return { events, sdk, platform: new EventGuardPlatform(new CrazyGamesPlatform(async () => sdk)) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CrazyGames Basic Launch', () => {
  it.each([
    ['de-AT', 'de'],
    ['uk-UA', 'uk'],
    ['fr-FR', 'en'],
    [undefined, 'en'],
  ])('uses portal locale %s independently of browser preferences', async (locale, expected) => {
    vi.stubGlobal('navigator', { languages: ['pl-PL'] });
    const { platform } = portal('crazygames', locale);
    await platform.init();
    expect(resolveLocale(null, platform.getLanguages())).toBe(expected);
    expect(resolveLocale(null, new LocalPlatform().getLanguages())).toBe('pl');
  });

  it('prefers a saved manual choice after reload', async () => {
    const { platform } = portal('crazygames', 'de-DE');
    await platform.init();
    saveSettings(platform.storage, { ...loadSettings(platform.storage), language: 'uk' });
    const saved = loadSettings(platform.storage);
    expect(resolveLocale(saved.language, platform.getLanguages())).toBe('uk');
  });

  it('uses English when the SDK cannot load', async () => {
    vi.stubGlobal('navigator', { languages: ['pl'] });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const platform = new CrazyGamesPlatform(async () => { throw new Error('offline'); });
    await platform.init();
    expect(resolveLocale(null, platform.getLanguages())).toBe('en');
  });

  it('keeps loading and gameplay distinct and sends each transition once', async () => {
    const { events, platform } = portal('crazygames');
    await platform.init();
    expect(platform.isLoginAvailable()).toBe(false);
    expect(await platform.getUser()).toBeNull();
    platform.loadingStart();
    platform.loadingStop();
    platform.gameplayStart();
    platform.gameplayStart();
    platform.gameplayStop();
    platform.gameplayStop();
    platform.gameplayStart();
    expect(events).toEqual(['init', 'load', 'ready', 'play', 'pause', 'play']);
  });

  it('never invokes a disabled SDK', async () => {
    const { events, platform } = portal('disabled');
    await platform.init();
    platform.loadingStart();
    platform.gameplayStart();
    expect(events).toEqual(['init']);
  });

  it('does not let a failed portal callback interrupt play', async () => {
    const { sdk, platform } = portal('local');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    sdk.game.gameplayStart = () => { throw new Error('offline'); };
    await platform.init();
    expect(() => platform.gameplayStart()).not.toThrow();
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it('continues without events if initialization hangs', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { events, sdk, platform } = portal('crazygames');
    sdk.init = () => new Promise<void>(() => {});
    const boot = platform.init();
    await vi.advanceTimersByTimeAsync(10000);
    await boot;
    platform.loadingStart();
    expect(events).toEqual([]);
  });
});

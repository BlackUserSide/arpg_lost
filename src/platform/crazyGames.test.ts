import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrazyGamesPlatform } from './crazyGames';
import { EventGuardPlatform } from './eventGuard';

function portal(environment: string) {
  const events: string[] = [];
  const sdk = {
    environment,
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
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CrazyGames Basic Launch', () => {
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

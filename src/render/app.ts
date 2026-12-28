import { betaSettings, type BetaSettings } from './betaSettings';
import { pagesConfig, syntheticLaunch } from '../platform/betaConfig';
import type * as Phaser from 'phaser';
import type { Profile } from '../core/progression/profile';
import { resolveLocale, setLocale, type Locale } from '../i18n';
import type { Platform, PlatformUser } from '../platform/platform';
import { BACKUP_KEY, loadProfile, SAVE_KEY, saveProfile } from '../save/profileStore';
import { loadSettings, saveSettings, type Settings } from '../save/settingsStore';
import { Soundscape, readLevels, type Levels } from './audio';
import { loadFonts } from './fonts';
import { showSaveWarning } from './saveWarning';

/** Session-wide state shared by scenes (stored in the game registry). */
export interface App {
  readonly platform: Platform;
  beta?: BetaSettings;
  readonly audio: Soundscape;
  setAudio(levels: Levels): void;
  user: PlatformUser | null;
  profile: Profile;
  settings: Settings;
  selectedCharacterId: string | undefined;
  /** Guest login hint: shown at most once per session after a meaningful moment. */
  loginHint: 'none' | 'pending' | 'shown';
  save(): void;
  /** Re-reads profile and settings (after login / cloud sync); resolves once the language and its fonts are ready. */
  reloadProfile(): Promise<void>;
  /**
   * Manual language choice: saved at once (it wins over the browser language from now on); the locale switches once
   * its fonts are loaded. When choices overlap, only the latest one is applied.
   */
  setLanguage(locale: Locale): Promise<void>;
  /** Closed-beta QA mode on / off (saved in the settings at once). */
  setQaMode(on: boolean): void;
}

export const APP_KEY = 'app';

/** Number of the latest locale switch: a slower, older font load must not switch the locale back. */
let localeRequest = 0;

/**
 * Switches the locale after its glyphs are loaded (Polish needs the latin-ext subsets, Ukrainian the Cyrillic ones),
 * so a screen rebuilt afterwards never bakes fallback fonts. Resolves false when a newer switch superseded this one.
 */
async function switchLocale(locale: Locale): Promise<boolean> {
  const request = ++localeRequest;
  await loadFonts(locale);
  if (request !== localeRequest) return false;
  setLocale(locale);
  document.documentElement.lang = locale;
  return true;
}

/** The saved choice, or the user's language as the platform reports it (browser now, CrazyGames SDK later). */
const applySettings = (platform: Platform, settings: Settings): Promise<boolean> => switchLocale(resolveLocale(settings.language, platform.getLanguages()));

export async function createApp(platform: Platform): Promise<App> {
  await platform.init();
  // Loading runs from here (SDK ready) until the first screen is built (MainMenuScene.create stops it).
  platform.loadingStart();
  const settings = loadSettings(platform.storage);
  await applySettings(platform, settings);
  // A save this build cannot read (newer version) loads read-only: never save over it.
  let loaded = loadProfile(platform.storage);
  let warned: 'storage' | 'incompatible' | undefined;
  function checkSaving(): void {
    const failed = platform.storage.persistenceError?.(SAVE_KEY) || platform.storage.persistenceError?.(BACKUP_KEY);
    const reason = failed ? 'storage' : loaded.readOnly ? 'incompatible' : undefined;
    if (reason && reason !== warned) showSaveWarning(reason);
    warned = reason;
  }
  const app: App = {
    platform,
    audio: new Soundscape(settings),
    setAudio: (levels) => {
      app.settings = { ...app.settings, audio: { ...levels } };
      app.audio.applyLevels(levels);
      saveSettings(platform.storage, app.settings);
    },
    user: await platform.getUser(),
    profile: loaded.profile,
    settings,
    selectedCharacterId: undefined,
    loginHint: 'none',
    save: () => {
      if (!loaded.readOnly) saveProfile(platform.storage, app.profile);
      app.beta?.saved();
      checkSaving();
    },
    // After login the portal may sync cloud data into storage, so re-read it (settings too).
    reloadProfile: async () => {
      loaded = loadProfile(platform.storage);
      app.profile = loaded.profile;
      app.settings = loadSettings(platform.storage);
      app.audio.applyLevels(readLevels(app.settings));
      await applySettings(platform, app.settings);
      checkSaving();
    },
    setLanguage: async (locale) => {
      app.settings = { ...app.settings, language: locale };
      saveSettings(platform.storage, app.settings);
      await switchLocale(locale);
    },
    setQaMode: (on) => {
      const next: Settings = { ...app.settings, qa: true };
      if (!on) delete next.qa;
      app.settings = next;
      saveSettings(platform.storage, app.settings);
    },
  };
  if (__BETA_EVENTS__ && !loaded.readOnly) {
    const launch = import.meta.env.MODE === 'beta-test' ? syntheticLaunch() : undefined;
    const config = pagesConfig(__PAGES_BUILD__, location.origin, window.top === window, launch);
    if (config) app.beta = betaSettings(app, loaded.integrity === 'new', config);
  }
  app.selectedCharacterId = app.profile.characters[0]?.id;
  checkSaving();
  return app;
}

export function getApp(scene: Phaser.Scene): App {
  return scene.registry.get(APP_KEY) as App;
}

import * as Phaser from 'phaser';
import { templeClass } from './experiment';
import { createCharacter } from './core/progression/profile';
import { profileRules } from './data/profile';
import { content } from './data';
import { EventGuardPlatform } from './platform/eventGuard';
import { CrazyGamesPlatform } from './platform/crazyGames';
import { LocalPlatform } from './platform/localPlatform';
import { t } from './i18n';
import { APP_KEY, createApp } from './render/app';
import { CreateCharacterScene } from './render/CreateCharacterScene';
import { InventoryScene } from './render/InventoryScene';
import { RunScene } from './render/RunScene';
import { MainMenuScene } from './render/MainMenuScene';
import { installOrientationGate } from './render/orientationGate';
import { PassiveTreeScene } from './render/PassiveTreeScene';
import { failPreloader, preloaderAppReady, preloaderBundleReady } from './render/preloader';
import { SupportsScene } from './render/SupportsScene';
import { fitViewport } from './render/viewport';

async function boot(): Promise<void> {
  // The page shell gets its size before the canvas does (iOS layout box quirks, render/viewport.ts).
  const keepViewportFit = fitViewport();
  // Portal state events go out only on a change (eventGuard.ts).
  const portal = import.meta.env.MODE === 'crazygames' && __BETA_CODE_HASH__ === '';
  // A prototype reload discards even the backup, settings and tutorial state.
  const platform = new EventGuardPlatform(import.meta.env.DEV && templeClass
    ? templePlatform()
    : portal ? new CrazyGamesPlatform() : new LocalPlatform());
  // The inline preloader (index.html) is up since the first paint; render/preloader.ts moves it through the stages.
  preloaderBundleReady();
  // Closed-beta test build only (GitHub Pages): the access window. Empty hash = no gate, and the module is not bundled.
  if (__BETA_CODE_HASH__ !== '') {
    const { runBetaGate } = await import('./render/betaGate');
    await runBetaGate(platform, __BETA_CODE_HASH__);
  }
  // Resolves the language and loads its fonts before the first scene draws text.
  const app = await createApp(platform);
  const scenes = [MainMenuScene, CreateCharacterScene, InventoryScene, RunScene, PassiveTreeScene, SupportsScene];
  if (import.meta.env.DEV && templeClass) {
    const hero = createCharacter(app.profile, { name: 'Ash', classId: templeClass }, profileRules, Object.keys(content.classes));
    if (!hero.ok) throw new Error(hero.error);
    app.selectedCharacterId = hero.character.id;
    app.settings.tutorial = 'done';
    scenes.splice(scenes.indexOf(RunScene), 1);
    scenes.unshift(RunScene);
  }
  preloaderAppReady();

  app.audio.install();
  const game = new Phaser.Game({
    audio: { noAudio: true }, // Soundscape owns the Web Audio context.
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0b0a0e',
    // Full screen takes the page shell around the game (index.html), so DOM overlays such as the name input go with it.
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%', fullscreenTarget: 'shell' },
    // Touch pointers: pinch zoom on the passive tree; in a run the stick, the attack button and a skill / the potion at once.
    input: { activePointers: 4 },
    scene: scenes,
    callbacks: { preBoot: (g) => g.registry.set(APP_KEY, app) },
  });

  game.events.once(Phaser.Core.Events.DESTROY, () => app.audio.destroy());
  keepViewportFit(game);
  // Phones play in landscape only: a cover asks to turn the phone while it is held upright.
  installOrientationGate(game);

  // Dev-only handle for debugging from the console.
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;

  platform.onAuthChange((user) => {
    app.user = user;
    game.events.emit('auth-changed');
  });
}

function templePlatform(): LocalPlatform {
  const sandbox = new Map<string, string>();
  return new LocalPlatform({
    getItem: key => sandbox.get(key) ?? null,
    setItem: (key, value) => sandbox.set(key, value),
    removeItem: key => sandbox.delete(key),
  });
}

boot().catch((error: unknown) => {
  console.error(error);
  failPreloader(t('boot.failed'));
});

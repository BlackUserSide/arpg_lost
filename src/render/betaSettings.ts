import type * as Phaser from 'phaser';
import { getLocale, t, type Locale } from '../i18n';
import { BetaEvents, KEY, type BetaConfig } from '../platform/betaEvents';
import { SAVE_KEY } from '../save/profileStore';
import type { App } from './app';

// Keep these translations out of portal and development bundles.
const messages = {
  en: {
    title: 'Beta statistics',
    notice: 'Help us improve the first steps and map difficulty. We record sessions, hero creation, class, levels, maps, missions, results, timing, build, QA use and random IDs. No names or saves.',
    privacy: 'Optional. EU storage for up to 30 days or until beta ends, whichever comes first. In sound settings, turn sharing off to clear pending events or delete past data separately. Clearing browser data loses your deletion key. Restoring a save does not restore it.',
    yes: 'Share statistics', no: 'Play without sharing', off: 'Stop sharing', remove: 'Delete my history',
    confirm: 'Stop sharing and permanently delete statistics for this browser?', failed: 'Sharing is off. Deletion not confirmed. Retry here.',
    done: 'History deleted', unavailable: 'Sharing unavailable',
  },
  uk: {
    title: 'Статистика бета-тесту',
    notice: 'Допоможіть покращити перші кроки й складність мап. Збираємо дані про сесії, створення героя, клас, рівні, мапи, місії, результати, час, версію гри, використання QA та випадкові ідентифікатори. Без імен і збережень.',
    privacy: 'Участь добровільна. Зберігаємо в ЄС до 30 днів або до кінця тесту, якщо він настане раніше. У налаштуваннях звуку можна вимкнути збір і очистити чергу або окремо видалити історію. Очищення даних браузера стирає ключ видалення. Збереження гри його не відновить.',
    yes: 'Ділитися статистикою', no: 'Грати без збору даних', off: 'Припинити збір', remove: 'Видалити мою історію',
    confirm: 'Припинити збір і назавжди видалити статистику цього браузера?', failed: 'Збір вимкнено. Видалення не підтверджено. Спробуйте ще раз.',
    done: 'Історію видалено', unavailable: 'Збір недоступний',
  },
  de: {
    title: 'Beta-Statistik',
    notice: 'Hilf uns, Einstieg und Schwierigkeitsgrad zu verbessern. Wir erfassen Sitzungen, Heldenerstellung, Klasse, Stufen, Karten, Missionen, Ergebnisse, Zeiten, Spielversion, QA-Nutzung und zufällige IDs. Keine Namen oder Spielstände.',
    privacy: 'Freiwillig. Speicherung in der EU für höchstens 30 Tage, längstens bis zum Ende der Beta. In den Toneinstellungen kannst du die Erfassung stoppen und die Warteschlange leeren oder bisherige Daten separat löschen. Beim Löschen der Browserdaten geht der Löschschlüssel verloren. Ein Spielstand stellt ihn nicht wieder her.',
    yes: 'Statistik teilen', no: 'Ohne Statistik spielen', off: 'Erfassung stoppen', remove: 'Verlauf löschen',
    confirm: 'Erfassung stoppen und Statistik dieses Browsers endgültig löschen?', failed: 'Erfassung gestoppt. Löschung nicht bestätigt. Bitte erneut versuchen.',
    done: 'Verlauf gelöscht', unavailable: 'Erfassung nicht verfügbar',
  },
  pl: {
    title: 'Statystyki bety',
    notice: 'Pomóż nam poprawić początek gry i trudność map. Zbieramy dane o sesjach, tworzeniu bohatera, klasie, poziomach, mapach, misjach, wynikach, czasie, wersji, użyciu QA i losowe identyfikatory. Bez imion i zapisów gry.',
    privacy: 'Udział jest dobrowolny. Dane przechowujemy w UE do 30 dni lub do końca bety, jeśli nastąpi wcześniej. W ustawieniach dźwięku możesz wyłączyć zbieranie i wyczyścić kolejkę albo osobno usunąć historię. Wyczyszczenie danych przeglądarki usuwa klucz do kasowania. Zapis gry go nie przywróci.',
    yes: 'Udostępnij statystyki', no: 'Graj bez statystyk', off: 'Wyłącz zbieranie', remove: 'Usuń moją historię',
    confirm: 'Wyłączyć zbieranie i trwale usunąć statystyki tej przeglądarki?', failed: 'Zbieranie wyłączone. Nie potwierdzono usunięcia. Spróbuj ponownie.',
    done: 'Historia usunięta', unavailable: 'Zbieranie niedostępne',
  },
} satisfies Record<Locale, Record<string, string>>;

function button(label: string, action: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.textContent = label;
  element.onclick = action;
  return element;
}

function open(scene: Phaser.Scene, app: App, events: BetaEvents, parent?: HTMLDialogElement): void {
  const copy = messages[getLocale()];
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog';
  dialog.style.width = 'min(600px, 94vw)';
  dialog.style.fontSize = 'clamp(14px, 4.4vh, 17px)';
  dialog.setAttribute('aria-label', copy.title);
  const title = document.createElement('h2');
  title.tabIndex = -1;
  title.autofocus = true;
  title.textContent = copy.title;
  dialog.append(title);
  for (const text of [copy.notice, copy.privacy]) {
    const p = document.createElement('p');
    p.style.margin = '0.5em 0';
    p.textContent = text;
    dialog.append(p);
  }
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:0 8px;justify-content:center';
  dialog.append(status, actions);
  const choose = async (on: boolean) => {
    actions.replaceChildren();
    await events.consent(on, !!app.profile.characters.length);
    if (events.choice === 'unavailable') paint();
    else dialog.close();
  };
  function paint(): void {
    actions.replaceChildren();
    if (events.choice === 'unavailable') status.textContent = copy.unavailable;
    else {
      if (events.choice === 'on') actions.append(button(copy.off, () => void choose(false)));
      else if (events.choice !== 'deleting' && scene.scene.key === 'main-menu') {
        actions.append(button(copy.yes, () => void choose(true)));
      }
      if (events.hasHistory) actions.append(button(copy.remove, () => {
        status.textContent = copy.confirm;
        actions.replaceChildren(button(copy.remove, async () => {
          actions.replaceChildren();
          status.textContent = await events.erase() ? copy.done : copy.failed;
          paint();
        }), button(t('common.back'), () => dialog.close()));
      }));
    }
    actions.append(events.choice === 'ask' ? button(copy.no, () => void choose(false)) : button(t('common.back'), () => dialog.close()));
  }
  paint();
  dialog.onkeydown = dialog.onkeyup = event => event.stopPropagation();
  const cleanup = () => {
    scene.events.off('shutdown', cleanup);
    dialog.remove();
    if (!parent?.open && scene.input) scene.input.enabled = true;
  };
  scene.events.once('shutdown', cleanup);
  dialog.onclose = cleanup;
  (document.getElementById('shell') ?? document.body).append(dialog);
  scene.input.enabled = false;
  dialog.showModal();
}

export type BetaSettings = ReturnType<typeof betaSettings>;

export function betaSettings(app: App, fresh: boolean, config: BetaConfig) {
  const events = new BetaEvents(config);
  const signature = (): string | null => {
    try {
      return JSON.parse(app.platform.storage.getItem(SAVE_KEY) ?? 'null')?.sig ?? null;
    } catch {
      return null;
    }
  };
  const hide = () => { if (document.hidden) void events.flush(true); };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', () => void events.flush(true));
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === KEY) events.sync();
  });
  return {
    events,
    saved() { events.saved(signature(), app.profile.characters.map(c => c.id)); },
    menu(scene: Phaser.Scene) {
      void events.menu(!!app.profile.characters.length, signature(), fresh).then(ask => {
        if (ask && scene.scene.isActive()) open(scene, app, events);
      });
    },
    settings(scene: Phaser.Scene, dialog: HTMLDialogElement) {
      if (scene.scene.key === 'main-menu' || events.hasHistory) {
        dialog.append(button(messages[getLocale()].title, () => open(scene, app, events, dialog)));
      }
    },
  };
}

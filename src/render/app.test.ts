import { afterEach, expect, it, vi } from 'vitest';
import { LocalPlatform } from '../platform/localPlatform';
import { BACKUP_KEY, SAVE_KEY } from '../save/profileStore';
import { createApp } from './app';
import { showSaveWarning } from './saveWarning';

vi.mock('./fonts', () => ({ loadFonts: async () => {} }));
vi.mock('./saveWarning', () => ({ showSaveWarning: vi.fn() }));

function setup() {
  const data = new Map<string, string>();
  const storage = {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
  };
  vi.stubGlobal('window', { localStorage: storage, location: { search: '' } });
  vi.stubGlobal('document', { documentElement: {} });
  return { data, storage };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([SAVE_KEY, BACKUP_KEY])('protects both slots when reading %s fails, then recovers on reload', async (blocked) => {
  const { storage } = setup();
  storage.getItem.mockImplementation((key) => {
    if (key === blocked) throw new Error('blocked');
    return null;
  });
  const app = await createApp(new LocalPlatform());
  app.save();
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(showSaveWarning).toHaveBeenCalledWith('storage');
  storage.getItem.mockImplementation(() => null);
  await app.reloadProfile();
  app.save();
  expect(storage.setItem).toHaveBeenCalledTimes(2);
  expect(showSaveWarning).toHaveBeenCalledTimes(1);
});

it('keeps the latest session save after failed writes and retries without repeating warnings', async () => {
  const { storage, data } = setup();
  const app = await createApp(new LocalPlatform());
  app.save();
  expect(showSaveWarning).not.toHaveBeenCalled();
  storage.setItem.mockImplementation(() => { throw new Error('full'); });
  app.profile.records.bossKills = 7;
  app.save();
  app.save();
  await app.reloadProfile();
  expect(app.profile.records.bossKills).toBe(7);
  expect(showSaveWarning).toHaveBeenCalledTimes(1);
  storage.setItem.mockImplementation((key, value) => { data.set(key, value); });
  app.save();
  expect((await createApp(new LocalPlatform())).profile.records.bossKills).toBe(7);
  expect(showSaveWarning).toHaveBeenCalledTimes(1);
});

it('warns on reload of a newer save and keeps it intact', async () => {
  const { data } = setup();
  const app = await createApp(new LocalPlatform());
  const newer = JSON.stringify({ version: 999, profile: {} });
  data.set(SAVE_KEY, newer);
  await app.reloadProfile();
  app.save();
  expect(showSaveWarning).toHaveBeenCalledWith('incompatible');
  expect(data.get(SAVE_KEY)).toBe(newer);
  expect(data.has(BACKUP_KEY)).toBe(false);
});

it('silently restores a valid backup after tampering', async () => {
  const { data } = setup();
  const app = await createApp(new LocalPlatform());
  app.save();
  const original = data.get(BACKUP_KEY);
  const envelope = JSON.parse(data.get(SAVE_KEY)!) as { sig: string };
  envelope.sig = 'edited';
  data.set(SAVE_KEY, JSON.stringify(envelope));
  await app.reloadProfile();
  expect(data.get(SAVE_KEY)).toBe(original);
  expect(showSaveWarning).not.toHaveBeenCalled();
});

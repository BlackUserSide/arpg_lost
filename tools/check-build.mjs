import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Use uncompressed file sizes in decimal MB. This conservative check runs
// before packaging. The portal measures actual startup separately at gameplayStart.
const root = process.argv[2] ?? 'dist';
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile());
const bytes = files.reduce((sum, entry) => sum + statSync(join(entry.parentPath, entry.name)).size, 0);
const MB = 1_000_000;
const summary = (bytes / MB).toFixed(2) + ' MB (' + bytes + ' bytes), ' + files.length + ' files';
console.log('[budget] ' + summary);
if (!files.length || files.length > 1500 || bytes > 250 * MB) {
  console.error('[budget] Empty build or CrazyGames package limit exceeded (250 MB / 1500 files).');
  process.exitCode = 1;
} else if (bytes > 18 * MB) {
  console.warn('[budget] Above our 18 MB target. Verify actual initial download in CrazyGames Preview (20 MB mobile homepage, 50 MB general).');
}

import type { BetaConfig } from './betaEvents';

type Launch = Omit<BetaConfig, 'build'>;

// Keep real collection disabled until the privacy and launch reviews pass.
const approved: Launch | null = null;

export function pagesConfig(build: string, origin: string, standalone: boolean, launch: Launch | null = approved): BetaConfig | null {
  if (!standalone || !launch || origin !== launch.policy.origin || !launch.policy.builds.has(build)) return null;
  if (!/^pages-[1-9]\d{0,19}-[1-9]\d{0,5}$/.test(build)) return null;
  return { ...launch, build };
}

// Exercise the same gated artifact locally with a disposable browser and intercepted requests.
export function syntheticLaunch(): Launch {
  return {
    policy: { origin: 'https://example.github.io', start: 0, end: Date.UTC(2030, 0), builds: new Map([['pages-123456-1', 'standard']]) },
    endpoint: 'https://example.invalid/functions/v1/beta-events',
  };
}

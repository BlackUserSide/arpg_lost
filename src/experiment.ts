// Development builds only. The campaign has an isolated profile.
const params = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : undefined;
export const chaptersEnabled = params?.get('campaign') === 'chapters';
const temple = params?.get('temple');
export const templeClass = !chaptersEnabled && temple != null
  ? temple === 'mage' || temple === 'ranger' ? temple : 'warrior'
  : undefined;
export const earlyCold = chaptersEnabled && params?.get('cold') === '1';
export const crown30 = chaptersEnabled && params?.get('crown') === '30';
export const objectiveTime = params?.get('waves') === '255' ? 255 : params?.get('waves') === '0' ? 0 : 240;

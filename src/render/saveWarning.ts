import { t } from '../i18n';
import './soundPanel.css';

export function showSaveWarning(reason: 'storage' | 'incompatible'): void {
  document.querySelector('.save-warning')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog save-warning';
  const title = document.createElement('h2');
  title.id = 'save-warning-title';
  title.textContent = t('save.title');
  dialog.setAttribute('aria-labelledby', title.id);
  const message = document.createElement('p');
  message.textContent = t(reason === 'storage' ? 'save.storage' : 'save.incompatible');
  const button = document.createElement('button');
  button.textContent = t('save.continue');
  button.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.onkeydown = dialog.onkeyup = (event) => event.stopPropagation();
  dialog.append(title, message, button);
  (document.getElementById('shell') ?? document.body).append(dialog);
  dialog.showModal();
}

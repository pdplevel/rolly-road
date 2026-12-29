// Backups move through Files, without a server or a network request.
const panel = document.querySelector('[data-save-key]');
const key = panel.dataset.saveKey;
const version = 1;
const status = panel.querySelector('[role="status"]');
const choose = panel.querySelector('input');
const replace = panel.querySelector('[data-replace]');
let selectedSave = null;

function parseSave(text) {
  return JSON.parse(text, (name, value) => {
    if (name === '__proto__' || name === 'constructor' || name === 'prototype') throw new Error('Invalid save key');
    return value;
  });
}

function validSave(save) {
  if (save?.v !== version || !Number.isInteger(save.level) || save.level < 1) return false;
  if (key === 'driving-town-v1') return ['car', 'suv', 'f1', 'p4', 'truck'].includes(save.ride);
  return Number.isInteger(save.coins) && save.coins >= 0 && Array.isArray(save.owned) &&
    save.owned.every(ride => typeof ride === 'string');
}

panel.querySelector('[data-export]').addEventListener('click', async () => {
  let save;
  try {
    save = parseSave(localStorage.getItem(key));
  } catch {
    status.textContent = 'This browser could not read the saved game.';
    return;
  }
  if (!validSave(save)) {
    status.textContent = 'No saved progress was found here. Open the same Home Screen icon or Safari profile used to play.';
    return;
  }

  const text = JSON.stringify({ game: key, version, save });
  const file = new File([text], key.replace(/-v1$/, '') + '-backup.json', { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      status.textContent = 'Backup shared.';
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
  status.textContent = 'Backup downloaded. Look for it in Files.';
});

panel.querySelector('[data-choose]').addEventListener('click', () => choose.click());
choose.addEventListener('change', async () => {
  const file = choose.files[0];
  if (!file) return;

  selectedSave = null;
  replace.hidden = true;
  try {
    const backup = parseSave(await file.text());
    if (backup.game !== key || backup.version !== version || !validSave(backup.save)) throw new Error('Invalid backup');
    selectedSave = backup.save;
    status.textContent = 'Backup ready. Restoring will replace progress on this address.';
    replace.hidden = false;
  } catch {
    status.textContent = 'This file is not a backup for this game.';
  } finally {
    choose.value = '';
  }
});

replace.addEventListener('click', () => {
  if (!selectedSave) return;
  try {
    localStorage.setItem(key, JSON.stringify(selectedSave));
  } catch {
    status.textContent = 'This browser could not save the restored progress.';
    return;
  }
  location.reload();
});

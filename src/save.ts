import { DICE_MAP, newSave, type SaveData } from './core/meta';

const KEY = 'dice_bastion_save_v1';

export function loadSave(): SaveData {
  const base = newSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Partial<SaveData>;
    // dice types that were retired fall back to the basic dice
    if (data.selectedDice && !DICE_MAP[data.selectedDice]) data.selectedDice = 'd_basic';
    return {
      ...base,
      ...data,
      upgrades: { ...base.upgrades, ...(data.upgrades ?? {}) },
      research: { ...base.research, ...(data.research ?? {}) },
      milestones: { ...base.milestones, ...(data.milestones ?? {}) },
      bestWaveByThreat: { ...base.bestWaveByThreat, ...(data.bestWaveByThreat ?? {}) },
      settings: { ...base.settings, ...(data.settings ?? {}) },
    };
  } catch {
    return base;
  }
}

export function writeSave(s: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable (private mode) – progress lives for this session only */
  }
}

export function resetSave(): SaveData {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return newSave();
}

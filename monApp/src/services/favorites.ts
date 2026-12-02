import { reactive, computed, watch } from 'vue';

const KEY = 'favorites';

let scope = 'guest';
function storageKey() {
  return `${KEY}:${scope}`;
}

function load(): string[] {
  try {
    const raw = localStorage.getItem(storageKey());
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

const state = reactive<{ ids: string[] }>({ ids: load() });

watch(
  state,
  (val) => {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(val.ids));
    } catch {
      // ignore
    }
  },
  { deep: true },
);

export function setFavoritesScope(uid?: string) {
  scope = uid || 'guest';
  state.ids.splice(0, state.ids.length, ...load());
}

export function useFavorites() {
  const isFavorite = (id?: string) => !!id && state.ids.includes(id);

  function toggle(id?: string) {
    if (!id) return;
    const idx = state.ids.indexOf(id);
    if (idx >= 0) state.ids.splice(idx, 1);
    else state.ids.push(id);
  }

  const ids = computed(() => state.ids);

  return { ids, isFavorite, toggle };
}
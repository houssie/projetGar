import { reactive, computed, watch } from 'vue';
import type { Plat } from '@/services/plats';

export interface CartItem {
  id: string;
  nom: string;
  prix: number;
  imageUrl: string;
  quantite: number;
  stock: number;
}

interface CartState {
  items: CartItem[];
  promo: string;
}

const KEY = 'cart-state';

let scope = 'guest';
function storageKey() {
  return `${KEY}:${scope}`;
}

function load(): CartState {
  try {
    const raw = localStorage.getItem(storageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      return { items: parsed.items ?? [], promo: parsed.promo ?? '' };
    }
  } catch {
    // ignore
  }
  return { items: [], promo: '' };
}

const state = reactive<CartState>(load());

watch(
  state,
  (val) => {
    try {
      localStorage.setItem(storageKey(), JSON.stringify({ items: val.items, promo: val.promo }));
    } catch {
      // ignore
    }
  },
  { deep: true },
);

export function setCartScope(uid?: string) {
  scope = uid || 'guest';
  const loaded = load();
  state.items.splice(0, state.items.length, ...loaded.items);
  state.promo = loaded.promo;
}

const PROMOS: Record<string, number> = {
  PROMO10: 0.1,
  MARKET5: 0.05,
};

export function useCart() {
  const total = computed(() =>
    state.items.reduce((s, i) => s + i.prix * i.quantite, 0),
  );

  const count = computed(() =>
    state.items.reduce((s, i) => s + i.quantite, 0),
  );

  const discount = computed(() => {
    const rate = PROMOS[state.promo.trim().toUpperCase()] ?? 0;
    return total.value * rate;
  });

  const totalWithDiscount = computed(() => total.value - discount.value);

  function add(plat: Plat, quantite = 1) {
    if (!plat.id) return;
    const max = plat.stock ?? 0;
    if (max <= 0) return;
    const q = Math.max(1, Math.min(quantite, max));
    const existing = state.items.find((i) => i.id === plat.id);
    if (existing) {
      existing.stock = max;
      existing.quantite = Math.min(existing.quantite + q, max);
    } else {
      state.items.push({
        id: plat.id,
        nom: plat.nom,
        prix: plat.prix,
        imageUrl: plat.imageUrl,
        quantite: q,
        stock: max,
      });
    }
  }

  function setQuantite(id: string, q: number) {
    const it = state.items.find((i) => i.id === id);
    if (!it) return;
    const max = it.stock > 0 ? it.stock : q;
    it.quantite = Math.max(1, Math.min(q, max));
  }

  function remove(id: string) {
    const idx = state.items.findIndex((i) => i.id === id);
    if (idx >= 0) state.items.splice(idx, 1);
  }

  function clear() {
    state.items.splice(0, state.items.length);
    state.promo = '';
  }

  function applyPromo(code: string): boolean {
    const c = code.trim().toUpperCase();
    if (PROMOS[c]) {
      state.promo = c;
      return true;
    }
    state.promo = '';
    return false;
  }

  return {
    items: state.items,
    total,
    count,
    discount,
    totalWithDiscount,
    promo: computed(() => state.promo),
    add,
    setQuantite,
    remove,
    clear,
    applyPromo,
  };
}
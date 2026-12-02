<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Le Marché</span>
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button v-if="isAdmin" router-link="/ajout">
            <ion-icon :icon="add" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <section class="market-hero">
        <div class="hero-copy">
          <span class="hero-kicker">LE MARCHÉ, EN UN CLIC</span>
          <h1>Du bon, du frais,<br />tout près.</h1>
          <p>Les essentiels du quotidien, choisis avec goût.</p>
          <span class="hero-count">{{ filtered.length }} produits à découvrir</span>
        </div>
        <div class="hero-orbit orbit-one"></div>
        <div class="hero-orbit orbit-two"></div>
        <div class="hero-sticker" aria-hidden="true">
          <span>100%</span>
          <small>plaisir<br />au quotidien</small>
        </div>
      </section>

      <div class="section-heading">
        <div>
          <span class="section-kicker">LA SÉLECTION DU MOMENT</span>
          <h2>Faites votre marché</h2>
        </div>
        <span class="section-mark" aria-hidden="true">✳</span>
      </div>

      <ion-searchbar
        v-model="search"
        placeholder="Rechercher un produit..."
      />

      <div class="chips">
        <ion-chip
          v-for="cat in cats"
          :key="cat"
          :color="selectedCat === cat ? 'primary' : 'light'"
          @click="selectedCat = selectedCat === cat ? '' : cat"
        >
          <ion-label>{{ cat }}</ion-label>
        </ion-chip>
      </div>

      <div class="browse-tools">
        <span class="browse-label">Parcourir</span>
        <ion-button
          class="favorites-filter"
          :class="{ selected: favoritesOnly }"
          fill="outline"
          size="small"
          @click="favoritesOnly = !favoritesOnly"
        >
          <ion-icon slot="start" :icon="favoritesOnly ? heart : heartOutline" />
          {{ favoritesOnly ? 'Mes favoris' : 'Favoris' }}
          <span v-if="favoriteCount" class="favorite-count">{{ favoriteCount }}</span>
        </ion-button>
      </div>

      <div v-if="loading" class="ion-text-center ion-padding">Chargement...</div>

      <div v-else-if="loadError" class="ion-text-center ion-padding">
        <p color="danger">{{ loadError }}</p>
      </div>

      <div v-else-if="filtered.length === 0" class="ion-text-center ion-padding">
        <div class="no-results">
          <span aria-hidden="true">{{ favoritesOnly ? '♡' : '⌕' }}</span>
          <h2>{{ favoritesOnly ? 'Aucun favori pour le moment' : 'Aucun produit trouvé' }}</h2>
          <p>
            {{ favoritesOnly
              ? 'Touchez le cœur sur un produit pour le retrouver ici.'
              : 'Essayez un autre mot-clé ou ajustez vos filtres.' }}
          </p>
          <ion-button v-if="favoritesOnly || search || selectedCat" fill="outline" @click="resetFilters">
            Réinitialiser les filtres
          </ion-button>
        </div>
      </div>

      <div v-else class="products-grid">
        <ion-card
          v-for="plat in filtered"
          :key="plat.id"
          class="product-card"
        >
          <div class="card-body" @click="goDetail(plat.id)">
            <img v-if="plat.imageUrl" :src="plat.imageUrl" class="plat-img" />
            <div v-else class="plat-img placeholder"><span>✳</span></div>
            <span v-if="plat.promo || (plat.prixBarre && plat.prixBarre > 0)" class="promo-ribbon">
              Offre du jour
            </span>
            <div class="info">
              <h2>{{ plat.nom }}</h2>
              <p class="cat">{{ plat.categorie }}<span v-if="plat.unite"> · {{ plat.unite }}</span></p>
              <p class="prix">
                {{ plat.prix }} €
                <span v-if="plat.prixBarre" class="old">{{ plat.prixBarre }} €</span>
              </p>
              <p class="stock" :class="{ out: plat.stock <= 0 }">
                {{ plat.stock > 0 ? `Stock: ${plat.stock}` : 'Rupture' }}
              </p>
            </div>
          </div>

          <div class="actions" @click.stop>
            <ion-button
              fill="clear"
              :color="isFavorite(plat.id) ? 'danger' : 'medium'"
              @click="toggle(plat.id)"
            >
              <ion-icon :icon="heart" />
            </ion-button>

            <ion-button
              fill="solid"
              size="small"
              :disabled="plat.stock <= 0"
              @click="addToCart(plat)"
            >
              <ion-icon slot="start" :icon="cart" />
              Ajouter
            </ion-button>

            <template v-if="isAdmin">
              <ion-button fill="clear" color="primary" :router-link="`/edit/${plat.id}`">
                <ion-icon :icon="create" />
              </ion-button>
              <ion-button fill="clear" color="danger" @click="onDelete(plat)">
                <ion-icon :icon="trash" />
              </ion-button>
            </template>
          </div>
        </ion-card>
      </div>

      <div v-if="hasMore || loadingMore || loadingFiltered" class="pagination-controls">
        <p v-if="loadingFiltered">Chargement de tous les résultats pour vos filtres…</p>
        <p v-if="pageError" class="pagination-error">{{ pageError }}</p>
        <ion-button
          v-if="!loadingFiltered"
          fill="outline"
          :disabled="loadingMore || refreshingPages"
          @click="loadMore"
        >
          {{ pageError ? 'Réessayer' : loadingMore ? 'Chargement…' : 'Voir plus de produits' }}
        </ion-button>
      </div>
    </ion-content>

    <BottomNav />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonList,
  IonCard,
  IonSearchbar,
  IonChip,
  IonLabel,
  IonBadge,
  toastController,
  alertController,
} from '@ionic/vue';
import { add, create, trash, cart, heart, heartOutline } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { useAuth } from '@/services/useAuth';
import { useCart } from '@/services/cart';
import { useFavorites } from '@/services/favorites';
import {
  Plat,
  PlatCursor,
  subscribePlats,
  fetchPlatsPage,
  deletePlat,
  CATEGORIES,
} from '@/services/plats';
import BottomNav from '@/components/BottomNav.vue';

const router = useRouter();
const { isAdmin } = useAuth();
const { add: addCart } = useCart();
const { ids: favoriteIds, isFavorite, toggle } = useFavorites();

const plats = ref<Plat[]>([]);
const loading = ref(true);
const loadError = ref('');
const search = ref('');
const selectedCat = ref('');
const favoritesOnly = ref(false);
const hasMore = ref(false);
const loadingMore = ref(false);
const loadingFiltered = ref(false);
const refreshingPages = ref(false);
const pageError = ref('');
const cats = CATEGORIES;
let unsub: (() => void) | null = null;
let firstPage: Plat[] = [];
let extraPages: Plat[] = [];
let firstPageIds: string[] = [];
let pageCursor: PlatCursor | null = null;
let loadedExtraCount = 0;
let refreshVersion = 0;

const favoriteCount = computed(() => favoriteIds.value.length);
const hasActiveFilters = computed(
  () => Boolean(search.value.trim() || selectedCat.value || favoritesOnly.value),
);

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  const matching = plats.value.filter((p) => {
    const matchQ =
      !q ||
      p.nom.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    const matchCat = !selectedCat.value || p.categorie === selectedCat.value;
    const matchFavorite = !favoritesOnly.value || isFavorite(p.id);
    return matchQ && matchCat && matchFavorite;
  });
  return matching;
});

function resetFilters() {
  search.value = '';
  selectedCat.value = '';
  favoritesOnly.value = false;
}

async function refreshExtraPages(
  nextFirstPage: Plat[],
  firstCursor: PlatCursor | null,
  firstHasMore: boolean,
  targetCount: number,
  version: number,
) {
  refreshingPages.value = true;
  firstPage = nextFirstPage;
  extraPages = [];
  loadedExtraCount = 0;
  pageCursor = firstCursor;
  hasMore.value = firstHasMore;
  plats.value = firstPage;
  try {
    let cursor = firstCursor;
    let more = Boolean(cursor);
    const refreshed: Plat[] = [];

    while (cursor && more && refreshed.length < targetCount) {
      const page = await fetchPlatsPage(cursor);
      if (version !== refreshVersion) return;
      refreshed.push(...page.plats.slice(0, targetCount - refreshed.length));
      cursor = page.cursor;
      more = page.hasMore;
      if (page.plats.length === 0) break;
    }

    if (version !== refreshVersion) return;
    firstPage = nextFirstPage;
    extraPages = refreshed;
    loadedExtraCount = refreshed.length;
    pageCursor = cursor;
    plats.value = [...firstPage, ...extraPages];
    hasMore.value = more;
  } catch (e: any) {
    if (version === refreshVersion) {
      pageError.value = e?.message ?? 'Impossible d’actualiser les produits.';
    }
  } finally {
    if (version === refreshVersion) {
      refreshingPages.value = false;
      if (hasActiveFilters.value && hasMore.value) void loadAllFilteredPages();
    }
  }
}

async function loadMore() {
  if (!pageCursor || !hasMore.value || loadingMore.value || refreshingPages.value) return;

  const version = refreshVersion;
  loadingMore.value = true;
  pageError.value = '';
  try {
    const page = await fetchPlatsPage(pageCursor);
    if (version !== refreshVersion) return;

    const existingIds = new Set([...firstPage, ...extraPages].map((plat) => plat.id));
    extraPages.push(...page.plats.filter((plat) => !existingIds.has(plat.id)));
    loadedExtraCount = extraPages.length;
    pageCursor = page.cursor;
    hasMore.value = page.hasMore;
    plats.value = [...firstPage, ...extraPages];
  } catch (e: any) {
    pageError.value = e?.message ?? 'Impossible de charger les produits suivants.';
  } finally {
    loadingMore.value = false;
    if (hasActiveFilters.value && hasMore.value) void loadAllFilteredPages();
  }
}

async function loadAllFilteredPages() {
  if (loadingFiltered.value) return;
  loadingFiltered.value = true;
  try {
    while (hasActiveFilters.value && hasMore.value && !pageError.value) {
      const previousCount = plats.value.length;
      await loadMore();
      if (plats.value.length === previousCount) break;
    }
  } finally {
    loadingFiltered.value = false;
  }
}

watch([search, selectedCat, favoritesOnly], () => {
  if (hasActiveFilters.value) void loadAllFilteredPages();
});

onMounted(() => {
  unsub = subscribePlats(
    (data, cursor, more) => {
      const nextIds = data.map((plat) => plat.id ?? '');
      const membershipChanged =
        firstPageIds.length > 0 &&
        (nextIds.length !== firstPageIds.length ||
          nextIds.some((id, index) => id !== firstPageIds[index]));
      firstPageIds = nextIds;

      if (membershipChanged && loadedExtraCount > 0) {
        const version = ++refreshVersion;
        void refreshExtraPages(data, cursor, more, loadedExtraCount, version);
      } else {
        firstPage = data;
        plats.value = [...firstPage, ...extraPages];
        if (extraPages.length === 0) {
          pageCursor = cursor;
          hasMore.value = more;
        }
      }

      loading.value = false;
      loadError.value = '';
      if (hasActiveFilters.value) void loadAllFilteredPages();
    },
    (e) => {
      loading.value = false;
      loadError.value =
        e?.code === 'permission-denied'
          ? 'Accès refusé par les règles Firestore.'
          : e?.message ?? 'Erreur de chargement.';
    },
  );
});

onUnmounted(() => {
  if (unsub) unsub();
});

function goDetail(id?: string) {
  if (id) router.push(`/detail/${id}`);
}

async function addToCart(plat: Plat) {
  addCart(plat, 1);
  const toast = await toastController.create({
    message: `${plat.nom} ajouté au panier`,
    duration: 1500,
    color: 'success',
  });
  await toast.present();
}

async function onDelete(plat: Plat) {
  const alert = await alertController.create({
    header: 'Supprimer',
    message: `Supprimer "${plat.nom}" ?`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: async () => {
          if (plat.id) await deletePlat(plat.id);
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.chips {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  gap: 8px;
  padding: 2px 0 10px;
  scrollbar-width: none;
}
.chips::-webkit-scrollbar {
  display: none;
}
.chips ion-chip {
  flex: 0 0 auto;
  min-height: 34px;
  margin: 0;
  font-weight: 600;
  --background: var(--app-surface);
  --color: var(--app-text);
  border: 1px solid var(--app-border);
}
.chips ion-chip[color="primary"] {
  --background: var(--ion-color-primary);
  --color: white;
  border-color: var(--ion-color-primary);
}
.browse-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 2px 2px 8px;
}
.browse-label {
  color: var(--app-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.favorites-filter {
  flex: 0 0 auto;
  min-height: 42px;
  margin: 0;
  --border-color: var(--app-border);
  --color: var(--app-text);
  --border-radius: 13px;
  font-size: 12px;
}
.favorites-filter.selected {
  --background: #faeae4;
  --border-color: #efc8b9;
  --color: #b94d35;
}
.favorite-count {
  display: inline-grid;
  min-width: 20px;
  height: 20px;
  margin-left: 5px;
  padding: 0 5px;
  place-items: center;
  border-radius: 999px;
  color: var(--ion-color-primary);
  background: #edf4ed;
  font-size: 10px;
  font-weight: 800;
}
.no-results {
  max-width: 440px;
  margin: 12px auto;
  padding: 26px 18px;
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.no-results > span {
  color: var(--ion-color-secondary);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 42px;
}
.no-results h2 {
  margin: 5px 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 20px;
}
.no-results p {
  margin: 0 0 12px;
  color: var(--app-muted);
  font-size: 12px;
  line-height: 1.5;
}
.market-hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 220px;
  margin: 0 0 26px;
  padding: clamp(24px, 7vw, 42px);
  overflow: hidden;
  border-radius: 24px;
  color: #fffaf0;
  background:
    radial-gradient(ellipse at 92% 10%, rgb(230 172 55 / 30%), transparent 34%),
    linear-gradient(120deg, #123f30 0%, #14583e 58%, #28704b 100%);
  box-shadow: 0 16px 36px rgb(20 62 43 / 20%);
}
.hero-copy {
  position: relative;
  z-index: 1;
  max-width: 430px;
}
.hero-kicker,
.section-kicker {
  display: block;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.16em;
}
.hero-kicker {
  color: #f0c667;
}
.hero-copy h1 {
  margin: 10px 0 8px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(34px, 8vw, 52px);
  font-weight: 500;
  letter-spacing: -0.055em;
  line-height: 0.98;
}
.hero-copy p {
  max-width: 290px;
  margin: 12px 0 16px;
  color: rgb(255 250 240 / 78%);
  font-size: 14px;
  line-height: 1.55;
}
.hero-count {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 999px;
  background: rgb(255 255 255 / 9%);
  font-size: 11px;
  font-weight: 650;
}
.hero-orbit {
  position: absolute;
  right: -48px;
  width: 210px;
  height: 210px;
  border: 1px solid rgb(255 255 255 / 13%);
  border-radius: 50%;
}
.orbit-one {
  top: -72px;
}
.orbit-two {
  right: 48px;
  bottom: -164px;
  width: 250px;
  height: 250px;
  border-color: rgb(240 198 103 / 32%);
}
.hero-sticker {
  position: absolute;
  right: clamp(18px, 6vw, 48px);
  bottom: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 82px;
  height: 82px;
  border: 1px dashed rgb(255 250 240 / 75%);
  border-radius: 50%;
  color: #17432f;
  background: #f1c15d;
  text-align: center;
  transform: rotate(9deg);
  box-shadow: 0 6px 18px rgb(0 0 0 / 14%);
}
.hero-sticker span {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 19px;
  font-weight: 700;
}
.hero-sticker small {
  font-size: 8px;
  font-weight: 700;
  line-height: 1.1;
}
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 2px 14px;
}
.section-kicker {
  color: var(--ion-color-secondary);
  font-size: 9px;
}
.section-heading h2 {
  margin: 4px 0 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 25px;
  font-weight: 600;
  letter-spacing: -0.04em;
}
.section-mark {
  color: var(--ion-color-secondary);
  font-size: 28px;
}
.plat-img {
  display: block;
  width: 100%;
  height: clamp(128px, 34vw, 190px);
  object-fit: cover;
  background: var(--app-background);
}
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #e6b850;
  background:
    radial-gradient(circle at 30% 25%, rgb(255 255 255 / 70%), transparent 32%),
    linear-gradient(145deg, #e8efdc, #d6e5cf);
  font-size: 50px;
}
.placeholder span {
  filter: drop-shadow(0 5px 8px rgb(20 62 43 / 12%));
}
.products-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding-bottom: 16px;
}
.product-card {
  position: relative;
  min-width: 0;
}
.card-body {
  position: relative;
  display: block;
  cursor: pointer;
}
.promo-ribbon {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 6px 9px;
  border-radius: 999px;
  color: white;
  background: var(--ion-color-secondary);
  box-shadow: 0 4px 12px rgb(98 38 22 / 22%);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.info {
  padding: 12px 12px 8px;
  min-width: 0;
}
.info h2 {
  display: -webkit-box;
  min-height: 2.5em;
  margin: 0 0 5px;
  overflow: hidden;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.cat {
  margin: 0;
  font-size: 10px;
  color: var(--app-muted);
}
.prix {
  margin: 8px 0 4px;
  font-weight: bold;
  color: var(--ion-color-primary);
  font-size: 19px;
}
.stock {
  margin: 0;
  font-size: 10px;
  color: var(--app-muted);
}
.stock.out {
  color: var(--ion-color-danger);
}
.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0;
  padding: 4px 8px 8px;
}
.actions ion-button {
  margin: 0;
  --padding-start: 8px;
  --padding-end: 8px;
}
.actions ion-button[fill="solid"] {
  flex: 1;
  min-width: 92px;
  --border-radius: 10px;
}
.old {
  text-decoration: line-through;
  color: var(--app-muted);
  font-size: 11px;
  margin-left: 6px;
}
.pagination-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 8px 0 24px;
  text-align: center;
}
.pagination-controls p {
  margin: 0;
  color: var(--app-muted);
  font-size: 12px;
}
.pagination-controls .pagination-error {
  color: var(--ion-color-danger);
}
@media (max-width: 360px) {
  .plat-img {
    height: 118px;
  }

  .products-grid {
    gap: 9px;
  }

  .info {
    padding: 10px 9px 6px;
  }

  .info h2 {
    font-size: 14px;
  }

  .hero-sticker {
    right: 14px;
    bottom: 16px;
    width: 68px;
    height: 68px;
  }

  .hero-copy {
    max-width: 235px;
  }

  .hero-copy p {
    max-width: 210px;
    font-size: 13px;
  }
}
</style>
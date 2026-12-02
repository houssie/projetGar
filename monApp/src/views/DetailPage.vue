<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-back-button default-href="/liste" text="Retour" />
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Détail du produit</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="loading" class="ion-padding ion-text-center">Chargement...</div>

      <div v-else-if="!plat" class="ion-padding ion-text-center">
        <p>Produit introuvable.</p>
      </div>

      <div v-else class="ion-padding detail-page">
        <div class="product-overview">
          <div class="product-gallery">
            <div class="img-wrap">
              <img :src="currentImage" class="detail-img" />
              <ion-button
                class="fav-btn"
                fill="clear"
                :color="isFavorite(plat.id) ? 'danger' : 'medium'"
                @click="toggle(plat.id)"
              >
                <ion-icon :icon="heart" />
              </ion-button>
            </div>

            <div v-if="gallery.length > 1" class="thumbs">
              <img
                v-for="(img, i) in gallery"
                :key="i"
                :src="img"
                class="t"
                :class="{ sel: currentImage === img }"
                @click="currentImage = img"
              />
            </div>
          </div>

          <section class="product-summary">
            <span class="eyebrow">LA SÉLECTION DU MARCHÉ</span>
            <h1 class="product-name">{{ plat.nom }}</h1>
            <p class="cat">
              {{ plat.categorie }}<span v-if="plat.unite"> · {{ plat.unite }}</span>
            </p>
            <div class="rating" v-if="reviews.length">
              <ion-icon :icon="star" color="warning" />
              {{ avg.toFixed(1) }} <span>({{ reviews.length }} avis)</span>
            </div>
            <p class="description">{{ plat.description }}</p>
            <div class="price">
              <h3>{{ plat.prix }} €</h3>
              <span v-if="plat.prixBarre" class="old">{{ plat.prixBarre }} €</span>
              <ion-badge v-if="plat.promo || (plat.prixBarre && plat.prixBarre > 0)" color="danger">PROMO</ion-badge>
            </div>
            <p class="stock" :class="{ out: plat.stock <= 0 }">
              <span class="stock-dot"></span>
              {{ plat.stock > 0 ? `En stock: ${plat.stock}` : 'Rupture de stock' }}
            </p>

            <div class="qty-row">
              <ion-button fill="outline" @click="dec">
                <ion-icon :icon="remove" />
              </ion-button>
              <span class="qty">{{ quantite }}</span>
              <ion-button fill="outline" @click="inc">
                <ion-icon :icon="add" />
              </ion-button>
            </div>

            <ion-button class="add-button" expand="block" :disabled="plat.stock <= 0" @click="onAdd">
              <ion-icon slot="start" :icon="cart" />
              Ajouter au panier ({{ quantite }})
            </ion-button>
          </section>
        </div>

        <section class="detail-sections">
          <div class="section-title">
            <span class="eyebrow">VOS IMPRESSIONS</span>
            <h2>Avis des clients</h2>
          </div>
          <div class="add-review">
            <div class="stars-input">
              <ion-button
                v-for="n in 5"
                :key="n"
                fill="clear"
                :color="n <= newNote ? 'warning' : 'medium'"
                @click="newNote = n"
              >
                <ion-icon :icon="star" />
              </ion-button>
            </div>
            <ion-item>
              <ion-textarea
                v-model="newComment"
                placeholder="Votre avis..."
                :auto-grow="true"
                lines="2"
              />
            </ion-item>
            <ion-button expand="block" fill="outline" @click="submitReview">
              Publier mon avis
            </ion-button>
          </div>

          <ion-list v-if="reviews.length" class="reviews-list">
            <ion-item v-for="r in reviews" :key="r.id">
              <div class="review">
                <div class="review-head">
                  <strong>{{ r.auteur }}</strong>
                  <span class="note">{{ '★'.repeat(r.note) }}</span>
                </div>
                <p>{{ r.commentaire }}</p>
              </div>
            </ion-item>
          </ion-list>

          <div v-if="related.length" class="related-products">
            <div class="section-title">
              <span class="eyebrow">À DÉCOUVRIR AUSSI</span>
              <h2>Dans le même esprit</h2>
            </div>
            <ion-list class="related-list">
              <ion-item
                v-for="rp in related"
                :key="rp.id"
                button
                :router-link="`/detail/${rp.id}`"
              >
                <img v-if="rp.imageUrl" :src="rp.imageUrl" class="rel-img" />
                <ion-label>
                  <h2>{{ rp.nom }}</h2>
                  <p>{{ rp.prix }} €</p>
                </ion-label>
              </ion-item>
            </ion-list>
          </div>
        </section>
      </div>
    </ion-content>

    <BottomNav />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonBackButton,
  IonButton,
  IonIcon,
  IonBadge,
  IonList,
  IonItem,
  IonLabel,
  IonTextarea,
  IonListHeader,
  toastController,
} from '@ionic/vue';
import { heart, cart, add, remove, star } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { Plat, fetchPlatById, fetchPlats } from '@/services/plats';
import { Review, subscribeReviews, addReview, averageNote } from '@/services/reviews';
import { useCart } from '@/services/cart';
import { useFavorites } from '@/services/favorites';
import { useAuth } from '@/services/useAuth';
import BottomNav from '@/components/BottomNav.vue';

const route = useRoute();
const router = useRouter();
const { add: addCart } = useCart();
const { isFavorite, toggle } = useFavorites();
const { user } = useAuth();

const plat = ref<Plat | null>(null);
const loading = ref(true);
const quantite = ref(1);
const currentImage = ref('');
const reviews = ref<Review[]>([]);
const related = ref<Plat[]>([]);
const newNote = ref(5);
const newComment = ref('');
let unsubReviews: (() => void) | null = null;

const gallery = computed(() => {
  if (!plat.value) return [];
  if (plat.value.images?.length) return plat.value.images;
  return plat.value.imageUrl ? [plat.value.imageUrl] : [];
});

const avg = computed(() => averageNote(reviews.value));

onMounted(async () => {
  const id = route.params.id as string;
  plat.value = await fetchPlatById(id);
  currentImage.value = plat.value?.imageUrl ?? '';
  loading.value = false;

  unsubReviews = subscribeReviews(id, (data) => {
    reviews.value = data;
  });

  const all = await fetchPlats();
  related.value = all
    .filter((p) => p.id !== id && p.categorie === plat.value?.categorie)
    .slice(0, 5);
});

onUnmounted(() => {
  if (unsubReviews) unsubReviews();
});

function inc() {
  if (plat.value && quantite.value < plat.value.stock) quantite.value++;
}
function dec() {
  if (quantite.value > 1) quantite.value--;
}

async function onAdd() {
  if (!plat.value) return;
  addCart(plat.value, quantite.value);
  const toast = await toastController.create({
    message: `${plat.value.nom} ajouté au panier`,
    duration: 1500,
    color: 'success',
  });
  await toast.present();
  quantite.value = 1;
  router.push('/panier');
}

async function submitReview() {
  if (!plat.value?.id || !user.value) return;
  if (!newComment.value.trim()) {
    const toast = await toastController.create({
      message: 'Écrivez un commentaire',
      color: 'warning',
      duration: 1800,
    });
    await toast.present();
    return;
  }
  await addReview({
    platId: plat.value.id,
    userId: user.value.uid,
    auteur: user.value.email ?? 'Client',
    note: newNote.value,
    commentaire: newComment.value.trim(),
  });
  newComment.value = '';
  newNote.value = 5;
  const toast = await toastController.create({
    message: 'Merci pour votre avis !',
    color: 'success',
    duration: 1800,
  });
  await toast.present();
}
</script>

<style scoped>
.detail-page {
  max-width: 1080px;
  margin: 0 auto;
}
.product-overview {
  display: grid;
  gap: 20px;
  max-width: 900px;
  margin: 0 auto 34px;
}
.product-gallery {
  min-width: 0;
}
.img-wrap {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: 22px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.detail-img {
  width: 100%;
  height: clamp(260px, 58vw, 440px);
  object-fit: cover;
  display: block;
}
.fav-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  --background: var(--app-surface);
  --background-hover: var(--app-surface);
  border-radius: 50%;
  box-shadow: var(--app-shadow);
}
.thumbs {
  display: flex;
  gap: 8px;
  margin: 10px 0 0;
  overflow-x: auto;
  padding-bottom: 4px;
}
.t {
  flex: 0 0 auto;
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 10px;
  border: 2px solid var(--app-border);
}
.t.sel {
  border-color: var(--ion-color-primary);
}
.cat {
  color: var(--app-muted);
  margin: 5px 0 10px;
  font-size: 13px;
}
.eyebrow {
  color: var(--ion-color-secondary);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.15em;
}
.product-summary {
  align-self: center;
  padding: clamp(18px, 5vw, 28px);
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.product-name {
  margin: 8px 0 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(27px, 7vw, 39px);
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 1.05;
}
.rating {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: var(--app-text);
}
.rating span {
  color: var(--app-muted);
  font-size: 12px;
}
.description {
  margin: 14px 0;
  color: var(--app-muted);
  font-size: 14px;
  line-height: 1.65;
}
.price {
  display: flex;
  align-items: center;
  gap: 8px;
}
.price h3 {
  margin: 8px 0;
  color: var(--ion-color-primary);
  font-size: 26px;
  font-weight: 750;
}
.old {
  text-decoration: line-through;
  color: var(--app-muted);
}
.stock.out {
  color: var(--ion-color-danger);
}
.stock {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  color: var(--ion-color-primary);
  font-size: 12px;
  font-weight: 650;
}
.stock-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.qty-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 16px 0;
}
.qty {
  font-size: 20px;
  font-weight: bold;
  min-width: 30px;
  text-align: center;
}
.add-button {
  min-height: 48px;
  font-weight: 750;
}
.detail-sections {
  max-width: 900px;
  margin: 0 auto;
}
.section-title {
  margin: 0 0 12px;
}
.section-title h2 {
  margin: 4px 0 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 23px;
}
.add-review {
  margin: 0 0 14px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
}
.add-review ion-item {
  --background: var(--app-background);
  --border-radius: 12px;
  --inner-border-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 12px;
}
.reviews-list,
.related-list {
  margin: 0 0 24px;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
}
.reviews-list ion-item,
.related-list ion-item {
  --background: var(--app-surface);
}
.stars-input {
  display: flex;
  justify-content: center;
}
.review {
  width: 100%;
}
.review-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.review p {
  margin: 8px 0 3px;
  color: var(--app-muted);
  font-size: 13px;
  line-height: 1.5;
}
.note {
  color: var(--ion-color-warning);
  white-space: nowrap;
}
.rel-img {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 6px;
  margin-right: 8px;
}

@media (min-width: 760px) {
  .product-overview {
    grid-template-columns: minmax(0, 1.1fr) minmax(300px, 0.9fr);
    align-items: center;
  }

  .detail-img {
    height: min(42vw, 440px);
  }
}
</style>
<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-back-button default-href="/liste" text="Retour" />
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Tableau de bord</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <section class="dashboard-banner">
        <div>
          <span class="eyebrow">VOTRE ACTIVITÉ EN UN COUP D’ŒIL</span>
          <h1>Le marché<br />côté coulisses.</h1>
          <p>Les chiffres clés de votre boutique.</p>
        </div>
        <span class="dashboard-mark" aria-hidden="true">✳</span>
      </section>

      <div v-if="loading" class="ion-text-center ion-padding">Chargement...</div>

      <div v-else class="stats">
        <div class="stat">
          <span class="stat-icon">◈</span>
          <span class="num">{{ plats.length }}</span>
          <span class="lbl">Produits</span>
        </div>
        <div class="stat">
          <span class="stat-icon">▤</span>
          <span class="num">{{ orders.length }}</span>
          <span class="lbl">Commandes</span>
        </div>
        <div class="stat">
          <span class="stat-icon">€</span>
          <span class="num">{{ ca.toFixed(2) }} €</span>
          <span class="lbl">Chiffre d'affaires</span>
        </div>
        <div class="stat">
          <span class="stat-icon">▦</span>
          <span class="num">{{ stockTotal }}</span>
          <span class="lbl">Stock total</span>
        </div>
        <div class="stat">
          <span class="stat-icon">✳</span>
          <span class="num">{{ reviews.length }}</span>
          <span class="lbl">Avis</span>
        </div>
        <div class="stat">
          <span class="stat-icon">★</span>
          <span class="num">{{ noteMoy.average.toFixed(1) }}</span>
          <span class="lbl">Note moyenne</span>
        </div>
      </div>

      <div class="list-heading orders-heading">
        <div>
          <span class="eyebrow">SUIVI DES COMMANDES</span>
          <h2>À traiter</h2>
        </div>
        <span aria-hidden="true">↗</span>
      </div>
      <ion-list class="orders-list">
        <ion-item v-for="order in orders" :key="order.id" class="order-item">
          <ion-label>
            <h2>Commande #{{ order.id?.slice(0, 8) }}</h2>
            <p>{{ order.items.length }} article(s) · {{ order.total.toFixed(2) }} €</p>
            <p>{{ order.mode }}{{ order.adresse ? ` · ${order.adresse}` : '' }}</p>
            <p>{{ formatDate(order.createdAt) }}</p>
          </ion-label>
          <ion-select
            slot="end"
            :value="order.status"
            interface="popover"
            aria-label="Statut de la commande"
            @ionChange="changeStatus(order, $event.detail.value)"
          >
            <ion-select-option v-for="status in ORDER_STATUSES" :key="status" :value="status">
              {{ status }}
            </ion-select-option>
          </ion-select>
        </ion-item>
        <ion-item v-if="orders.length === 0">
          <ion-label>Aucune commande pour le moment.</ion-label>
        </ion-item>
      </ion-list>

      <div class="list-heading">
        <div>
          <span class="eyebrow">VOS BEST-SELLERS</span>
          <h2>Les produits en tête</h2>
        </div>
        <span aria-hidden="true">↗</span>
      </div>
      <ion-list>
        <ion-item v-for="p in top" :key="p.id">
          <ion-label>{{ p.nom }}</ion-label>
          <ion-badge slot="end" color="primary">{{ p.vues }} commandes</ion-badge>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonBackButton,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonListHeader,
  IonSelect,
  IonSelectOption,
  toastController,
} from '@ionic/vue';
import BrandLogo from '@/components/BrandLogo.vue';
import { Plat, fetchPlats } from '@/services/plats';
import {
  Order,
  ORDER_STATUSES,
  OrderStatus,
  fetchAllOrders,
  updateOrderStatus,
} from '@/services/orders';
import { Review, fetchAllReviews, averageNote } from '@/services/reviews';

const plats = ref<Plat[]>([]);
const orders = ref<Order[]>([]);
const reviews = ref<Review[]>([]);
const loading = ref(true);

const ca = computed(() => orders.value.reduce((s, o) => s + (o.total ?? 0), 0));
const stockTotal = computed(() => plats.value.reduce((s, p) => s + (p.stock ?? 0), 0));
const noteMoy = computed(() => ({ average: averageNote(reviews.value) }));

const top = computed(() => {
  const counts: Record<string, number> = {};
  for (const o of orders.value) {
    for (const it of o.items) {
      counts[it.nom] = (counts[it.nom] ?? 0) + it.quantite;
    }
  }
  return Object.entries(counts)
    .map(([nom, vues]) => ({ id: nom, nom, vues }))
    .sort((a, b) => b.vues - a.vues)
    .slice(0, 5);
});

function formatDate(value: any): string {
  const date = value?.toDate?.() ?? (value ? new Date(value) : null);
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('fr-FR')
    : 'Date inconnue';
}

async function changeStatus(order: Order, value: string) {
  if (!order.id || !ORDER_STATUSES.includes(value as OrderStatus)) return;
  const previousStatus = order.status;
  order.status = value;

  try {
    await updateOrderStatus(order.id, value as OrderStatus);
    const toast = await toastController.create({
      message: 'Statut de la commande mis à jour.',
      color: 'success',
      duration: 1800,
    });
    await toast.present();
  } catch (error: any) {
    order.status = previousStatus;
    const toast = await toastController.create({
      message: error?.message ?? 'Impossible de modifier la commande.',
      color: 'danger',
      duration: 2500,
    });
    await toast.present();
  }
}

onMounted(async () => {
  plats.value = await fetchPlats();
  orders.value = await fetchAllOrders();
  reviews.value = await fetchAllReviews();
  loading.value = false;
});
</script>

<style scoped>
.dashboard-banner {
  position: relative;
  max-width: 960px;
  margin: 0 auto 18px;
  padding: 24px;
  overflow: hidden;
  border-radius: 21px;
  color: #fffaf0;
  background:
    radial-gradient(circle at 88% 20%, rgb(230 172 55 / 28%), transparent 30%),
    linear-gradient(120deg, #123f30, #28704b);
}
.eyebrow {
  color: #e6b850;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
}
.dashboard-banner h1 {
  position: relative;
  z-index: 1;
  margin: 8px 0 6px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(28px, 7vw, 40px);
  font-weight: 500;
  letter-spacing: -0.04em;
  line-height: 1;
}
.dashboard-banner p {
  position: relative;
  z-index: 1;
  margin: 0;
  color: rgb(255 250 240 / 78%);
  font-size: 12px;
}
.dashboard-mark {
  position: absolute;
  top: -22px;
  right: 18px;
  color: rgb(240 198 103 / 28%);
  font-size: 118px;
}
.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  max-width: 960px;
  margin: 0 auto;
}
.stat {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 126px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 18px;
  padding: 16px;
  text-align: left;
  box-shadow: var(--app-shadow);
}
.stat-icon {
  display: grid;
  width: 30px;
  height: 30px;
  margin-bottom: 6px;
  place-items: center;
  border-radius: 10px;
  color: var(--ion-color-secondary);
  background: #fbefe8;
  font-size: 15px;
  font-weight: 800;
}
.num {
  display: block;
  font-size: clamp(18px, 5vw, 24px);
  font-weight: 750;
  color: var(--ion-color-primary);
  overflow-wrap: anywhere;
}
.lbl {
  font-size: 12px;
  color: var(--app-muted);
}
.list-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  max-width: 960px;
  margin: 28px auto 10px;
}
.list-heading h2 {
  margin: 4px 0 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 22px;
}
.list-heading > span {
  color: var(--ion-color-secondary);
  font-size: 22px;
}
.list-heading + ion-list {
  max-width: 960px;
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.list-heading + ion-list ion-item {
  --background: var(--app-surface);
}
.list-heading + ion-list ion-item:last-child {
  --inner-border-width: 0;
}

@media (min-width: 700px) {
  .stats {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>

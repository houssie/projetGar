<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Mes commandes</span>
          </span>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button v-if="orders.length" @click="exportCsv">
            <ion-icon :icon="download" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <section class="history-banner">
        <div>
          <span class="eyebrow">DU MARCHÉ À VOTRE PORTE</span>
          <h1>Vos commandes</h1>
          <p>Retrouvez ici le fil de vos achats.</p>
        </div>
        <div class="history-count">
          <strong>{{ orders.length }}</strong>
          <span>{{ orders.length > 1 ? 'commandes' : 'commande' }}</span>
        </div>
      </section>

      <div v-if="loading" class="ion-text-center ion-padding">Chargement...</div>

      <div v-else-if="loadError" class="ion-text-center ion-padding">
        <p color="danger">{{ loadError }}</p>
      </div>

      <div v-else-if="orders.length === 0" class="empty-history">
        <span aria-hidden="true">🧾</span>
        <h2>Pas encore de commande</h2>
        <p>Vos futurs achats apparaîtront ici.</p>
        <ion-button router-link="/liste">Faire des achats</ion-button>
      </div>

      <ion-list v-else class="orders-list">
        <ion-card v-for="o in orders" :key="o.id" class="order-card">
          <ion-card-header>
            <ion-card-title>Commande du {{ formatDate(o.createdAt) }}</ion-card-title>
            <ion-card-subtitle color="primary">{{ o.total }} €</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ul>
              <li v-for="(it, idx) in o.items" :key="idx">
                {{ it.nom }} × {{ it.quantite }} — {{ it.prix * it.quantite }} €
              </li>
            </ul>
            <p class="meta">
              Mode : {{ o.mode }}<br />
              Paiement : {{ o.paiement }}<br />
              <span v-if="o.adresse">Adresse : {{ o.adresse }}</span>
            </p>
            <ion-badge color="success">{{ o.status }}</ion-badge>
          </ion-card-content>
        </ion-card>
      </ion-list>
    </ion-content>

    <BottomNav />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonBadge,
  IonButton,
  IonButtons,
  IonIcon,
  toastController,
} from '@ionic/vue';
import { download } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useAuth } from '@/services/useAuth';
import { Order, subscribeOrders } from '@/services/orders';
import BottomNav from '@/components/BottomNav.vue';

const { user } = useAuth();
const orders = ref<Order[]>([]);
const loading = ref(true);
const loadError = ref('');
let unsub: (() => void) | null = null;

onMounted(() => {
  if (!user.value) {
    loading.value = false;
    return;
  }
  unsub = subscribeOrders(
    user.value.uid,
    (data) => {
      orders.value = data;
      loading.value = false;
      loadError.value = '';
    },
    (e) => {
      loading.value = false;
      loadError.value = e?.message ?? 'Erreur de chargement.';
    },
  );
});

onUnmounted(() => {
  if (unsub) unsub();
});

function formatDate(ts: any): string {
  if (!ts?.toDate) return '';
  return ts.toDate().toLocaleString('fr-FR');
}

async function exportCsv() {
  const rows = [['Date', 'Produits', 'Total', 'Mode', 'Paiement', 'Statut']];
  for (const o of orders.value) {
    try {
      const items = Array.isArray(o.items) ? o.items : [];
      const produits = items
        .map((i) => `${i?.nom ?? '?'} x${i?.quantite ?? 0}`)
        .join(' | ');
      rows.push([
        formatDate(o.createdAt),
        produits,
        String(o.total ?? 0),
        o.mode ?? '',
        o.paiement ?? '',
        o.status ?? '',
      ]);
    } catch (err) {
      console.error('Order row error', err);
    }
  }
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');

  try {
    if (Capacitor.isNativePlatform()) {
      const file = await Filesystem.writeFile({
        path: 'commandes.csv',
        data: csv,
        directory: Directory.Cache,
      });
      await Share.share({ title: 'Mes commandes', files: [file.uri] });
    } else {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'commandes.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
    const ok = await toastController.create({
      message: 'Export prêt',
      color: 'success',
      duration: 1500,
      position: 'top',
    });
    await ok.present();
  } catch (e: any) {
    if (e?.message?.includes('cancel')) return;
    const toast = await toastController.create({
      message: 'Export impossible : ' + (e?.message ?? e),
      color: 'danger',
      duration: 3000,
    });
    await toast.present();
  }
}
</script>

<style scoped>
.history-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  max-width: 900px;
  margin: 0 auto 18px;
  padding: 22px;
  border-radius: 20px;
  color: #fffaf0;
  background:
    radial-gradient(circle at 92% 10%, rgb(230 172 55 / 26%), transparent 29%),
    linear-gradient(120deg, #123f30, #28704b);
  box-shadow: 0 14px 30px rgb(20 62 43 / 16%);
}
.eyebrow {
  color: #f0c667;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.15em;
}
.history-banner h1 {
  margin: 7px 0 4px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(25px, 7vw, 34px);
  font-weight: 500;
  letter-spacing: -0.04em;
}
.history-banner p {
  margin: 0;
  color: rgb(255 250 240 / 76%);
  font-size: 12px;
}
.history-count {
  display: flex;
  flex: 0 0 70px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 70px;
  height: 70px;
  border: 1px solid rgb(255 250 240 / 38%);
  border-radius: 50%;
  background: rgb(255 255 255 / 8%);
}
.history-count strong {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 25px;
  line-height: 1;
}
.history-count span {
  margin-top: 3px;
  font-size: 8px;
}
.orders-list {
  display: grid;
  gap: 12px;
  max-width: 900px;
  margin: 0 auto;
  background: transparent;
}
.order-card {
  margin: 0;
}
.order-card ion-card-header {
  padding: 16px 18px 10px;
}
.order-card ion-card-title {
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 18px;
}
.order-card ion-card-subtitle {
  margin-top: 6px;
  font-size: 18px;
  font-weight: 750;
}
.order-card ion-card-content {
  color: var(--app-text);
}
.order-card ul {
  margin: 0 0 14px;
  padding-left: 20px;
}
.order-card li {
  padding: 3px 0;
  color: var(--app-text);
  font-size: 13px;
}
.meta {
  padding: 10px 12px;
  border-radius: 12px;
  color: var(--app-muted);
  background: var(--app-background);
  font-size: 12px;
  line-height: 1.7;
}
.empty-history {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 560px;
  margin: 24px auto;
  padding: 30px 20px;
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
  text-align: center;
}
.empty-history > span {
  font-size: 42px;
}
.empty-history h2 {
  margin: 10px 0 5px;
  font-family: Georgia, "Times New Roman", serif;
}
.empty-history p {
  margin: 0 0 14px;
  color: var(--app-muted);
  font-size: 13px;
}

@media (min-width: 760px) {
  .orders-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
<template>
  <ion-tab-bar slot="bottom">
    <ion-tab-button :class="{ active: isActive('/liste') }" @click="go('/liste')">
      <ion-icon :icon="storefront" />
      <ion-label>Liste</ion-label>
    </ion-tab-button>

    <ion-tab-button :class="{ active: isActive('/panier') }" @click="go('/panier')">
      <ion-icon :icon="cart" />
      <ion-label>Panier</ion-label>
      <ion-badge v-if="cartCount > 0">{{ cartCount }}</ion-badge>
    </ion-tab-button>

    <ion-tab-button :class="{ active: isActive('/commandes') }" @click="go('/commandes')">
      <ion-icon :icon="receipt" />
      <ion-label>Commandes</ion-label>
    </ion-tab-button>

    <ion-tab-button :class="{ active: isActive('/profil') }" @click="go('/profil')">
      <ion-icon :icon="person" />
      <ion-label>Profil</ion-label>
    </ion-tab-button>
  </ion-tab-bar>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge } from '@ionic/vue';
import { storefront, cart, receipt, person } from 'ionicons/icons';
import { useCart } from '@/services/cart';

const route = useRoute();
const router = useRouter();
const { count: cartCount } = useCart();

function go(path: string) {
  router.push(path);
}
function isActive(path: string) {
  return route.path === path || (path === '/liste' && route.path.startsWith('/detail'));
}
</script>

<style scoped>
ion-tab-bar {
  padding-bottom: env(safe-area-inset-bottom);
}
ion-tab-button {
  min-height: 60px;
  font-size: 10px;
  font-weight: 600;
  --padding-top: 6px;
  --padding-bottom: 5px;
  transition: color 160ms ease;
}
ion-tab-button ion-icon {
  font-size: 20px;
  transition: transform 160ms ease;
}
ion-tab-button.active::part(native) {
  margin: 5px 8px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--ion-color-primary) 9%, var(--app-surface));
}
ion-tab-button.active ion-icon {
  transform: translateY(-1px);
}
.active {
  color: var(--ion-color-primary);
}
ion-badge {
  margin-left: 4px;
  font-size: 10px;
  --background: var(--ion-color-secondary);
  --color: #fff;
  border-radius: 999px;
}
</style>
<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Mon panier</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <section class="page-intro">
        <span class="eyebrow">VOTRE SÉLECTION</span>
        <h1>Le panier du marché</h1>
        <p>Les bons produits, bientôt chez vous.</p>
      </section>

      <div v-if="items.length === 0" class="empty-state">
        <span class="empty-icon" aria-hidden="true">🧺</span>
        <span class="eyebrow">IL EST PRÊT À ÊTRE REMPLI</span>
        <h2>Votre panier est encore vide</h2>
        <p>Parcourez notre sélection et ajoutez-y vos produits préférés.</p>
        <ion-button router-link="/liste">Voir les produits</ion-button>
      </div>

      <div v-else class="cart-layout">
        <ion-list class="cart-items">
          <ion-item v-for="it in items" :key="it.id">
            <img v-if="it.imageUrl" :src="it.imageUrl" class="thumb" />
            <div class="line">
              <div>
                <h2>{{ it.nom }}</h2>
                <p>{{ it.prix }} € × {{ it.quantite }}</p>
              </div>
              <div class="qty">
                <ion-button fill="clear" size="small" @click="setQuantite(it.id, it.quantite - 1)">
                  <ion-icon :icon="remove" />
                </ion-button>
                <span>{{ it.quantite }}</span>
                <ion-button
                  fill="clear"
                  size="small"
                  :disabled="it.quantite >= it.stock"
                  @click="setQuantite(it.id, it.quantite + 1)"
                >
                  <ion-icon :icon="add" />
                </ion-button>
              </div>
            </div>
            <ion-button slot="end" fill="clear" color="danger" @click="removeItem(it.id)">
              <ion-icon :icon="trash" />
            </ion-button>
          </ion-item>
        </ion-list>

        <ion-item class="promo-entry ion-margin-top">
          <ion-input v-model="promoInput" placeholder="Code promo (PROMO10, MARKET5)" />
          <ion-button slot="end" fill="clear" @click="applyPromo">OK</ion-button>
        </ion-item>
        <p v-if="promo" class="promo-ok" color="success">Code {{ promo }} appliqué</p>

        <div class="summary">
          <div class="row">
            <span>Sous-total</span>
            <span>{{ total }} €</span>
          </div>
          <div class="row" v-if="discount > 0">
            <span>Remise</span>
            <span>-{{ discount.toFixed(2) }} €</span>
          </div>
          <div class="row total">
            <span>Total</span>
            <strong>{{ totalWithDiscount.toFixed(2) }} €</strong>
          </div>
          <div class="row muted">
            <span>Articles</span>
            <span>{{ count }}</span>
          </div>
        </div>

        <div class="checkout">
          <ion-item>
            <ion-select v-model="mode" label="Mode" label-placement="floating">
              <ion-select-option value="retrait">Retrait en magasin</ion-select-option>
              <ion-select-option value="livraison">Livraison</ion-select-option>
            </ion-select>
          </ion-item>

          <div v-if="mode === 'livraison'" class="address-field">
            <ion-item>
              <ion-input
                v-model="adresse"
                label="Adresse de livraison"
                label-placement="floating"
                autocomplete="street-address"
                required
              />
            </ion-item>
            <p class="field-hint">Nécessaire pour préparer votre livraison.</p>
          </div>

          <ion-item>
            <ion-select v-model="paiement" label="Paiement" label-placement="floating">
              <ion-select-option value="carte">Carte (simulation)</ion-select-option>
              <ion-select-option value="especes">Espèces</ion-select-option>
            </ion-select>
          </ion-item>
        </div>

        <div class="checkout-actions">
          <ion-button expand="block" :disabled="placing" @click="placeOrder">
            {{ placing ? 'Commande en cours...' : 'Passer la commande' }}
          </ion-button>
          <ion-button expand="block" fill="clear" color="medium" @click="clear">
            Vider le panier
          </ion-button>
        </div>
      </div>
    </ion-content>

    <BottomNav />
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonIcon,
  toastController,
} from '@ionic/vue';
import { add, remove, trash } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { useCart } from '@/services/cart';
import { useAuth } from '@/services/useAuth';
import { addOrder } from '@/services/orders';
import { notifyOrder } from '@/services/notifications';
import BottomNav from '@/components/BottomNav.vue';

const router = useRouter();
const { user } = useAuth();
const {
  items,
  total,
  count,
  discount,
  totalWithDiscount,
  promo,
  setQuantite,
  remove: removeItem,
  clear,
  applyPromo: applyPromoCode,
} = useCart();

const placing = ref(false);
const promoInput = ref('');
const mode = ref('retrait');
const adresse = ref('');
const paiement = ref('carte');

function applyPromo() {
  const ok = applyPromoCode(promoInput.value);
  if (!ok) {
    toastController.create({ message: 'Code promo invalide', color: 'warning', duration: 1800 }).then((t) => t.present());
  }
}

async function showCheckoutMessage(message: string, color: 'warning' | 'danger') {
  const toast = await toastController.create({
    message,
    color,
    duration: 2200,
    position: 'top',
  });
  await toast.present();
}

async function placeOrder() {
  if (!user.value) {
    await showCheckoutMessage('Connectez-vous pour passer commande.', 'warning');
    return;
  }
  if (items.length === 0) {
    await showCheckoutMessage('Votre panier est vide.', 'warning');
    return;
  }
  const deliveryAddress = adresse.value.trim();
  if (mode.value === 'livraison' && !deliveryAddress) {
    await showCheckoutMessage('Saisissez une adresse pour la livraison.', 'warning');
    return;
  }

  placing.value = true;
  try {
    const paidTotal = totalWithDiscount.value;
    const orderItems = items.map((i) => ({ ...i }));
    await addOrder(
      user.value.uid,
      orderItems,
      paidTotal,
      {
        remise: discount.value,
        promo: promo.value,
        mode: mode.value,
        adresse: mode.value === 'livraison' ? deliveryAddress : '',
        paiement: paiement.value,
      },
    );
    clear();
    await notifyOrder(paidTotal);
    const toast = await toastController.create({
      message: 'Commande enregistrée !',
      color: 'success',
      duration: 2000,
    });
    await toast.present();
    router.push('/commandes');
  } catch (e: any) {
    const toast = await toastController.create({
      message: e?.message ?? 'Erreur lors de la commande',
      color: 'danger',
      duration: 3000,
    });
    await toast.present();
  } finally {
    placing.value = false;
  }
}
</script>

<style scoped>
.page-intro {
  max-width: 900px;
  margin: 0 auto 18px;
  padding: 2px 2px 4px;
}
.eyebrow {
  color: var(--ion-color-secondary);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.15em;
}
.page-intro h1 {
  margin: 5px 0 2px;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(26px, 7vw, 34px);
  font-weight: 600;
  letter-spacing: -0.04em;
}
.page-intro p {
  margin: 0;
  color: var(--app-muted);
  font-size: 13px;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 560px;
  margin: 24px auto;
  padding: 32px 22px;
  border: 1px solid var(--app-border);
  border-radius: 22px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
  text-align: center;
}
.empty-icon {
  display: grid;
  width: 82px;
  height: 82px;
  margin-bottom: 18px;
  place-items: center;
  border-radius: 50%;
  background: #f7f0dd;
  font-size: 38px;
}
.empty-state h2 {
  margin: 7px 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 23px;
}
.empty-state p {
  max-width: 340px;
  margin: 0 0 16px;
  color: var(--app-muted);
  font-size: 13px;
  line-height: 1.5;
}
.cart-layout {
  display: grid;
  gap: 12px;
  max-width: 900px;
  margin: 0 auto;
}
.cart-items {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: 18px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.cart-items ion-item {
  --background: var(--app-surface);
  --min-height: 82px;
  --padding-start: 14px;
}
.thumb {
  flex: 0 0 56px;
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 10px;
  margin-right: 12px;
}
.line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 8px;
}
.line h2 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 650;
}
.line p {
  margin: 0;
  color: var(--app-muted);
  font-size: 13px;
}
.qty {
  display: flex;
  align-items: center;
  gap: 0;
  white-space: nowrap;
}
.summary {
  margin: 0;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}
.row.total {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
  font-size: 19px;
}
.row.muted {
  color: var(--app-muted);
  font-size: 14px;
}
.promo-ok {
  margin: 4px 12px;
  color: var(--ion-color-success);
  font-size: 14px;
}
.checkout {
  display: grid;
  gap: 8px;
}
.checkout ion-item,
.promo-entry {
  --background: var(--app-surface);
  --inner-border-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 13px;
}
.field-hint {
  margin: 5px 10px 0;
  color: var(--app-muted);
  font-size: 11px;
}
.checkout-actions {
  padding-top: 3px;
}
.checkout-actions ion-button:first-child {
  min-height: 49px;
  font-size: 15px;
  font-weight: 750;
}
.checkout-actions ion-button:last-child {
  margin-top: 4px;
}

@media (min-width: 760px) {
  .cart-layout {
    grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
    align-items: start;
    gap: 14px 20px;
  }

  .cart-items {
    grid-column: 1;
    grid-row: 1 / span 3;
  }

  .promo-entry,
  .promo-ok,
  .summary,
  .checkout,
  .checkout-actions {
    grid-column: 2;
  }

  .summary {
    grid-row: 3;
  }

  .checkout {
    grid-row: 4;
  }

  .checkout-actions {
    grid-row: 5;
  }
}

@media (max-width: 380px) {
  .line {
    flex-wrap: wrap;
  }

  .qty {
    margin-left: -10px;
  }
}
</style>
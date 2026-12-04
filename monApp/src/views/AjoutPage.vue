<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-back-button default-href="/liste" text="Retour" />
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>{{ isEdit ? 'Modifier le produit' : 'Ajouter un produit' }}</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <section class="form-banner">
        <span class="eyebrow">ESPACE ÉPICIER</span>
        <h1>{{ isEdit ? 'Un petit coup de neuf' : 'Un nouveau favori' }}</h1>
        <p>{{ isEdit ? 'Mettez à jour les informations de votre produit.' : 'Ajoutez un produit à la sélection du marché.' }}</p>
        <span class="banner-star" aria-hidden="true">✳</span>
      </section>
      <form @submit.prevent="onSubmit">
        <div class="form-section-title">
          <span class="step-number">01</span>
          <div>
            <h2>Informations du produit</h2>
            <p>Les détails qui donnent envie</p>
          </div>
        </div>
        <ion-item>
          <ion-input v-model="nom" label="Nom du produit" label-placement="floating" required />
        </ion-item>

        <ion-item>
          <ion-textarea
            v-model="description"
            label="Description"
            label-placement="floating"
            :auto-grow="true"
          />
        </ion-item>

        <ion-item>
          <ion-input
            v-model.number="prix"
            type="number"
            min="0"
            step="0.01"
            label="Prix (€)"
            label-placement="floating"
          />
        </ion-item>

        <ion-item>
          <ion-input
            v-model.number="stock"
            type="number"
            min="0"
            step="1"
            label="Stock"
            label-placement="floating"
          />
        </ion-item>

        <ion-item>
          <ion-input
            v-model.number="prixBarre"
            type="number"
            min="0"
            step="0.01"
            label="Prix barré (optionnel)"
            label-placement="floating"
          />
        </ion-item>

        <ion-item>
          <ion-input v-model="unite" label="Unité (kg, pièce, litre...)" label-placement="floating" />
        </ion-item>

        <ion-item>
          <ion-toggle :checked="promo" @ionChange="promo = $event.detail.checked" label="En promotion" />
        </ion-item>

        <ion-item>
          <ion-select v-model="categorie" label="Catégorie" label-placement="floating" interface="action-sheet">
            <ion-select-option v-for="c in CATEGORIES" :key="c" :value="c">
              {{ c }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <div class="photo-block ion-padding">
          <div class="form-section-title photo-title">
            <span class="step-number">02</span>
            <div>
              <h2>La photo du produit</h2>
              <p>Une belle image fait toute la différence</p>
            </div>
          </div>
          <div class="gallery">
            <ion-img
              v-for="(img, i) in images"
              :key="i"
              :src="img"
              class="thumb"
              @click="removeImage(i)"
            />
          </div>
          <input
            ref="fileInput"
            class="hidden-file-input"
            type="file"
            accept="image/*"
            @change="onFileSelected"
          />
          <ion-button expand="block" fill="outline" @click="takePhoto">
            <ion-icon slot="start" :icon="camera" />
            Ajouter une photo
          </ion-button>
          <ion-card v-if="uploading && images.length" class="upload-status">
            <ion-card-content>
              <ion-label>Envoi des images : {{ uploadProgress }}%</ion-label>
              <ion-progress-bar :value="uploadProgress / 100" />
            </ion-card-content>
          </ion-card>
        </div>

        <ion-button expand="block" type="submit" :disabled="uploading" class="ion-margin-top">
          {{ uploading ? 'Enregistrement...' : isEdit ? 'Enregistrer' : 'Ajouter le produit' }}
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonBackButton,
  IonItem,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonIcon,
  IonImg,
  IonCard,
  IonCardContent,
  IonLabel,
  IonProgressBar,
  toastController,
} from '@ionic/vue';
import { camera } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { addPlat, updatePlat, fetchPlatById, createPlatId, CATEGORIES } from '@/services/plats';
import { notifyLowStock } from '@/services/notifications';
import { deleteImage, uploadImage } from '@/services/storage';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);

const nom = ref('');
const description = ref('');
const prix = ref<number | string | undefined>(undefined);
const prixBarre = ref<number | string | undefined>(undefined);
const stock = ref<number | string | undefined>(0);
const unite = ref('');
const promo = ref(false);
const categorie = ref(CATEGORIES[0]);
const images = ref<string[]>([]);
const uploading = ref(false);
const uploadProgress = ref(0);
const fileInput = ref<HTMLInputElement | null>(null);

onMounted(async () => {
  if (isEdit.value) {
    const id = route.params.id as string;
    const plat = await fetchPlatById(id);
    if (plat) {
      nom.value = plat.nom;
      description.value = plat.description;
      prix.value = plat.prix;
      prixBarre.value = plat.prixBarre;
      stock.value = plat.stock;
      unite.value = plat.unite ?? '';
      promo.value = plat.promo ?? false;
      categorie.value = plat.categorie || CATEGORIES[0];
      images.value = plat.images?.length ? [...plat.images] : plat.imageUrl ? [plat.imageUrl] : [];
    }
  }
});

async function takePhoto() {
  if (!Capacitor.isNativePlatform()) {
    fileInput.value?.click();
    return;
  }
  try {
    const image = await Camera.getPhoto({
      quality: 70,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Prompt,
    });
    if (image.dataUrl) images.value.push(image.dataUrl);
  } catch (e: any) {
    if (e?.message?.toLowerCase().includes('cancel')) return;
    const toast = await toastController.create({
      message: 'Impossible de prendre la photo',
      color: 'danger',
      duration: 2500,
    });
    await toast.present();
  }
}

function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') images.value.push(reader.result);
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function removeImage(i: number) {
  images.value.splice(i, 1);
}

async function notify() {
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Date.now(),
          title: isEdit.value ? 'Produit modifié' : 'Produit ajouté',
          body: isEdit.value ? 'Produit modifié avec succès' : 'Produit ajouté avec succès',
          schedule: { at: new Date(Date.now() + 500) },
        },
      ],
    });
  } catch {
    // Notifications pas disponibles (web)
  }
}

function getNumericValue(value: number | string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function onSubmit() {
  const productName = nom.value.trim();
  if (!productName) {
    const toast = await toastController.create({
      message: 'Le nom du produit est obligatoire.',
      color: 'warning',
      duration: 2000,
    });
    await toast.present();
    return;
  }

  const price = getNumericValue(prix.value);
  const crossedOutPrice = getNumericValue(prixBarre.value);
  const stockCount = getNumericValue(stock.value);
  const hasInvalidPrice =
    (prix.value !== undefined && prix.value !== '' && price === undefined) ||
    (prixBarre.value !== undefined && prixBarre.value !== '' && crossedOutPrice === undefined);
  if (hasInvalidPrice || (price !== undefined && price < 0) || (crossedOutPrice !== undefined && crossedOutPrice < 0)) {
    const toast = await toastController.create({
      message: 'Les prix doivent être des nombres positifs ou nuls.',
      color: 'warning',
      duration: 2200,
    });
    await toast.present();
    return;
  }

  if (
    (stock.value !== undefined && stock.value !== '' && stockCount === undefined) ||
    (stockCount !== undefined && (!Number.isInteger(stockCount) || stockCount < 0))
  ) {
    const toast = await toastController.create({
      message: 'Le stock doit être un nombre entier positif ou nul.',
      color: 'warning',
      duration: 2200,
    });
    await toast.present();
    return;
  }

  const currentPrice = price ?? 0;
  if (crossedOutPrice !== undefined && crossedOutPrice > 0 && crossedOutPrice <= currentPrice) {
    const toast = await toastController.create({
      message: 'Le prix barré doit être supérieur au prix actuel.',
      color: 'warning',
      duration: 2200,
    });
    await toast.present();
    return;
  }

  uploading.value = true;
  uploadProgress.value = 0;
  const uploadedUrls: string[] = [];
  try {
    const productId = isEdit.value ? (route.params.id as string) : createPlatId();
    const savedImages: string[] = [];

    for (const [index, image] of images.value.entries()) {
      if (image.startsWith('data:')) {
        const url = await uploadImage(
          image,
          `plats/${productId}/${Date.now()}-${index}`,
          (progress) => {
            const totalImages = Math.max(images.value.length, 1);
            uploadProgress.value = Math.round(((index + progress / 100) / totalImages) * 100);
          },
        );
        uploadedUrls.push(url);
        savedImages.push(url);
      } else if (image.startsWith('http')) {
        savedImages.push(image);
      }
    }

    uploadProgress.value = 100;

    const data = {
      nom: productName,
      description: description.value,
      prix: currentPrice,
      prixBarre: crossedOutPrice ?? 0,
      promo: promo.value,
      unite: unite.value,
      stock: stockCount ?? 0,
      categorie: categorie.value,
      imageUrl: savedImages[0] ?? '',
      images: savedImages,
    };

    if (isEdit.value) {
      await updatePlat(productId, data);
    } else {
      await addPlat(data, productId);
    }
    uploadedUrls.length = 0;

    await notify();

    if (!isEdit.value && (stockCount ?? 0) <= 3) {
      await notifyLowStock(productName);
    }

    const toast = await toastController.create({
      message: isEdit.value ? 'Produit modifié' : 'Produit ajouté avec succès',
      color: 'success',
      duration: 2000,
    });
    await toast.present();

    router.replace('/liste');
  } catch (e: any) {
    const cleanupResults = await Promise.allSettled(uploadedUrls.map(deleteImage));
    for (const result of cleanupResults) {
      if (result.status === 'rejected') {
        console.error('[Storage] Failed to clean up an uploaded product image', result.reason);
      }
    }
    const toast = await toastController.create({
      message: e?.message ?? 'Erreur lors de l’enregistrement',
      color: 'danger',
      duration: 3000,
    });
    await toast.present();
  } finally {
    uploading.value = false;
  }
}
</script>

<style scoped>
.form-banner {
  position: relative;
  max-width: 640px;
  margin: 0 auto 20px;
  padding: 22px 24px;
  overflow: hidden;
  border-radius: 20px;
  color: #fffaf0;
  background: linear-gradient(120deg, #14583e, #28704b);
}
.eyebrow {
  color: #f0c667;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.16em;
}
.form-banner h1 {
  position: relative;
  z-index: 1;
  margin: 8px 0 4px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(25px, 6vw, 34px);
  font-weight: 500;
  letter-spacing: -0.04em;
}
.form-banner p {
  position: relative;
  z-index: 1;
  max-width: 390px;
  margin: 0;
  color: rgb(255 250 240 / 78%);
  font-size: 12px;
  line-height: 1.5;
}
.banner-star {
  position: absolute;
  top: 6px;
  right: 18px;
  color: rgb(240 198 103 / 32%);
  font-size: 92px;
  line-height: 1;
}
form {
  padding: clamp(16px, 4vw, 24px);
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.form-section-title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 4px 0 16px;
}
.step-number {
  display: grid;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  color: var(--ion-color-primary);
  background: #edf4ed;
  font-size: 12px;
  font-weight: 800;
}
.form-section-title h2 {
  margin: 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 18px;
}
.form-section-title p {
  margin: 3px 0 0;
  color: var(--app-muted);
  font-size: 11px;
}
.gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.thumb {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  cursor: pointer;
}
.photo-block {
  display: flex;
  flex-direction: column;
  max-width: none;
  margin: 18px -8px 0;
}
.photo-title {
  margin-bottom: 14px;
}
form {
  max-width: 640px;
  margin: 0 auto;
}
form ion-item {
  margin-bottom: 8px;
  --background: var(--app-background);
  --border-radius: 12px;
  --inner-border-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 12px;
}
form ion-item::part(native) {
  border-radius: inherit;
}
form > ion-button[type="submit"] {
  margin-top: 18px;
  min-height: 48px;
  font-weight: 700;
}
</style>

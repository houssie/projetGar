<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Profil</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="profile">
        <div class="profile-orbit" aria-hidden="true">✳</div>
        <span class="eyebrow">VOTRE ESPACE PERSONNEL</span>
        <ion-avatar class="avatar">
          <div class="initial">{{ initial }}</div>
        </ion-avatar>
        <h1>Bonjour, {{ user?.email?.split('@')[0] ?? 'vous' }}</h1>
        <p class="email">{{ user?.email ?? 'Utilisateur' }}</p>
        <ion-badge v-if="isAdmin" color="primary">✦ Administrateur</ion-badge>
      </div>

      <div class="profile-section-title">
        <span class="eyebrow">RACCOURCIS</span>
        <h2>Votre quotidien</h2>
      </div>
      <ion-list class="profile-menu">
        <ion-item button @click="go('/panier')">
          <ion-icon slot="start" :icon="cart" />
          <ion-label>Mon panier</ion-label>
        </ion-item>
        <ion-item button @click="go('/commandes')">
          <ion-icon slot="start" :icon="receipt" />
          <ion-label>Historique des commandes</ion-label>
        </ion-item>
        <ion-item v-if="isAdmin" button @click="go('/admin')">
          <ion-icon slot="start" :icon="statsChart" />
          <ion-label>Tableau de bord admin</ion-label>
        </ion-item>
        <ion-item v-if="isAdmin" button @click="go('/ajout')">
          <ion-icon slot="start" :icon="addCircle" />
          <ion-label>Ajouter un produit</ion-label>
        </ion-item>
        <ion-item>
          <ion-icon slot="start" :icon="moon" />
          <ion-label>Mode sombre</ion-label>
          <ion-toggle :checked="dark" @ionChange="onDarkChange" />
        </ion-item>
      </ion-list>

      <ion-button class="logout-button" expand="block" color="danger" fill="outline" @click="onLogout">
        <ion-icon slot="start" :icon="logOut" />
        Se déconnecter
      </ion-button>
    </ion-content>

    <BottomNav />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonIcon,
  IonLabel,
  IonAvatar,
  IonBadge,
  IonButton,
  IonToggle,
} from '@ionic/vue';
import { cart, receipt, addCircle, logOut, moon, statsChart } from 'ionicons/icons';
import BrandLogo from '@/components/BrandLogo.vue';
import { useAuth } from '@/services/useAuth';
import { isDark, applyTheme } from '@/services/theme';
import BottomNav from '@/components/BottomNav.vue';

const router = useRouter();
const { user, isAdmin, logout } = useAuth();

const initial = computed(() => (user.value?.email?.[0] ?? '?').toUpperCase());
const dark = ref(isDark());

function onDarkChange(ev: any) {
  applyTheme(ev.detail.checked);
}

function go(path: string) {
  router.push(path);
}

async function onLogout() {
  await logout();
  router.replace('/login');
}
</script>

<style scoped>
.profile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  max-width: 720px;
  margin: 0 auto 22px;
  padding: 26px 18px 22px;
  overflow: hidden;
  border-radius: 22px;
  color: #fffaf0;
  background:
    radial-gradient(circle at 90% 10%, rgb(230 172 55 / 25%), transparent 26%),
    linear-gradient(130deg, #123f30, #28704b);
  box-shadow: 0 16px 34px rgb(20 62 43 / 17%);
}
.eyebrow {
  position: relative;
  z-index: 1;
  color: #f0c667;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.15em;
}
.profile-orbit {
  position: absolute;
  top: -48px;
  right: 18px;
  color: rgb(240 198 103 / 25%);
  font-size: 110px;
  line-height: 1;
}
.avatar {
  width: 76px;
  height: 76px;
  margin-top: 8px;
  border: 3px solid rgb(255 250 240 / 75%);
  background: #e6b850;
  box-shadow: 0 5px 18px rgb(0 0 0 / 16%);
}
.initial {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 34px;
  color: #173d2d;
  font-weight: bold;
}
.profile h1 {
  position: relative;
  z-index: 1;
  margin: 5px 0 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(23px, 6vw, 30px);
  font-weight: 500;
  letter-spacing: -0.035em;
  text-align: center;
}
.email {
  margin: 0;
  color: rgb(255 250 240 / 76%);
  font-size: 12px;
}
.profile-section-title {
  max-width: 720px;
  margin: 0 auto 10px;
}
.profile-section-title .eyebrow {
  color: var(--ion-color-secondary);
}
.profile-section-title h2 {
  margin: 4px 0 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 22px;
}
.profile-menu {
  max-width: 720px;
  margin: 0 auto 16px;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.profile-menu ion-item {
  --min-height: 58px;
  --padding-start: 16px;
  --background: var(--app-surface);
}
.profile-menu ion-icon {
  color: var(--ion-color-primary);
}
.logout-button {
  display: block;
  max-width: 720px;
  margin: 0 auto;
}
</style>
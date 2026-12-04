<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="title-brand">
            <BrandLogo />
            <span>Connexion</span>
          </span>
        </ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <section class="welcome-panel">
        <div class="welcome-mark" aria-hidden="true">✳</div>
        <span class="eyebrow">BIENVENUE AU MARCHÉ</span>
        <h1>Les bons produits<br />vous attendent.</h1>
        <p>Connectez-vous pour retrouver vos produits préférés et vos commandes.</p>
        <div class="welcome-note"><span></span> Simple, frais, près de vous</div>
      </section>
      <form @submit.prevent="onSubmit">
        <div class="form-heading">
          <h2>Ravi de vous revoir</h2>
          <p>Connectez-vous à votre compte</p>
        </div>
        <ion-item>
          <ion-input
            v-model="email"
            type="email"
            label="Email"
            label-placement="floating"
            required
          />
        </ion-item>
        <ion-item>
          <ion-input
            v-model="password"
            type="password"
            label="Mot de passe"
            label-placement="floating"
            required
          />
        </ion-item>

        <ion-button expand="block" type="submit" :disabled="loading" class="ion-margin-top">
          {{ loading ? 'Connexion...' : 'Se connecter' }}
        </ion-button>
        <p>Admin : duponthoussena@gmail.com et mdp:123456</p>
      </form>

      <ion-button expand="block" @click="onRegister" class="ion-margin-top">
        Créer un compte
      </ion-button>

      <ion-button expand="block" fill="clear" color="medium" @click="onResetPassword">
        Mot de passe oublié ?
      </ion-button>
    </ion-content>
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
  IonItem,
  IonInput,
  IonButton,
  toastController,
} from '@ionic/vue';
import { useAuth } from '@/services/useAuth';
import BrandLogo from '@/components/BrandLogo.vue';

const router = useRouter();
const { login, register, resetPassword } = useAuth();

const email = ref('');
const password = ref('');
const loading = ref(false);

function authErrorMessage(error: any, fallback: string): string {
  switch (error?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Cette adresse email est déjà utilisée.';
    case 'auth/invalid-email':
      return 'Adresse email invalide.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessayez plus tard.';
    default:
      return fallback;
  }
}

async function onSubmit() {
  loading.value = true;
  try {
    await login(email.value, password.value);
    router.replace('/liste');
  } catch (e: any) {
    const toast = await toastController.create({
      message: authErrorMessage(e, 'Erreur de connexion'),
      duration: 3000,
      color: 'danger',
    });
    await toast.present();
  } finally {
    loading.value = false;
  }
}

async function onRegister() {
  loading.value = true;
  try {
    await register(email.value, password.value);
    router.replace('/liste');
  } catch (e: any) {
    const toast = await toastController.create({
      message: authErrorMessage(e, "Erreur lors de l'inscription"),
      duration: 3000,
      color: 'danger',
    });
    await toast.present();
  } finally {
    loading.value = false;
  }
}
async function onResetPassword() {
  const address = email.value.trim();
  if (!address) {
    const toast = await toastController.create({
      message: 'Saisissez votre email avant de demander la réinitialisation.',
      duration: 2500,
      color: 'warning',
    });
    await toast.present();
    return;
  }

  loading.value = true;
  try {
    await resetPassword(address);
    const toast = await toastController.create({
      message: 'Un email de réinitialisation vient d’être envoyé.',
      duration: 3000,
      color: 'success',
    });
    await toast.present();
  } catch (e: any) {
    const toast = await toastController.create({
      message: authErrorMessage(e, 'Impossible d’envoyer l’email de réinitialisation.'),
      duration: 3000,
      color: 'danger',
    });
    await toast.present();
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.welcome-panel {
  position: relative;
  max-width: 520px;
  min-height: 235px;
  margin: clamp(10px, 4vh, 38px) auto 24px;
  padding: clamp(24px, 7vw, 36px);
  overflow: hidden;
  border-radius: 24px;
  color: #fffaf0;
  background:
    radial-gradient(circle at 88% 12%, rgb(230 172 55 / 30%), transparent 29%),
    linear-gradient(130deg, #123f30, #1d6647);
  box-shadow: 0 16px 36px rgb(20 62 43 / 18%);
}
.welcome-panel::after {
  position: absolute;
  right: -46px;
  bottom: -96px;
  width: 220px;
  height: 220px;
  border: 1px solid rgb(255 250 240 / 20%);
  border-radius: 50%;
  content: "";
}
.welcome-mark {
  position: absolute;
  top: 16px;
  right: 22px;
  color: #f0c667;
  font-size: 34px;
}
.eyebrow {
  color: #f0c667;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.16em;
}
.welcome-panel h1 {
  position: relative;
  z-index: 1;
  margin: 14px 0 8px;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(30px, 8vw, 43px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1;
}
.welcome-panel p {
  position: relative;
  z-index: 1;
  max-width: 335px;
  margin: 10px 0 16px;
  color: rgb(255 250 240 / 78%);
  font-size: 13px;
  line-height: 1.5;
}
.welcome-note {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 7px;
  color: rgb(255 250 240 / 90%);
  font-size: 11px;
  font-weight: 650;
}
.welcome-note span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #e6ac37;
  box-shadow: 0 0 0 4px rgb(230 172 55 / 16%);
}
form {
  max-width: 520px;
  margin: 0 auto;
  padding: clamp(18px, 5vw, 28px);
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
}
.form-heading h2 {
  margin: 0;
  color: var(--app-text);
  font-family: Georgia, "Times New Roman", serif;
  font-size: 23px;
}
.form-heading p {
  margin: 5px 0 18px;
  color: var(--app-muted);
  font-size: 13px;
}
form ion-item {
  margin-bottom: 10px;
  --background: var(--app-background);
  --inner-border-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 13px;
}
form ion-item::part(native) {
  border-radius: inherit;
}

ion-content > ion-button {
  display: block;
  max-width: 520px;
  margin: 12px auto 24px;
}

@media (min-width: 800px) {
  .welcome-panel {
    margin-top: 6vh;
  }
}
</style>

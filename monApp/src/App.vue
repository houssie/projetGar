<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { requestPermission } from '@/services/notifications';
import { initPush } from '@/services/push';

onMounted(() => {
  requestPermission();

  // Les notifications push Android nécessitent google-services.json.
  // Elles restent désactivées tant que Firebase Cloud Messaging n'est pas configuré.
  if (import.meta.env.VITE_ENABLE_PUSH === 'true') {
    initPush();
  }
});
</script>

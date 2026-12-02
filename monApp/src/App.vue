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
  initPush();
});
</script>
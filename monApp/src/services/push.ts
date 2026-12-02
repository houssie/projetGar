import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { toastController } from '@ionic/vue';

let initialized = false;

export function initPush() {
  if (!Capacitor.isNativePlatform() || initialized) return;
  initialized = true;

  PushNotifications.requestPermissions()
    .then((result) => {
      if (result.receive === 'granted') {
        PushNotifications.register();
      }
    })
    .catch((e) => console.warn('[FCM] permission error (web?):', e));

  PushNotifications.addListener('registration', (token) => {
    console.log('[FCM] token:', token.value);
    toastController
      .create({
        message: 'Notifications push activées',
        duration: 2000,
        color: 'success',
      })
      .then((t) => t.present());
  });

  PushNotifications.addListener('registrationError', (err) => {
    console.error('[FCM] registration error:', err);
  });

  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    console.log('[FCM] received:', notification);
  });

  PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    console.log('[FCM] action:', action);
  });
}
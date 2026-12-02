import { LocalNotifications } from '@capacitor/local-notifications';

export async function requestPermission(): Promise<boolean> {
  try {
    const perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch {
    return false;
  }
}

export async function notify(title: string, body: string): Promise<void> {
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Date.now() % 2147483647,
          title,
          body,
          schedule: { at: new Date(Date.now() + 400) },
        },
      ],
    });
  } catch {
    // plateforme web / non supporté
  }
}

export function notifyOrder(total: number): Promise<void> {
  return notify('Commande confirmée', `Votre commande de ${total.toFixed(2)} € est enregistrée.`);
}

export function notifyLowStock(nom: string): Promise<void> {
  return notify('Stock faible', `${nom} est presque en rupture.`);
}
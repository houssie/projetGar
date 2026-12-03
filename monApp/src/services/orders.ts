import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { CartItem } from '@/services/cart';

export interface Order {
  id?: string;
  userId: string;
  items: CartItem[];
  total: number;
  remise?: number;
  promo?: string;
  mode: string;
  adresse?: string;
  paiement: string;
  status: string;
  createdAt?: any;
}

const COLLECTION = 'commandes';

export const ORDER_STATUSES = [
  'en cours',
  'confirmée',
  'en préparation',
  'prête',
  'livrée',
  'annulée',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

function newestFirst(orders: Order[]): Order[] {
  return orders.sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() ?? 0;
    const dateB = b.createdAt?.toMillis?.() ?? 0;
    return dateB - dateA;
  });
}

export async function addOrder(
  userId: string,
  items: CartItem[],
  total: number,
  extra: { remise?: number; promo?: string; mode: string; adresse?: string; paiement: string },
): Promise<string> {
  if (items.length === 0) {
    throw new Error('Le panier est vide.');
  }

  const requestedQuantities = new Map<string, number>();
  for (const item of items) {
    if (!item.id || !Number.isInteger(item.quantite) || item.quantite <= 0) {
      throw new Error('Un article du panier est invalide.');
    }
    requestedQuantities.set(
      item.id,
      (requestedQuantities.get(item.id) ?? 0) + item.quantite,
    );
  }

  const orderRef = doc(collection(db, COLLECTION));
  const productRefs = [...requestedQuantities.keys()].map((id) =>
    doc(db, 'plats', id),
  );

  await runTransaction(db, async (transaction) => {
    const productSnapshots = await Promise.all(
      productRefs.map((productRef) => transaction.get(productRef)),
    );

    const stockUpdates = productSnapshots.map((snapshot, index) => {
      if (!snapshot.exists()) {
        throw new Error('Un produit du panier n’est plus disponible.');
      }

      const currentStock = snapshot.data().stock;
      const requested = requestedQuantities.get(productRefs[index].id) ?? 0;
      if (!Number.isInteger(currentStock) || currentStock < requested) {
        throw new Error(
          `Stock insuffisant pour « ${snapshot.data().nom ?? 'un produit'} ».`,
        );
      }

      return { ref: productRefs[index], stock: currentStock - requested };
    });

    transaction.set(orderRef, {
      userId,
      items,
      total,
      remise: extra.remise ?? 0,
      promo: extra.promo ?? '',
      mode: extra.mode,
      adresse: extra.adresse ?? '',
      paiement: extra.paiement,
      status: 'en cours',
      createdAt: serverTimestamp(),
    });

    for (const update of stockUpdates) {
      transaction.update(update.ref, { stock: update.stock });
    }
  });

  return orderRef.id;
}

export async function fetchOrders(userId: string): Promise<Order[]> {
  const q = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
  );
  const snap = await getDocs(q);
  return newestFirst(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Order) })));
}

export async function fetchAllOrders(): Promise<Order[]> {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Order) }));
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  if (!ORDER_STATUSES.includes(status)) {
    throw new Error('Statut de commande invalide.');
  }
  await updateDoc(doc(db, COLLECTION, orderId), { status });
}

export function subscribeOrders(
  userId: string,
  cb: (orders: Order[]) => void,
  onError?: (e: any) => void,
): () => void {
  const q = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(newestFirst(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Order) }))));
    },
    (err) => {
      console.error('[Firestore orders]', err);
      if (onError) onError(err);
    },
  );
}

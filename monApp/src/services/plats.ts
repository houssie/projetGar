import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  limit,
  startAfter,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/services/firebase';

export interface Plat {
  id?: string;
  nom: string;
  description: string;
  prix: number;
  prixBarre?: number;
  promo?: boolean;
  unite?: string;
  categorie: string;
  stock: number;
  imageUrl: string;
  images?: string[];
  createdAt?: any;
}

export const CATEGORIES = [
  'Fruits',
  'Légumes',
  'Viandes',
  'Poissons',
  'Produits laitiers',
  'Épicerie',
  'Boissons',
  'Autres',
];

const COLLECTION = 'plats';

export type PlatCursor = QueryDocumentSnapshot<DocumentData>;

export function createPlatId(): string {
  return doc(collection(db, COLLECTION)).id;
}

export async function fetchPlats(): Promise<Plat[]> {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Plat) }));
}

export async function fetchPlatById(id: string): Promise<Plat | null> {
  const ref = doc(db, COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Plat) };
}

export async function addPlat(
  plat: Omit<Plat, 'id' | 'createdAt'>,
  id?: string,
): Promise<string> {
  const data = { ...plat, createdAt: serverTimestamp() };
  if (id) {
    await setDoc(doc(db, COLLECTION, id), data);
    return id;
  }
  const ref = await addDoc(collection(db, COLLECTION), data);
  return ref.id;
}

export async function updatePlat(id: string, plat: Partial<Plat>): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), plat);
}

export async function deletePlat(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

export function subscribePlats(
  cb: (plats: Plat[], cursor: PlatCursor | null, hasMore: boolean) => void,
  onError?: (e: any) => void,
  pageSize = 12,
): () => void {
  const q = query(
    collection(db, COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(pageSize + 1),
  );
  return onSnapshot(
    q,
    (snap) => {
      const pageDocs = snap.docs.slice(0, pageSize);
      cb(
        pageDocs.map((d) => ({ id: d.id, ...(d.data() as Plat) })),
        pageDocs.at(-1) ?? null,
        snap.docs.length > pageSize,
      );
    },
    (err) => {
      console.error('[Firestore onSnapshot]', err);
      if (onError) onError(err);
    },
  );
}

export async function fetchPlatsPage(
  cursor: PlatCursor,
  pageSize = 12,
): Promise<{ plats: Plat[]; cursor: PlatCursor; hasMore: boolean }> {
  const q = query(
    collection(db, COLLECTION),
    orderBy('createdAt', 'desc'),
    startAfter(cursor),
    limit(pageSize + 1),
  );
  const snap = await getDocs(q);
  const pageDocs = snap.docs.slice(0, pageSize);
  return {
    plats: pageDocs.map((d) => ({ id: d.id, ...(d.data() as Plat) })),
    cursor: pageDocs.at(-1) ?? cursor,
    hasMore: snap.docs.length > pageSize,
  };
}
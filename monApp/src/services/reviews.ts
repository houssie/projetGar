import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/services/firebase';

export interface Review {
  id?: string;
  platId: string;
  userId: string;
  auteur: string;
  note: number;
  commentaire: string;
  createdAt?: any;
}

const COLLECTION = 'avis';

function newestFirst(reviews: Review[]): Review[] {
  return reviews.sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() ?? 0;
    const dateB = b.createdAt?.toMillis?.() ?? 0;
    return dateB - dateA;
  });
}

export async function addReview(r: Omit<Review, 'id' | 'createdAt'>): Promise<void> {
  await addDoc(collection(db, COLLECTION), {
    ...r,
    createdAt: serverTimestamp(),
  });
}

export function subscribeReviews(
  platId: string,
  cb: (reviews: Review[]) => void,
  onError?: (e: any) => void,
): () => void {
  const q = query(collection(db, COLLECTION), where('platId', '==', platId));
  return onSnapshot(
    q,
    (snap) => {
      cb(newestFirst(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Review) }))));
    },
    (err) => onError?.(err),
  );
}

export async function fetchReviews(platId: string): Promise<Review[]> {
  const q = query(collection(db, COLLECTION), where('platId', '==', platId));
  const snap = await getDocs(q);
  return newestFirst(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Review) })));
}

export async function fetchAllReviews(): Promise<Review[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Review) }));
}

export function averageNote(reviews: Review[]): number {
  if (reviews.length === 0) return 0;
  return reviews.reduce((s, r) => s + r.note, 0) / reviews.length;
}
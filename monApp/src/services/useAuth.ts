import { ref, onMounted, onUnmounted, computed } from 'vue';
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  getIdTokenResult,
  onIdTokenChanged,
} from 'firebase/auth';
import { auth } from '@/services/firebase';
import { setCartScope } from '@/services/cart';
import { setFavoritesScope } from '@/services/favorites';

const user = ref<User | null>(null);
const loading = ref(true);
const isAdmin = ref(false);
let initialized = false;
let ready: Promise<void> | null = null;

async function updateAdminClaim(currentUser: User | null) {
  isAdmin.value = false;
  if (!currentUser) return;

  try {
    const token = await getIdTokenResult(currentUser);
    if (user.value?.uid === currentUser.uid) {
      isAdmin.value = token.claims.admin === true;
    }
  } catch (error) {
    console.error('[Auth] Unable to read custom claims', error);
  }
}

function initAuth() {
  if (initialized) return;
  initialized = true;
  ready = new Promise<void>((resolve) => {
    onIdTokenChanged(auth, async (u) => {
      user.value = u;
      loading.value = false;
      setCartScope(u?.uid);
      setFavoritesScope(u?.uid);
      await updateAdminClaim(u);
      resolve();
    });
  });
}

export function useAuth() {
  onMounted(() => {
    initAuth();
  });

  const isLoggedIn = computed(() => user.value !== null);

  const login = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    user.value = cred.user;
    await updateAdminClaim(cred.user);
    return cred.user;
  };

  const register = async (email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    user.value = cred.user;
    await updateAdminClaim(cred.user);
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
    user.value = null;
    isAdmin.value = false;
  };

  const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);

  return { user, loading, isLoggedIn, isAdmin, login, register, logout, resetPassword };
}

export async function getCurrentUser(): Promise<User | null> {
  initAuth();
  if (ready) await ready;
  return user.value;
}

export async function getCurrentUserIsAdmin(): Promise<boolean> {
  await getCurrentUser();
  return isAdmin.value;
}

export { onUnmounted };

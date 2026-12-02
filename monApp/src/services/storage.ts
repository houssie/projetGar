import { storage } from '@/services/firebase';
import {
  ref as storageRef,
  uploadString,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

export async function uploadImage(base64: string, path: string): Promise<string> {
  const imageRef = storageRef(storage, path);
  await uploadString(imageRef, base64, 'data_url');
  return getDownloadURL(imageRef);
}

export async function deleteImage(url: string): Promise<void> {
  await deleteObject(storageRef(storage, url));
}
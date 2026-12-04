export async function uploadImage(
  base64: string,
  path: string,
  onProgress?: (progress: number) => void,
): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('La configuration Cloudinary est incomplète.');
  }

  // Convertit la data URL produite par la caméra ou le sélecteur de fichier
  // en Blob afin de conserver la même interface qu'avec Firebase Storage.
  const response = await fetch(base64);
  const blob = await response.blob();

  // Avec le chemin actuel plats/{id}/{nom}, on conserve le dossier produit.
  const pathParts = path.split('/').filter(Boolean);
  const folder = pathParts.length >= 2 ? `${pathParts[0]}/${pathParts[1]}` : 'plats';
  const fileName = pathParts.at(-1) || `image-${Date.now()}`;
  const formData = new FormData();
  formData.append('file', blob, fileName);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', folder);

  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    );

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      let data: { secure_url?: string; error?: { message?: string } };
      try {
        data = JSON.parse(request.responseText) as typeof data;
      } catch {
        reject(new Error('Réponse Cloudinary invalide.'));
        return;
      }

      if (request.status < 200 || request.status >= 300) {
        reject(new Error(data.error?.message || `Échec de l'envoi de l'image (${request.status}).`));
        return;
      }

      if (!data.secure_url) {
        reject(new Error('Cloudinary n’a pas retourné d’URL pour l’image.'));
        return;
      }

      onProgress?.(100);
      resolve(data.secure_url);
    };

    request.onerror = () => reject(new Error('Impossible de contacter Cloudinary.'));
    request.onabort = () => reject(new Error('Envoi de l’image annulé.'));
    request.send(formData);
  });
}

// La suppression Cloudinary nécessite une requête signée côté serveur.
// Cette fonction conserve l'API utilisée par AjoutPage.vue sans exposer de secret.
export async function deleteImage(_url: string): Promise<void> {
  console.warn('[Cloudinary] La suppression nécessite un backend signé.');
}

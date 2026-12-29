import { createClient } from "../../utils/supabase/client";

export async function uploadPhoto(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error("La imagen supera los 5 MB.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  let type;
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) type = "jpeg";
  if (header.startsWith("\x89PNG\r\n\x1a\n")) type = "png";
  if (header.startsWith("RIFF") && header.endsWith("WEBP")) type = "webp";
  if (!type) throw new Error("Elegí una foto JPG, PNG o WebP.");
  const bucket = createClient().storage.from("perfumes");
  const path = crypto.randomUUID() + "." + type;
  const { error } = await bucket.upload(path, await file.arrayBuffer(), {
    contentType: "image/" + type, upsert: false
  });
  if (error) throw new Error("No se pudo subir la foto a Storage. Revisá tu sesión y permisos.");
  return bucket.getPublicUrl(path).data.publicUrl;
}

export async function copyPhoto(item) {
  const response = await fetch(item.image, { redirect: "error" });
  if (!response.ok) throw new Error("No se encontró la imagen de " + item.name);
  return { ...item, image: await uploadPhoto(await response.blob()) };
}

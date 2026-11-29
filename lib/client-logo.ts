/** Decode locally, bound pixels, strip metadata and preserve aspect ratio/transparency. */
export async function prepareLogo(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Elige un PNG, JPG o WebP de hasta 5 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (
      !bitmap.width ||
      !bitmap.height ||
      bitmap.width * bitmap.height > 25000000
    )
      throw new Error("La imagen supera los 25 megapíxeles. Reduce su tamaño.");
    const scale = Math.min(1, 700 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se ha podido preparar la imagen.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.88);
    if (result.length > 350000)
      throw new Error(
        "La imagen es demasiado compleja. Prueba un logo más pequeño.",
      );
    return result;
  } finally {
    bitmap.close();
  }
}

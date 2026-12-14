import { LIMITS } from "../data/options";

const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
const MAX_DIMENSION = 320;

export class PhotoValidationError extends Error {}

/**
 * Validates a JPG/PNG (max 5 MB) and returns a compressed JPEG data URL
 * (max 320px). Compressing keeps the stored profile well inside the
 * localStorage quota.
 */
export async function photoFileToDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new PhotoValidationError("Please upload a JPG or PNG image.");
  }
  if (file.size > LIMITS.photoBytes) {
    throw new PhotoValidationError("Please choose an image smaller than 5 MB.");
  }

  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(sourceUrl);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PhotoValidationError("Could not process this image.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new PhotoValidationError("This file could not be read as an image."));
    img.src = src;
  });
}

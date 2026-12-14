const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1920;
const MAX_IMAGE_PIXELS = 40_000_000;
const WEBP_QUALITY = 0.82;
const SUPPORTED_IMAGE_TYPES = new Set([
  "image/avif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function optimizeImageFile(file: File): Promise<File> {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Choose a JPEG, PNG, WebP, or AVIF image.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Images must be 25 MB or smaller.");
  }

  const bitmap = await createImageBitmap(file);

  try {
    if (bitmap.width * bitmap.height > MAX_IMAGE_PIXELS) {
      throw new Error("Image dimensions are too large to process.");
    }

    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("This browser cannot optimize images.");
    }

    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const optimizedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("The selected image could not be optimized."));
          }
        },
        "image/webp",
        WEBP_QUALITY,
      );
    });

    if (optimizedBlob.size >= file.size) {
      return file;
    }

    const extension = optimizedBlob.type === "image/webp" ? "webp" : "png";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";

    return new File([optimizedBlob], `${baseName}.${extension}`, {
      type: optimizedBlob.type,
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}

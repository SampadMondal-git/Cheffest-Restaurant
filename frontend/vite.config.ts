import { readdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import sharp from "sharp";
import { defineConfig, type Plugin } from "vite";

const optimizedImageExtensions = new Set([".avif", ".jpeg", ".jpg", ".png", ".webp"]);

async function optimizeImagesInDirectory(directory: string): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const filePath = resolve(directory, entry.name);

    if (entry.isDirectory()) {
      await optimizeImagesInDirectory(filePath);
      continue;
    }

    const extension = extname(entry.name).toLowerCase();
    if (!entry.isFile() || !optimizedImageExtensions.has(extension)) continue;

    const original = await readFile(filePath);
    const metadata = await sharp(original).metadata();
    const exceedsMaximumDimension =
      Math.max(metadata.width ?? 0, metadata.height ?? 0) > 1920;
    let image = sharp(original, { failOn: "error" })
      .rotate()
      .resize({
        width: 1920,
        height: 1920,
        fit: "inside",
        withoutEnlargement: true,
      });

    if (extension === ".jpg" || extension === ".jpeg") {
      image = image.jpeg({ quality: 82, mozjpeg: true });
    } else if (extension === ".png") {
      image = image.png({ compressionLevel: 9, adaptiveFiltering: true });
    } else if (extension === ".webp") {
      image = image.webp({ quality: 82, effort: 4 });
    } else {
      image = image.avif({ quality: 55, effort: 4 });
    }

    const optimized = await image.toBuffer();
    if (optimized.length < original.length || exceedsMaximumDimension) {
      await writeFile(filePath, optimized);
    }
  }
}

function optimizeBuiltImages(): Plugin {
  let outputDirectory = "";

  return {
    name: "optimize-built-images",
    apply: "build",
    configResolved(config) {
      outputDirectory = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await optimizeImagesInDirectory(outputDirectory);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    optimizeBuiltImages(),
  ],
  server: {
    host: true,
  },
});

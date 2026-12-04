import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";
import { ApiError } from "@/lib/http";
import { randomSuffix } from "@/lib/slug";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function saveUploadedImage(file: File): Promise<string> {
  if (!file || file.size === 0) {
    throw new ApiError("Choose an image to upload", 400);
  }
  if (file.size > env.MAX_UPLOAD_BYTES) {
    throw new ApiError(
      `Image must be smaller than ${Math.round(env.MAX_UPLOAD_BYTES / 1024 / 1024)}MB`,
      400,
    );
  }
  const extension = ALLOWED_TYPES[file.type];
  if (!extension) {
    throw new ApiError("Only JPEG, PNG, WEBP and GIF images are allowed", 400);
  }

  const fileName = `${Date.now()}-${randomSuffix(8)}.${extension}`;
  const absoluteDir = path.join(/* turbopackIgnore: true */ process.cwd(), env.UPLOAD_DIR);
  await mkdir(absoluteDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(absoluteDir, fileName), buffer);

  const publicPrefix = env.UPLOAD_DIR.replace(/^public\//, "/");
  return `${publicPrefix.replace(/\/$/, "")}/${fileName}`;
}

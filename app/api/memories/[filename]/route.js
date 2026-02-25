import { promises as fs } from "node:fs";
import path from "node:path";

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

function getMemoryRoots() {
  return [
    path.join(process.cwd(), "images", "memories"),
    path.join(process.cwd(), "images"),
  ];
}

function sanitizeFilename(raw) {
  const decoded = decodeURIComponent(raw);
  const filename = path.basename(decoded);
  const extension = path.extname(filename).toLowerCase();

  if (!Object.prototype.hasOwnProperty.call(CONTENT_TYPES, extension)) {
    return null;
  }

  return { filename, extension };
}

export async function GET(_request, { params }) {
  const normalized = sanitizeFilename(params.filename || "");
  if (!normalized) {
    return new Response("Unsupported image file.", { status: 400 });
  }

  // Keep ticket image for the dedicated ticket command.
  if (normalized.filename.toLowerCase() === "ticket.png") {
    return new Response("Not found.", { status: 404 });
  }

  for (const root of getMemoryRoots()) {
    const absolutePath = path.join(root, normalized.filename);
    try {
      const bytes = await fs.readFile(absolutePath);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": CONTENT_TYPES[normalized.extension],
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch {
      // Continue searching other roots.
    }
  }

  return new Response("Not found.", { status: 404 });
}

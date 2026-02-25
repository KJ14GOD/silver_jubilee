import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

function getMemoryRoots() {
  return [
    path.join(process.cwd(), "images", "memories"),
    path.join(process.cwd(), "images"),
  ];
}

function isImageFile(filename) {
  const extension = path.extname(filename).toLowerCase();
  return IMAGE_EXTENSIONS.has(extension);
}

export async function GET() {
  const files = [];
  const seen = new Set();

  for (const root of getMemoryRoots()) {
    let entries;
    try {
      entries = await fs.readdir(root, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isFile()) {
        continue;
      }

      const name = entry.name;
      if (!isImageFile(name)) {
        continue;
      }

      // Keep ticket image for the dedicated ticket command.
      if (root.endsWith(`${path.sep}images`) && name.toLowerCase() === "ticket.png") {
        continue;
      }

      if (!seen.has(name)) {
        seen.add(name);
        files.push(name);
      }
    }
  }

  files.sort((a, b) => a.localeCompare(b));
  return NextResponse.json({ files });
}

// Build PNG icons from SVG sources using sharp.
//
// Outputs:
//   public/icons/icon-192.png            (manifest)
//   public/icons/icon-512.png            (manifest)
//   public/icons/icon-maskable-512.png   (manifest, purpose=maskable)
//   public/apple-touch-icon.png          (180x180, iOS Add-to-Home)
//   public/favicon.png                   (32x32, browser tab)

import sharp from 'sharp';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const ICONS = path.join(ROOT, 'public', 'icons');

async function build() {
  await mkdir(ICONS, { recursive: true });

  const standard = await readFile(path.join(ICONS, 'icon.svg'));
  const maskable = await readFile(path.join(ICONS, 'icon-maskable.svg'));

  const tasks = [
    [standard, 192, path.join(ICONS, 'icon-192.png')],
    [standard, 512, path.join(ICONS, 'icon-512.png')],
    [maskable, 512, path.join(ICONS, 'icon-maskable-512.png')],
    [standard, 180, path.join(ROOT, 'public', 'apple-touch-icon.png')],
    [standard, 32, path.join(ROOT, 'public', 'favicon.png')]
  ];

  for (const [src, size, dest] of tasks) {
    await sharp(src, { density: 384 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(dest);
    console.log('✓', path.relative(ROOT, dest), `(${size}x${size})`);
  }
}

build().catch((e) => {
  console.error(e);
  process.exit(1);
});

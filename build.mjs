import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'studio.css', 'studio.js']) {
  await copyFile(file, 'dist/' + file);
}
console.log('Sitio estático preparado en dist.');

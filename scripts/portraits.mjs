// Run "node scripts/portraits.mjs" after changing the models or their coats.
// Bake the actual animated heads into one atlas, so the HUD needs no WebGL context.
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server = await createServer({
  server: { host: '127.0.0.1', port: 4329, hmr: false },
  plugins: [
    {
      name: 'portrait-camera',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replace('</head>', `<script type="module">import * as T from 'three';window.art=T;</script></head>`)
      }
    }
  ]
});
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 288 } });
  page.on('pageerror', console.error);
  await page.goto(server.resolvedUrls.local[0] + '?classic=1&test=1');
  await page.waitForFunction(() => window.art && window.__silly?.runtime?.props.size > 50 && window.__silly.step, null, {
    timeout: 60000
  });
  const data = await page.evaluate(async () => {
    const T = window.art,
      s = window.__silly;
    const { SPECIES } = await import('/src/game/config.ts');
    const { COAT_COUNT } = await import('/src/game/coats.ts');
    const w = 104;
    const sheet = document.createElement('canvas');
    sheet.width = w * SPECIES.length;
    sheet.height = w * COAT_COUNT;
    const ctx = sheet.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const stage = new T.Scene();
    const sun = new T.DirectionalLight('#fff4dc', 2.15);
    sun.position.set(1, 2, 1.8);
    stage.add(sun, new T.HemisphereLight('#e8f6ff', '#ffddcf', 1.85));
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 3;
    const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
    gl.setSize(2 * w, 2 * w);
    const game = s.useGame.getState();
    game.start('kb1', false, 0);
    await s.step(75, false);
    for (const [col, kind] of SPECIES.entries()) {
      game.setSpecies(0, kind);
      for (let row = 0; row < COAT_COUNT; row++) {
        game.setCoat(0, row);
        await s.step(2, false);
        const head = s.scene.getObjectByName('avatar-0').getObjectByName('portrait').clone();
        head.position.set(0, 0, 0);
        head.rotation.set(0.075, -0.12, -0.055);
        const box = new T.Box3().setFromObject(head, true);
        const dim = box.getSize(new T.Vector3());
        head.position.sub(box.getCenter(new T.Vector3()));
        camera.zoom = 1.94 / Math.max(dim.x, dim.y);
        camera.updateProjectionMatrix();
        stage.add(head);
        gl.render(stage, camera);
        ctx.drawImage(gl.domElement, col * w, row * w, w, w);
        stage.remove(head);
      }
    }
    return sheet.toDataURL('image/webp', 0.94).split(',')[1];
  });
  await writeFile('src/ui/faces.webp', Buffer.from(data, 'base64'));
} finally {
  await browser.close();
  await server.close();
}

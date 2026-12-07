// shoot.mjs — take the game's own screenshots with headless Chrome.
// It loads each staged moment from shots.json, waits for window.__shotReady, and writes a PNG
// into screenshots/. Run: node shoot.mjs [baseUrl]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.argv[2] ?? 'http://127.0.0.1:8137';
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const chrome = process.env.CHROME_BIN
  ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;

mkdirSync(join(here, 'screenshots'), { recursive: true });

for (const s of shots) {
  const url = `${base}/index.html${s.query}`;
  const out = join(here, 'screenshots', s.name);
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-sandbox',
    '--force-device-scale-factor=1',
    '--window-size=1280,720',
    '--virtual-time-budget=4000',
    `--screenshot=${out}`,
    url,
  ], { stdio: 'inherit' });
  console.log('wrote', out);
}

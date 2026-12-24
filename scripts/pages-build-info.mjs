import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
export const PAGES_BASE = '/bubble-tea-orbit/';
const DEV_REF = 'refs/heads/dev/BT-001-prototype';
const REPOSITORY = 'SyzDesignLab/bubble-tea-orbit';
export function pagesInfo(env) {
  const sha = env.GITHUB_SHA;
  const runId = env.GITHUB_RUN_ID;
  if (!/^[a-f0-9]{40}$/.test(sha ?? '') || !/^[0-9]+$/.test(runId ?? '') || env.GITHUB_REF !== DEV_REF || env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_EVENT_NAME !== 'push') throw new Error('Refusing to stamp unverified Pages deployment identity');
  return { sha, runId, ref: DEV_REF, repository: REPOSITORY, base: PAGES_BASE };
}
export function pagesAssetPaths(html) {
  const paths = Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g), m => m[1]);
  if (!paths.some(p => p.endsWith('.js')) || !paths.some(p => p.endsWith('.css')) || paths.some(p => !p.startsWith(PAGES_BASE + 'assets/') || !/^\/bubble-tea-orbit\/assets\/[a-zA-Z0-9_.-]+$/.test(p))) throw new Error('Pages entry must use existing local assets under the project path');
  return paths.map(p => p.slice(PAGES_BASE.length));
}
export function stampPages(dist, env) {
  const info = pagesInfo(env);
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  for (const path of pagesAssetPaths(html)) if (!existsSync(join(dist, path))) throw new Error('Missing Pages asset: ' + path);
  rmSync(join(dist, 'README.md'), { force: true });
  writeFileSync(join(dist, 'build-info.json'), JSON.stringify(info, null, 2) + '\n');
  return info;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) console.log(stampPages(resolve('dist'), process.env));

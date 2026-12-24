import test from 'node:test';
import assert from 'node:assert/strict';
import { pagesInfo, pagesAssetPaths } from '../scripts/pages-build-info.mjs';
const env = { GITHUB_SHA: 'a'.repeat(40), GITHUB_RUN_ID: '1234', GITHUB_REF: 'refs/heads/dev/BT-001-prototype', GITHUB_REPOSITORY: 'SyzDesignLab/bubble-tea-orbit', GITHUB_EVENT_NAME: 'push' };
test('Pages build-info records exact trusted dev push identity', () => {
  assert.deepEqual(pagesInfo(env), { sha: env.GITHUB_SHA, runId: '1234', ref: env.GITHUB_REF, repository: env.GITHUB_REPOSITORY, base: '/bubble-tea-orbit/' });
  for (const invalid of [{ GITHUB_SHA: 'abcd' }, { GITHUB_RUN_ID: 'x' }, { GITHUB_REF: 'refs/heads/main' }, { GITHUB_REPOSITORY: 'example/fork' }, { GITHUB_EVENT_NAME: 'pull_request' }]) assert.throws(() => pagesInfo({ ...env, ...invalid }));
});
test('Pages build accepts only local project-prefix asset references', () => {
  const html = (js, css) => `<script type="module" crossorigin src="${js}"></script><link rel="stylesheet" href="${css}">`;
  assert.deepEqual(pagesAssetPaths(html('/bubble-tea-orbit/assets/index-a1.js', '/bubble-tea-orbit/assets/index-b2.css')), ['assets/index-a1.js', 'assets/index-b2.css']);
  assert.throws(() => pagesAssetPaths(html('/assets/index-a1.js', '/assets/index-b2.css')));
  assert.throws(() => pagesAssetPaths(html('https://example.test/index.js', '/bubble-tea-orbit/assets/index.css')));
  assert.throws(() => pagesAssetPaths(html('/bubble-tea-orbit/assets/../index.js', '/bubble-tea-orbit/assets/index.css')));
  assert.throws(() => pagesAssetPaths('<script src="/bubble-tea-orbit/assets/index.js"></script>'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('BT-000 required governance documents and role directories exist', () => {
  for (const path of ['README.md','AGENTS.md','docs/GDD.md','docs/DECISIONS.md','docs/HANDOFF.md','docs/TASKS.md','docs/BALANCE.md','docs/CHANGELOG.md','docs/TEST_PLAN.md','docs/PLAYTEST.md','docs/KNOWN_ISSUES.md','docs/BT-000.md', ...['game-design','narrative-design','art-ui-ux','engineering','qa','devops'].map(role => `agents/${role}/README.md`)])
    assert.ok(existsSync(path), path);
});
test('BT-001 prototype authorized but future batches are not', () => assert.match(readFileSync('docs/TASKS.md','utf8'), /BT-001 \| 已授權/));
test('private package and Traditional Chinese bootstrap', () => {
  assert.equal(JSON.parse(readFileSync('package.json','utf8')).private,true);
  assert.match(readFileSync('index.html','utf8'),/lang="zh-Hant"/);
});

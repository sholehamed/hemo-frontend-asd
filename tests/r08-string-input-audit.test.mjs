import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../src/app/', import.meta.url));
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const scopes = ['features','Projects','Shared/pages','Shared/SelectModal','Shared/layout','Shared/base','Shared/tree-base','shared/components'];
const files = scopes.flatMap(scope => walk(join(root,scope))).filter(path => /\.(html|ts)$/.test(path) && !/\.spec\.ts$/.test(path));
const legacyLogin = join(root,'features/login/login.component.ts');
test('R08 text inputs use the shared control throughout the active page and layout sources', () => {
  const unexpected = [];
  for (const path of files) {
    if (path === legacyLogin) continue; // Alternate, non-bootstrapped router; reactive login and CAPTCHA contract retained.
    const source = readFileSync(path,'utf8').replace(/<!--[\s\S]*?-->/g,'');
    for (const match of source.matchAll(/<input\b[^>]*>/gi)) {
      if (/\btype\s*=\s*["'](?:number|time|checkbox|radio|file|hidden|date|password|submit|button)["']/i.test(match[0])) continue;
      unexpected.push(path.slice(root.length)+': '+match[0]);
    }
  }
  assert.deepEqual(unexpected,[]);
});
test('menu and tree filters keep uncapped immediate change handlers', () => {
  const menu = readFileSync(join(root,'Shared/layout/component/app.menu.ts'),'utf8');
  const tree = readFileSync(join(root,'Shared/tree-base/tree-base.component.html'),'utf8');
  assert.match(menu, /<app-input-string[^>]*\[maxlength\]="null"[^>]*\(DataValueChange\)="searchQuery=\$event; onSearchChange\(\)"/);
  assert.match(tree, /<app-input-string[^>]*\[maxlength\]="null"[^>]*\(DataValueChange\)="onGlobalSearch\(\$event,col.FilterTypeBy\)"/);
});

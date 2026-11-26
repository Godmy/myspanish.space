import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve, relative, dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { parse } from 'svelte/compiler';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const lib = join(project, 'src/lib');
const domains = ['analytics', 'localization', 'landing', 'bots', 'school', 'board'];
const legacy = new Set(['board/protocol.ts', 'board/board-client.svelte.ts']);
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
 entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
const errors = [];
let checked = 0;
for (const domain of domains) {
 for (const file of walk(join(lib, domain))) {
  const address = relative(lib, file).replaceAll('\\', '/');
  if (legacy.has(address) || !/\.(ts|svelte)$/.test(file)) continue;
  checked++;
  const source = readFileSync(file, 'utf8');
  const report = message => errors.push(`${address}: ${message}`);
  let script = source;
  if (file.endsWith('.svelte')) {
   try { parse(source, { modern: true }); } catch (error) { report(error.message); }
   script = source.match(/<script lang="ts">([\s\S]*?)<\/script>/)?.[1] ?? '';
  }
  const tree = ts.createSourceFile(file + '.ts', script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  for (const diagnostic of tree.parseDiagnostics) report(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  for (const item of tree.statements) {
   if (!ts.isImportDeclaration(item)) continue;
   const specifier = item.moduleSpecifier.text;
   if (specifier.startsWith('$lib/server')) report('browser domain imports server code');
   if (specifier.startsWith('.')) report(`relative import inside a domain: ${specifier}`);
   if (specifier.startsWith('$lib/')) {
    const target = join(lib, specifier.slice(5));
    if (![target, target + '.ts', target + '.svelte.ts', join(target, 'index.ts')].some(existsSync)) report(`unresolved import: ${specifier}`);
   }
  }
  if (file.endsWith('index.svelte')) {
   const parts = address.split('/');
   if (parts.length !== 5 || parts[1] !== 'component') report('expected domain/component/joint/family/index.svelte');
   if (!existsSync(join(lib, parts[0], 'interface/recipe', parts[3], 'index.ts'))) report('missing component recipe');
   if (!existsSync(join(dirname(file), 'index.story.ts'))) report('missing story contract');
  }
  if (file.endsWith('.story.ts') || file.endsWith('.story.svelte') || file.endsWith('.svelte')) continue;
  const entities = tree.statements.filter(item =>
   item.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword));
  if (entities.length !== 1) report(`expected one exported entity, found ${entities.length}`);
  if (address.includes('/function/') && address.endsWith('/index.ts') && !entities.every(ts.isFunctionDeclaration)) report('function cluster must export a function');
 }
}
if (existsSync(join(lib, 'components')) && walk(join(lib, 'components')).length) errors.push('old src/lib/components still contains files');
if (errors.length) {
 console.error(errors.join('\n'));
 process.exitCode = 1;
} else {
 console.log(`Architecture: ${checked} files checked; recipes, stories, client/server boundaries and local imports passed.`);
 console.log('Scope: migrated browser domains. Legacy board transport/protocol and src/lib/server are listed separately in src/lib/README.md.');
}

// Cada regla de RNF-24 se prueba con un ejemplo que la incumple y con uno correcto.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const app = 'projects/erp-admin/src/app';
const eslint = new ESLint({ cwd: raiz });

async function reglasDeEslint(archivo, codigo) {
  const resultados = await eslint.lintText(codigo, { filePath: join(raiz, archivo) });
  return resultados.flatMap((r) => r.messages).map((m) => m.ruleId ?? m.message);
}

async function reglasDeStylelint(archivo, codigo) {
  const { results } = await stylelint.lint({
    code: codigo,
    codeFilename: join(raiz, archivo),
    cwd: raiz,
  });
  return results.flatMap((r) => r.warnings).map((w) => w.rule);
}

const importar = (origen, nombre = 'x') =>
  `import { ${nombre} } from '${origen}';\n\nexport const y = ${nombre};\n`;
const IMPORTS = 'no-restricted-imports';
const SINTAXIS = 'no-restricted-syntax';
const TEXTOS = 'techstore/sin-textos';

const casosTs = [
  // Límites por función (docs/02 §9)
  [
    'pages/ no usa api-client',
    `${app}/ventas/pages/a.page.ts`,
    importar('@techstore/api-client'),
    IMPORTS,
  ],
  ['ui/ no usa api-client', `${app}/ventas/ui/a.ts`, importar('@techstore/api-client'), IMPORTS],
  [
    'la ruta no llega a api-client por carpetas',
    `${app}/ventas/pages/a.ts`,
    importar('../../../../../../libs/api-client/src'),
    IMPORTS,
  ],
  ['data/ sí usa api-client', `${app}/ventas/data/a.ts`, importar('@techstore/api-client'), null],
  ['ui/ no importa data/', `${app}/ventas/ui/a.ts`, importar('../data/ventas.store'), IMPORTS],
  [
    'ui/ anidado no importa data/',
    `${app}/ventas/ui/tabla/a.ts`,
    importar('../../data/ventas.store'),
    IMPORTS,
  ],
  ['ui/ no importa pages/', `${app}/ventas/ui/a.ts`, importar('../pages/a.page'), IMPORTS],
  [
    'ui/ no inyecta con inject()',
    `${app}/ventas/ui/a.ts`,
    importar('@angular/core', 'inject'),
    IMPORTS,
  ],
  [
    'ui/ no inyecta por constructor',
    `${app}/ventas/ui/a.ts`,
    `import { Component } from '@angular/core';\n\n@Component({ selector: 'erp-a', template: '' })\nexport class A {\n  constructor(readonly b: Date) {}\n}\n`,
    SINTAXIS,
  ],
  [
    'pages/ sí importa data/',
    `${app}/ventas/pages/a.page.ts`,
    importar('../data/ventas.store'),
    null,
  ],
  ['pages/ sí importa ui/', `${app}/ventas/pages/a.page.ts`, importar('../ui/tabla'), null],
  [
    'una función no importa otra',
    `${app}/ventas/pages/a.page.ts`,
    importar('../../caja/ui/b'),
    IMPORTS,
  ],
  [
    'una función no importa otra desde sus rutas',
    `${app}/ventas/ventas.routes.ts`,
    importar('../caja/ui/b'),
    IMPORTS,
  ],
  [
    'una función no importa otra desde una subcarpeta',
    `${app}/ventas/data/sub/a.ts`,
    importar('../../../caja/data/b'),
    IMPORTS,
  ],
  [
    'una función no reexporta otra',
    `${app}/ventas/data/a.ts`,
    `export * from '../../caja/data/b';\n`,
    IMPORTS,
  ],
  [
    'una función no importa otra de forma diferida',
    `${app}/ventas/ventas.routes.ts`,
    `export const r = () => import('../caja/pages/b.page');\n`,
    SINTAXIS,
  ],
  [
    'las rutas sí cargan sus páginas de forma diferida',
    `${app}/ventas/ventas.routes.ts`,
    `export const r = () => import('./pages/a.page');\n`,
    null,
  ],
  // Kit y HTTP
  [
    'la app no usa Material',
    `${app}/ventas/pages/a.page.ts`,
    importar('@angular/material/button', 'MatButton'),
    IMPORTS,
  ],
  ['la app no usa CDK', `${app}/app.ts`, importar('@angular/cdk/a11y'), IMPORTS],
  [
    'la app no carga Material de forma diferida',
    `${app}/app.routes.ts`,
    `export const r = () => import('@angular/material/button');\n`,
    SINTAXIS,
  ],
  [
    'auth no usa Material',
    'libs/auth/src/a.ts',
    importar('@angular/material/button', 'MatButton'),
    IMPORTS,
  ],
  [
    'ui compartida tampoco usa Material',
    'libs/ui/src/a.ts',
    importar('@angular/material/button', 'MatButton'),
    IMPORTS,
  ],
  ['ui compartida sí usa CDK', 'libs/ui/src/a.ts', importar('@angular/cdk/a11y'), null],
  [
    'ui compartida no usa api-client',
    'libs/ui/src/a.ts',
    importar('@techstore/api-client'),
    IMPORTS,
  ],
  [
    'data/ no usa HttpClient a mano',
    `${app}/ventas/data/a.ts`,
    importar('@angular/common/http', 'HttpClient'),
    IMPORTS,
  ],
  // Calidad
  [
    'complejidad mayor de 10',
    `${app}/ventas/data/a.ts`,
    `export function f(n: number): number {\n${Array.from({ length: 10 }, (_, i) => `  if (n === ${i}) return ${i + 1};`).join('\n')}\n  return 0;\n}\n`,
    'complexity',
  ],
  [
    'complejidad de 10',
    `${app}/ventas/data/a.ts`,
    `export function f(n: number): number {\n${Array.from({ length: 9 }, (_, i) => `  if (n === ${i}) return ${i + 1};`).join('\n')}\n  return 0;\n}\n`,
    null,
  ],
  [
    'color escrito en TypeScript',
    `${app}/ventas/ui/a.ts`,
    `export const c = '#1E4D3B';\n`,
    SINTAXIS,
  ],
  [
    'estilos dentro del componente',
    `${app}/ventas/ui/a.ts`,
    `import { Component } from '@angular/core';\n\n@Component({ selector: 'erp-a', template: '', styles: 'p { color: red }' })\nexport class A {}\n`,
    SINTAXIS,
  ],
  // Textos
  [
    'frase escrita en TypeScript',
    `${app}/ventas/data/a.ts`,
    `export const t = 'Venta confirmada';\n`,
    TEXTOS,
  ],
  [
    'frase en una plantilla de cadena',
    `${app}/ventas/data/a.ts`,
    'export const t = (n: string) => `Hola otra vez ${n}`;\n',
    TEXTOS,
  ],
  [
    'título de ruta escrito a mano',
    `${app}/ventas/ventas.routes.ts`,
    `export const r = [{ path: '', title: 'Ventas' }];\n`,
    TEXTOS,
  ],
  [
    'texto en la plantilla del componente',
    `${app}/ventas/ui/a.ts`,
    `import { Component } from '@angular/core';\n\n@Component({ selector: 'erp-a', template: '<p>Hola</p>' })\nexport class A {}\n`,
    TEXTOS,
  ],
  [
    'mensaje técnico de un Error',
    `${app}/ventas/data/a.ts`,
    `export function f(): never {\n  throw new Error('Falta el proveedor');\n}\n`,
    null,
  ],
];

const casosHtml = [
  ['texto suelto', '<p>Guardar</p>\n', TEXTOS],
  ['texto junto a un dato', '<p>Hola {{ nombre() }}</p>\n', TEXTOS],
  ['texto dentro de una expresión', "<p>{{ listo() ? 'Listo' : textos.espera }}</p>\n", TEXTOS],
  [
    'atributo que lee la persona',
    '<button type="button" aria-label="Cerrar">{{ x }}</button>\n',
    TEXTOS,
  ],
  ['etiqueta de un componente', '<ts-error-state retryLabel="Reintentar" />\n', TEXTOS],
  ['atributo enlazado con un texto', '<img [alt]="\'Foto\'" src="a.png" />\n', TEXTOS],
  ['texto dentro de @if', '@if (x()) {\n  <p>Vacío</p>\n}\n', TEXTOS],
  [
    'textos del archivo de traducción',
    '<p class="nota" [title]="textos.ayuda">{{ textos.nota }}: {{ n() }}</p>\n',
    null,
  ],
  [
    'comparar con un código no es un texto',
    "@if (estado() === 'VACIO') {\n  <p>{{ textos.vacio }}</p>\n}\n",
    null,
  ],
  [
    'estilo en línea',
    '<p style="color: red">{{ x }}</p>\n',
    '@angular-eslint/template/no-inline-styles',
  ],
  ['color en un dibujo', '<svg><path fill="#1E4D3B" /></svg>\n', SINTAXIS],
  [
    'complejidad de la plantilla',
    `${Array.from({ length: 11 }, (_, i) => `@if (a${i}()) {\n  <p>{{ x }}</p>\n}`).join('\n')}\n`,
    '@angular-eslint/template/cyclomatic-complexity',
  ],
];

const pantalla = `${app}/ventas/ui/a.scss`;
const casosScss = [
  ['color hexadecimal', pantalla, 'p {\n  color: #1e4d3b;\n}\n', 'color-no-hex'],
  ['color con nombre', pantalla, 'p {\n  color: red;\n}\n', 'color-named'],
  ['color con función', pantalla, 'p {\n  color: rgb(0 0 0);\n}\n', 'function-disallowed-list'],
  [
    'fuente literal',
    pantalla,
    'p {\n  font-family: Arial, sans-serif;\n}\n',
    'declaration-property-value-allowed-list',
  ],
  [
    'tamaño de letra literal',
    pantalla,
    'p {\n  font-size: 14px;\n}\n',
    'declaration-property-value-disallowed-list',
  ],
  [
    'peso de letra literal',
    pantalla,
    'p {\n  font-weight: 700;\n}\n',
    'declaration-property-value-allowed-list',
  ],
  [
    'espaciado literal',
    pantalla,
    'p {\n  padding: var(--espacio-2) 8px;\n}\n',
    'declaration-property-value-disallowed-list',
  ],
  [
    'espaciado con variable de Sass',
    pantalla,
    '$e: 8px;\n\np {\n  margin: $e;\n}\n',
    'declaration-property-value-disallowed-list',
  ],
  [
    'radio literal',
    pantalla,
    'p {\n  border-radius: 28px;\n}\n',
    'declaration-property-value-disallowed-list',
  ],
  [
    'token nuevo fuera de la librería',
    pantalla,
    'p {\n  --mio: 8px;\n}\n',
    'property-disallowed-list',
  ],
  [
    'Material en los estilos de la app',
    pantalla,
    "@use '@angular/material' as mat;\n",
    'techstore/sin-material',
  ],
  [
    'solo tokens',
    pantalla,
    'p {\n  margin: 0 auto;\n  padding: var(--espacio-2);\n  color: var(--tinta);\n  font-family: var(--fuente-texto);\n  border: 1px solid var(--linea);\n}\n',
    null,
  ],
  [
    'la librería ui tampoco usa Material',
    'libs/ui/src/a.scss',
    "@use '@angular/material' as mat;\n",
    'techstore/sin-material',
  ],
  ['la librería ui sí usa CDK', 'libs/ui/src/a.scss', "@use '@angular/cdk' as cdk;\n", null],
  [
    'la librería ui tampoco escribe colores',
    'libs/ui/src/a.scss',
    'p {\n  color: #1e4d3b;\n}\n',
    'color-no-hex',
  ],
  [
    'los tokens sí definen valores',
    'libs/ui/src/tokens/_colores.scss',
    ':root {\n  --mascara: #1e4d3b;\n  --espacio-2: 8px;\n}\n',
    null,
  ],
];

function comprobar(reglas, esperada) {
  if (esperada) assert.ok(reglas.includes(esperada), `esperaba ${esperada}, llegó: ${reglas}`);
  else assert.deepEqual(reglas, []);
}

describe('TypeScript', () => {
  for (const [nombre, archivo, codigo, esperada] of casosTs) {
    test(nombre, async () => comprobar(await reglasDeEslint(archivo, codigo), esperada));
  }
});

describe('plantillas', () => {
  for (const [nombre, codigo, esperada] of casosHtml) {
    test(nombre, async () =>
      comprobar(await reglasDeEslint(`${app}/ventas/ui/a.html`, codigo), esperada),
    );
  }
});

describe('estilos', () => {
  for (const [nombre, archivo, codigo, esperada] of casosScss) {
    test(nombre, async () => comprobar(await reglasDeStylelint(archivo, codigo), esperada));
  }
});

describe('duplicación', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'techstore-duplicacion-'));
  after(() => rmSync(carpeta, { recursive: true }));

  function medir() {
    const jscpd = join(raiz, 'node_modules/jscpd/run-jscpd.js');
    const config = join(raiz, '.jscpd.json');
    return spawnSync(process.execPath, [jscpd, '--config', config, carpeta], { encoding: 'utf8' });
  }
  const bloque = (nombre) =>
    `export function ${nombre}(a: number[]): number {\n${Array.from({ length: 20 }, (_, i) => `  const v${i} = (a[${i}] ?? 0) * ${i + 2} + a.length;`).join('\n')}\n  return v0 + v19;\n}\n`;

  test('un archivo sin copias pasa', () => {
    writeFileSync(join(carpeta, 'a.ts'), bloque('uno'));
    const r = medir();
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });

  test('un bloque copiado falla', () => {
    writeFileSync(join(carpeta, 'b.ts'), bloque('uno'));
    const r = medir();
    assert.notEqual(r.status, 0, r.stdout + r.stderr);
  });
});

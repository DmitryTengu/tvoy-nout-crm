import test from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'

const extension = /\.[cm]?[jt]sx?$/i
const fold = path => path.normalize('NFC').toLowerCase()

// Ищем как одинаковые пути, так и разные расширения одного импорта без расширения.
function check(files, source) {
  const paths = new Map()
  const modules = new Map()
  function register(index, name, file) {
    const key = fold(name)
    const previous = index.get(key)
    assert.ok(!previous || previous === file, 'Конфликт путей: ' + previous + ' и ' + file)
    index.set(key, file)
  }
  for (const file of files) {
    register(paths, file, file)
    if (!extension.test(file)) continue
    const name = file.replace(extension, '')
    register(modules, name, file)
    if (name.endsWith('/index')) register(modules, posix.dirname(name), file)
  }
  for (const file of files.filter(path => extension.test(path))) {
    for (const { fileName } of ts.preProcessFile(source(file), true, true).importedFiles) {
      if (!fileName.startsWith('.')) continue
      const path = posix.join(posix.dirname(file), fileName)
      const target = paths.get(fold(path)) ?? modules.get(fold(path))
      const context = file + ' → ' + fileName
      assert.ok(target, 'Модуль не найден: ' + context)
      const stem = target.replace(extension, '')
      assert.ok([target, stem, stem.replace(/\/index$/, '')].includes(path), 'Проверьте регистр: ' + context)
    }
  }
}

test('Windows: пути и локальные импорты проекта однозначны и совпадают по регистру', () => {
  const files = globSync(['src/**/*', 'tests/**/*', '*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'], { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => posix.join(entry.parentPath.replaceAll('\\', '/'), entry.name))
  assert.ok(files.some(path => path.endsWith('src/main.tsx')))
  check(files, file => readFileSync(file, 'utf8'))
})

test('Проверка обнаруживает конфликт Editor.tsx и editor.ts, ошибку регистра и неверный импорт', () => {
  assert.throws(() => check(['Editor.tsx', 'editor.ts'], () => ''), /Конфликт/)
  assert.throws(() => check(['a.ts', 'A.ts'], () => ''), /Конфликт/)
  assert.throws(() => check(['a.ts'], () => "import './A'"), /регистр/)
  assert.throws(() => check(['a.ts'], () => "import './missing'"), /не найден/)
})

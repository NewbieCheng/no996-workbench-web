import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { evaluatePluginCompatibility, getDshRuntimeVersion } from '@deepseek-ai/dsh-app-boot'

const manifest = path => JSON.parse(readFileSync(new URL(`../../../${path}/package.json`, import.meta.url), 'utf8'))

test('workbench bundles accept DSH 0.4.x and 0.5.x without version exemptions', () => {
  for (const name of ['brand', 'business', 'knowledge', 'memory', 'sidebar', 'team-presets', 'views']) {
    const pkg = manifest(`plugins/workbench-${name}`)
    for (const version of ['0.3.0-rc.4', '0.4.0-alpha.1', '0.4.0-alpha.2', '0.4.2-rc.1', '0.4.9', '0.5.0-alpha.1', '0.5.3-beta.2', '0.5.99']) {
      assert.equal(evaluatePluginCompatibility(pkg, {}, version), undefined, `${name}: ${version}`)
    }
    for (const version of ['0.3.0-rc.3', '0.6.0-alpha.1', '0.6.0']) {
      assert.ok(evaluatePluginCompatibility(pkg, {}, version), `${name}: ${version}`)
    }
  }
})

test('official Web packages and preinstalled registry plugins agree with the installed Host', () => {
  const version = getDshRuntimeVersion()
  assert.equal(version, '0.4.0-alpha.2')
  const root = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'))
  for (const name of ['dsh', 'dsh-web-app', 'dsh-web-frontend']) {
    assert.equal(root.dependencies[`@deepseek-ai/${name}`], version, `package.json: ${name}`)
  }
  for (const name of ['dsh', 'dsh-web-app', 'dsh-web-frontend']) {
    assert.equal(manifest(`node_modules/@deepseek-ai/${name}`).version, version, name)
  }
  for (const name of ['dsh-codex-subscription', '@newbiecheng/dsh-no996-editor']) {
    assert.equal(evaluatePluginCompatibility(manifest(`node_modules/${name}`)), undefined, name)
  }
})

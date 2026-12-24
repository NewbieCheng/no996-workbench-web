/**
 * esbuild stub for the host-provided DSH UI primitives so pure-Node and
 * browser visual tests can bundle shared workbench-ui controls without the
 * real host runtime. Only the primitives consumed by shared/workbench-ui are
 * exported; nothing here touches DSH, models or storage.
 */
const iconNames = [
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconCloseOutlineRegular',
  'IconInfoOutlineRegular',
  'IconSearchOutlineRegular',
  'IconWarningOutlineRegular',
]

const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...iconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  'export function Tooltip(props) { return props.children }',
  'export function Switch(props) {',
  "  return h('button', { type: 'button', role: 'switch', 'aria-checked': Boolean(props.checked), 'aria-label': props.label, disabled: props.disabled })",
  '}',
  'export function Modal(props) {',
  '  if (!props.open) return null',
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')

export function visualUiStub() {
  return {
    name: 'visual-shared-ui-primitives',
    setup(buildApi) {
      buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
        path: 'primitives',
        namespace: 'visual-shared-ui',
      }))
      buildApi.onLoad({ filter: /.*/, namespace: 'visual-shared-ui' }, () => ({
        contents: primitivesSource,
        loader: 'js',
        resolveDir: process.cwd(),
      }))
    },
  }
}

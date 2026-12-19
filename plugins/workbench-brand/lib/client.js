window.__ModuleLoader__.load({ id: "@no996/workbench-brand", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/client/brand.css
var brand_default = "/* \u4E0D\u52A0\u73ED AI \u5DE5\u4F5C\u53F0\u54C1\u724C\u5C42 \u2014 scoped to plugin-owned selectors only.\n   Colors follow official --dsw-* aliases so light and dark themes stay legible.\n   Host variables and official class names are never redefined. */\n\n:where(.no996-wb, .no996-brand-name, .no996-brand-mark, .no996-sidebar-icon,\n  .no996-wb__composerBtn, .no996-brand-settings) {\n  --no996-accent: #C44812;\n  --no996-accent-bright: #E96228;\n  --no996-accent-hover: #A63A0D;\n  --no996-accent-ink: #FFFFFF;\n  --no996-accent-soft: color-mix(in srgb, #E96228 10%, transparent);\n  --no996-accent-line: color-mix(in srgb, #E96228 28%, transparent);\n  --no996-warm-glow: color-mix(in srgb, #E96228 13%, transparent);\n  --no996-surface: var(--dsw-alias-bg-layer-1);\n  --no996-surface-strong: var(--dsw-alias-bg-layer-2);\n  --no996-border: var(--dsw-alias-border-l1);\n  --no996-border-strong: var(--dsw-alias-border-l2);\n  --no996-ink: var(--dsw-alias-label-primary);\n  --no996-ink-soft: var(--dsw-alias-label-secondary);\n  --no996-ink-quiet: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));\n}\n\nbody[data-ds-dark-theme] :where(.no996-wb, .no996-brand-name, .no996-brand-mark, .no996-sidebar-icon,\n  .no996-wb__composerBtn, .no996-brand-settings) {\n  --no996-accent: #FF8A4C;\n  --no996-accent-hover: #FFA66E;\n  --no996-accent-ink: #1B130E;\n  --no996-accent-soft: color-mix(in srgb, #FF8A4C 13%, transparent);\n  --no996-accent-line: color-mix(in srgb, #FF8A4C 32%, transparent);\n  --no996-warm-glow: color-mix(in srgb, #FF8A4C 15%, transparent);\n}\n\n/* Sidebar brand pair */\n.no996-brand-mark {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  line-height: 0;\n}\n\n.no996-brand-name {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  height: 24px;\n  white-space: nowrap;\n  color: var(--no996-ink);\n}\n\n.no996-brand-name__word {\n  font-size: 17px;\n  font-weight: 700;\n  line-height: 24px;\n  letter-spacing: 0.02em;\n}\n\n.no996-brand-name__tag {\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: var(--no996-accent-soft);\n  color: var(--no996-accent);\n  font-size: 10px;\n  font-weight: 600;\n  line-height: 16px;\n  letter-spacing: 0.03em;\n}\n\n/* Composer shortcut (lives inside the native composer row) */\n.no996-wb__composerBtn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  padding: 0;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  cursor: pointer;\n  transition: background-color 140ms ease, transform 140ms ease;\n}\n\n.no996-wb__composerBtn:hover {\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n\n.no996-wb__composerBtn:active {\n  transform: scale(0.94);\n}\n\n.no996-wb__composerBtn:focus-visible,\n.no996-wb .no996-wb__btn:focus-visible,\n.no996-wb .no996-wb__card--action:focus-visible,\n.no996-brand-settings .no996-wb__btn:focus-visible {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #4176E6));\n  outline-offset: 2px;\n}\n\n/* Workbench main panel */\n.no996-wb {\n  box-sizing: border-box;\n  height: 100%;\n  overflow-x: hidden;\n  overflow-y: auto;\n  background: var(--dsw-alias-bg-base);\n  color: var(--no996-ink);\n  font-family: var(--dsw-font-family);\n}\n\n.no996-wb *,\n.no996-wb *::before,\n.no996-wb *::after,\n.no996-brand-settings *,\n.no996-brand-settings *::before,\n.no996-brand-settings *::after {\n  box-sizing: border-box;\n}\n\n.no996-wb__inner {\n  display: flex;\n  flex-direction: column;\n  gap: 22px;\n  width: 100%;\n  max-width: 1160px;\n  min-height: 100%;\n  margin: 0 auto;\n  padding: 28px clamp(20px, 3.4vw, 44px) 30px;\n}\n\n.no996-wb__header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 14px;\n}\n\n.no996-wb__identity {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n\n.no996-wb__identityText {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.no996-wb__eyebrow {\n  color: var(--no996-accent);\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 16px;\n  letter-spacing: 0.1em;\n}\n\n.no996-wb__title {\n  margin: 0;\n  color: var(--no996-ink);\n  font-size: 22px;\n  font-weight: 600;\n  line-height: 30px;\n  letter-spacing: -0.01em;\n}\n\n.no996-wb__hostBadge {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  flex: none;\n  padding: 5px 11px;\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: 999px;\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--no996-ink-soft);\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 18px;\n}\n\n.no996-wb__hostDot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: #2FA36B;\n  box-shadow: 0 0 0 3px color-mix(in srgb, #2FA36B 16%, transparent);\n}\n\n/* Hero: warm, calm, and honest about the empty state */\n.no996-wb__hero {\n  position: relative;\n  display: grid;\n  grid-template-columns: minmax(0, 1.08fr) minmax(300px, 0.92fr);\n  align-items: center;\n  gap: clamp(22px, 3.2vw, 44px);\n  overflow: hidden;\n  padding: clamp(22px, 3vw, 36px);\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: var(--dsw-radius-panel, 28px);\n  background:\n    radial-gradient(90% 80% at 100% 0%, var(--no996-warm-glow) 0%, transparent 62%),\n    linear-gradient(135deg, var(--dsw-alias-bg-layer-1) 0%, var(--dsw-alias-bg-layer-2) 100%);\n  box-shadow: var(--dsw-elevation-soft, 0 4px 16px rgba(0, 0, 0, 0.05));\n}\n\n.no996-wb__heroCopy {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  min-width: 0;\n}\n\n.no996-wb__kicker {\n  display: inline-flex;\n  align-items: center;\n  padding: 3px 9px;\n  border-radius: 999px;\n  background: var(--no996-accent-soft);\n  color: var(--no996-accent);\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 17px;\n  letter-spacing: 0.04em;\n}\n\n.no996-wb__heroTitle {\n  margin: 14px 0 0;\n  color: var(--no996-ink);\n  font-size: clamp(26px, 3vw, 36px);\n  font-weight: 600;\n  line-height: 1.24;\n  letter-spacing: -0.02em;\n}\n\n.no996-wb__lead {\n  max-width: 520px;\n  margin: 12px 0 0;\n  color: var(--no996-ink-soft);\n  font-size: 13.5px;\n  line-height: 22px;\n}\n\n.no996-wb__actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 10px;\n  margin-top: 20px;\n}\n\n.no996-wb__btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 7px;\n  height: 38px;\n  padding: 0 16px;\n  border: 0.5px solid transparent;\n  border-radius: var(--dsw-radius-md, 12px);\n  font-family: inherit;\n  font-size: 13px;\n  font-weight: 500;\n  line-height: 20px;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;\n}\n\n.no996-wb__btn--primary {\n  background: var(--no996-accent);\n  color: var(--no996-accent-ink);\n  box-shadow: 0 1px 2px rgba(27, 19, 14, 0.12);\n}\n\n.no996-wb__btn--primary:hover {\n  background: var(--no996-accent-hover);\n}\n\n.no996-wb__btn--ghost {\n  border-color: var(--no996-border-strong);\n  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);\n  color: var(--no996-ink);\n}\n\n.no996-wb__btn--ghost:hover {\n  border-color: var(--no996-accent-line);\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n\n.no996-wb__btn:active {\n  transform: translateY(1px);\n}\n\n.no996-wb__hint {\n  margin: 14px 0 0;\n  color: var(--no996-ink-quiet);\n  font-size: 11.5px;\n  line-height: 18px;\n}\n\n/* \u5E73\u9762\u6307\u6325 empty-state schematic */\n.no996-wb__board {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  min-width: 0;\n  padding: 16px;\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: var(--dsw-radius-xl, 20px);\n  background: color-mix(in srgb, var(--dsw-alias-bg-base) 68%, transparent);\n  backdrop-filter: blur(6px);\n}\n\n.no996-wb__boardTop {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 2px;\n}\n\n.no996-wb__boardLabel {\n  color: var(--no996-ink-soft);\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 16px;\n  letter-spacing: 0.04em;\n}\n\n.no996-wb__boardChip {\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--no996-accent-soft);\n  color: var(--no996-accent);\n  font-size: 10.5px;\n  font-weight: 500;\n  line-height: 17px;\n}\n\n.no996-wb__node {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n  padding: 11px 12px;\n  border: 0.5px solid var(--no996-accent-line);\n  border-radius: var(--dsw-radius-lg, 16px);\n  background: var(--no996-surface);\n  box-shadow: 0 2px 8px rgba(27, 19, 14, 0.04);\n}\n\n.no996-wb__nodeBadge {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  width: 32px;\n  height: 32px;\n  border-radius: 10px;\n  background: var(--no996-accent);\n  color: var(--no996-accent-ink);\n}\n\n.no996-wb__nodeText {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.no996-wb__nodeText strong {\n  color: var(--no996-ink);\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 19px;\n}\n\n.no996-wb__nodeText span {\n  overflow: hidden;\n  color: var(--no996-ink-quiet);\n  font-size: 11px;\n  line-height: 16px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.no996-wb__nodeKey {\n  flex: none;\n  margin-left: auto;\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: var(--no996-accent-soft);\n  color: var(--no996-accent);\n  font-size: 10px;\n  font-weight: 600;\n  line-height: 16px;\n}\n\n.no996-wb__connector {\n  display: flex;\n  justify-content: center;\n  height: 18px;\n}\n\n.no996-wb__connector span {\n  width: 0;\n  border-left: 1.5px dashed var(--no996-accent-line);\n}\n\n.no996-wb__emptyLane {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 12px;\n  border: 1px dashed var(--no996-border-strong);\n  border-radius: var(--dsw-radius-lg, 16px);\n  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 60%, transparent);\n}\n\n.no996-wb__emptyIcon {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  width: 30px;\n  height: 30px;\n  border: 0.5px dashed var(--no996-accent-line);\n  border-radius: 50%;\n  color: var(--no996-accent);\n}\n\n.no996-wb__emptyText {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.no996-wb__emptyText strong {\n  color: var(--no996-ink);\n  font-size: 12.5px;\n  font-weight: 500;\n  line-height: 18px;\n}\n\n.no996-wb__emptyText span {\n  color: var(--no996-ink-quiet);\n  font-size: 11px;\n  line-height: 16px;\n}\n\n.no996-wb__chips {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin-top: 2px;\n}\n\n.no996-wb__chips span {\n  padding: 2px 8px;\n  border: 0.5px solid var(--no996-border);\n  border-radius: 999px;\n  background: var(--no996-surface);\n  color: var(--no996-ink-soft);\n  font-size: 10.5px;\n  line-height: 17px;\n}\n\n/* Entry cards */\n.no996-wb__section {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.no996-wb__sectionHead {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 14px;\n}\n\n.no996-wb__sectionTitle {\n  margin: 0;\n  color: var(--no996-ink);\n  font-size: 15px;\n  font-weight: 600;\n  line-height: 22px;\n}\n\n.no996-wb__sectionLead {\n  margin: 2px 0 0;\n  color: var(--no996-ink-soft);\n  font-size: 12px;\n  line-height: 18px;\n}\n\n.no996-wb__tag {\n  flex: none;\n  margin-top: 2px;\n  padding: 2px 8px;\n  border: 0.5px solid var(--no996-accent-line);\n  border-radius: 999px;\n  color: var(--no996-accent);\n  font-size: 10.5px;\n  font-weight: 500;\n  line-height: 17px;\n}\n\n.no996-wb__cards {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 12px;\n}\n\n.no996-wb__card {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  min-width: 0;\n  padding: 16px;\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: var(--dsw-radius-xl, 20px);\n  background: var(--no996-surface);\n  color: var(--no996-ink);\n  font-family: inherit;\n  text-align: left;\n}\n\n.no996-wb__card--action {\n  cursor: pointer;\n  transition: border-color 150ms ease, background-color 150ms ease, transform 150ms ease, box-shadow 150ms ease;\n}\n\n.no996-wb__card--action:hover {\n  border-color: var(--no996-accent-line);\n  background: var(--dsw-alias-bg-layer-2);\n  box-shadow: var(--dsw-elevation-soft, 0 4px 16px rgba(0, 0, 0, 0.05));\n  transform: translateY(-1px);\n}\n\n.no996-wb__card--action:active {\n  transform: translateY(0);\n}\n\n.no996-wb__cardTop {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  width: 100%;\n  gap: 10px;\n  margin-bottom: 12px;\n}\n\n.no996-wb__cardIcon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 36px;\n  height: 36px;\n  border-radius: 11px;\n  background: var(--no996-accent-soft);\n  color: var(--no996-accent);\n}\n\n.no996-wb__pill {\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: color-mix(in srgb, #2FA36B 12%, transparent);\n  color: #237C53;\n  font-size: 10.5px;\n  font-weight: 500;\n  line-height: 17px;\n}\n\nbody[data-ds-dark-theme] .no996-wb__pill:not(.no996-wb__pill--quiet) {\n  color: #6FD3A4;\n}\n\n.no996-wb__pill--quiet {\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--no996-ink-soft);\n}\n\n.no996-wb__cardTitle {\n  margin: 0;\n  color: var(--no996-ink);\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 21px;\n}\n\n.no996-wb__cardText {\n  margin: 5px 0 0;\n  color: var(--no996-ink-soft);\n  font-size: 12px;\n  line-height: 19px;\n}\n\n.no996-wb__cardLink {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  margin-top: 12px;\n  color: var(--no996-accent);\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 18px;\n}\n\n.no996-wb__card--action:hover .no996-wb__cardLink svg {\n  transform: translateX(2px);\n}\n\n.no996-wb__cardLink svg {\n  transition: transform 140ms ease;\n}\n\n.no996-wb__kbdHint {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin-top: 12px;\n  color: var(--no996-ink-quiet);\n  font-size: 11.5px;\n  line-height: 18px;\n}\n\n.no996-wb__kbdHint kbd {\n  padding: 1px 6px;\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: 5px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--no996-ink-soft);\n  font-family: inherit;\n  font-size: 11px;\n  line-height: 16px;\n}\n\n.no996-wb__foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  margin-top: auto;\n  padding-top: 6px;\n  color: var(--no996-ink-quiet);\n  font-size: 11px;\n  line-height: 17px;\n}\n\n.no996-wb__footDot {\n  opacity: 0.6;\n}\n\n/* Additive settings section */\n.no996-brand-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  width: 100%;\n  min-width: 0;\n  padding: 8px 0;\n  color: var(--no996-ink);\n  font-family: var(--dsw-font-family);\n}\n\n.no996-brand-settings__title {\n  margin: 0;\n  color: var(--no996-ink);\n  font-size: 18px;\n  font-weight: 500;\n  line-height: 28px;\n}\n\n.no996-brand-settings__card {\n  display: flex;\n  align-items: flex-start;\n  gap: 14px;\n  min-width: 0;\n  padding: 16px;\n  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--no996-border-strong));\n  border-radius: var(--dsw-radius-xl, 20px);\n  background: var(--dsw-alias-settings-card-fill, var(--no996-surface));\n}\n\n.no996-brand-settings__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.no996-brand-settings__copy strong {\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 22px;\n}\n\n.no996-brand-settings__copy p {\n  margin: 0;\n  color: var(--no996-ink-soft);\n  font-size: 12.5px;\n  line-height: 20px;\n}\n\n.no996-brand-settings__grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n}\n\n.no996-brand-settings__token {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 12px;\n  border: 0.5px solid var(--no996-border-strong);\n  border-radius: var(--dsw-radius-lg, 16px);\n  background: var(--no996-surface);\n}\n\n.no996-brand-settings__token div {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.no996-brand-settings__token strong {\n  font-size: 12.5px;\n  font-weight: 500;\n  line-height: 19px;\n}\n\n.no996-brand-settings__token span {\n  color: var(--no996-ink-soft);\n  font-size: 11.5px;\n  line-height: 18px;\n}\n\n.no996-brand-settings code {\n  padding: 1px 4px;\n  border-radius: 4px;\n  background: var(--dsw-alias-bg-layer-2);\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  font-size: 11px;\n}\n\n.no996-brand-settings__swatch {\n  flex: none;\n  width: 28px;\n  height: 28px;\n  border-radius: 9px;\n}\n\n.no996-brand-settings__swatch--orange {\n  background: linear-gradient(135deg, #E96228, #C44812);\n}\n\n.no996-brand-settings__swatch--radius {\n  border: 1.5px solid var(--no996-accent);\n  border-radius: 14px;\n  background: var(--no996-accent-soft);\n}\n\n.no996-brand-settings__actions {\n  display: flex;\n  justify-content: flex-start;\n}\n\n@media (max-width: 1020px) {\n  .no996-wb__hero {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 900px) {\n  .no996-wb__cards {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 680px) {\n  .no996-wb__inner {\n    gap: 18px;\n    padding: 20px 16px 24px;\n  }\n  .no996-wb__hostBadge {\n    font-size: 11px;\n  }\n  .no996-wb__hero {\n    padding: 20px 16px;\n    border-radius: var(--dsw-radius-xl, 20px);\n  }\n  .no996-brand-settings__grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n  .no996-wb__foot {\n    display: none;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .no996-wb *,\n  .no996-wb *::before,\n  .no996-wb *::after,\n  .no996-wb__composerBtn {\n    transition: none !important;\n  }\n  .no996-wb__card--action:hover {\n    transform: none;\n  }\n}\n";

// src/client/brand-mark.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function BrandMark({ size = 24 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      className: "no996-brand-mark",
      "data-no996-brand-mark": "",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "0.75", y: "0.75", width: "22.5", height: "22.5", rx: "7.1", fill: "#E96228" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5.4 14.35a6.6 6.6 0 0 1 13.2 0", stroke: "#FFF8F2", strokeWidth: "2.15", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.6 17.45h14.8", stroke: "#FFF8F2", strokeWidth: "2.15", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12", cy: "7.55", r: "1.15", fill: "#FFF8F2" })
      ]
    }
  );
}
function PanelIcon({ size = 18, active = false }) {
  const ink = active ? "var(--no996-accent-ink)" : "var(--no996-accent)";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      className: "no996-sidebar-icon",
      "data-no996-sidebar-icon": "",
      width: size,
      height: size,
      viewBox: "0 0 20 20",
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true",
      focusable: "false",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "rect",
          {
            x: "1.2",
            y: "1.2",
            width: "17.6",
            height: "17.6",
            rx: "5.4",
            fill: active ? "var(--no996-accent)" : "var(--no996-accent-soft)"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.7 11.5a5.3 5.3 0 0 1 10.6 0", stroke: ink, strokeWidth: "1.75", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.2 14.2h11.6", stroke: ink, strokeWidth: "1.75", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "10", cy: "5.35", r: "0.95", fill: ink })
      ]
    }
  );
}
function SparkIcon({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "path",
    {
      d: "M10 2.6 11.75 7.5 16.8 9.3 11.75 11.1 10 16 8.25 11.1 3.2 9.3 8.25 7.5 10 2.6Z",
      stroke: "currentColor",
      strokeWidth: "1.45",
      strokeLinejoin: "round"
    }
  ) });
}
function PlusIcon({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10 4.5v11M4.5 10h11", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) });
}
function ChatIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "path",
      {
        d: "M4.2 5.2c0-.9.7-1.6 1.6-1.6h8.4c.9 0 1.6.7 1.6 1.6v6.3c0 .9-.7 1.6-1.6 1.6H9.1l-3.4 2.6c-.4.3-.9 0-.9-.4V5.2Z",
        stroke: "currentColor",
        strokeWidth: "1.45",
        strokeLinejoin: "round"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7 8.2h6M7 10.9h3.7", stroke: "currentColor", strokeWidth: "1.45", strokeLinecap: "round" })
  ] });
}
function PuzzleIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "path",
    {
      d: "M8.5 3.1a1.7 1.7 0 0 1 3.4 0c0 .5-.2.8-.4 1.1h3.2c.5 0 .9.4.9.9v3.1c.3-.2.7-.4 1.2-.4a1.7 1.7 0 0 1 0 3.4c-.5 0-.9-.2-1.2-.4v3.3c0 .5-.4.9-.9.9h-3.3c.2.3.4.7.4 1.2a1.7 1.7 0 0 1-3.4 0c0-.5.2-.9.4-1.2H5.7a.9.9 0 0 1-.9-.9v-3.3c-.3.2-.7.4-1.2.4a1.7 1.7 0 0 1 0-3.4c.5 0 .9.2 1.2.4V5.1c0-.5.4-.9.9-.9h3.2c-.2-.3-.4-.6-.4-1.1Z",
      stroke: "currentColor",
      strokeWidth: "1.4",
      strokeLinejoin: "round"
    }
  ) });
}
function SlidersIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 6.2h12M4 13.8h12", stroke: "currentColor", strokeWidth: "1.45", strokeLinecap: "round" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "7.6", cy: "6.2", r: "2", fill: "var(--no996-surface, transparent)", stroke: "currentColor", strokeWidth: "1.45" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12.8", cy: "13.8", r: "2", fill: "var(--no996-surface, transparent)", stroke: "currentColor", strokeWidth: "1.45" })
  ] });
}
function ArrowIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 8h9.4M8.8 4.2 12.6 8l-3.8 3.8", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) });
}

// src/client/tokens.ts
var PANEL_ID = "no996.workbench";
var BRAND_TITLE = "\u4E0D\u52A0\u73ED AI \u5DE5\u4F5C\u53F0";
var THEME_SOURCE = "no996-workbench-brand";
var TOKEN_OVERRIDES = {
  "--dsw-alias-brand-primary": { light: "#C44812", dark: "#FF8A4C" },
  "--dsw-alias-button-primary-hover": { light: "#A63A0D", dark: "#FFA66E" }
};

// src/client/views.tsx
var import_react = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function useBrandTitle() {
  (0, import_react.useEffect)(() => {
    if (typeof document === "undefined") return void 0;
    const previous = document.title;
    const apply2 = () => {
      if (document.title !== BRAND_TITLE) document.title = BRAND_TITLE;
    };
    apply2();
    const observer = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(apply2);
    if (observer !== void 0) {
      observer.observe(document.head ?? document.documentElement, { childList: true, subtree: true, characterData: true });
    }
    return () => {
      observer?.disconnect();
      if (document.title === BRAND_TITLE) document.title = previous;
    };
  }, []);
}
function BrandName() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "no996-brand-name", "data-no996-brand-name": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-brand-name__word", children: "\u4E0D\u52A0\u73ED" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-brand-name__tag", children: "AI \u5DE5\u4F5C\u53F0" })
  ] });
}
function ComposerBrandButton({ openWorkbench }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "button",
    {
      type: "button",
      className: "no996-wb__composerBtn",
      "data-no996-brand-entry": "composer",
      "aria-label": "\u6253\u5F00\u4E0D\u52A0\u73ED \xB7 \u5E73\u9762\u6307\u6325",
      title: "\u6253\u5F00\u4E0D\u52A0\u73ED \xB7 \u5E73\u9762\u6307\u6325",
      onClick: openWorkbench,
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(BrandMark, { size: 16 })
    }
  );
}
function BrandSettingsSection({
  close,
  openWorkbench
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "no996-brand-settings", "data-no996-brand-settings": "", "aria-labelledby": "no996-settings-title", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { id: "no996-settings-title", className: "no996-brand-settings__title", children: "\u4E0D\u52A0\u73ED\u54C1\u724C" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-brand-settings__card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(BrandMark, { size: 44 }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-brand-settings__copy", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u4E0D\u52A0\u73ED AI \u5DE5\u4F5C\u53F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
          "\u54C1\u724C\u7531\u5BA2\u6237\u7AEF\u63D2\u4EF6 ",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "@no996/workbench-brand" }),
          " \u63D0\u4F9B\u3002\u505C\u7528\u63D2\u4EF6\u540E\uFF0C\u4FA7\u680F\u54C1\u724C\u3001\u5E73\u9762\u6307\u6325\u5165\u53E3\u3001\u8F93\u5165\u533A\u5FEB\u6377\u5165\u53E3\u4E0E\u672C\u9875\u4F1A\u4E00\u5E76\u91CA\u653E\uFF0C\u5B98\u65B9\u5916\u89C2\u968F\u5373\u6062\u590D\u3002"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-brand-settings__grid", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-brand-settings__token", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-brand-settings__swatch no996-brand-settings__swatch--orange", "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u6696\u6A59\u4E3B\u8272" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            "\u901A\u8FC7\u5B98\u65B9 ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "ctx.theme.overrideTokens" }),
            " \u8C03\u6574 ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "--dsw-alias-brand-primary" }),
            "\uFF0C\u4EAE/\u6697\u8272\u5206\u522B\u53D6\u503C\u3002"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-brand-settings__token", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-brand-settings__swatch no996-brand-settings__swatch--radius", "aria-hidden": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u5706\u89D2\u4E0E\u8868\u9762" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            "\u81EA\u6709\u754C\u9762\u590D\u7528 ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "--dsw-radius-*" }),
            "\u3001",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "--dsw-alias-bg-*" }),
            " \u4E0E ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "--dsw-alias-label-*" }),
            " \u8BED\u4E49\u4EE4\u724C\uFF0C\u8DDF\u968F\u5BBF\u4E3B\u4EAE\u6697\u4E3B\u9898\u3002"
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "no996-brand-settings__actions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        className: "no996-wb__btn no996-wb__btn--primary no996-brand-settings__back",
        onClick: () => {
          close();
          openWorkbench();
        },
        children: [
          "\u56DE\u5230\u5E73\u9762\u6307\u6325",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ArrowIcon, {})
        ]
      }
    ) })
  ] });
}
function WorkbenchHome({
  openConversation,
  openPlugins
}) {
  useBrandTitle();
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "no996-wb", "data-no996-brand-root": "", "aria-label": "\u4E0D\u52A0\u73ED \xB7 \u5E73\u9762\u6307\u6325", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__inner", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "no996-wb__header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__identity", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(BrandMark, { size: 40 }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__identityText", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__eyebrow", children: "\u4E0D\u52A0\u73ED AI \u5DE5\u4F5C\u53F0" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "no996-wb__title", children: "\u5E73\u9762\u6307\u6325" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "no996-wb__hostBadge", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__hostDot", "aria-hidden": "true" }),
        "\u5B98\u65B9 DSH Web \xB7 \u539F\u751F\u5DE5\u4F5C\u533A"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "no996-wb__hero", "aria-labelledby": "no996-hero-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__heroCopy", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__kicker", children: "V3.0 \xB7 \u5DE5\u4F5C\u53F0\u9996\u9875" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { id: "no996-hero-title", className: "no996-wb__heroTitle", children: [
          "\u628A\u4ECA\u5929\u7684\u5DE5\u4F5C\uFF0C",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("br", {}),
          "\u4EA4\u7ED9\u4E00\u6761\u6E05\u6670\u7684\u4E3B\u7EBF\u3002"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__lead", children: "\u8FD9\u91CC\u662F\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0\u7684\u5E73\u9762\u6307\u6325\u9875\u3002\u56E2\u961F\u3001\u4EFB\u52A1\u4E0E\u4E1A\u52A1\u5F85\u529E\u63A5\u5165\u540E\u4F1A\u5728\u4E0B\u65B9\u5982\u5B9E\u5448\u73B0\uFF1B\u5F53\u524D\u8FD8\u6CA1\u6709\u53EF\u5C55\u793A\u7684\u4E1A\u52A1\u6570\u636E\uFF0C\u4E5F\u4E0D\u66FF\u4F60\u9884\u586B\u4EFB\u4F55\u7ED3\u679C\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              className: "no996-wb__btn no996-wb__btn--primary",
              onClick: openConversation,
              "data-no996-action": "open-conversation",
              children: [
                "\u8FDB\u5165\u539F\u751F\u5BF9\u8BDD",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ArrowIcon, {})
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              className: "no996-wb__btn no996-wb__btn--ghost",
              onClick: openPlugins,
              "data-no996-action": "open-plugins",
              children: "\u7BA1\u7406\u63D2\u4EF6"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__hint", children: "\u5BF9\u8BDD\u3001\u5DE5\u5177\u5BA1\u6279\u4E0E\u4EFB\u52A1\u6267\u884C\u90FD\u7559\u5728\u5B98\u65B9 DSH \u539F\u751F\u754C\u9762\u4E2D\uFF0C\u4E0D\u5728\u8FD9\u91CC\u4F2A\u9020\u4EFB\u52A1\u6216\u6A21\u578B\u8F93\u51FA\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__board", role: "group", "aria-label": "\u5E73\u9762\u6307\u6325\u7A7A\u6001", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__boardTop", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__boardLabel", children: "\u5E73\u9762\u6307\u6325 \xB7 \u7A7A\u6001" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__boardChip", children: "\u5C1A\u672A\u63A5\u5165\u56E2\u961F" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__node no996-wb__node--root", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__nodeBadge", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SparkIcon, { size: 17 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__nodeText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u603B\u5927\u8111 \xB7 \u603B\u6307\u6325" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4EA4\u529E\u4E0E\u8C03\u5EA6\u4ECE\u8FD9\u91CC\u53D1\u8D77" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__nodeKey", children: "\u5165\u53E3" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "no996-wb__connector", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", {}) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__emptyLane", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__emptyIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusIcon, { size: 18 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__emptyText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u7B49\u5F85\u63A5\u5165\u56E2\u961F\u4E0E\u4EFB\u52A1" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u5C97\u4F4D\u3001\u804C\u8D23\u4E0E\u8FD0\u884C\u8BB0\u5F55\u63A5\u5165\u540E\uFF0C\u4F1A\u5728\u8FD9\u91CC\u5982\u5B9E\u5C55\u5F00\u3002" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__chips", "aria-label": "\u5F53\u524D\u53EF\u590D\u7528\u7684\u5B98\u65B9\u539F\u751F\u80FD\u529B", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u539F\u751F\u4F1A\u8BDD" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u5DE5\u5177\u4E0E\u5BA1\u6279" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u6A21\u578B\u8BBE\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u63D2\u4EF6\u7BA1\u7406" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "no996-wb__section", "aria-labelledby": "no996-entry-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__sectionHead", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { id: "no996-entry-title", className: "no996-wb__sectionTitle", children: "\u5DE5\u4F5C\u53F0\u5165\u53E3" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__sectionLead", children: "\u76F4\u63A5\u8FDB\u5165\u5B98\u65B9 DSH \u7684\u539F\u751F\u80FD\u529B\uFF0C\u4E0D\u590D\u5236\u7B2C\u4E8C\u5957\u804A\u5929\u6216\u8BBE\u7F6E\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__tag", children: "\u539F\u751F\u590D\u7528" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__cards", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "no996-wb__card no996-wb__card--action",
            onClick: openConversation,
            "data-no996-card": "conversation",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__cardTop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__cardIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ChatIcon, {}) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__pill", children: "\u5B98\u65B9\u80FD\u529B" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "no996-wb__cardTitle", children: "\u539F\u751F\u5BF9\u8BDD" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__cardText", children: "\u65B0\u5EFA\u6216\u7EE7\u7EED\u4F1A\u8BDD\uFF0C\u4F7F\u7528\u5B98\u65B9\u6D41\u5F0F\u6D88\u606F\u3001\u5DE5\u5177\u8C03\u7528\u3001\u6743\u9650\u5BA1\u6279\u4E0E\u505C\u6B62\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "no996-wb__cardLink", children: [
                "\u6253\u5F00\u5BF9\u8BDD ",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ArrowIcon, { size: 14 })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "no996-wb__card no996-wb__card--action",
            onClick: openPlugins,
            "data-no996-card": "plugins",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__cardTop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__cardIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PuzzleIcon, {}) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__pill", children: "\u5B98\u65B9\u80FD\u529B" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "no996-wb__cardTitle", children: "\u63D2\u4EF6\u7BA1\u7406" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__cardText", children: "\u67E5\u770B\u5DF2\u5B89\u88C5\u63D2\u4EF6\u3001\u542F\u7528\u6216\u505C\u7528\u3002\u4E0D\u52A0\u73ED\u54C1\u724C\u63D2\u4EF6\u4E5F\u53EF\u4EE5\u5728\u8FD9\u91CC\u968F\u65F6\u505C\u7528\uFF0C\u6062\u590D\u5B98\u65B9\u5916\u89C2\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "no996-wb__cardLink", children: [
                "\u6253\u5F00\u63D2\u4EF6\u7BA1\u7406 ",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ArrowIcon, { size: 14 })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__card no996-wb__card--info", "data-no996-card": "settings", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "no996-wb__cardTop", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__cardIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SlidersIcon, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__pill no996-wb__pill--quiet", children: "\u5B98\u65B9\u80FD\u529B" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "no996-wb__cardTitle", children: "\u6A21\u578B\u4E0E\u8BBE\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "no996-wb__cardText", children: "\u6A21\u578B\u3001\u8D26\u53F7\u8FDE\u63A5\u3001\u5916\u89C2\u3001\u5B57\u4F53\u4E0E\u5F00\u53D1\u8005\u5DE5\u5177\u7531\u5B98\u65B9\u8BBE\u7F6E\u9875\u7EDF\u4E00\u7BA1\u7406\uFF0C\u4E0D\u5728\u8FD9\u91CC\u590D\u5236\u5165\u53E3\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "no996-wb__kbdHint", children: [
            "\u4FA7\u680F\u5DE6\u4E0B\u89D2 ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("kbd", { children: "\u66F4\u591A" }),
            " \u2192 ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("kbd", { children: "\u8BBE\u7F6E" })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { className: "no996-wb__foot", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4E0D\u52A0\u73ED AI \u5DE5\u4F5C\u53F0" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__footDot", "aria-hidden": "true", children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u54C1\u724C\u63D2\u4EF6 @no996/workbench-brand" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "no996-wb__footDot", "aria-hidden": "true", children: "\xB7" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u5728\u63D2\u4EF6\u7BA1\u7406\u505C\u7528\u5373\u6062\u590D\u5B98\u65B9\u5916\u89C2" })
    ] })
  ] }) });
}

// src/client/index.tsx
var name = "no996-workbench-brand-client";
var inject = ["slots", "theme", "layout"];
function landOnWorkbench(ctx) {
  let stopped = false;
  let timer;
  let attempts = 0;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (timer !== void 0) clearTimeout(timer);
    if (typeof window !== "undefined") {
      window.removeEventListener?.("pointerdown", stop, true);
      window.removeEventListener?.("keydown", stop, true);
    }
  };
  try {
    if (ctx.layout.panelInfo.getSnapshot().activePanelId !== null) return stop;
  } catch {
    return stop;
  }
  if (typeof window !== "undefined") {
    window.addEventListener?.("pointerdown", stop, true);
    window.addEventListener?.("keydown", stop, true);
  }
  const attempt = () => {
    if (stopped) return;
    let active = null;
    try {
      active = ctx.layout.panelInfo.getSnapshot().activePanelId;
    } catch {
      stop();
      return;
    }
    if (active !== null) {
      stop();
      return;
    }
    try {
      ctx.layout.selectPanel(PANEL_ID);
    } catch {
    }
    attempts += 1;
    try {
      if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
        stop();
        return;
      }
    } catch {
      stop();
      return;
    }
    if (attempts >= 30) {
      stop();
      return;
    }
    timer = setTimeout(attempt, 100);
  };
  attempt();
  return stop;
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.setAttribute("data-no996-brand", "");
    style.textContent = brand_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, "no996-workbench-brand: runtime stylesheet");
  ctx.effect(
    () => ctx.theme.overrideTokens(THEME_SOURCE, TOKEN_OVERRIDES),
    "no996-workbench-brand: official theme tokens"
  );
  const openConversation = () => {
    ctx.layout.selectPanel(null);
  };
  const openPlugins = () => {
    try {
      ctx.layout.selectPanel("plugins");
    } catch (error) {
      console.warn("[no996-workbench-brand] \u5B98\u65B9\u63D2\u4EF6\u7BA1\u7406\u9762\u677F\u6682\u4E0D\u53EF\u7528", error);
    }
  };
  const openWorkbench = () => {
    ctx.layout.selectPanel(PANEL_ID);
  };
  ctx.effect(() => ctx.slots.inject("sidebar.brand.mark", () => ctx.slots.inject("sidebar.brand.name", function* () {
    yield ctx.slots.register({ name: "sidebar.brand.mark", priority: -10 }, BrandMark);
    yield ctx.slots.register({ name: "sidebar.brand.name", priority: -10 }, BrandName);
  })), "no996-workbench-brand: sidebar brand slots");
  ctx.effect(() => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: PANEL_ID,
    order: -10,
    label: () => "\u4E0D\u52A0\u73ED \xB7 \u5E73\u9762\u6307\u6325"
  }, PanelIcon)), "no996-workbench-brand: sidebar entry");
  ctx.effect(() => ctx.slots.inject("main", () => {
    const dispose = ctx.slots.register({
      name: "main",
      key: PANEL_ID,
      inject: () => ({ openConversation, openPlugins })
    }, WorkbenchHome);
    const stopLanding = landOnWorkbench(ctx);
    return () => {
      stopLanding();
      dispose();
    };
  }), "no996-workbench-brand: main workbench panel");
  ctx.effect(() => ctx.slots.inject("conversation.input.right", () => ctx.slots.register({
    name: "conversation.input.right",
    id: "no996-workbench.open",
    order: 900,
    label: () => "\u5E73\u9762\u6307\u6325",
    inject: () => ({ openWorkbench })
  }, ComposerBrandButton)), "no996-workbench-brand: composer shortcut");
  ctx.effect(() => ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: "no996-brand",
    order: 900,
    label: () => "\u4E0D\u52A0\u73ED\u54C1\u724C",
    inject: () => ({ openWorkbench })
  }, BrandSettingsSection)), "no996-workbench-brand: settings section");
  ctx.effect(() => ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
    name: "settings.section.icon",
    id: "no996-brand"
  }, PanelIcon)), "no996-workbench-brand: settings icon");
}

return module.exports; } });
//# sourceMappingURL=client.js.map

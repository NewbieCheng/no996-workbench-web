window.__ModuleLoader__.load({ id: "no996-workbench-memory", factory: (require) => {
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
var import_react = require("react");

// src/client/panel.css
var panel_default = "/* No996 Workbench Memory \u2014 \u6211\u7684\u8BB0\u5FC6. All selectors are scoped under .nwm-root. */\n\n.nwm-root {\n  --nwm-bg: var(--dsw-alias-bg-base, #f6f7f9);\n  --nwm-surface: var(--dsw-alias-bg-layer-1, #ffffff);\n  --nwm-surface-2: var(--dsw-alias-bg-layer-2, #f1f3f6);\n  --nwm-surface-3: var(--dsw-alias-bg-layer-3, #e9edf2);\n  --nwm-fg: var(--dsw-alias-label-primary, #1f2329);\n  --nwm-fg-2: var(--dsw-alias-label-secondary, #5c6470);\n  --nwm-muted: var(--dsw-alias-label-tertiary, #8a919c);\n  --nwm-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.1));\n  --nwm-border-strong: var(--dsw-alias-border-l3, rgba(15, 23, 42, 0.16));\n  --nwm-accent: var(--dsw-alias-brand-primary, #3b6cf6);\n  --nwm-accent-soft: color-mix(in srgb, var(--nwm-accent) 11%, transparent);\n  --nwm-ok: var(--dsw-alias-state-success-primary, #188a5a);\n  --nwm-ok-soft: color-mix(in srgb, var(--nwm-ok) 12%, transparent);\n  --nwm-warn: var(--dsw-alias-state-warn-label, #a76a00);\n  --nwm-warn-soft: color-mix(in srgb, var(--nwm-warn) 14%, transparent);\n  --nwm-danger: var(--dsw-alias-state-error-primary, #c93b3b);\n  --nwm-danger-soft: color-mix(in srgb, var(--nwm-danger) 12%, transparent);\n  --nwm-radius: var(--dsw-radius-panel, 16px);\n  --nwm-radius-sm: var(--dsw-radius-md, 10px);\n  --nwm-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.04);\n  box-sizing: border-box;\n  height: 100%;\n  min-height: 0;\n  overflow: auto;\n  background: var(--nwm-bg);\n  color: var(--nwm-fg);\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 1.55;\n}\n\n.nwm-root *,\n.nwm-root *::before,\n.nwm-root *::after {\n  box-sizing: border-box;\n}\n\n.nwm-root :where(button, input, select, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n.nwm-frame {\n  width: 100%;\n  max-width: 1320px;\n  margin: 0 auto;\n  padding: 22px clamp(14px, 2.4vw, 30px) 30px;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n}\n\n/* ------------------------------- header ------------------------------- */\n\n.nwm-hero {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 14px;\n  flex-wrap: wrap;\n}\n\n.nwm-hero__title {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-hero__mark {\n  width: 42px;\n  height: 42px;\n  border-radius: 13px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: var(--nwm-accent);\n  background: var(--nwm-accent-soft);\n  border: 1px solid color-mix(in srgb, var(--nwm-accent) 22%, transparent);\n  flex: none;\n}\n\n.nwm-hero h1 {\n  margin: 0;\n  font-size: 20px;\n  font-weight: 650;\n  letter-spacing: 0.01em;\n  line-height: 1.25;\n}\n\n.nwm-hero p {\n  margin: 3px 0 0;\n  font-size: 12px;\n  color: var(--nwm-muted);\n}\n\n.nwm-hero__actions {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n/* ------------------------------- buttons ------------------------------ */\n\n.nwm-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-height: 32px;\n  padding: 5px 12px;\n  border-radius: 10px;\n  border: 1px solid var(--nwm-border-strong);\n  background: var(--nwm-surface);\n  color: var(--nwm-fg);\n  font-size: 12.5px;\n  font-weight: 520;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;\n}\n\n.nwm-btn:hover:not(:disabled) {\n  background: var(--nwm-surface-2);\n  border-color: color-mix(in srgb, var(--nwm-border-strong) 70%, var(--nwm-fg) 20%);\n}\n\n.nwm-btn:active:not(:disabled) {\n  transform: translateY(0.5px);\n}\n\n.nwm-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n.nwm-btn:focus-visible,\n.nwm-link:focus-visible,\n.nwm-tab:focus-visible,\n.nwm-row:focus-visible,\n.nwm-root input:focus-visible,\n.nwm-root select:focus-visible,\n.nwm-root textarea:focus-visible {\n  outline: 2px solid color-mix(in srgb, var(--nwm-accent) 70%, transparent);\n  outline-offset: 1px;\n}\n\n.nwm-root .nwm-btn--primary {\n  background: var(--nwm-accent);\n  border-color: var(--nwm-accent);\n  color: #fff;\n}\n\n.nwm-btn--primary:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--nwm-accent) 88%, #000);\n  border-color: color-mix(in srgb, var(--nwm-accent) 88%, #000);\n}\n\n.nwm-root .nwm-btn--danger {\n  background: var(--nwm-danger-soft);\n  border-color: color-mix(in srgb, var(--nwm-danger) 36%, transparent);\n  color: var(--nwm-danger);\n}\n\n.nwm-btn--ghost {\n  background: transparent;\n}\n\n.nwm-root .nwm-link {\n  border: 0;\n  background: transparent;\n  padding: 0;\n  color: var(--nwm-accent);\n  cursor: pointer;\n  font-size: inherit;\n  text-align: left;\n}\n\n.nwm-link:hover {\n  text-decoration: underline;\n}\n\n/* ------------------------------ badges ------------------------------- */\n\n.nwm-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 1px 8px;\n  border-radius: 999px;\n  font-size: 11px;\n  font-weight: 540;\n  line-height: 18px;\n  white-space: nowrap;\n  border: 1px solid transparent;\n}\n\n.nwm-badge--neutral {\n  background: var(--nwm-surface-3);\n  color: var(--nwm-fg-2);\n  border-color: var(--nwm-border);\n}\n\n.nwm-badge--accent {\n  background: var(--nwm-accent-soft);\n  color: var(--nwm-accent);\n  border-color: color-mix(in srgb, var(--nwm-accent) 20%, transparent);\n}\n\n.nwm-badge--ok {\n  background: var(--nwm-ok-soft);\n  color: var(--nwm-ok);\n  border-color: color-mix(in srgb, var(--nwm-ok) 22%, transparent);\n}\n\n.nwm-badge--warn {\n  background: var(--nwm-warn-soft);\n  color: var(--nwm-warn);\n  border-color: color-mix(in srgb, var(--nwm-warn) 24%, transparent);\n}\n\n.nwm-badge--danger {\n  background: var(--nwm-danger-soft);\n  color: var(--nwm-danger);\n  border-color: color-mix(in srgb, var(--nwm-danger) 24%, transparent);\n}\n\n.nwm-badge--muted {\n  background: transparent;\n  color: var(--nwm-muted);\n  border-color: var(--nwm-border);\n}\n\n/* ------------------------------ status ------------------------------- */\n\n.nwm-status {\n  display: grid;\n  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1fr);\n  gap: 12px;\n}\n\n.nwm-status__card {\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: var(--nwm-radius);\n  padding: 13px 15px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  box-shadow: var(--nwm-shadow);\n}\n\n.nwm-status__card--root {\n  background:\n    radial-gradient(120% 120% at 0% 0%, var(--nwm-accent-soft), transparent 60%),\n    var(--nwm-surface);\n}\n\n.nwm-status__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.nwm-status__label {\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--nwm-fg-2);\n  letter-spacing: 0.02em;\n}\n\n.nwm-path {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  padding: 5px 8px;\n  border-radius: 8px;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n}\n\n.nwm-status__meta {\n  margin: 0;\n  font-size: 11.5px;\n  color: var(--nwm-muted);\n  line-height: 1.5;\n}\n\n.nwm-status__meta code,\n.nwm-root code {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n}\n\n.nwm-stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  font-size: 12px;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-stats b {\n  color: var(--nwm-fg);\n  font-weight: 650;\n  font-size: 14px;\n  margin-right: 2px;\n}\n\n.nwm-pills {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.nwm-honest {\n  display: flex;\n  gap: 10px;\n  align-items: flex-start;\n  padding: 10px 14px;\n  border-radius: 12px;\n  background: var(--nwm-warn-soft);\n  border: 1px solid color-mix(in srgb, var(--nwm-warn) 22%, transparent);\n  color: color-mix(in srgb, var(--nwm-fg) 78%, var(--nwm-warn));\n  font-size: 12px;\n  line-height: 1.6;\n}\n\n.nwm-honest strong {\n  flex: none;\n  font-weight: 650;\n  color: var(--nwm-warn);\n}\n\n.nwm-notice {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 9px 13px;\n  border-radius: 11px;\n  background: var(--nwm-ok-soft);\n  border: 1px solid color-mix(in srgb, var(--nwm-ok) 22%, transparent);\n  color: var(--nwm-fg);\n  font-size: 12.5px;\n}\n\n.nwm-notice--error {\n  background: var(--nwm-danger-soft);\n  border-color: color-mix(in srgb, var(--nwm-danger) 24%, transparent);\n  color: var(--nwm-danger);\n}\n\n/* ------------------------------ blockers ------------------------------ */\n\n.nwm-loading {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 38px 18px;\n  justify-content: center;\n  color: var(--nwm-fg-2);\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: var(--nwm-radius);\n}\n\n.nwm-blocker {\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: var(--nwm-radius);\n  padding: 30px 24px;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 10px;\n  text-align: center;\n  box-shadow: var(--nwm-shadow);\n}\n\n.nwm-blocker__title {\n  margin: 0;\n  font-size: 16px;\n  font-weight: 650;\n}\n\n.nwm-blocker__text {\n  margin: 0;\n  color: var(--nwm-fg-2);\n  font-size: 13px;\n  max-width: 620px;\n}\n\n.nwm-blocker__hint {\n  margin: 2px 0 0;\n  color: var(--nwm-muted);\n  font-size: 12px;\n  max-width: 660px;\n  line-height: 1.65;\n}\n\n.nwm-spinner {\n  width: 15px;\n  height: 15px;\n  border-radius: 50%;\n  border: 2px solid color-mix(in srgb, var(--nwm-accent) 25%, transparent);\n  border-top-color: var(--nwm-accent);\n  display: inline-block;\n  animation: nwm-spin 0.8s linear infinite;\n}\n\n.nwm-spinner--sm {\n  width: 12px;\n  height: 12px;\n  border-width: 2px;\n}\n\n@keyframes nwm-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nwm-spinner {\n    animation: none;\n  }\n}\n\n/* -------------------------------- tabs -------------------------------- */\n\n.nwm-tabs {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 3px;\n  padding: 4px;\n  border-radius: 13px;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n  width: fit-content;\n  max-width: 100%;\n}\n\n.nwm-tab {\n  border: 0;\n  background: transparent;\n  padding: 6px 13px;\n  border-radius: 9px;\n  color: var(--nwm-fg-2);\n  font-size: 12.5px;\n  font-weight: 540;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.nwm-tab:hover {\n  color: var(--nwm-fg);\n}\n\n.nwm-tab.is-active {\n  background: var(--nwm-surface);\n  color: var(--nwm-fg);\n  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);\n}\n\n.nwm-tab__count {\n  font-size: 11px;\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--nwm-surface-3);\n  color: var(--nwm-fg-2);\n  line-height: 17px;\n}\n\n.nwm-tab__count.is-hot {\n  background: var(--nwm-warn-soft);\n  color: var(--nwm-warn);\n}\n\n/* ------------------------------- toolbar ------------------------------ */\n\n.nwm-memories {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nwm-toolbar {\n  display: flex;\n  gap: 10px;\n  align-items: center;\n  flex-wrap: wrap;\n}\n\n.nwm-search {\n  flex: 1 1 280px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 0 12px;\n  min-height: 36px;\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border-strong);\n  border-radius: 11px;\n  color: var(--nwm-muted);\n  min-width: 0;\n}\n\n.nwm-search input {\n  flex: 1;\n  min-width: 0;\n  border: 0;\n  outline: none;\n  background: transparent;\n  color: var(--nwm-fg);\n  height: 34px;\n  padding: 0;\n}\n\n.nwm-filters {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-select {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 0 6px 0 10px;\n  min-height: 36px;\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: 11px;\n  color: var(--nwm-muted);\n  font-size: 12px;\n}\n\n.nwm-select select {\n  border: 0;\n  outline: none;\n  background: transparent;\n  color: var(--nwm-fg);\n  height: 34px;\n  cursor: pointer;\n}\n\n.nwm-scope-note {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 16px;\n  padding: 8px 12px;\n  border-radius: 11px;\n  background: var(--nwm-surface-2);\n  border: 1px dashed var(--nwm-border-strong);\n  color: var(--nwm-fg-2);\n  font-size: 11.5px;\n  line-height: 1.6;\n}\n\n.nwm-scope-note > span {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n/* ------------------------------- workspace ---------------------------- */\n\n.nwm-workspace {\n  display: grid;\n  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);\n  gap: 14px;\n  align-items: start;\n  min-width: 0;\n}\n\n.nwm-list,\n.nwm-detail {\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: var(--nwm-radius);\n  box-shadow: var(--nwm-shadow);\n  min-width: 0;\n}\n\n.nwm-list {\n  display: flex;\n  flex-direction: column;\n  max-height: calc(100vh - 190px);\n  min-height: 420px;\n  overflow: hidden;\n}\n\n.nwm-list__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 11px 14px;\n  border-bottom: 1px solid var(--nwm-border);\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--nwm-fg-2);\n  flex: none;\n}\n\n.nwm-list__items {\n  list-style: none;\n  margin: 0;\n  padding: 6px;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.nwm-row {\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  text-align: left;\n  padding: 10px 11px;\n  border-radius: 11px;\n  border: 1px solid transparent;\n  background: transparent;\n  cursor: pointer;\n  transition: background 0.12s ease, border-color 0.12s ease;\n}\n\n.nwm-row:hover {\n  background: var(--nwm-surface-2);\n}\n\n.nwm-row.is-active {\n  background: var(--nwm-accent-soft);\n  border-color: color-mix(in srgb, var(--nwm-accent) 26%, transparent);\n}\n\n.nwm-row__top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.nwm-row__title {\n  font-weight: 600;\n  font-size: 13px;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__rev {\n  flex: none;\n  font-size: 11px;\n  color: var(--nwm-muted);\n  font-variant-numeric: tabular-nums;\n  padding-top: 1px;\n}\n\n.nwm-row__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.nwm-row__snippet {\n  font-size: 12px;\n  color: var(--nwm-fg-2);\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-size: 11px;\n  color: var(--nwm-muted);\n}\n\n.nwm-row__match {\n  color: var(--nwm-accent);\n}\n\n/* -------------------------------- detail ------------------------------ */\n\n.nwm-detail {\n  padding: 17px 19px 20px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-height: 420px;\n}\n\n.nwm-detail__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n\n.nwm-detail__head h2 {\n  margin: 2px 0 0;\n  font-size: 17px;\n  font-weight: 650;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.nwm-eyebrow {\n  margin: 0;\n  font-size: 11px;\n  letter-spacing: 0.03em;\n  color: var(--nwm-muted);\n  word-break: break-all;\n}\n\n.nwm-detail__actions {\n  display: flex;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.nwm-detail__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n  align-items: center;\n}\n\n.nwm-kv {\n  margin: 0;\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px 16px;\n  padding: 11px 13px;\n  border-radius: 11px;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n}\n\n.nwm-kv--compact {\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  padding: 8px 10px;\n}\n\n.nwm-kv > div {\n  min-width: 0;\n}\n\n.nwm-kv__wide {\n  grid-column: 1 / -1;\n}\n\n.nwm-kv dt {\n  margin: 0 0 1px;\n  font-size: 11px;\n  color: var(--nwm-muted);\n}\n\n.nwm-kv dd {\n  margin: 0;\n  font-size: 12px;\n  color: var(--nwm-fg);\n  overflow-wrap: anywhere;\n}\n\n.nwm-tags {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.nwm-tag {\n  padding: 0 7px;\n  border-radius: 6px;\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  font-size: 11.5px;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-body h3,\n.nwm-sources h3,\n.nwm-history h3 {\n  margin: 0 0 6px;\n  font-size: 12px;\n  font-weight: 650;\n  color: var(--nwm-fg-2);\n  letter-spacing: 0.03em;\n}\n\n.nwm-body pre,\n.nwm-history__body,\n.nwm-proposal__body pre,\n.nwm-diff pre {\n  margin: 0;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 1.75;\n}\n\n.nwm-body pre {\n  padding: 13px 14px;\n  border-radius: 12px;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n  max-height: 420px;\n  overflow: auto;\n}\n\n.nwm-sources ul {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-sources li {\n  display: flex;\n  gap: 8px;\n  align-items: flex-start;\n  font-size: 12.5px;\n  color: var(--nwm-fg-2);\n  padding: 8px 10px;\n  border-radius: 10px;\n  background: var(--nwm-surface-2);\n  overflow-wrap: anywhere;\n}\n\n.nwm-history {\n  border-top: 1px solid var(--nwm-border);\n  padding-top: 12px;\n}\n\n.nwm-history__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-history ol {\n  list-style: none;\n  margin: 8px 0 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-history li {\n  border: 1px solid var(--nwm-border);\n  border-radius: 10px;\n  background: var(--nwm-surface-2);\n  overflow: hidden;\n}\n\n.nwm-history summary {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 8px 11px;\n  cursor: pointer;\n  font-size: 12px;\n}\n\n.nwm-history__rev {\n  font-weight: 650;\n  color: var(--nwm-accent);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-history__title {\n  font-weight: 550;\n}\n\n.nwm-history__note {\n  color: var(--nwm-muted);\n  font-size: 11.5px;\n}\n\n.nwm-history__body {\n  padding: 10px 12px 12px;\n  border-top: 1px solid var(--nwm-border);\n  font-size: 12.5px;\n  max-height: 280px;\n  overflow: auto;\n  background: var(--nwm-surface);\n}\n\n/* -------------------------------- editor ------------------------------ */\n\n.nwm-editor {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.nwm-form {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px 12px;\n}\n\n.nwm-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n  font-size: 12px;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-field--wide {\n  grid-column: 1 / -1;\n}\n\n.nwm-field input,\n.nwm-field select,\n.nwm-field textarea,\n.nwm-binding-form input {\n  width: 100%;\n  border: 1px solid var(--nwm-border-strong);\n  background: var(--nwm-surface-2);\n  border-radius: 9px;\n  padding: 7px 10px;\n  color: var(--nwm-fg);\n  font-size: 13px;\n  outline: none;\n}\n\n.nwm-field input:focus,\n.nwm-field select:focus,\n.nwm-field textarea:focus,\n.nwm-binding-form input:focus {\n  border-color: color-mix(in srgb, var(--nwm-accent) 55%, transparent);\n  background: var(--nwm-surface);\n}\n\n.nwm-field input:disabled {\n  opacity: 0.55;\n  cursor: not-allowed;\n}\n\n.nwm-field input[readonly] {\n  color: var(--nwm-fg-2);\n}\n\n.nwm-field textarea {\n  resize: vertical;\n  min-height: 150px;\n  line-height: 1.65;\n}\n\n.nwm-form__actions {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n\n/* ------------------------------ empty blocks -------------------------- */\n\n.nwm-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  text-align: center;\n  padding: 34px 18px;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-empty__mark {\n  width: 38px;\n  height: 38px;\n  border-radius: 12px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n  color: var(--nwm-muted);\n  font-size: 16px;\n}\n\n.nwm-empty__title {\n  margin: 4px 0 0;\n  font-weight: 600;\n  color: var(--nwm-fg);\n}\n\n.nwm-empty__hint {\n  margin: 0;\n  max-width: 420px;\n  font-size: 12px;\n  color: var(--nwm-muted);\n  line-height: 1.6;\n}\n\n.nwm-empty__action {\n  margin-top: 8px;\n}\n\n/* ------------------------------ proposals ----------------------------- */\n\n.nwm-proposals,\n.nwm-traces {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nwm-panel {\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  border-radius: var(--nwm-radius);\n  box-shadow: var(--nwm-shadow);\n  padding: 16px 18px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-panel__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n\n.nwm-panel__head h2 {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 650;\n}\n\n.nwm-panel__head p {\n  margin: 3px 0 0;\n  font-size: 12px;\n  color: var(--nwm-muted);\n  max-width: 720px;\n  line-height: 1.55;\n}\n\n.nwm-proposal-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.nwm-proposal {\n  border: 1px solid var(--nwm-border);\n  border-radius: 13px;\n  padding: 14px;\n  background: var(--nwm-surface-2);\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  min-width: 0;\n}\n\n.nwm-proposal__head {\n  display: flex;\n  justify-content: space-between;\n  align-items: flex-start;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.nwm-proposal__head h3 {\n  margin: 2px 0 0;\n  font-size: 14.5px;\n  font-weight: 650;\n  overflow-wrap: anywhere;\n}\n\n.nwm-proposal__meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  font-size: 11.5px;\n  color: var(--nwm-muted);\n  overflow-wrap: anywhere;\n}\n\n.nwm-proposal__rationale {\n  margin: 0;\n  font-size: 12.5px;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-quote {\n  margin: 0;\n  padding: 9px 12px;\n  border-left: 3px solid color-mix(in srgb, var(--nwm-accent) 55%, transparent);\n  border-radius: 0 10px 10px 0;\n  background: var(--nwm-surface);\n  font-size: 12.5px;\n  color: var(--nwm-fg-2);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.nwm-quote span {\n  font-size: 11px;\n  color: var(--nwm-muted);\n}\n\n.nwm-proposal__body {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 10px 12px;\n  border-radius: 10px;\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  max-height: 260px;\n  overflow: auto;\n}\n\n.nwm-proposal__body span {\n  font-size: 11px;\n}\n\n.nwm-diff {\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n}\n\n.nwm-diff__field {\n  display: inline-block;\n  font-size: 11.5px;\n  font-weight: 600;\n  color: var(--nwm-fg-2);\n  margin-bottom: 3px;\n}\n\n.nwm-diff__cols {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n}\n\n.nwm-diff__cols > div {\n  min-width: 0;\n  border-radius: 9px;\n  padding: 8px 10px;\n  border: 1px solid var(--nwm-border);\n  max-height: 220px;\n  overflow: auto;\n}\n\n.nwm-diff__cols > div:first-child {\n  background: var(--nwm-danger-soft);\n}\n\n.nwm-diff__cols > div:last-child {\n  background: var(--nwm-ok-soft);\n}\n\n.nwm-diff__label {\n  display: block;\n  font-size: 10.5px;\n  font-weight: 650;\n  color: var(--nwm-muted);\n  margin-bottom: 2px;\n}\n\n.nwm-proposal__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 2px;\n}\n\n.nwm-reviewed {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-reviewed li {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 8px 10px;\n  border-radius: 10px;\n  background: var(--nwm-surface-2);\n  border: 1px solid var(--nwm-border);\n  font-size: 12px;\n}\n\n.nwm-reviewed__title {\n  font-weight: 550;\n}\n\n/* -------------------------------- traces ------------------------------ */\n\n.nwm-trace-total {\n  margin: 0;\n  font-size: 11.5px;\n}\n\n.nwm-trace-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.nwm-trace {\n  border: 1px solid var(--nwm-border);\n  border-radius: 12px;\n  background: var(--nwm-surface-2);\n  padding: 11px 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-trace__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.nwm-trace__id {\n  font-size: 10.5px;\n  color: var(--nwm-muted);\n  word-break: break-all;\n}\n\n.nwm-trace-items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-trace-items li {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px 9px;\n  padding: 7px 9px;\n  border-radius: 9px;\n  background: var(--nwm-surface);\n  border: 1px solid var(--nwm-border);\n  font-size: 11.5px;\n}\n\n.nwm-trace-reasons {\n  flex-basis: 100%;\n  color: var(--nwm-fg-2);\n}\n\n.nwm-trace-empty {\n  margin: 0;\n  font-size: 11.5px;\n}\n\n.nwm-binding-form {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-binding-form input {\n  flex: 1 1 320px;\n  min-width: 0;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n}\n\n/* -------------------------------- footer ------------------------------ */\n\n.nwm-footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px 16px;\n  flex-wrap: wrap;\n  font-size: 11.5px;\n  color: var(--nwm-muted);\n  padding: 4px 2px 0;\n}\n\n.nwm-muted {\n  color: var(--nwm-muted);\n  font-size: 11.5px;\n}\n\n.nwm-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n  word-break: break-all;\n}\n\n/* ------------------------------ responsive ---------------------------- */\n\n@media (max-width: 1120px) {\n  .nwm-status {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .nwm-status__card--root {\n    grid-column: 1 / -1;\n  }\n}\n\n@media (max-width: 940px) {\n  .nwm-workspace {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-list {\n    max-height: 360px;\n    min-height: 0;\n  }\n\n  .nwm-detail {\n    min-height: 320px;\n  }\n}\n\n@media (max-width: 640px) {\n  .nwm-frame {\n    padding: 14px 11px 24px;\n  }\n\n  .nwm-status {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-form,\n  .nwm-kv,\n  .nwm-kv--compact,\n  .nwm-diff__cols {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-hero h1 {\n    font-size: 18px;\n  }\n}\n";

// src/client/index.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var name = "no996-workbench-memory-client";
var inject = ["slots"];
var PANEL_KEY = "no996.workbench-memory";
var API_PREFIX = "/api/workbench-memory";
var ApiError = class extends Error {
  status;
  code;
  action;
  constructor(message, status, code, action) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code ?? null;
    this.action = action ?? null;
  }
};
async function api(path, options) {
  const hasBody = options?.body !== void 0;
  let response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method: options?.method ?? (hasBody ? "POST" : "GET"),
      credentials: "same-origin",
      headers: hasBody ? { "content-type": "application/json" } : void 0,
      body: hasBody ? JSON.stringify(options?.body) : void 0
    });
  } catch {
    throw new ApiError("\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5B98\u65B9 Host \u4ECD\u5728\u8FD0\u884C\u3002", 0, "NETWORK_ERROR");
  }
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const error = payload && typeof payload === "object" ? payload.error : null;
    const fallback = response.status === 401 ? "\u672A\u6388\u6743\u6216\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4\u3002" : response.status === 403 ? "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u8BB0\u5FC6\u6570\u636E\u6839\u3002" : response.status === 404 ? "\u8BB0\u5FC6\u63D2\u4EF6\u8DEF\u7531\u672A\u6302\u8F7D\uFF08404\uFF09\u3002" : `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`;
    throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action);
  }
  return payload;
}
function describeError(error) {
  if (error instanceof ApiError) {
    const code = error.code ? `\uFF08${error.code}\uFF09` : "";
    return `${error.message}${code}`;
  }
  if (error instanceof Error) return error.message;
  return "\u672A\u77E5\u9519\u8BEF";
}
var SCOPE_LABEL = { personal: "\u4E2A\u4EBA", workspace: "\u5DE5\u4F5C\u533A", project: "\u9879\u76EE" };
var SCOPE_HINT = {
  personal: "\u4EC5\u5C5E\u4E8E\u672C\u4EBA\uFF0C\u4E0D\u9ED8\u8BA4\u8DE8\u9879\u76EE\u63D0\u4F9B",
  workspace: "\u5F53\u524D\u5DE5\u4F5C\u533A\u5185\u5171\u7528",
  project: "\u9700\u7ED1\u5B9A\u9879\u76EE ID\uFF0C\u4EC5\u8BE5\u9879\u76EE\u53EF\u7528"
};
var PRIVACY_LABEL = { private: "\u79C1\u5BC6", internal: "\u5DE5\u4F5C\u53F0\u5185\u90E8", public: "\u53EF\u5F15\u7528\u5916\u53D1" };
var AUTHORITY_LABEL = {
  user_confirmed: "\u672C\u4EBA\u786E\u8BA4",
  user_authored: "\u672C\u4EBA\u7F16\u5199",
  imported: "\u5BFC\u5165",
  ai_proposed: "AI \u63D0\u8BAE",
  policy_auto: "\u7B56\u7565\u81EA\u52A8"
};
var ATTRIBUTION_LABEL = { self: "\u672C\u4EBA", quoted: "\u5F15\u7528", derived: "\u6574\u7406", other: "\u5176\u4ED6", ai: "AI" };
var DOC_STATUS_LABEL = { active: "\u751F\u6548\u4E2D", archived: "\u5DF2\u5F52\u6863" };
var PROPOSAL_KIND_LABEL = { new: "\u65B0\u5EFA", update: "\u4FEE\u6539", conflict: "\u51B2\u7A81" };
var PROPOSAL_STATUS_LABEL = { pending: "\u5F85\u786E\u8BA4", accepted: "\u5DF2\u63A5\u53D7", rejected: "\u5DF2\u62D2\u7EDD" };
var OUTCOME_LABEL = { provided: "\u5DF2\u63D0\u4F9B", empty: "\u65E0\u5339\u914D", disabled: "\u5DF2\u5173\u95ED", degraded: "\u964D\u7EA7" };
var OUTCOME_TONE = { provided: "ok", empty: "neutral", disabled: "muted", degraded: "warn" };
var ENGINE_STATE_LABEL = { ready: "\u5C31\u7EEA", degraded: "\u964D\u7EA7" };
var ROOT_SOURCE_LABEL = {
  config: "Host \u914D\u7F6E\u6CE8\u5165 \xB7 config.dataRoot",
  "env:WORKBENCH_MEMORY_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_MEMORY_DATA_ROOT",
  "env:WORKBENCH_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_DATA_ROOT"
};
var ROOT_ERROR_MESSAGE = {
  DATA_ROOT_UNCONFIGURED: "\u5F53\u524D Host \u5C1A\u672A\u6CE8\u5165\u8BB0\u5FC6\u6570\u636E\u6839\u3002",
  DATA_ROOT_NOT_ABSOLUTE: "\u6CE8\u5165\u7684\u6570\u636E\u6839\u4E0D\u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_UNSAFE: "\u6CE8\u5165\u7684\u6570\u636E\u6839\u6307\u5411\u7528\u6237\u4E3B\u76EE\u5F55\u6216 DSH_HOME\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002"
};
function formatTime(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatChars(count, total) {
  return `${count} / ${total} \u5B57\u7B26`;
}
function truncate(text, max) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}\u2026` : clean;
}
function MemoryGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "4", y: "3", width: "16", height: "18", rx: "3.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8.5 8h7M8.5 12h7M8.5 16h4.5" })
  ] });
}
function RefreshGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M20 11a8 8 0 0 0-14.3-4.2L4 8.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 4v4.5h4.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 13a8 8 0 0 0 14.3 4.2L20 15.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M20 20v-4.5h-4.5" })
  ] });
}
function SearchGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "11", cy: "11", r: "6.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m16 16 4.5 4.5" })
  ] });
}
function PlusGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 5v14M5 12h14" }) });
}
function Badge({ tone = "neutral", children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `nwm-badge nwm-badge--${tone}`, children });
}
function EmptyBlock({ title, hint, action }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-empty", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-empty__mark", "aria-hidden": "true", children: "\u2726" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-empty__title", children: title }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-empty__hint", children: hint }) : null,
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-empty__action", children: action }) : null
  ] });
}
function MemoryPanel() {
  const [meta, setMeta] = (0, import_react.useState)(null);
  const [metaError, setMetaError] = (0, import_react.useState)(null);
  const [brainStatus, setBrainStatus] = (0, import_react.useState)(null);
  const [overview, setOverview] = (0, import_react.useState)(null);
  const [snapshot, setSnapshot] = (0, import_react.useState)(null);
  const [loading, setLoading] = (0, import_react.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react.useState)(false);
  const [loadError, setLoadError] = (0, import_react.useState)(null);
  const [dataVersion, setDataVersion] = (0, import_react.useState)(0);
  const [tab, setTab] = (0, import_react.useState)("memories");
  const [query, setQuery] = (0, import_react.useState)("");
  const [scopeFilter, setScopeFilter] = (0, import_react.useState)("all");
  const [statusFilter, setStatusFilter] = (0, import_react.useState)("active");
  const [searchResult, setSearchResult] = (0, import_react.useState)(null);
  const [searching, setSearching] = (0, import_react.useState)(false);
  const [searchError, setSearchError] = (0, import_react.useState)(null);
  const [selectedId, setSelectedId] = (0, import_react.useState)(null);
  const [history, setHistory] = (0, import_react.useState)(null);
  const [historyLoading, setHistoryLoading] = (0, import_react.useState)(false);
  const [historyError, setHistoryError] = (0, import_react.useState)(null);
  const [editor, setEditor] = (0, import_react.useState)(null);
  const [editorError, setEditorError] = (0, import_react.useState)(null);
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [reviewBusy, setReviewBusy] = (0, import_react.useState)(null);
  const [reviewError, setReviewError] = (0, import_react.useState)(null);
  const [conflictId, setConflictId] = (0, import_react.useState)(null);
  const [notice, setNotice] = (0, import_react.useState)(null);
  const [traceData, setTraceData] = (0, import_react.useState)(null);
  const [traceLoading, setTraceLoading] = (0, import_react.useState)(false);
  const [traceError, setTraceError] = (0, import_react.useState)(null);
  const [bindingConvId, setBindingConvId] = (0, import_react.useState)("");
  const [bindingResult, setBindingResult] = (0, import_react.useState)(null);
  const [bindingError, setBindingError] = (0, import_react.useState)(null);
  const [bindingLoading, setBindingLoading] = (0, import_react.useState)(false);
  const aliveRef = (0, import_react.useRef)(true);
  (0, import_react.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const refreshData = (0, import_react.useCallback)(async (silent = false) => {
    if (silent) setRefreshing(true);
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api("/brain/status"),
        api("/engine/overview"),
        api("/brain/snapshot", { method: "POST", body: {} })
      ]);
      if (!aliveRef.current) return;
      setBrainStatus(status);
      setOverview(engineOverview);
      setSnapshot(snap);
      setLoadError(null);
      setDataVersion((value) => value + 1);
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc) => doc.id === current)) return current;
        return snap?.documents?.[0]?.id ?? null;
      });
    } catch (error) {
      if (!aliveRef.current) return;
      setLoadError(describeError(error));
    } finally {
      if (aliveRef.current && silent) setRefreshing(false);
    }
  }, []);
  const boot = (0, import_react.useCallback)(async () => {
    setLoading(true);
    setMetaError(null);
    setLoadError(null);
    try {
      const info = await api("/meta");
      if (!aliveRef.current) return;
      setMeta(info);
      if (!info.configured) {
        setBrainStatus(null);
        setOverview(null);
        setSnapshot(null);
        return;
      }
      await refreshData(false);
    } catch (error) {
      if (!aliveRef.current) return;
      setMetaError(describeError(error));
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, [refreshData]);
  (0, import_react.useEffect)(() => {
    void boot();
  }, [boot]);
  (0, import_react.useEffect)(() => {
    if (!meta?.configured) return;
    const q = query.trim();
    if (!q) {
      setSearchResult(null);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    setSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const filters = { status: statusFilter };
        if (scopeFilter !== "all") filters.scope = scopeFilter;
        const result = await api("/brain/search", {
          method: "POST",
          body: { query: q, mode: "current", limit: 50, filters }
        });
        if (!cancelled) setSearchResult(result);
      } catch (error) {
        if (!cancelled) {
          setSearchResult(null);
          setSearchError(describeError(error));
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, scopeFilter, statusFilter, meta?.configured, dataVersion]);
  const templates = Array.isArray(snapshot?.templates) ? snapshot.templates : [];
  const templateName = (0, import_react.useCallback)(
    (key) => templates.find((item) => item.key === key)?.name ?? key,
    [templates]
  );
  const documents = (0, import_react.useMemo)(() => {
    const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : [];
    list.sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
    return list;
  }, [snapshot]);
  const filteredDocuments = (0, import_react.useMemo)(
    () => documents.filter(
      (doc) => (scopeFilter === "all" || doc.scope === scopeFilter) && (statusFilter === "all" || doc.status === statusFilter)
    ),
    [documents, scopeFilter, statusFilter]
  );
  const hasQuery = query.trim().length > 0;
  const listItems = (0, import_react.useMemo)(() => {
    if (hasQuery) {
      const items = Array.isArray(searchResult?.items) ? searchResult.items : [];
      return items.map((item) => ({
        doc: item.document,
        snippet: item.snippet,
        matchedIn: item.matchedIn,
        score: item.score
      }));
    }
    return filteredDocuments.map((doc) => ({
      doc,
      snippet: truncate(doc.body, 96),
      matchedIn: null,
      score: null
    }));
  }, [hasQuery, searchResult, filteredDocuments]);
  const selectedDoc = (0, import_react.useMemo)(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId);
      if (hit) return hit;
    }
    return listItems[0]?.doc ?? null;
  }, [documents, selectedId, listItems]);
  const proposals = Array.isArray(snapshot?.proposals) ? snapshot.proposals : [];
  const pendingProposals = (0, import_react.useMemo)(() => proposals.filter((p) => p.status === "pending"), [proposals]);
  const reviewedProposals = (0, import_react.useMemo)(
    () => proposals.filter((p) => p.status !== "pending").sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? "").localeCompare(String(a.reviewedAt ?? a.updatedAt ?? ""))).slice(0, 8),
    [proposals]
  );
  const selectDoc = (0, import_react.useCallback)((id) => {
    setSelectedId(id);
    setHistory(null);
    setHistoryError(null);
    setEditor(null);
    setEditorError(null);
  }, []);
  const openHistory = (0, import_react.useCallback)(async (docId) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await api("/brain/history", { method: "POST", body: { id: docId } });
      if (aliveRef.current) setHistory(result);
    } catch (error) {
      if (aliveRef.current) {
        setHistory(null);
        setHistoryError(describeError(error));
      }
    } finally {
      if (aliveRef.current) setHistoryLoading(false);
    }
  }, []);
  const startCreate = (0, import_react.useCallback)(() => {
    const fallback = templates.some((t) => t.key === "preference") ? "preference" : templates[0]?.key ?? "blank";
    setEditor({
      mode: "create",
      type: fallback,
      title: "",
      body: "",
      scope: "personal",
      projectId: "",
      privacy: "internal",
      tags: "",
      revisionNote: ""
    });
    setEditorError(null);
    setTab("memories");
  }, [templates]);
  const startEdit = (0, import_react.useCallback)((doc) => {
    setEditor({
      mode: "edit",
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      type: doc.type,
      title: doc.title ?? "",
      body: doc.body ?? "",
      scope: doc.scope,
      projectId: doc.projectId ?? "",
      privacy: doc.privacy,
      tags: Array.isArray(doc.tags) ? doc.tags.join(", ") : "",
      revisionNote: ""
    });
    setEditorError(null);
  }, []);
  const saveEditor = (0, import_react.useCallback)(async () => {
    if (!editor) return;
    const title = editor.title.trim();
    if (!title) {
      setEditorError("\u8BF7\u586B\u5199\u6807\u9898\u3002");
      return;
    }
    if (editor.scope === "project" && !editor.projectId.trim()) {
      setEditorError("\u9879\u76EE\u8303\u56F4\u5FC5\u987B\u586B\u5199\u9879\u76EE ID\uFF08projectId\uFF09\u3002");
      return;
    }
    const payload = {
      title,
      body: editor.body,
      scope: editor.scope,
      projectId: editor.scope === "project" ? editor.projectId.trim() : null,
      privacy: editor.privacy,
      tags: editor.tags.split(/[,，\n]/).map((tag) => tag.trim()).filter(Boolean),
      revisionNote: editor.revisionNote.trim()
    };
    if (editor.mode === "create") {
      payload.type = editor.type;
    } else {
      payload.id = editor.id;
      payload.expectedRevision = editor.expectedRevision;
      payload.expectedHash = editor.expectedHash;
    }
    setSaving(true);
    setEditorError(null);
    try {
      const result = await api("/brain/document/save", { method: "POST", body: payload });
      if (!aliveRef.current) return;
      const doc = result?.document;
      setEditor(null);
      setNotice(
        result?.changed ? result?.created ? `\u5DF2\u65B0\u5EFA\u8BB0\u5FC6\u300C${doc?.title ?? title}\u300DV${doc?.revision ?? 1}` : `\u5DF2\u4FDD\u5B58\u300C${doc?.title ?? title}\u300D\u4E3A V${doc?.revision ?? "?"}` : "\u5185\u5BB9\u6CA1\u6709\u53D8\u5316\uFF0C\u672A\u751F\u6210\u65B0\u7248\u672C\u3002"
      );
      if (doc?.id) setSelectedId(doc.id);
      setHistory(null);
      await refreshData(true);
    } catch (error) {
      if (aliveRef.current) setEditorError(describeError(error));
    } finally {
      if (aliveRef.current) setSaving(false);
    }
  }, [editor, refreshData]);
  const reviewProposal = (0, import_react.useCallback)(
    async (proposal, decision, resolution) => {
      setReviewBusy(`${decision}:${proposal.id}`);
      setReviewError(null);
      setNotice(null);
      try {
        const body = { proposalId: proposal.id, decision };
        if (resolution) body.resolution = resolution;
        const result = await api("/brain/proposal/review", { method: "POST", body });
        if (!aliveRef.current) return;
        if (result?.outcome === "conflict") {
          setConflictId(proposal.id);
          setNotice("\u76EE\u6807\u8BB0\u5FC6\u5DF2\u6709\u65B0\u7248\u672C\uFF1A\u8BF7\u9009\u62E9\u201C\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09\u201D\u6216\u201C\u8986\u76D6\u5F53\u524D\u76EE\u6807\u201D\u3002");
        } else if (result?.outcome === "accepted") {
          setConflictId(null);
          setNotice(`\u5DF2\u63A5\u53D7\u63D0\u6848\uFF0C\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6\u300C${result.document?.title ?? proposal.proposed?.title ?? ""}\u300DV${result.document?.revision ?? "?"}\u3002`);
        } else if (result?.outcome === "rejected") {
          setConflictId(null);
          setNotice("\u5DF2\u62D2\u7EDD\u8BE5\u63D0\u6848\uFF0C\u6B63\u5F0F\u8BB0\u5FC6\u672A\u88AB\u4FEE\u6539\u3002");
        } else {
          setConflictId(null);
          setNotice("\u63D0\u6848\u5DF2\u5904\u7406\u3002");
        }
        await refreshData(true);
      } catch (error) {
        if (aliveRef.current) setReviewError(describeError(error));
      } finally {
        if (aliveRef.current) setReviewBusy(null);
      }
    },
    [refreshData]
  );
  const loadTraces = (0, import_react.useCallback)(async () => {
    setTraceLoading(true);
    setTraceError(null);
    try {
      const result = await api("/engine/traces", { method: "POST", body: { limit: 30 } });
      if (!aliveRef.current) return;
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) });
    } catch (error) {
      if (aliveRef.current) {
        setTraceError(describeError(error));
        setTraceData(null);
      }
    } finally {
      if (aliveRef.current) setTraceLoading(false);
    }
  }, []);
  (0, import_react.useEffect)(() => {
    if (tab === "traces" && meta?.configured) void loadTraces();
  }, [tab, meta?.configured, loadTraces]);
  const lookupBinding = (0, import_react.useCallback)(async () => {
    const conversationId = bindingConvId.trim();
    if (!conversationId) {
      setBindingError("\u8BF7\u8F93\u5165\u4F1A\u8BDD ID\uFF08UUID\uFF09\u3002");
      setBindingResult(null);
      return;
    }
    setBindingLoading(true);
    setBindingError(null);
    setBindingResult(null);
    try {
      const result = await api("/engine/binding/get", { method: "POST", body: { conversationId } });
      if (aliveRef.current) setBindingResult(result?.binding ?? null);
    } catch (error) {
      if (aliveRef.current) setBindingError(describeError(error));
    } finally {
      if (aliveRef.current) setBindingLoading(false);
    }
  }, [bindingConvId]);
  const manualRefresh = (0, import_react.useCallback)(async () => {
    if (!meta?.configured) {
      await boot();
      return;
    }
    setNotice(null);
    await refreshData(true);
    if (tab === "traces") await loadTraces();
  }, [meta?.configured, boot, refreshData, tab, loadTraces]);
  const configured = Boolean(meta?.configured);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-root", "data-workbench-memory-panel": "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-frame", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "nwm-hero", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-hero__title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-hero__mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoryGlyph, { size: 22 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "\u6211\u7684\u8BB0\u5FC6" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "MyBrain \u552F\u4E00\u6B63\u5F0F\u5E93 \xB7 No996 Memory Engine \xB7 \u5F53\u524D\u7A7A\u95F4\u5B9E\u65F6\u6570\u636E" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-hero__actions", children: [
        configured ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "nwm-btn nwm-btn--ghost", onClick: startCreate, disabled: !snapshot, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlusGlyph, {}),
          " \u65B0\u5EFA\u8BB0\u5FC6"
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "nwm-btn nwm-btn--ghost",
            onClick: () => void manualRefresh(),
            disabled: loading || refreshing || Boolean(metaError),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshGlyph, {}),
              " ",
              refreshing ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
            ]
          }
        )
      ] })
    ] }),
    loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-loading", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-spinner", "aria-hidden": "true" }),
      "\u6B63\u5728\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u6570\u636E\u6839\u2026"
    ] }) : metaError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-blocker", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__title", children: "\u8BB0\u5FC6\u672A\u8FDE\u63A5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__text", children: metaError }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--primary", onClick: () => void boot(), children: "\u91CD\u8BD5" })
    ] }) : !configured ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-blocker", role: "status", "data-nwm-unconfigured": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__title", children: "\u8BB0\u5FC6\u672A\u8FDE\u63A5 \xB7 \u6570\u636E\u6839\u672A\u6CE8\u5165" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__text", children: ROOT_ERROR_MESSAGE[meta?.rootError] ?? "\u5F53\u524D Host \u5C1A\u672A\u63D0\u4F9B\u53EF\u7528\u7684\u7A7A\u95F4\u6570\u636E\u6839\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-blocker__hint", children: [
        "\u8BF7\u7531\u542F\u52A8\u5668\u4E3A\u5B98\u65B9 Host \u8FDB\u7A0B\u6CE8\u5165 ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "WORKBENCH_MEMORY_DATA_ROOT" }),
        "\uFF08\u6216",
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "WORKBENCH_DATA_ROOT" }),
        "\uFF09\uFF0C\u6216\u5728 Host \u914D\u7F6E\u884C\u8BBE\u7F6E ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "dataRoot" }),
        "\u3002 \u672C\u63D2\u4EF6\u4E0D\u4F1A\u56DE\u9000\u8BFB\u53D6\u4EFB\u4F55\u7528\u6237\u4E3B\u76EE\u5F55\u6216\u5176\u4ED6 HOME \u7684\u8BB0\u5FC6\u5E93\u3002"
      ] })
    ] }) : loadError && !snapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-blocker", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__title", children: "\u8BFB\u53D6\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u5931\u8D25" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-blocker__text", children: loadError }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--primary", onClick: () => void refreshData(true), children: "\u91CD\u8BD5" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-status", "aria-label": "\u5F53\u524D\u6570\u636E\u6839\u4E0E\u5F15\u64CE\u72B6\u6001", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__card nwm-status__card--root", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-status__label", children: "\u5F53\u524D\u6570\u636E\u6839" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "ok", children: "\u5DF2\u8FDE\u63A5" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "nwm-path", title: meta?.dataRoot ?? "", children: meta?.dataRoot }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-status__meta", children: [
            ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014",
            " \xB7 \u6B63\u5F0F\u5E93\u8EAB\u4EFD",
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: meta?.principalId })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__card", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-status__label", children: "MyBrain \u6B63\u5F0F\u5E93" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: brainStatus?.state === "ready" ? "ok" : "warn", children: ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-stats", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: brainStatus?.counts?.activeDocuments ?? "\u2014" }),
              " \u751F\u6548"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: brainStatus?.counts?.archivedDocuments ?? 0 }),
              " \u5F52\u6863"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: brainStatus?.counts?.pendingProposals ?? pendingProposals.length }),
              " \u5F85\u786E\u8BA4"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: brainStatus?.counts?.revisions ?? "\u2014" }),
              " \u4FEE\u8BA2"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-status__meta", children: [
            "\u5FEB\u7167 rev ",
            brainStatus?.snapshotRevision ?? "\u2014",
            " \xB7 \u7D22\u5F15",
            " ",
            brainStatus?.engine?.indexState ?? "\u2014",
            " \xB7 \u641C\u7D22",
            " ",
            brainStatus?.engine?.searchBackend === "sqlite-fts5" ? "SQLite FTS5" : "\u8FDB\u7A0B\u5185\u626B\u63CF"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__card", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-status__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-status__label", children: "No996 Memory Engine" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: overview?.status?.state === "ready" ? "ok" : "warn", children: ENGINE_STATE_LABEL[overview?.status?.state] ?? overview?.status?.state ?? "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-pills", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: overview?.status?.pluginConnected ? "ok" : "muted", children: overview?.status?.pluginConnected ? "\u53EC\u56DE\u6267\u884C\u5668\u5728\u7EBF" : "\u53EC\u56DE\u6267\u884C\u5668\u672A\u6302\u8F7D" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: overview?.status?.recallActive ? "ok" : "muted", children: overview?.status?.recallActive ? "\u672C\u8F6E\u53EC\u56DE\u5DF2\u751F\u6548" : "\u672C\u8F6E\u53EC\u56DE\u672A\u751F\u6548" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-status__meta", children: [
            "v",
            overview?.status?.version ?? "0.1.0",
            " \xB7 \u8BBE\u7F6E rev ",
            overview?.settings?.revision ?? "\u2014",
            " \xB7 \u81EA\u52A8\u53EC\u56DE",
            " ",
            overview?.settings?.autoRecall ? "\u5F00" : "\u5173",
            " \xB7 \u9884\u7B97 ",
            overview?.settings?.contextBudget ?? "\u2014",
            " \u5B57\u7B26 /",
            " ",
            overview?.settings?.maxRecallItems ?? "\u2014",
            " \u6761",
            overview?.status?.lastErrorCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              " ",
              "\xB7 ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: overview.status.lastErrorCode })
            ] }) : null
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-honest", role: "note", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "\u5982\u5B9E\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u5B98\u65B9\u5BF9\u8BDD\u7684\u6BCF\u8F6E\u81EA\u52A8\u53EC\u56DE / \u4E0A\u4E0B\u6587\u6CE8\u5165\u5C1A\u672A\u63A5\u5165\u672C\u63D2\u4EF6\uFF1B\u672C\u9762\u677F\u771F\u5B9E\u76F4\u8FDE MyBrain \u4E0E\u5F15\u64CE\u72B6\u6001\uFF0C\u53EF\u8BFB\u53EF\u5199\u6B63\u5F0F\u5E93\u5E76\u67E5\u770B\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\uFF0C\u4F46\u201C\u672C\u8F6E\u53EC\u56DE\u5DF2\u751F\u6548\u201D\u53EA\u53CD\u6620\u65E2\u6709 SDK \u9002\u914D\u5668\u5FC3\u8DF3\uFF0C\u4E0D\u4EE3\u8868\u5B98\u65B9\u5BF9\u8BDD\u5DF2\u4F7F\u7528\u8BB0\u5FC6\u3002\u8DE8 HOME \u5168\u5C40\u5171\u4EAB\u672A\u542F\u7528\uFF0C\u672C\u63D2\u4EF6\u4E0D\u8BFB\u53D6\u5176\u4ED6 HOME \u7684 MyBrain\u3002" })
      ] }),
      notice ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: notice }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-link", onClick: () => setNotice(null), "aria-label": "\u5173\u95ED\u63D0\u793A", children: "\u5173\u95ED" })
      ] }) : null,
      loadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          "\u5237\u65B0\u5931\u8D25\uFF1A",
          loadError
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-link", onClick: () => void refreshData(true), children: "\u91CD\u8BD5" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-tabs", role: "tablist", "aria-label": "\u8BB0\u5FC6\u89C6\u56FE", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === "memories",
            "data-nwm-tab": "memories",
            className: `nwm-tab ${tab === "memories" ? "is-active" : ""}`,
            onClick: () => setTab("memories"),
            children: [
              "\u8BB0\u5FC6\u6761\u76EE ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-tab__count", children: documents.length })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === "proposals",
            "data-nwm-tab": "proposals",
            className: `nwm-tab ${tab === "proposals" ? "is-active" : ""}`,
            onClick: () => setTab("proposals"),
            children: [
              "\u5F85\u786E\u8BA4",
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `nwm-tab__count ${pendingProposals.length > 0 ? "is-hot" : ""}`, children: pendingProposals.length })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === "traces",
            "data-nwm-tab": "traces",
            className: `nwm-tab ${tab === "traces" ? "is-active" : ""}`,
            onClick: () => setTab("traces"),
            children: [
              "\u53EC\u56DE\u8BB0\u5F55 ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-tab__count", children: "\u53EA\u8BFB" })
            ]
          }
        )
      ] }),
      tab === "memories" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-memories", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-toolbar", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-search", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchGlyph, {}),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                type: "search",
                value: query,
                "data-nwm-field": "search",
                placeholder: "\u641C\u7D22\u6807\u9898\u3001\u6B63\u6587\u3001\u6807\u7B7E\u6216\u5386\u53F2\u7248\u672C\u2026",
                "aria-label": "\u641C\u7D22\u8BB0\u5FC6",
                onChange: (event) => setQuery(event.target.value)
              }
            ),
            searching ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-spinner nwm-spinner--sm", "aria-hidden": "true" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-filters", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-select", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u8303\u56F4" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { value: scopeFilter, onChange: (event) => setScopeFilter(event.target.value), "aria-label": "\u6309\u4F5C\u7528\u57DF\u7B5B\u9009", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "all", children: "\u5168\u90E8\u8303\u56F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "personal", children: "\u4E2A\u4EBA" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "workspace", children: "\u5DE5\u4F5C\u533A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "project", children: "\u9879\u76EE" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-select", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u72B6\u6001" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { value: statusFilter, onChange: (event) => setStatusFilter(event.target.value), "aria-label": "\u6309\u72B6\u6001\u7B5B\u9009", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "active", children: "\u751F\u6548\u4E2D" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "archived", children: "\u5DF2\u5F52\u6863" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "all", children: "\u5168\u90E8" })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-scope-note", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "accent", children: "\u4E2A\u4EBA" }),
            " ",
            SCOPE_HINT.personal
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "ok", children: "\u5DE5\u4F5C\u533A" }),
            " ",
            SCOPE_HINT.workspace
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "neutral", children: "\u9879\u76EE" }),
            " ",
            SCOPE_HINT.project
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: "\u4F1A\u8BDD" }),
            " \u4F1A\u8BDD\u7EA7\u7ED1\u5B9A\u89C1\u201C\u53EC\u56DE\u8BB0\u5F55\u201D\u4E2D\u7684\u7ED1\u5B9A\u67E5\u8BE2\u4E0E trace \u8303\u56F4"
          ] })
        ] }),
        searchError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: [
          "\u641C\u7D22\u5931\u8D25\uFF1A",
          searchError
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-workspace", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-list", "aria-label": "\u8BB0\u5FC6\u5217\u8868", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-list__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: hasQuery ? searching ? "\u641C\u7D22\u4E2D\u2026" : `\u641C\u7D22\u201C${query.trim()}\u201D \xB7 ${searchResult?.total ?? listItems.length} \u6761` : `\u5171 ${filteredDocuments.length} \u6761` }),
              hasQuery && searchResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-muted", children: [
                "\u670D\u52A1\u7AEF\u641C\u7D22 \xB7 ",
                searchResult.mode === "history" ? "\u542B\u5386\u53F2" : "\u5F53\u524D\u7248\u672C"
              ] }) : null
            ] }),
            listItems.length === 0 ? hasQuery && !searching ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyBlock, { title: "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5FC6", hint: "\u6362\u4E00\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u8C03\u6574\u8303\u56F4 / \u72B6\u6001\u7B5B\u9009\u3002" }) : documents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              EmptyBlock,
              {
                title: "\u5F53\u524D\u6570\u636E\u6839\u8FD8\u6CA1\u6709\u8BB0\u5FC6\u6761\u76EE",
                hint: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u4F1A\u901A\u8FC7\u73B0\u6709 MyBrain \u5199\u5165\u670D\u52A1\u4FDD\u5B58\u4E3A\u6B63\u5F0F\u7248\u672C\u3002",
                action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "nwm-btn nwm-btn--primary", onClick: startCreate, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlusGlyph, {}),
                  " \u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6"
                ] })
              }
            ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyBlock, { title: "\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u6761\u76EE", hint: "\u53EF\u4EE5\u5207\u6362\u8303\u56F4\u6216\u72B6\u6001\u7B5B\u9009\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nwm-list__items", children: listItems.map(({ doc, snippet, matchedIn }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                type: "button",
                className: `nwm-row ${selectedDoc?.id === doc.id ? "is-active" : ""}`,
                onClick: () => selectDoc(doc.id),
                "data-doc-id": doc.id,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-row__top", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-row__title", children: doc.title }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-row__rev", children: [
                      "V",
                      doc.revision
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-row__badges", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: doc.scope === "workspace" ? "ok" : doc.scope === "project" ? "neutral" : "accent", children: SCOPE_LABEL[doc.scope] ?? doc.scope }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: templateName(doc.type) }),
                    doc.privacy === "private" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "warn", children: "\u79C1\u5BC6" }) : null,
                    doc.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "warn", children: "\u5DF2\u5F52\u6863" }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-row__snippet", children: snippet || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-row__foot", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTime(doc.updatedAt) }),
                    Array.isArray(matchedIn) && matchedIn.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-row__match", children: [
                      "\u547D\u4E2D\uFF1A",
                      matchedIn.join(" / ")
                    ] }) : null
                  ] })
                ]
              }
            ) }, doc.id)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { className: "nwm-detail", "aria-label": "\u8BB0\u5FC6\u8BE6\u60C5", children: editor ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-editor", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-eyebrow", children: editor.mode === "create" ? "\u65B0\u5EFA\u8BB0\u5FC6" : `\u7F16\u8F91 ${editor.id?.slice(0, 14) ?? ""}\u2026` }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: editor.mode === "create" ? "\u5199\u5165 MyBrain \u6B63\u5F0F\u5E93" : "\u4FDD\u5B58\u4E3A\u65B0\u7248\u672C" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--ghost", onClick: () => setEditor(null), disabled: saving, children: "\u53D6\u6D88" })
            ] }),
            editorError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: editorError }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-form", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u6A21\u677F\u7C7B\u578B" }),
                editor.mode === "create" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { "data-nwm-field": "type", value: editor.type, onChange: (e) => setEditor({ ...editor, type: e.target.value }), children: (templates.length > 0 ? templates : [{ key: "blank", name: "\u7A7A\u767D" }]).map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: tpl.key, children: [
                  tpl.name,
                  "\uFF08",
                  tpl.key,
                  "\uFF09"
                ] }, tpl.key)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { value: templateName(editor.type), readOnly: true, "aria-readonly": "true" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u6807\u9898 *" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    "data-nwm-field": "title",
                    value: editor.title,
                    maxLength: 200,
                    placeholder: "\u4E00\u53E5\u8BDD\u8BF4\u660E\u8FD9\u6761\u8BB0\u5FC6",
                    onChange: (e) => setEditor({ ...editor, title: e.target.value })
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u6B63\u6587" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "textarea",
                  {
                    "data-nwm-field": "body",
                    rows: 8,
                    value: editor.body,
                    placeholder: "\u8BB0\u5FC6\u5185\u5BB9\uFF1B\u8BF7\u53EA\u5199\u5165\u672C\u4EBA\u786E\u8BA4\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u7ECF\u9A8C\u3002",
                    onChange: (e) => setEditor({ ...editor, body: e.target.value })
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u4F5C\u7528\u57DF" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { "data-nwm-field": "scope", value: editor.scope, onChange: (e) => setEditor({ ...editor, scope: e.target.value }), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "personal", children: "\u4E2A\u4EBA\uFF08personal\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "workspace", children: "\u5DE5\u4F5C\u533A\uFF08workspace\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "project", children: "\u9879\u76EE\uFF08project\uFF09" })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u9690\u79C1\u7EA7\u522B" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { "data-nwm-field": "privacy", value: editor.privacy, onChange: (e) => setEditor({ ...editor, privacy: e.target.value }), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "private", children: "\u79C1\u5BC6\uFF08private\uFF0C\u4E0D\u53C2\u4E0E\u53EC\u56DE\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "internal", children: "\u5DE5\u4F5C\u53F0\u5185\u90E8\uFF08internal\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "public", children: "\u53EF\u5F15\u7528\u5916\u53D1\uFF08public\uFF09" })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\u9879\u76EE ID",
                  editor.scope === "project" ? " *" : "\uFF08\u4EC5\u9879\u76EE\u8303\u56F4\u53EF\u586B\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    "data-nwm-field": "projectId",
                    value: editor.projectId,
                    disabled: editor.scope !== "project",
                    placeholder: "\u4F8B\u5982 project_xxx",
                    onChange: (e) => setEditor({ ...editor, projectId: e.target.value })
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u6807\u7B7E\uFF08\u9017\u53F7\u5206\u9694\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { "data-nwm-field": "tags", value: editor.tags, placeholder: "\u4F8B\u5982 \u5199\u4F5C\u504F\u597D, \u670B\u53CB\u5708", onChange: (e) => setEditor({ ...editor, tags: e.target.value }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u4FEE\u8BA2\u8BF4\u660E" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    "data-nwm-field": "revisionNote",
                    value: editor.revisionNote,
                    maxLength: 1e3,
                    placeholder: editor.mode === "create" ? "\u53EF\u9009" : "\u53EF\u9009\uFF1A\u8FD9\u6B21\u4FEE\u6539\u4E86\u4EC0\u4E48",
                    onChange: (e) => setEditor({ ...editor, revisionNote: e.target.value })
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-form__actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-muted", children: editor.mode === "edit" ? `\u57FA\u4E8E V${editor.expectedRevision} \u4E50\u89C2\u5E76\u53D1\u4FDD\u5B58\uFF1B\u51B2\u7A81\u4F1A\u88AB\u539F\u6709\u670D\u52A1\u62D2\u7EDD\u3002` : "\u901A\u8FC7 POST /brain/document/save \u5199\u5165\u552F\u4E00\u6B63\u5F0F\u5E93\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--primary", "data-nwm-action": "save-document", onClick: () => void saveEditor(), disabled: saving, children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : editor.mode === "create" ? "\u4FDD\u5B58\u8BB0\u5FC6" : "\u4FDD\u5B58\u65B0\u7248\u672C" })
            ] })
          ] }) : selectedDoc ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-eyebrow", children: [
                  "\u8BB0\u5FC6\u8BE6\u60C5 \xB7 ",
                  selectedDoc.id
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: selectedDoc.title })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__actions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--ghost", onClick: () => startEdit(selectedDoc), children: "\u7F16\u8F91 / \u6539\u8303\u56F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nwm-btn nwm-btn--ghost",
                    onClick: () => void openHistory(selectedDoc.id),
                    disabled: historyLoading,
                    children: historyLoading ? "\u8BFB\u53D6\u5386\u53F2\u2026" : "\u7248\u672C\u5386\u53F2"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__badges", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { tone: "accent", children: [
                "V",
                selectedDoc.revision
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { tone: selectedDoc.scope === "workspace" ? "ok" : selectedDoc.scope === "project" ? "neutral" : "accent", children: [
                SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope,
                selectedDoc.scope === "project" && selectedDoc.projectId ? ` \xB7 ${selectedDoc.projectId}` : ""
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: templateName(selectedDoc.type) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: selectedDoc.privacy === "private" ? "warn" : "muted", children: PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: selectedDoc.status === "active" ? "ok" : "warn", children: DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "nwm-kv", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u66F4\u65B0\u65F6\u95F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatTime(selectedDoc.updatedAt) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u6765\u6E90\u5F52\u5C5E" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u6709\u6548\u671F" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
                  formatTime(selectedDoc.validFrom),
                  " \u2192 ",
                  selectedDoc.validTo ? formatTime(selectedDoc.validTo) : "\u957F\u671F"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u6A21\u677F" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
                  selectedDoc.templateKey,
                  " v",
                  selectedDoc.templateVersion
                ] })
              ] }),
              Object.keys(selectedDoc.bindings ?? {}).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-kv__wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u7ED1\u5B9A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: Object.entries(selectedDoc.bindings).map(([key, value]) => `${key}=${value}`).join(" \xB7 ") })
              ] }) : null,
              Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-kv__wide", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u6807\u7B7E" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-tags", children: selectedDoc.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-tag", children: [
                  "#",
                  tag
                ] }, tag)) }) })
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { className: "nwm-body", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "\u6B63\u6587" }),
              selectedDoc.body ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { children: selectedDoc.body }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-muted", children: "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-sources", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "\u4F9D\u636E\u4E0E\u6765\u6E90" }),
              Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { children: selectedDoc.sources.map((source, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: source.kind }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: source.text || "\uFF08\u672A\u9644\u539F\u8BDD\uFF09" })
              ] }, index)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-muted", children: "\u8FD9\u6761\u8BB0\u5FC6\u6CA1\u6709\u9644\u5E26\u6765\u6E90\u539F\u8BDD\u3002" }),
              selectedDoc.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-status__meta", children: [
                "\u672C\u7248\u8BF4\u660E\uFF1A",
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: selectedDoc.revisionNote })
              ] }) : null
            ] }),
            historyError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: [
              "\u8BFB\u53D6\u5386\u53F2\u5931\u8D25\uFF1A",
              historyError
            ] }) : null,
            history && history.id === selectedDoc.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-history", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-history__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "\u7248\u672C\u5386\u53F2" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-muted", children: [
                  "\u5171 ",
                  history.revisions?.length ?? 0,
                  " \u4E2A\u7248\u672C \xB7 \u5F53\u524D V",
                  history.currentRevision
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", { children: [...history.revisions ?? []].reverse().map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("summary", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-history__rev", children: [
                    "V",
                    entry.meta?.revision ?? entry.document?.revision
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-history__title", children: entry.meta?.title ?? entry.document?.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-muted", children: formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt) }),
                  entry.meta?.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-history__note", children: entry.meta.revisionNote }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "nwm-history__body", children: entry.document?.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
              ] }) }, entry.meta?.revision ?? entry.document?.revision)) })
            ] }) : null
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            EmptyBlock,
            {
              title: "\u9009\u62E9\u5DE6\u4FA7\u4E00\u6761\u8BB0\u5FC6\u67E5\u770B\u8BE6\u60C5",
              hint: "\u8BE6\u60C5\u6765\u81EA MyBrain \u5FEB\u7167\uFF1B\u6765\u6E90\u3001\u7248\u672C\u4E0E\u4F5C\u7528\u57DF\u90FD\u662F\u6B63\u5F0F\u5E93\u8BB0\u5F55\u3002"
            }
          ) })
        ] })
      ] }) : null,
      tab === "proposals" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-proposals", children: [
        reviewError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: [
          "\u5904\u7406\u63D0\u6848\u5931\u8D25\uFF1A",
          reviewError
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-panel__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u5F85\u786E\u8BA4\u63D0\u6848" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u63D0\u6848\u53EA\u80FD\u7531\u672C\u4EBA\u63A5\u53D7\u6216\u62D2\u7EDD\uFF1B\u63A5\u53D7\u540E\u624D\u901A\u8FC7\u65E2\u6709\u5199\u5165\u670D\u52A1\u751F\u6210\u6216\u66F4\u65B0\u6B63\u5F0F\u8BB0\u5FC6\u7248\u672C\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { tone: pendingProposals.length > 0 ? "warn" : "muted", children: [
              pendingProposals.length,
              " \u6761\u5F85\u786E\u8BA4"
            ] })
          ] }),
          pendingProposals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            EmptyBlock,
            {
              title: "\u6CA1\u6709\u5F85\u786E\u8BA4\u7684\u63D0\u6848",
              hint: "\u73B0\u6709\u6355\u83B7 / \u590D\u76D8\u89C4\u5219\u5728\u5BF9\u8BDD\u6216\u624B\u52A8 review \u540E\u53EA\u4F1A\u751F\u6210 pending \u63D0\u6848\uFF1B\u672C\u9762\u677F\u4E0D\u5236\u9020\u5047\u5019\u9009\u3002"
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nwm-proposal-list", children: pendingProposals.map((proposal) => {
            const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`);
            const proposed = proposal.proposed ?? {};
            const changes = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : [];
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "nwm-proposal", "data-proposal-id": proposal.id, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-proposal__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-eyebrow", children: [
                    "\u63D0\u6848 ",
                    proposal.id
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: proposed.title || "\uFF08\u65E0\u6807\u9898\uFF09" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "warn", children: PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "neutral", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { tone: "muted", children: [
                    "\u6765\u6E90\uFF1A",
                    proposal.sourceKind
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-proposal__meta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\u521B\u5EFA ",
                  formatTime(proposal.createdAt)
                ] }),
                proposal.targetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\u76EE\u6807 ",
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: proposal.targetId }),
                  "\uFF08base V",
                  proposal.baseRevision ?? "\u2014",
                  "\uFF09"
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u65B0\u5EFA\u6761\u76EE" }),
                proposed.scope ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\u4F5C\u7528\u57DF ",
                  SCOPE_LABEL[proposed.scope] ?? proposed.scope,
                  proposed.scope === "project" && proposed.projectId ? ` \xB7 ${proposed.projectId}` : ""
                ] }) : null,
                proposed.privacy ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                  "\u9690\u79C1 ",
                  PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy
                ] }) : null
              ] }),
              proposal.rationale ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-proposal__rationale", children: proposal.rationale }) : null,
              proposal.sourceText ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("blockquote", { className: "nwm-quote", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u6765\u6E90\u539F\u8BDD" }),
                proposal.sourceText
              ] }) : null,
              changes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-diff", children: changes.map((change) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-diff__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-diff__field", children: change.field }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-diff__cols", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-diff__label", children: "\u65E7" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "nwm-diff__before", children: typeof change.before === "string" ? change.before : JSON.stringify(change.before, null, 2) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-diff__label", children: "\u65B0" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "nwm-diff__after", children: typeof change.after === "string" ? change.after : JSON.stringify(change.after, null, 2) })
                  ] })
                ] })
              ] }, change.field)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-proposal__body", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-muted", children: "\u63D0\u8BAE\u6B63\u6587" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { children: proposed.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-proposal__actions", children: conflictId === proposal.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-muted", children: "\u76EE\u6807\u5DF2\u6709\u65B0\u7248\u672C\uFF0C\u8BF7\u9009\u62E9\u5904\u7406\u65B9\u5F0F\uFF1A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nwm-btn nwm-btn--primary",
                    "data-nwm-action": "keep-both",
                    onClick: () => void reviewProposal(proposal, "accept", "keep_both"),
                    disabled: busy,
                    children: "\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nwm-btn nwm-btn--danger",
                    "data-nwm-action": "overwrite",
                    onClick: () => void reviewProposal(proposal, "accept", "overwrite"),
                    disabled: busy,
                    children: "\u8986\u76D6\u5F53\u524D\u76EE\u6807"
                  }
                )
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nwm-btn nwm-btn--primary",
                    "data-nwm-action": "accept",
                    onClick: () => void reviewProposal(proposal, "accept"),
                    disabled: busy,
                    children: busy ? "\u5904\u7406\u4E2D\u2026" : "\u63A5\u53D7\u5E76\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nwm-btn nwm-btn--ghost",
                    "data-nwm-action": "reject",
                    onClick: () => void reviewProposal(proposal, "reject"),
                    disabled: busy,
                    children: "\u62D2\u7EDD"
                  }
                )
              ] }) })
            ] }, proposal.id);
          }) })
        ] }),
        reviewedProposals.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u6700\u8FD1\u5DF2\u5904\u7406" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u53EA\u8BFB\u56DE\u6267\uFF0C\u6765\u81EA MyBrain \u63D0\u6848\u8BB0\u5F55\u3002" })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nwm-reviewed", children: reviewedProposals.map((proposal) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: proposal.status === "accepted" ? "ok" : "muted", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nwm-reviewed__title", children: proposal.proposed?.title ?? proposal.id }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-muted", children: [
              PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind,
              " \xB7 \u5BA1\u6838\u4E8E ",
              formatTime(proposal.reviewedAt),
              proposal.status === "accepted" && proposal.acceptedRevision ? ` \xB7 \u2192 V${proposal.acceptedRevision}` : ""
            ] })
          ] }, proposal.id)) })
        ] }) : null
      ] }) : null,
      tab === "traces" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-traces", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-panel__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u53EC\u56DE traces \xB7 \u53EA\u8BFB\u5BA1\u8BA1" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u6765\u81EA No996 Memory Engine \u6301\u4E45\u5316\u7684\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\uFF1B\u53EA\u6709\u771F\u6B63\u62FC\u5165\u8FD0\u884C\u8F93\u5165\u7684\u8BB0\u5FC6\u624D\u8BB0\u4E3A\u201C\u5DF2\u63D0\u4F9B\u201D\uFF0C\u9884\u89C8\u4E0D\u7B97\u63D0\u4F9B\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "nwm-btn nwm-btn--ghost", onClick: () => void loadTraces(), disabled: traceLoading, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshGlyph, {}),
              " ",
              traceLoading ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0\u8BB0\u5F55"
            ] })
          ] }),
          traceError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: [
            "\u8BFB\u53D6\u53EC\u56DE\u8BB0\u5F55\u5931\u8D25\uFF1A",
            traceError
          ] }) : null,
          traceData && traceData.traces.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            EmptyBlock,
            {
              title: "\u8FD8\u6CA1\u6709\u53EC\u56DE\u8BB0\u5F55",
              hint: "\u5F15\u64CE\u53EA\u6709\u5728\u65E2\u6709\u5DE5\u4F5C\u53F0\u8FD0\u884C\u65F6\u6267\u884C\u8FC7 prepareTurn \u624D\u4F1A\u5199\u5165 trace\uFF1B\u5F53\u524D\u5B98\u65B9 Host \u672A\u63A5\u5165\u6BCF\u8F6E\u6CE8\u5165\uFF0C\u56E0\u6B64\u8FD9\u91CC\u4E3A\u7A7A\u662F\u5982\u5B9E\u72B6\u6001\u3002"
            }
          ) : null,
          traceData && traceData.traces.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-muted nwm-trace-total", children: [
              "\u663E\u793A\u6700\u8FD1 ",
              traceData.traces.length,
              " \u6761 / \u5171 ",
              traceData.total,
              " \u6761"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nwm-trace-list", children: traceData.traces.map((trace) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "nwm-trace", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-trace__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-detail__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: OUTCOME_TONE[trace.outcome] ?? "neutral", children: OUTCOME_LABEL[trace.outcome] ?? trace.outcome }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: formatTime(trace.createdAt) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "muted", children: formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0) }),
                  trace.truncated ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { tone: "warn", children: "\u5DF2\u622A\u65AD" }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "nwm-trace__id", children: trace.traceId })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u4F1A\u8BDD" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: trace.conversationId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-link nwm-mono", onClick: () => setBindingConvId(trace.conversationId), children: trace.conversationId }) : "\u2014" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u8FD0\u884C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: trace.runId ?? "\u2014" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-kv__wide", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u547D\u4E2D\u8303\u56F4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: [
                    trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                    trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                    trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                    trace.scope?.channel ? `channel=${trace.scope.channel}` : null
                  ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u65E0\u7ED1\u5B9A\uFF09" })
                ] }),
                trace.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-kv__wide", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u9519\u8BEF\u7801" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: trace.errorCode }) })
                ] }) : null
              ] }),
              Array.isArray(trace.items) && trace.items.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nwm-trace-items", children: trace.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-badge nwm-badge--ok", children: [
                  item.title,
                  " \xB7 V",
                  item.revision
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-muted", children: [
                  item.chars,
                  " \u5B57\u7B26",
                  item.truncated ? "\uFF08\u622A\u65AD\uFF09" : ""
                ] }),
                Array.isArray(item.reasons) && item.reasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nwm-trace-reasons", children: [
                  "\u4F9D\u636E\uFF1A",
                  item.reasons.join("\uFF1B")
                ] }) : null
              ] }, `${item.id}@${item.revision}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nwm-muted nwm-trace-empty", children: "\u672C\u8F6E trace \u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u7684\u6761\u76EE\u3002" }),
              Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nwm-status__meta", children: [
                "\u56DE\u590D\u4E2D\u660E\u786E\u5F15\u7528\uFF1A",
                trace.referencedIds.join("\u3001")
              ] }) : null
            ] }, trace.traceId)) })
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nwm-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u4F1A\u8BDD\u4F5C\u7528\u57DF\u7ED1\u5B9A \xB7 \u53EA\u8BFB\u67E5\u8BE2" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u6309\u4F1A\u8BDD ID \u8BFB\u53D6 Memory Engine \u4FDD\u5B58\u7684\u7ED1\u5B9A\u8303\u56F4\uFF08\u4EBA\u8BBE / \u4EA7\u54C1 / \u6E20\u9053 / \u9879\u76EE\uFF09\uFF1B\u672C\u9762\u677F\u4E0D\u5728\u6B64\u5904\u5199\u5165\u7ED1\u5B9A\u3002" })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-binding-form", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                "data-nwm-field": "binding-conversation",
                value: bindingConvId,
                onChange: (event) => setBindingConvId(event.target.value),
                placeholder: "\u8F93\u5165\u4F1A\u8BDD ID\uFF08UUID\uFF09\uFF0C\u6216\u70B9\u51FB\u4E0A\u65B9 trace \u4E2D\u7684\u4F1A\u8BDD",
                "aria-label": "\u4F1A\u8BDD ID",
                spellCheck: false
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nwm-btn nwm-btn--ghost", "data-nwm-action": "lookup-binding", onClick: () => void lookupBinding(), disabled: bindingLoading, children: bindingLoading ? "\u67E5\u8BE2\u4E2D\u2026" : "\u67E5\u8BE2\u7ED1\u5B9A" })
          ] }),
          bindingError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "nwm-notice nwm-notice--error", role: "alert", children: bindingError }) : null,
          bindingResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u7ED1\u5B9A\u7248\u672C" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
                "rev ",
                bindingResult.revision
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u66F4\u65B0\u65F6\u95F4" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatTime(bindingResult.updatedAt) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nwm-kv__wide", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u8303\u56F4" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: [
                bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null
              ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09" })
            ] })
          ] }) : null
        ] })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", { className: "nwm-footer", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          "\u63D2\u4EF6 ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: meta?.plugin?.name ?? name }),
          " v",
          meta?.plugin?.version ?? "0.1.0",
          " \xB7 \u5B98\u65B9 DSH Web Host / Client"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          "\u6570\u636E\u5F52\u5C5E\uFF1A\u4EC5\u5F53\u524D\u6570\u636E\u6839\u5185 ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "MyBrain/" }),
          " \u4E0E ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "workbench/memory-engine/state.json" }),
          "\uFF1B\u505C\u7528\u6216\u5378\u8F7D\u63D2\u4EF6\u4E0D\u4F1A\u5220\u9664\u6570\u636E\u3002"
        ] })
      ] })
    ] })
  ] }) });
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "no996-workbench-memory");
    style.textContent = panel_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, "workbench-memory: scoped styles");
  ctx.effect(
    () => ctx.slots.inject(
      "main",
      () => ctx.slots.register({ name: "main", key: PANEL_KEY }, MemoryPanel)
    ),
    "workbench-memory: main panel"
  );
  ctx.effect(
    () => ctx.slots.inject(
      "sidebar.panellist",
      () => ctx.slots.register(
        {
          name: "sidebar.panellist",
          id: PANEL_KEY,
          order: 40,
          label: () => "\u6211\u7684\u8BB0\u5FC6"
        },
        MemoryGlyph
      )
    ),
    "workbench-memory: sidebar entry"
  );
}
return module.exports; } });

window.__ModuleLoader__.load({ id: "no996-workbench-knowledge", factory: (require) => {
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

// plugins/workbench-knowledge/src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react = require("react");

// plugins/workbench-knowledge/src/client/styles.css
var styles_default = '/* \u77E5\u8BC6\u5E93\u63D2\u4EF6\uFF1A\u5168\u90E8\u989C\u8272\u4F7F\u7528 DSH \u8BED\u4E49\u4EE4\u724C\uFF08\u4EAE\u6697\u81EA\u52A8\u9002\u914D\uFF09\uFF0C\u6240\u6709\u9009\u62E9\u5668\u9650\u5B9A\u5728\u81EA\u6709 .nkb-* \u7C7B\u540D\u4E0B\uFF0C\u4E0D\u6CC4\u6F0F\u5168\u5C40\u3002 */\n.nkb-root,\n.nkb-side {\n  --nkb-bg: var(--dsw-alias-bg-base);\n  --nkb-surface: var(--dsw-alias-bg-layer-1);\n  --nkb-surface-2: var(--dsw-alias-bg-layer-2);\n  --nkb-surface-3: var(--dsw-alias-bg-layer-3);\n  --nkb-fg: var(--dsw-alias-label-primary);\n  --nkb-fg-2: var(--dsw-alias-label-secondary);\n  --nkb-muted: var(--dsw-alias-label-tertiary);\n  --nkb-border: var(--dsw-alias-border-l2);\n  --nkb-border-strong: var(--dsw-alias-border-l3);\n  --nkb-accent: var(--dsw-alias-brand-primary);\n  --nkb-accent-soft: color-mix(in srgb, var(--nkb-accent) 12%, transparent);\n  --nkb-primary-fg: var(--dsw-alias-label-on-color);\n  --nkb-ok: var(--dsw-alias-state-success-primary);\n  --nkb-ok-soft: color-mix(in srgb, var(--nkb-ok) 13%, transparent);\n  --nkb-warn: var(--dsw-alias-state-warn-label);\n  --nkb-warn-soft: color-mix(in srgb, var(--nkb-warn) 14%, transparent);\n  --nkb-danger: var(--dsw-alias-state-error-primary);\n  --nkb-danger-soft: color-mix(in srgb, var(--nkb-danger) 12%, transparent);\n  --nkb-hover: var(--dsw-alias-interactive-bg-hover);\n  --nkb-hover-strong: var(--dsw-alias-interactive-bg-active);\n  --nkb-shadow: 0 1px 2px color-mix(in srgb, var(--nkb-fg) 7%, transparent), 0 12px 30px color-mix(in srgb, var(--nkb-fg) 6%, transparent);\n  --nkb-focus: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));\n  box-sizing: border-box;\n}\n\n.nkb-root {\n  min-width: 0;\n  width: 100%;\n  height: 100%;\n  overflow: auto;\n  padding: 22px clamp(14px, 2.2vw, 28px) 30px;\n  background: var(--nkb-bg);\n  color: var(--nkb-fg);\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 1.6;\n}\n\n.nkb-root *,\n.nkb-root *::before,\n.nkb-root *::after,\n.nkb-side *,\n.nkb-side *::before,\n.nkb-side *::after {\n  box-sizing: border-box;\n}\n\n.nkb-root :where(button, input, select, textarea),\n.nkb-side :where(button, input, select, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n.nkb-root :where(button, input, select, textarea, summary, [tabindex]):focus-visible,\n.nkb-side :where(button, input, select, textarea):focus-visible {\n  outline: 2px solid var(--nkb-focus);\n  outline-offset: 2px;\n}\n\n/* ------------------------------- layout -------------------------------- */\n\n.nkb-frame {\n  max-width: 1360px;\n  margin: 0 auto;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-height: 100%;\n}\n\n.nkb-hero {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n\n.nkb-hero__title {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-hero__mark {\n  display: inline-flex;\n  width: 40px;\n  height: 40px;\n  align-items: center;\n  justify-content: center;\n  border-radius: 12px;\n  color: var(--nkb-accent);\n  background: var(--nkb-accent-soft);\n  flex: none;\n}\n\n.nkb-hero h1 {\n  margin: 0;\n  font-size: 24px;\n  line-height: 1.25;\n  font-weight: 700;\n  letter-spacing: -0.01em;\n  color: var(--nkb-fg);\n}\n\n.nkb-hero p {\n  margin: 4px 0 0;\n  color: var(--nkb-muted);\n  font-size: 12.5px;\n}\n\n.nkb-hero__actions {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n  align-items: center;\n}\n\n.nkb-tabpanel {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nkb-footer {\n  display: flex;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  color: var(--nkb-muted);\n  font-size: 11.5px;\n  padding-top: 4px;\n}\n\n/* ------------------------------- controls ------------------------------- */\n\n.nkb-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-height: 32px;\n  padding: 0 12px;\n  border-radius: 9px;\n  border: 1px solid var(--nkb-border-strong);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  font-size: 12.5px;\n  line-height: 1.2;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;\n}\n\n.nkb-btn:hover:not(:disabled) {\n  background: var(--nkb-hover);\n}\n\n.nkb-btn:active:not(:disabled) {\n  background: var(--nkb-hover-strong);\n}\n\n.nkb-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n.nkb-btn--primary {\n  background: var(--dsw-alias-button-primary-fill, var(--nkb-accent));\n  border-color: transparent;\n  color: var(--nkb-primary-fg);\n}\n\n.nkb-btn--primary:hover:not(:disabled) {\n  background: var(--dsw-alias-button-primary-hover, var(--nkb-accent));\n  filter: brightness(1.04);\n}\n\n.nkb-btn--ghost {\n  background: transparent;\n  border-color: transparent;\n}\n\n.nkb-btn--danger {\n  color: var(--nkb-danger);\n  border-color: color-mix(in srgb, var(--nkb-danger) 35%, transparent);\n  background: transparent;\n}\n\n.nkb-btn--danger:hover:not(:disabled) {\n  background: var(--nkb-danger-soft);\n}\n\n.nkb-btn--sm {\n  min-height: 27px;\n  height: 27px;\n  padding: 0 9px;\n  font-size: 12px;\n  border-radius: 8px;\n}\n\n.nkb-input {\n  height: 32px;\n  padding: 0 10px;\n  border: 1px solid var(--nkb-border-strong);\n  border-radius: 9px;\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  font-size: 12.5px;\n  min-width: 0;\n}\n\n.nkb-input::placeholder,\n.nkb-textarea::placeholder {\n  color: var(--nkb-muted);\n  opacity: 1;\n}\n\n.nkb-input:disabled {\n  opacity: 0.65;\n  cursor: not-allowed;\n}\n\n.nkb-textarea {\n  width: 100%;\n  border: 1px solid var(--nkb-border-strong);\n  border-radius: 10px;\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  font-size: 13px;\n  line-height: 1.7;\n  padding: 12px 14px;\n  resize: vertical;\n}\n\n.nkb-input:focus,\n.nkb-textarea:focus {\n  border-color: var(--nkb-accent);\n}\n\n.nkb-check {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  cursor: pointer;\n}\n\n.nkb-check input {\n  accent-color: var(--nkb-accent);\n}\n\n/* -------------------------------- pills --------------------------------- */\n\n.nkb-status {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 3px 9px;\n  border-radius: 999px;\n  font-size: 11.5px;\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg-2);\n  white-space: nowrap;\n}\n\n.nkb-status--ok {\n  background: var(--nkb-ok-soft);\n  color: var(--nkb-ok);\n}\n\n.nkb-status--warn {\n  background: var(--nkb-warn-soft);\n  color: var(--nkb-warn);\n}\n\n.nkb-status--danger {\n  background: var(--nkb-danger-soft);\n  color: var(--nkb-danger);\n}\n\n/* -------------------------------- tabs ---------------------------------- */\n\n.nkb-tabs {\n  display: flex;\n  gap: 4px;\n  flex-wrap: wrap;\n  border-bottom: 1px solid var(--nkb-border);\n}\n\n.nkb-tab {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 36px;\n  padding: 0 13px;\n  border: 0;\n  border-bottom: 2px solid transparent;\n  background: transparent;\n  color: var(--nkb-fg-2);\n  font-size: 13px;\n  cursor: pointer;\n  border-radius: 8px 8px 0 0;\n}\n\n.nkb-tab:hover {\n  color: var(--nkb-fg);\n  background: var(--nkb-hover);\n}\n\n.nkb-tab[aria-selected="true"] {\n  color: var(--nkb-accent);\n  border-bottom-color: var(--nkb-accent);\n  font-weight: 600;\n}\n\n/* ------------------------------- panels --------------------------------- */\n\n.nkb-panel {\n  border: 1px solid var(--nkb-border);\n  border-radius: 14px;\n  background: var(--nkb-surface);\n  box-shadow: var(--nkb-shadow);\n  padding: 16px 18px;\n  min-width: 0;\n}\n\n.nkb-panel--target {\n  border-color: var(--nkb-accent);\n  box-shadow: 0 0 0 2px var(--nkb-accent-soft), var(--nkb-shadow);\n}\n\n.nkb-panel__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 10px;\n  flex-wrap: wrap;\n}\n\n.nkb-panel h2 {\n  margin: 0;\n  font-size: 14.5px;\n  font-weight: 650;\n  color: var(--nkb-fg);\n}\n\n.nkb-panel h3,\n.nkb-subhead {\n  margin: 12px 0 6px;\n  font-size: 13px;\n  font-weight: 650;\n  color: var(--nkb-fg);\n}\n\n.nkb-muted {\n  color: var(--nkb-muted);\n}\n\n.nkb-small {\n  font-size: 12px;\n}\n\n.nkb-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- grids --------------------------------- */\n\n.nkb-grid {\n  display: grid;\n  gap: 12px;\n}\n\n.nkb-grid--stats {\n  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));\n}\n\n.nkb-grid--two {\n  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\n}\n\n.nkb-stat {\n  border: 1px solid var(--nkb-border);\n  border-radius: 12px;\n  padding: 12px 14px;\n  background: var(--nkb-surface-2);\n}\n\n.nkb-stat__label {\n  color: var(--nkb-muted);\n  font-size: 12px;\n}\n\n.nkb-stat__value {\n  font-size: 24px;\n  font-weight: 700;\n  line-height: 1.3;\n  letter-spacing: -0.01em;\n  color: var(--nkb-fg);\n}\n\n.nkb-stat__value--text {\n  font-size: 17px;\n  padding-top: 6px;\n}\n\n.nkb-card {\n  border: 1px solid var(--nkb-border);\n  border-radius: 12px;\n  padding: 12px 14px;\n  background: var(--nkb-surface-2);\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-card--action {\n  text-align: left;\n  cursor: pointer;\n  color: inherit;\n  font: inherit;\n}\n\n.nkb-card--action:hover {\n  background: var(--nkb-hover);\n  border-color: var(--nkb-border-strong);\n}\n\n.nkb-card__title {\n  font-weight: 650;\n  font-size: 13.5px;\n  color: var(--nkb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nkb-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-row--between {\n  justify-content: space-between;\n}\n\n.nkb-plain-list {\n  margin: 6px 0 0;\n  padding-left: 18px;\n  color: var(--nkb-muted);\n}\n\n.nkb-details summary {\n  cursor: pointer;\n}\n\n/* ------------------------------- messages -------------------------------- */\n\n.nkb-msg {\n  padding: 9px 12px;\n  border-radius: 10px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n  font-size: 12.5px;\n  color: var(--nkb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nkb-msg--error {\n  background: var(--nkb-danger-soft);\n  border-color: color-mix(in srgb, var(--nkb-danger) 30%, transparent);\n  color: var(--nkb-danger);\n}\n\n.nkb-msg--ok {\n  background: var(--nkb-ok-soft);\n  border-color: color-mix(in srgb, var(--nkb-ok) 30%, transparent);\n  color: var(--nkb-ok);\n}\n\n.nkb-msg--warn {\n  background: var(--nkb-warn-soft);\n  border-color: color-mix(in srgb, var(--nkb-warn) 30%, transparent);\n  color: var(--nkb-warn);\n}\n\n.nkb-info {\n  background: var(--nkb-surface-2);\n}\n\n.nkb-empty {\n  padding: 28px 16px;\n  text-align: center;\n  color: var(--nkb-muted);\n  border: 1px dashed var(--nkb-border-strong);\n  border-radius: 12px;\n  background: var(--nkb-surface);\n}\n\n.nkb-empty__title {\n  margin: 0 0 4px;\n  color: var(--nkb-fg);\n  font-weight: 600;\n}\n\n.nkb-spinner {\n  display: inline-block;\n  width: 14px;\n  height: 14px;\n  border: 2px solid var(--nkb-border-strong);\n  border-top-color: var(--nkb-accent);\n  border-radius: 50%;\n  animation: nkb-spin 0.8s linear infinite;\n  vertical-align: -2px;\n}\n\n@keyframes nkb-spin {\n  to { transform: rotate(360deg); }\n}\n\n/* --------------------------- fields / drafts ----------------------------- */\n\n.nkb-fields {\n  margin: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.nkb-field {\n  display: grid;\n  grid-template-columns: minmax(64px, max-content) minmax(0, 1fr);\n  gap: 8px;\n  align-items: baseline;\n  font-size: 12.5px;\n}\n\n.nkb-field dt {\n  color: var(--nkb-muted);\n  font-size: 12px;\n}\n\n.nkb-field dd {\n  margin: 0;\n  color: var(--nkb-fg);\n  overflow-wrap: anywhere;\n  min-width: 0;\n}\n\n.nkb-drafts {\n  margin-top: 8px;\n  padding: 8px 10px;\n  border-radius: 10px;\n  border: 1px dashed color-mix(in srgb, var(--nkb-warn) 40%, transparent);\n  background: var(--nkb-warn-soft);\n}\n\n.nkb-drafts__title {\n  color: var(--nkb-warn);\n  font-size: 12px;\n  font-weight: 600;\n  margin-bottom: 4px;\n}\n\n/* ------------------------------- setup ---------------------------------- */\n\n.nkb-setup {\n  max-width: 780px;\n  margin: 0 auto;\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.nkb-setup__form {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n  margin-top: 12px;\n}\n\n.nkb-setup__form .nkb-input {\n  flex: 1;\n  min-width: 240px;\n}\n\n.nkb-preview__summary {\n  gap: 6px;\n}\n\n.nkb-dir-list {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nkb-dir {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 8px 11px;\n  border-radius: 9px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface);\n}\n\n.nkb-dir--conflict {\n  border-color: color-mix(in srgb, var(--nkb-danger) 45%, transparent);\n  background: var(--nkb-danger-soft);\n}\n\n.nkb-dir__name {\n  font-weight: 600;\n  color: var(--nkb-fg);\n}\n\n.nkb-dir__desc {\n  color: var(--nkb-muted);\n  font-size: 12px;\n}\n\n/* ------------------------------ library --------------------------------- */\n\n.nkb-search-panel {\n  padding: 12px 14px;\n}\n\n.nkb-search {\n  display: flex;\n  gap: 8px;\n  flex-wrap: wrap;\n  align-items: center;\n}\n\n.nkb-search .nkb-input {\n  flex: 1;\n  min-width: 180px;\n}\n\n.nkb-search__hint {\n  margin: 6px 0 0;\n}\n\n.nkb-result {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  width: 100%;\n  text-align: left;\n  border: 1px solid var(--nkb-border);\n  border-radius: 10px;\n  background: var(--nkb-surface-2);\n  padding: 9px 11px;\n  color: var(--nkb-fg);\n  cursor: pointer;\n}\n\n.nkb-result:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-result__excerpt {\n  color: var(--nkb-fg-2);\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-layout {\n  display: grid;\n  grid-template-columns: 260px minmax(0, 1fr);\n  gap: 14px;\n  align-items: start;\n}\n\n.nkb-layout--projects {\n  grid-template-columns: 300px minmax(0, 1fr);\n}\n\n.nkb-layout__detail {\n  min-width: 0;\n}\n\n.nkb-tree {\n  border: 1px solid var(--nkb-border);\n  border-radius: 12px;\n  background: var(--nkb-surface);\n  padding: 8px;\n  max-height: 72vh;\n  overflow: auto;\n}\n\n.nkb-tree__group {\n  margin-bottom: 2px;\n}\n\n.nkb-tree__row {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  width: 100%;\n  text-align: left;\n  border: 0;\n  border-radius: 7px;\n  background: transparent;\n  color: var(--nkb-fg);\n  font-size: 12.5px;\n  padding: 4px 6px;\n  cursor: pointer;\n}\n\n.nkb-tree__row:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-tree__name {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  flex: 1;\n  min-width: 0;\n}\n\n.nkb-tree__count {\n  color: var(--nkb-muted);\n  font-size: 11px;\n}\n\n.nkb-tree__children {\n  padding-left: 14px;\n}\n\n.nkb-tree__file {\n  display: block;\n  width: 100%;\n  text-align: left;\n  border: 0;\n  background: transparent;\n  color: var(--nkb-fg);\n  font-size: 12.5px;\n  padding: 4px 8px;\n  border-radius: 7px;\n  cursor: pointer;\n  overflow-wrap: anywhere;\n}\n\n.nkb-tree__file:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-tree__file[aria-current="true"] {\n  background: var(--nkb-accent-soft);\n  color: var(--nkb-accent);\n  font-weight: 600;\n}\n\n/* -------------------------------- editor --------------------------------- */\n\n.nkb-editor {\n  border: 1px solid var(--nkb-border);\n  border-radius: 12px;\n  background: var(--nkb-surface);\n  padding: 14px;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.nkb-editor__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.nkb-editor__title {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  min-width: 0;\n  flex: 1;\n}\n\n.nkb-editor__path {\n  font-weight: 650;\n  font-size: 13.5px;\n  color: var(--nkb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nkb-editor__actions {\n  justify-content: flex-end;\n}\n\n.nkb-editor__textarea {\n  min-height: 380px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12.5px;\n}\n\n.nkb-move {\n  padding: 10px 12px;\n  border-radius: 10px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nkb-back {\n  display: none;\n}\n\n/* ------------------------------- changes --------------------------------- */\n\n.nkb-changes {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-height: 460px;\n  overflow: auto;\n}\n\n.nkb-change {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 5px 8px;\n  border-radius: 8px;\n  font-size: 12.5px;\n  color: var(--nkb-fg);\n}\n\n.nkb-change:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-change__type {\n  flex: none;\n  font-size: 11px;\n  padding: 1px 7px;\n  border-radius: 999px;\n  white-space: nowrap;\n}\n\n.nkb-change__type--added {\n  background: var(--nkb-ok-soft);\n  color: var(--nkb-ok);\n}\n\n.nkb-change__type--updated {\n  background: var(--nkb-warn-soft);\n  color: var(--nkb-warn);\n}\n\n.nkb-change__type--removed {\n  background: var(--nkb-danger-soft);\n  color: var(--nkb-danger);\n}\n\n.nkb-change__rel {\n  overflow-wrap: anywhere;\n  flex: 1;\n  min-width: 0;\n}\n\n.nkb-change__rev {\n  color: var(--nkb-muted);\n  font-size: 11px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  white-space: nowrap;\n}\n\n.nkb-change__time {\n  color: var(--nkb-muted);\n  font-size: 11.5px;\n  white-space: nowrap;\n}\n\n.nkb-sync-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));\n  gap: 10px;\n}\n\n.nkb-sync-item {\n  border: 1px solid var(--nkb-border);\n  border-radius: 10px;\n  padding: 8px 10px;\n  background: var(--nkb-surface-2);\n  font-size: 12.5px;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-sync-item > span {\n  display: block;\n  font-size: 11.5px;\n}\n\n/* ------------------------------- skills ---------------------------------- */\n\n.nkb-skill__desc {\n  margin: 0 0 8px;\n  color: var(--nkb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------- sidebar --------------------------------- */\n\n.nkb-side {\n  padding: 4px 2px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  font-size: 12px;\n  line-height: 1.55;\n  color: var(--nkb-fg);\n  min-width: 0;\n}\n\n.nkb-side--overlay {\n  padding: 6px 4px;\n}\n\n.nkb-side__title {\n  font-weight: 650;\n  font-size: 12.5px;\n  color: var(--nkb-fg);\n}\n\n.nkb-side__banner {\n  padding: 7px 9px;\n  border-radius: 9px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__banner--warn {\n  background: var(--nkb-warn-soft);\n  border-color: color-mix(in srgb, var(--nkb-warn) 30%, transparent);\n  color: var(--nkb-warn);\n}\n\n.nkb-side__banner--error {\n  background: var(--nkb-danger-soft);\n  border-color: color-mix(in srgb, var(--nkb-danger) 30%, transparent);\n  color: var(--nkb-danger);\n}\n\n.nkb-side__banner--ok {\n  background: var(--nkb-ok-soft);\n  border-color: color-mix(in srgb, var(--nkb-ok) 30%, transparent);\n  color: var(--nkb-ok);\n}\n\n.nkb-side__field {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.nkb-side__label {\n  color: var(--nkb-fg-2);\n  font-size: 11.5px;\n  font-weight: 600;\n}\n\n.nkb-side__select {\n  width: 100%;\n  height: 30px;\n  font-size: 12px;\n}\n\n.nkb-side__project {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  padding: 8px 9px;\n  border-radius: 10px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-side__project-name {\n  font-weight: 650;\n  font-size: 12.5px;\n  color: var(--nkb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__row {\n  display: flex;\n  justify-content: space-between;\n  gap: 8px;\n  color: var(--nkb-fg-2);\n  min-width: 0;\n}\n\n.nkb-side__row > span:first-child {\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-side__value {\n  min-width: 0;\n  text-align: right;\n  overflow-wrap: anywhere;\n  color: var(--nkb-fg);\n}\n\n.nkb-side__hint {\n  color: var(--nkb-warn);\n  font-size: 11.5px;\n}\n\n.nkb-side__link {\n  border: 0;\n  background: transparent;\n  padding: 0;\n  color: var(--nkb-accent);\n  cursor: pointer;\n  text-align: right;\n  text-decoration: underline;\n  text-underline-offset: 2px;\n  overflow-wrap: anywhere;\n  font-size: 12px;\n}\n\n.nkb-side__empty {\n  padding: 7px 9px;\n  border-radius: 9px;\n  border: 1px dashed var(--nkb-border-strong);\n  color: var(--nkb-fg-2);\n  font-size: 12px;\n}\n\n.nkb-side__update {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 9px;\n  border-radius: 9px;\n  background: var(--nkb-accent-soft);\n  border: 1px solid color-mix(in srgb, var(--nkb-accent) 30%, transparent);\n  color: var(--nkb-fg);\n  font-size: 12px;\n}\n\n.nkb-side__update .nkb-btn {\n  align-self: flex-start;\n}\n\n.nkb-side__section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-side__pins {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nkb-side__pin {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  padding: 5px 7px;\n  border-radius: 8px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-side__pin-link {\n  border: 0;\n  background: transparent;\n  padding: 0;\n  color: var(--nkb-fg);\n  cursor: pointer;\n  text-align: left;\n  text-decoration: underline;\n  text-underline-offset: 2px;\n  overflow-wrap: anywhere;\n  min-width: 0;\n  flex: 1;\n  font-size: 12px;\n}\n\n.nkb-side__pin-link:hover {\n  color: var(--nkb-accent);\n}\n\n.nkb-side__picker {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px;\n  border-radius: 10px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface-2);\n}\n\n.nkb-side__filter {\n  width: 100%;\n  height: 28px;\n  font-size: 12px;\n}\n\n.nkb-side__filelist {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  max-height: 210px;\n  overflow: auto;\n}\n\n.nkb-side__filerow {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-side__filename {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n  color: var(--nkb-fg-2);\n  font-size: 11.5px;\n  line-height: 1.45;\n  padding-top: 3px;\n}\n\n.nkb-side__quick {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.nkb-side__footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 2px;\n}\n\n.nkb-side__meta {\n  color: var(--nkb-muted);\n  font-size: 11.5px;\n}\n\n.nkb-side__btn {\n  align-self: flex-start;\n  margin-top: 2px;\n}\n\n/* ------------------------------ responsive ------------------------------- */\n\n@media (max-width: 820px) {\n  .nkb-root {\n    padding: 14px 12px 22px;\n  }\n\n  .nkb-hero h1 {\n    font-size: 20px;\n  }\n\n  .nkb-layout,\n  .nkb-layout--projects {\n    grid-template-columns: 1fr;\n  }\n\n  .nkb-tree {\n    max-height: 320px;\n  }\n\n  .nkb-layout[data-nkb-view="list"] .nkb-layout__detail {\n    display: none;\n  }\n\n  .nkb-layout[data-nkb-view="detail"] .nkb-tree {\n    display: none;\n  }\n\n  .nkb-layout[data-nkb-view="detail"] .nkb-layout__detail {\n    display: block;\n  }\n\n  .nkb-back {\n    display: inline-flex;\n  }\n\n  .nkb-editor__textarea {\n    min-height: 260px;\n  }\n\n  .nkb-grid--two {\n    grid-template-columns: 1fr;\n  }\n\n  .nkb-side__filelist {\n    max-height: 180px;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nkb-spinner {\n    animation: none;\n  }\n\n  .nkb-root *,\n  .nkb-side * {\n    transition: none !important;\n    scroll-behavior: auto !important;\n  }\n}\n\n/* ----------------------- overview-first \u77E5\u8BC6\u5E93 landing --------------------- */\n\n.nkb-frame--overview {\n  width: 100%;\n  max-width: 820px;\n  gap: 16px;\n}\n\n.nkb-overview {\n  container-type: inline-size;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n  width: 100%;\n}\n\n.nkb-ov-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n\n.nkb-ov-title {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-ov-mark {\n  width: 44px;\n  height: 44px;\n  border-radius: 14px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--nkb-accent);\n  background: var(--nkb-accent-soft);\n  border: 1px solid color-mix(in srgb, var(--nkb-accent) 22%, transparent);\n}\n\n.nkb-ov-title h1 {\n  margin: 0;\n  font-size: 20px;\n  font-weight: 650;\n  line-height: 1.25;\n  letter-spacing: 0.01em;\n}\n\n.nkb-ov-title p {\n  margin: 3px 0 0;\n  font-size: 12px;\n  line-height: 1.45;\n  color: var(--nkb-muted);\n}\n\n.nkb-ov-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-ov-action {\n  min-height: 36px;\n  padding: 0 14px;\n  border-radius: 11px;\n  font-size: 13px;\n}\n\n.nkb-ov-stats {\n  display: grid;\n  grid-auto-flow: column;\n  grid-auto-columns: minmax(0, 1fr);\n  gap: 10px;\n}\n\n.nkb-ov-stat {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  min-width: 0;\n  padding: 13px 15px;\n  border-radius: 14px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  box-shadow: var(--nkb-shadow);\n  text-align: left;\n  cursor: pointer;\n  font: inherit;\n  transition: background-color 0.12s ease, border-color 0.12s ease;\n}\n\n.nkb-ov-stat:hover:not(:disabled) {\n  background: var(--nkb-hover);\n  border-color: var(--nkb-border-strong);\n}\n\n.nkb-ov-stat:disabled {\n  cursor: default;\n  opacity: 0.72;\n}\n\n.nkb-ov-stat__value {\n  font-size: 26px;\n  font-weight: 700;\n  line-height: 1.2;\n  letter-spacing: -0.01em;\n  color: var(--nkb-fg);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-ov-stat__label {\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--nkb-fg);\n}\n\n.nkb-ov-stat__hint {\n  font-size: 11.5px;\n  line-height: 1.45;\n  color: var(--nkb-muted);\n  overflow-wrap: anywhere;\n}\n\n.nkb-ov-empty-hint {\n  margin: 0;\n  padding: 9px 12px;\n  border-radius: 11px;\n  background: var(--nkb-surface-2);\n  border: 1px dashed var(--nkb-border-strong);\n  color: var(--nkb-fg-2);\n  font-size: 12px;\n  line-height: 1.6;\n}\n\n.nkb-ov-rows {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.nkb-ov-row {\n  width: 100%;\n  min-height: 60px;\n  display: grid;\n  grid-template-columns: 40px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  padding: 8px 14px 8px 11px;\n  border-radius: 14px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  text-align: left;\n  cursor: pointer;\n  font: inherit;\n  transition: background-color 0.12s ease, border-color 0.12s ease;\n}\n\n.nkb-ov-row:hover {\n  background: var(--nkb-hover);\n  border-color: var(--nkb-border-strong);\n}\n\n.nkb-ov-row__icon {\n  width: 40px;\n  height: 40px;\n  border-radius: 12px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--nkb-fg-2);\n  background: var(--nkb-surface-2);\n  border: 1px solid var(--nkb-border);\n}\n\n.nkb-ov-row:hover .nkb-ov-row__icon {\n  color: var(--nkb-accent);\n  background: var(--nkb-accent-soft);\n  border-color: color-mix(in srgb, var(--nkb-accent) 26%, transparent);\n}\n\n.nkb-ov-row__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nkb-ov-row__name {\n  font-size: 14px;\n  font-weight: 620;\n  line-height: 1.35;\n  color: var(--nkb-fg);\n}\n\n.nkb-ov-row__desc {\n  font-size: 12px;\n  line-height: 1.45;\n  color: var(--nkb-muted);\n  overflow-wrap: anywhere;\n}\n\n.nkb-ov-row__meta {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-ov-row__count {\n  min-width: 18px;\n  text-align: right;\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--nkb-fg-2);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-ov-state {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 22px 20px;\n  border-radius: 16px;\n  border: 1px solid var(--nkb-border);\n  background: var(--nkb-surface);\n  box-shadow: var(--nkb-shadow);\n}\n\n.nkb-ov-state__title {\n  margin: 0;\n  font-size: 16px;\n  font-weight: 650;\n  color: var(--nkb-fg);\n}\n\n.nkb-ov-state__text {\n  margin: 0;\n  max-width: 560px;\n  font-size: 13px;\n  line-height: 1.7;\n  color: var(--nkb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nkb-ov-more {\n  border: 1px solid var(--nkb-border);\n  border-radius: 12px;\n  background: var(--nkb-surface);\n  padding: 9px 12px;\n  font-size: 12.5px;\n}\n\n.nkb-ov-more summary {\n  cursor: pointer;\n  color: var(--nkb-fg-2);\n  font-weight: 550;\n}\n\n.nkb-ov-more__body {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 9px;\n}\n\n.nkb-ov-more__hint {\n  flex-basis: 100%;\n  color: var(--nkb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.nkb-sub-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-sub-head__left {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-sub-back {\n  flex: none;\n}\n\n.nkb-sub-head__copy h1 {\n  margin: 0;\n  font-size: 19px;\n  font-weight: 650;\n  line-height: 1.3;\n  color: var(--nkb-fg);\n}\n\n.nkb-sub-head__copy p {\n  margin: 3px 0 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--nkb-muted);\n}\n\n.nkb-hero__back {\n  flex: none;\n  align-self: center;\n}\n\n.nkb-category-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 8px 12px;\n  border-radius: 11px;\n  border: 1px solid color-mix(in srgb, var(--nkb-accent) 26%, transparent);\n  background: var(--nkb-accent-soft);\n  color: var(--nkb-fg);\n  font-size: 12px;\n}\n\n.nkb-category-bar__hint {\n  color: var(--nkb-fg-2);\n  font-size: 11.5px;\n}\n\n.nkb-overview :where(button):focus-visible,\n.nkb-sub-head :where(button):focus-visible,\n.nkb-category-bar :where(button):focus-visible {\n  outline: 2px solid var(--nkb-focus);\n  outline-offset: 2px;\n}\n\n@container (max-width: 460px) {\n  .nkb-ov-stats {\n    gap: 8px;\n  }\n\n  .nkb-ov-stat {\n    padding: 11px 12px;\n  }\n\n  .nkb-ov-stat__value {\n    font-size: 22px;\n  }\n\n  .nkb-ov-row {\n    grid-template-columns: 36px minmax(0, 1fr) auto;\n    gap: 10px;\n    padding: 8px 12px 8px 10px;\n  }\n\n  .nkb-ov-row__icon {\n    width: 36px;\n    height: 36px;\n    border-radius: 11px;\n  }\n\n  .nkb-sub-head__left {\n    flex-wrap: wrap;\n  }\n}\n\n@container (max-width: 350px) {\n  .nkb-ov-stats {\n    grid-auto-flow: row;\n    grid-auto-columns: auto;\n    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));\n  }\n}\n';

// plugins/workbench-knowledge/src/client/overview-model.ts
var KNOWLEDGE_RECENT_WINDOW_DAYS = 7;
var DAY_MS = 24 * 60 * 60 * 1e3;
var KNOWLEDGE_CATEGORY_DIRS = {
  corpus: ["04-\u4E1A\u52A1\u9879\u76EE", "06-\u77E5\u8BC6\u4E0E\u65B9\u6CD5\u8BBA", "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41"],
  styles: ["01-\u5173\u4E8E\u6211", "07-\u5185\u5BB9\u8D44\u4EA7"]
};
var KNOWLEDGE_ENTRIES = [
  { key: "all", label: "\u5168\u90E8\u8D44\u6599", summary: "\u6309\u76EE\u5F55\u6D4F\u89C8\u3001\u641C\u7D22\u5E76\u6253\u5F00\u5168\u90E8\u6587\u6863" },
  { key: "corpus", label: "\u4EA7\u54C1\u4E0E\u89C4\u5219", summary: "\u4EA7\u54C1\u4E1A\u52A1\u3001\u65B9\u6CD5\u8BBA\u4E0E\u5DE5\u4F5C\u6D41\u89C4\u5219\u8D44\u6599" },
  { key: "styles", label: "\u4EBA\u8BBE\u4E0E\u5199\u4F5C\u98CE\u683C", summary: "\u4E2A\u4EBA\u5B9A\u4F4D\u3001\u8868\u8FBE\u98CE\u683C\u4E0E\u5185\u5BB9\u8D44\u4EA7" },
  { key: "projects", label: "\u9879\u76EE\u8D44\u6599", summary: "\u9879\u76EE\u76EE\u6807\u3001\u4E0B\u4E00\u6B65\u4E0E\u6700\u65B0\u4EA4\u4ED8" },
  { key: "recent", label: "\u6700\u8FD1\u66F4\u65B0", summary: "\u8FD1 7 \u5929\u53D8\u5316\u4E0E\u7D22\u5F15\u540C\u6B65\u72B6\u6001" }
];
function topLevelDirOfRel(rel) {
  if (typeof rel !== "string") return null;
  const normalized = rel.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized) return null;
  const first = normalized.split("/")[0];
  return first || null;
}
function knowledgeCategoryOfRel(rel) {
  const top = topLevelDirOfRel(rel);
  if (!top) return "other";
  if (KNOWLEDGE_CATEGORY_DIRS.corpus.includes(top)) return "corpus";
  if (KNOWLEDGE_CATEGORY_DIRS.styles.includes(top)) return "styles";
  return "other";
}
function matchingKnowledgeTopDirs(category) {
  if (category === "corpus") return KNOWLEDGE_CATEGORY_DIRS.corpus;
  if (category === "styles") return KNOWLEDGE_CATEGORY_DIRS.styles;
  if (category === "all") return null;
  return [];
}
function filterKnowledgeTree(nodes, category) {
  if (!Array.isArray(nodes)) return [];
  if (category === "all") return nodes;
  const dirs = matchingKnowledgeTopDirs(category);
  if (!dirs) return nodes;
  if (dirs.length === 0) return nodes;
  const allowed = new Set(dirs);
  return nodes.filter((node) => allowed.has(node.rel ?? node.name ?? ""));
}
function knowledgeCategoryLabel(category) {
  return KNOWLEDGE_ENTRIES.find((entry) => entry.key === category)?.label ?? "\u5168\u90E8\u8D44\u6599";
}
function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function finiteCount(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}
function countTreeFiles(nodes) {
  if (!Array.isArray(nodes)) return 0;
  let total = 0;
  for (const node of nodes) {
    if (!isObject(node)) continue;
    if (node.type === "file") total += 1;
    else if (Array.isArray(node.children)) total += countTreeFiles(node.children);
  }
  return total;
}
function buildKnowledgeOverview(input) {
  const { meta, tree, projects, changeLog, changeLogState = "idle" } = input;
  const nowMs = typeof input.now === "number" && Number.isFinite(input.now) ? input.now : Date.now();
  const metaObject = isObject(meta) ? meta : null;
  const docsCount = metaObject ? finiteCount(metaObject.docsCount) : null;
  let projectsCount = metaObject ? finiteCount(metaObject.projectsCount) : null;
  if (projectsCount === null && Array.isArray(projects)) projectsCount = projects.length;
  const skillsCount = metaObject ? finiteCount(metaObject.skillsCount) : null;
  const treeAvailable = Array.isArray(tree) && docsCount !== null;
  const filteredCorpus = treeAvailable ? filterKnowledgeTree(tree, "corpus") : [];
  const filteredStyles = treeAvailable ? filterKnowledgeTree(tree, "styles") : [];
  const recentAvailable = changeLogState === "ready" && Array.isArray(changeLog);
  const recentPending = changeLogState === "idle" || changeLogState === "loading";
  let recentCount = null;
  if (recentAvailable) {
    const cutoff = nowMs - KNOWLEDGE_RECENT_WINDOW_DAYS * DAY_MS;
    recentCount = 0;
    for (const change of changeLog) {
      if (!isObject(change) || typeof change.at !== "string" || !change.at) continue;
      const at = new Date(change.at).getTime();
      if (Number.isNaN(at)) continue;
      if (at >= cutoff) recentCount += 1;
    }
  }
  return {
    docsCount,
    projectsCount,
    skillsCount,
    categoryCounts: {
      all: docsCount,
      corpus: treeAvailable ? countTreeFiles(filteredCorpus) : null,
      styles: treeAvailable ? countTreeFiles(filteredStyles) : null,
      projects: projectsCount,
      recent: recentCount
    },
    recent: {
      available: recentAvailable,
      pending: recentPending,
      count: recentCount,
      windowDays: KNOWLEDGE_RECENT_WINDOW_DAYS,
      trackedCount: Array.isArray(changeLog) ? changeLog.length : null
    },
    revision: metaObject ? finiteCount(metaObject.revision) : null,
    lastChangeAt: metaObject && typeof metaObject.lastChangeAt === "string" ? metaObject.lastChangeAt : null,
    lastScanAt: metaObject && typeof metaObject.lastScanAt === "string" ? metaObject.lastScanAt : null
  };
}

// plugins/workbench-knowledge/src/client/overview.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function BookIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 18.5A2.5 2.5 0 0 1 6.5 16H20" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M9 7.5h6.5M9 11h4.5" })
  ] });
}
function PlusIcon({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 5v14M5 12h14" }) });
}
function SearchIcon({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "11", cy: "11", r: "6.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m16 16 4.5 4.5" })
  ] });
}
function ArrowIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m9 5.5 6.5 6.5L9 18.5" }) });
}
function BackIcon({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M15 5.5 8 12l7 6.5" }) });
}
function AllDocsIcon({ size = 19 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7 4.5h9l3.5 3.5v11.5H7V4.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M16 4.5V8h3.5M4 8v12h2" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10 12h6.5M10 15.5h4.5" })
  ] });
}
function CorpusIcon({ size = 19 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 3.5 19.5 6v6.2c0 4-3 6.8-7.5 8.3-4.5-1.5-7.5-4.3-7.5-8.3V6L12 3.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m8.8 12 2.2 2.2 4.2-4.4" })
  ] });
}
function StylesIcon({ size = 19 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 18.5 8 10l7.5-5.5 3.5 3.5L13.5 15 5 18.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m10.5 7.5 3.5 3.5M13.5 15H20" })
  ] });
}
function ProjectsIcon({ size = 19 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 7.5A2.5 2.5 0 0 1 6.5 5H11l1.8 2H17.5A2.5 2.5 0 0 1 20 9.5v7A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-9Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 12.5h8M8 15.5h5" })
  ] });
}
function RecentIcon({ size = 19 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.7" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.5 4.5v4.2h4.2" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 8v4.4l3 1.7" })
  ] });
}
function entryIcon(key) {
  if (key === "all") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AllDocsIcon, {});
  if (key === "corpus") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CorpusIcon, {});
  if (key === "styles") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StylesIcon, {});
  if (key === "projects") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectsIcon, {});
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecentIcon, {});
}
function formatCount(value, pending = false) {
  if (value !== null) return String(value);
  return pending ? "\u2026" : "\u2014";
}
function KnowledgeOverview({
  model,
  banner,
  empty = false,
  readOnly = false,
  offline = false,
  onAddMaterial,
  onSearch,
  onOpenEntry,
  onOpenHome,
  onOpenSkills
}) {
  const addDisabled = readOnly || offline;
  const addHint = readOnly ? "\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u6DFB\u52A0\u8D44\u6599" : offline ? "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u79BB\u7EBF\uFF0C\u6062\u590D\u540E\u624D\u80FD\u6DFB\u52A0\u8D44\u6599" : "\u65B0\u5EFA\u4E00\u4EFD\u8D44\u6599\u6587\u6863";
  const recentPending = model.recent.pending;
  const recentTop = model.categoryCounts.recent;
  const recentValue = formatCount(recentTop, recentPending);
  const recentHint = model.recent.available ? `\u8FD1 ${model.recent.windowDays} \u5929 \xB7 \u57FA\u4E8E\u4FDD\u7559\u7684 ${model.recent.trackedCount ?? 0} \u6761\u53D8\u66F4\u8BB0\u5F55` : recentPending ? "\u6B63\u5728\u8BFB\u53D6\u53D8\u66F4\u8BB0\u5F55\u2026" : "\u53D8\u66F4\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nkb-overview", "data-nkb-overview": "", "aria-label": "\u77E5\u8BC6\u5E93\u6982\u89C8", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: "nkb-ov-head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookIcon, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "\u77E5\u8BC6\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u4F60\u7684\u8D44\u6599\uFF0C\u6309\u5206\u7C7B\u653E\u597D" })
      ] })
    ] }) }),
    banner,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-actions", role: "group", "aria-label": "\u8D44\u6599\u64CD\u4F5C", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-btn nkb-btn--primary nkb-ov-action",
          "data-nkb-action": "add-material",
          onClick: onAddMaterial,
          disabled: addDisabled,
          title: addHint,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlusIcon, {}),
            " \u6DFB\u52A0\u8D44\u6599"
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-btn nkb-ov-action",
          "data-nkb-action": "search-material",
          onClick: onSearch,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchIcon, {}),
            " \u641C\u7D22\u8D44\u6599"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-stats", "data-nkb-ov-stats": "", role: "group", "aria-label": "\u77E5\u8BC6\u5E93\u6570\u91CF\u6982\u89C8", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-ov-stat",
          "data-nkb-stat": "docs",
          onClick: () => onOpenEntry("all"),
          disabled: model.docsCount === null,
          "aria-label": model.docsCount === null ? "\u5168\u90E8\u8D44\u6599\u6682\u4E0D\u53EF\u7528" : `\u5168\u90E8\u8D44\u6599 ${model.docsCount} \u4EFD\uFF0C\u67E5\u770B\u5168\u90E8\u8D44\u6599`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__value", "data-nkb-stat-value": "docs", children: formatCount(model.docsCount) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__label", children: "\u5168\u90E8\u8D44\u6599" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__hint", children: "\u6765\u81EA\u77E5\u8BC6\u5E93\u5168\u91CF\u8BA1\u6570" })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-ov-stat",
          "data-nkb-stat": "projects",
          onClick: () => onOpenEntry("projects"),
          disabled: model.projectsCount === null,
          "aria-label": model.projectsCount === null ? "\u4E1A\u52A1\u9879\u76EE\u6682\u4E0D\u53EF\u7528" : `\u4E1A\u52A1\u9879\u76EE ${model.projectsCount} \u4E2A\uFF0C\u67E5\u770B\u9879\u76EE`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__value", "data-nkb-stat-value": "projects", children: formatCount(model.projectsCount) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__label", children: "\u4E1A\u52A1\u9879\u76EE" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__hint", children: "\u77E5\u8BC6\u5E93\u5185\u5DF2\u521B\u5EFA\u7684\u9879\u76EE" })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-ov-stat",
          "data-nkb-stat": "recent",
          onClick: () => onOpenEntry("recent"),
          "aria-label": `\u8FD1 ${model.recent.windowDays} \u5929\u66F4\u65B0 ${model.recent.available ? model.recent.count ?? 0 : "\u6682\u4E0D\u53EF\u7528"}\uFF0C\u67E5\u770B\u6700\u8FD1\u66F4\u65B0`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__value", "data-nkb-stat-value": "recent", children: recentValue }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nkb-ov-stat__label", children: [
              "\u8FD1 ",
              model.recent.windowDays,
              " \u5929\u66F4\u65B0"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-stat__hint", children: recentHint })
          ]
        }
      )
    ] }),
    empty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-empty-hint", role: "status", "data-nkb-overview-empty": "", children: "\u77E5\u8BC6\u5E93\u8FD8\u662F\u7A7A\u7684\u3002\u70B9\u51FB\u300C\u6DFB\u52A0\u8D44\u6599\u300D\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863\uFF0C\u6216\u5728\u672C\u5730\u628A Markdown \u653E\u8FDB\u5BF9\u5E94\u76EE\u5F55\uFF0C\u63D2\u4EF6\u4F1A\u81EA\u52A8\u7D22\u5F15\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "nkb-ov-rows", "aria-label": "\u77E5\u8BC6\u5E93\u5E38\u7528\u5206\u7C7B", children: KNOWLEDGE_ENTRIES.map((entry) => {
      const isRecent = entry.key === "recent";
      const count = model.categoryCounts[entry.key];
      const pending = isRecent && recentPending;
      const countLabel = formatCount(count, pending);
      const countText = count === null && !pending ? "\u6682\u4E0D\u53EF\u7528" : `${countLabel}${isRecent && model.recent.available ? `\uFF08\u8FD1 ${model.recent.windowDays} \u5929\uFF09` : ""}`;
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-ov-row",
          "data-nkb-entry": entry.key,
          onClick: () => onOpenEntry(entry.key),
          "aria-label": `${entry.label} ${countText}\uFF0C\u67E5\u770B`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-row__icon", "aria-hidden": "true", children: entryIcon(entry.key) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nkb-ov-row__copy", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-row__name", children: entry.label }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-row__desc", children: entry.summary })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "nkb-ov-row__meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-row__count", children: countLabel }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowIcon, {})
            ] })
          ]
        }
      ) }, entry.key);
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { className: "nkb-ov-more", "data-nkb-more": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "\u66F4\u591A\u5165\u53E3\uFF08\u603B\u63A7\u53F0 \xB7 \u6280\u80FD\u5E93\uFF09" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-more__body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: onOpenHome, "data-nkb-more-home": "", children: "\u603B\u63A7\u53F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: onOpenSkills, "data-nkb-more-skills": "", children: [
          "\u6280\u80FD\u5E93",
          model.skillsCount !== null ? `\uFF08${model.skillsCount} \u9879\u672C\u5730\u6536\u5F55\uFF09` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-more__hint", children: "\u6280\u80FD\u5E93\u53EA\u767B\u8BB0\u672C\u5730 SKILL.md \u4E0E\u7248\u672C\uFF0C\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF1B\u6587\u4EF6\u672C\u8EAB\u4E0D\u7B49\u4E8E\u5DF2\u6388\u6743\u6280\u80FD\u3002" })
      ] })
    ] })
  ] });
}
function KnowledgeUnconfiguredView({
  mode,
  onSetup
}) {
  const initialized = mode === "uninitialized";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nkb-overview", "data-nkb-overview-unconfigured": mode, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: "nkb-ov-head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookIcon, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "\u77E5\u8BC6\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u4F60\u7684\u8D44\u6599\uFF0C\u6309\u5206\u7C7B\u653E\u597D" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-state", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-state__title", children: initialized ? "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316" : "\u77E5\u8BC6\u5E93\u5C1A\u672A\u8FDE\u63A5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-state__text", children: initialized ? "\u5DF2\u9009\u597D\u77E5\u8BC6\u5E93\u4F4D\u7F6E\uFF0C\u4F46\u76EE\u5F55\u8FD8\u6CA1\u6709\u6309 11 \u5927\u76EE\u5F55\u6846\u67B6\u521D\u59CB\u5316\u3002\u7EE7\u7EED\u68C0\u67E5\u76EE\u5F55\u5E76\u786E\u8BA4\u540E\u624D\u4F1A\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002" : "\u9009\u62E9\u4E00\u4E2A\u672C\u5730\u7684\u7EDD\u5BF9\u76EE\u5F55\u4F5C\u4E3A\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\u5E76\u5C55\u793A\u5F71\u54CD\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF1B\u53D6\u6D88\u4E0D\u4F1A\u5199\u5165\u4EFB\u4F55\u6587\u4EF6\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--primary", "data-nkb-action": "setup-root", onClick: onSetup, children: initialized ? "\u7EE7\u7EED\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" })
    ] })
  ] });
}
function KnowledgeSubHeader({
  title,
  subtitle,
  onBack,
  backLabel = "\u8FD4\u56DE",
  backAttr = "data-nkb-back"
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: "nkb-sub-head", "data-nkb-sub-head": "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-sub-head__left", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-sub-back", onClick: onBack, "aria-label": backLabel, ...{ [backAttr]: "" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BackIcon, {}),
      " ",
      backLabel
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-sub-head__copy", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: title }),
      subtitle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: subtitle }) : null
    ] })
  ] }) });
}
function KnowledgeLoadingView() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nkb-overview", "data-nkb-overview-loading": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: "nkb-ov-head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookIcon, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "\u77E5\u8BC6\u5E93" }) })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-state", role: "status", "aria-live": "polite", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-spinner", "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-state__text", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" })
    ] })
  ] });
}
function KnowledgeErrorView({
  message,
  onRetry
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "nkb-overview", "data-nkb-overview-error-state": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: "nkb-ov-head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "nkb-ov-mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookIcon, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "\u77E5\u8BC6\u5E93" }) })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "nkb-ov-state", role: "alert", "data-nkb-load-error": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-state__title", children: "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "nkb-ov-state__text", children: message }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--primary", onClick: onRetry, "data-nkb-retry": "", children: "\u91CD\u8BD5\u8FDE\u63A5" })
    ] })
  ] });
}

// plugins/workbench-knowledge/src/client/index.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var name = "no996-workbench-knowledge-client";
var inject = ["slots", "layout"];
var PANEL_KEY = "no996.workbench-knowledge";
var API_PREFIX = "/api/workbench-knowledge";
var POLL_MS = 2500;
var HIDDEN_POLL_MS = 1e4;
var LONG_POLL_WAIT_MS = 2e4;
var LONG_POLL_TIMEOUT_MS = 28e3;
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
  const controller = new AbortController();
  let timedOut = false;
  let timer = null;
  const onAbort = () => {
    try {
      controller.abort();
    } catch {
    }
  };
  if (options?.signal) {
    if (options.signal.aborted) onAbort();
    else options.signal.addEventListener("abort", onAbort, { once: true });
  }
  if (options?.timeoutMs && options.timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true;
      try {
        controller.abort();
      } catch {
      }
    }, options.timeoutMs);
  }
  try {
    let response;
    try {
      response = await fetch(`${API_PREFIX}${path}`, {
        method: options?.method ?? (hasBody ? "POST" : "GET"),
        credentials: "same-origin",
        headers: hasBody ? { "content-type": "application/json" } : void 0,
        body: hasBody ? JSON.stringify(options?.body) : void 0,
        signal: controller.signal
      });
    } catch {
      if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
      if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
      throw new ApiError("\u65E0\u6CD5\u8FDE\u63A5\u5230\u77E5\u8BC6\u5E93\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D DSH Host \u4ECD\u5728\u8FD0\u884C\u3002", 0, "NETWORK_ERROR");
    }
    let text = "";
    try {
      text = await response.text();
    } catch {
      if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
      if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
      throw new ApiError("\u8BFB\u53D6\u77E5\u8BC6\u5E93\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "NETWORK_ERROR");
    }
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
      const fallback = response.status === 401 ? "\u672A\u6388\u6743\u6216\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u3002" : response.status === 403 ? "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u77E5\u8BC6\u5E93\u8DEF\u5F84\u3002" : response.status === 404 ? "\u77E5\u8BC6\u5E93\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\u3002" : response.status === 423 ? "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\u3002" : `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`;
      throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action);
    }
    return payload;
  } finally {
    if (timer) clearTimeout(timer);
    if (options?.signal) options.signal.removeEventListener("abort", onAbort);
  }
}
function describeError(error) {
  if (error instanceof ApiError) return error.code && !error.message.includes(error.code) ? `${error.message}\uFF08${error.code}\uFF09` : error.message;
  if (error instanceof Error) return error.message;
  return "\u672A\u77E5\u9519\u8BEF";
}
function errorCode(error) {
  return error instanceof ApiError ? error.code : null;
}
function errorStatus(error) {
  return error instanceof ApiError ? error.status : 0;
}
function isAbortError(error) {
  return error instanceof ApiError && error.code === "ABORTED";
}
function explainRootError(code) {
  if (!code || code === "DATA_ROOT_UNCONFIGURED") return null;
  switch (code) {
    case "DATA_ROOT_REQUIRED":
      return "\u8BF7\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002";
    case "DATA_ROOT_NOT_ABSOLUTE":
      return "\u8DEF\u5F84\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 D:/\u77E5\u8BC6\u5E93/\u8D85\u7EA7AI\u52A9\u7406\uFF09\u3002";
    case "DATA_ROOT_UNSAFE":
      return "\u8BE5\u8DEF\u5F84\u4E0D\u5B89\u5168\uFF1A\u4E0D\u80FD\u662F\u76D8\u7B26\u6839\u3001\u7528\u6237\u4E3B\u76EE\u5F55\u3001DSH \u6570\u636E\u6839\u6216\u8BB0\u5FC6\u76EE\u5F55\uFF0C\u4E5F\u4E0D\u80FD\u4E0E\u8BB0\u5FC6\u76EE\u5F55\u76F8\u4E92\u5305\u542B\u3002";
    case "DATA_ROOT_CONFLICT_MEMORY":
      return "\u8BE5\u8DEF\u5F84\u4E0E\u8BB0\u5FC6\u6570\u636E\u76EE\u5F55\u51B2\u7A81\uFF0C\u8BF7\u6362\u4E00\u4E2A\u72EC\u7ACB\u76EE\u5F55\u3002";
    case "ROOT_LOCKED":
      return "\u5F53\u524D\u5E93\u6839\u5DF2\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u53C2\u6570\u6216\u73AF\u5883\u53D8\u91CF\u9501\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u4FEE\u6539\u3002";
    default:
      return `\u8BE5\u8DEF\u5F84\u4E0D\u53EF\u7528\uFF08${code}\uFF09\u3002`;
  }
}
function formatTime(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatFullTime(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function shortHash(hash) {
  if (!hash) return "\u2014";
  const text = String(hash);
  return text.length > 16 ? `${text.slice(0, 16)}\u2026` : text;
}
function libKeyOf(m) {
  return `${m?.configured ? "1" : "0"}|${m?.root ?? ""}|${m?.libraryId ?? ""}`;
}
function canReconfigureRoot(meta) {
  if (!meta) return false;
  if (meta.settingsEditable === false) return false;
  if (meta.settingsEditable === true) return true;
  const source = meta.rootSource == null ? "" : String(meta.rootSource);
  if (source === "config" || source.startsWith("env")) return false;
  return source === "settings" || source === "workbench" || source === "" || !meta.configured;
}
function walkFiles(nodes, out = []) {
  if (!Array.isArray(nodes)) return out;
  for (const node of nodes) {
    if (!node) continue;
    if (node.type === "file") out.push(node);
    else if (node.children) walkFiles(node.children, out);
  }
  return out;
}
function walkDirs(nodes, out = []) {
  if (!Array.isArray(nodes)) return out;
  for (const node of nodes) {
    if (!node) continue;
    if (node.type === "dir") {
      out.push(node);
      if (node.children) walkDirs(node.children, out);
    }
  }
  return out;
}
function countFiles(node) {
  if (node.type === "file") return 1;
  return (node.children ?? []).reduce((sum, child) => sum + countFiles(child), 0);
}
function normalizeTemplateChildren(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) out.push(item.trim());
    else if (item && typeof item === "object" && typeof item.name === "string" && item.name.trim()) out.push(item.name.trim());
  }
  return out;
}
function changeTypeLabel(type) {
  switch (type) {
    case "added":
      return "\u65B0\u589E";
    case "updated":
      return "\u66F4\u65B0";
    case "removed":
      return "\u5220\u9664";
    case "skill-updated":
      return "\u6280\u80FD\u66F4\u65B0";
    case "skill-removed":
      return "\u6280\u80FD\u79FB\u9664";
    default:
      return type || "\u53D8\u66F4";
  }
}
function changeTypeTone(type) {
  if (type === "added") return "added";
  if (type === "removed" || type === "skill-removed") return "removed";
  return "updated";
}
function compareChanges(a, b) {
  const ra = typeof a?.revision === "number" ? a.revision : 0;
  const rb = typeof b?.revision === "number" ? b.revision : 0;
  if (ra !== rb) return rb - ra;
  const ta = String(a?.at ?? "");
  const tb = String(b?.at ?? "");
  if (ta !== tb) return tb.localeCompare(ta);
  return String(a?.rel ?? "").localeCompare(String(b?.rel ?? ""));
}
var pendingIntent = null;
var intentSubscribers = /* @__PURE__ */ new Set();
function requestKnowledgeIntent(intent) {
  pendingIntent = { ...intent ?? {}, at: Date.now() };
  for (const listener of [...intentSubscribers]) {
    try {
      listener();
    } catch {
    }
  }
}
var seenMemory = /* @__PURE__ */ new Map();
function seenStorageKey(sessionId, libKey) {
  return `no996:knowledge:seen:${sessionId}:${libKey}`;
}
function readSeen(key) {
  let raw = null;
  try {
    if (typeof window !== "undefined" && window.localStorage) raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }
  if (raw === null || raw === void 0) {
    const mem = seenMemory.get(key);
    return typeof mem === "number" && Number.isFinite(mem) ? mem : null;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return n;
}
function writeSeen(key, revision) {
  seenMemory.set(key, revision);
  try {
    if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem(key, String(revision));
  } catch {
  }
}
function KnowledgeGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M4 18.5A2.5 2.5 0 0 1 6.5 16H20" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M9 7.5h6.5M9 11h4.5" })
  ] });
}
function HomeGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M3.5 10.5 12 3.5l8.5 7" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M5.5 9.5V20h13V9.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M10 20v-5.5h4V20" })
  ] });
}
function FolderGlyph({ size = 15, open = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: open ? "M3.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h7A1.5 1.5 0 0 1 19.5 8v1" : "M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6.5Z" }),
    open ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M3.5 9h17L18.5 19.5H5L3.5 9Z" }) : null
  ] });
}
function FileGlyph({ size = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M6 3.5h8l4.5 4.5v12.5H6V3.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M14 3.5V8h4.5" })
  ] });
}
function PlusGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M12 5v14M5 12h14" }) });
}
function RefreshGlyph({ size = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M20 11a8 8 0 0 0-14.3-4.2L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.2L20 15.5M20 20v-4.5h-4.5" }) });
}
function SearchGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "11", cy: "11", r: "7" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "m20 20-3.8-3.8" })
  ] });
}
function CheckGlyph({ size = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "m4.5 12.5 5 5L19.5 7" }) });
}
function SkillGlyph({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M13 2.5 5 13h6l-1 8.5L18 11h-6l1-8.5Z" }) });
}
function BackGlyph({ size = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M15 5.5 8 12l7 6.5" }) });
}
function SetupView({ meta, mode = "setup", onDone, onCancel }) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : "";
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === "config" || String(meta?.rootSource || "").startsWith("env")));
  const [rootInput, setRootInput] = (0, import_react.useState)(initialRoot);
  const [preview, setPreview] = (0, import_react.useState)(null);
  const [busy, setBusy] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)(null);
  const [saved, setSaved] = (0, import_react.useState)(null);
  const [includeTemplates, setIncludeTemplates] = (0, import_react.useState)(false);
  const aliveRef = (0, import_react.useRef)(true);
  const seqRef = (0, import_react.useRef)(0);
  const ctrlRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      seqRef.current += 1;
      try {
        ctrlRef.current?.abort();
      } catch {
      }
    };
  }, []);
  const invalidatePreview = () => {
    seqRef.current += 1;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    ctrlRef.current = null;
    setPreview(null);
    setError(null);
    setSaved(null);
  };
  const runPreview = async () => {
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : "");
    if (!trimmed) {
      setError("\u8BF7\u5148\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002");
      setPreview(null);
      return;
    }
    seqRef.current += 1;
    const seq = seqRef.current;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setBusy("preview");
    setError(null);
    setSaved(null);
    setPreview(null);
    try {
      const result = await api("/bootstrap/preview", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 2e4 });
      if (!aliveRef.current || seq !== seqRef.current) return;
      setPreview(result);
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return;
      if (isAbortError(e)) return;
      setError(describeError(e));
    } finally {
      if (aliveRef.current && seq === seqRef.current) setBusy(null);
    }
  };
  const confirm = async () => {
    if (!preview) return;
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : "");
    if (!trimmed) {
      setError("\u8BF7\u5148\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002");
      return;
    }
    if (busy) return;
    const dirs2 = Array.isArray(preview.dirs) ? preview.dirs : [];
    const templateSubdirs = [];
    for (const d of dirs2) {
      const kids = normalizeTemplateChildren(d?.children);
      if (kids.length === 0) continue;
      for (const child of kids) templateSubdirs.push(`${d.name}/${child}`);
    }
    let body;
    if (includeTemplates) {
      body = templateSubdirs.length > 0 ? { dataRoot: trimmed, subdirs: templateSubdirs } : { dataRoot: trimmed, includeTemplates: true };
    } else {
      body = { dataRoot: trimmed, subdirs: [] };
    }
    seqRef.current += 1;
    const seq = seqRef.current;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setBusy("confirm");
    setError(null);
    setSaved(null);
    try {
      const result = mode === "reconfigure" ? await api("/config", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 3e4 }) : await api("/bootstrap/confirm", { method: "POST", body, signal: ctrl.signal, timeoutMs: 3e4 });
      if (!aliveRef.current || seq !== seqRef.current) return;
      const createdCount = Array.isArray(result?.created) ? result.created.length : 0;
      const conflictCount = Array.isArray(result?.conflicts) ? result.conflicts.length : 0;
      setSaved(mode === "reconfigure" ? "\u5DF2\u5207\u6362\u5230\u65B0\u7684\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002" : `\u521D\u59CB\u5316\u5B8C\u6210\uFF1A\u65B0\u5EFA ${createdCount} \u4E2A\u76EE\u5F55${conflictCount ? `\uFF0C\u8DF3\u8FC7 ${conflictCount} \u4E2A\u51B2\u7A81\u8DEF\u5F84` : ""}\u3002`);
      await onDone(result);
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return;
      if (isAbortError(e)) return;
      setError(describeError(e));
    } finally {
      if (aliveRef.current) setBusy(null);
    }
  };
  const dirs = preview && Array.isArray(preview.dirs) ? preview.dirs : [];
  const counts = {
    missing: dirs.filter((d) => d.status === "missing").length,
    existing: dirs.filter((d) => d.status === "existing").length,
    conflict: dirs.filter((d) => d.status === "conflict").length
  };
  let templateCount = 0;
  for (const d of dirs) {
    const fromPreview = normalizeTemplateChildren(d?.children);
    const fallback = fromPreview.length > 0 ? fromPreview : normalizeTemplateChildren((meta?.template ?? []).find((t) => t?.name === d?.name)?.children);
    templateCount += fallback.length;
  }
  const rootErrorText = explainRootError(meta?.rootError);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-setup", "data-nkb-setup": mode, "data-nkb-setup-mode": mode, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: mode === "reconfigure" ? "\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E" : meta?.configured ? "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u8BBE\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
      onCancel ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: onCancel, disabled: busy !== null, "data-nkb-setup-cancel": true, children: "\u53D6\u6D88" }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-muted nkb-small", style: { marginTop: 0 }, children: "\u77E5\u8BC6\u5E93\u662F\u4FDD\u5B58\u5728\u4F60\u7535\u8111\u4E0A\u7684 Markdown \u6587\u4EF6\u5939\uFF0C\u9075\u5FAA 11 \u5927\u76EE\u5F55\u6846\u67B6\u3002\u8BF7\u9009\u62E9\u4E00\u4E2A\u53EF\u5199\u7684\u7EDD\u5BF9\u76EE\u5F55\uFF1B\u63D2\u4EF6\u4E0D\u4F1A\u626B\u63CF\u5176\u4ED6\u76EE\u5F55\uFF0C\u4E5F\u4E0D\u4F1A\u8986\u76D6\u5DF2\u6709\u5185\u5BB9\u3002\u786E\u8BA4\u524D\u4F1A\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\uFF0C\u53EA\u6709\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u7F3A\u5931\u76EE\u5F55\u3002" }),
    rootErrorText ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--warn", role: "alert", "data-nkb-root-error": true, children: rootErrorText }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-setup__form", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "input",
        {
          className: "nkb-input",
          value: rootInput,
          onChange: (e) => {
            setRootInput(e.target.value);
            invalidatePreview();
          },
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (busy === null) void runPreview();
            }
          },
          placeholder: "\u4F8B\u5982 D:/\u6211\u7684\u77E5\u8BC6\u5E93/\u8D85\u7EA7AI\u52A9\u7406",
          "aria-label": "\u77E5\u8BC6\u5E93\u76EE\u5F55\u8DEF\u5F84",
          "data-nkb-root-input": true,
          autoComplete: "off",
          spellCheck: false,
          disabled: rootLocked || busy !== null
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn", onClick: () => void runPreview(), disabled: busy !== null || !(rootInput.trim() || meta?.root), "data-nkb-preview-btn": true, "aria-label": "\u68C0\u67E5\u77E5\u8BC6\u5E93\u76EE\u5F55", children: [
        busy === "preview" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-spinner", "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FolderGlyph, {}),
        " \u68C0\u67E5\u76EE\u5F55"
      ] })
    ] }),
    rootLocked ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nkb-muted nkb-small", style: { marginBottom: 0 }, children: [
      "\u5F53\u524D\u76EE\u5F55\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-mono", children: meta.root }),
      "\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u4E2D\u4FEE\u6539\uFF1B\u4ECD\u53EF\u53EA\u8BFB\u68C0\u67E5\u5F53\u524D\u76EE\u5F55\u3002"
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-nkb-setup-error": true, style: { marginTop: 10 }, children: error }) : null,
    saved ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--ok", role: "status", style: { marginTop: 10 }, children: saved }) : null,
    preview ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-preview", "data-nkb-preview": true, style: { marginTop: 12 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nkb-small", "data-nkb-preview-summary": true, style: { marginTop: 0 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-mono", children: preview.root }),
        " ",
        preview.rootExists ? "\u5DF2\u5B58\u5728\uFF0C\u5C06\u53EA\u8865\u5145\u7F3A\u5C11\u7684\u76EE\u5F55\u5E76\u4FDD\u7559\u5DF2\u6709\u6587\u4EF6\u3002" : "\u5C1A\u4E0D\u5B58\u5728\uFF0C\u786E\u8BA4\u540E\u521B\u5EFA\u3002"
      ] }),
      preview.rootExists && preview.rootIsDir === false ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--error", role: "alert", children: "\u8BE5\u8DEF\u5F84\u5DF2\u5B58\u5728\u540C\u540D\u6587\u4EF6\u800C\u4E0D\u662F\u76EE\u5F55\uFF0C\u65E0\u6CD5\u4F5C\u4E3A\u77E5\u8BC6\u5E93\u6839\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-preview__summary", style: { marginTop: 8 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-status", "data-nkb-count-missing": true, children: [
          "\u5C06\u521B\u5EFA ",
          counts.missing
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-status nkb-status--ok", "data-nkb-count-existing": true, children: [
          "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559 ",
          counts.existing
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: `nkb-status ${counts.conflict > 0 ? "nkb-status--danger" : ""}`, "data-nkb-count-conflict": true, children: [
          "\u51B2\u7A81 ",
          counts.conflict
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-dir-list", style: { marginTop: 10 }, role: "list", "aria-label": "\u5C06\u68C0\u67E5\u7684 11 \u4E2A\u4E00\u7EA7\u76EE\u5F55", children: dirs.map((d) => {
        const status = d?.status === "existing" || d?.status === "conflict" ? d.status : "missing";
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { role: "listitem", className: `nkb-dir ${status === "conflict" ? "nkb-dir--conflict" : ""}`, "data-nkb-dir": d.name, "data-dir-status": status, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-dir__name", children: d.name }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-dir__desc", children: d.desc })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `nkb-status ${status === "conflict" ? "nkb-status--danger" : status === "existing" ? "nkb-status--ok" : ""}`, children: status === "conflict" ? "\u540C\u540D\u6587\u4EF6\u51B2\u7A81" : status === "existing" ? "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559" : "\u5C06\u521B\u5EFA" })
        ] }, d.name);
      }) }),
      counts.conflict > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", role: "note", "data-nkb-conflict-note": true, style: { marginTop: 8 }, children: [
        "\u6709 ",
        counts.conflict,
        " \u4E2A\u8DEF\u5F84\u88AB\u540C\u540D\u6587\u4EF6\u5360\u7528\uFF1A\u786E\u8BA4\u540E\u4F1A\u8DF3\u8FC7\u8FD9\u4E9B\u8DEF\u5F84\uFF0C\u7EDD\u4E0D\u8986\u76D6\u6216\u5220\u9664\u5DF2\u6709\u6587\u4EF6\uFF1B\u5982\u9700\u81EA\u52A8\u521B\u5EFA\uFF0C\u8BF7\u5148\u624B\u52A8\u79FB\u8D70\u540C\u540D\u6587\u4EF6\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "nkb-row nkb-small nkb-check", style: { marginTop: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: includeTemplates, onChange: (e) => setIncludeTemplates(e.target.checked), "data-nkb-include-templates": true, disabled: busy !== null }),
        "\u540C\u65F6\u521B\u5EFA\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\uFF08\u53EF\u9009\uFF0C\u9ED8\u8BA4\u8DF3\u8FC7\uFF09"
      ] }),
      includeTemplates ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-muted nkb-small", "data-nkb-template-hint": true, style: { marginTop: 4 }, children: templateCount > 0 ? `\u5C06\u989D\u5916\u8865\u5145 ${templateCount} \u4E2A\u4E8C\u7EA7\u76EE\u5F55\uFF0C\u540C\u6837\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002` : "\u5C06\u4E3A\u5404\u4E00\u7EA7\u76EE\u5F55\u8865\u5145\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\uFF08\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF09\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", style: { marginTop: 12 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--primary", onClick: () => void confirm(), disabled: busy !== null, "data-nkb-confirm-btn": true, children: [
          busy === "confirm" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-spinner", "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CheckGlyph, {}),
          " ",
          busy === "confirm" ? "\u5904\u7406\u4E2D\u2026" : mode === "reconfigure" ? preview.rootExists ? "\u5207\u6362\u5230\u6B64\u76EE\u5F55" : "\u5207\u6362\u5E76\u8FDB\u5165\u521D\u59CB\u5316" : preview.rootExists ? "\u786E\u8BA4\u5E76\u8FDE\u63A5\u6B64\u76EE\u5F55" : "\u786E\u8BA4\u5E76\u521D\u59CB\u5316\u77E5\u8BC6\u5E93"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted nkb-small", children: "\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u5199\u4EFB\u4F55\u5DF2\u6709\u6587\u4EF6\u3002" })
      ] })
    ] }) : null
  ] }) });
}
function TreeBranch({ node, depth, currentRel, onOpenFile }) {
  const [open, setOpen] = (0, import_react.useState)(depth === 0 && (node.children?.length ?? 0) > 0);
  const files = countFiles(node);
  if (node.type === "file") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        className: "nkb-tree__file",
        "aria-current": currentRel === node.rel ? "true" : void 0,
        onClick: () => onOpenFile(node.rel),
        title: node.rel,
        "data-nkb-tree-file": node.rel,
        children: [
          node.kind === "document" ? "\xB7 " : "\u25E6 ",
          node.name
        ]
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-tree__group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        className: "nkb-tree__row",
        "aria-expanded": open,
        "aria-label": `${node.name} \u76EE\u5F55\uFF0C${open ? "\u5DF2\u5C55\u5F00" : "\u5DF2\u6536\u8D77"}`,
        onClick: () => setOpen((v) => !v),
        title: node.rel || node.name,
        "data-nkb-tree-dir": node.rel || node.name,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "aria-hidden": "true", style: { width: 10, display: "inline-block", flex: "none" }, children: open ? "\u25BE" : "\u25B8" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FolderGlyph, { open }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-tree__name", children: node.name }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-tree__count", children: files || "" })
        ]
      }
    ),
    open && node.children && node.children.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-tree__children", children: node.children.map((child) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(TreeBranch, { node: child, depth: depth + 1, currentRel, onOpenFile }, child.rel)) }) : null
  ] });
}
function EditorPane({ editor, saving, busy, readOnly, saveError, notice, projectOf, allDirs, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }) {
  const [moveOpen, setMoveOpen] = (0, import_react.useState)(false);
  const [moveDir, setMoveDir] = (0, import_react.useState)("");
  const [moveName, setMoveName] = (0, import_react.useState)("");
  const [moving, setMoving] = (0, import_react.useState)(false);
  (0, import_react.useEffect)(() => {
    setMoveOpen(false);
    setMoving(false);
  }, [editor?.rel]);
  if (!editor) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-editor-empty": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u9009\u62E9\u5DE6\u4FA7\u6587\u6863\u5F00\u59CB\u9605\u8BFB\u6216\u7F16\u8F91" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4E5F\u53EF\u4EE5\u76F4\u63A5\u5728\u672C\u5730\u7528\u4EFB\u610F\u7F16\u8F91\u5668\u4FEE\u6539\u6587\u4EF6\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u66F4\u65B0\u3002" })
    ] });
  }
  const originalDir = editor.rel.includes("/") ? editor.rel.slice(0, editor.rel.lastIndexOf("/")) : "";
  const mode = editor.loading ? "loading" : editor.binary ? "binary" : editor.tooLarge ? "too-large" : !editor.editable ? "unsupported" : readOnly ? "locked" : "editable";
  const canMove = mode === "editable" && !editor.dirty;
  const openMove = () => {
    setMoveDir(originalDir);
    setMoveName(editor.rel.split("/").pop() || "");
    setMoveOpen((v) => !v);
  };
  const submitMove = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (moving) return;
    setMoving(true);
    try {
      const ok = await onMove(moveDir, moveName);
      if (ok) setMoveOpen(false);
    } finally {
      setMoving(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-editor", "data-nkb-editor": editor.rel, "data-nkb-editor-mode": mode, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-editor__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-editor__title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-back", onClick: onBack, "aria-label": "\u8FD4\u56DE\u8D44\u6599\u5217\u8868", "data-nkb-back": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(BackGlyph, {}),
          " \u8FD4\u56DE\u5217\u8868"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { minWidth: 0 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-editor__path", "data-nkb-editor-path": true, children: editor.rel }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-small nkb-muted", style: { marginTop: 3 }, children: [
            editor.loading ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status", children: "\u8F7D\u5165\u4E2D\u2026" }) : editor.dirty ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-dirty": true, children: "\u6709\u672A\u4FDD\u5B58\u66F4\u6539" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-status nkb-status--ok", "data-nkb-saved": true, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CheckGlyph, { size: 12 }),
              " \u5DF2\u4FDD\u5B58"
            ] }),
            projectOf ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
              "\u5C5E\u4E8E\u9879\u76EE\uFF1A",
              projectOf.name
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4FEE\u6539\u540E\u81EA\u52A8\u5237\u65B0\u76EE\u5F55\u4E0E\u7D22\u5F15" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-editor__actions", children: [
        projectOf && onSetDelivery ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: onSetDelivery, disabled: busy || readOnly || editor.loading || editor.dirty, title: editor.dirty ? "\u8BF7\u5148\u4FDD\u5B58\u8349\u7A3F" : "\u8BBE\u4E3A\u8BE5\u9879\u76EE\u7684\u6700\u65B0\u4EA4\u4ED8", "data-nkb-set-delivery": true, children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: openMove, disabled: !canMove || busy || moving, title: editor.dirty ? "\u8BF7\u5148\u4FDD\u5B58\u6216\u653E\u5F03\u8349\u7A3F" : void 0, "data-nkb-open-move": true, "aria-expanded": moveOpen, children: "\u79FB\u52A8" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--danger", onClick: onDelete, disabled: !editor.editable || busy || editor.loading || readOnly, "data-nkb-delete": true, "aria-label": `\u5220\u9664 ${editor.rel}`, children: "\u5220\u9664" })
      ] })
    ] }),
    notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--ok", role: "status", "data-nkb-editor-notice": true, children: notice }) : null,
    saveError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-nkb-save-error": true, children: saveError }) : null,
    editor.conflict ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", role: "alert", "data-nkb-conflict": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A" }),
      "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u672A\u8986\u76D6\u78C1\u76D8\u7248\u672C\u3002",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", style: { marginLeft: 8 }, onClick: onReload, "data-nkb-reload-disk": true, children: "\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\uFF08\u653E\u5F03\u8349\u7A3F\uFF09" })
    ] }) : null,
    moveOpen ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("form", { className: "nkb-move", onSubmit: (e) => void submitMove(e), "data-nkb-move-form": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "nkb-small nkb-row", children: [
          "\u76EE\u6807\u76EE\u5F55",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { className: "nkb-input", value: moveDir, onChange: (e) => setMoveDir(e.target.value), "aria-label": "\u79FB\u52A8\u76EE\u6807\u76EE\u5F55", "data-nkb-move-dir": true, style: { flex: 1, minWidth: 160 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55" }),
            allDirs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: d.rel, children: d.rel }, d.rel)),
            moveDir && !allDirs.some((d) => d.rel === moveDir) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: moveDir, children: moveDir }) : null
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", value: moveName, onChange: (e) => setMoveName(e.target.value), "aria-label": "\u79FB\u52A8\u540E\u7684\u6587\u4EF6\u540D", "data-nkb-move-name": true, style: { minWidth: 140 } }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "submit", className: "nkb-btn nkb-btn--sm nkb-btn--primary", disabled: moving || busy || !moveDir, "data-nkb-move-confirm": true, children: moving ? "\u79FB\u52A8\u4E2D\u2026" : "\u786E\u8BA4\u79FB\u52A8" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => setMoveOpen(false), disabled: moving, children: "\u53D6\u6D88" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-muted nkb-small", style: { margin: "6px 0 0" }, children: "\u79FB\u52A8\u524D\u4F1A\u518D\u6B21\u786E\u8BA4\uFF1B\u6587\u6863 ID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002" })
    ] }) : null,
    mode === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-spinner", "aria-hidden": "true" }),
      " \u6B63\u5728\u8F7D\u5165\u2026"
    ] }) : mode === "binary" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-editor-notice-binary": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u4E8C\u8FDB\u5236\u6216\u975E\u6587\u672C\u6587\u4EF6" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u5DF2\u5728\u77E5\u8BC6\u5E93\u4E2D\u767B\u8BB0\uFF0C\u5F53\u524D\u53EA\u8BFB\u5C55\u793A\uFF1B\u8BF7\u7528\u672C\u5730\u5E94\u7528\u6253\u5F00\u539F\u6587\u4EF6\u3002" })
    ] }) : mode === "too-large" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-editor-notice-too-large": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u6587\u6863\u8D85\u8FC7 1 MiB" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4E3A\u907F\u514D\u5361\u987F\u6682\u4E0D\u5728\u9762\u677F\u5185\u5C55\u793A\uFF0C\u53EF\u76F4\u63A5\u7528\u672C\u5730\u7F16\u8F91\u5668\u6253\u5F00\u3002" })
    ] }) : mode === "unsupported" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "nkb-textarea nkb-editor__textarea", readOnly: true, value: editor.content, "aria-label": "\u6587\u6863\u5185\u5BB9\uFF08\u53EA\u8BFB\uFF09", "data-nkb-textarea": true }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg", "data-nkb-editor-notice-unsupported": true, children: "\u6B64\u7C7B\u578B\u4EC5\u652F\u6301\u53EA\u8BFB\u9884\u89C8\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u7F16\u8F91\u3002" })
    ] }) : mode === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "nkb-textarea nkb-editor__textarea", readOnly: true, value: editor.content, "aria-label": "\u6587\u6863\u5185\u5BB9\uFF08\u53EA\u8BFB\uFF09", "data-nkb-textarea": true }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--warn", "data-nkb-editor-notice-locked": true, children: "\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF09\uFF0C\u53EF\u4EE5\u67E5\u770B\u4F46\u4E0D\u80FD\u4FDD\u5B58\u4FEE\u6539\u3002" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "textarea",
        {
          className: "nkb-textarea nkb-editor__textarea",
          value: editor.content,
          onChange: (e) => onChange(e.target.value),
          "aria-label": "\u6587\u6863\u5185\u5BB9",
          "data-nkb-textarea": true,
          spellCheck: false
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-row--between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted nkb-small", children: "\u652F\u6301 Markdown / YAML Frontmatter\uFF1B\u4FDD\u5B58\u524D\u4F1A\u6821\u9A8C\u6587\u4EF6\u54C8\u5E0C\uFF0C\u5916\u90E8\u4FEE\u6539\u4F1A\u4EA7\u751F 409 \u51B2\u7A81\u800C\u4E0D\u4F1A\u8986\u76D6\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: onDiscard, disabled: saving || busy || !editor.dirty, "data-nkb-discard": true, children: "\u653E\u5F03\u66F4\u6539" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--primary nkb-btn--sm", onClick: onSave, disabled: saving || busy || !editor.dirty, "data-nkb-save": true, children: [
            saving ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-spinner", "aria-hidden": "true" }) : null,
            " ",
            saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u6587\u6863"
          ] })
        ] })
      ] })
    ] })
  ] });
}
function KnowledgePanel({ layout }) {
  const [meta, setMeta] = (0, import_react.useState)(null);
  const [tree, setTree] = (0, import_react.useState)([]);
  const [projects, setProjects] = (0, import_react.useState)([]);
  const [skills, setSkills] = (0, import_react.useState)([]);
  const [loading, setLoading] = (0, import_react.useState)(true);
  const [loadError, setLoadError] = (0, import_react.useState)(null);
  const [tab, setTab] = (0, import_react.useState)("home");
  const [view, setView] = (0, import_react.useState)("overview");
  const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("all");
  const [showSetup, setShowSetup] = (0, import_react.useState)(false);
  const [notice, setNotice] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)(null);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [editor, setEditor] = (0, import_react.useState)(null);
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [saveError, setSaveError] = (0, import_react.useState)(null);
  const [editorNotice, setEditorNotice] = (0, import_react.useState)(null);
  const [query, setQuery] = (0, import_react.useState)("");
  const [includeArchive, setIncludeArchive] = (0, import_react.useState)(false);
  const [results, setResults] = (0, import_react.useState)(null);
  const [searching, setSearching] = (0, import_react.useState)(false);
  const [newDocDir, setNewDocDir] = (0, import_react.useState)("");
  const [newDocName, setNewDocName] = (0, import_react.useState)("");
  const [showNewDoc, setShowNewDoc] = (0, import_react.useState)(false);
  const [newProject, setNewProject] = (0, import_react.useState)({ name: "", category: "", owner: "", goal: "", next: "" });
  const [deliveryPick, setDeliveryPick] = (0, import_react.useState)({});
  const [expanding, setExpanding] = (0, import_react.useState)(false);
  const [reconfiguring, setReconfiguring] = (0, import_react.useState)(false);
  const [changeLog, setChangeLog] = (0, import_react.useState)([]);
  const [changeLogReset, setChangeLogReset] = (0, import_react.useState)(false);
  const [changeLogState, setChangeLogState] = (0, import_react.useState)("idle");
  const [syncError, setSyncError] = (0, import_react.useState)(null);
  const [lastRefreshOkAt, setLastRefreshOkAt] = (0, import_react.useState)(null);
  const [mobileDetail, setMobileDetail] = (0, import_react.useState)(false);
  const [focusProjectId, setFocusProjectId] = (0, import_react.useState)(null);
  const [intentTick, setIntentTick] = (0, import_react.useState)(0);
  const metaRef = (0, import_react.useRef)(null);
  const rootRef = (0, import_react.useRef)(null);
  const returnFocusRef = (0, import_react.useRef)(null);
  const pendingFocusRef = (0, import_react.useRef)(null);
  const revRef = (0, import_react.useRef)(-1);
  const keyRef = (0, import_react.useRef)(null);
  const genRef = (0, import_react.useRef)(0);
  const aliveRef = (0, import_react.useRef)(true);
  const reloadingRef = (0, import_react.useRef)(false);
  const reloadQueuedRef = (0, import_react.useRef)(false);
  const opControllersRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
  const editorRef = (0, import_react.useRef)(null);
  const queryRef = (0, import_react.useRef)(query);
  const includeArchiveRef = (0, import_react.useRef)(includeArchive);
  const tabRef = (0, import_react.useRef)(tab);
  const newProjectRef = (0, import_react.useRef)(newProject);
  const tabStatesRef = (0, import_react.useRef)({});
  const searchSeqRef = (0, import_react.useRef)(0);
  const resultsRef = (0, import_react.useRef)(null);
  const runSearchRef = (0, import_react.useRef)(null);
  const openDocSeqRef = (0, import_react.useRef)(0);
  const editorSyncSeqRef = (0, import_react.useRef)(0);
  const savingRef = (0, import_react.useRef)(false);
  const busyRef = (0, import_react.useRef)(false);
  const logMapRef = (0, import_react.useRef)(/* @__PURE__ */ new Map());
  editorRef.current = editor;
  queryRef.current = query;
  includeArchiveRef.current = includeArchive;
  resultsRef.current = results;
  tabRef.current = tab;
  newProjectRef.current = newProject;
  busyRef.current = busy;
  (0, import_react.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      genRef.current += 1;
      for (const ctrl of opControllersRef.current) {
        try {
          ctrl.abort();
        } catch {
        }
      }
      opControllersRef.current.clear();
    };
  }, []);
  (0, import_react.useEffect)(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  (0, import_react.useEffect)(() => {
    if (!editorNotice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setEditorNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [editorNotice]);
  const editorDirty = Boolean(editor?.dirty);
  (0, import_react.useEffect)(() => {
    if (!editorDirty || typeof window === "undefined") return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editorDirty]);
  const resetForLibrarySwitch = (0, import_react.useCallback)(() => {
    genRef.current += 1;
    for (const ctrl of opControllersRef.current) {
      try {
        ctrl.abort();
      } catch {
      }
    }
    opControllersRef.current.clear();
    revRef.current = -1;
    logMapRef.current = /* @__PURE__ */ new Map();
    searchSeqRef.current += 1;
    openDocSeqRef.current += 1;
    editorSyncSeqRef.current += 1;
    setTree([]);
    setProjects([]);
    setSkills([]);
    setEditor(null);
    setResults(null);
    setChangeLog([]);
    setChangeLogReset(false);
    setChangeLogState("idle");
    setView("overview");
    setCategoryFilter("all");
    setShowSetup(false);
    setError(null);
    setNotice(null);
    setSaveError(null);
    setEditorNotice(null);
    setSyncError(null);
    setReconfiguring(false);
    setShowNewDoc(false);
    setSearching(false);
    setBusy(false);
    setSaving(false);
    setExpanding(false);
    setDeliveryPick({});
    setQuery("");
    setIncludeArchive(false);
    setMobileDetail(false);
    setFocusProjectId(null);
    setNewDocDir("");
    setNewDocName("");
  }, []);
  const mergeChanges = (0, import_react.useCallback)((incoming) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    const map = logMapRef.current;
    let added = false;
    for (const change of incoming) {
      if (!change || typeof change !== "object" || !change.type || !change.rel) continue;
      const key = `${change.revision ?? ""}|${change.type}|${change.rel}|${change.at ?? ""}`;
      if (!map.has(key)) {
        map.set(key, change);
        added = true;
      }
    }
    if (!added) return;
    const merged = Array.from(map.values()).sort(compareChanges).slice(0, 300);
    setChangeLog(merged);
  }, []);
  const fetchChangeHistory = (0, import_react.useCallback)(async (gen) => {
    if (aliveRef.current && gen === genRef.current) {
      setChangeLogState((prev) => prev === "ready" ? prev : "loading");
    }
    try {
      const res = await api("/changes?since=0&wait=0&all=1", { timeoutMs: 15e3 });
      if (!aliveRef.current || gen !== genRef.current) return;
      const changes = Array.isArray(res?.changes) ? res.changes : [];
      if (changes.length > 0) mergeChanges(changes);
      const resetEmpty = Boolean(res?.reset) && changes.length === 0;
      setChangeLogReset(resetEmpty);
      setChangeLogState("ready");
      if (resetEmpty && logMapRef.current.size === 0) {
        const rev = typeof res?.revision === "number" ? res.revision : revRef.current;
        if (rev > 0) {
          try {
            const back = await api(`/changes?since=${Math.max(0, rev - 1)}&wait=0`, { timeoutMs: 15e3 });
            if (aliveRef.current && gen === genRef.current && Array.isArray(back?.changes)) mergeChanges(back.changes);
          } catch {
          }
        }
      }
    } catch {
      if (aliveRef.current && gen === genRef.current) setChangeLogState("error");
    }
  }, [mergeChanges]);
  const refreshEditorFromDisk = (0, import_react.useCallback)(async (gen) => {
    const cur = editorRef.current;
    if (!cur || cur.loading || cur.dirty) return;
    if (cur.binary || cur.tooLarge || !cur.editable) return;
    const seq = ++editorSyncSeqRef.current;
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return;
      const now = editorRef.current;
      if (!now || now.rel !== cur.rel || now.dirty) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false
      });
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return;
      if (errorStatus(e) === 404) {
        const now = editorRef.current;
        if (now && now.rel === cur.rel && !now.dirty) {
          setEditor(null);
          setEditorNotice("\u5F53\u524D\u6253\u5F00\u7684\u6587\u6863\u5DF2\u5728\u5916\u90E8\u5220\u9664\uFF0C\u5DF2\u5173\u95ED\u7F16\u8F91\u533A\u3002");
        }
      }
    }
  }, []);
  const doReload = (0, import_react.useCallback)(async () => {
    const gen = genRef.current;
    let fetched;
    try {
      fetched = await Promise.all([
        api("/meta", { timeoutMs: 12e3 }),
        api("/tree", { timeoutMs: 15e3 }),
        api("/projects", { timeoutMs: 15e3 }),
        api("/skills", { timeoutMs: 15e3 })
      ]);
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return;
      if (isAbortError(e)) return;
      const msg = describeError(e);
      setSyncError(msg);
      if (metaRef.current === null) {
        setLoadError(msg);
        setLoading(false);
      } else setLoadError(msg);
      return;
    }
    if (!aliveRef.current || gen !== genRef.current) return;
    const [m, t, p, s] = fetched;
    const key = libKeyOf(m);
    if (keyRef.current !== null && key !== keyRef.current) {
      resetForLibrarySwitch();
      keyRef.current = key;
    } else {
      keyRef.current = key;
    }
    if (!aliveRef.current) return;
    const activeGen = genRef.current;
    metaRef.current = m;
    setMeta(m);
    setLoading(false);
    setLoadError(null);
    setSyncError(null);
    setLastRefreshOkAt((/* @__PURE__ */ new Date()).toISOString());
    if (m && m.configured && m.initialized) {
      setTree(Array.isArray(t?.children) ? t.children : []);
      setProjects(Array.isArray(p?.projects) ? p.projects : []);
      setSkills(Array.isArray(s?.skills) ? s.skills : []);
      revRef.current = typeof m.revision === "number" ? m.revision : 0;
      void fetchChangeHistory(activeGen);
      void refreshEditorFromDisk(activeGen);
      if (resultsRef.current !== null && queryRef.current.trim()) void runSearchRef.current?.();
    } else {
      revRef.current = -1;
      setTree([]);
      setProjects([]);
      setSkills([]);
    }
  }, [fetchChangeHistory, refreshEditorFromDisk, resetForLibrarySwitch]);
  const reloadAll = (0, import_react.useCallback)(async function reloadAllFn(_reason) {
    if (!aliveRef.current) return;
    if (reloadingRef.current) {
      reloadQueuedRef.current = true;
      return;
    }
    reloadingRef.current = true;
    try {
      await doReload();
    } finally {
      reloadingRef.current = false;
      if (reloadQueuedRef.current && aliveRef.current) {
        reloadQueuedRef.current = false;
        void reloadAllFn("queued");
      } else {
        reloadQueuedRef.current = false;
      }
    }
  }, [doReload]);
  const mergeStatus = (0, import_react.useCallback)((res) => {
    const prev = metaRef.current;
    if (!prev || !res || typeof res !== "object") return;
    const next = { ...prev };
    let changed = false;
    for (const k of ["lastScanAt", "lastChangeAt", "watcher", "missingRoot", "initialized"]) {
      if (res[k] !== void 0 && next[k] !== res[k]) {
        next[k] = res[k];
        changed = true;
      }
    }
    if (changed) {
      metaRef.current = next;
      setMeta(next);
    }
  }, []);
  const applyMeta = (0, import_react.useCallback)((m) => {
    if (!aliveRef.current || !m || typeof m !== "object") return;
    const prev = metaRef.current;
    const nextKey = libKeyOf(m);
    const prevKey = keyRef.current;
    const switched = prevKey !== null && nextKey !== prevKey;
    const first = prevKey === null;
    if (switched) resetForLibrarySwitch();
    keyRef.current = nextKey;
    metaRef.current = m;
    let same = false;
    try {
      same = Boolean(prev) && JSON.stringify(prev) === JSON.stringify(m);
    } catch {
      same = false;
    }
    if (!same || switched) setMeta(m);
    setLoading(false);
    setLoadError(null);
    setSyncError(null);
    const usable = Boolean(m.configured && m.initialized);
    if (!usable) {
      const hadLibrary = Boolean(prev && prev.configured && prev.initialized);
      if (switched || first || hadLibrary) {
        if (hadLibrary) {
          genRef.current += 1;
          logMapRef.current = /* @__PURE__ */ new Map();
          setChangeLog([]);
          setChangeLogReset(false);
          setChangeLogState("idle");
          setView("overview");
          setCategoryFilter("all");
          setShowSetup(false);
        }
        revRef.current = -1;
        setTree([]);
        setProjects([]);
        setSkills([]);
        setEditor(null);
        setResults(null);
      }
      return;
    }
    if (switched || first || revRef.current !== m.revision) {
      void reloadAll(switched ? "switch" : first ? "init" : "revision");
    }
  }, [reloadAll, resetForLibrarySwitch]);
  (0, import_react.useEffect)(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await api("/meta", { timeoutMs: 12e3 });
        if (!aliveRef.current || cancelled) return;
        applyMeta(m);
      } catch (e) {
        if (!aliveRef.current || cancelled) return;
        setLoadError(describeError(e));
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyMeta]);
  const ready = Boolean(meta && meta.configured && meta.initialized);
  const readyKey = ready && meta ? libKeyOf(meta) : "none";
  (0, import_react.useEffect)(() => {
    if (!ready) return;
    let cancelled = false;
    let longController = null;
    let metaTimer = null;
    let sleepTimer = null;
    let waking = null;
    const isHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
    const sleep = (ms) => new Promise((resolve) => {
      waking = resolve;
      sleepTimer = setTimeout(() => {
        waking = null;
        sleepTimer = null;
        resolve();
      }, ms);
    });
    const wake = () => {
      if (waking) {
        const w = waking;
        waking = null;
        w();
      }
      if (sleepTimer) {
        clearTimeout(sleepTimer);
        sleepTimer = null;
      }
    };
    const longPoll = async () => {
      while (!cancelled && aliveRef.current) {
        if (isHidden()) {
          await sleep(2e3);
          continue;
        }
        const since = revRef.current >= 0 ? revRef.current : 0;
        const ctrl = new AbortController();
        longController = ctrl;
        const started = Date.now();
        try {
          const res = await api(`/changes?since=${encodeURIComponent(String(since))}&wait=${LONG_POLL_WAIT_MS}`, { signal: ctrl.signal, timeoutMs: LONG_POLL_TIMEOUT_MS });
          if (cancelled || !aliveRef.current) break;
          if (!res || typeof res !== "object") {
            await sleep(1800);
            continue;
          }
          if (Array.isArray(res.changes) && res.changes.length > 0) mergeChanges(res.changes);
          const respRev = typeof res.revision === "number" ? res.revision : since;
          if (res.reset === true || respRev !== since) {
            await reloadAll("changes");
          } else {
            mergeStatus(res);
          }
          if (Date.now() - started < 800) await sleep(1600);
        } catch (e) {
          if (cancelled || !aliveRef.current) break;
          if (isAbortError(e)) {
            await sleep(250);
            continue;
          }
          await sleep(2e3);
        } finally {
          if (longController === ctrl) longController = null;
        }
      }
    };
    const metaTick = async () => {
      if (cancelled || !aliveRef.current) return;
      try {
        const m = await api("/meta", { timeoutMs: 12e3 });
        if (cancelled || !aliveRef.current) return;
        applyMeta(m);
      } catch (e) {
        if (cancelled || !aliveRef.current) return;
        if (!isAbortError(e)) {
          const msg = describeError(e);
          setSyncError(msg);
          setLoadError(msg);
        }
      }
      if (!cancelled && aliveRef.current) {
        metaTimer = setTimeout(() => {
          void metaTick();
        }, isHidden() ? HIDDEN_POLL_MS : POLL_MS);
      }
    };
    const onVisibility = () => {
      if (cancelled) return;
      if (isHidden()) {
        wake();
        try {
          longController?.abort();
        } catch {
        }
      } else {
        wake();
        try {
          longController?.abort();
        } catch {
        }
        void reloadAll("visible");
      }
    };
    void longPoll();
    metaTimer = setTimeout(() => {
      void metaTick();
    }, POLL_MS);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      wake();
      if (metaTimer) clearTimeout(metaTimer);
      if (sleepTimer) clearTimeout(sleepTimer);
      try {
        longController?.abort();
      } catch {
      }
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, readyKey, reloadAll, applyMeta, mergeChanges, mergeStatus]);
  const openDoc = (0, import_react.useCallback)(async (rel) => {
    if (!rel) return;
    const cur = editorRef.current;
    if (cur && cur.rel === rel && !cur.loading) {
      setTab("library");
      setMobileDetail(true);
      setError(null);
      return;
    }
    if (cur && cur.dirty && cur.rel !== rel) {
      if (typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u5207\u6362\u5230\u5176\u4ED6\u6587\u6863\u5C06\u4E22\u5931\u8349\u7A3F\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    }
    const gen = genRef.current;
    const seq = ++openDocSeqRef.current;
    setTab("library");
    setMobileDetail(true);
    setError(null);
    setNotice(null);
    setSaveError(null);
    setEditorNotice(null);
    setEditor({ rel, content: "", saved: "", hash: "", editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false });
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false
      });
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      if (isAbortError(e)) return;
      setEditor(null);
      setError(describeError(e));
    }
  }, []);
  const reloadDoc = (0, import_react.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur) return;
    const gen = genRef.current;
    const seq = ++openDocSeqRef.current;
    setSaveError(null);
    setError(null);
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false
      });
      setEditorNotice("\u5DF2\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\u3002");
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      if (isAbortError(e)) return;
      if (errorStatus(e) === 404 || errorCode(e) === "DOCUMENT_NOT_FOUND") {
        setEditor(null);
        setError("\u6587\u6863\u5DF2\u4E0D\u5B58\u5728\uFF08\u53EF\u80FD\u5DF2\u88AB\u79FB\u52A8\u6216\u5220\u9664\uFF09\u3002");
      } else {
        setError(describeError(e));
      }
    }
  }, []);
  const handleOpFailure = (0, import_react.useCallback)((e) => {
    if (isAbortError(e)) return;
    setError(describeError(e));
    if (errorStatus(e) === 423 || errorCode(e) === "LIBRARY_LOCKED") void reloadAll("lock");
  }, [reloadAll]);
  const saveDoc = (0, import_react.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur || !cur.dirty || savingRef.current) return;
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF09\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u3002");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    setEditorNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/save", { method: "POST", body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } });
      if (!aliveRef.current || gen !== genRef.current) return;
      const now = editorRef.current;
      if (!now || now.rel !== cur.rel) return;
      const stillSame = now.content === cur.content;
      setEditor({ ...now, saved: cur.content, hash: res?.hash ?? now.hash, dirty: !stillSame, conflict: false });
      setEditorNotice("\u5DF2\u4FDD\u5B58\u3002\u76EE\u5F55\u3001\u641C\u7D22\u3001\u603B\u63A7\u53F0\u4E0E\u4F1A\u8BDD\u53F3\u680F\u5C06\u81EA\u52A8\u66F4\u65B0\u3002");
      setNotice("\u5DF2\u4FDD\u5B58\u3002\u76EE\u5F55\u3001\u641C\u7D22\u4E0E\u603B\u63A7\u53F0\u5DF2\u81EA\u52A8\u66F4\u65B0\u3002");
      const returnedRevision = typeof res?.revision === "number" ? res.revision : null;
      if (returnedRevision !== null) {
        revRef.current = Math.max(revRef.current, returnedRevision);
      }
      await reloadAll("write");
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return;
      if (isAbortError(e)) return;
      const code = errorCode(e);
      const status = errorStatus(e);
      if (status === 409 || code === "HASH_CONFLICT" || code === "DOCUMENT_MISSING" || code === "CONFLICT") {
        const now = editorRef.current;
        if (now && now.rel === cur.rel) setEditor({ ...now, conflict: true });
        if (code === "DOCUMENT_MISSING") {
          setSaveError("\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A\u6587\u6863\u5DF2\u5728\u5916\u90E8\u88AB\u5220\u9664\u6216\u79FB\u52A8\u3002\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u8BF7\u91CD\u65B0\u8F7D\u5165\u6216\u53E6\u5B58\u4E3A\u65B0\u6587\u6863\u3002");
        } else {
          setSaveError("\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u672A\u8986\u76D6\u78C1\u76D8\u7248\u672C\u3002\u8BF7\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\u540E\u624B\u52A8\u5408\u5E76\u3002");
        }
      } else {
        setSaveError(describeError(e));
        if (status === 423 || code === "LIBRARY_LOCKED") void reloadAll("lock");
      }
    } finally {
      savingRef.current = false;
      if (aliveRef.current) setSaving(false);
    }
  }, [reloadAll]);
  const createDoc = (0, import_react.useCallback)(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u65B0\u5EFA\u6587\u6863\u3002");
      return;
    }
    const name2 = newDocName.trim();
    if (!name2) {
      setError("\u8BF7\u586B\u5199\u65B0\u6587\u6863\u6587\u4EF6\u540D\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/create", { method: "POST", body: { dir: newDocDir, name: name2 } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setShowNewDoc(false);
      setNewDocName("");
      setNotice("\u5DF2\u521B\u5EFA\u6587\u6863\u3002");
      await reloadAll("create");
      if (res?.rel) await openDoc(res.rel);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [newDocDir, newDocName, reloadAll, openDoc, handleOpFailure]);
  const moveDoc = (0, import_react.useCallback)(async (rel, toDir, newName) => {
    const cur = editorRef.current;
    if (cur && cur.dirty) {
      setError("\u8BF7\u5148\u4FDD\u5B58\u6216\u653E\u5F03\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u518D\u79FB\u52A8\u6587\u6863\u3002");
      return false;
    }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u79FB\u52A8\u6587\u6863\u3002");
      return false;
    }
    const dir = toDir.trim();
    const name2 = (newName ?? "").trim();
    if (!dir) {
      setError("\u8BF7\u9009\u62E9\u76EE\u6807\u76EE\u5F55\u3002");
      return false;
    }
    const finalName = name2 || rel.split("/").pop() || "";
    if (!finalName) {
      setError("\u8BF7\u586B\u5199\u65B0\u6587\u4EF6\u540D\u3002");
      return false;
    }
    const target = `${dir.replace(/\/+$/, "")}/${finalName}`;
    if (target === rel) {
      setError("\u76EE\u6807\u4F4D\u7F6E\u4E0E\u5F53\u524D\u4F4D\u7F6E\u76F8\u540C\u3002");
      return false;
    }
    if (typeof window !== "undefined" && !window.confirm(`\u786E\u5B9A\u5C06\u300C${rel}\u300D\u79FB\u52A8\u5230\u300C${target}\u300D\u5417\uFF1F`)) return false;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/move", { method: "POST", body: { rel, toDir: dir, newName: finalName } });
      if (!aliveRef.current || gen !== genRef.current) return false;
      await reloadAll("move");
      if (res?.rel) await openDoc(res.rel);
      setNotice("\u5DF2\u79FB\u52A8\u6587\u6863\uFF0CID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002");
      return true;
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
      return false;
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, openDoc, handleOpFailure]);
  const deleteDoc = (0, import_react.useCallback)(async (rel) => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u5220\u9664\u6587\u6863\u3002");
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`\u786E\u5B9A\u5220\u9664\u300C${rel}\u300D\u5417\uFF1F
\u6587\u4EF6\u4F1A\u79FB\u5165\u77E5\u8BC6\u5E93\u56DE\u6536\u7AD9\uFF08.no996/trash\uFF09\uFF0C\u4E0D\u4F1A\u7ACB\u5373\u6C38\u4E45\u5220\u9664\u3002`)) return;
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      await api("/document/delete", { method: "POST", body: { rel, confirm: true } });
      if (!aliveRef.current || gen !== genRef.current) return;
      openDocSeqRef.current += 1;
      setEditor(null);
      setSaveError(null);
      setEditorNotice(null);
      setMobileDetail(false);
      await reloadAll("delete");
      setNotice("\u6587\u6863\u5DF2\u79FB\u5165\u77E5\u8BC6\u5E93\u56DE\u6536\u7AD9\u3002");
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const createProject = (0, import_react.useCallback)(async () => {
    const np = newProjectRef.current;
    const name2 = np.name.trim();
    if (!name2) {
      setError("\u8BF7\u586B\u5199\u9879\u76EE\u540D\u79F0\u3002");
      return;
    }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u521B\u5EFA\u9879\u76EE\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/project/create", { method: "POST", body: { name: name2, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setNewProject({ name: "", category: "", owner: "", goal: "", next: "" });
      await reloadAll("project-create");
      setTab("projects");
      setMobileDetail(false);
      setNotice(`\u5DF2\u521B\u5EFA\u9879\u76EE\u300C${res?.project?.name ?? name2}\u300D\uFF0C\u5DF2\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u66F4\u65B0 00 \u9879\u76EE\u7D22\u5F15\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const setDelivery = (0, import_react.useCallback)(async (projectId, rel) => {
    if (!projectId || !rel) return;
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u8BBE\u7F6E\u6700\u65B0\u4EA4\u4ED8\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      await api("/delivery/set", { method: "POST", body: { projectId, rel } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setDeliveryPick((prev) => {
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      await reloadAll("delivery-set");
      setNotice("\u5DF2\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8\uFF0C\u603B\u63A7\u53F0\u4E0E\u9879\u76EE\u7D22\u5F15\u540C\u6B65\u66F4\u65B0\u3002");
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const runSearch = (0, import_react.useCallback)(async (includeOverride, queryOverride) => {
    const q = (queryOverride ?? queryRef.current).trim();
    const include = includeOverride ?? includeArchiveRef.current;
    if (!q) {
      setResults(null);
      return;
    }
    const gen = genRef.current;
    const seq = ++searchSeqRef.current;
    setSearching(true);
    setError(null);
    try {
      const res = await api("/search", { method: "POST", body: { query: q, limit: 30, includeArchive: include } });
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return;
      setResults(Array.isArray(res?.results) ? res.results : []);
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return;
      if (!isAbortError(e)) handleOpFailure(e);
    } finally {
      if (aliveRef.current && seq === searchSeqRef.current) setSearching(false);
    }
  }, [handleOpFailure]);
  runSearchRef.current = async () => {
    await runSearch();
  };
  const syncNow = (0, import_react.useCallback)(async () => {
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setSyncError(null);
    const gen = genRef.current;
    try {
      const res = await api("/sync", { method: "POST", body: {}, timeoutMs: 3e4 });
      if (!aliveRef.current || gen !== genRef.current) return;
      await reloadAll("sync");
      const rev = res?.revision ?? metaRef.current?.revision;
      setNotice(`\u5DF2\u91CD\u65B0\u68C0\u67E5\u77E5\u8BC6\u5E93${typeof rev === "number" ? `\uFF08\u5F53\u524D\u4FEE\u8BA2 r${rev}\uFF09` : ""}\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) {
        const msg = describeError(e);
        setError(msg);
        setSyncError(msg);
        if (errorStatus(e) === 423 || errorCode(e) === "LIBRARY_LOCKED") void reloadAll("lock");
      }
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll]);
  const expandSubdirs = (0, import_react.useCallback)(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u8865\u5145\u76EE\u5F55\u6A21\u677F\u3002");
      return;
    }
    if (expanding) return;
    if (typeof window !== "undefined" && !window.confirm("\u5C06\u4E3A 11 \u4E2A\u4E00\u7EA7\u76EE\u5F55\u8865\u5145\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\u3002\u53EA\u521B\u5EFA\u7F3A\u5C11\u7684\u76EE\u5F55\uFF0C\u4E0D\u4F1A\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setExpanding(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/bootstrap/confirm", { method: "POST", body: { includeTemplates: true }, timeoutMs: 3e4 });
      if (!aliveRef.current || gen !== genRef.current) return;
      await reloadAll("expand-templates");
      const created = Array.isArray(res?.created) ? res.created.length : 0;
      setNotice(`\u5DF2\u8865\u5145\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\uFF08\u65B0\u5EFA ${created} \u4E2A\u8DEF\u5F84\uFF09\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setExpanding(false);
    }
  }, [expanding, reloadAll, handleOpFailure]);
  const handleSetupDone = (0, import_react.useCallback)(async (result) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0;
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0;
    setReconfiguring(false);
    setShowSetup(false);
    setView("overview");
    setCategoryFilter("all");
    await reloadAll("bootstrap");
    if (result && result.created === void 0) {
      setNotice("\u5DF2\u5207\u6362\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002");
    } else {
      setNotice(`\u521D\u59CB\u5316\u5B8C\u6210\uFF1A\u65B0\u5EFA ${created} \u4E2A\u8DEF\u5F84${conflicts ? `\uFF0C\u8DF3\u8FC7 ${conflicts} \u4E2A\u51B2\u7A81\u8DEF\u5F84` : ""}\u3002`);
    }
  }, [reloadAll]);
  const switchTab = (0, import_react.useCallback)((next) => {
    if (next === tabRef.current) return true;
    if (next !== "library" && editorRef.current?.dirty) {
      if (typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\u3002\u5207\u6362\u9875\u7B7E\u540E\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u7F16\u8F91\u533A\uFF0C\u4F46\u4E0D\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002\u7EE7\u7EED\u5417\uFF1F")) return false;
    }
    if (next === "library") setMobileDetail(false);
    setTab(next);
    setError(null);
    return true;
  }, []);
  (0, import_react.useEffect)(() => {
    const onIntent = () => setIntentTick((t) => t + 1);
    intentSubscribers.add(onIntent);
    onIntent();
    return () => {
      intentSubscribers.delete(onIntent);
    };
  }, []);
  (0, import_react.useEffect)(() => {
    if (!meta || !meta.configured || !meta.initialized) return;
    const intent = pendingIntent;
    if (!intent) return;
    pendingIntent = null;
    setReconfiguring(false);
    setShowSetup(false);
    setView("secondary");
    setCategoryFilter("all");
    if (intent.projectId) setFocusProjectId(intent.projectId);
    if (intent.tab) {
      setTab(intent.tab);
      setMobileDetail(false);
    }
    if (intent.docRel) {
      void openDoc(intent.docRel);
    } else if (intent.projectId) {
      setTab("projects");
      setMobileDetail(false);
    } else if (!intent.tab) {
      setTab("home");
      setMobileDetail(false);
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc]);
  (0, import_react.useEffect)(() => {
    if (tab !== "projects" || !focusProjectId || typeof document === "undefined") return;
    const target = Array.from(document.querySelectorAll("[data-nkb-project-id]")).find((el) => el.getAttribute("data-nkb-project-id") === focusProjectId);
    if (!target) return;
    try {
      target.scrollIntoView({ block: "center" });
    } catch {
    }
    try {
      target.focus({ preventScroll: true });
    } catch {
    }
  }, [tab, focusProjectId, projects]);
  const allFiles = (0, import_react.useMemo)(() => walkFiles(tree), [tree]);
  const allDirs = (0, import_react.useMemo)(() => walkDirs(tree), [tree]);
  const homeDoc = (0, import_react.useMemo)(() => allFiles.find((f) => f.rel === "00-\u603B\u63A7\u53F0/README.md") ?? allFiles.find((f) => f.rel.startsWith("00-\u603B\u63A7\u53F0/") && f.kind === "document") ?? null, [allFiles]);
  const projectOf = editor ? projects.find((p) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null;
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot);
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict);
  const emptyLibrary = Boolean(
    meta && meta.configured && meta.initialized && (typeof meta.docsCount === "number" && Number.isFinite(meta.docsCount) ? meta.docsCount === 0 : tree.length === 0)
  );
  const scanError = meta?.lastScanError || null;
  const overviewModel = (0, import_react.useMemo)(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState]
  );
  const filteredTree = (0, import_react.useMemo)(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter]);
  const visibleResults = (0, import_react.useMemo)(() => {
    if (results === null) return null;
    if (categoryFilter === "all" || categoryFilter === "projects" || categoryFilter === "recent") return results;
    return results.filter((item) => knowledgeCategoryOfRel(item?.rel) === categoryFilter);
  }, [results, categoryFilter]);
  const panelState = loading && !meta ? "loading" : !meta ? "error" : !meta.configured ? "unconfigured" : !meta.initialized ? "uninitialized" : "ready";
  const tabKeys = ["home", "library", "projects", "skills", "recent"];
  const tabDefs = [
    { id: "home", label: "\u603B\u63A7\u53F0", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(HomeGlyph, {}) },
    { id: "library", label: "\u8D44\u6599\u5E93", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FolderGlyph, {}) },
    { id: "projects", label: "\u9879\u76EE", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FileGlyph, {}) },
    { id: "skills", label: "\u6280\u80FD\u5E93", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SkillGlyph, {}) },
    { id: "recent", label: "\u6700\u8FD1\u66F4\u65B0", icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshGlyph, {}) }
  ];
  const onTabKeyDown = (event, current) => {
    const idx = tabKeys.indexOf(current);
    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % tabKeys.length;
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + tabKeys.length) % tabKeys.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = tabKeys.length - 1;
    if (nextIdx < 0) return;
    event.preventDefault();
    const next = tabKeys[nextIdx];
    if (switchTab(next) && typeof document !== "undefined") {
      const el = document.getElementById(`nkb-tab-${next}`);
      if (el) {
        try {
          el.focus();
        } catch {
        }
      }
    }
  };
  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly;
  const backToOverview = (0, import_react.useCallback)(() => {
    if (editorRef.current?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u8FD4\u56DE\u6982\u89C8\u4F1A\u4FDD\u7559\u8349\u7A3F\u4F46\u4E0D\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002\u7EE7\u7EED\u5417\uFF1F")) return false;
    setShowSetup(false);
    setReconfiguring(false);
    setMobileDetail(false);
    setView("overview");
    return true;
  }, []);
  const clearLibrarySearch = () => {
    searchSeqRef.current += 1;
    setQuery("");
    setResults(null);
    setSearching(false);
  };
  const openEntry = (key) => {
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    returnFocusRef.current = `[data-nkb-entry="${key}"]`;
    setMobileDetail(false);
    setReconfiguring(false);
    if (key === "all" || key === "corpus" || key === "styles") {
      setCategoryFilter(key);
      setTab("library");
    } else if (key === "projects") {
      setCategoryFilter("all");
      setTab("projects");
    } else {
      setCategoryFilter("all");
      setTab("recent");
    }
    setView("secondary");
  };
  const openAddMaterial = () => {
    if (readOnly || offline) return;
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    setCategoryFilter("all");
    setTab("library");
    setView("secondary");
    setMobileDetail(false);
    setShowNewDoc(true);
    pendingFocusRef.current = "new-doc";
  };
  const openSearchMaterial = () => {
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    setCategoryFilter("all");
    setTab("library");
    setView("secondary");
    setMobileDetail(false);
    pendingFocusRef.current = "search";
  };
  const openHome = () => {
    setError(null);
    setNotice(null);
    setCategoryFilter("all");
    setTab("home");
    setView("secondary");
    setMobileDetail(false);
    returnFocusRef.current = "[data-nkb-more-home]";
  };
  const openSkills = () => {
    setError(null);
    setNotice(null);
    setCategoryFilter("all");
    setTab("skills");
    setView("secondary");
    setMobileDetail(false);
    returnFocusRef.current = "[data-nkb-more-skills]";
  };
  const closeSetupLanding = () => {
    setShowSetup(false);
    setTimeout(() => {
      const root = rootRef.current;
      if (!root) return;
      const target = root.querySelector('[data-nkb-action="setup-root"]');
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
  };
  const handleRootKeyDown = (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (showSetup) {
      event.preventDefault();
      closeSetupLanding();
      return;
    }
    if (panelState !== "ready" || view !== "secondary") return;
    if (editorRef.current) {
      if (editorRef.current.dirty) return;
      event.preventDefault();
      setEditor(null);
      setSaveError(null);
      setEditorNotice(null);
      return;
    }
    event.preventDefault();
    backToOverview();
  };
  (0, import_react.useEffect)(() => {
    if (panelState !== "ready" || showSetup) return;
    const root = rootRef.current;
    if (!root) return;
    if (view === "secondary") {
      const pending = pendingFocusRef.current;
      pendingFocusRef.current = null;
      const timer = setTimeout(() => {
        const selector2 = pending === "search" ? "[data-nkb-search-input]" : pending === "new-doc" ? "[data-nkb-new-doc-name]" : null;
        const target2 = (selector2 ? root.querySelector(selector2) : null) ?? root.querySelector("[data-nkb-back-overview]");
        if (target2) {
          try {
            target2.focus({ preventScroll: true });
          } catch {
          }
        }
      }, 0);
      return () => clearTimeout(timer);
    }
    const selector = returnFocusRef.current;
    if (!selector) return;
    returnFocusRef.current = null;
    const target = root.querySelector(selector);
    if (target) {
      try {
        target.focus({ preventScroll: true });
      } catch {
      }
    }
  }, [view, panelState, showSetup]);
  (0, import_react.useEffect)(() => {
    if (!showSetup) return;
    const timer = setTimeout(() => {
      const root = rootRef.current;
      if (!root) return;
      const target = root.querySelector("[data-nkb-root-input]") ?? root.querySelector("[data-nkb-setup-cancel]");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [showSetup]);
  const rootAttrs = {
    "data-workbench-knowledge-panel": "",
    "data-nkb-state": panelState,
    "data-nkb-offline": offline ? "true" : "false",
    "data-nkb-readonly": readOnly ? "true" : "false",
    "data-nkb-empty": emptyLibrary ? "true" : "false",
    "data-nkb-revision": meta && typeof meta.revision === "number" ? String(meta.revision) : "",
    "data-nkb-reconfiguring": reconfiguring ? "true" : "false",
    "data-nkb-screen": panelState === "ready" ? view === "overview" ? "overview" : "workspace" : panelState,
    "data-nkb-category": categoryFilter,
    onKeyDown: handleRootKeyDown
  };
  if (panelState === "loading") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: rootRef, className: "nkb-root", ...rootAttrs, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-frame nkb-frame--overview", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(KnowledgeLoadingView, {}) }) });
  }
  const hero = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "nkb-hero", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-hero__title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nkb-btn nkb-btn--sm nkb-hero__back",
          onClick: () => backToOverview(),
          "data-nkb-back-overview": "",
          "aria-label": "\u8FD4\u56DE\u77E5\u8BC6\u5E93\u6982\u89C8",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(BackGlyph, {}),
            " \u8FD4\u56DE\u6982\u89C8"
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-hero__mark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(KnowledgeGlyph, { size: 22 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { children: "\u77E5\u8BC6\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u672C\u5730 Markdown \u77E5\u8BC6\u8D44\u4EA7 \xB7 11 \u5927\u76EE\u5F55 \xB7 \u81EA\u52A8\u66F4\u65B0\u76EE\u5F55\u3001\u7D22\u5F15\u4E0E\u603B\u63A7\u53F0" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-hero__actions", children: panelState === "ready" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "span",
        {
          className: `nkb-status ${meta.missingRoot ? "nkb-status--warn" : meta.watcher && meta.watcher !== "off" ? "nkb-status--ok" : "nkb-status--warn"}`,
          "data-nkb-watcher": meta.watcher || "off",
          children: meta.missingRoot ? "\u6839\u76EE\u5F55\u79BB\u7EBF" : meta.watcher === "fs.watch" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u6587\u4EF6\u76D1\u542C" : meta.watcher === "poll" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u8F6E\u8BE2" : "\u81EA\u52A8\u540C\u6B65\u5DF2\u505C\u6B62"
        }
      ),
      readOnly ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-readonly-badge": true, children: "\u53EA\u8BFB\u6A21\u5F0F" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn", onClick: () => void syncNow(), disabled: busy, "aria-label": "\u7ACB\u5373\u540C\u6B65\u77E5\u8BC6\u5E93", "data-nkb-sync": true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshGlyph, {}),
        " ",
        busy ? "\u540C\u6B65\u4E2D\u2026" : "\u7ACB\u5373\u540C\u6B65"
      ] }),
      reconfigureAllowed ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "button",
        {
          type: "button",
          className: "nkb-btn",
          onClick: () => {
            if (editorRef.current?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u5C06\u79BB\u5F00\u5F53\u524D\u6587\u6863\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
            setReconfiguring(true);
            setNotice(null);
            setError(null);
          },
          "data-nkb-reconfigure": true,
          children: "\u91CD\u65B0\u914D\u7F6E\u4F4D\u7F6E"
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn", disabled: true, title: "\u5F53\u524D\u5E93\u6839\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u53C2\u6570\u6216\u73AF\u5883\u53D8\u91CF\u9501\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u4FEE\u6539", "data-nkb-reconfigure-locked": true, children: "\u4F4D\u7F6E\u5DF2\u9501\u5B9A" })
    ] }) : null })
  ] });
  const banners = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    loadError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-nkb-banner": "load-error", children: [
      loadError,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", style: { marginLeft: 8 }, onClick: () => void reloadAll("retry"), "data-nkb-retry": true, children: "\u91CD\u8BD5" })
    ] }) : null,
    offline ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", role: "status", "data-nkb-banner": "offline", children: [
      "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u6682\u65F6\u79BB\u7EBF\uFF08",
      meta.root,
      "\uFF09\u3002\u672C\u5730\u89C6\u56FE\u4FDD\u7559\u3001\u4E0D\u4F1A\u5220\u9664\u4EFB\u4F55\u8D44\u6599\uFF1B\u6062\u590D\u540E\u4F1A\u81EA\u52A8\u8865\u9F50\u7D22\u5F15\u3002"
    ] }) : null,
    readOnly ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", role: "status", "data-nkb-banner": "readonly", children: [
      "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53E6\u4E00\u4E2A\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55",
      meta?.lockConflict?.pid ? `\uFF08PID ${meta.lockConflict.pid}\uFF09` : "",
      "\uFF0C\u4FDD\u5B58 / \u65B0\u5EFA / \u79FB\u52A8 / \u5220\u9664 / \u9879\u76EE\u521B\u5EFA / \u4EA4\u4ED8\u8BBE\u7F6E / \u4F1A\u8BDD\u7ED1\u5B9A\u4FEE\u6539\u5DF2\u505C\u7528\u3002"
    ] }) : null,
    scanError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", role: "status", "data-nkb-banner": "scan-error", children: [
      "\u81EA\u52A8\u626B\u63CF\u5931\u8D25\uFF1A",
      scanError,
      "\u3002\u53EF\u5230\u300C\u6700\u8FD1\u66F4\u65B0\u300D\u67E5\u770B\u5E76\u91CD\u8BD5\u3002"
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-nkb-banner": "error", children: [
      error,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", style: { marginLeft: 8 }, onClick: () => setError(null), "aria-label": "\u5173\u95ED\u9519\u8BEF\u63D0\u793A", "data-nkb-dismiss-error": true, children: "\u5173\u95ED" })
    ] }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-msg nkb-msg--ok", role: "status", "aria-live": "polite", "data-nkb-banner": "notice", children: notice }) : null
  ] });
  if (panelState === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: rootRef, className: "nkb-root", ...rootAttrs, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-frame nkb-frame--overview", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      KnowledgeErrorView,
      {
        message: loadError || "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\u3002",
        onRetry: () => void reloadAll("retry")
      }
    ) }) });
  }
  if (panelState === "unconfigured" || panelState === "uninitialized") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: rootRef, className: "nkb-root", ...rootAttrs, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-frame nkb-frame--overview", children: showSetup ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        KnowledgeSubHeader,
        {
          title: panelState === "uninitialized" ? "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E",
          subtitle: "\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\u5E76\u5C55\u793A\u5F71\u54CD\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\u3002",
          onBack: closeSetupLanding,
          backLabel: "\u8FD4\u56DE\u6982\u89C8"
        }
      ),
      banners,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SetupView, { meta, mode: "setup", onDone: handleSetupDone, onCancel: closeSetupLanding })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      banners,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(KnowledgeUnconfiguredView, { mode: panelState, onSetup: () => setShowSetup(true) })
    ] }) }) });
  }
  const renderHome = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-grid nkb-grid--stats", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__label", children: "\u8D44\u6599\u6587\u4EF6" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__value", "data-nkb-stat": "docs", children: overviewModel.docsCount ?? "\u2014" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__label", children: "\u4E1A\u52A1\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__value", "data-nkb-stat": "projects", children: overviewModel.projectsCount ?? "\u2014" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__label", children: "\u672C\u5730 Skill" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__value", "data-nkb-stat": "skills", children: overviewModel.skillsCount ?? "\u2014" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__label", children: "\u81EA\u52A8\u66F4\u65B0" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-stat__value nkb-stat__value--text", "data-nkb-stat": "watcher", children: meta.missingRoot ? "\u79BB\u7EBF" : meta.watcher === "fs.watch" ? "\u76D1\u542C\u4E2D" : meta.watcher === "poll" ? "\u8F6E\u8BE2\u4E2D" : "\u5DF2\u505C\u6B62" })
      ] })
    ] }),
    emptyLibrary ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-home-empty": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u77E5\u8BC6\u5E93\u4E3A\u7A7A" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u76EE\u5F55\u5DF2\u5C31\u7EEA\uFF0C\u4F46\u8FD8\u6CA1\u6709\u4EFB\u4F55\u8D44\u6599\u3002\u53EF\u4EE5\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863\uFF0C\u6216\u5230\u672C\u5730\u628A Markdown \u653E\u8FDB\u5BF9\u5E94\u677F\u5757\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", style: { justifyContent: "center", marginTop: 10 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--primary", onClick: () => {
          setTab("library");
          setMobileDetail(false);
          setShowNewDoc(true);
        }, disabled: readOnly, "data-nkb-empty-new-doc": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusGlyph, {}),
          " \u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => {
          setTab("projects");
          setMobileDetail(false);
        }, "data-nkb-empty-new-project": true, children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE" })
      ] })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u603B\u63A7\u53F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-status nkb-status--ok", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CheckGlyph, { size: 12 }),
          " \u6570\u636E\u6765\u81EA\u672C\u5730\u7D22\u5F15"
        ] })
      ] }),
      homeDoc ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-card", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-card__title", children: homeDoc.rel }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void openDoc(homeDoc.rel), "data-nkb-open-home-doc": true, children: "\u6253\u5F00\u603B\u63A7\u53F0\u8BF4\u660E" }) })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-card", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-card__title", children: "\u8FD8\u6CA1\u6709\u603B\u63A7\u53F0\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "nkb-btn nkb-btn--sm nkb-btn--primary",
            disabled: readOnly || busy,
            "data-nkb-create-home": true,
            onClick: async () => {
              if (readOnly) return;
              setError(null);
              try {
                const content = ["---", "title: \u603B\u63A7\u53F0", "---", "", "# \u603B\u63A7\u53F0", "", "## \u76EE\u6807", "", "\u5F85\u8865\u5145", "", "## \u8D1F\u8D23\u4EBA", "", "\u5F85\u8865\u5145", "", "## \u4E0B\u4E00\u6B65", "", "\u5F85\u8865\u5145", ""].join("\n");
                const res = await api("/document/create", { method: "POST", body: { dir: "00-\u603B\u63A7\u53F0", name: "README.md", content } });
                await reloadAll("create-home");
                if (res?.rel) await openDoc(res.rel);
              } catch (e) {
                handleOpFailure(e);
              }
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusGlyph, {}),
              " \u521B\u5EFA\u603B\u63A7\u53F0\u8BF4\u660E"
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nkb-muted nkb-small", style: { marginTop: 10 }, children: [
        "\u6700\u8FD1\u540C\u6B65\uFF1A",
        formatTime(meta.lastScanAt),
        " \xB7 ",
        meta.lastChangeAt ? `\u6700\u8FD1\u53D8\u66F4 ${formatTime(meta.lastChangeAt)}` : "\u6682\u65E0\u5916\u90E8\u53D8\u66F4",
        " \xB7 \u672C\u5730\u81EA\u52A8\u5237\u65B0\uFF08\u957F\u8F6E\u8BE2 + 2.5 \u79D2\u515C\u5E95\uFF09"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel", "data-nkb-home-projects": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u9879\u76EE\u76EE\u6807\u4E0E\u6700\u65B0\u4EA4\u4ED8" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => switchTab("projects"), "data-nkb-go-projects": true, children: "\u7BA1\u7406\u9879\u76EE" })
      ] }),
      projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-empty", children: "\u8FD8\u6CA1\u6709\u9879\u76EE\u3002\u5230\u300C\u9879\u76EE\u300D\u91CC\u7528\u6A21\u677F\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE\uFF0C\u4F1A\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-grid nkb-grid--two", children: projects.map((p) => {
        const drafts = Array.isArray(p.drafts) ? p.drafts : [];
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "nkb-card nkb-project-card", "data-nkb-project-card": p.id, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-row--between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-card__title", children: p.name }),
            p.category ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status", children: p.category }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dl", { className: "nkb-fields", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "goal", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u76EE\u6807" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.goal || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "owner", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u8D1F\u8D23\u4EBA" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.owner || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "next", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u4E0B\u4E00\u6B65" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.next || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "delivery", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u6700\u65B0\u4EA4\u4ED8" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.delivery && p.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  className: "nkb-btn nkb-btn--sm nkb-btn--primary",
                  onClick: () => void openDoc(p.delivery.rel),
                  "data-nkb-open-delivery": p.delivery.rel,
                  "aria-label": `\u6253\u5F00 ${p.name} \u7684\u6700\u65B0\u4EA4\u4ED8 ${p.delivery.name || p.delivery.rel}`,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FileGlyph, {}),
                    " ",
                    p.delivery.name || p.delivery.rel.split("/").pop()
                  ]
                }
              ) : p.delivery ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-missing": true, children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", "data-nkb-delivery-none": true, children: "\u5C1A\u672A\u6307\u5B9A" }) })
            ] })
          ] }),
          drafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-drafts", "data-nkb-drafts": p.id, role: "note", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-drafts__title", children: [
              "\u6709\u65B0\u6587\u4EF6 ",
              drafts.length,
              " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u66FF\u6362\u6B63\u5F0F\u4EA4\u4ED8\uFF09"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: drafts.slice(0, 10).map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--ghost", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: d.name || String(d.rel).split("/").pop() }, d.rel)) })
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void openDoc(`${p.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`), "data-nkb-open-project-doc": p.id, children: "\u6253\u5F00\u9879\u76EE\u8BF4\u660E" }) })
        ] }, p.id);
      }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "11 \u5927\u77E5\u8BC6\u677F\u5757" }),
        !readOnly ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void expandSubdirs(), disabled: expanding || busy, "data-nkb-expand-templates": true, children: expanding ? "\u8865\u5145\u4E2D\u2026" : "\u8865\u5145\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-grid nkb-grid--two", children: (meta.template ?? []).map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-card nkb-card--action", onClick: () => {
        setNewDocDir(d.name);
        setTab("library");
        setMobileDetail(false);
        setShowNewDoc(true);
      }, "data-nkb-board": d.name, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-card__title", children: d.name }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted nkb-small", children: d.desc })
      ] }, d.name)) })
    ] })
  ] });
  const renderLibrary = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel nkb-search-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-search", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SearchGlyph, {}),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: "nkb-input",
            value: query,
            placeholder: "\u641C\u7D22\u6587\u6863\u6807\u9898\u6216\u6B63\u6587\uFF08\u9ED8\u8BA4\u6392\u9664 10-\u5386\u53F2\u5F52\u6863\uFF09\u2026",
            "aria-label": "\u641C\u7D22\u77E5\u8BC6\u5E93",
            "data-nkb-search-input": true,
            onChange: (e) => setQuery(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void runSearch();
              }
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--primary", onClick: () => void runSearch(), disabled: searching || !query.trim(), "data-nkb-search-btn": true, children: searching ? "\u641C\u7D22\u4E2D\u2026" : "\u641C\u7D22" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "nkb-check nkb-small", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "checkbox",
              checked: includeArchive,
              "data-nkb-search-include-archive": true,
              onChange: (e) => {
                const next = e.target.checked;
                setIncludeArchive(next);
                if (queryRef.current.trim() && results !== null) void runSearch(next);
              }
            }
          ),
          " \u5305\u542B\u5386\u53F2\u5F52\u6863"
        ] }),
        results !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn", onClick: () => clearLibrarySearch(), "data-nkb-search-clear": true, children: "\u6E05\u9664" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn", onClick: () => setShowNewDoc((v) => !v), disabled: readOnly, "data-nkb-toggle-new-doc": true, "aria-expanded": showNewDoc, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusGlyph, {}),
          " \u65B0\u5EFA\u6587\u6863"
        ] })
      ] }),
      includeArchive ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-muted nkb-small nkb-search__hint", "data-nkb-archive-hint": true, children: "\u5DF2\u663E\u5F0F\u5305\u542B\u300C10-\u5386\u53F2\u5F52\u6863\u300D\uFF1B\u65E5\u5E38\u68C0\u7D22\u9ED8\u8BA4\u4E0D\u547D\u4E2D\u5F52\u6863\u8D44\u6599\u3002" }) : null
    ] }),
    categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-category-bar", "data-nkb-category-bar": categoryFilter, role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
        "\u6B63\u5728\u67E5\u770B\u300C",
        knowledgeCategoryLabel(categoryFilter),
        "\u300D\uFF1A\u6309\u77E5\u8BC6\u5E93\u4E00\u7EA7\u76EE\u5F55\u5F52\u7C7B",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-category-bar__hint", children: "\uFF0C\u672A\u5339\u914D\u6B64\u5206\u7C7B\u7684\u8D44\u6599\u4FDD\u7559\u5728\u5168\u90E8\u8D44\u6599" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category": true, children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" })
    ] }) : null,
    showNewDoc && !readOnly ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-panel", "data-nkb-new-doc": true, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "nkb-small nkb-row", children: [
        "\u4F4D\u7F6E",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { className: "nkb-input", value: newDocDir, onChange: (e) => setNewDocDir(e.target.value), "aria-label": "\u65B0\u6587\u6863\u4F4D\u7F6E", "data-nkb-new-doc-dir": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55" }),
          allDirs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: d.rel, children: d.rel }, d.rel)),
          newDocDir && !allDirs.some((d) => d.rel === newDocDir) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: newDocDir, children: newDocDir }) : null
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "input",
        {
          className: "nkb-input",
          value: newDocName,
          placeholder: "\u6587\u4EF6\u540D\uFF0C\u4F8B\u5982 \u90E8\u7F72\u51B3\u7B56.md",
          "aria-label": "\u65B0\u6587\u6863\u6587\u4EF6\u540D",
          "data-nkb-new-doc-name": true,
          onChange: (e) => setNewDocName(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void createDoc();
            }
          },
          style: { flex: 1, minWidth: 180 }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--primary", onClick: () => void createDoc(), disabled: busy || !newDocName.trim(), "data-nkb-new-doc-create": true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusGlyph, {}),
        " \u521B\u5EFA\u5E76\u6253\u5F00"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn", onClick: () => setShowNewDoc(false), children: "\u53D6\u6D88" })
    ] }) }) : null,
    results !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel", "data-nkb-search-results": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { children: [
        "\u641C\u7D22\u7ED3\u679C \xB7 ",
        (visibleResults ?? results).length,
        categoryFilter !== "all" ? `\uFF08\u5F53\u524D\u5206\u7C7B\uFF1A${knowledgeCategoryLabel(categoryFilter)}\uFF09` : "",
        includeArchive ? "\uFF08\u542B\u5386\u53F2\u5F52\u6863\uFF09" : ""
      ] }) }),
      (visibleResults ?? results).length === 0 ? categoryFilter !== "all" && results.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-category-search-empty": "", children: [
        "\u300C",
        knowledgeCategoryLabel(categoryFilter),
        "\u300D\u5206\u7C7B\u5185\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863\uFF0C\u5176\u4ED6\u5206\u7C7B\u6709 ",
        results.length,
        " \u6761\u7ED3\u679C\u3002",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", style: { justifyContent: "center", marginTop: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => setCategoryFilter("all"), "data-nkb-search-all-categories": true, children: "\u5728\u5168\u90E8\u8D44\u6599\u4E2D\u67E5\u770B" }) })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-empty", children: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-dir-list", children: (visibleResults ?? results).map((r) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-result", onClick: () => void openDoc(r.rel), "data-nkb-search-result": r.rel, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-card__title", children: [
          r.title,
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-muted nkb-small", children: [
            "\xB7 ",
            r.rel
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-result__excerpt", children: r.excerpt })
      ] }, r.rel)) })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `nkb-layout ${mobileDetail ? "nkb-layout--detail" : ""}`, "data-nkb-view": mobileDetail ? "detail" : "list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("aside", { className: "nkb-tree", "aria-label": "\u77E5\u8BC6\u5E93\u76EE\u5F55", "data-nkb-tree": true, children: filteredTree.length === 0 ? tree.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-empty", children: "\u77E5\u8BC6\u5E93\u4E3A\u7A7A\uFF0C\u53EF\u65B0\u5EFA\u6587\u6863\u6216\u5230\u672C\u5730\u653E\u5165\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-category-empty": "", children: [
        "\u300C",
        knowledgeCategoryLabel(categoryFilter),
        "\u300D\u5206\u7C7B\u4E0B\u6682\u65E0\u8D44\u6599\u3002",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", style: { justifyContent: "center", marginTop: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category-empty": true, children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" }) })
      ] }) : filteredTree.map((node) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(TreeBranch, { node, depth: 0, currentRel: editor?.rel ?? null, onOpenFile: (rel) => void openDoc(rel) }, node.rel || node.name)) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-layout__detail", "data-nkb-detail": true, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        EditorPane,
        {
          editor,
          saving,
          busy,
          readOnly,
          saveError,
          notice: editorNotice,
          projectOf,
          allDirs,
          onChange: (value) => setEditor((cur) => cur ? { ...cur, content: value, dirty: value !== cur.saved } : cur),
          onSave: () => void saveDoc(),
          onReload: () => void reloadDoc(),
          onDiscard: () => {
            const cur = editorRef.current;
            if (!cur) return;
            if (cur.dirty && typeof window !== "undefined" && !window.confirm("\u653E\u5F03\u672A\u4FDD\u5B58\u7684\u66F4\u6539\u5E76\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\uFF1F")) return;
            void reloadDoc();
          },
          onDelete: () => {
            if (editor) void deleteDoc(editor.rel);
          },
          onMove: (toDir, newName) => editor ? moveDoc(editor.rel, toDir, newName) : Promise.resolve(false),
          onSetDelivery: projectOf ? () => {
            if (editor) void setDelivery(projectOf.id, editor.rel);
          } : void 0,
          onBack: () => setMobileDetail(false)
        }
      ) })
    ] })
  ] });
  const renderProjects = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_jsx_runtime2.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-layout nkb-layout--projects", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u65B0\u5EFA\u9879\u76EE" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-grid", style: { gap: 8 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", placeholder: "\u9879\u76EE\u540D\u79F0\uFF08\u5FC5\u586B\uFF09", "aria-label": "\u9879\u76EE\u540D\u79F0", "data-nkb-project-name": true, value: newProject.name, onChange: (e) => setNewProject({ ...newProject, name: e.target.value }), disabled: readOnly }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", placeholder: "\u4E1A\u52A1\u5206\u7C7B\uFF0C\u4F8B\u5982 06-\u6280\u672F\u4E0E\u7814\u53D1\uFF08\u53EF\u7A7A\uFF09", "aria-label": "\u4E1A\u52A1\u5206\u7C7B", "data-nkb-project-category": true, value: newProject.category, onChange: (e) => setNewProject({ ...newProject, category: e.target.value }), disabled: readOnly }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", placeholder: "\u8D1F\u8D23\u4EBA\uFF08\u53EF\u7A7A\uFF09", "aria-label": "\u8D1F\u8D23\u4EBA", "data-nkb-project-owner": true, value: newProject.owner, onChange: (e) => setNewProject({ ...newProject, owner: e.target.value }), disabled: readOnly }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", placeholder: "\u76EE\u6807\uFF08\u53EF\u7A7A\uFF09", "aria-label": "\u9879\u76EE\u76EE\u6807", "data-nkb-project-goal": true, value: newProject.goal, onChange: (e) => setNewProject({ ...newProject, goal: e.target.value }), disabled: readOnly }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { className: "nkb-input", placeholder: "\u4E0B\u4E00\u6B65\uFF08\u53EF\u7A7A\uFF09", "aria-label": "\u4E0B\u4E00\u6B65", "data-nkb-project-next": true, value: newProject.next, onChange: (e) => setNewProject({ ...newProject, next: e.target.value }), disabled: readOnly }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--primary", disabled: busy || readOnly || !newProject.name.trim(), onClick: () => void createProject(), "data-nkb-project-create": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlusGlyph, {}),
          " \u521B\u5EFA\u9879\u76EE\uFF088 \u4E2A\u5B50\u76EE\u5F55\uFF09"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-muted nkb-small", style: { margin: 0 }, children: "\u9879\u76EE\u4F1A\u521B\u5EFA\u5728 04-\u4E1A\u52A1\u9879\u76EE \u4E0B\uFF0C\u540C\u6B65\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\uFF0C\u5E76\u5728 00-\u603B\u63A7\u53F0/05-\u9879\u76EE\u7BA1\u7406/\u9879\u76EE\u7D22\u5F15.md \u767B\u8BB0\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "nkb-details", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("summary", { className: "nkb-small nkb-muted", children: "\u67E5\u770B 8 \u4E2A\u9879\u76EE\u5B50\u76EE\u5F55" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "nkb-plain-list nkb-small", children: (meta.projectSubdirs ?? []).map((name2) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { children: name2 }, name2)) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }, "data-nkb-projects": true, children: projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-projects-empty": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u8FD8\u6CA1\u6709\u4E1A\u52A1\u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4ECE\u5DE6\u4FA7\u7528\u6A21\u677F\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE\u3002" })
    ] }) : projects.map((p) => {
      const projectDocs = allFiles.filter((f) => f.rel.startsWith(`${p.rel}/`) && f.kind === "document");
      const picked = deliveryPick[p.id] ?? "";
      const drafts = Array.isArray(p.drafts) ? p.drafts : [];
      const isTarget = focusProjectId === p.id;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "section",
        {
          className: `nkb-panel ${isTarget ? "nkb-panel--target" : ""}`,
          "data-nkb-project-id": p.id,
          "data-nkb-target": isTarget ? "true" : void 0,
          tabIndex: -1,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: p.name }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row nkb-small nkb-muted", children: [
                  p.category ? `${p.category} \xB7 ` : "",
                  p.rel
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void openDoc(`${p.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`), "data-nkb-edit-project-doc": p.id, children: "\u7F16\u8F91\u9879\u76EE\u8BF4\u660E" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dl", { className: "nkb-fields", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "goal", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u76EE\u6807" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.goal || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "owner", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u8D1F\u8D23\u4EBA" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.owner || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", "data-nkb-field": "next", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u4E0B\u4E00\u6B65" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: p.next || "\u5F85\u8865\u5145" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-card", style: { marginTop: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-small nkb-muted", children: "\u6700\u65B0\u4EA4\u4ED8" }),
                p.delivery && p.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--primary", onClick: () => void openDoc(p.delivery.rel), "data-nkb-project-delivery": p.id, "data-nkb-open-delivery": p.delivery.rel, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(FileGlyph, {}),
                  " ",
                  p.delivery.name || p.delivery.rel.split("/").pop()
                ] }) : p.delivery ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-missing": true, children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-none": true, children: "\u672A\u6307\u5B9A" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  "select",
                  {
                    className: "nkb-input",
                    value: picked,
                    onChange: (e) => setDeliveryPick({ ...deliveryPick, [p.id]: e.target.value }),
                    "aria-label": `\u4E3A ${p.name} \u9009\u62E9\u4EA4\u4ED8\u6587\u4EF6`,
                    "data-nkb-delivery-select": p.id,
                    disabled: readOnly || projectDocs.length === 0,
                    style: { flex: 1, minWidth: 180 },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: projectDocs.length === 0 ? "\u9879\u76EE\u5185\u6682\u65E0\u53EF\u9009\u6587\u6863" : "\u9009\u62E9\u9879\u76EE\u5185\u6587\u4EF6\u2026" }),
                      projectDocs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: d.rel, children: d.rel.slice(p.rel.length + 1) }, d.rel))
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", disabled: busy || readOnly || !picked, onClick: () => void setDelivery(p.id, picked), "data-nkb-set-delivery": p.id, children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8" })
              ] }),
              drafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-drafts", "data-nkb-drafts": p.id, role: "note", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-drafts__title", children: [
                  "\u65B0\u6587\u4EF6 ",
                  drafts.length,
                  " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u81EA\u52A8\u66FF\u6362\u6700\u65B0\u4EA4\u4ED8\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: drafts.slice(0, 10).map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--ghost", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
                  d.name || String(d.rel).split("/").pop(),
                  " \xB7 ",
                  formatTime(d.updatedAt)
                ] }, d.rel)) })
              ] }) : null
            ] })
          ]
        },
        p.id
      );
    }) })
  ] }) });
  const renderSkills = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-info", "data-nkb-skills-notice": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u672C\u5730 Skill \u8D44\u4EA7\u5E93" }),
      " \xB7 \u653E\u5728 ",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-mono", children: "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/<\u6280\u80FD\u540D>/SKILL.md" }),
      " \u7684\u6280\u80FD\u76EE\u5F55\u4F1A\u88AB\u81EA\u52A8\u8BC6\u522B\u4E0E\u7248\u672C\u8FFD\u8E2A\u3002 \u8FD9\u91CC\u53EA\u505A\u6536\u5F55\u3001\u7248\u672C\u8BC6\u522B\u4E0E\u53D8\u66F4\u8BB0\u5F55\uFF0C",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u7EDD\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u8054\u7F51\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\u3001\u4E0D\u6CE8\u5165\u6307\u4EE4" }),
      "\uFF1B\u5BBF\u4E3B\u751F\u6548\u7248\u672C\u672A\u77E5\u3002"
    ] }),
    skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-empty", "data-nkb-skills-empty": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-empty__title", children: "\u8FD8\u6CA1\u6709\u6536\u5F55 Skill" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u5728\u672C\u5730\u8FDB\u5165 08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/\uFF0C\u65B0\u5EFA\u4E00\u4E2A\u6280\u80FD\u76EE\u5F55\u5E76\u653E\u5165\u5E26 name\u3001description \u7684 SKILL.md\uFF0C\u6216\u76F4\u63A5\u590D\u5236\u6280\u80FD\u6587\u4EF6\u5939\u5230\u8FD9\u91CC\uFF1B\u63D2\u4EF6\u4F1A\u81EA\u52A8\u8BC6\u522B\u6574\u5305\u5185\u5BB9\u4E0E\u4FEE\u8BA2\u3002" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-grid nkb-grid--two", "data-nkb-skills": true, children: skills.map((s, index) => {
      const valid = s.valid !== false && s.status !== "invalid";
      const hash = s.hash || s.packageHash || "";
      const sourceText = typeof s.source === "string" ? s.source : s.source?.kind === "local" ? `\u672C\u5730 \xB7 ${s.source.rel || s.rel}` : s.source?.kind || "\u672C\u5730";
      const files = Array.isArray(s.files) ? s.files : [];
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-panel nkb-skill", "data-nkb-skill": s.rel || s.name, "data-skill-status": valid ? "valid" : "invalid", "data-skill-valid": valid ? "true" : "false", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SkillGlyph, {}),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: s.name || s.rel })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `nkb-status ${valid ? "nkb-status--ok" : "nkb-status--danger"}`, children: valid ? "\u6709\u6548" : "\u9519\u8BEF" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-small nkb-skill__desc", children: s.description || "\uFF08\u7F3A\u5C11 description\uFF09" }),
        !valid || s.error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-skill-error": true, children: [
          s.error || "SKILL.md \u683C\u5F0F\u65E0\u6548",
          s.updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-muted", children: [
            " \xB7 \u4FDD\u7559\u4E0A\u6B21\u6709\u6548\u8BB0\u5F55\uFF08",
            formatTime(s.updatedAt),
            "\uFF09"
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dl", { className: "nkb-fields", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u6765\u6E90" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { "data-skill-source": true, children: sourceText })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u58F0\u660E\u7248\u672C" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { "data-skill-version": true, children: s.version || `\u672C\u5730\u4FEE\u8BA2 r${s.revision ?? 0}` })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u672C\u5730\u4FEE\u8BA2" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dd", { "data-skill-revision": true, children: [
              "r",
              s.revision ?? 0
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u6574\u5305 Hash" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { className: "nkb-mono", title: hash, "data-skill-hash": hash, children: hash ? shortHash(hash) : "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u6700\u8FD1\u53D8\u66F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: formatTime(s.updatedAt || s.detectedAt) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "\u5305\u5185\u6587\u4EF6" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: files.length > 0 ? `${files.length} \u4E2A\uFF1A${files.join("\u3001")}` : "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: "DSH \u751F\u6548\u7248\u672C" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { "data-skill-host-effective": true, children: !s.hostEffective || s.hostEffective.status === "unknown" ? "\u672A\u77E5\uFF08\u63D2\u4EF6\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF09" : `${s.hostEffective.status}${s.hostEffective.version ? ` \xB7 ${s.hostEffective.version}` : ""}` })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", style: { marginTop: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void openDoc(`${s.rel}/SKILL.md`), "data-nkb-open-skill": s.rel, children: "\u67E5\u770B SKILL.md" }) })
      ] }, s.rel || s.name || index);
    }) })
  ] });
  const renderRecent = () => {
    const pendingDrafts = [];
    for (const p of projects) {
      const drafts = Array.isArray(p.drafts) ? p.drafts : [];
      for (const d of drafts) pendingDrafts.push({ ...d, projectId: p.id, projectName: p.name });
    }
    const invalidSkills = skills.filter((s) => s.valid === false || s.status === "invalid");
    const failedReason = error || syncError || meta.lastScanError || null;
    const lastSuccess = meta.lastScanAt || lastRefreshOkAt;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel", "data-nkb-recent": true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel__head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u6700\u8FD1\u66F4\u65B0 \xB7 \u6765\u81EA\u672C\u5730\u81EA\u52A8\u7D22\u5F15" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nkb-muted nkb-small", style: { margin: "3px 0 0" }, children: [
              "\u6982\u89C8\u4E2D\u7684\u300C\u8FD1 ",
              overviewModel.recent.windowDays,
              " \u5929\u66F4\u65B0\u300D\u6309\u5F53\u524D\u4FDD\u7559\u7684\u53D8\u66F4\u8BB0\u5F55\u65F6\u95F4\u8303\u56F4\u7EDF\u8BA1\uFF1B\u4E0B\u65B9\u5217\u51FA\u5F53\u524D\u4FDD\u7559\u7684\u53D8\u66F4\u8BB0\u5F55\u3002"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: () => void syncNow(), disabled: busy, "data-nkb-check-now": true, "aria-label": "\u7ACB\u5373\u68C0\u67E5\u77E5\u8BC6\u5E93\u66F4\u65B0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RefreshGlyph, {}),
            " ",
            busy ? "\u68C0\u67E5\u4E2D\u2026" : failedReason ? "\u91CD\u8BD5\u68C0\u67E5" : "\u7ACB\u5373\u68C0\u67E5\u66F4\u65B0"
          ] }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-sync-grid", "data-nkb-sync-status": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", children: "\u4E0A\u6B21\u6210\u529F\u65F6\u95F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-nkb-last-scan": true, children: lastSuccess ? formatFullTime(lastSuccess) : "\u5C1A\u65E0\u6210\u529F\u8BB0\u5F55" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", children: "\u6700\u8FD1\u53D8\u66F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : "\u6682\u65E0" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", children: "\u81EA\u52A8\u66F4\u65B0" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: meta.missingRoot ? "\u6839\u76EE\u5F55\u79BB\u7EBF\uFF08\u4FDD\u7559\u672C\u5730\u89C6\u56FE\uFF09" : meta.watcher === "fs.watch" ? "\u6587\u4EF6\u76D1\u542C\u4E2D" : meta.watcher === "poll" ? "\u4F4E\u9891\u8F6E\u8BE2\u4E2D" : "\u5DF2\u505C\u6B62" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", children: "\u5F85\u786E\u8BA4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-nkb-pending": true, children: pendingDrafts.length + invalidSkills.length > 0 ? `\u65B0\u6587\u4EF6\u5019\u9009 ${pendingDrafts.length} \u9879 \xB7 \u65E0\u6548\u6280\u80FD ${invalidSkills.length} \u9879` : "\u65E0" })
          ] })
        ] }),
        failedReason ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--error", role: "alert", "data-nkb-sync-error": true, style: { marginTop: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u5931\u8D25\u539F\u56E0\uFF1A" }),
          failedReason
        ] }) : null,
        pendingDrafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-drafts", "data-nkb-pending-drafts": true, style: { marginTop: 10 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-drafts__title", children: "\u5F85\u786E\u8BA4\u7684\u65B0\u6587\u4EF6\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u9876\u66FF\u6B63\u5F0F\u4EA4\u4ED8\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-row", children: pendingDrafts.map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--ghost", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
            d.projectName,
            " \xB7 ",
            d.name || String(d.rel).split("/").pop(),
            " \xB7 ",
            formatTime(d.updatedAt)
          ] }, `${d.projectId}:${d.rel}`)) })
        ] }) : null,
        invalidSkills.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-msg nkb-msg--warn", style: { marginTop: 10 }, "data-nkb-invalid-skills": true, children: [
          "\u5F85\u4FEE\u590D\u7684\u6280\u80FD\u8BF4\u660E\uFF1A",
          invalidSkills.map((s) => s.name).join("\u3001"),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--ghost", style: { marginLeft: 8 }, onClick: () => switchTab("skills"), children: "\u67E5\u770B\u6280\u80FD\u5E93" })
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { children: [
          "\u53D8\u66F4\u8BB0\u5F55\uFF08",
          changeLog.length,
          "\uFF09"
        ] }) }),
        changeLog.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-empty", "data-nkb-changes-empty": true, children: changeLogReset ? "\u66F4\u65E9\u7684\u53D8\u66F4\u8BB0\u5F55\u5DF2\u8D85\u51FA\u4FDD\u7559\u8303\u56F4\uFF0C\u5F53\u524D\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u8BB0\u5F55\u3002" : "\u6682\u65E0\u53D8\u66F4\u8BB0\u5F55\u3002\u5728\u672C\u5730\u4FEE\u6539\u6587\u4EF6\u540E\u4F1A\u81EA\u52A8\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-changes", "data-nkb-changes": true, role: "list", children: changeLog.map((c) => {
          let clickable = null;
          if (c.type === "added" || c.type === "updated") {
            if (allFiles.some((f) => f.rel === c.rel)) clickable = c.rel;
          } else if (c.type === "skill-updated") {
            const skillMain = `${c.rel}/SKILL.md`;
            if (allFiles.some((f) => f.rel === skillMain)) clickable = skillMain;
          }
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-change", role: "listitem", "data-nkb-change": c.rel, "data-change-type": c.type, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `nkb-change__type nkb-change__type--${changeTypeTone(c.type)}`, children: changeTypeLabel(c.type) }),
            clickable ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-btn--ghost nkb-change__rel", onClick: () => void openDoc(clickable), children: c.rel }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-change__rel", children: c.rel }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-change__rev", children: typeof c.revision === "number" ? `r${c.revision}` : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-change__time", children: formatTime(c.at) })
          ] }, `${c.revision ?? ""}|${c.type}|${c.rel}|${c.at ?? ""}`);
        }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nkb-muted nkb-small", children: [
        "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\uFF1A",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-mono", children: meta.root }),
        " \xB7 \u7D22\u5F15\u662F\u6D3E\u751F\u7684\uFF0CMarkdown \u539F\u4EF6\u4ECD\u662F\u552F\u4E00\u771F\u6E90\u3002"
      ] })
    ] });
  };
  const body = reconfiguring && reconfigureAllowed ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SetupView, { meta, mode: "reconfigure", onCancel: () => setReconfiguring(false), onDone: handleSetupDone }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-tabs", role: "tablist", "aria-label": "\u77E5\u8BC6\u5E93\u5BFC\u822A", children: tabDefs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        id: `nkb-tab-${t.id}`,
        type: "button",
        role: "tab",
        "aria-selected": tab === t.id,
        "aria-controls": `nkb-panel-${t.id}`,
        tabIndex: tab === t.id ? 0 : -1,
        className: "nkb-tab",
        "data-nkb-tab": t.id,
        onClick: () => {
          switchTab(t.id);
        },
        onKeyDown: (e) => onTabKeyDown(e, t.id),
        children: [
          t.icon,
          t.label
        ]
      },
      t.id
    )) }),
    tab === "home" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tabpanel", id: "nkb-panel-home", "aria-labelledby": "nkb-tab-home", className: "nkb-tabpanel", "data-nkb-panel": "home", children: renderHome() }) : null,
    tab === "library" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tabpanel", id: "nkb-panel-library", "aria-labelledby": "nkb-tab-library", className: "nkb-tabpanel", "data-nkb-panel": "library", children: renderLibrary() }) : null,
    tab === "projects" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tabpanel", id: "nkb-panel-projects", "aria-labelledby": "nkb-tab-projects", className: "nkb-tabpanel", "data-nkb-panel": "projects", children: renderProjects() }) : null,
    tab === "skills" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tabpanel", id: "nkb-panel-skills", "aria-labelledby": "nkb-tab-skills", className: "nkb-tabpanel", "data-nkb-panel": "skills", children: renderSkills() }) : null,
    tab === "recent" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "tabpanel", id: "nkb-panel-recent", "aria-labelledby": "nkb-tab-recent", className: "nkb-tabpanel", "data-nkb-panel": "recent", children: renderRecent() }) : null
  ] });
  if (view === "overview") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: rootRef, className: "nkb-root", ...rootAttrs, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-frame nkb-frame--overview", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      KnowledgeOverview,
      {
        model: overviewModel,
        banner: banners,
        empty: emptyLibrary,
        readOnly,
        offline,
        onAddMaterial: openAddMaterial,
        onSearch: openSearchMaterial,
        onOpenEntry: openEntry,
        onOpenHome: openHome,
        onOpenSkills: openSkills
      }
    ) }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: rootRef, className: "nkb-root", ...rootAttrs, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-frame", children: [
    hero,
    banners,
    body,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { className: "nkb-footer", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
        "\u63D2\u4EF6 no996-workbench-knowledge v",
        meta.plugin?.version ?? "0.1.0",
        " \xB7 \u5B98\u65B9 DSH Web Host / Client \xB7 \u6570\u636E\u6839 ",
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-mono", children: meta.root })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u505C\u7528\u6216\u5378\u8F7D\u63D2\u4EF6\u4E0D\u4F1A\u5220\u9664\u77E5\u8BC6\u5E93\u6587\u4EF6\uFF1B\u7D22\u5F15\u4EC5\u5B58\u4E8E\u5E93\u5185 .no996/\uFF0C\u53EF\u91CD\u5EFA\u3002" })
    ] })
  ] }) });
}
function KnowledgeSidebar({ sessionId, presentation, dismissOverlay, layout }) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const [meta, setMeta] = (0, import_react.useState)(null);
  const [bindingRes, setBindingRes] = (0, import_react.useState)(null);
  const [projects, setProjects] = (0, import_react.useState)([]);
  const [files, setFiles] = (0, import_react.useState)([]);
  const [filesLoading, setFilesLoading] = (0, import_react.useState)(false);
  const [failed, setFailed] = (0, import_react.useState)(null);
  const [bindingError, setBindingError] = (0, import_react.useState)(null);
  const [opError, setOpError] = (0, import_react.useState)(null);
  const [notice, setNotice] = (0, import_react.useState)(null);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [pickerOpen, setPickerOpen] = (0, import_react.useState)(false);
  const [pickerQuery, setPickerQuery] = (0, import_react.useState)("");
  const [seenRevision, setSeenRevision] = (0, import_react.useState)(null);
  const aliveRef = (0, import_react.useRef)(true);
  const metaRef = (0, import_react.useRef)(null);
  const bindingRef = (0, import_react.useRef)(null);
  const revRef = (0, import_react.useRef)(-1);
  const libKeyRef = (0, import_react.useRef)(null);
  const seenKeyRef = (0, import_react.useRef)("");
  const triggerRef = (0, import_react.useRef)(() => {
  });
  const busyRef = (0, import_react.useRef)(false);
  const pickerOpenRef = (0, import_react.useRef)(false);
  const filesLoadedForRef = (0, import_react.useRef)(null);
  const sessionRef = (0, import_react.useRef)(sid);
  const filesCtrlRef = (0, import_react.useRef)(null);
  const tickCtrlRef = (0, import_react.useRef)(null);
  busyRef.current = busy;
  pickerOpenRef.current = pickerOpen;
  sessionRef.current = sid;
  (0, import_react.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      triggerRef.current = () => {
      };
      try {
        filesCtrlRef.current?.abort();
      } catch {
      }
      try {
        tickCtrlRef.current?.abort();
      } catch {
      }
    };
  }, []);
  (0, import_react.useEffect)(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4e3);
    return () => clearTimeout(timer);
  }, [notice]);
  const loadFiles = (0, import_react.useCallback)(async () => {
    if (!aliveRef.current) return;
    try {
      filesCtrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    filesCtrlRef.current = ctrl;
    setFilesLoading(true);
    try {
      const res = await api("/tree", { timeoutMs: 15e3, signal: ctrl.signal });
      if (!aliveRef.current || ctrl.signal.aborted) return;
      const flat = walkFiles(Array.isArray(res?.children) ? res.children : []).map((f) => ({ rel: f.rel, name: f.name, kind: f.kind }));
      flat.sort((a, b) => a.rel.localeCompare(b.rel));
      setFiles(flat);
      filesLoadedForRef.current = libKeyRef.current;
    } catch (e) {
      if (aliveRef.current && !isAbortError(e)) setOpError(describeError(e));
    } finally {
      if (aliveRef.current && filesCtrlRef.current === ctrl) setFilesLoading(false);
    }
  }, []);
  const rememberSeen = (0, import_react.useCallback)((rev) => {
    if (!seenKeyRef.current || typeof rev !== "number" || !Number.isFinite(rev)) return;
    writeSeen(seenKeyRef.current, rev);
    setSeenRevision(rev);
  }, []);
  const applyMutationResult = (0, import_react.useCallback)((res, message) => {
    if (!aliveRef.current || !res) return;
    bindingRef.current = res;
    setBindingRes(res);
    const rev = typeof res?.revision === "number" ? res.revision : metaRef.current?.revision;
    if (typeof rev === "number") {
      revRef.current = rev;
      rememberSeen(rev);
    }
    setNotice(message);
    setOpError(null);
  }, [rememberSeen]);
  (0, import_react.useEffect)(() => {
    if (!sid) return;
    let cancelled = false;
    let timer = null;
    let tickBusy = false;
    let projectsLoaded = false;
    const schedule = () => {
      if (cancelled) return;
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      timer = setTimeout(() => {
        void tick();
      }, hidden ? HIDDEN_POLL_MS : POLL_MS);
    };
    const tick = async () => {
      if (cancelled || tickBusy) return;
      tickBusy = true;
      const ctrl = new AbortController();
      tickCtrlRef.current = ctrl;
      try {
        let m;
        try {
          m = await api("/meta", { timeoutMs: 12e3, signal: ctrl.signal });
        } catch (e) {
          if (cancelled || ctrl.signal.aborted) return;
          if (!isAbortError(e)) setFailed(describeError(e));
          return;
        }
        if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
        setFailed(null);
        metaRef.current = m;
        setMeta(m);
        const nextLibKey = `${m.libraryId || ""}|${m.root || ""}`;
        if (libKeyRef.current !== null && libKeyRef.current !== nextLibKey) {
          libKeyRef.current = nextLibKey;
          bindingRef.current = null;
          setBindingRes(null);
          setProjects([]);
          setFiles([]);
          setPickerOpen(false);
          setOpError(null);
          setNotice(null);
          setBindingError(null);
          revRef.current = -1;
          projectsLoaded = false;
          filesLoadedForRef.current = null;
          seenKeyRef.current = seenStorageKey(sid, nextLibKey);
          setSeenRevision(readSeen(seenKeyRef.current));
        } else {
          libKeyRef.current = nextLibKey;
          if (!seenKeyRef.current) {
            seenKeyRef.current = seenStorageKey(sid, nextLibKey);
            setSeenRevision(readSeen(seenKeyRef.current));
          }
        }
        if (m.configured && m.initialized) {
          try {
            const res = await api("/session/binding/get", { method: "POST", body: { sessionId: sid }, timeoutMs: 12e3, signal: ctrl.signal });
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
            setBindingError(null);
            bindingRef.current = res;
            setBindingRes(res);
            const rev = typeof res?.revision === "number" ? res.revision : typeof m.revision === "number" ? m.revision : 0;
            const key = seenKeyRef.current;
            if (key) {
              const stored = readSeen(key);
              if (stored === null) {
                writeSeen(key, rev);
                setSeenRevision(rev);
              } else if (stored > rev) {
                writeSeen(key, rev);
                setSeenRevision(rev);
              } else {
                setSeenRevision(stored);
              }
            }
            const changed = rev !== revRef.current;
            if (changed || !projectsLoaded) {
              revRef.current = rev;
              try {
                const p = await api("/projects", { timeoutMs: 12e3, signal: ctrl.signal });
                if (!cancelled && !ctrl.signal.aborted && aliveRef.current) {
                  setProjects(Array.isArray(p?.projects) ? p.projects : []);
                  projectsLoaded = true;
                }
              } catch {
              }
              if (pickerOpenRef.current) void loadFiles();
            }
          } catch (e) {
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
            if (!isAbortError(e)) setBindingError(describeError(e));
          }
        } else {
          bindingRef.current = null;
          setBindingRes(null);
          setProjects([]);
        }
      } finally {
        if (tickCtrlRef.current === ctrl) tickCtrlRef.current = null;
        tickBusy = false;
        if (!cancelled) schedule();
      }
    };
    triggerRef.current = () => {
      if (cancelled) return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (!tickBusy) void tick();
    };
    void tick();
    const onVisibility = () => {
      if (cancelled || typeof document === "undefined") return;
      if (document.visibilityState === "visible") triggerRef.current();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      try {
        tickCtrlRef.current?.abort();
      } catch {
      }
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      triggerRef.current = () => {
      };
    };
  }, [sid, loadFiles]);
  const mutateBinding = (0, import_react.useCallback)(async (patch, message) => {
    if (!sessionRef.current) return;
    if (busyRef.current) return;
    const m = metaRef.current;
    if (m?.readOnly || m?.lockConflict) {
      setOpError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\uFF09\uFF0C\u65E0\u6CD5\u4FEE\u6539\u4F1A\u8BDD\u7ED1\u5B9A\u3002");
      return;
    }
    if (m?.missingRoot) {
      setOpError("\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u79BB\u7EBF\uFF0C\u6062\u590D\u540E\u624D\u80FD\u4FEE\u6539\u4F1A\u8BDD\u7ED1\u5B9A\u3002");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setOpError(null);
    setNotice(null);
    try {
      const res = await api("/session/binding/set", { method: "POST", body: { sessionId: sessionRef.current, ...patch }, timeoutMs: 15e3 });
      if (!aliveRef.current) return;
      applyMutationResult(res, message);
      triggerRef.current();
    } catch (e) {
      if (!aliveRef.current || isAbortError(e)) return;
      setOpError(describeError(e));
      if (errorStatus(e) === 423 || errorCode(e) === "LIBRARY_LOCKED") triggerRef.current();
      if (errorStatus(e) === 409 || errorCode(e) === "REVISION_CONFLICT") triggerRef.current();
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }, [applyMutationResult]);
  const togglePin = (0, import_react.useCallback)((rel) => {
    const current = Array.isArray(bindingRef.current?.binding?.pinned) ? bindingRef.current.binding.pinned : [];
    const pinned2 = current.includes(rel) ? current.filter((r) => r !== rel) : [...current, rel];
    return mutateBinding({ pinned: pinned2 }, current.includes(rel) ? "\u5DF2\u53D6\u6D88\u9009\u53D6\u8BE5\u8D44\u6599\u3002" : "\u5DF2\u9009\u53D6\u8BE5\u8D44\u6599\u3002");
  }, [mutateBinding]);
  const markSeen = () => {
    const rev = metaRef.current?.revision;
    if (typeof rev === "number") rememberSeen(rev);
  };
  const openWithIntent = (intent) => {
    const b = bindingRef.current?.binding;
    const projectId = intent && "projectId" in intent ? intent.projectId ?? null : b?.projectId ?? null;
    requestKnowledgeIntent(intent ? { ...intent, projectId } : projectId ? { projectId } : {});
    markSeen();
    try {
      layout?.selectPanel?.(PANEL_KEY);
    } catch {
    }
    try {
      dismissOverlay?.();
    } catch {
    }
  };
  const openTab = (tab) => {
    requestKnowledgeIntent({ tab });
    markSeen();
    try {
      layout?.selectPanel?.(PANEL_KEY);
    } catch {
    }
    try {
      dismissOverlay?.();
    } catch {
    }
  };
  const togglePicker = () => {
    if (pickerOpen) {
      setPickerOpen(false);
      return;
    }
    setPickerOpen(true);
    if (filesLoadedForRef.current !== libKeyRef.current || files.length === 0) void loadFiles();
  };
  const binding = bindingRes?.binding ?? null;
  const boundProjectId = binding?.projectId ?? null;
  const boundProject = boundProjectId ? bindingRes?.project ?? projects.find((p) => p.id === boundProjectId) ?? null : null;
  const pinned = Array.isArray(binding?.pinned) ? binding.pinned : [];
  const pinnedSet = new Set(pinned);
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict);
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot);
  const ready = Boolean(meta && meta.configured && meta.initialized);
  const currentRevision = typeof meta?.revision === "number" ? meta.revision : null;
  const showUpdate = Boolean(ready && currentRevision !== null && seenRevision !== null && currentRevision > seenRevision);
  const writeDisabled = busy || readOnly || offline;
  let sideState;
  if (!sid) sideState = "no-session";
  else if (failed && !meta) sideState = "error";
  else if (!meta) sideState = "loading";
  else if (!meta.configured || !meta.initialized) sideState = "uninitialized";
  else if (meta.missingRoot) sideState = "offline";
  else if (bindingError && !bindingRes) sideState = "binding-error";
  else if (!bindingRes) sideState = "loading";
  else if (boundProjectId && !boundProject) sideState = "project-missing";
  else if (boundProjectId) sideState = "bound";
  else sideState = "unbound";
  const filterText = pickerQuery.trim().toLowerCase();
  const filteredFiles = filterText ? files.filter((f) => String(f.rel).toLowerCase().includes(filterText)) : files;
  const draftsOfBound = boundProject && Array.isArray(boundProject.drafts) ? boundProject.drafts : [];
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "div",
    {
      className: `nkb-side ${presentation === "overlay" ? "nkb-side--overlay" : ""}`,
      "data-nkb-sidebar-summary": "",
      "data-nkb-side-state": sideState,
      "data-nkb-side-session": sid,
      "data-nkb-side-revision": currentRevision !== null ? String(currentRevision) : "",
      "data-nkb-side-readonly": readOnly ? "true" : "false",
      role: "group",
      "aria-label": "\u77E5\u8BC6\u5E93\u4F1A\u8BDD\u6458\u8981",
      children: [
        failed ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__banner nkb-side__banner--warn", role: "status", "data-nkb-side-service-error": true, children: [
          "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF1A",
          failed,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", style: { marginLeft: 6 }, onClick: () => triggerRef.current(), "data-nkb-side-retry": true, children: "\u91CD\u8BD5" })
        ] }) : null,
        !sid ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", "data-nkb-side-no-session": true, children: "\u672A\u83B7\u53D6\u5230\u5F53\u524D\u4F1A\u8BDD\u6807\u8BC6\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u77E5\u8BC6\u5E93\u7ED1\u5B9A\u3002" }) : null,
        sid && !meta && !failed ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", "data-nkb-side-loading": true, children: "\u6B63\u5728\u8BFB\u53D6\u77E5\u8BC6\u5E93\u4E0E\u5F53\u524D\u4F1A\u8BDD\u7ED1\u5B9A\u2026" }) : null,
        sid && failed && !meta ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-small", "data-nkb-side-error": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u4E0D\u53EF\u7528\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-side__btn", style: { marginTop: 6 }, onClick: () => triggerRef.current(), "data-nkb-side-retry": true, children: "\u91CD\u8BD5" })
        ] }) : null,
        sid && meta && (!meta.configured || !meta.initialized) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__empty", "data-nkb-side-uninitialized": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: meta.configured ? "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316\uFF0C\u8BF7\u5148\u5B8C\u6210\u76EE\u5F55\u786E\u8BA4\u3002" : "\u5C1A\u672A\u914D\u7F6E\u77E5\u8BC6\u5E93\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-side__btn", style: { marginTop: 6 }, onClick: () => openWithIntent({}), "data-nkb-side-setup": true, children: "\u53BB\u8BBE\u7F6E\u77E5\u8BC6\u5E93" })
        ] }) : null,
        sid && ready ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          offline ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__banner nkb-side__banner--warn", role: "status", "data-nkb-side-offline": true, children: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u79BB\u7EBF\uFF0C\u5DF2\u4FDD\u7559\u672C\u5730\u89C6\u56FE\uFF1B\u6062\u590D\u540E\u81EA\u52A8\u8865\u9F50\u3002" }) : null,
          readOnly ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__banner nkb-side__banner--warn", role: "status", "data-nkb-side-readonly-banner": true, children: "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF0C\u4F1A\u8BDD\u7ED1\u5B9A\u4E0E\u8D44\u6599\u9009\u53D6\u5DF2\u505C\u7528\u3002" }) : null,
          bindingError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__banner nkb-side__banner--error", role: "alert", "data-nkb-side-binding-error": true, children: [
            "\u8BFB\u53D6\u4F1A\u8BDD\u7ED1\u5B9A\u5931\u8D25\uFF1A",
            bindingError,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", style: { marginLeft: 6 }, onClick: () => triggerRef.current(), "data-nkb-side-retry": true, children: "\u91CD\u8BD5" })
          ] }) : null,
          !bindingRes && !bindingError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", "data-nkb-side-loading": true, children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u4F1A\u8BDD\u7ED1\u5B9A\u2026" }) : null,
          bindingRes ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "nkb-side__field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-side__label", children: "\u7ED1\u5B9A\u9879\u76EE" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "select",
                {
                  className: "nkb-input nkb-side__select",
                  value: boundProjectId ?? "",
                  onChange: (e) => {
                    const value = e.target.value;
                    void mutateBinding({ projectId: value || null }, value ? "\u5DF2\u7ED1\u5B9A\u9879\u76EE\u3002" : "\u5DF2\u53D6\u6D88\u9879\u76EE\u7ED1\u5B9A\u3002");
                  },
                  disabled: writeDisabled,
                  "aria-label": "\u4E3A\u5F53\u524D\u4F1A\u8BDD\u9009\u62E9\u7ED1\u5B9A\u9879\u76EE",
                  "data-nkb-side-project-select": true,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u672A\u7ED1\u5B9A\u9879\u76EE" }),
                    projects.map((p) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: p.id, children: p.name }, p.id)),
                    boundProjectId && !projects.some((p) => p.id === boundProjectId) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: boundProjectId, children: boundProject ? boundProject.name : "\uFF08\u7ED1\u5B9A\u9879\u76EE\u5DF2\u4E0D\u5B58\u5728\uFF09" }) : null
                  ]
                }
              )
            ] }),
            boundProjectId && boundProject ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__project", "data-nkb-side-project": boundProject.id, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__project-name", "data-nkb-side-project-name": true, children: boundProject.name }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u4E0B\u4E00\u6B65" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "data-nkb-side-next": true, children: boundProject.next || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u6700\u65B0\u4EA4\u4ED8" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-side__value", children: boundProject.delivery && boundProject.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "nkb-side__link",
                    onClick: () => openWithIntent({ projectId: boundProject.id, docRel: boundProject.delivery.rel }),
                    "data-nkb-side-open-delivery": boundProject.delivery.rel,
                    title: boundProject.delivery.rel,
                    children: boundProject.delivery.name || String(boundProject.delivery.rel).split("/").pop()
                  }
                ) : boundProject.delivery ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-status nkb-status--warn", children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-muted", "data-nkb-side-delivery-none": true, children: "\u672A\u6307\u5B9A" }) })
              ] }),
              draftsOfBound.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__hint", "data-nkb-side-drafts": true, children: [
                "\u6709\u65B0\u6587\u4EF6 ",
                draftsOfBound.length,
                " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u66FF\u6362\u6B63\u5F0F\u4EA4\u4ED8\uFF09"
              ] }) : null
            ] }) : boundProjectId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__empty", "data-nkb-side-project-missing": true, children: "\u7ED1\u5B9A\u9879\u76EE\u5DF2\u4E0D\u5B58\u5728\uFF08\u53EF\u80FD\u5DF2\u88AB\u5220\u9664\uFF09\u3002\u8BF7\u91CD\u65B0\u9009\u62E9\u7ED1\u5B9A\u9879\u76EE\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__empty", "data-nkb-side-unbound": true, children: "\u5F53\u524D\u4F1A\u8BDD\u5C1A\u672A\u7ED1\u5B9A\u9879\u76EE" }),
            showUpdate ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__update", role: "status", "data-nkb-side-update": true, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                "\u672C\u4F1A\u8BDD\u4E0A\u6B21\u67E5\u770B r",
                seenRevision,
                " \u540E\uFF0C\u77E5\u8BC6\u5E93\u6709\u66F4\u65B0\uFF08\u5F53\u524D r",
                currentRevision,
                "\uFF09\u3002"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", onClick: markSeen, "data-nkb-side-mark-seen": true, "aria-label": "\u5C06\u77E5\u8BC6\u5E93\u66F4\u65B0\u6807\u8BB0\u4E3A\u5DF2\u8BFB", children: "\u77E5\u9053\u4E86" })
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__section-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nkb-side__label", children: [
                "\u5DF2\u9009\u53D6\u8D44\u6599\uFF08",
                pinned.length,
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "nkb-btn nkb-btn--sm",
                  onClick: togglePicker,
                  disabled: writeDisabled,
                  "aria-expanded": pickerOpen,
                  "data-nkb-side-pick-toggle": true,
                  children: pickerOpen ? "\u6536\u8D77\u9009\u53D6" : "\u9009\u53D6\u8D44\u6599"
                }
              )
            ] }),
            pinned.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", "data-nkb-side-pinned-empty": true, children: "\u5C1A\u672A\u9009\u53D6\u8D44\u6599" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "nkb-side__pins", "data-nkb-side-pinned": true, children: pinned.map((rel) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nkb-side__pin", "data-nkb-side-pinned-item": rel, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "nkb-side__pin-link",
                  onClick: () => openWithIntent({ projectId: boundProjectId, docRel: rel }),
                  title: rel,
                  "data-nkb-side-open-pinned": rel,
                  children: String(rel).split("/").pop()
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "nkb-btn nkb-btn--sm",
                  onClick: () => void togglePin(rel),
                  disabled: writeDisabled,
                  "aria-label": `\u53D6\u6D88\u9009\u53D6 ${rel}`,
                  "data-nkb-side-unpin": rel,
                  children: "\u53D6\u6D88\u9009\u53D6"
                }
              )
            ] }, rel)) }),
            pickerOpen ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__picker", "data-nkb-side-picker": true, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  className: "nkb-input nkb-side__filter",
                  value: pickerQuery,
                  onChange: (e) => setPickerQuery(e.target.value),
                  placeholder: "\u7B5B\u9009\u5E93\u5185\u6587\u4EF6\u2026",
                  "aria-label": "\u7B5B\u9009\u5E93\u5185\u6587\u4EF6",
                  "data-nkb-side-filter": true
                }
              ),
              filesLoading ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", children: "\u6B63\u5728\u8BFB\u53D6\u5E93\u5185\u6587\u4EF6\u2026" }) : files.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", children: "\u77E5\u8BC6\u5E93\u6682\u65E0\u53EF\u9009\u53D6\u6587\u4EF6\u3002" }) : filteredFiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", children: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "nkb-side__filelist", children: filteredFiles.slice(0, 60).map((f) => {
                const isPinned = pinnedSet.has(f.rel);
                return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nkb-side__filerow", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    "button",
                    {
                      type: "button",
                      className: `nkb-btn nkb-btn--sm ${isPinned ? "nkb-btn--primary" : ""}`,
                      onClick: () => void togglePin(f.rel),
                      disabled: writeDisabled,
                      "aria-pressed": isPinned,
                      "aria-label": `${isPinned ? "\u53D6\u6D88\u9009\u53D6" : "\u9009\u53D6"} ${f.rel}`,
                      "data-nkb-side-pick-file": f.rel,
                      children: isPinned ? "\u5DF2\u9009\u53D6" : "\u9009\u53D6"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-side__filename", title: f.rel, children: f.rel })
                ] }, f.rel);
              }) }),
              filteredFiles.length > 60 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-small nkb-muted", children: "\u4EC5\u663E\u793A\u524D 60 \u9879\uFF0C\u8BF7\u7EE7\u7EED\u8F93\u5165\u7B5B\u9009\u3002" }) : null
            ] }) : null
          ] }) : null
        ] }) : null,
        opError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__banner nkb-side__banner--error", role: "alert", "data-nkb-side-error-message": true, children: opError }) : null,
        notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-side__banner nkb-side__banner--ok", role: "status", "aria-live": "polite", "data-nkb-side-notice": true, children: notice }) : null,
        ready ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__quick", "data-nkb-side-quick": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", "data-nkb-side-open-tab": "home", onClick: () => openTab("home"), children: "\u603B\u63A7\u53F0" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", "data-nkb-side-open-tab": "projects", onClick: () => openTab("projects"), children: "\u9879\u76EE" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", "data-nkb-side-open-tab": "skills", onClick: () => openTab("skills"), children: "\u6280\u80FD\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm", "data-nkb-side-open-tab": "recent", onClick: () => openTab("recent"), children: "\u6700\u8FD1\u66F4\u65B0" })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-side__footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "nkb-btn nkb-btn--sm nkb-side__open", onClick: () => openWithIntent(), "data-nkb-side-open": true, children: "\u6253\u5F00\u77E5\u8BC6\u5E93" }),
          meta && meta.configured && meta.initialized ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-side__meta", "data-nkb-side-meta": true, children: offline ? "\u79BB\u7EBF" : readOnly ? "\u53EA\u8BFB" : `\u8D44\u6599 ${meta.docsCount ?? 0} \u4EFD \xB7 r${currentRevision ?? 0}` }) : null
        ] })
      ]
    }
  );
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "no996-workbench-knowledge");
    style.textContent = styles_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, "workbench-knowledge: scoped styles");
  const Panel = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(KnowledgePanel, { layout: ctx.layout });
  const Sidebar = (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    KnowledgeSidebar,
    {
      sessionId: props?.sessionId,
      presentation: props?.presentation,
      dismissOverlay: props?.dismissOverlay,
      layout: ctx.layout
    },
    String(props?.sessionId ?? "none")
  );
  ctx.effect(
    () => ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL_KEY }, Panel)),
    "workbench-knowledge: main panel"
  );
  ctx.effect(
    () => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_KEY, order: 45, label: () => "\u77E5\u8BC6\u5E93" }, KnowledgeGlyph)),
    "workbench-knowledge: sidebar entry"
  );
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.session.panel.section",
      () => ctx.slots.register({ name: "conversation.session.panel.section", id: "no996.knowledge.summary", order: 60, label: () => "\u77E5\u8BC6\u5E93" }, Sidebar)
    ),
    "workbench-knowledge: conversation sidebar summary"
  );
}
return module.exports; } });

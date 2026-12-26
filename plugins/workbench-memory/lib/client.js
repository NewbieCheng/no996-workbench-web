window.__ModuleLoader__.load({ id: "no996-workbench-memory", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react11 = require("react");
var import_dsh_client_ui_primitives13 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/panel.css
var panel_default = '/* No996 Workbench Memory \u2014 \u8BB0\u5FC6 UI v3.\n * Scoped to the memory surfaces (.nwm-root, .nwm-side, .nwm-input, each with\n * .wb-ui). Colors, radii, type scale and control sizes come from the shared\n * --wb-* tokens; no raw color literals and no global element/root overrides. */\n\n/* ------------------------------- page shell ------------------------------ */\n\n.nwm-root {\n  height: 100%;\n  min-height: 0;\n  min-width: 0;\n  background: var(--wb-bg);\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.nwm-shell {\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n  height: 100%;\n  overflow: hidden;\n}\n\n.nwm-body {\n  min-width: 0;\n}\n\n.nwm-root :where(code) {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n}\n\n.nwm-muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-eyebrow {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-weight: 500;\n  letter-spacing: 0.02em;\n}\n\n.nwm-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-badge--muted {\n  color: var(--wb-muted);\n}\n\n.nwm-section {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n  padding: 18px 0;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-section-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-section-head > div:first-child {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nwm-section-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nwm-section-head p {\n  margin: 0;\n  max-width: 84ch;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nwm-section-head__actions {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.nwm-subsection {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nwm-subsection__head h3 {\n  margin: 0 0 2px;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-subsection__head p {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n/* --------------------------------- overview ------------------------------ */\n\n.nwm-overview {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n}\n\n.nwm-ov-rows {\n  margin-top: 16px;\n}\n\n/* --------------------------------- loading ------------------------------- */\n\n.nwm-loading {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nwm-skeleton-stats {\n  display: flex;\n  align-items: stretch;\n  border-top: 1px solid var(--wb-border);\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-skeleton-stat {\n  flex: 1 1 0;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 18px 24px;\n  border-left: 1px solid var(--wb-border);\n}\n\n.nwm-skeleton-stat:first-child {\n  border-left: 0;\n  padding-left: 2px;\n}\n\n.nwm-skeleton-rows {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nwm-skeleton-row {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 14px 6px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-skeleton-row__lines {\n  flex: 1 1 auto;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-loading__text {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-loading--entries {\n  flex: 1 1 auto;\n  min-height: 0;\n  gap: 12px;\n}\n\n.nwm-skeleton-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-skeleton-workspace {\n  flex: 1 1 auto;\n  min-height: 0;\n  display: grid;\n  grid-template-columns: minmax(300px, 340px) minmax(0, 1fr);\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-skeleton-list {\n  display: flex;\n  flex-direction: column;\n  border-right: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-skeleton-list .nwm-skeleton-row {\n  align-items: flex-start;\n}\n\n.nwm-skeleton-detail {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding: 18px 2px 20px 24px;\n  min-width: 0;\n}\n\n.nwm-skeleton-detail__meta {\n  display: flex;\n  gap: 6px;\n}\n\n/* ------------------------------- state views ----------------------------- */\n\n.nwm-state {\n  flex: 1 1 auto;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 280px;\n  padding: 24px 12px 48px;\n}\n\n.nwm-guide .wb-empty {\n  max-width: 46ch;\n}\n\n/* --------------------------------- updates ------------------------------- */\n\n.nwm-updates {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n}\n\n.nwm-update-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-update-row {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  width: 100%;\n  padding: 10px 6px;\n  border-bottom: 1px solid var(--wb-border);\n  color: var(--wb-fg);\n  transition: background 0.14s ease;\n}\n\n.nwm-update-row:hover {\n  background: var(--wb-hover);\n}\n\n.nwm-update-row__title {\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-update-row__meta {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-update-item {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  padding: 10px 4px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-update-item:last-child {\n  border-bottom: 0;\n}\n\n.nwm-update-item__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-update-item__kind {\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n}\n\n.nwm-update-item__time {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-update-item__summary {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- memories ------------------------------- */\n\n.nwm-memories {\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  gap: 10px;\n  min-width: 0;\n  min-height: 0;\n}\n\n.nwm-toolbar {\n  flex: none;\n  align-items: center;\n  gap: 8px;\n}\n\n.nwm-search {\n  flex: 1 1 240px;\n  max-width: 560px;\n  min-width: 200px;\n}\n\n.nwm-search-spinner {\n  flex: none;\n  color: var(--wb-muted);\n}\n\n.nwm-filters {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-scope-help {\n  align-self: center;\n}\n\n.nwm-reset {\n  padding: 0 4px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-chip-clear {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  margin-left: 3px;\n  padding: 0;\n  border: 0;\n  border-radius: 50%;\n  background: transparent;\n  color: inherit;\n  cursor: pointer;\n  opacity: 0.7;\n}\n\n.nwm-chip-clear:hover {\n  background: var(--wb-hover);\n  opacity: 1;\n}\n\n.nwm-list__head {\n  flex: none;\n  padding: 0 2px;\n}\n\n.nwm-list-mode {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-filter-chip {\n  display: inline-flex;\n  align-items: center;\n}\n\n.nwm-workspace {\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n  display: grid;\n  grid-template-columns: minmax(300px, 340px) minmax(0, 1fr);\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-workspace--detail-only {\n  grid-template-columns: minmax(0, 1fr);\n}\n\n.nwm-workspace--empty {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border-top: 0;\n  padding: 20px 0;\n}\n\n.nwm-workspace--narrow {\n  grid-template-columns: minmax(0, 1fr);\n}\n\n.nwm-empty-stage {\n  width: 100%;\n  max-width: 460px;\n}\n\n.nwm-list {\n  min-width: 0;\n  min-height: 0;\n  overflow: auto;\n  border-right: 1px solid var(--wb-border);\n}\n\n.nwm-workspace--narrow .nwm-list,\n.nwm-workspace--detail-only .nwm-list {\n  border-right: 0;\n}\n\n.nwm-list__items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-row {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  width: 100%;\n  padding: 18px 18px 17px 20px;\n  border-bottom: 1px solid var(--wb-border);\n  color: var(--wb-fg);\n  transition: background 0.14s ease;\n}\n\n.nwm-row:hover {\n  background: var(--wb-hover);\n}\n\n.nwm-row[aria-current="true"] {\n  background: var(--wb-active);\n  box-shadow: inset 3px 0 0 var(--wb-accent);\n}\n\n.nwm-row__top {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.nwm-row__title {\n  min-width: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__rev {\n  flex: none;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-row__badges {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.nwm-row__snippet {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 10px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-row__match {\n  color: var(--wb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nwm-detail {\n  min-width: 0;\n  min-height: 0;\n  overflow: auto;\n  padding: 14px 4px 28px 26px;\n}\n\n.nwm-detail__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 16px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-detail__title {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-detail__title h2 {\n  margin: 2px 0 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-xl);\n  font-weight: 600;\n  line-height: 1.3;\n  overflow-wrap: anywhere;\n}\n\n.nwm-detail__back {\n  margin: 0 0 0 -6px;\n}\n\n.nwm-detail__actions {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.nwm-detail__badges {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nwm-detail > .nwm-detail__badges {\n  margin-top: 10px;\n}\n\n.nwm-kv {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 0 24px;\n  margin: 14px 0 0;\n  border-top: 1px solid var(--wb-border);\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-kv--compact {\n  margin-top: 0;\n  border-top: 0;\n  border-bottom: 0;\n}\n\n.nwm-kv > div {\n  display: grid;\n  grid-template-columns: 96px minmax(0, 1fr);\n  align-items: baseline;\n  gap: 10px;\n  min-width: 0;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--wb-border);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-kv > div:last-child,\n.nwm-kv--compact > div {\n  border-bottom: 0;\n}\n\n.nwm-kv--compact > div {\n  padding: 5px 0;\n}\n\n.nwm-kv__wide {\n  grid-column: 1 / -1;\n}\n\n.nwm-kv dt {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n}\n\n.nwm-kv dd {\n  margin: 0;\n  min-width: 0;\n  color: var(--wb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nwm-kv dd code {\n  color: var(--wb-fg-2);\n}\n\n.nwm-tags {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.nwm-tag {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 7px;\n  border-radius: var(--wb-radius-sm);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: 12px;\n  line-height: 1.7;\n}\n\n.nwm-body,\n.nwm-sources {\n  margin-top: 18px;\n  min-width: 0;\n}\n\n.nwm-body h3,\n.nwm-sources h3,\n.nwm-history h3 {\n  margin: 0 0 8px;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-body pre {\n  margin: 0;\n  padding: 12px 14px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-base);\n  line-height: 1.7;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.nwm-body .wb-empty__hint,\n.nwm-sources p {\n  margin: 0;\n}\n\n.nwm-sources {\n  padding-top: 14px;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-sources ul {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-sources li {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  min-width: 0;\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-sources .nwm-status__meta {\n  margin-top: 8px;\n}\n\n.nwm-history {\n  margin-top: 16px;\n  padding-top: 14px;\n  border-top: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-history__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  margin-bottom: 6px;\n}\n\n.nwm-history__head h3 {\n  margin: 0;\n}\n\n.nwm-history ol {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-history li {\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-history li:last-child {\n  border-bottom: 0;\n}\n\n.nwm-history summary {\n  display: flex;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 6px 10px;\n  padding: 9px 2px;\n  cursor: pointer;\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-history__rev {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-history__title {\n  color: var(--wb-fg);\n  font-weight: 500;\n  overflow-wrap: anywhere;\n}\n\n.nwm-history__note {\n  color: var(--wb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nwm-history__body {\n  margin: 0 0 10px;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------- proposals ------------------------------- */\n\n.nwm-proposals,\n.nwm-traces,\n.nwm-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n}\n\n.nwm-proposals > .nwm-section:first-child,\n.nwm-traces > .nwm-section:first-child {\n  border-top: 0;\n  padding-top: 2px;\n}\n\n.nwm-proposal-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-proposal {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n  padding: 16px 0;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-proposal:first-child {\n  border-top: 0;\n  padding-top: 2px;\n}\n\n.nwm-proposal__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 14px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-proposal__head h3 {\n  margin: 2px 0 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-proposal__meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.55;\n}\n\n.nwm-proposal__rationale {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nwm-quote {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  margin: 0;\n  padding: 8px 12px;\n  border-left: 2px solid var(--wb-accent);\n  border-radius: 0 8px 8px 0;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nwm-quote span {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-diff {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.nwm-diff__row {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nwm-diff__field {\n  color: var(--wb-fg-2);\n  font-size: 12px;\n  font-weight: 600;\n}\n\n.nwm-diff__cols {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-diff__cols > div {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.nwm-diff__label {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-diff pre {\n  margin: 0;\n  padding: 8px 10px;\n  border-radius: 8px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  line-height: 1.6;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.nwm-diff__before {\n  border-left: 2px solid color-mix(in srgb, var(--wb-danger) 45%, transparent);\n}\n\n.nwm-diff__after {\n  border-left: 2px solid color-mix(in srgb, var(--wb-ok) 45%, transparent);\n}\n\n.nwm-proposal__body {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nwm-proposal__body pre {\n  margin: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-base);\n  line-height: 1.65;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.nwm-proposal__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-root .nwm-proposal--user .nwm-proposal__body pre {\n  padding: 0;\n  border: 0;\n  background: transparent;\n  font-size: var(--wb-fs-base);\n  line-height: 1.65;\n}\n\n.nwm-root .nwm-proposal__why {\n  min-width: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-root .nwm-proposal__why > summary {\n  cursor: pointer;\n  line-height: 1.6;\n}\n\n.nwm-root .nwm-proposal__why-body {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding-top: 8px;\n}\n\n.nwm-root .nwm-proposal__why-body p {\n  margin: 0;\n  color: var(--wb-fg-2);\n  line-height: 1.65;\n  overflow-wrap: anywhere;\n}\n\n.nwm-reviewed {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-reviewed li {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding: 9px 0;\n  border-bottom: 1px solid var(--wb-border);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-reviewed li:last-child {\n  border-bottom: 0;\n}\n\n.nwm-reviewed__title {\n  color: var(--wb-fg);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- traces -------------------------------- */\n\n.nwm-trace-total {\n  margin: 0;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-trace-list,\n.nwm-auto-turn-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-trace,\n.nwm-auto-turn {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 14px 0;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-trace.is-intent-target,\n.nwm-auto-turn.is-intent-target {\n  padding-left: 12px;\n  border-radius: 8px;\n  background: var(--wb-active);\n  box-shadow: inset 3px 0 0 var(--wb-accent);\n}\n\n.nwm-trace__head,\n.nwm-auto-turn__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-trace__id {\n  color: var(--wb-muted);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  word-break: break-all;\n}\n\n.nwm-auto-turn__ids {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-auto-turn__facts {\n  margin: 0;\n  padding: 6px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n}\n\n.nwm-auto-turn__aggregate {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-turn__aggregate-label {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-trace-items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n\n.nwm-trace-items li {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n  font-size: var(--wb-fs-sm);\n  min-width: 0;\n}\n\n.nwm-trace-reasons {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-trace-empty {\n  margin: 0;\n}\n\n.nwm-binding-form {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-binding-input {\n  flex: 1 1 260px;\n  max-width: 520px;\n}\n\n/* --------------------------- native auto evidence ------------------------ */\n\n.nwm-auto-policy {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 12px 14px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n}\n\n.nwm-auto-policy__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.nwm-auto-chain {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-chain__step {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 8px;\n  border-radius: var(--wb-radius-sm);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  line-height: 1.6;\n  white-space: nowrap;\n}\n\n.nwm-auto-chain__step b {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-auto-chain__step--assembled {\n  color: var(--wb-fg);\n}\n\n.nwm-auto-chain__step--carried,\n.nwm-auto-chain__step--referenced {\n  background: var(--wb-ok-soft);\n  color: var(--wb-ok);\n}\n\n.nwm-auto-chain__step--carried b,\n.nwm-auto-chain__step--referenced b {\n  color: var(--wb-ok);\n}\n\n.nwm-auto-chain__arrow {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-auto-items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nwm-auto-item {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n  padding: 7px 0 7px 10px;\n  border-left: 2px solid var(--wb-border);\n}\n\n.nwm-auto-item__head {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.nwm-auto-item__title {\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-auto-item__meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-auto-code,\n.nwm-auto-item__id {\n  color: var(--wb-muted);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-auto-muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.nwm-auto-empty-line {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-reason {\n  padding: 7px 10px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-auto-reason--warn {\n  border-color: color-mix(in srgb, var(--wb-warn) 28%, transparent);\n  background: var(--wb-warn-soft);\n  color: var(--wb-warn);\n}\n\n.nwm-auto-reason--danger {\n  border-color: color-mix(in srgb, var(--wb-danger) 28%, transparent);\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n}\n\n.nwm-auto-reason--muted {\n  color: var(--wb-muted);\n}\n\n.nwm-auto-aggregate {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: 11.5px;\n}\n\n.nwm-auto-form {\n  display: flex;\n  flex-direction: column;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-auto-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  min-width: 0;\n  padding: 14px 2px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-auto-row__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.nwm-auto-row__copy b {\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-auto-row__copy small {\n  color: var(--wb-muted);\n  font-size: 12px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-auto-days {\n  flex: none;\n  width: 96px;\n}\n\n.nwm-auto-form__actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding-top: 12px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-form__actions > .nwm-muted {\n  flex: 1 1 240px;\n  font-size: 12px;\n}\n\n/* -------------------------------- settings ------------------------------- */\n\n.nwm-status {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  border-top: 1px solid var(--wb-border);\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-status__card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 16px 20px;\n  border-left: 1px solid var(--wb-border);\n  background: var(--wb-surface);\n}\n\n.nwm-status__card:first-child {\n  border-left: 0;\n  padding-left: 16px;\n}\n\n.nwm-status__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-status__label {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n}\n\n.nwm-path {\n  display: block;\n  padding: 8px 10px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-bg);\n  color: var(--wb-fg);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-status__meta {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 12px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-status__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  color: var(--wb-fg-2);\n  font-size: 12.5px;\n}\n\n.nwm-stats b {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-pills {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.nwm-title-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n/* ------------------------------- setup form ------------------------------ */\n\n.nwm-setup {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n  max-width: 720px;\n  padding: 18px 0 8px;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-setup__text {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n}\n\n.nwm-setup__form {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  max-width: 720px;\n  min-width: 0;\n}\n\n.nwm-setup__hint {\n  margin: 0;\n  font-size: 12px;\n}\n\n.nwm-form__actions {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-sheet-form {\n  min-width: 0;\n}\n\n.nwm-form-note {\n  margin: 0;\n  font-size: 12px;\n}\n\n/* --------------------- conversation session panel summary ---------------- */\n\n.nwm-side {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: var(--wb-line);\n}\n\n/* Native session-panel activity rows own the outer look; the plugin only\n   styles the expanded drawer and its compact native action button. */\n.nwm-act-actions {\n  display: inline-flex;\n  align-items: center;\n  min-width: 0;\n}\n\n.nwm-act-goto {\n  display: grid;\n  place-items: center;\n  flex: none;\n  width: 16px;\n  height: 20px;\n  color: var(--dsw-alias-label-tertiary, var(--wb-muted));\n  pointer-events: none;\n}\n\n.nwm-act-icon-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border: 0;\n  border-radius: var(--dsw-radius-xs, 4px);\n  background: transparent;\n  color: var(--dsw-alias-label-tertiary, var(--wb-muted));\n  cursor: pointer;\n}\n\n@media (hover: hover) {\n  .nwm-act-icon-btn:hover:not(:disabled) {\n    color: var(--dsw-alias-label-primary, var(--wb-fg));\n  }\n}\n\n.nwm-act-icon-btn:focus-visible {\n  outline: 2px solid var(--dsw-alias-state-business-primary, var(--wb-accent));\n  outline-offset: -2px;\n}\n\n.nwm-act-icon-btn:disabled {\n  opacity: 0.45;\n  cursor: default;\n}\n\n.nwm-side.nwm-act-detail {\n  gap: 6px;\n  min-width: 0;\n  padding: 4px 6px 8px 30px;\n  color: var(--dsw-alias-label-secondary, var(--wb-fg-2));\n  font-size: 12px;\n  line-height: 18px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-act-detail .nwm-side__items li {\n  padding: 4px 0;\n  border: 0;\n  border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1, var(--wb-border)) 70%, transparent);\n  border-radius: 0;\n  background: transparent;\n}\n\n.nwm-act-detail .nwm-side__items li:first-child {\n  border-top: 0;\n  padding-top: 0;\n}\n\n.nwm-act-detail .nwm-side__items li:last-child {\n  padding-bottom: 0;\n}\n\n.nwm-act-detail .nwm-side__actions {\n  padding-top: 4px;\n}\n\n.nwm-side__loading {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 12px 2px;\n  color: var(--wb-muted);\n  font-size: 12px;\n}\n\n.nwm-side__empty {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 4px 0 10px;\n  min-width: 0;\n}\n\n.nwm-side__empty-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-side__muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__chain-status {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding: 0 0 10px;\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-side__block {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-side__label {\n  color: var(--wb-fg-2);\n  font-size: 11.5px;\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n\n.nwm-side__badges {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n}\n\n.nwm-side__warn {\n  padding: 7px 9px;\n  border: 1px solid color-mix(in srgb, var(--wb-warn) 28%, transparent);\n  border-radius: 8px;\n  background: var(--wb-warn-soft);\n  color: var(--wb-warn);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__error {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  padding: 7px 9px;\n  border: 1px solid color-mix(in srgb, var(--wb-danger) 28%, transparent);\n  border-radius: 8px;\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__error p {\n  flex: 1 1 160px;\n  margin: 0;\n}\n\n.nwm-side__row {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 11.5px;\n  line-height: 1.5;\n}\n\n.nwm-side__row > span:first-child {\n  flex: none;\n  color: var(--wb-muted);\n}\n\n.nwm-side__row > span:last-child {\n  min-width: 0;\n  text-align: right;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__footnote {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 12px;\n  color: var(--wb-fg-2);\n  font-size: 11.5px;\n}\n\n.nwm-side__stats b {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-side__items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-side__items li {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n  padding: 4px 0;\n  border: 0;\n  border-radius: 0;\n  background: transparent;\n}\n\n.nwm-side__item-title {\n  font-size: 12px;\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__reason {\n  color: var(--wb-fg-2);\n  font-size: 11.5px;\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__pause {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nwm-side__actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  padding-top: 10px;\n}\n\n.nwm-side__switch {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 24px;\n  align-self: flex-start;\n  color: var(--wb-fg);\n  font-size: 12px;\n}\n\n.nwm-side__legacy {\n  min-width: 0;\n  padding: 8px 0;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-side__legacy > summary {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  font-weight: 500;\n  cursor: pointer;\n  user-select: none;\n}\n\n.nwm-side__legacy-body {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding-top: 6px;\n  min-width: 0;\n}\n\n.nwm-side__restore-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nwm-auto-note__row {\n  display: flex;\n  gap: 6px;\n  min-width: 0;\n  font-size: 11.5px;\n  line-height: 1.5;\n}\n\n.nwm-auto-note__key {\n  flex: none;\n  min-width: 2.8em;\n  color: var(--wb-muted);\n}\n\n.nwm-auto-note__row > span:last-child {\n  min-width: 0;\n  color: var(--wb-fg);\n  overflow-wrap: anywhere;\n}\n\n/* -------------------- composer input row: session toggle ----------------- */\n\n.nwm-input {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: 0 1 auto;\n  min-width: 0;\n  max-width: 100%;\n  vertical-align: middle;\n  font-family: inherit;\n}\n\n.nwm-input__toggle {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  box-sizing: border-box;\n  flex: none;\n  width: 30px;\n  height: 30px;\n  padding: 0;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  color: var(--wb-ok);\n  cursor: pointer;\n  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;\n}\n\n.nwm-input__toggle:hover:not(:disabled) {\n  background: var(--wb-hover);\n}\n\n.nwm-input__toggle:disabled {\n  cursor: default;\n  opacity: 0.9;\n  /* Let the native Tooltip anchor (the wrapper span) receive hover events even\n     while the button itself is disabled. */\n  pointer-events: none;\n}\n\n.nwm-input__toggle.is-paused {\n  color: var(--wb-warn);\n}\n\n.nwm-input__toggle.is-error {\n  color: var(--wb-danger);\n}\n\n.nwm-input__toggle.is-unconfigured {\n  color: var(--wb-danger);\n}\n\n.nwm-input__toggle.is-off {\n  color: var(--wb-muted);\n}\n\n.nwm-input__toggle.is-busy {\n  opacity: 0.6;\n}\n\n.nwm-input__toggle > svg {\n  display: block;\n  flex: none;\n}\n\n.nwm-sr {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n/* --------------------------- interface mode UI --------------------------- */\n\n.nwm-ov-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  padding: 2px 0 12px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-ov-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nwm-ov-head p {\n  margin: 4px 0 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nwm-pending-link {\n  align-self: flex-start;\n  margin-top: 10px;\n  padding: 0;\n  color: var(--wb-accent);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n}\n\n.nwm-traces--user {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nwm-auto-intro {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n  min-width: 0;\n  padding: 16px 18px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--wb-surface);\n}\n\n.nwm-root .nwm-auto-intro {\n  align-items: center;\n  padding: 18px 20px;\n  border-radius: var(--wb-radius-lg);\n}\n\n.nwm-root .nwm-traces--user .nwm-section-title {\n  font-size: 17px;\n}\n\n.nwm-auto-intro__copy {\n  min-width: 0;\n}\n\n.nwm-auto-intro__copy .nwm-section-title {\n  font-size: var(--wb-fs-md);\n}\n\n.nwm-auto-intro__copy p {\n  margin: 4px 0 0;\n}\n\n.nwm-auto-intro__control {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n  padding-top: 2px;\n}\n\n.nwm-auto-intro__state {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-event-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-event-row {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n  padding: 11px 0;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-event-row:first-child {\n  border-top: 0;\n  padding-top: 2px;\n}\n\n.nwm-event-row__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nwm-event-row__copy b {\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-event-row__copy small,\n.nwm-event-row__time {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nwm-event-row__time {\n  flex: none;\n  padding-top: 2px;\n  white-space: nowrap;\n}\n\n.nwm-root .nwm-traces--user .nwm-learning-row,\n.nwm-root .nwm-traces--user .nwm-usage-row {\n  display: grid;\n  grid-template-columns: 100px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 14px;\n  padding: 13px 4px;\n}\n\n.nwm-root .nwm-traces--user .nwm-usage-row-wrap {\n  display: block;\n  padding: 0;\n}\n\n.nwm-root .nwm-traces--user .nwm-event-row__time {\n  font-size: var(--wb-fs-sm);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-root .nwm-traces--user .nwm-event-row__copy b {\n  font-size: var(--wb-fs-base);\n}\n\n.nwm-root .nwm-turn-detail {\n  margin-left: 118px;\n  padding: 12px 20px 16px 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n}\n\n.nwm-root .nwm-turn-evidence {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.nwm-fold {\n  min-width: 0;\n  padding: 12px 0;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-fold > summary {\n  cursor: pointer;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n  line-height: 1.6;\n  list-style-position: inside;\n}\n\n.nwm-fold[open] > summary {\n  margin-bottom: 12px;\n  color: var(--wb-fg);\n}\n\n.nwm-auto-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-settings > .wb-mode-card {\n  margin-bottom: 14px;\n}\n\n.nwm-settings-simple {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-settings-simple__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 4px;\n}\n\n.nwm-root .nwm-mode-fold .wb-mode-card {\n  margin-top: 12px;\n}\n\n/* ------------------------------- responsive ------------------------------ */\n\n@media (max-width: 1120px) {\n  .nwm-status {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .nwm-status__card--root {\n    grid-column: 1 / -1;\n    border-left: 0;\n  }\n}\n\n@media (max-width: 960px) {\n  .nwm-workspace {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-list {\n    border-right: 0;\n  }\n\n  .nwm-detail {\n    padding: 10px 2px 24px;\n  }\n\n  .nwm-skeleton-workspace {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-skeleton-list {\n    border-right: 0;\n    border-bottom: 1px solid var(--wb-border);\n  }\n\n  .nwm-skeleton-detail {\n    padding: 14px 2px 20px;\n  }\n}\n\n@media (max-width: 700px) {\n  .nwm-status {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-status__card {\n    border-left: 0;\n    padding: 12px 14px;\n  }\n\n  .nwm-status__card + .nwm-status__card {\n    border-top: 1px solid var(--wb-border);\n  }\n\n  .nwm-kv {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-diff__cols {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-auto-row {\n    flex-wrap: wrap;\n    align-items: flex-start;\n  }\n\n  .nwm-skeleton-stats {\n    flex-direction: column;\n  }\n\n  .nwm-skeleton-stat {\n    border-left: 0;\n    padding: 12px 2px;\n  }\n\n  .nwm-skeleton-stat + .nwm-skeleton-stat {\n    border-top: 1px solid var(--wb-border);\n  }\n\n  .nwm-detail__head {\n    padding-bottom: 2px;\n  }\n\n  .nwm-section-head {\n    gap: 8px;\n  }\n}\n\n@media (max-width: 620px) {\n  .nwm-root .nwm-traces--user .nwm-learning-row,\n  .nwm-root .nwm-traces--user .nwm-usage-row {\n    grid-template-columns: minmax(0, 1fr) auto;\n    gap: 3px 9px;\n  }\n\n  .nwm-root .nwm-traces--user .nwm-event-row__time {\n    grid-column: 1 / -1;\n  }\n\n  .nwm-root .nwm-auto-intro {\n    align-items: flex-start;\n    padding: 14px;\n  }\n\n  .nwm-root .nwm-auto-intro__state {\n    display: none;\n  }\n\n  .nwm-root .nwm-turn-detail {\n    margin-left: 0;\n    padding-right: 0;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nwm-row,\n  .nwm-update-row,\n  .nwm-input__toggle {\n    transition: none;\n  }\n}\n';

// ../../shared/workbench-ui/client/ui.tsx
var import_react5 = require("react");
var import_react_dom3 = require("react-dom");
var import_dsh_client_ui_primitives6 = require("@deepseek-ai/dsh-client-ui-primitives");

// ../../shared/workbench-ui/client/tokens.css
var tokens_default = `/* No996 Workbench shared UI layer v3 \u2014 \u8BB0\u5FC6 / \u77E5\u8BC6\u5E93 plugin-owned surfaces.
 * Semantic tokens follow the host theme and the \u4ECA\u5929\u4E0D\u52A0\u73ED brand override
 * (--dsw-alias-*). Never target :root, body or host-owned selectors.
 * Both plugin bundles import this file as text and inject it inside their own
 * <style data-plugin="..."> element.

 * \u8303\u56F4\u8BF4\u660E\uFF1A\u624B\u673A\u7AEF\u4E0D\u505A\u9002\u914D\uFF08\u5F85\u5B9A\uFF09\uFF1B960px/700px \u65AD\u70B9\u4EC5\u7528\u4E8E\u684C\u9762\u7A84\u7A97\u53E3\uFF0C\u8BE6\u89C1
 * docs/COMPONENT-LIBRARY.md \u7B2C 4 \u8282\u4E0E docs/WORKBENCH-UNIFICATION-PLAN.md \u7B2C 2 \u8282\u3002 */

.wb-ui {
  --wb-bg: var(--dsw-alias-bg-base, #fbfbfc);
  --wb-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --wb-surface-2: var(--dsw-alias-bg-layer-2, #f7f8fa);
  --wb-surface-3: var(--dsw-alias-bg-layer-3, #f1f3f5);
  --wb-fg: var(--dsw-alias-label-primary, #0a0b0d);
  --wb-fg-2: var(--dsw-alias-label-secondary, #63666e);
  --wb-muted: var(--dsw-alias-label-tertiary, #81858c);
  --wb-border: var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.07));
  --wb-border-strong: var(--dsw-alias-border-l2, rgba(9, 9, 11, 0.13));
  --wb-border-stronger: var(--dsw-alias-border-l3, rgba(9, 9, 11, 0.16));
  --wb-hover: var(--dsw-alias-interactive-bg-hover, rgba(5, 29, 67, 0.05));
  --wb-active: var(--dsw-alias-interactive-bg-active, rgba(255, 100, 0, 0.1));
  --wb-accent: var(--dsw-alias-brand-primary, #ff6400);
  --wb-accent-hover: var(--dsw-alias-button-primary-hover, color-mix(in srgb, var(--wb-accent) 88%, #000));
  --wb-accent-soft: color-mix(in srgb, var(--wb-accent) 9%, transparent);
  --wb-on-accent: var(--dsw-alias-label-primary-foreground, var(--wb-bg));
  --wb-ok: var(--dsw-alias-state-success-primary, #188a5a);
  --wb-ok-soft: color-mix(in srgb, var(--wb-ok) 12%, transparent);
  --wb-warn: var(--dsw-alias-state-warn-primary, #a76a00);
  --wb-warn-soft: color-mix(in srgb, var(--wb-warn) 13%, transparent);
  --wb-danger: var(--dsw-alias-state-error-primary, #c93b3b);
  --wb-danger-soft: color-mix(in srgb, var(--wb-danger) 11%, transparent);
  --wb-focus: var(--dsw-focus-ring-color, var(--wb-accent));
  --wb-elevation: var(--dsw-elevation-panel, 0 14px 36px -14px rgba(9, 11, 17, 0.22), 0 3px 10px -6px rgba(9, 11, 17, 0.1));
  --wb-font: var(--dsw-font-family, 'Alibaba PuHuiTi', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif);
  --wb-radius-sm: 6px;
  --wb-radius-md: 10px;
  --wb-radius-lg: 12px;
  --wb-control-h: 36px;
  --wb-control-h-sm: 30px;
  --wb-fs-xs: 11.5px;
  --wb-fs-sm: 12.5px;
  --wb-fs-base: 13.5px;
  --wb-fs-md: 15px;
  --wb-fs-lg: 18px;
  --wb-fs-xl: 20px;
  --wb-line: 1.55;
  --wb-weight-strong: 600;
  --wb-gutter: clamp(16px, 1.7vw, 24px);
  --wb-topbar-h: 64px;
  --wb-z-popover: 1300;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-ui *,
.wb-ui *::before,
.wb-ui *::after {
  box-sizing: border-box;
}

.wb-ui :where(button, input, textarea) {
  font: inherit;
  color: inherit;
}

.wb-ui :where(button, a, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-ui :where(input, textarea):focus-visible {
  outline: none;
}

.wb-ui ::selection {
  background: var(--wb-accent-soft);
}

/* ----------------------------- page shell ----------------------------- */

.wb-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--wb-bg);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-page__body {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  padding: 20px var(--wb-gutter) 32px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wb-page__body--fill {
  overflow: hidden;
  padding: 16px var(--wb-gutter) 16px;
  gap: 12px;
}

/* ------------------------------- topbar ------------------------------- */

.wb-topbar {
  flex: none;
  min-width: 0;
  padding: 0 var(--wb-gutter);
  border-bottom: 1px solid var(--wb-border);
  background: var(--wb-bg);
  color: var(--wb-fg);
}

.wb-topbar__row {
  display: flex;
  align-items: stretch;
  gap: 0;
  height: calc(var(--wb-topbar-h) - 1px);
  min-height: calc(var(--wb-topbar-h) - 1px);
  min-width: 0;
}

.wb-topbar__title {
  margin: 0;
  align-self: center;
  flex: none;
  color: var(--wb-fg);
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.wb-topbar__back {
  align-self: center;
  margin: 0 6px 0 -8px;
}

.wb-topbar__tabs {
  display: flex;
  align-items: stretch;
  gap: 22px;
  margin-left: 22px;
  min-width: 0;
  flex: 0 1 auto;
  overflow-x: auto;
  scrollbar-width: none;
}

.wb-topbar__tabs::-webkit-scrollbar {
  display: none;
}

.wb-topbar__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 1px;
  border: 0;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  flex: none;
  transition: color 0.14s ease;
}

.wb-topbar__tab:hover {
  color: var(--wb-fg);
}

.wb-topbar__tab.is-active,
.wb-topbar__tab[aria-selected="true"] {
  color: var(--wb-fg);
  font-weight: 600;
}

.wb-topbar__tab.is-active::after,
.wb-topbar__tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--wb-accent);
}

.wb-tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 5px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 17px;
}

.wb-tab__count.is-hot,
.wb-tab__count.is-accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  align-self: center;
  margin-left: auto;
  padding-left: 16px;
  min-width: 0;
}

/* ------------------------------- buttons ------------------------------ */

.wb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--wb-control-h);
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  flex: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease, transform 0.1s ease;
}

.wb-btn:hover:not(:disabled) {
  background: var(--wb-hover);
}

.wb-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}

.wb-btn:disabled,
.wb-seg__item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wb-btn--sm {
  height: var(--wb-control-h-sm);
  padding: 0 11px;
  border-radius: 8px;
  font-size: var(--wb-fs-sm);
  gap: 5px;
}

.wb-btn--icon {
  width: var(--wb-control-h);
  padding: 0;
}

.wb-btn--sm.wb-btn--icon,
.wb-btn--icon.wb-btn--sm {
  width: var(--wb-control-h-sm);
}

.wb-btn__icon,
.wb-btn__label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.wb-btn__icon { flex: none; }
.wb-btn__label { gap: 6px; }
.wb-btn--sm .wb-btn__label { gap: 5px; }

.wb-btn--primary {
  background: var(--wb-accent);
  border-color: var(--wb-accent);
  color: var(--wb-on-accent);
  font-weight: 600;
}

.wb-btn--primary:hover:not(:disabled) {
  background: var(--wb-accent-hover);
  border-color: var(--wb-accent-hover);
  color: var(--wb-on-accent);
}

.wb-btn--secondary {
  background: var(--wb-surface);
  border-color: var(--wb-border-strong);
  color: var(--wb-fg);
}

.wb-btn--secondary:hover:not(:disabled) {
  background: var(--wb-surface-2);
  border-color: var(--wb-border-stronger);
}

/* tone=danger modifies either hierarchy; it is not a third style. */
.wb-btn--primary.wb-btn--danger {
  background: var(--wb-danger);
  border-color: var(--wb-danger);
  color: #ffffff;
  font-weight: 600;
}

.wb-btn--primary.wb-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--wb-danger) 88%, #000);
  border-color: color-mix(in srgb, var(--wb-danger) 88%, #000);
}

.wb-btn--secondary.wb-btn--danger {
  border-color: var(--wb-danger);
  color: var(--wb-danger);
}

.wb-btn--secondary.wb-btn--danger:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  border-color: var(--wb-danger);
  color: var(--wb-danger);
}

/* Icon-only and toolbar secondary buttons stay quiet (transparent). */
.wb-icon-btn.wb-btn--secondary,
.wb-toolbar .wb-btn--secondary,
.wb-topbar__actions .wb-btn--secondary {
  background: transparent;
  border-color: transparent;
  color: var(--wb-fg-2);
}

.wb-icon-btn.wb-btn--secondary:hover:not(:disabled),
.wb-toolbar .wb-btn--secondary:hover:not(:disabled),
.wb-topbar__actions .wb-btn--secondary:hover:not(:disabled) {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-icon-btn.wb-btn--danger,
.wb-toolbar .wb-btn--secondary.wb-btn--danger,
.wb-topbar__actions .wb-btn--secondary.wb-btn--danger {
  color: var(--wb-danger);
}

.wb-icon-btn.wb-btn--danger:hover:not(:disabled),
.wb-toolbar .wb-btn--secondary.wb-btn--danger:hover:not(:disabled),
.wb-topbar__actions .wb-btn--secondary.wb-btn--danger:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

/* Compact density: containers opt in once instead of buttons overriding height. */
.wb-density-compact {
  --wb-control-h: var(--wb-control-h-sm);
  --wb-control-h-sm: 26px;
}

.wb-spinner {
  width: 14px;
  height: 14px;
  flex: none;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: wb-spin 0.7s linear infinite;
}

@keyframes wb-spin {
  to { transform: rotate(360deg); }
}

.wb-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg-2);
  cursor: pointer;
  flex: none;
}

.wb-icon-btn:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--wb-accent);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.wb-link:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.wb-pressable {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.wb-pressable:disabled {
  cursor: not-allowed;
}

/* ------------------------------ segmented ----------------------------- */

.wb-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--wb-control-h);
  padding: 3px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  flex: none;
}

.wb-seg__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.wb-seg__item:hover:not(:disabled) {
  color: var(--wb-fg);
}

.wb-seg__item.is-active,
.wb-seg__item[aria-selected="true"] {
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(9, 11, 17, 0.08);
}

.wb-seg--sm {
  height: var(--wb-control-h-sm);
  padding: 2px;
  border-radius: 8px;
}

.wb-seg--sm .wb-seg__item {
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  font-size: 12px;
}
.wb-seg--toolbar { height: 32px; padding: 3px; border-color: var(--wb-border-strong); background: color-mix(in srgb, var(--wb-surface-2) 60%, var(--wb-bg)); } .wb-seg--toolbar .wb-seg__item { height: 24px; padding: 0 11px; border-radius: 7px; } .wb-seg--wrap { flex-wrap: wrap; height: auto; }

/* ------------------------------- toolbar ------------------------------ */

.wb-toolbar,
.wb-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-toolbar__spacer {
  flex: 1 1 auto;
}

.wb-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 260px;
  min-width: 160px;
  max-width: 560px;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-search:hover {
  border-color: var(--wb-border-stronger);
}

.wb-search:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-search--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
}

.wb-search--full {
  max-width: none;
  width: 100%;
}

.wb-search__icon {
  flex: none;
  color: var(--wb-muted);
}

.wb-search__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-search__input::placeholder {
  color: var(--wb-muted);
}

.wb-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--wb-muted);
  cursor: pointer;
  flex: none;
}

.wb-search__clear:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

/* ------------------------------- fields ------------------------------- */

.wb-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.wb-field__label {
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1.4;
}

.wb-field__hint {
  margin: 0;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

.wb-field__error {
  margin: 0;
  color: var(--wb-danger);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

/* ------------------------------ checkbox ------------------------------ */

.wb-checkbox-field {
  gap: 4px;
}
.wb-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: var(--wb-control-h-sm);
  padding: 2px 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  cursor: pointer;
  user-select: none;
}
.wb-checkbox__input {
  position: relative;
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  padding: 0;
  appearance: none;
  -webkit-appearance: none;
  border: 1.5px solid var(--wb-border-stronger);
  border-radius: 4px;
  background: var(--wb-surface);
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.wb-checkbox__input::after {
  content: "";
  position: absolute;
  left: 4px;
  top: 1px;
  width: 5px;
  height: 9px;
  border: solid var(--wb-on-accent);
  border-width: 0 2px 2px 0;
  opacity: 0;
  transform: rotate(45deg) scale(0);
  transition: transform 0.12s ease, opacity 0.12s ease;
}
.wb-checkbox:hover .wb-checkbox__input:not(:disabled) {
  border-color: var(--wb-accent);
}
.wb-checkbox__input:checked {
  border-color: var(--wb-accent);
  background: var(--wb-accent);
}
.wb-checkbox:hover .wb-checkbox__input:checked:not(:disabled) {
  border-color: var(--wb-accent-hover);
  background: var(--wb-accent-hover);
}

.wb-checkbox__input:checked::after {
  opacity: 1;
  transform: rotate(45deg) scale(1);
}

.wb-checkbox .wb-checkbox__input:focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-checkbox__label {
  min-width: 0;
  color: var(--wb-fg);
}

.wb-switch {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
}

.wb-checkbox.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.wb-checkbox.is-disabled .wb-checkbox__input {
  cursor: not-allowed;
}

.wb-checkbox-field.has-error .wb-checkbox__input {
  border-color: var(--wb-danger);
}

.wb-checkbox-field.has-error .wb-checkbox__input:checked {
  border-color: var(--wb-danger);
  background: var(--wb-danger);
}
.wb-checkbox-group { margin: 0; padding: 0; border: 0; min-width: 0; } .wb-checkbox-group__legend { padding: 0; margin-bottom: 6px; color: var(--wb-fg-2); font-size: var(--wb-fs-sm); font-weight: 500; line-height: 1.4; } .wb-checkbox-group__required { margin-left: 2px; color: var(--wb-danger); }
.wb-checkbox-group__options { display: flex; flex-direction: column; align-items: flex-start; gap: 2px 16px; min-width: 0; } .wb-checkbox-group--row .wb-checkbox-group__options, .wb-checkbox-group--wrap .wb-checkbox-group__options { flex-direction: row; }
.wb-checkbox-group--row .wb-checkbox-group__options { align-items: center; } .wb-checkbox-group--wrap .wb-checkbox-group__options { flex-wrap: wrap; align-items: center; } .wb-checkbox-group--grid .wb-checkbox-group__options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); } .wb-checkbox-group .wb-field__hint, .wb-checkbox-group .wb-field__error { margin-top: 6px; }

@media (prefers-reduced-motion: reduce) {
  .wb-checkbox__input, .wb-checkbox__input::after { transition: none; }
}

.wb-input {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-input:hover {
  border-color: var(--wb-border-stronger);
}

.wb-input:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-input--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 10px;
}

.wb-input__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--wb-muted);
}

.wb-input__el {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-input__el::placeholder {
  color: var(--wb-muted);
}

.wb-field.has-error .wb-input,
.wb-field.has-error .wb-textarea {
  border-color: var(--wb-danger);
}

.wb-textarea {
  display: flex;
  min-width: 0;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  transition: border-color 0.14s ease;
}

.wb-textarea:focus-within,
.wb-textarea:hover {
  border-color: var(--wb-border-stronger);
}

.wb-textarea textarea {
  flex: 1 1 auto;
  width: 100%;
  min-height: 120px;
  min-width: 0;
  padding: 10px 12px;
  border: 0;
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-textarea textarea::placeholder {
  color: var(--wb-muted);
}

.wb-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 720px;
  min-width: 0;
}

.wb-form--wide {
  max-width: none;
}

.wb-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.wb-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--wb-border);
  min-width: 0;
}

.wb-setting-row__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.wb-setting-row__title {
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1.45;
}

.wb-setting-row__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

/* ------------------------------- select ------------------------------- */

.wb-select-wrap {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
}

.wb-select-wrap--field {
  display: flex;
  width: 100%;
}

.wb-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.wb-select:hover:not(:disabled) {
  border-color: var(--wb-border-stronger);
}

.wb-select[aria-expanded="true"] {
  border-color: var(--wb-border-stronger);
}

.wb-select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wb-select--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
  font-size: var(--wb-fs-sm);
}

.wb-select--field {
  width: 100%;
  justify-content: space-between;
}

.wb-select__label {
  flex: none;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  font-weight: 400;
}

.wb-select__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--wb-fg);
  font-weight: 500;
}

.wb-select--placeholder .wb-select__value {
  color: var(--wb-muted);
  font-weight: 400;
}

.wb-select__chevron {
  flex: none;
  color: var(--wb-fg-2);
  transition: transform 0.14s ease;
}

.wb-select[aria-expanded="true"] .wb-select__chevron {
  transform: rotate(180deg);
}

.wb-select__menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  overflow-y: auto;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-select__menu:focus {
  outline: none;
}

.wb-select__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.wb-select__option.is-active {
  background: var(--wb-hover);
}

.wb-select__option.is-selected {
  color: var(--wb-accent);
  font-weight: 600;
}

.wb-select__option:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-select__option-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-select__option-check {
  flex: none;
  color: var(--wb-accent);
}

@keyframes wb-pop-in {
  from { opacity: 0; transform: translateY(-3px) scale(0.985); }
  to { opacity: 1; transform: none; }
}

/* ------------------------------- menus -------------------------------- */

.wb-menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  text-align: left;
  cursor: pointer;
}

.wb-menu__item:hover:not(:disabled),
.wb-menu__item:focus-visible {
  background: var(--wb-hover);
  outline: none;
}

.wb-menu__item.danger {
  color: var(--wb-danger);
}

.wb-menu__item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-menu__item-icon {
  display: inline-flex;
  flex: none;
  color: var(--wb-fg-2);
}

.wb-menu__item.danger .wb-menu__item-icon {
  color: var(--wb-danger);
}

.wb-menu__item-label {
  flex: 1 1 auto;
  min-width: 0;
}

.wb-menu__sep {
  height: 1px;
  margin: 4px;
  background: var(--wb-border);
  flex: none;
}

/* ------------------------------- chips -------------------------------- */

.wb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-chip--accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-chip--ok {
  background: var(--wb-ok-soft);
  color: var(--wb-ok);
}

.wb-chip--warn {
  background: var(--wb-warn-soft);
  color: var(--wb-warn);
}

.wb-chip--danger {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

/* ------------------------------- banners ------------------------------ */

.wb-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  color: var(--wb-fg);
  font-size: var(--wb-fs-sm);
  line-height: 1.55;
  min-width: 0;
}

.wb-banner__icon {
  flex: none;
  margin-top: 1px;
}

.wb-banner__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-banner__action {
  flex: none;
}

.wb-banner--error {
  border-color: color-mix(in srgb, var(--wb-danger) 30%, transparent);
  background: var(--wb-danger-soft);
}

.wb-banner--error .wb-banner__icon {
  color: var(--wb-danger);
}

.wb-banner--warn {
  border-color: color-mix(in srgb, var(--wb-warn) 30%, transparent);
  background: var(--wb-warn-soft);
}

.wb-banner--warn .wb-banner__icon {
  color: var(--wb-warn);
}

.wb-banner--ok {
  border-color: color-mix(in srgb, var(--wb-ok) 28%, transparent);
  background: var(--wb-ok-soft);
}

.wb-banner--ok .wb-banner__icon {
  color: var(--wb-ok);
}

.wb-banner--info {
  border-color: var(--wb-border);
  background: var(--wb-surface-2);
}

.wb-banner--info .wb-banner__icon {
  color: var(--wb-fg-2);
}

/* ------------------------------- empty -------------------------------- */

.wb-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 40px 20px;
  text-align: center;
  color: var(--wb-fg-2);
  min-width: 0;
}

.wb-empty--compact {
  padding: 24px 16px;
}

.wb-empty__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-bottom: 4px;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-muted);
}

.wb-empty__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
}

.wb-empty__hint {
  margin: 0;
  max-width: 46ch;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.6;
}

.wb-empty__action {
  margin-top: 10px;
}

/* ------------------------------- surfaces ----------------------------- */

.wb-panel,
.wb-surface {
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  min-width: 0;
}

.wb-section-title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
  line-height: 1.4;
}

.wb-muted {
  color: var(--wb-muted);
}

.wb-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
}

/* ------------------------------- stats -------------------------------- */

.wb-stats {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  border-top: 1px solid var(--wb-border);
  border-bottom: 1px solid var(--wb-border);
}

.wb-stat {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 18px 24px;
  border: 0;
  border-left: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: default;
  transition: background 0.14s ease;
}

.wb-stat:first-child {
  border-left: 0;
  padding-left: 2px;
}

button.wb-stat {
  cursor: pointer;
}

button.wb-stat:hover {
  background: color-mix(in srgb, var(--wb-hover) 65%, transparent);
}

.wb-stat__value {
  color: var(--wb-fg);
  font-size: 30px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}

.wb-stat__label {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-stat__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
}

/* ----------------------------- nav rows ------------------------------- */

.wb-navlist {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.wb-navrow {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 66px;
  padding: 12px 6px;
  border: 0;
  border-top: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}

.wb-navrow:last-child {
  border-bottom: 1px solid var(--wb-border);
}

.wb-navrow:hover {
  background: color-mix(in srgb, var(--wb-hover) 60%, transparent);
}

.wb-navrow__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-fg-2);
}

.wb-navrow__main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.wb-navrow__title {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__count {
  flex: none;
  min-width: 24px;
  text-align: right;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.wb-navrow__chevron {
  flex: none;
  display: inline-flex;
  color: var(--wb-muted);
}

/* ------------------------------- skeleton ----------------------------- */

.wb-skeleton {
  display: block;
  border-radius: var(--wb-radius-sm);
  background: linear-gradient(90deg, var(--wb-surface-2) 25%, var(--wb-surface) 50%, var(--wb-surface-2) 75%);
  background-size: 200% 100%;
  animation: wb-shimmer 1.4s ease-in-out infinite;
}

.wb-skeleton-rows {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.wb-skeleton-row {
  height: 14px;
  width: 100%;
}

@keyframes wb-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}


/* ------------------------------ info help ----------------------------- */

.wb-help {
  position: relative;
  display: inline-flex;
  flex: none;
}

.wb-help > summary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--wb-muted);
  cursor: pointer;
  list-style: none;
}

.wb-help > summary::-webkit-details-marker {
  display: none;
}

.wb-help > summary:hover,
.wb-help[open] > summary {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-help__panel {
  position: absolute;
  z-index: 30;
  top: calc(100% + 6px);
  right: 0;
  width: min(320px, calc(100vw - 32px));
  padding: 10px 12px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  box-shadow: var(--wb-elevation);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  line-height: 1.65;
}

.wb-help__panel p {
  margin: 0 0 6px;
}

.wb-help__panel p:last-child,
.wb-help__row:last-child {
  margin-bottom: 0;
}

.wb-help__row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 6px;
}

/* ------------------------------- list head ---------------------------- */

.wb-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  min-height: 32px;
  padding: 0 2px;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
}

.wb-list-head__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-count {
  font-variant-numeric: tabular-nums;
}

.wb-section-label {
  margin: 0;
  color: var(--wb-fg);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

/* ------------------------------- dialog ------------------------------- */

.wb-dialog.wb-dialog--sm { width: min(400px, 100%); }
.wb-dialog.wb-dialog--md { width: min(480px, 100%); }
.wb-dialog.wb-dialog--lg { width: min(640px, 100%); }
.wb-dialog.wb-dialog--xl { width: min(820px, 100%); }

.wb-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-dialog__message {
  margin: 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

/* ------------------------------- side sheet --------------------------- */

.wb-sheet-root {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  justify-content: flex-end;
}

.wb-sheet__scrim {
  position: absolute;
  inset: 0;
  background: rgba(9, 9, 11, 0.32);
  animation: wb-fade-in 0.16s ease-out;
}

.wb-sheet {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: var(--wb-sheet-width, 520px);
  max-width: 100vw;
  height: 100%;
  min-height: 0;
  background: var(--wb-surface);
  border-left: 1px solid var(--wb-border);
  box-shadow: -16px 0 44px -18px rgba(9, 11, 17, 0.28);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
  outline: none;
  animation: wb-sheet-in 0.18s ease-out;
}

.wb-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 16px 20px;
  border-bottom: 1px solid var(--wb-border);
}

.wb-sheet__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-sheet__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;
}

.wb-sheet__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: none;
  padding: 12px 20px;
  border-top: 1px solid var(--wb-border);
  background: var(--wb-bg);
}

@keyframes wb-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes wb-sheet-in {
  from { transform: translateX(24px); opacity: 0; }
  to { transform: none; opacity: 1; }
}


/* ------------------------------ responsive ---------------------------- */

@media (max-width: 960px) {
  .wb-topbar__row {
    flex-wrap: wrap;
    height: auto;
    min-height: 0;
    padding: 6px 0 0;
    gap: 0 12px;
    align-items: center;
  }

  .wb-topbar__back {
    order: 1;
    margin: 0;
  }

  .wb-topbar__title {
    order: 1;
    height: 44px;
    display: flex;
    align-items: center;
    font-size: 18px;
    line-height: 26px;
  }

  .wb-topbar__actions {
    order: 2;
    height: 44px;
    margin-left: auto;
    padding-left: 0;
    gap: 6px;
  }

  .wb-topbar__tabs {
    order: 3;
    flex: 1 1 100%;
    height: 40px;
    margin-left: 0;
    gap: 18px;
  }

  .wb-topbar__tab {
    font-size: 13.5px;
  }
}

@media (max-width: 700px) {
  .wb-page__body {
    padding: 16px 12px 24px;
    gap: 14px;
  }

  .wb-page__body--fill {
    padding: 12px 12px 12px;
  }

  .wb-topbar {
    padding: 0 12px;
  }

  .wb-stats {
    flex-direction: column;
  }

  .wb-stat {
    border-left: 0;
    border-top: 1px solid var(--wb-border);
    padding: 12px 2px;
  }

  .wb-stat:first-child {
    border-top: 0;
  }

  .wb-form-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .wb-search {
    flex-basis: 100%;
    max-width: none;
  }

  .wb-navrow {
    min-height: 60px;
    gap: 10px;
    padding: 10px 2px;
  }

  .wb-navrow__hint {
    white-space: normal;
  }

.wb-sheet {
    width: 100vw;
  }
}

/* --------------------------- interface mode --------------------------- */

.wb-mode-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 18px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
}

.wb-mode-card__copy {
  min-width: 0;
}

.wb-mode-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-mode-card__description {
  margin: 4px 0 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.6;
}

.wb-mode-card__controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex: 0 0 auto;
}

.wb-mode-card__note {
  color: var(--wb-muted);
  font-size: var(--wb-fs-xs);
  line-height: 1.45;
  text-align: right;
}

@media (max-width: 960px) {
  .wb-mode-card {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
  }

  .wb-mode-card__controls {
    align-items: flex-start;
  }

  .wb-mode-card__note {
    text-align: left;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-skeleton, .wb-select__menu, .wb-menu, .wb-sheet, .wb-sheet__scrim { animation: none; }
}
`;

// ../../shared/workbench-ui/client/ui/config.ts
var POPUP_EDGE_GAP = 8;
var POPUP_OFFSET = 6;
var POPUP_MIN_HEIGHT = 120;
var POPUP_MAX_HEIGHT = 300;
var POPUP_WIDTH_GAP = 16;
var SELECT_FLIP_THRESHOLD = 200;
var DEFAULT_SELECT_MENU_MIN_WIDTH = 176;
var TYPEAHEAD_RESET_MS = 600;
var DEFAULT_SKELETON_ROWS = 3;
var SKELETON_ROW_MIN_WIDTH = 40;
var SKELETON_ROW_BASE_WIDTH = 88;
var SKELETON_ROW_STEP = 12;

// ../../shared/workbench-ui/client/ui/model.ts
function buttonClassName(input) {
  return [
    "wb-btn",
    `wb-btn--${input.variant}`,
    input.tone === "danger" ? "wb-btn--danger" : "",
    input.size === "md" ? "" : `wb-btn--${input.size}`,
    input.iconOnly ? "wb-btn--icon" : "",
    input.className ?? ""
  ].filter(Boolean).join(" ");
}
function chipClassName(tone, className = "") {
  const toneClass = tone === "neutral" ? "" : `wb-chip--${tone}`;
  return `wb-chip ${toneClass} ${className}`.trim();
}
function bannerClassName(tone, className = "") {
  return `wb-banner wb-banner--${tone} ${className}`.trim();
}
function segmentedClassName(size, className = "") {
  return `wb-seg ${size === "sm" ? "wb-seg--sm" : ""} ${className}`.trim();
}
function segmentedVariantClassName(input) {
  return [
    input.appearance === "toolbar" ? "wb-seg--toolbar" : "",
    input.mode === "toggle" ? "wb-seg--toggle" : "",
    input.wrap ? "wb-seg--wrap" : ""
  ].filter(Boolean).join(" ");
}
function segmentedItemClassName(active) {
  return `wb-seg__item ${active ? "is-active" : ""}`.trim();
}
function verticalPlacement(rect, viewport, flipThreshold) {
  const spaceBelow = viewport.height - rect.bottom - POPUP_EDGE_GAP;
  const spaceAbove = rect.top - POPUP_EDGE_GAP;
  const openUp = spaceBelow < flipThreshold && spaceAbove > spaceBelow;
  const maxHeight = Math.max(POPUP_MIN_HEIGHT, Math.min(POPUP_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow));
  return openUp ? { maxHeight, top: "auto", bottom: viewport.height - rect.top + POPUP_OFFSET } : { maxHeight, top: rect.bottom + POPUP_OFFSET, bottom: "auto" };
}
function clampPopupLeft(desired, width, viewportWidth) {
  return Math.max(POPUP_EDGE_GAP, Math.min(desired, Math.max(POPUP_EDGE_GAP, viewportWidth - width - POPUP_EDGE_GAP)));
}
function selectMenuStyle(rect, viewport, options) {
  const resolvedWidth = Math.min(Math.max(rect.width, options.minWidth), viewport.width - POPUP_WIDTH_GAP);
  const desiredLeft = options.align === "end" ? rect.right - resolvedWidth : rect.left;
  return {
    left: clampPopupLeft(desiredLeft, resolvedWidth, viewport.width),
    width: resolvedWidth,
    ...verticalPlacement(rect, viewport, SELECT_FLIP_THRESHOLD)
  };
}
function enabledOptionIndexes(options) {
  return options.map((option, index) => option.disabled ? -1 : index).filter((index) => index >= 0);
}
function initialActiveOptionIndex(options, selectedIndex, enabledIndexes) {
  if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) return selectedIndex;
  return enabledIndexes[0] ?? -1;
}
function moveActiveOptionIndex(enabledIndexes, activeIndex, step) {
  if (enabledIndexes.length === 0) return null;
  const currentPos = enabledIndexes.indexOf(activeIndex);
  const nextPos = currentPos < 0 ? step > 0 ? 0 : enabledIndexes.length - 1 : (currentPos + step + enabledIndexes.length) % enabledIndexes.length;
  return enabledIndexes[nextPos] ?? -1;
}
function nextTypeaheadQuery(prefix, key) {
  return `${prefix}${key.toLowerCase()}`;
}
function matchTypeaheadOption(options, enabledIndexes, query) {
  return enabledIndexes.find((index) => options[index]?.label.toLowerCase().startsWith(query) ?? false);
}
function cssDimension(value) {
  return typeof value === "number" ? `${value}px` : value;
}
function skeletonStyle(shape) {
  const style = {};
  if (shape.width !== void 0) style.width = cssDimension(shape.width);
  if (shape.height !== void 0) style.height = cssDimension(shape.height);
  if (shape.radius !== void 0) style.borderRadius = cssDimension(shape.radius);
  return style;
}
function skeletonRowWidth(index, widths) {
  return `${widths?.[index] ?? Math.max(SKELETON_ROW_MIN_WIDTH, SKELETON_ROW_BASE_WIDTH - index * SKELETON_ROW_STEP)}%`;
}

// ../../shared/workbench-ui/client/ui/base.tsx
var import_react = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime = require("react/jsx-runtime");
var Button = (0, import_react.forwardRef)(function Button2({
  variant = "secondary",
  tone = "neutral",
  size = "md",
  icon,
  loading = false,
  className = "",
  children,
  disabled,
  ...rest
}, ref) {
  const iconOnly = (children === void 0 || children === null) && icon !== void 0;
  const classes = buttonClassName({ variant, tone, size, iconOnly, className });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { ref, type: "button", className: classes, disabled: disabled || loading, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:53:5:button", children: [
    loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-spinner", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:54:18:span" }) : icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:54:78:span", children: icon }) : null,
    children !== void 0 && children !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:55:54:span", children }) : null
  ] });
});
var IconButton = (0, import_react.forwardRef)(function IconButton2({
  label,
  icon,
  tone = "neutral",
  size = "md",
  className = "",
  tooltipSide = "bottom",
  ...rest
}, ref) {
  const button = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Button,
    {
      ref,
      variant: "secondary",
      tone,
      size,
      icon,
      "aria-label": label,
      className: `wb-icon-btn ${className}`.trim(),
      ...rest
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Tooltip, { label, side: tooltipSide, portal: true, children: button });
});
var Pressable = (0, import_react.forwardRef)(function Pressable2({
  className = "",
  type = "button",
  ...rest
}, ref) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { ref, type, className: `wb-pressable ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:96:10:button" });
});
function Segmented({
  value,
  options,
  onChange,
  ariaLabel,
  size = "md",
  disabled = false,
  appearance = "default",
  mode = "tabs",
  wrap = false,
  allowClear = false,
  className = ""
}) {
  const isToggle = mode === "toggle";
  const classes = [segmentedClassName(size), segmentedVariantClassName({ appearance, mode, wrap }), className].filter(Boolean).join(" ");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: classes, role: isToggle ? "group" : "tablist", "aria-label": ariaLabel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:137:5:div", children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: isToggle ? void 0 : "tab",
      "aria-selected": isToggle ? void 0 : option.value === value,
      "aria-pressed": isToggle ? option.value === value : void 0,
      disabled: disabled || option.disabled,
      title: option.title,
      className: segmentedItemClassName(option.value === value),
      onClick: () => {
        if (option.value !== value) onChange(option.value);
        else if (isToggle && allowClear) onChange("");
      },
      ...option.data ?? {},
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:139:9:button",
      children: option.label
    },
    option.value
  )) });
}
function StatsStrip({ items, className = "" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-stats ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:174:5:div", children: items.map((item) => {
    const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__value", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:178:13:span", children: item.value }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:179:13:span", children: item.label }),
      item.hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:180:26:span", children: item.hint }) : null
    ] });
    return item.onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "wb-stat", onClick: item.onClick, ...item.data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:184:11:button", children: content }, item.key) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-stat", ...item.data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:188:11:div", children: content }, item.key);
  }) });
}
function NavRow({
  icon,
  title,
  hint,
  count,
  onClick,
  data,
  className = ""
}) {
  const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:214:7:span", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "wb-navrow__main", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:215:7:span", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:216:9:span", children: title }),
      hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:217:17:span", children: hint }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__count", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:219:7:span", children: count !== void 0 && count !== null ? count : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__chevron", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:220:7:span", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronRightOutlineRegular, { size: 16 }) })
  ] });
  return onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: `wb-navrow ${className}`.trim(), onClick, ...data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:224:5:button", children: content }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-navrow ${className}`.trim(), ...data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:226:5:div", children: content });
}
function Chip({
  tone = "neutral",
  children,
  title,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: chipClassName(tone, className), title, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:243:10:span", children });
}
function Banner({
  tone = "info",
  children,
  action,
  role,
  className = "",
  ...rest
}) {
  const icon = tone === "info" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 15 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconWarningOutlineRegular, { size: 15 });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: bannerClassName(tone, className), role, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:263:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:264:7:span", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:265:7:span", children }),
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__action", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:266:17:span", children: action }) : null
  ] });
}
function EmptyState({
  icon,
  title,
  hint,
  action,
  compact = false,
  className = "",
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-empty ${compact ? "wb-empty--compact" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:288:5:div", children: [
    icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-empty__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:289:15:span", children: icon }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:290:7:p", children: title }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:291:15:p", children: hint }) : null,
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-empty__action", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:292:17:div", children: action }) : null
  ] });
}
function Skeleton({
  width,
  height = 14,
  radius,
  className = ""
}) {
  const style = skeletonStyle({ width, height, radius });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-skeleton ${className}`.trim(), style, "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:309:10:div" });
}
function SkeletonRows({
  rows = DEFAULT_SKELETON_ROWS,
  label = "\u6B63\u5728\u52A0\u8F7D\u2026",
  widths,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "status", "aria-live": "polite", "aria-label": label, className: `wb-skeleton-rows ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:324:5:div", children: Array.from({ length: rows }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-skeleton wb-skeleton-row", style: { width: skeletonRowWidth(index, widths) }, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:326:9:div" }, index)) });
}
function InfoHelp({
  label,
  children,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "details",
    {
      className: `wb-help ${className}`.trim(),
      onKeyDown: (event) => {
        if (event.key !== "Escape") return;
        const details = event.currentTarget;
        if (details.open) {
          details.open = false;
          event.stopPropagation();
        }
      },
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:342:5:details",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { "aria-label": label, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:353:7:summary", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 15 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-help__panel", role: "note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:356:7:div", children })
      ]
    }
  );
}

// ../../shared/workbench-ui/client/ui/forms.tsx
var import_react2 = require("react");
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");
var DshPrimitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var import_jsx_runtime2 = require("react/jsx-runtime");
function useFieldId(id) {
  const auto = (0, import_react2.useId)();
  return id ?? auto;
}
var SearchField = (0, import_react2.forwardRef)(function SearchField2({
  value,
  onChange,
  placeholder,
  ariaLabel,
  inputData,
  className = "",
  inputClassName = "",
  disabled = false,
  onSubmit,
  allowClear = true,
  clearLabel = "\u6E05\u9664\u641C\u7D22",
  autoFocus = false,
  size = "md",
  fullWidth = false
}, ref) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-search ${size === "sm" ? "wb-search--sm" : ""} ${fullWidth ? "wb-search--full" : ""} ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:58:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconSearchOutlineRegular, { size: 16, className: "wb-search__icon", "aria-hidden": "true" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "input",
      {
        ref,
        className: `wb-search__input ${inputClassName}`.trim(),
        value,
        onChange: (event) => onChange(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Enter" && onSubmit) {
            event.preventDefault();
            onSubmit();
          }
        },
        placeholder,
        "aria-label": ariaLabel,
        disabled,
        autoFocus,
        spellCheck: false,
        ...inputData ?? {},
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:60:7:input"
      }
    ),
    allowClear && value ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "wb-search__clear", "aria-label": clearLabel, onClick: () => onChange(""), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:79:9:button", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconCloseOutlineRegular, { size: 13, "aria-hidden": "true" }) }) : null
  ] });
});
var Input = (0, import_react2.forwardRef)(function Input2({
  label,
  hint,
  error,
  icon,
  id,
  className = "",
  containerClassName = "",
  inputClassName = "",
  ...rest
}, ref) {
  const inputId = useFieldId(id);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:109:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { className: "wb-field__label", htmlFor: inputId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:110:16:label", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-input ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:111:7:div", children: [
      icon ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "wb-input__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:112:17:span", children: icon }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { ref, id: inputId, className: `wb-input__el ${inputClassName}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:113:9:input" })
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:115:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:116:16:p", children: error }) : null
  ] });
});
var TextArea = (0, import_react2.forwardRef)(function TextArea2({
  label,
  hint,
  error,
  id,
  className = "",
  containerClassName = "",
  textareaClassName = "",
  ...rest
}, ref) {
  const inputId = useFieldId(id);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:141:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { className: "wb-field__label", htmlFor: inputId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:142:16:label", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: `wb-textarea ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:143:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { ref, id: inputId, className: textareaClassName || void 0, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:144:9:textarea" }) }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:146:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:147:16:p", children: error }) : null
  ] });
});
var Checkbox = (0, import_react2.forwardRef)(function Checkbox2({
  checked,
  onChange,
  label,
  hint,
  error,
  id,
  disabled = false,
  className = "",
  containerClassName = "",
  inputClassName = "",
  ...rest
}, ref) {
  const checkboxId = useFieldId(id);
  const hintId = hint ? `${checkboxId}-hint` : void 0;
  const errorId = error ? `${checkboxId}-error` : void 0;
  const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid, ...inputRest } = rest;
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field wb-checkbox-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:187:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "label",
      {
        className: ["wb-checkbox", disabled ? "is-disabled" : "", className].filter(Boolean).join(" "),
        htmlFor: checkboxId,
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:188:7:label",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              ...inputRest,
              ref,
              id: checkboxId,
              type: "checkbox",
              className: `wb-checkbox__input ${inputClassName}`.trim(),
              checked,
              disabled,
              onChange: (event) => onChange(event.currentTarget.checked),
              "aria-describedby": describedBy,
              "aria-invalid": ariaInvalid ?? (error ? true : void 0),
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:192:9:input"
            }
          ),
          label !== void 0 && label !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "wb-checkbox__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:204:50:span", children: label }) : null
        ]
      }
    ),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { id: hintId, className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:206:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { id: errorId, className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:207:16:p", children: error }) : null
  ] });
});
function Switch2({ className = "", label = "", ...rest }) {
  const OfficialSwitch = DshPrimitives.Switch;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `wb-switch ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:334:5:span", children: OfficialSwitch ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OfficialSwitch, { ...rest, label }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": rest.checked,
      "aria-label": label || void 0,
      disabled: rest.disabled,
      className: "wb-switch__fallback",
      onClick: () => {
        if (!rest.disabled) rest.onChange(!rest.checked);
      },
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:338:13:button",
      children: label
    }
  ) });
}

// ../../shared/workbench-ui/client/ui/layout.tsx
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime3 = require("react/jsx-runtime");
function PageShell({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `wb-page wb-ui ${fill ? "wb-page--fill" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:21:5:div", children });
}
function PageHeader({
  title,
  titleId,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel = "\u9875\u9762\u5BFC\u822A",
  actions,
  back,
  className = "",
  data
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("header", { className: `wb-topbar ${className}`.trim(), ...data, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:59:5:header", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-topbar__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:60:7:div", children: [
    back ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      IconButton,
      {
        label: back.label,
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 18 }),
        size: "sm",
        className: "wb-topbar__back",
        onClick: back.onClick,
        ...back.data ?? {}
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h1", { className: "wb-topbar__title", id: titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:71:9:h1", children: title }),
    tabs && tabs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-topbar__tabs", role: "tablist", "aria-label": tabsLabel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:73:11:div", children: tabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": tab.key === activeTab,
        tabIndex: tab.key === activeTab ? 0 : -1,
        className: `wb-topbar__tab ${tab.key === activeTab ? "is-active" : ""}`.trim(),
        onClick: () => {
          if (tab.key !== activeTab) onTabChange?.(tab.key);
        },
        ...tab.data ?? {},
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:75:15:button",
        children: [
          tab.label,
          tab.count !== void 0 && tab.count !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `wb-tab__count ${tab.hot ? "is-hot" : ""}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:87:19:span", children: tab.count }) : null
        ]
      },
      tab.key
    )) }) : null,
    actions ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-topbar__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:93:20:div", children: actions }) : null
  ] }) });
}
function PageBody({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `wb-page__body ${fill ? "wb-page__body--fill" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:110:5:div", children });
}

// ../../shared/workbench-ui/client/ui/overlays.tsx
var import_react3 = require("react");
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives4 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime4 = require("react/jsx-runtime");
function SideSheet({
  open,
  onClose,
  title,
  children,
  footer,
  width = 520,
  closeLabel = "\u5173\u95ED",
  className = "",
  bodyClassName = "",
  data
}) {
  const panelRef = (0, import_react3.useRef)(null);
  const restoreRef = (0, import_react3.useRef)(null);
  const onCloseRef = (0, import_react3.useRef)(onClose);
  onCloseRef.current = onClose;
  (0, import_react3.useEffect)(() => {
    if (!open) return void 0;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = setTimeout(() => panelRef.current?.focus(), 0);
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((node) => node.offsetParent !== null || node === document.activeElement);
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      restoreRef.current?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "wb-ui wb-sheet-root", role: "presentation", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:169:5:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "wb-sheet__scrim", "aria-hidden": "true", onClick: onClose, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:170:7:div" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          ref: panelRef,
          tabIndex: -1,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title,
          className: `wb-sheet ${className}`.trim(),
          style: { "--wb-sheet-width": `${width}px` },
          ...data ?? {},
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:171:7:div",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { className: "wb-sheet__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:181:9:header", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { className: "wb-sheet__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:182:11:h2", children: title }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(IconButton, { label: closeLabel, icon: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconCloseOutlineRegular, { size: 16 }), onClick: onClose })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: `wb-sheet__body ${bodyClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:185:9:div", children }),
            footer ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("footer", { className: "wb-sheet__foot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:186:19:footer", children: footer }) : null
          ]
        }
      )
    ] }),
    document.body
  );
}

// ../../shared/workbench-ui/client/ui/menu.tsx
var import_react4 = require("react");
var import_react_dom2 = require("react-dom");
var import_dsh_client_ui_primitives5 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime5 = require("react/jsx-runtime");

// ../../shared/workbench-ui/client/ui.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var PageShell2 = PageShell;
var PageHeader2 = PageHeader;
var PageBody2 = PageBody;
var Button3 = Button;
var IconButton3 = IconButton;
var Pressable3 = Pressable;
var Segmented2 = Segmented;
var SearchField3 = SearchField;
var Input3 = Input;
var TextArea3 = TextArea;
var Switch3 = Switch2;
var StatsStrip2 = StatsStrip;
var NavRow2 = NavRow;
var SideSheet2 = SideSheet;
var Chip2 = Chip;
var Banner2 = Banner;
var EmptyState2 = EmptyState;
var Skeleton2 = Skeleton;
var SkeletonRows2 = SkeletonRows;
var InfoHelp2 = InfoHelp;
function acquireSharedStyle() {
  if (typeof document === "undefined") return () => {
  };
  const selector = "style[data-workbench-ui-shared]";
  let style = document.querySelector(selector);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("data-workbench-ui-shared", "");
    style.setAttribute("data-plugin", "shared-workbench-ui");
    style.textContent = tokens_default;
    document.head.appendChild(style);
  }
  const refs = Number(style.getAttribute("data-refs") ?? "0") + 1;
  style.setAttribute("data-refs", String(refs));
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = document.querySelector(selector);
    if (!current) return;
    const next = Math.max(0, Number(current.getAttribute("data-refs") ?? "1") - 1);
    if (next <= 0) current.remove();
    else current.setAttribute("data-refs", String(next));
  };
}
function Select({
  value,
  options,
  onChange,
  ariaLabel,
  label,
  placeholder = "\u8BF7\u9009\u62E9",
  disabled = false,
  variant = "toolbar",
  size = "md",
  align = "start",
  hint,
  error,
  className = "",
  triggerClassName = "",
  triggerData,
  menuData,
  optionData,
  minMenuWidth = DEFAULT_SELECT_MENU_MIN_WIDTH,
  id,
  title
}) {
  const autoId = (0, import_react5.useId)();
  const uid = id ?? autoId;
  const labelId = `${uid}-label`;
  const menuId = `${uid}-listbox`;
  const triggerRef = (0, import_react5.useRef)(null);
  const menuRef = (0, import_react5.useRef)(null);
  const [open, setOpen] = (0, import_react5.useState)(false);
  const [menuStyle, setMenuStyle] = (0, import_react5.useState)({});
  const optionsList = (0, import_react5.useMemo)(() => options, [options]);
  const selectedIndex = optionsList.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? optionsList[selectedIndex] : null;
  const [activeIndex, setActiveIndex] = (0, import_react5.useState)(-1);
  const enabledIndexes = (0, import_react5.useMemo)(() => enabledOptionIndexes(optionsList), [optionsList]);
  const typeaheadRef = (0, import_react5.useRef)("");
  const typeaheadTimer = (0, import_react5.useRef)(null);
  const reposition = (0, import_react5.useCallback)(() => {
    const trigger2 = triggerRef.current;
    if (!trigger2) return;
    setMenuStyle(selectMenuStyle(
      trigger2.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      { align, minWidth: minMenuWidth }
    ));
  }, [align, minMenuWidth]);
  const close = (0, import_react5.useCallback)((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  (0, import_react5.useEffect)(() => {
    if (!open) return void 0;
    reposition();
    const onPointerDown = (event) => {
      const target = event.target;
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      setOpen(false);
    };
    const onUpdate = () => reposition();
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
    };
  }, [open, reposition]);
  (0, import_react5.useEffect)(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);
  (0, import_react5.useEffect)(() => {
    if (!open || activeIndex < 0) return;
    const node = menuRef.current?.querySelector(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);
  const initialActive = () => initialActiveOptionIndex(optionsList, selectedIndex, enabledIndexes);
  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(initialActive());
    reposition();
    setOpen(true);
  };
  const moveActive = (step) => {
    const next = moveActiveOptionIndex(enabledIndexes, activeIndex, step);
    if (next !== null) setActiveIndex(next);
  };
  const choose = (index) => {
    const option = optionsList[index];
    if (!option || option.disabled) return;
    if (option.value !== value) onChange(option.value);
    close(true);
  };
  const onTriggerKeyDown = (event) => {
    if (disabled) return;
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else moveActive(key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (key === "Home" || key === "End") {
      if (!open) return;
      event.preventDefault();
      const next = key === "Home" ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1];
      if (next !== void 0) setActiveIndex(next);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (!open) openMenu();
      else if (activeIndex >= 0) choose(activeIndex);
      return;
    }
    if (key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
      return;
    }
    if (key === "Tab") {
      if (open) setOpen(false);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeaheadRef.current = nextTypeaheadQuery(typeaheadRef.current, key);
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = setTimeout(() => {
        typeaheadRef.current = "";
      }, TYPEAHEAD_RESET_MS);
      const match = matchTypeaheadOption(optionsList, enabledIndexes, typeaheadRef.current);
      if (match !== void 0) {
        if (!open) {
          setActiveIndex(match);
          reposition();
          setOpen(true);
        } else {
          setActiveIndex(match);
        }
      }
    }
  };
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "button",
    {
      ref: triggerRef,
      id: uid,
      type: "button",
      role: "combobox",
      "aria-haspopup": "listbox",
      "aria-expanded": open,
      "aria-controls": open ? menuId : void 0,
      "aria-activedescendant": open && activeIndex >= 0 ? `${uid}-opt-${activeIndex}` : void 0,
      "aria-label": variant === "field" && label ? void 0 : ariaLabel,
      "aria-labelledby": variant === "field" && label ? labelId : void 0,
      className: [
        "wb-select",
        variant === "field" ? "wb-select--field" : "",
        size === "sm" ? "wb-select--sm" : "",
        selected ? "" : "wb-select--placeholder",
        triggerClassName
      ].filter(Boolean).join(" "),
      disabled,
      title,
      onClick: () => {
        if (open) close(true);
        else openMenu();
      },
      onKeyDown: onTriggerKeyDown,
      ...triggerData ?? {},
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:332:5:button",
      children: [
        variant !== "field" && label ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:356:39:span", children: label }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__value", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:357:7:span", children: selected ? selected.label : placeholder }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconChevronDownOutlineRegular, { size: 14, className: "wb-select__chevron", "aria-hidden": "true" })
      ]
    }
  );
  const field = variant === "field" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:363:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-field__label", id: labelId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:364:16:span", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "wb-select-wrap wb-select-wrap--field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:365:7:div", children: trigger }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:366:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:367:16:p", children: error }) : null
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: `wb-select-wrap ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:370:5:div", children: trigger });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    field,
    open ? (0, import_react_dom3.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "div",
        {
          ref: menuRef,
          id: menuId,
          role: "listbox",
          "aria-label": ariaLabel,
          className: "wb-ui wb-select__menu",
          style: menuStyle,
          ...menuData ?? {},
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:377:9:div",
          children: optionsList.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              "button",
              {
                id: `${uid}-opt-${index}`,
                type: "button",
                role: "option",
                "aria-selected": isSelected,
                disabled: option.disabled,
                "data-index": index,
                "data-wb-option": option.value,
                className: `wb-select__option ${isActive ? "is-active" : ""} ${isSelected ? "is-selected" : ""}`.trim(),
                onMouseDown: (event) => event.preventDefault(),
                onMouseEnter: () => {
                  if (!option.disabled) setActiveIndex(index);
                },
                onClick: () => choose(index),
                ...optionData ? optionData(option, index) : {},
                "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:390:15:button",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__option-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:405:17:span", children: option.label }),
                  isSelected ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconCheckOutlineRegular, { size: 14, className: "wb-select__option-check", "aria-hidden": "true" }) : null
                ]
              },
              option.value
            );
          })
        }
      ),
      document.body
    ) : null
  ] });
}

// ../../shared/workbench-ui/client/api.ts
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
var DEFAULT_NETWORK = "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5B98\u65B9 Host \u4ECD\u5728\u8FD0\u884C\u3002";
var DEFAULT_READ_FAILED = "\u8BFB\u53D6\u670D\u52A1\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
var DEFAULT_FORBIDDEN = "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u6570\u636E\u3002";
var DEFAULT_NOT_FOUND = "\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u7248\u672C\u4E0E\u5DE5\u4F5C\u53F0\u5339\u914D\u3002";
function createApiClient(prefix, defaults = {}) {
  const networkMessage = defaults.networkMessage ?? DEFAULT_NETWORK;
  const readFailedMessage = defaults.readFailedMessage ?? DEFAULT_READ_FAILED;
  const forbiddenMessage = defaults.forbiddenMessage ?? DEFAULT_FORBIDDEN;
  const notFoundMessage = defaults.notFoundMessage ?? DEFAULT_NOT_FOUND;
  async function api2(path, options) {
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
        response = await fetch(`${prefix}${path}`, {
          method: options?.method ?? (hasBody ? "POST" : "GET"),
          credentials: "same-origin",
          headers: hasBody ? { "content-type": "application/json" } : void 0,
          body: hasBody ? JSON.stringify(options?.body) : void 0,
          signal: controller.signal
        });
      } catch {
        if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
        if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
        throw new ApiError(networkMessage, 0, "NETWORK_ERROR");
      }
      let text = "";
      try {
        text = await response.text();
      } catch {
        if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
        if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
        throw new ApiError(readFailedMessage, 0, "NETWORK_ERROR");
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
        const fallback = response.status === 401 ? "\u672A\u6388\u6743\u6216\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4\u3002" : response.status === 403 ? forbiddenMessage : response.status === 404 ? notFoundMessage : response.status === 409 ? "\u6570\u636E\u5DF2\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002" : response.status === 413 ? "\u5185\u5BB9\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650\u3002" : response.status === 423 ? "\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u4FEE\u6539\u6570\u636E\u3002" : `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`;
        throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action);
      }
      return payload;
    } finally {
      if (timer) clearTimeout(timer);
      if (options?.signal) options.signal.removeEventListener("abort", onAbort);
    }
  }
  return api2;
}
var ERROR_TITLES = {
  NETWORK_ERROR: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u670D\u52A1",
  TIMEOUT: "\u8BF7\u6C42\u8D85\u65F6",
  ABORTED: "\u8BF7\u6C42\u5DF2\u53D6\u6D88",
  READ_ONLY: "\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u4FEE\u6539\u6570\u636E",
  ROOT_LOCKED: "\u6570\u636E\u4F4D\u7F6E\u5DF2\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u914D\u7F6E\u9501\u5B9A",
  SETTINGS_STORE_UNAVAILABLE: "\u65E0\u6CD5\u4FDD\u5B58\u8BBE\u7F6E\uFF1A\u7F3A\u5C11\u53EF\u7528\u7684\u8BBE\u7F6E\u76EE\u5F55",
  LIBRARY_LOCKED: "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u4EC5\u53EF\u9605\u8BFB",
  DATA_ROOT_UNCONFIGURED: "\u5C1A\u672A\u8BBE\u7F6E\u6570\u636E\u76EE\u5F55",
  DATA_ROOT_REQUIRED: "\u8BF7\u586B\u5199\u6570\u636E\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_NOT_ABSOLUTE: "\u6570\u636E\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_UNSAFE: "\u8BE5\u6570\u636E\u76EE\u5F55\u4E0D\u53EF\u7528",
  HASH_CONFLICT: "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u4FDD\u5B58",
  NOT_INITIALIZED: "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316",
  ROOT_MISSING: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u6682\u65F6\u79BB\u7EBF",
  FORBIDDEN: "\u5F53\u524D\u8EAB\u4EFD\u6CA1\u6709\u8BBF\u95EE\u6743\u9650",
  UNAUTHENTICATED: "\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4",
  NOT_FOUND: "\u76EE\u6807\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  INVALID_PATH: "\u8DEF\u5F84\u65E0\u6548",
  DOCUMENT_NOT_FOUND: "\u6587\u6863\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  DOCUMENT_TOO_LARGE: "\u6587\u6863\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  BODY_TOO_LARGE: "\u8BF7\u6C42\u5185\u5BB9\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  ALREADY_EXISTS: "\u540C\u540D\u5185\u5BB9\u5DF2\u5B58\u5728",
  NOT_EDITABLE: "\u8BE5\u6587\u4EF6\u7C7B\u578B\u4E0D\u652F\u6301\u5728\u9762\u677F\u5185\u7F16\u8F91",
  CONFIRM_REQUIRED: "\u8BE5\u64CD\u4F5C\u9700\u8981\u660E\u786E\u786E\u8BA4",
  UNSAFE_CONTENT: "\u5185\u5BB9\u5305\u542B\u4E0D\u5B89\u5168\u7684\u5143\u7D20\uFF0C\u65E0\u6CD5\u9884\u89C8",
  OVERSIZED_ASSET: "\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  UNSUPPORTED_MEDIA_TYPE: "\u4E0D\u652F\u6301\u9884\u89C8\u8BE5\u7C7B\u578B\u7684\u6587\u4EF6",
  ASSET_NOT_FOUND: "\u56FE\u7247\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  PATH_ESCAPE: "\u8DEF\u5F84\u6307\u5411\u77E5\u8BC6\u5E93\u4E4B\u5916\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE",
  INVALID_INPUT: "\u63D0\u4EA4\u7684\u5185\u5BB9\u683C\u5F0F\u4E0D\u6B63\u786E",
  NOT_A_FILE: "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6",
  INVALID_NAME: "\u540D\u79F0\u65E0\u6548",
  INVALID_SUBDIRS: "\u76EE\u5F55\u9009\u62E9\u65E0\u6548",
  SETTINGS_WRITE_FAILED: "\u4FDD\u5B58\u8BBE\u7F6E\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  REBIND_FAILED: "\u5207\u6362\u6570\u636E\u76EE\u5F55\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\u539F\u8FDE\u63A5",
  INTERNAL_ERROR: "\u670D\u52A1\u5185\u90E8\u51FA\u9519\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5"
};
function describeWorkbenchError(error, fallback = "\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5") {
  if (error instanceof ApiError) {
    const title = error.code ? ERROR_TITLES[error.code] : void 0;
    return title ?? (error.message || fallback);
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

// ../../shared/workbench-ui/client/ui-mode.tsx
var import_react6 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
var DEFAULT_UI_MODE = "user";
var GLOBAL_UI_MODE_STORAGE_KEY = "no996.workbench.ui-mode.global.v1";
var GLOBAL_UI_MODE_EVENT = "no996.workbench.ui-mode.change";
var UI_MODE_OPTIONS = [
  { value: "user", label: "\u7528\u6237\u6A21\u5F0F" },
  { value: "developer", label: "\u5F00\u53D1\u8005\u6A21\u5F0F" }
];
var MODE_DESCRIPTIONS = {
  user: "\u53EA\u663E\u793A\u65E5\u5E38\u4F7F\u7528\u9700\u8981\u7684\u5165\u53E3\u3002\u7528\u5206\u7C7B\u67E5\u770B\u3001\u786E\u8BA4\u8BB0\u5FC6\uFF0C\u6216\u7528\u6807\u7B7E\u9875\u6D4F\u89C8\u77E5\u8BC6\u548C\u9879\u76EE\uFF1B\u8BBE\u7F6E\u6536\u5728\u53F3\u4E0A\u89D2\u9F7F\u8F6E\u91CC\u3002",
  developer: "\u5C55\u5F00\u5B8C\u6574\u6761\u76EE\u7BA1\u7406\u3001\u6570\u636E\u6839\u3001\u5F15\u64CE\u4E0E\u540C\u6B65\u72B6\u6001\u3001\u7ED1\u5B9A\u3001\u539F\u59CB\u5BA1\u8BA1\u7B49\u9AD8\u7EA7\u4FE1\u606F\uFF0C\u4FBF\u4E8E\u6392\u67E5\u548C\u6DF1\u5EA6\u914D\u7F6E\u3002"
};
function parseUiMode(value) {
  return value === "developer" ? "developer" : "user";
}
function uiModeStorageKey(plugin) {
  return `no996.workbench.ui-mode.${plugin}.v1`;
}
var GLOBAL_UI_MODE_LEGACY_KEYS = [
  uiModeStorageKey("memory"),
  uiModeStorageKey("knowledge")
];
var LEGACY_KEY_SET = new Set(GLOBAL_UI_MODE_LEGACY_KEYS);
function browserStorage() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
var sessionFallback;
var subscribers = /* @__PURE__ */ new Set();
var bridgeAttached = false;
var bridgeCustom = null;
var bridgeStorage = null;
var MODULE_TOKEN = {};
function notifySubscribers() {
  for (const listener of Array.from(subscribers)) {
    try {
      listener();
    } catch {
    }
  }
}
function onCustomEvent(event) {
  const detail = event.detail;
  if (detail && detail.source === MODULE_TOKEN) return;
  if (detail && (detail.mode === "user" || detail.mode === "developer")) {
    sessionFallback = detail.mode;
  }
  notifySubscribers();
}
function onStorageEvent(event) {
  if (event.key === null) {
    sessionFallback = void 0;
    notifySubscribers();
    return;
  }
  if (event.key === GLOBAL_UI_MODE_STORAGE_KEY) {
    sessionFallback = void 0;
    notifySubscribers();
    return;
  }
  if (LEGACY_KEY_SET.has(event.key)) notifySubscribers();
}
function attachBridge() {
  if (bridgeAttached || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  bridgeAttached = true;
  bridgeCustom = onCustomEvent;
  bridgeStorage = onStorageEvent;
  window.addEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom);
  window.addEventListener("storage", bridgeStorage);
}
function detachBridge() {
  if (!bridgeAttached) return;
  bridgeAttached = false;
  if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
    if (bridgeCustom) window.removeEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom);
    if (bridgeStorage) window.removeEventListener("storage", bridgeStorage);
  }
  bridgeCustom = null;
  bridgeStorage = null;
}
function subscribeGlobalUiMode(listener) {
  if (typeof listener !== "function") return () => {
  };
  subscribers.add(listener);
  attachBridge();
  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0) detachBridge();
  };
}
function dispatchGlobalModeChange(mode) {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function" || typeof window.CustomEvent !== "function") return;
  try {
    window.dispatchEvent(new window.CustomEvent(GLOBAL_UI_MODE_EVENT, {
      detail: { source: MODULE_TOKEN, mode }
    }));
  } catch {
  }
}
function resolveGlobalUiMode(store) {
  try {
    const rawGlobal = store.getItem(GLOBAL_UI_MODE_STORAGE_KEY);
    if (rawGlobal === "user" || rawGlobal === "developer") return rawGlobal;
    if (rawGlobal !== null && rawGlobal !== void 0) return DEFAULT_UI_MODE;
    let legacyUser = false;
    for (const key of GLOBAL_UI_MODE_LEGACY_KEYS) {
      const legacy = store.getItem(key);
      if (legacy === "developer") return "developer";
      if (legacy === "user") legacyUser = true;
    }
    return legacyUser ? "user" : DEFAULT_UI_MODE;
  } catch {
    return DEFAULT_UI_MODE;
  }
}
function readGlobalUiMode(store) {
  if (store !== void 0) {
    if (store === null) return DEFAULT_UI_MODE;
    return resolveGlobalUiMode(store);
  }
  if (sessionFallback !== void 0) return sessionFallback;
  const storage = browserStorage();
  if (!storage) return DEFAULT_UI_MODE;
  return resolveGlobalUiMode(storage);
}
function writeGlobalUiMode(mode, store) {
  const normalized = parseUiMode(mode);
  if (store !== void 0) {
    if (store === null) return;
    try {
      store.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized);
    } catch {
    }
    return;
  }
  const storage = browserStorage();
  let saved = false;
  try {
    if (storage) {
      storage.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized);
      saved = true;
    }
  } catch {
    saved = false;
  }
  sessionFallback = saved ? void 0 : normalized;
  notifySubscribers();
  dispatchGlobalModeChange(normalized);
}
var getGlobalUiModeSnapshot = () => readGlobalUiMode();
var getGlobalUiModeServerSnapshot = () => DEFAULT_UI_MODE;
function useGlobalUiMode() {
  const mode = (0, import_react6.useSyncExternalStore)(
    subscribeGlobalUiMode,
    getGlobalUiModeSnapshot,
    getGlobalUiModeServerSnapshot
  );
  const update = (0, import_react6.useCallback)((next) => {
    writeGlobalUiMode(parseUiMode(next));
  }, []);
  return [mode, update];
}
function UiModeSwitch({
  mode,
  onChange,
  pluginLabel,
  idPrefix = "wb",
  scopeNote
}) {
  const titleId = `${idPrefix}-ui-mode-title`;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("section", { className: "wb-mode-card", "data-wb-mode-switch": "", "data-wb-ui-mode": mode, "aria-labelledby": titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:322:5:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:323:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__title-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:324:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h2", { className: "wb-section-title", id: titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:325:11:h2", children: "\u4F7F\u7528\u6A21\u5F0F" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Chip2, { tone: mode === "developer" ? "warn" : "ok", children: mode === "developer" ? "\u9AD8\u7EA7\u89C6\u56FE" : "\u9ED8\u8BA4" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "wb-mode-card__description", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:328:9:p", children: MODE_DESCRIPTIONS[mode] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__controls", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:330:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Segmented2,
        {
          value: mode,
          options: UI_MODE_OPTIONS.map((option) => ({
            ...option,
            data: { "data-wb-mode-option": option.value }
          })),
          onChange: (next) => onChange(parseUiMode(next)),
          ariaLabel: "\u4F7F\u7528\u6A21\u5F0F",
          size: "sm"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "wb-mode-card__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:341:9:span", children: scopeNote ?? `\u5168\u5DE5\u4F5C\u53F0\u5171\u7528\u8FD9\u4E00\u663E\u793A\u504F\u597D\uFF1A\u53EA\u6539\u53D8\u754C\u9762\u663E\u793A\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u6216\u4E0A\u4F20${pluginLabel}\u6570\u636E\u3002` })
    ] })
  ] });
}

// src/client/overview.tsx
var import_dsh_client_ui_primitives7 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/overview-model.ts
var MEMORY_CATEGORIES = [
  {
    key: "profile",
    label: "\u5173\u4E8E\u6211",
    summary: "\u6211\u7684\u8EAB\u4EFD\u3001\u7ECF\u5386\u548C\u4E2A\u4EBA\u5B9A\u4F4D",
    templates: ["profile", "persona"]
  },
  {
    key: "preference",
    label: "\u6211\u7684\u504F\u597D",
    summary: "\u6211\u559C\u6B22\u7684\u8868\u8FBE\u65B9\u5F0F\u548C\u5DE5\u4F5C\u4E60\u60EF",
    templates: ["preference", "writing_rule"]
  },
  {
    key: "business",
    label: "\u6211\u7684\u4E1A\u52A1",
    summary: "\u6211\u7684\u4EA7\u54C1\u3001\u5BA2\u6237\u548C\u4E1A\u52A1\u89C4\u5219",
    templates: ["product_fact", "selling_point", "audience_insight", "knowledge", "decision", "project_state"]
  },
  {
    key: "experience",
    label: "\u6211\u7684\u7ECF\u9A8C",
    summary: "\u503C\u5F97\u590D\u7528\u7684\u65B9\u6CD5\u548C\u6848\u4F8B",
    templates: ["experience", "case"]
  },
  {
    key: "uncategorized",
    label: "\u672A\u5206\u7C7B",
    summary: "\u5176\u4ED6\u5C1A\u672A\u5F52\u7C7B\u7684\u6B63\u5F0F\u8BB0\u5FC6",
    templates: []
  }
];
var OVERVIEW_CATEGORIES = MEMORY_CATEGORIES.filter(
  (category) => category.key !== "uncategorized"
);
var MEMORY_ACTIVITY_LABEL = {
  "document.created": "\u65B0\u5EFA\u8BB0\u5FC6",
  "document.updated": "\u4FEE\u6539\u8BB0\u5FC6",
  "document.archived": "\u5F52\u6863\u8BB0\u5FC6",
  "document.unarchived": "\u6062\u590D\u751F\u6548",
  "document.restored": "\u8FD8\u539F\u7248\u672C",
  "document.deleted": "\u5220\u9664\u8BB0\u5FC6",
  "proposal.created": "\u65B0\u589E\u5F85\u786E\u8BA4\u63D0\u6848",
  "proposal.updated": "\u66F4\u65B0\u5F85\u786E\u8BA4\u63D0\u6848",
  "proposal.accepted": "\u786E\u8BA4\u63D0\u6848\u5E76\u5199\u5165",
  "proposal.rejected": "\u62D2\u7EDD\u63D0\u6848",
  "proposal.conflict": "\u63D0\u6848\u9047\u5230\u7248\u672C\u51B2\u7A81",
  "entity.created": "\u65B0\u5EFA\u4E3B\u4F53",
  "entity.renamed": "\u91CD\u547D\u540D\u4E3B\u4F53",
  "entity.archived": "\u5F52\u6863\u4E3B\u4F53",
  "template.saved": "\u4FDD\u5B58\u6A21\u677F",
  "settings.updated": "\u66F4\u65B0\u8BBE\u7F6E"
};
function memoryCategoryOf(doc) {
  const key = docTemplateKey(doc);
  if (!key) return "uncategorized";
  for (const category of MEMORY_CATEGORIES) {
    if (category.templates.includes(key)) return category.key;
  }
  return "uncategorized";
}
function matchesMemoryFilter(doc, filter) {
  if (filter === "all") return true;
  if (filter === "case") return isExplicitCaseDoc(doc);
  return memoryCategoryOf(doc) === filter;
}
function memoryCategoryLabel(key) {
  if (key === "all") return "\u5168\u90E8\u5206\u7C7B";
  if (key === "case") return "\u4F18\u79C0\u6848\u4F8B";
  return MEMORY_CATEGORIES.find((category) => category.key === key)?.label ?? "\u672A\u5206\u7C7B";
}
function isExplicitCaseDoc(doc) {
  return docTemplateKey(doc) === "case";
}
function docTemplateKey(doc) {
  if (!doc || typeof doc !== "object") return null;
  if (typeof doc.templateKey === "string" && doc.templateKey.trim()) return doc.templateKey.trim();
  if (typeof doc.type === "string" && doc.type.trim()) return doc.type.trim();
  return null;
}
function activityKindLabel(kind) {
  const key = typeof kind === "string" ? kind : "";
  return MEMORY_ACTIVITY_LABEL[key] ?? (key || "\u64CD\u4F5C\u8BB0\u5F55");
}
function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function dedupeDocuments(list) {
  if (!Array.isArray(list)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const doc of list) {
    if (!isObject(doc)) continue;
    const id = typeof doc.id === "string" && doc.id ? doc.id : null;
    if (!id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(doc);
  }
  return out;
}
function emptyCategoryCounts() {
  return { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 };
}
function buildMemoryOverview(snapshot) {
  if (!isObject(snapshot)) {
    return {
      ready: false,
      documents: [],
      categoryCounts: null,
      entries: null,
      archived: null,
      caseStat: { available: false, count: null },
      pending: null,
      updates: { available: false, items: [] },
      recentDocuments: [],
      templates: []
    };
  }
  const docsFieldAvailable = Array.isArray(snapshot.documents);
  const deduped = dedupeDocuments(snapshot.documents);
  const activeDocs = deduped.filter((doc) => doc.status !== "archived" && doc.status !== "removed");
  const archived = docsFieldAvailable ? deduped.filter((doc) => doc.status === "archived").length : null;
  const categoryCounts = docsFieldAvailable ? emptyCategoryCounts() : null;
  if (categoryCounts) {
    for (const doc of activeDocs) categoryCounts[memoryCategoryOf(doc)] += 1;
  }
  const templates = Array.isArray(snapshot.templates) ? snapshot.templates.filter((template) => isObject(template) && typeof template.key === "string").map((template) => ({ key: template.key, name: typeof template.name === "string" ? template.name : template.key })) : [];
  const hasCaseTemplate = templates.some((template) => template.key === "case");
  const markerFieldObserved = deduped.some(
    (doc) => typeof doc.templateKey === "string" && doc.templateKey.trim().length > 0 || typeof doc.type === "string" && doc.type.trim().length > 0
  );
  const caseAvailable = docsFieldAvailable && (hasCaseTemplate || markerFieldObserved);
  const caseCount = caseAvailable ? activeDocs.filter(isExplicitCaseDoc).length : null;
  const pending = Array.isArray(snapshot.proposals) ? snapshot.proposals.filter((proposal) => isObject(proposal) && proposal.status === "pending").length : null;
  const titleById = /* @__PURE__ */ new Map();
  for (const doc of deduped) {
    if (typeof doc.title === "string" && doc.title) titleById.set(doc.id, doc.title);
  }
  const updatesAvailable = Array.isArray(snapshot.activities);
  const updates = updatesAvailable ? snapshot.activities.filter((activity) => isObject(activity)).map((activity, index) => {
    const kind = typeof activity.kind === "string" ? activity.kind : "";
    const documentId = typeof activity.documentId === "string" ? activity.documentId : null;
    return {
      id: typeof activity.id === "string" && activity.id ? activity.id : `activity:${index}`,
      kind,
      kindLabel: activityKindLabel(kind),
      summary: typeof activity.summary === "string" ? activity.summary : "",
      at: typeof activity.at === "string" ? activity.at : null,
      documentId,
      documentTitle: documentId ? titleById.get(documentId) ?? null : null,
      actor: typeof activity.actor === "string" ? activity.actor : null
    };
  }).sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? ""))) : [];
  const recentDocuments = [...deduped].sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? ""))).slice(0, 10).map((doc) => ({
    id: doc.id,
    title: typeof doc.title === "string" && doc.title ? doc.title : doc.id,
    revision: typeof doc.revision === "number" ? doc.revision : null,
    updatedAt: typeof doc.updatedAt === "string" ? doc.updatedAt : null,
    status: typeof doc.status === "string" ? doc.status : null,
    templateKey: docTemplateKey(doc)
  }));
  return {
    ready: docsFieldAvailable,
    documents: activeDocs,
    categoryCounts,
    entries: docsFieldAvailable ? activeDocs.length : null,
    archived,
    caseStat: { available: caseAvailable, count: caseCount },
    pending,
    updates: { available: updatesAvailable, items: updates },
    recentDocuments,
    templates
  };
}

// src/client/overview.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function memoryTabsForMode(mode, pending) {
  const pendingCount = typeof pending === "number" && Number.isFinite(pending) && pending > 0 ? pending : 0;
  const proposals = {
    key: "proposals",
    label: "\u7B49\u5F85\u6211\u786E\u8BA4",
    ...pendingCount > 0 ? { count: pendingCount } : {},
    hot: pendingCount > 0,
    data: { "data-nwm-tab": "proposals" }
  };
  const overview = { key: "overview", label: "AI \u5BF9\u6211\u7684\u4E86\u89E3", data: { "data-nwm-tab": "overview" } };
  const traces = { key: "traces", label: "\u81EA\u52A8\u8BB0\u5FC6", data: { "data-nwm-tab": "traces" } };
  if (mode === "developer") {
    return [
      overview,
      { key: "memories", label: "\u6761\u76EE", data: { "data-nwm-tab": "memories" } },
      proposals,
      traces,
      { key: "settings", label: "\u8BBE\u7F6E", data: { "data-nwm-tab": "settings", "data-nwm-open-settings": "" } }
    ];
  }
  return [overview, proposals, traces];
}
function memoryDefaultTab(mode) {
  return mode === "developer" ? "overview" : "traces";
}
function memoryInitialTab(mode, intentKind) {
  if (intentKind === "pending") return "proposals";
  if (intentKind === "provenance") return "traces";
  if (intentKind === "setup") return "settings";
  return memoryDefaultTab(mode);
}
function formatOverviewTime(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function categoryIcon(key) {
  if (key === "profile") return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconUserOutlineRegular, { size: 17 });
  if (key === "preference") return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconSlidersTwoOutlineRegular, { size: 17 });
  if (key === "business") return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconFolderOpenOutlineRegular, { size: 17 });
  if (key === "experience") return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconSparkleRegular, { size: 17 });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconRefreshOutlineRegular, { size: 17 });
}
function MemoryOverview({
  model,
  mode = "user",
  canCreate = true,
  onStartCreate,
  onOpenEntries,
  onOpenCases,
  onOpenPending,
  onOpenCategory,
  onOpenUpdates
}) {
  const entryCount = model.entries;
  const emptyLibrary = entryCount === 0 && (model.pending === null || model.pending === 0);
  const updatesCount = model.updates.available ? model.updates.items.length : null;
  const entriesLabel = model.entries === null ? "\u2014" : model.entries;
  const pendingCount = typeof model.pending === "number" && model.pending > 0 ? model.pending : 0;
  const developer = mode === "developer";
  const statItems = [
    {
      key: "entries",
      value: model.entries === null ? "\u2014" : model.entries,
      label: "\u8BB0\u5FC6\u6761\u76EE",
      hint: model.archived ? `\u53E6\u6709 ${model.archived} \u6761\u5F52\u6863` : "\u751F\u6548\u4E2D\u7684\u6B63\u5F0F\u8BB0\u5FC6",
      onClick: onOpenEntries,
      data: { "data-nwm-stat": "entries", "data-nwm-stat-value": "entries" }
    },
    {
      key: "pending",
      value: model.pending === null ? "\u2014" : model.pending,
      label: "\u5F85\u786E\u8BA4",
      hint: "\u63A5\u53D7\u540E\u624D\u5199\u5165\u6B63\u5F0F\u5E93",
      onClick: onOpenPending,
      data: { "data-nwm-stat": "pending", "data-nwm-stat-value": "pending" }
    },
    ...model.caseStat.available ? [
      {
        key: "cases",
        value: model.caseStat.count ?? 0,
        label: "\u4F18\u79C0\u6848\u4F8B",
        hint: "\u660E\u786E\u6807\u8BB0\u4E3A\u6848\u4F8B",
        onClick: onOpenCases,
        data: { "data-nwm-stat": "cases", "data-nwm-stat-value": "cases" }
      }
    ] : []
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-overview", "data-nwm-overview": "", "data-nwm-mode": mode, "aria-label": "\u8BB0\u5FC6\u6982\u89C8", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:163:5:section", children: [
    developer ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(StatsStrip2, { items: statItems }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-ov-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:166:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:167:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("h2", { className: "nwm-ov-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:168:11:h2", children: [
          "AI \u5DF2\u8BB0\u4F4F ",
          entriesLabel,
          " \u6761\u4FE1\u606F"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:169:11:p", children: "\u6309\u5206\u7C7B\u67E5\u770B\u548C\u4FEE\u6539\u8BB0\u5FC6\uFF0C\u8BA9 AI \u4E86\u89E3\u4F60\u7684\u4E60\u60EF\u548C\u4E1A\u52A1\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-stat": "entries", onClick: onOpenEntries, children: "\u5168\u90E8\u8BB0\u5FC6" })
    ] }),
    !developer && pendingCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Pressable3, { className: "wb-link nwm-pending-link", "data-nwm-stat": "pending", onClick: onOpenPending, children: [
      "\u6709 ",
      pendingCount,
      " \u6761\u5EFA\u8BAE\u7B49\u4F60\u786E\u8BA4"
    ] }) : null,
    emptyLibrary ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      EmptyState2,
      {
        compact: true,
        icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconDatabaseOutlineRegular, { size: 18 }),
        title: "\u8FD8\u6CA1\u6709\u6B63\u5F0F\u8BB0\u5FC6",
        hint: "\u70B9\u51FB\u300C\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u300D\u624B\u52A8\u5199\u5165\uFF0C\u6216\u7B49\u5F85\u5BF9\u8BDD\u4EA7\u751F\u7684\u63D0\u6848\u8FDB\u5165\u300C\u5F85\u786E\u8BA4\u300D\u3002",
        action: canCreate ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onStartCreate, children: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6" }) : void 0,
        "data-nwm-overview-empty": ""
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "wb-navlist nwm-ov-rows", role: "group", "aria-label": "\u8BB0\u5FC6\u5206\u7C7B", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:199:7:div", children: [
      OVERVIEW_CATEGORIES.map((category) => {
        const count = model.categoryCounts ? model.categoryCounts[category.key] : null;
        return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          NavRow2,
          {
            icon: categoryIcon(category.key),
            title: category.label,
            hint: category.summary,
            count: count === null ? "\u2014" : count,
            onClick: () => onOpenCategory(category.key),
            data: { "data-nwm-category": category.key }
          },
          category.key
        );
      }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        NavRow2,
        {
          icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconClockOutlineRegular, { size: 17 }),
          title: "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55",
          hint: developer ? "\u4FEE\u6539\u65F6\u95F4\u3001\u5386\u53F2\u7248\u672C\u4E0E\u5B66\u4E60\u6765\u6E90" : "\u67E5\u770B\u65B0\u589E\u3001\u4FEE\u6539\u548C\u786E\u8BA4\u8BB0\u5F55",
          count: updatesCount === null ? "\u2014" : updatesCount,
          onClick: onOpenUpdates,
          data: { "data-nwm-entry": "updates" }
        }
      )
    ] })
  ] });
}
function MemoryLoadingView({ variant = "overview" }) {
  if (variant === "entries") {
    return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-loading nwm-loading--entries", "data-nwm-overview-loading": "", role: "status", "aria-live": "polite", "aria-label": "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:230:7:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-toolbar", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:231:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 260, height: 36, radius: 10 }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 140, height: 36, radius: 10 }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 120, height: 36, radius: 10 }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 110, height: 36, radius: 10 })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-workspace", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:237:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-skeleton-list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:238:11:div", children: [0, 1, 2, 3, 4].map((index) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-skeleton-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:240:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-row__lines", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:241:17:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "58%", height: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "38%", height: 12 }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "80%", height: 12 })
        ] }) }, index)) }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-detail", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:249:11:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "46%", height: 24 }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-detail__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:251:13:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 34, height: 20, radius: 6 }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 64, height: 20, radius: 6 }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 78, height: 20, radius: 6 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "100%", height: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "92%", height: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "70%", height: 14 })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "nwm-loading__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:261:9:p", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026" })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-loading", "data-nwm-overview-loading": "", role: "status", "aria-live": "polite", "aria-label": "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:266:5:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-skeleton-stats", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:267:7:div", children: [0, 1, 2].map((index) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-stat", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:269:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 54, height: 30 }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 92, height: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 132, height: 12 })
    ] }, index)) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-skeleton-rows", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:276:7:div", children: [0, 1, 2, 3, 4].map((index) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:278:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 38, height: 38, radius: 10 }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-skeleton-row__lines", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:280:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "28%", height: 14 }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: "56%", height: 12 })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Skeleton2, { width: 24, height: 14 })
    ] }, index)) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "nwm-loading__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:288:7:p", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026" })
  ] });
}
function MemoryErrorView({
  title,
  message,
  onRetry
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("section", { className: "nwm-state", "data-nwm-overview-error-state": "", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:303:5:section", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    EmptyState2,
    {
      icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconWarningOutlineRegular, { size: 20 }),
      title,
      hint: message,
      action: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "primary", size: "md", onClick: onRetry, "data-nwm-overview-retry": "", children: "\u91CD\u8BD5" })
    }
  ) });
}
function MemoryUnconfiguredView({
  locked = false,
  onOpenSetup
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("section", { className: "nwm-state nwm-guide", "data-nwm-overview-unconfigured": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:326:5:section", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    EmptyState2,
    {
      icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconDatabaseOutlineRegular, { size: 20 }),
      title: "\u8BB0\u5FC6\u5C1A\u672A\u8FDE\u63A5",
      hint: locked ? "\u6570\u636E\u6839\u7531\u5F53\u524D\u7A7A\u95F4\u7684 Host \u914D\u7F6E\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4F46\u4ECD\u672A\u8FDE\u63A5\u3002\u53EF\u4EE5\u5148\u67E5\u770B\u6765\u6E90\u4E0E\u6821\u9A8C\u7ED3\u679C\u3002" : "\u9009\u62E9\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u6570\u636E\u6839\u540E\uFF0CMyBrain \u6B63\u5F0F\u5E93\u4E0E\u81EA\u52A8\u8BB0\u5FC6\u624D\u80FD\u5F00\u59CB\u5DE5\u4F5C\u3002\u4FDD\u5B58\u524D\u4E0D\u4F1A\u590D\u5236\u6216\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002",
      action: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "primary", size: "md", "data-nwm-action": "setup-root", onClick: onOpenSetup, children: locked ? "\u67E5\u770B\u6570\u636E\u6839\u8BF4\u660E" : "\u8BBE\u7F6E\u8BB0\u5FC6\u4F4D\u7F6E" })
    }
  ) });
}
function MemoryUpdatesView({
  model,
  onOpenDocument,
  onOpenTraces,
  onBack,
  onRetry
}) {
  const updates = model.updates;
  const recent = model.recentDocuments;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-updates", "data-nwm-updates-view": "", "aria-label": "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:361:5:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:362:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:363:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:364:11:h2", children: "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:365:11:p", children: "\u6B63\u5F0F\u8BB0\u5FC6\u7684\u4FEE\u6539\u65F6\u95F4\u3001\u5386\u53F2\u7248\u672C\u4E0E\u5B66\u4E60\u6765\u6E90\uFF1B\u53EC\u56DE\u8BB0\u5F55\u4E0D\u7B49\u4E8E\u4FEE\u6539\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-section-head__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:367:9:div", children: [
        onBack ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onBack, children: "\u8FD4\u56DE\u6761\u76EE\u5217\u8868" }) : null,
        onRetry ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onRetry, icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconRefreshOutlineRegular, { size: 15 }), children: "\u5237\u65B0" }) : null
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-subsection", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:381:7:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-subsection__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:382:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:383:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:384:13:h3", children: "\u6700\u8FD1\u4FEE\u6539\u7684\u6B63\u5F0F\u8BB0\u5FC6" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:385:13:p", children: "\u6765\u81EA MyBrain \u5FEB\u7167\u7684\u6B63\u5F0F\u7248\u672C\u65F6\u95F4\uFF0C\u6309\u66F4\u65B0\u65F6\u95F4\u5012\u5E8F\u3002" })
      ] }) }),
      recent.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { "data-nwm-updates-recent-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:389:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        EmptyState2,
        {
          compact: true,
          icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconDatabaseOutlineRegular, { size: 20 }),
          title: "\u8FD8\u6CA1\u6709\u6B63\u5F0F\u8BB0\u5FC6\u6761\u76EE",
          hint: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u540E\u4F1A\u5728\u8FD9\u91CC\u663E\u793A\u6700\u8FD1\u4FEE\u6539\u7684\u6B63\u5F0F\u7248\u672C\u3002"
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ul", { className: "nwm-update-list", "data-nwm-updates-recent": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:398:11:ul", children: recent.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:400:15:li", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        Pressable3,
        {
          className: "nwm-update-row",
          "data-nwm-update-doc": doc.id,
          onClick: () => onOpenDocument(doc.id),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "nwm-update-row__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:406:19:span", children: doc.title }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "nwm-update-row__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:407:19:span", children: [
              doc.revision !== null ? `V${doc.revision}` : "\u2014",
              " \xB7 ",
              formatOverviewTime(doc.updatedAt),
              doc.status === "archived" ? " \xB7 \u5DF2\u5F52\u6863" : ""
            ] })
          ]
        }
      ) }, doc.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "nwm-subsection", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:418:7:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "nwm-subsection__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:419:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:420:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:421:13:h3", children: "\u64CD\u4F5C\u8BB0\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:422:13:p", children: "\u6765\u81EA MyBrain \u6D3B\u52A8\u8BB0\u5F55\u7684\u771F\u5B9E\u5199\u5165\u3001\u5BA1\u6838\u4E0E\u8BBE\u7F6E\u53D8\u66F4\uFF0C\u4E0D\u5305\u542B\u53EC\u56DE\u5BA1\u8BA1\u3002" })
      ] }) }),
      !updates.available ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Banner2, { tone: "info", role: "status", "data-nwm-updates-unavailable": "", children: "\u5F53\u524D\u5FEB\u7167\u672A\u8FD4\u56DE\u64CD\u4F5C\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5199\u5165\u5386\u53F2\uFF1B\u4E0A\u65B9\u4EC5\u5C55\u793A\u6B63\u5F0F\u8BB0\u5FC6\u7684\u6700\u8FD1\u4FEE\u6539\u65F6\u95F4\u3002" }) : updates.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { "data-nwm-updates-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:430:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        EmptyState2,
        {
          compact: true,
          icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives7.IconRefreshOutlineRegular, { size: 20 }),
          title: "\u5C1A\u65E0\u6B63\u5F0F\u5199\u5165\u6216\u5BA1\u6838\u8BB0\u5F55",
          hint: "\u5199\u5165\u3001\u63A5\u53D7\u6216\u62D2\u7EDD\u63D0\u6848\u540E\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u6D3B\u52A8\u8BB0\u5F55\u3002"
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ul", { className: "nwm-update-list", "data-nwm-updates-activity": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:439:11:ul", children: updates.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("li", { className: "nwm-update-item", "data-nwm-update-kind": item.kind, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:441:15:li", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "nwm-update-item__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:442:17:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "nwm-update-item__kind", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:443:19:span", children: item.kindLabel }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "nwm-update-item__time", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:444:19:span", children: formatOverviewTime(item.at) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { className: "nwm-update-item__summary", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/overview.tsx:446:17:p", children: [
          item.documentTitle ? `\u300C${item.documentTitle}\u300D \xB7 ` : "",
          item.summary || item.kindLabel
        ] })
      ] }, item.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      Banner2,
      {
        tone: "info",
        className: "nwm-updates-note",
        action: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Pressable3, { className: "wb-link", onClick: onOpenTraces, "data-nwm-updates-open-traces": "", children: "\u67E5\u770B\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6" }),
        children: "\u7248\u672C\u5386\u53F2\u4E0E\u4F9D\u636E\u5728\u8BB0\u5FC6\u8BE6\u60C5\u4E2D\u67E5\u770B\uFF1B\u6BCF\u8F6E\u68C0\u7D22/\u643A\u5E26\u8BC1\u636E\u5728\u300C\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6\u300D\u4E2D\u67E5\u770B\u3002\u53EC\u56DE traces \u53EA\u4F5C\u5BA1\u8BA1\uFF0C\u4E0D\u662F\u5BF9\u6B63\u5F0F\u8BB0\u5FC6\u7684\u4FEE\u6539\u3002"
      }
    )
  ] });
}

// src/client/memory/labels.ts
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
var AUTO_STATUS_LABEL = {
  claimed: "\u5DF2\u8BA4\u9886",
  assembled: "\u5DF2\u7EC4\u88C5",
  carried: "\u5DF2\u5B9E\u9645\u643A\u5E26",
  completed: "\u5DF2\u5B8C\u6210",
  aborted: "\u5DF2\u4E2D\u6B62",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7",
  degraded: "\u964D\u7EA7"
};
var AUTO_STATUS_TONE = {
  claimed: "neutral",
  assembled: "accent",
  carried: "ok",
  completed: "ok",
  aborted: "warn",
  failed: "danger",
  skipped: "muted",
  degraded: "warn"
};
var AUTO_OUTCOME_LABEL = {
  assembled: "\u5DF2\u7EC4\u88C5",
  empty: "\u65E0\u547D\u4E2D",
  disabled: "\u5DF2\u5173\u95ED",
  paused: "\u5DF2\u6682\u505C",
  skipped: "\u5DF2\u8DF3\u8FC7",
  degraded: "\u964D\u7EA7"
};
var AUTO_OUTCOME_TONE = {
  assembled: "accent",
  empty: "neutral",
  disabled: "muted",
  paused: "warn",
  skipped: "muted",
  degraded: "danger"
};
var AUTO_STAGE_LABEL = { retrieved: "\u68C0\u7D22\u547D\u4E2D", assembled: "\u5DF2\u7EC4\u88C5", carried: "\u5DF2\u5B9E\u9645\u643A\u5E26" };
var AUTO_STAGE_TONE = { retrieved: "neutral", assembled: "accent", carried: "ok" };
var AUTO_KIND_LABEL = { memory: "\u8BB0\u5FC6", knowledge: "\u77E5\u8BC6\u5E93", note: "\u77ED\u6458\u8BB0" };
var AUTO_AGGREGATE_LABEL = {
  not_requested: "\u672A\u8BF7\u6C42\u5F52\u96C6",
  not_available: "\u4E0D\u53EF\u5F52\u96C6",
  aggregated: "\u5DF2\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1",
  duplicate: "\u5DF2\u5F52\u96C6\uFF08\u5E42\u7B49\u53BB\u91CD\uFF09",
  failed: "\u5F52\u96C6\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7\u5F52\u96C6"
};
var AUTO_AGGREGATE_TONE = {
  not_requested: "muted",
  not_available: "warn",
  aggregated: "ok",
  duplicate: "ok",
  failed: "danger",
  skipped: "muted"
};
var AUTO_NOTE_STATE_LABEL = {
  active: "\u751F\u6548\u4E2D",
  stale: "\u6765\u6E90\u5931\u6548\uFF08\u9648\u65E7\uFF09",
  needsReview: "\u5F85\u590D\u6838",
  expired: "\u5DF2\u8FC7\u671F"
};
var AUTO_NOTE_STATE_TONE = { active: "ok", stale: "warn", needsReview: "warn", expired: "muted" };
var AUTO_REASON_LABEL = {
  paused: "\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09",
  not_admitted: "\u672C\u8F6E\u672A\u7EB3\u5165\u81EA\u52A8\u8BB0\u5FC6\uFF08\u5B50\u4EE3\u7406/\u56DE\u653E/\u672A\u8BA4\u9886\uFF09",
  terminal: "\u672C\u8F6E\u5DF2\u7ED3\u675F\uFF0C\u672A\u751F\u6210\u6210\u529F\u6458\u8BB0",
  runtime_context_required: "\u7F3A\u5C11\u539F\u751F\u8FD0\u884C\u4E0A\u4E0B\u6587",
  marker_missing: "\u672A\u5728\u5B9E\u9645\u8BF7\u6C42\u4E2D\u89C2\u5BDF\u5230\u672C\u8F6E\u6807\u8BB0",
  no_items: "\u6CA1\u6709\u53EF\u643A\u5E26\u7684\u6761\u76EE",
  degraded: "\u5F15\u64CE\u964D\u7EA7\uFF0C\u672C\u8F6E\u8DF3\u8FC7",
  unknown_turn: "\u672A\u627E\u5230\u672C\u8F6E\u8BB0\u5F55",
  session_mismatch: "\u4F1A\u8BDD\u4E0D\u5339\u914D",
  auto_aggregate_off: "\u5168\u5C40\u5F52\u96C6\u5F00\u5173\u5173\u95ED\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09",
  session_not_enabled: "\u672C\u4F1A\u8BDD\u672A\u5F00\u542F\u5F52\u96C6",
  no_short_note: "\u672C\u8F6E\u6CA1\u6709\u77ED\u6458\u8BB0",
  no_knowledge_provider: "\u77E5\u8BC6\u5E93\u4E0D\u53EF\u7528",
  duplicate: "\u5DF2\u5B58\u5728\uFF08\u5E42\u7B49\u53BB\u91CD\uFF09",
  provider_error: "\u77E5\u8BC6\u5E93\u5F52\u96C6\u9519\u8BEF",
  offer_failed: "\u77E5\u8BC6\u5E93\u62D2\u6536\u5F52\u96C6",
  not_requested: "\u672A\u8BF7\u6C42",
  completed: "\u6B63\u5E38\u5B8C\u6210",
  aborted: "\u5DF2\u4E2D\u6B62",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7"
};
var ROOT_SOURCE_LABEL = {
  config: "Host \u914D\u7F6E\u6CE8\u5165 \xB7 config.dataRoot",
  "env:WORKBENCH_MEMORY_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_MEMORY_DATA_ROOT",
  "env:WORKBENCH_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_DATA_ROOT",
  settings: "\u63D2\u4EF6\u8BBE\u7F6E \xB7 \u5DF2\u6301\u4E45\u5316\u5230 Host \u8BBE\u7F6E\u6587\u4EF6"
};
var ROOT_ERROR_MESSAGE = {
  DATA_ROOT_UNCONFIGURED: "\u5F53\u524D Host \u5C1A\u672A\u914D\u7F6E\u8BB0\u5FC6\u6570\u636E\u6839\u3002",
  DATA_ROOT_NOT_ABSOLUTE: "\u6570\u636E\u6839\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 D:\\workbench-data\uFF09\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_UNSAFE: "\u6570\u636E\u6839\u4E0D\u80FD\u662F\u78C1\u76D8\u6839\u3001\u7528\u6237\u4E3B\u76EE\u5F55\u6216 DSH_HOME \u672C\u8EAB\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_MYBRAIN: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E MyBrain \u6295\u5F71\u76EE\u5F55\u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_ENGINE: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E workbench/memory-engine \u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_KNOWLEDGE: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E\u77E5\u8BC6\u5E93\u6839\uFF08\u8D85\u7EA7AI\u52A9\u7406 / .no996 \u72B6\u6001\uFF09\u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  SETTINGS_DIR_NOT_ABSOLUTE: "\u63D2\u4EF6\u8BBE\u7F6E\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\u3002",
  SETTINGS_DIR_UNSAFE: "\u63D2\u4EF6\u8BBE\u7F6E\u76EE\u5F55\u4E0D\u80FD\u662F\u78C1\u76D8\u6839\u3002",
  SETTINGS_READ_FAILED: "\u8BFB\u53D6\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\u5931\u8D25\uFF0C\u8BF7\u5728 Host \u4FA7\u68C0\u67E5\u6743\u9650\u3002",
  SETTINGS_INVALID: "\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\u5185\u5BB9\u4E0D\u5408\u6CD5\uFF0C\u53EF\u901A\u8FC7\u4E0B\u65B9\u91CD\u65B0\u586B\u5199\u6570\u636E\u6839\u4FEE\u590D\u3002",
  SERVICE_INIT_FAILED: "\u8BB0\u5FC6\u670D\u52A1\u521D\u59CB\u5316\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6839\u4E0E\u6587\u4EF6\u6743\u9650\u3002"
};

// src/client/memory/auto-model.ts
function autoReasonLabel(code) {
  if (!code) return "\u2014";
  return AUTO_REASON_LABEL[code] ?? code;
}
function autoTurnTimestamp(turn) {
  return String(turn?.claimedAt ?? turn?.createdAt ?? "");
}
function latestAutoTurn(turns) {
  const list = Array.isArray(turns) ? turns.filter((turn) => turn && typeof turn === "object") : [];
  if (list.length === 0) return null;
  return [...list].sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))[0];
}
function autoStageCounts(turn) {
  const items = Array.isArray(turn?.items) ? turn.items.filter((item) => item && typeof item === "object") : [];
  let retrieved = items.length;
  if (Array.isArray(turn?.retrieved)) {
    const keys = /* @__PURE__ */ new Set();
    for (const item of [...turn.retrieved, ...items]) {
      if (!item || typeof item !== "object") continue;
      keys.add(`${item.kind ?? ""}:${item.sourceKey ?? item.rel ?? item.id ?? ""}`);
    }
    retrieved = Math.max(items.length, keys.size);
  }
  const assembled = items.filter((item) => item.stage === "assembled" || item.stage === "carried").length;
  const carried = items.filter((item) => item.stage === "carried").length;
  const referencedArray = Array.isArray(turn?.referenced) ? turn.referenced.length : 0;
  const referencedFlags = items.filter((item) => item.referenced === true).length;
  return { retrieved, assembled, carried, referenced: Math.max(referencedArray, referencedFlags) };
}
function receiptAttachments(receipt) {
  return Array.isArray(receipt?.attachments) ? receipt.attachments.filter((item) => item && typeof item === "object") : [];
}
function receiptEffectiveStatus(receipt) {
  if (receipt?.status === "delivered" && receiptAttachments(receipt).length > 0) return "delivered";
  return "failed";
}
function receiptFailureText(receipt) {
  if (receipt?.failureReason) return String(receipt.failureReason);
  if (receipt?.status === "delivered" && receiptAttachments(receipt).length === 0) {
    return "\u6210\u529F\u56DE\u6267\u7F3A\u5C11\u771F\u5B9E\u9644\u4EF6\u5F15\u7528\uFF0C\u4E0D\u7B97\u4EA4\u4ED8";
  }
  if (receipt?.status === "failed") return "\u5DE5\u5177\u672A\u8FD4\u56DE\u53EF\u4EA4\u4ED8\u7ED3\u679C\uFF08\u672A\u63D0\u4F9B\u5931\u8D25\u539F\u56E0\uFF09";
  return null;
}
function collectReviewSources(overview) {
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (source, fallbackState) => {
    if (!source || typeof source !== "object") return;
    const key = `${source.id ?? ""}:${source.rel ?? ""}:${source.sourceKey ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({
      sourceKey: source.sourceKey ?? null,
      id: source.id ?? null,
      rel: source.rel ?? source.sourceKey ?? null,
      title: source.title || source.rel || source.id || "\u672A\u547D\u540D\u77E5\u8BC6\u6E90",
      state: typeof source.state === "string" ? source.state : fallbackState,
      stale: source.stale === true,
      needsReview: source.needsReview === true,
      reason: source.reason ?? null
    });
  };
  const sourceRecords = Array.isArray(overview?.sources) ? overview.sources : overview?.sources && typeof overview.sources === "object" ? Object.values(overview.sources) : [];
  if (sourceRecords.length > 0) {
    for (const source of sourceRecords) {
      if (!source || typeof source !== "object") continue;
      const state = typeof source.state === "string" ? source.state : "";
      const flagged = source.needsReview === true || source.stale === true || source.available === false || ["stale", "missing", "unavailable", "needsReview", "invalid"].includes(state);
      if (flagged) add(source);
    }
  }
  const turns = Array.isArray(overview?.turns) ? overview.turns : [];
  for (const turn of turns) {
    for (const list of [turn?.items, turn?.retrieved]) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item || item.kind !== "knowledge") continue;
        if (item.stale !== true && item.needsReview !== true) continue;
        add(item, item.stale === true ? "stale" : "needsReview");
      }
    }
  }
  return found;
}
function reviewSourceBadge(source) {
  if (source.state === "missing") return "\u6765\u6E90\u7F3A\u5931";
  if (source.state === "unavailable") return "\u6765\u6E90\u4E0D\u53EF\u7528";
  if (source.state === "stale" || source.stale === true) return "\u6765\u6E90\u5DF2\u5931\u6548";
  if (source.state === "needsReview" || source.needsReview === true) return "\u5F85\u590D\u6838";
  return "\u5F85\u590D\u6838";
}
function formatTime(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatDayTime(iso, now = /* @__PURE__ */ new Date()) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  const startOfDay = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / 864e5);
  const time = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (dayDiff === 0) return `\u4ECA\u5929 ${time}`;
  if (dayDiff === 1) return `\u6628\u5929 ${time}`;
  return `${date.getMonth() + 1}\u6708${date.getDate()}\u65E5 ${time}`;
}
function formatChars(count, total) {
  return `${count} / ${total} \u5B57\u7B26`;
}
function describeScope(scope) {
  return [
    scope?.personaId ? `persona=${scope.personaId}` : null,
    scope?.productId ? `product=${scope.productId}` : null,
    scope?.channel ? `channel=${scope.channel}` : null,
    scope?.projectId ? `project=${scope.projectId}` : null
  ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09";
}
function truncate(text, max) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}\u2026` : clean;
}
function parseTimestampMs(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || value.trim() === "") return void 0;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : void 0;
}
function stageShortLabel(stage) {
  if (stage === "carried") return "\u5DF2\u643A\u5E26";
  if (stage === "assembled") return "\u5DF2\u7EC4\u88C5";
  if (stage === "retrieved") return "\u5DF2\u68C0\u7D22";
  return AUTO_STAGE_LABEL[String(stage)] ?? "\u2014";
}
function turnStatusLabel(turn) {
  if (turn?.paused === true || turn?.recallOutcome === "paused") return "\u5DF2\u6682\u505C";
  if (turn?.status === "skipped" && turn?.recallOutcome === "skipped") return "\u5DF2\u8DF3\u8FC7";
  if (turn?.status === "degraded" || turn?.recallOutcome === "degraded") return "\u964D\u7EA7";
  return AUTO_STATUS_LABEL[turn?.status] ?? turn?.status ?? "\u81EA\u52A8\u8BB0\u5FC6";
}
function turnActivityStatus(turn) {
  if (turn?.paused === true || turn?.recallOutcome === "paused") return "canceled";
  if (turn?.recallOutcome === "degraded" || turn?.status === "degraded") return "attention";
  switch (turn?.status) {
    case "completed":
      return "done";
    case "failed":
      return "failed";
    case "aborted":
      return "canceled";
    case "skipped":
      return "inactive";
    case "claimed":
    case "assembled":
    case "carried":
      return "running";
    default:
      return turn?.recallOutcome === "empty" || turn?.recallOutcome === "disabled" || turn?.recallOutcome === "skipped" ? "inactive" : "done";
  }
}
function sortedAutoTurns(auto) {
  const list = Array.isArray(auto?.turns) ? auto.turns.filter((turn) => turn && typeof turn === "object") : [];
  return [...list].sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)));
}
function sortedAutoNotes(auto) {
  return Array.isArray(auto?.notes) ? [...auto.notes].filter((note) => note && typeof note === "object").sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))) : [];
}
function sortedAutoReceipts(auto) {
  return Array.isArray(auto?.receipts) ? [...auto.receipts].filter((receipt) => receipt && typeof receipt === "object").sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))) : [];
}
function latestTurnItems(auto) {
  const latest = latestAutoTurn(auto?.turns);
  return latest && Array.isArray(latest.items) ? latest.items.filter((item) => item && typeof item === "object") : [];
}
var AUTO_SETTINGS_FALLBACK = {
  autoRecall: true,
  shortNotes: true,
  autoPropose: true,
  autoAggregate: false,
  retentionDays: "7"
};
function autoFormFromSettings(settings, fallback) {
  const base = fallback ?? AUTO_SETTINGS_FALLBACK;
  if (!settings || typeof settings !== "object") return { ...base };
  const days = Number(settings.retentionDays);
  const shortNotes = typeof settings.shortNotes === "boolean" ? settings.shortNotes : base.shortNotes;
  return {
    autoRecall: typeof settings.autoRecall === "boolean" ? settings.autoRecall : base.autoRecall,
    shortNotes,
    // Older Host states have no autoPropose. Their effective shortNotes switch
    // is the migration source, so nobody who had proposals turned off through
    // the old combined switch gets them silently re-enabled by an upgrade.
    autoPropose: typeof settings.autoPropose === "boolean" ? settings.autoPropose : typeof settings.shortNotes === "boolean" ? settings.shortNotes : base.autoPropose,
    autoAggregate: typeof settings.autoAggregate === "boolean" ? settings.autoAggregate : base.autoAggregate,
    retentionDays: Number.isInteger(days) && days >= 1 && days <= 365 ? String(days) : base.retentionDays
  };
}
function parseRetentionDays(value) {
  const days = Number(value);
  return Number.isInteger(days) && days >= 1 && days <= 365 ? days : null;
}
function buildAutoSettingsPayload(form, revision) {
  const days = parseRetentionDays(form.retentionDays);
  if (days === null) return null;
  const body = {
    autoRecall: form.autoRecall,
    shortNotes: form.shortNotes,
    autoPropose: form.autoPropose !== false,
    autoAggregate: form.autoAggregate,
    retentionDays: days
  };
  if (typeof revision === "number") body.expectedRevision = revision;
  return body;
}
function buildAutoProposeSettingsPayload(next, revision) {
  const body = { autoPropose: next === true };
  if (typeof revision === "number") body.expectedRevision = revision;
  return body;
}
var PROPOSAL_SOURCE_LABEL = {
  conversation: "\u6765\u81EA\u5BF9\u8BDD\u8BB0\u5F55",
  manual: "\u6765\u81EA\u624B\u52A8\u8BB0\u5F55",
  document: "\u6765\u81EA\u8D44\u6599\u8BB0\u5F55"
};
function learningObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function learningList(value) {
  if (Array.isArray(value)) return value.filter((item) => learningObject(item) !== null);
  const object = learningObject(value);
  return object ? Object.values(object).filter((item) => learningObject(item) !== null) : [];
}
function firstNonEmptyLine(value) {
  return String(value ?? "").split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
}
function normalizeLearningState(value) {
  if (value === "pending" || value === "proposed") return "pending";
  if (value === "accepted") return "accepted";
  if (value === "rejected") return "rejected";
  return null;
}
function buildLearningActivities(input = {}) {
  const proposalInput = input.proposals;
  const proposals = learningList(Array.isArray(proposalInput) ? proposalInput : proposalInput?.proposals);
  const proposalById = /* @__PURE__ */ new Map();
  for (const proposal of proposals) {
    if (typeof proposal?.id === "string" && proposal.id && !proposalById.has(proposal.id)) {
      proposalById.set(proposal.id, proposal);
    }
  }
  const noteByTurnKey = /* @__PURE__ */ new Map();
  const notes = learningList(input.notes).sort(
    (a, b) => String(b?.createdAt ?? "").localeCompare(String(a?.createdAt ?? ""))
  );
  for (const note of notes) {
    if (typeof note?.turnKey === "string" && note.turnKey && !noteByTurnKey.has(note.turnKey)) {
      noteByTurnKey.set(note.turnKey, note);
    }
  }
  const activities = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (proposalId, state, candidate) => {
    if (typeof proposalId !== "string" || !proposalId || !state || seen.has(proposalId)) return;
    const proposal = proposalById.get(proposalId) ?? null;
    const turnKey = typeof candidate?.turnKey === "string" && candidate.turnKey || typeof proposal?.turnKey === "string" && proposal.turnKey || null;
    const note = turnKey ? noteByTurnKey.get(turnKey) ?? null : null;
    const createdAt = typeof proposal?.createdAt === "string" && proposal.createdAt || typeof candidate?.createdAt === "string" && candidate.createdAt || null;
    const reviewedAt = state === "pending" ? null : typeof proposal?.reviewedAt === "string" && proposal.reviewedAt || typeof proposal?.updatedAt === "string" && proposal.updatedAt || typeof candidate?.reviewedAt === "string" && candidate.reviewedAt || typeof candidate?.updatedAt === "string" && candidate.updatedAt || createdAt;
    const sourceGoal = typeof note?.goal === "string" ? note.goal.trim() : "";
    const sourceLabel = sourceGoal ? `\u6765\u81EA\u300C${sourceGoal}\u300D` : typeof candidate?.sourceLabel === "string" && candidate.sourceLabel.trim() ? candidate.sourceLabel.trim() : PROPOSAL_SOURCE_LABEL[String(proposal?.sourceKind ?? candidate?.sourceKind ?? "")] ?? "\u6765\u81EA\u8BB0\u5FC6\u5EFA\u8BAE\u8BB0\u5F55";
    seen.add(proposalId);
    activities.push({
      proposalId,
      state,
      title: typeof proposal?.proposed?.title === "string" && proposal.proposed.title.trim() || typeof candidate?.proposed?.title === "string" && candidate.proposed.title.trim() || typeof candidate?.title === "string" && candidate.title.trim() || "\u8BB0\u5FC6\u5EFA\u8BAE",
      body: firstNonEmptyLine(
        proposal?.proposed?.body ?? candidate?.body ?? candidate?.proposed?.body ?? candidate?.sourceText ?? proposal?.sourceText
      ),
      sourceLabel,
      turnKey,
      createdAt,
      reviewedAt,
      activityAt: reviewedAt ?? createdAt ?? ""
    });
  };
  for (const candidate of learningList(input.candidates)) {
    const proposalId = typeof candidate?.proposalId === "string" ? candidate.proposalId : null;
    const proposal = proposalId ? proposalById.get(proposalId) ?? null : null;
    const state = normalizeLearningState(proposal?.status) ?? normalizeLearningState(candidate?.state);
    if (proposalId && state) add(proposalId, state, candidate);
  }
  if (activities.length === 0) {
    for (const proposal of proposals) {
      add(proposal?.id, normalizeLearningState(proposal?.status), null);
    }
  }
  return activities.sort((a, b) => b.activityAt.localeCompare(a.activityAt));
}
function turnItemTitles(turn) {
  const titles = [];
  const seen = /* @__PURE__ */ new Set();
  for (const list of [turn?.items, turn?.retrieved]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const title = typeof item?.title === "string" ? item.title.trim() : "";
      if (title && !seen.has(title)) {
        seen.add(title);
        titles.push(title);
      }
    }
  }
  return titles;
}
function buildTurnUsageSummary(turn) {
  if (turn?.paused === true || turn?.recallOutcome === "paused") return "\u672C\u8F6E\u5DF2\u6682\u505C\uFF0C\u6CA1\u6709\u67E5\u627E\u8BB0\u5FC6";
  if (turn?.status === "failed" || turn?.recallOutcome === "failed") return "\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25";
  if (turn?.status === "degraded" || turn?.recallOutcome === "degraded") return "\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u964D\u7EA7\uFF0C\u6CA1\u6709\u63D0\u4F9B\u8BB0\u5FC6";
  if (turn?.recallOutcome === "disabled") return "\u81EA\u52A8\u67E5\u627E\u5DF2\u5173\u95ED\uFF0C\u672C\u8F6E\u6CA1\u6709\u67E5\u627E\u8BB0\u5FC6";
  if (turn?.status === "skipped" || turn?.recallOutcome === "skipped") return "\u672C\u8F6E\u5DF2\u8DF3\u8FC7\u81EA\u52A8\u8BB0\u5FC6";
  const counts = autoStageCounts(turn);
  if (counts.retrieved === 0) return "\u6CA1\u6709\u627E\u5230\u76F8\u5173\u8BB0\u5FC6\u6216\u8D44\u6599";
  const titles = turnItemTitles(turn);
  if (counts.carried > 0 && counts.referenced > 0) {
    return titles[0] ? `\u56DE\u7B54\u4E2D\u5F15\u7528\u4E86\u300C${titles[0]}\u300D` : "\u56DE\u7B54\u4E2D\u5F15\u7528\u4E86\u5DF2\u63D0\u4F9B\u7684\u8BB0\u5FC6";
  }
  if (counts.carried > 0) return "\u5DF2\u628A\u76F8\u5173\u8BB0\u5FC6\u63D0\u4F9B\u7ED9 AI\uFF0C\u56DE\u7B54\u4E2D\u6CA1\u6709\u660E\u786E\u5F15\u7528\u8BB0\u5F55";
  if (counts.assembled > 0) return "\u627E\u5230\u4E86\u76F8\u5173\u8BB0\u5FC6\uFF0C\u4F46\u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u7ED9 AI";
  return "\u627E\u5230\u4E86\u76F8\u5173\u8BB0\u5FC6\u6216\u8D44\u6599\uFF0C\u56DE\u7B54\u4E2D\u6CA1\u6709\u5F15\u7528\u8BB0\u5F55";
}
function buildTurnUsageEvidence(turn) {
  if (turn?.paused === true || turn?.recallOutcome === "paused") {
    return ["\u672C\u8F6E\u5DF2\u6682\u505C\uFF1A\u6CA1\u6709\u67E5\u627E\u3001\u63D0\u4F9B\u6216\u5F15\u7528\u8BB0\u5FC6\u3002"];
  }
  const counts = autoStageCounts(turn);
  const lines = [];
  if (turn?.recallOutcome) lines.push(`\u53EC\u56DE\u7ED3\u679C\uFF1A${AUTO_OUTCOME_LABEL[String(turn.recallOutcome)] ?? String(turn.recallOutcome)}`);
  if (turn?.status === "failed" || turn?.recallOutcome === "failed") lines.push("\u672C\u8F6E\u5904\u7406\u5931\u8D25\u3002");
  if (turn?.status === "degraded" || turn?.recallOutcome === "degraded") lines.push("\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u964D\u7EA7\uFF0C\u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u8BB0\u5FC6\u3002");
  if (turn?.recallOutcome === "disabled") lines.push("\u81EA\u52A8\u67E5\u627E\u5DF2\u5173\u95ED\uFF0C\u672C\u8F6E\u6CA1\u6709\u67E5\u627E\u8BB0\u5FC6\u3002");
  if (counts.retrieved === 0 && !lines.some((line) => line.includes("\u5931\u8D25") || line.includes("\u964D\u7EA7") || line.includes("\u5173\u95ED"))) {
    lines.push("\u6CA1\u6709\u627E\u5230\u76F8\u5173\u8BB0\u5FC6\u6216\u8D44\u6599\u3002");
    return lines;
  }
  lines.push(`\u68C0\u7D22\u547D\u4E2D ${counts.retrieved} \u6761`);
  lines.push(`\u5DF2\u7EC4\u88C5 ${counts.assembled} \u6761`);
  lines.push(counts.carried > 0 ? `\u5DF2\u5B9E\u9645\u63D0\u4F9B ${counts.carried} \u6761\u7ED9 AI` : "\u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u7ED9 AI \u7684\u8BC1\u636E");
  if (counts.referenced > 0 && counts.carried > 0) lines.push(`\u56DE\u7B54\u4E2D\u660E\u786E\u5F15\u7528\u4E86 ${counts.referenced} \u6761`);
  else if (counts.referenced > 0) lines.push("\u6709\u5F15\u7528\u6807\u8BB0\uFF0C\u4F46\u7F3A\u5C11\u5B9E\u9645\u63D0\u4F9B\u8BC1\u636E\uFF0C\u4E0D\u80FD\u636E\u6B64\u786E\u8BA4\u5F15\u7528\u3002");
  else lines.push("\u56DE\u7B54\u4E2D\u6CA1\u6709\u660E\u786E\u5F15\u7528\u8BB0\u5F55");
  const titles = turnItemTitles(turn);
  if (titles.length > 0) lines.push(`\u6D89\u53CA\u6761\u76EE\uFF1A${titles.slice(0, 3).join("\u3001")}${titles.length > 3 ? ` \u7B49 ${titles.length} \u6761` : ""}`);
  if (turn?.completedReason) lines.push(`\u7ED3\u675F\u539F\u56E0\uFF1A${autoReasonLabel(String(turn.completedReason))}`);
  return lines;
}

// src/client/memory/activity-model.ts
function memoryAutoItem(state) {
  const auto = state.auto;
  const autoError = state.autoError;
  if (state.phase === "loading") {
    return {
      id: "auto",
      status: "waiting",
      text: "\u6B63\u5728\u8BFB\u53D6\u4F1A\u8BDD\u8BB0\u5FC6\u2026",
      time: null,
      details: { title: "\u81EA\u52A8\u8BB0\u5FC6", statusText: "\u8BFB\u53D6\u4E2D", description: ["\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u4F1A\u8BDD\u7684\u8BB0\u5FC6\u72B6\u6001\u2026"] }
    };
  }
  if (state.phase === "error") {
    return {
      id: "auto",
      status: "failed",
      text: "\u8BB0\u5FC6\u72B6\u6001\u8BFB\u53D6\u5931\u8D25",
      time: null,
      action: { kind: "expand" },
      details: {
        title: "\u81EA\u52A8\u8BB0\u5FC6",
        statusText: "\u8BFB\u53D6\u5931\u8D25",
        description: [state.error ? `\u9519\u8BEF\uFF1A${state.error}` : "\u65E0\u6CD5\u8BFB\u53D6\u5F53\u524D\u4F1A\u8BDD\u7684\u8BB0\u5FC6\u72B6\u6001\u3002"]
      }
    };
  }
  if (state.phase === "unconfigured") {
    const detail = ROOT_ERROR_MESSAGE[state.meta?.rootError] ?? "\u5F53\u524D Host \u5C1A\u672A\u914D\u7F6E\u8BB0\u5FC6\u6570\u636E\u6839\u3002";
    const description2 = [detail];
    if (state.meta?.rootLocked === true) {
      description2.push(`\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u9501\u5B9A\uFF08${ROOT_SOURCE_LABEL[state.meta?.rootSource] ?? state.meta?.rootSource ?? "\u2014"}\uFF09\uFF0C\u8BF7\u5728 Host \u4FA7\u4FEE\u6B63\u540E\u91CD\u542F\u3002`);
    } else {
      description2.push("\u70B9\u51FB\u6253\u5F00\u8BB0\u5FC6\u9762\u677F \xB7 \u8BBE\u7F6E\u6570\u636E\u6839");
    }
    return {
      id: "auto",
      status: "inactive",
      text: "\u8BB0\u5FC6\u672A\u8FDE\u63A5",
      time: null,
      action: { kind: "goto", onClick: () => {
      } },
      details: { title: "\u8BB0\u5FC6\u672A\u8FDE\u63A5", statusText: "\u672A\u8FDE\u63A5", description: description2 }
    };
  }
  const paused = auto?.paused === true;
  const autoRecallOff = auto?.settings?.autoRecall === false;
  const nativeOnline = auto ? auto.native === true && auto.nativeTurnInjection === true : false;
  let status = "done";
  let time = "\u5DF2\u5F00\u542F";
  let statusText = "\u5DF2\u8FDE\u63A5 \xB7 \u539F\u751F\u6BCF\u8F6E\u6CE8\u5165\u5728\u7EBF";
  if (!auto) {
    status = autoError ? "failed" : "inactive";
    time = autoError ? "\u72B6\u6001\u672A\u77E5" : null;
    statusText = autoError ? "\u8FDE\u63A5\u72B6\u6001\u672A\u77E5" : "\u7B49\u5F85\u8BFB\u53D6";
  } else if (paused) {
    status = "canceled";
    time = "\u5DF2\u6682\u505C";
    statusText = "\u5DF2\u8FDE\u63A5 \xB7 \u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09";
  } else if (autoRecallOff) {
    status = "inactive";
    time = "\u5DF2\u5173\u95ED";
    statusText = "\u5DF2\u8FDE\u63A5 \xB7 \u81EA\u52A8\u53EC\u56DE\u957F\u671F\u5173\u95ED";
  } else if (!nativeOnline) {
    status = "attention";
    time = "\u672A\u751F\u6548";
    statusText = "\u5DF2\u8FDE\u63A5 \xB7 \u539F\u751F\u6BCF\u8F6E\u6CE8\u5165\u672A\u751F\u6548";
  }
  const description = [
    !auto ? `\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165\uFF1A${autoError ? "\u72B6\u6001\u672A\u77E5" : "\u8BFB\u53D6\u4E2D"}` : `\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165\uFF1A${nativeOnline ? "\u5728\u7EBF" : "\u672A\u751F\u6548"}`,
    `\u81EA\u52A8\u53EC\u56DE\uFF1A${autoRecallOff ? "\u5173\u95ED" : "\u5F00\u542F"}${paused ? "\uFF08\u672C\u6B21\u5DF2\u6682\u505C\uFF09" : ""}`,
    `\u77E5\u8BC6\u5E93\uFF1A${auto?.knowledgeAvailable ? "\u53EF\u7528" : "\u4E0D\u53EF\u7528"}`
  ];
  if (autoError) description.push(`\u8BFB\u53D6\u63D0\u793A\uFF1A${autoError}`);
  if (auto && autoRecallOff && !paused) {
    description.push("\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u5173\u95ED\uFF1B\u53EF\u5728\u300C\u8BB0\u5FC6 \u2192 \u53EC\u56DE\u8BB0\u5F55 \u2192 \u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u300D\u5F00\u542F\u3002");
  }
  return {
    id: "auto",
    status,
    text: "\u81EA\u52A8\u8BB0\u5FC6",
    time,
    action: { kind: "expand" },
    details: { title: "\u81EA\u52A8\u8BB0\u5FC6", statusText, description }
  };
}
function buildMemoryActivityItems(state, openMain) {
  if (state.phase === "loading" || state.phase === "error") return [memoryAutoItem(state)];
  if (state.phase === "unconfigured") {
    const item = memoryAutoItem(state);
    return [
      {
        ...item,
        action: state.meta?.rootLocked === true ? void 0 : { kind: "goto", onClick: () => openMain({ kind: "setup" }) }
      }
    ];
  }
  const items = [memoryAutoItem(state)];
  const auto = state.auto;
  if (auto) {
    const aggregateEnabled = auto.aggregateEnabled === true;
    const latestTurn = latestAutoTurn(auto.turns);
    const aggregateDescription = [`\u672C\u4F1A\u8BDD\u5F52\u96C6\uFF1A${aggregateEnabled ? "\u5DF2\u5F00\u542F" : "\u672A\u5F00\u542F\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09"}`];
    if (auto.settings?.autoAggregate === false) aggregateDescription.push("\u5168\u5C40\u201C\u5141\u8BB8\u5F52\u96C6\u201D\u9ED8\u8BA4\u5173\u95ED\uFF1B\u9700\u5728\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u4E2D\u5141\u8BB8\u540E\u624D\u4F1A\u5199\u5165\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1\u3002");
    if (aggregateEnabled && auto.knowledgeAvailable !== true) aggregateDescription.push("\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528\uFF1A\u672C\u8F6E\u4F1A\u8BB0\u4E3A\u4E0D\u53EF\u5F52\u96C6\u6216\u8DF3\u8FC7\uFF0C\u4E0D\u5077\u5077\u8865\u4F20\u6216\u5199\u5165\u6B63\u5F0F\u8D44\u6599\u3002");
    if (latestTurn) aggregateDescription.push(`\u6700\u65B0\u4E00\u8F6E\uFF1A${AUTO_AGGREGATE_LABEL[latestTurn.aggregate?.state] ?? latestTurn.aggregate?.state ?? "\u2014"}`);
    items.push({
      id: "aggregate",
      status: aggregateEnabled ? "done" : "inactive",
      text: "\u77E5\u8BC6\u5E93\u5F52\u96C6",
      time: aggregateEnabled ? "\u5DF2\u5F00\u542F" : "\u672A\u5F00\u542F",
      action: { kind: "expand" },
      details: {
        title: "\u77E5\u8BC6\u5E93\u5F52\u96C6",
        statusText: aggregateEnabled ? "\u672C\u4F1A\u8BDD\u5DF2\u5F00\u542F" : "\u672C\u4F1A\u8BDD\u672A\u5F00\u542F\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09",
        description: aggregateDescription
      }
    });
  }
  if (!state.bindingUnavailable) {
    let scopeStatus = "inactive";
    let scopeTime = "\u901A\u7528";
    let scopeStatusText = "\u672A\u7ED1\u5B9A\uFF08\u901A\u7528\u8303\u56F4\uFF09";
    if (state.bindingError) {
      scopeStatus = "failed";
      scopeTime = "\u8BFB\u53D6\u5931\u8D25";
      scopeStatusText = "\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF\u8BFB\u53D6\u5931\u8D25";
    } else if (state.binding) {
      scopeStatus = "done";
      scopeTime = "\u5DF2\u7ED1\u5B9A";
      scopeStatusText = "\u5DF2\u7ED1\u5B9A\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF";
    }
    const scopeDescription = state.bindingError ? [`\u8BFB\u53D6\u5931\u8D25\uFF1A${state.bindingError}`] : state.binding ? [describeScope(state.binding.scope), `\u7ED1\u5B9A rev ${state.binding.revision} \xB7 \u66F4\u65B0 ${formatTime(state.binding.updatedAt)} \xB7 \u53EA\u8BFB`] : ["\u5C1A\u65E0\u7ED1\u5B9A\u8BB0\u5F55\uFF08\u901A\u7528\u8303\u56F4\uFF09"];
    items.push({
      id: "scope",
      status: scopeStatus,
      text: "\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF",
      time: scopeTime,
      action: { kind: "expand" },
      details: { title: "\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF", statusText: scopeStatusText, description: scopeDescription }
    });
  } else {
    items.push({
      id: "scope",
      status: "attention",
      text: "\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF",
      time: "\u4E0D\u53EF\u7ED1\u5B9A",
      action: { kind: "expand" },
      details: {
        title: "\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF",
        statusText: "\u5F53\u524D\u4F1A\u8BDD\u4E0D\u53EF\u7ED1\u5B9A",
        description: ["\u5F53\u524D\u4F1A\u8BDD ID \u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u65E0\u6CD5\u7ED1\u5B9A\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF\u3002"]
      }
    });
  }
  if (state.pendingCount !== null || state.snapshotError) {
    const count = state.pendingCount;
    items.push({
      id: "pending",
      status: state.snapshotError ? "failed" : (count ?? 0) > 0 ? "attention" : "done",
      text: "\u5F85\u5BA1\u63D0\u6848",
      time: state.snapshotError ? "\u8BFB\u53D6\u5931\u8D25" : `${count ?? 0} \u6761`,
      action: state.snapshotError ? { kind: "expand" } : { kind: "goto", onClick: () => openMain({ kind: "pending" }) },
      details: {
        title: "\u5F85\u5BA1\u63D0\u6848",
        statusText: state.snapshotError ? "\u8BFB\u53D6\u5931\u8D25" : (count ?? 0) > 0 ? `${count} \u6761\u5F85\u786E\u8BA4` : "\u6682\u65E0\u5F85\u5BA1\u63D0\u6848",
        description: state.snapshotError ? [`\u8BFB\u53D6\u5931\u8D25\uFF1A${state.snapshotError}`] : (count ?? 0) > 0 ? [`${count} \u6761\u63D0\u6848\u7B49\u5F85\u786E\u8BA4`, "\u70B9\u51FB\u6253\u5F00\u8BB0\u5FC6\u9762\u677F \xB7 \u5F85\u786E\u8BA4"] : ["\u70B9\u51FB\u6253\u5F00\u8BB0\u5FC6\u9762\u677F \xB7 \u5F85\u786E\u8BA4"]
      }
    });
  }
  const notes = sortedAutoNotes(auto);
  if (notes.length > 0) {
    const needsReview = notes.some((note) => note.needsReview === true || note.state === "needsReview" || note.state === "stale");
    items.push({
      id: "notes",
      status: needsReview ? "attention" : "done",
      text: "\u89C4\u5219\u77ED\u6458\u8BB0",
      time: `${notes.length} \u6761`,
      action: { kind: "expand" },
      details: {
        title: "\u89C4\u5219\u77ED\u6458\u8BB0",
        statusText: needsReview ? "\u542B\u5F85\u590D\u6838\u6216\u6765\u6E90\u5931\u6548\u6761\u76EE" : "\u6700\u8FD1\u77ED\u6458\u8BB0",
        description: ["\u4EC5\u6210\u529F\u5B8C\u6210\u7684\u7528\u6237\u8F6E\u4F1A\u5F02\u6B65\u751F\u6210\u76EE\u6807/\u7ED3\u679C/\u672A\u5B8C\u6210\u9879\uFF1B\u79C1\u6709\u77ED\u671F\u3001\u53EF\u8FC7\u671F\uFF0C\u4E0D\u5199\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u3002"]
      }
    });
  }
  const receipts = sortedAutoReceipts(auto);
  if (receipts.length > 0) {
    const failed = receipts.some((receipt) => receiptEffectiveStatus(receipt) === "failed");
    items.push({
      id: "receipts",
      status: failed ? "attention" : "done",
      text: "\u7ED8\u56FE\u56DE\u6267",
      time: `${receipts.length} \u6761`,
      action: { kind: "expand" },
      details: {
        title: "\u7ED8\u56FE\u56DE\u6267",
        statusText: failed ? "\u542B\u672A\u4EA4\u4ED8\u56DE\u6267" : "\u6700\u8FD1\u7ED8\u56FE\u56DE\u6267",
        description: ["\u4EC5\u6210\u529F\u5DE5\u5177\u56DE\u6267\u4E14\u5E26\u6709\u771F\u5B9E\u9644\u4EF6\u5F15\u7528\u8BB0\u4E3A\u5DF2\u4EA4\u4ED8\uFF1B\u7F3A\u9644\u4EF6\u4E0D\u7B97\u6210\u529F\u3002"]
      }
    });
  }
  const reviewSources = collectReviewSources(auto);
  if (reviewSources.length > 0) {
    items.push({
      id: "sources",
      status: "attention",
      text: "\u77E5\u8BC6\u6E90\u5F85\u590D\u6838",
      time: `${reviewSources.length} \u6761`,
      action: { kind: "expand" },
      details: {
        title: "\u77E5\u8BC6\u6E90\u5F85\u590D\u6838",
        statusText: `${reviewSources.length} \u6761\u5F85\u590D\u6838\u6216\u4E0D\u53EF\u7528`,
        description: ["\u6765\u6E90\u5931\u6548\u4E0D\u4F1A\u81EA\u52A8\u6062\u590D\uFF1B\u9700\u663E\u5F0F\u300C\u91CD\u65B0\u786E\u8BA4\u300D\u5E76\u7ECF Host \u5B9E\u65F6\u6838\u9A8C\u3002"]
      }
    });
  }
  if (state.traceError || state.traces.length > 0 || state.traceTotal > 0) {
    items.push({
      id: "legacy",
      status: state.traceError ? "failed" : "done",
      text: "\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55",
      time: state.traceError ? "\u8BFB\u53D6\u5931\u8D25" : `${state.traceTotal} \u6761`,
      action: { kind: "expand" },
      details: {
        title: "\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55",
        statusText: state.traceError ? "\u8BFB\u53D6\u5931\u8D25" : "\u53EA\u8BFB\u5386\u53F2\u5BA1\u8BA1",
        description: state.traceError ? [`\u8BFB\u53D6\u5931\u8D25\uFF1A${state.traceError}`] : ["\u6765\u81EA\u65E7\u5F15\u64CE\u5386\u53F2\u5BA1\u8BA1\u8BB0\u5F55\uFF0C\u4EC5\u4F5C\u5386\u53F2\u53C2\u8003\uFF1B\u5F53\u524D\u8F6E\u6B21\u771F\u5B9E\u8BC1\u636E\u4EE5\u300C\u8FD0\u884C\u300D\u4E3A\u51C6\u3002"]
      }
    });
  }
  return items;
}
function buildRecallActivityItems(state) {
  const latest = latestAutoTurn(state.auto?.turns);
  const items = latestTurnItems(state.auto);
  if (!latest || items.length === 0) return [];
  return items.map((item, index) => {
    const stage = item.stage;
    const stale = item.stale === true || item.needsReview === true;
    const status = stale ? "attention" : stage === "carried" ? "done" : stage === "assembled" ? "waiting" : "inactive";
    const kindLabel = AUTO_KIND_LABEL[item.kind] ?? "\u6761\u76EE";
    const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0;
    const stageFull = AUTO_STAGE_LABEL[stage] ?? stage ?? "\u5DF2\u68C0\u7D22";
    const statusText = [stageFull, item.referenced === true ? "\u56DE\u7B54\u5DF2\u5F15\u7528" : null, item.stale === true ? "\u6765\u6E90\u5DF2\u5931\u6548" : null, item.needsReview === true ? "\u5F85\u590D\u6838" : null].filter(Boolean).join(" \xB7 ");
    const description = [`${kindLabel} \xB7 ${chars} \u5B57\u7B26`];
    if (item.rel) description.push(item.rel);
    else if (item.id) description.push(item.id);
    if (item.reason) description.push(`\u539F\u56E0\uFF1A${AUTO_REASON_LABEL[item.reason] ?? item.reason}`);
    if (latest.recallOutcome) description.push(`\u672C\u8F6E\u53EC\u56DE\uFF1A${AUTO_OUTCOME_LABEL[latest.recallOutcome] ?? latest.recallOutcome}`);
    const title = item.title || item.rel || item.id || "\u672A\u547D\u540D\u6761\u76EE";
    return {
      id: `recall-${index}`,
      status,
      text: title,
      time: stageShortLabel(stage),
      action: { kind: "expand" },
      details: { title, statusText, description }
    };
  });
}
function buildRunActivityItems(state) {
  const turns = sortedAutoTurns(state.auto);
  return turns.map((turn, index) => {
    const counts = autoStageCounts(turn);
    const status = turnActivityStatus(turn);
    const statusLabel = turnStatusLabel(turn);
    const turnNo = typeof turn.turn === "number" || typeof turn.turn === "string" && turn.turn !== "" ? turn.turn : null;
    const text = turnNo !== null ? `\u7B2C ${turnNo} \u8F6E \xB7 ${statusLabel}` : `\u81EA\u52A8\u8BB0\u5FC6 \xB7 ${statusLabel}`;
    const stamp = autoTurnTimestamp(turn);
    const ms = parseTimestampMs(stamp);
    const time = ms ?? (stamp ? formatTime(stamp) : null);
    const outcome = turn.recallOutcome;
    const description = [
      `\u68C0\u7D22\u547D\u4E2D ${counts.retrieved} \xB7 \u5DF2\u7EC4\u88C5 ${counts.assembled} \xB7 \u5DF2\u5B9E\u9645\u643A\u5E26 ${counts.carried} \xB7 \u56DE\u7B54\u5F15\u7528 ${counts.referenced}`
    ];
    if (outcome) description.push(`\u53EC\u56DE\u7ED3\u679C\uFF1A${AUTO_OUTCOME_LABEL[outcome] ?? outcome}`);
    if (turn.completedReason) description.push(`\u7ED3\u675F\u539F\u56E0\uFF1A${AUTO_REASON_LABEL[turn.completedReason] ?? turn.completedReason}`);
    if (turn.aggregate?.state) description.push(`\u77E5\u8BC6\u5E93\u5F52\u96C6\uFF1A${AUTO_AGGREGATE_LABEL[turn.aggregate.state] ?? turn.aggregate.state}`);
    const title = turnNo !== null ? `\u7B2C ${turnNo} \u8F6E \xB7 \u539F\u751F\u81EA\u52A8\u8BB0\u5FC6` : "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6";
    return {
      id: String(turn.turnKey || `run-${index}`),
      status,
      text,
      time,
      action: { kind: "expand" },
      details: { title, statusText: statusLabel, description }
    };
  });
}

// src/client/memory/primitives.tsx
var import_dsh_client_ui_primitives8 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime9 = require("react/jsx-runtime");
function Badge({ tone = "neutral", children }) {
  const sharedTone = tone === "muted" ? "neutral" : tone;
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Chip2, { tone: sharedTone, className: tone === "muted" ? "nwm-badge--muted" : void 0, children });
}
function EmptyBlock({
  title,
  hint,
  action,
  icon
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
    EmptyState2,
    {
      icon: icon ?? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(import_dsh_client_ui_primitives8.IconDatabaseOutlineRegular, { size: 20 }),
      title,
      hint,
      action
    }
  );
}
function MemoryGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/primitives.tsx:39:5:svg", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "4", y: "3", width: "16", height: "18", rx: "3.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/primitives.tsx:40:7:rect" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M8.5 8h7M8.5 12h7M8.5 16h4.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/primitives.tsx:41:7:path" })
  ] });
}

// src/client/memory/auto-views.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function AutoReasonCode({ code }) {
  if (!code) return null;
  const known = Object.prototype.hasOwnProperty.call(AUTO_REASON_LABEL, code);
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
    known ? AUTO_REASON_LABEL[code] : code,
    known ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("code", { className: "nwm-auto-code", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:24:16:code", children: [
      " ",
      code
    ] }) : null
  ] });
}
function AutoTurnItems({ turn, emptyHint }) {
  const items = Array.isArray(turn?.items) ? turn.items.filter((item) => item && typeof item === "object") : [];
  if (items.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "nwm-auto-empty-line", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:31:34:p", children: emptyHint });
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("ul", { className: "nwm-auto-items", "data-nwm-auto-items": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:33:5:ul", children: items.map((item, index) => {
    const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
      "li",
      {
        className: "nwm-auto-item",
        "data-nwm-auto-item": item.kind ?? "unknown",
        "data-nwm-item-id": item.id ?? "",
        "data-nwm-item-stage": item.stage ?? "",
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:37:11:li",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "nwm-auto-item__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:44:13:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: AUTO_STAGE_TONE[item.stage] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "data-nwm-item-stage-label": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:46:17:span", children: AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? "\u2014" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nwm-auto-item__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:48:15:span", children: item.title || item.id || "\u672A\u547D\u540D\u6761\u76EE" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "nwm-auto-item__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:50:13:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:51:15:span", children: AUTO_KIND_LABEL[item.kind] ?? item.kind ?? "\u6761\u76EE" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { "data-nwm-item-chars": chars, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:52:15:span", children: [
              chars,
              " \u5B57\u7B26"
            ] }),
            item.stale === true ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: "warn", children: "\u6765\u6E90\u5DF2\u5931\u6548" }) : null,
            item.needsReview === true ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: "warn", children: "\u5F85\u590D\u6838" }) : null,
            item.referenced === true ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: "ok", children: "\u56DE\u7B54\u5DF2\u5F15\u7528" }) : null
          ] }),
          item.rel ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("code", { className: "nwm-auto-item__id", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:57:25:code", children: item.rel }) : null
        ]
      },
      `${item.kind ?? "item"}:${item.id ?? index}:${index}`
    );
  }) });
}
function AutoOutcomeNote({ turn }) {
  const outcome = turn?.recallOutcome;
  if (outcome === "paused") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--warn", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "paused", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:69:7:div", children: "\u672C\u8F6E\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF1A\u672A\u53EC\u56DE\u3001\u672A\u751F\u6210\u6458\u8BB0\u3001\u672A\u5F52\u96C6\u3002" });
  }
  if (outcome === "skipped") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "skipped", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:76:7:div", children: "\u672C\u8F6E\u5DF2\u8DF3\u8FC7\u81EA\u52A8\u8BB0\u5FC6\uFF1A\u672A\u7EB3\u5165\u5B50\u4EE3\u7406/\u56DE\u653E/\u672A\u8BA4\u9886\u7B49\u4E0D\u9002\u7528\u8F6E\u6B21\u3002" });
  }
  if (outcome === "disabled") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "disabled", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:83:7:div", children: "\u672C\u8F6E\u81EA\u52A8\u53EC\u56DE\u5DF2\u5173\u95ED\uFF08\u957F\u671F\u8BBE\u7F6E autoRecall=false\uFF09\u3002" });
  }
  if (outcome === "degraded") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--danger", role: "status", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "degraded", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:90:7:div", children: "\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u964D\u7EA7\uFF1A\u672A\u963B\u65AD\u6B63\u5E38\u5BF9\u8BDD\uFF0C\u672C\u8F6E\u6CA1\u6709\u643A\u5E26\u8BB0\u5FC6\uFF1B\u8BF7\u67E5\u770B\u7ED3\u675F\u539F\u56E0\u6216\u7A0D\u540E\u91CD\u8BD5\u4E0B\u4E00\u8F6E\u3002" });
  }
  if (outcome === "empty") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "empty", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:97:7:div", children: "\u672C\u8F6E\u68C0\u7D22\u65E0\u547D\u4E2D\uFF0C\u672A\u7EC4\u88C5\u4E5F\u672A\u643A\u5E26\u4EFB\u4F55\u6761\u76EE\u3002" });
  }
  return null;
}
function AutoAggregateLine({ aggregate, compact = true }) {
  if (!aggregate || typeof aggregate !== "object") {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nwm-auto-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:107:12:span", children: "\u5C1A\u65E0\u5F52\u96C6\u8BB0\u5F55" });
  }
  const state = String(aggregate.state ?? "not_requested");
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "nwm-auto-aggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:111:5:span", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: AUTO_AGGREGATE_TONE[state] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "data-nwm-aggregate-state": state, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:113:9:span", children: AUTO_AGGREGATE_LABEL[state] ?? state }) }),
    aggregate.reason ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "nwm-auto-muted", "data-nwm-aggregate-reason": aggregate.reason, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:116:9:span", children: [
      " ",
      "\u539F\u56E0\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(AutoReasonCode, { code: aggregate.reason })
    ] }) : null,
    !compact && aggregate.rel ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("code", { className: "nwm-auto-item__id", "data-nwm-aggregate-rel": aggregate.rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/auto-views.tsx:122:9:code", children: aggregate.rel }) : null
  ] });
}

// src/client/memory/activity-detail-views.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function AutoMemoryDetailView({ state, onRefresh }) {
  if (state.phase === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "auto-error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:38:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__error", "data-nwm-side-error": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:39:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:40:11:p", children: [
        "\u65E0\u6CD5\u8BFB\u53D6\u8BB0\u5FC6\u72B6\u6001\uFF1A",
        state.error
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-side-action": "refresh", onClick: () => onRefresh?.(), children: "\u91CD\u8BD5" })
    ] }) });
  }
  if (!state.auto) {
    const error = state.autoError;
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "auto-error", role: error ? "alert" : "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:51:7:div", children: error ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__error", "data-nwm-side-error": "auto", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:53:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:54:13:p", children: [
        "\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
        error
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-side-action": "refresh-auto", onClick: () => onRefresh?.(), children: "\u91CD\u8BD5" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:60:11:p", children: "\u6B63\u5728\u7B49\u5F85\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u2026" }) });
  }
  const auto = state.auto;
  const paused = auto.paused === true;
  const autoRecallOff = auto.settings?.autoRecall === false;
  const nativeOnline = auto.native === true && auto.nativeTurnInjection === true;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "native-chain", "data-nwm-native": nativeOnline ? "online" : "offline", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:70:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:71:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Badge, { tone: nativeOnline ? "ok" : "warn", children: [
        "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 ",
        nativeOnline ? "\u5728\u7EBF" : "\u672A\u751F\u6548"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Badge, { tone: autoRecallOff ? "muted" : "ok", children: [
        "\u81EA\u52A8\u53EC\u56DE \xB7 ",
        autoRecallOff ? "\u5173\u95ED" : "\u5F00\u542F"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Badge, { tone: auto.knowledgeAvailable === true ? "ok" : "warn", children: [
        "\u77E5\u8BC6\u5E93 \xB7 ",
        auto.knowledgeAvailable === true ? "\u53EF\u7528" : "\u4E0D\u53EF\u7528"
      ] }),
      paused ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: "warn", children: "\u672C\u6B21\u5DF2\u6682\u505C" }) : null
    ] }),
    state.autoError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__error", "data-nwm-side-error": "auto", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:78:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:79:11:p", children: [
        "\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
        state.autoError,
        "\uFF08\u5F53\u524D\u663E\u793A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u6570\u636E\uFF09"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-side-action": "refresh-auto", onClick: () => onRefresh?.(), children: "\u91CD\u8BD5" })
    ] }) : null,
    state.pauseError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "pause", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:86:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:87:11:p", children: [
      "\u6682\u505C\u5F00\u5173\u4FDD\u5B58\u5931\u8D25\uFF1A",
      state.pauseError
    ] }) }) : null,
    paused ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__warn", "data-nwm-side": "paused", role: "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:91:9:div", children: "\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF1A\u672C\u8F6E/\u4E0B\u4E00\u8F6E\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\uFF0C\u4E0D\u5220\u9664\u5386\u53F2\u3002" }) : null,
    !paused ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:96:9:p", children: "\u6682\u505C\u672C\u8F6E\u53CA\u4E0B\u4E00\u8F6E\uFF1A\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\uFF0C\u957F\u671F\u8BBE\u7F6E\u4E0D\u53D8\u3002" }) : null
  ] });
}
function NotesDetailView({ state }) {
  const notes = sortedAutoNotes(state.auto);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "notes", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:107:5:div", children: [
    notes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:109:9:p", children: "\u6682\u65E0\u89C4\u5219\u77ED\u6458\u8BB0\u3002\u4EC5\u6210\u529F\u5B8C\u6210\u7684\u7528\u6237\u8F6E\u4F1A\u5F02\u6B65\u751F\u6210\u76EE\u6807/\u7ED3\u679C/\u672A\u5B8C\u6210\u9879\uFF1B\u79C1\u6709\u77ED\u671F\u3001\u53EF\u8FC7\u671F\uFF0C\u4E0D\u5199\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { className: "nwm-side__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:111:9:ul", children: notes.slice(0, 5).map((note, index) => {
      const noteState = typeof note.state === "string" ? note.state : "active";
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
        "li",
        {
          "data-nwm-note-id": note.id ?? "",
          "data-nwm-note-state": noteState,
          "data-nwm-note-needs-review": note.needsReview === true ? "" : void 0,
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:115:15:li",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:121:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: AUTO_NOTE_STATE_TONE[noteState] ?? "warn", children: AUTO_NOTE_STATE_LABEL[noteState] ?? noteState }),
              note.needsReview === true && noteState !== "needsReview" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: "warn", children: "\u9700\u4EBA\u5DE5\u590D\u6838" }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:124:19:span", children: [
                formatTime(note.createdAt),
                " \xB7 \u6709\u6548\u81F3 ",
                formatTime(note.expiresAt)
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-auto-note__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:128:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-auto-note__key", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:129:19:span", children: "\u76EE\u6807" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-nwm-note-goal": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:130:19:span", children: note.goal || "\u2014" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-auto-note__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:132:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-auto-note__key", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:133:19:span", children: "\u7ED3\u679C" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-nwm-note-result": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:134:19:span", children: note.result || "\u2014" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-auto-note__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:136:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-auto-note__key", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:137:19:span", children: "\u672A\u5B8C\u6210" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-nwm-note-unfinished": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:138:19:span", children: Array.isArray(note.unfinished) && note.unfinished.length > 0 ? note.unfinished.join("\uFF1B") : "\u65E0" })
            ] }),
            Array.isArray(note.sources) && note.sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:143:19:div", children: [
              "\u6765\u6E90\uFF1A",
              note.sources.map((source) => source?.title || source?.rel || source?.id).filter(Boolean).slice(0, 4).join("\u3001"),
              note.sources.length > 4 ? ` \u7B49 ${note.sources.length} \u9879` : ""
            ] }) : null
          ]
        },
        note.id ?? index
      );
    }) }),
    notes.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:158:27:p", children: [
      "\u4EC5\u663E\u793A\u6700\u8FD1 5 \u6761\uFF0C\u5171 ",
      notes.length,
      " \u6761\u3002"
    ] }) : null
  ] });
}
function ReceiptsDetailView({ state }) {
  const receipts = sortedAutoReceipts(state.auto);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "receipts", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:166:5:div", children: [
    receipts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:168:9:p", children: "\u6682\u65E0\u7ED8\u56FE\u56DE\u6267\u3002\u4EC5\u4EE5\u6210\u529F\u5DE5\u5177\u56DE\u6267\u4E14\u5E26\u6709\u771F\u5B9E\u9644\u4EF6\u5F15\u7528\u8BB0\u4E3A\u5DF2\u4EA4\u4ED8\uFF1B\u5931\u8D25\u539F\u56E0\u53EF\u89C1\uFF0C\u7F3A\u9644\u4EF6\u4E0D\u7B97\u6210\u529F\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { className: "nwm-side__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:170:9:ul", children: receipts.slice(0, 5).map((receipt, index) => {
      const effective = receiptEffectiveStatus(receipt);
      const attachments = receiptAttachments(receipt);
      const failure = receiptFailureText(receipt);
      const names = attachments.map((attachment) => attachment?.name || attachment?.ref).filter(Boolean).slice(0, 3).map((name2) => truncate(String(name2), 60)).join("\u3001");
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
        "li",
        {
          "data-nwm-receipt-id": receipt.id ?? "",
          "data-nwm-receipt-status": effective,
          "data-nwm-receipt-raw-status": receipt.status ?? "",
          "data-nwm-receipt-tool": receipt.toolName ?? "",
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:182:15:li",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:189:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: effective === "delivered" ? "ok" : "danger", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-nwm-receipt-label": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:191:21:span", children: effective === "delivered" ? "\u5DF2\u4EA4\u4ED8" : "\u5931\u8D25" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-auto-item__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:193:19:span", children: receipt.toolName || "codex_image_generate" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:194:19:span", children: formatTime(receipt.createdAt) })
            ] }),
            effective === "delivered" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__footnote", "data-nwm-receipt-attachments": attachments.length, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:197:19:div", children: [
              "\u771F\u5B9E\u9644\u4EF6 ",
              attachments.length,
              " \u4E2A",
              names ? `\uFF1A${names}` : ""
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__reason", "data-nwm-receipt-failure": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:201:19:div", children: failure ?? "\u672A\u4EA4\u4ED8" })
          ]
        },
        receipt.id ?? index
      );
    }) }),
    receipts.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:210:30:p", children: [
      "\u4EC5\u663E\u793A\u6700\u8FD1 5 \u6761\uFF0C\u5171 ",
      receipts.length,
      " \u6761\u3002"
    ] }) : null
  ] });
}
function ScopeDetailView({ state }) {
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "scope", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:217:5:div", children: [
    state.bindingError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "binding", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:219:9:div", children: [
      "\u8BFB\u53D6\u4F1A\u8BDD\u7ED1\u5B9A\u5931\u8D25\uFF1A",
      state.bindingError
    ] }) : null,
    !state.bindingUnavailable && !state.bindingError ? state.binding ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:226:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:227:15:span", children: "\u8303\u56F4" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-nwm-binding-scope": "", "data-nwm-binding-rev": state.binding.revision, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:228:15:span", children: describeScope(state.binding.scope) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:232:13:div", children: [
        "\u7ED1\u5B9A rev ",
        state.binding.revision,
        " \xB7 \u66F4\u65B0 ",
        formatTime(state.binding.updatedAt),
        " \xB7 \u53EA\u8BFB"
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:237:11:div", children: "\u5C1A\u65E0\u7ED1\u5B9A\u8BB0\u5F55\uFF08\u901A\u7528\u8303\u56F4\uFF09" }) : null,
    state.bindingUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__warn", "data-nwm-side": "unbindable", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:241:9:div", children: "\u5F53\u524D\u4F1A\u8BDD ID \u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u65E0\u6CD5\u7ED1\u5B9A\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF\uFF08\u4E0D\u53EF\u7ED1\u5B9A\uFF09\u3002" }) : null
  ] });
}
function LegacyDetailView({ state }) {
  const latestTrace = state.traces.length > 0 ? state.traces[0] : null;
  const latestItems = latestTrace && Array.isArray(latestTrace.items) ? latestTrace.items : [];
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "legacy-trace", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:253:5:div", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__legacy-body", "data-nwm-side": "trace", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:254:7:div", children: [
    state.traceError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "trace", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:256:11:div", children: [
      "\u8BFB\u53D6\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u5931\u8D25\uFF1A",
      state.traceError
    ] }) : null,
    state.bindingUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:261:11:p", children: "\u4F1A\u8BDD ID \u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u672A\u67E5\u8BE2\u8BE5\u4F1A\u8BDD\u7684\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u3002" }) : null,
    !state.bindingUnavailable && !state.traceError ? latestTrace ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:266:15:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: OUTCOME_TONE[latestTrace.outcome] ?? "neutral", children: OUTCOME_LABEL[latestTrace.outcome] ?? latestTrace.outcome }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nwm-side__muted", "data-nwm-trace-time": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:270:17:span", children: formatTime(latestTrace.createdAt) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__stats", "data-nwm-trace-id": latestTrace.traceId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:274:15:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:275:17:span", children: [
          "\u5386\u53F2\u8BB0\u5F55\u63D0\u4F9B ",
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("b", { "data-nwm-provided-count": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:276:26:b", children: latestItems.length }),
          " \u6761"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:278:17:span", children: [
          "\u5171 ",
          state.traceTotal,
          " \u6761\u5386\u53F2\u8BB0\u5F55"
        ] })
      ] }),
      latestItems.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { className: "nwm-side__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:281:17:ul", children: latestItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:283:21:li", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "nwm-side__item-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:284:23:span", children: [
          item.title,
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:285:38:span", children: [
            "V",
            item.revision
          ] })
        ] }),
        Array.isArray(item.reasons) && item.reasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "nwm-side__reason", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:288:25:span", children: [
          "\u4F9D\u636E\uFF1A",
          item.reasons.join("\uFF1B")
        ] }) : null
      ] }, `${item.id}@${item.revision}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:294:17:p", children: "\u8BE5\u5386\u53F2\u8BB0\u5F55\u6CA1\u6709\u63D0\u4F9B\u7684\u6761\u76EE\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:296:15:p", children: "\u6765\u81EA\u65E7\u5F15\u64CE\u5386\u53F2\u5BA1\u8BA1\u8BB0\u5F55\uFF0C\u4EC5\u4F5C\u5386\u53F2\u53C2\u8003\uFF1B\u5F53\u524D\u8F6E\u6B21\u771F\u5B9E\u8BC1\u636E\u4EE5\u300C\u8FD0\u884C\u300D\u4E3A\u51C6\u3002" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__muted", "data-nwm-side": "trace-empty", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:299:13:p", children: "\u6682\u65E0\u8BE5\u4F1A\u8BDD\u7684\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u3002" }) : null
  ] }) });
}
function PendingDetailView({
  state,
  sessionId,
  openMain
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:319:5:div", children: [
    state.snapshotError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "pending", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:321:9:div", children: [
      "\u8BFB\u53D6\u5F85\u5BA1\u63D0\u6848\u5931\u8D25\uFF1A",
      state.snapshotError
    ] }) : null,
    state.pendingCount !== null ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:326:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:327:11:span", children: "\u5F85\u786E\u8BA4" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:328:11:span", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("b", { "data-nwm-pending-count": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:329:13:b", children: state.pendingCount }),
        " \u6761"
      ] })
    ] }) : null,
    openMain ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "nwm-side__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:334:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-side-action": "pending", onClick: () => openMain({ kind: "pending" }), children: "\u6253\u5F00\u5F85\u5BA1\u63D0\u6848" }) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:340:7:p", children: [
      "\u5F53\u524D\u4F1A\u8BDD ID\uFF1A",
      sessionId || "\u2014"
    ] })
  ] });
}
function RecallActivityContentView({ state, itemId }) {
  const latest = latestAutoTurn(state.auto?.turns);
  const items = latestTurnItems(state.auto);
  const index = itemId && itemId.startsWith("recall-") ? Number(itemId.slice("recall-".length)) : -1;
  const item = index >= 0 ? items[index] : void 0;
  if (!latest || !item) return null;
  const kindLabel = AUTO_KIND_LABEL[item.kind] ?? "\u6761\u76EE";
  const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0;
  const stageFull = AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? "\u5DF2\u68C0\u7D22";
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "recall-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:355:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:356:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:357:9:span", children: "\u6807\u9898" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:358:9:span", children: item.title || item.rel || item.id || "\u672A\u547D\u540D\u6761\u76EE" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:360:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:361:9:span", children: "\u7C7B\u578B" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:362:9:span", children: kindLabel })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:364:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:365:9:span", children: "\u9636\u6BB5" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:366:9:span", children: [
        stageFull,
        item.referenced === true ? " \xB7 \u56DE\u7B54\u5DF2\u5F15\u7528" : "",
        item.stale === true ? " \xB7 \u6765\u6E90\u5DF2\u5931\u6548" : "",
        item.needsReview === true ? " \xB7 \u5F85\u590D\u6838" : ""
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:373:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:374:9:span", children: "\u5927\u5C0F" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:375:9:span", children: [
        chars,
        " \u5B57\u7B26"
      ] })
    ] }),
    item.rel || item.id ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:378:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:379:11:span", children: "\u6765\u6E90" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:380:11:span", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("code", { className: "nwm-auto-code", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:381:13:code", children: item.rel || item.id }) })
    ] }) : null,
    item.reason ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:386:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:387:11:span", children: "\u539F\u56E0" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:388:11:span", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(AutoReasonCode, { code: item.reason }) })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-detail-views.tsx:393:7:p", children: latest.turn ? `\u6765\u81EA\u7B2C ${latest.turn} \u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 \xB7 ${formatTime(autoTurnTimestamp(latest))}` : `\u6765\u81EA\u6700\u65B0\u4E00\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 \xB7 ${formatTime(autoTurnTimestamp(latest))}` })
  ] });
}

// src/client/memory/setup-view.tsx
var import_react7 = require("react");
var import_jsx_runtime12 = require("react/jsx-runtime");
function SetupView({
  meta,
  busy = false,
  locked = false,
  error = null,
  onSave,
  onCancel
}) {
  const [value, setValue] = (0, import_react7.useState)(typeof meta?.dataRoot === "string" ? meta.dataRoot : "");
  const storeUnavailable = meta?.settingsStoreAvailable === false || Boolean(meta?.settingsStoreError);
  const rootErrorCode = typeof meta?.rootError === "string" ? meta.rootError : null;
  const disabled = busy || storeUnavailable || locked;
  const submit = () => {
    if (disabled) return;
    const next = value.trim();
    if (!next) return;
    onSave?.(next);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "nwm-setup", "data-nwm-setup": "", "data-nwm-root-locked": locked ? "" : void 0, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:38:5:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:39:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:40:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:41:11:h2", children: locked ? "\u8BB0\u5FC6\u6570\u636E\u6839\u7531 Host \u9501\u5B9A" : meta?.configured ? "\u66F4\u6539\u8BB0\u5FC6\u6570\u636E\u6839" : "\u8FDE\u63A5\u8BB0\u5FC6\u6570\u636E\u6839" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:44:11:p", children: locked ? "\u5F53\u524D\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u884C\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u9762\u677F\u53EA\u8BFB\u5C55\u793A\u6765\u6E90\u4E0E\u539F\u56E0\u3002" : "\u4FDD\u5B58\u540E\u7531 Host \u6821\u9A8C\u5E76\u5199\u5165\u63D2\u4EF6\u8BBE\u7F6E\uFF1B\u4E0D\u4F1A\u590D\u5236\u6216\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002" })
      ] }),
      onCancel ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onCancel, disabled: busy, children: "\u53D6\u6D88" }) : null
    ] }),
    locked ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "nwm-setup__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:59:11:p", children: "\u5F53\u524D\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u884C\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u63D2\u4EF6\u9762\u677F\u53EA\u8BFB\u5C55\u793A\u6765\u6E90\u4E0E\u539F\u56E0\uFF0C\u4E0D\u80FD\u5728\u8FD9\u91CC\u4FEE\u6539\uFF1B\u8BF7\u8C03\u6574\u542F\u52A8\u53C2\u6570\u6216\u73AF\u5883\u53D8\u91CF\u540E\u91CD\u542F\u5F53\u524D\u7A7A\u95F4 Host\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:62:11:dl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:63:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:64:15:dt", children: "\u6765\u6E90" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:65:15:dd", children: ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:67:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:68:15:dt", children: "\u72B6\u6001" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:69:15:dd", children: meta?.configured ? "\u5DF2\u8FDE\u63A5\uFF08\u53EA\u8BFB\u5C55\u793A\uFF09" : "\u672A\u8FDE\u63A5" })
        ] }),
        rootErrorCode && rootErrorCode !== "DATA_ROOT_UNCONFIGURED" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:72:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:73:17:dt", children: "\u539F\u56E0" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:74:17:dd", children: ROOT_ERROR_MESSAGE[rootErrorCode] ?? "\u6570\u636E\u6839\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u8BF7\u68C0\u67E5 Host \u914D\u7F6E\u3002" })
        ] }) : null
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "nwm-setup__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:81:11:p", children: [
        "\u586B\u5199\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84\u3002\u4FDD\u5B58\u540E\u7531 Host \u6821\u9A8C\u5E76\u6301\u4E45\u5316\u5230\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\uFF08",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:82:54:code", children: "no996-workbench-memory.json" }),
        "\uFF09\uFF0C\u968F\u540E\u91CD\u5EFA MyBrain \u4E0E No996 Memory Engine \u8FDE\u63A5\uFF1B\u4E0D\u4F1A\u590D\u5236\u6216\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002"
      ] }),
      storeUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-store-unavailable": "", children: [
        "Host \u672A\u63D0\u4F9B\u8BBE\u7F6E\u5B58\u50A8\u76EE\u5F55\uFF1A\u9700\u8981\u663E\u5F0F ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:87:35:code", children: "DSH_HOME" }),
        "\uFF08\u5199\u5165\u5176\u4E0B ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:87:62:code", children: "plugin-data/" }),
        "\uFF09\u6216 ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:87:90:code", children: "NO996_MEMORY_SETTINGS_DIR" }),
        "\u3002 \u5F53\u524D\u65E0\u6CD5\u4ECE\u754C\u9762\u6301\u4E45\u5316\u6570\u636E\u6839\uFF0C\u8BF7\u7531\u542F\u52A8\u5668\u6CE8\u5165\u73AF\u5883\u53D8\u91CF\u6216\u914D\u7F6E Host \u914D\u7F6E\u884C\u3002"
      ] }) : null,
      rootErrorCode && rootErrorCode !== "DATA_ROOT_UNCONFIGURED" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-root-error": rootErrorCode, children: [
        "\u5F53\u524D\u6570\u636E\u6839\u4E0D\u53EF\u7528\uFF1A",
        ROOT_ERROR_MESSAGE[rootErrorCode] ?? "\u6821\u9A8C\u672A\u901A\u8FC7\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
        "form",
        {
          className: "nwm-setup__form",
          onSubmit: (event) => {
            event.preventDefault();
            submit();
          },
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:96:11:form",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              Input3,
              {
                label: "\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84 *",
                "data-nwm-field": "data-root",
                value,
                onChange: (event) => setValue(event.target.value),
                placeholder: "\u4F8B\u5982 D:\\workbench\\space-data",
                spellCheck: false,
                autoComplete: "off",
                disabled
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "nwm-muted nwm-setup__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:113:13:p", children: "\u6821\u9A8C\u901A\u8FC7\u540E\u5199\u5165 Host \u8BBE\u7F6E\u5E76\u7ACB\u5373\u91CD\u65B0\u8FDE\u63A5\uFF1B\u76F8\u5BF9\u8DEF\u5F84\u3001\u78C1\u76D8\u6839\u3001HOME / DSH_HOME\u3001MyBrain\u3001workbench/memory-engine \u4E0E\u77E5\u8BC6\u5E93\u76EE\u5F55\u4F1A\u88AB\u62D2\u7EDD\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "nwm-form__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/setup-view.tsx:116:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              Button3,
              {
                type: "submit",
                variant: "primary",
                size: "md",
                "data-nwm-action": "save-config",
                disabled: disabled || value.trim().length === 0,
                loading: busy,
                children: busy ? "\u4FDD\u5B58\u5E76\u8FDE\u63A5\u4E2D\u2026" : "\u4FDD\u5B58\u5E76\u8FDE\u63A5"
              }
            ) })
          ]
        }
      )
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Banner2, { tone: "error", role: "alert", "data-nwm-config-error": "", children: error }) : null
  ] });
}

// src/client/memory/filters.ts
function sortDocumentsByUpdated(snapshot) {
  const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : [];
  list.sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
  return list;
}
function filterMemoryDocuments(documents, filters) {
  return documents.filter(
    (doc) => (filters.scopeFilter === "all" || doc.scope === filters.scopeFilter) && (filters.statusFilter === "all" || doc.status === filters.statusFilter) && matchesMemoryFilter(doc, filters.categoryFilter)
  );
}
function buildMemoryListItems(args) {
  const { hasQuery, searchResult, filteredDocuments, categoryFilter } = args;
  if (hasQuery) {
    const items = Array.isArray(searchResult?.items) ? searchResult.items : [];
    return items.filter((item) => item?.document && matchesMemoryFilter(item.document, categoryFilter)).map((item) => ({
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
}
function buildMemorySearchRequest(query, scopeFilter, statusFilter) {
  const filters = { status: statusFilter };
  if (scopeFilter !== "all") filters.scope = scopeFilter;
  return { query, mode: "current", limit: 50, filters };
}
function memoryFiltersActive(filters) {
  return filters.categoryFilter !== "all" || filters.scopeFilter !== "all" || filters.statusFilter !== "active";
}
function templateNameOf(templates, key) {
  return templates.find((item) => item.key === key)?.name ?? key;
}
function selectPendingProposals(snapshot) {
  const proposals = Array.isArray(snapshot?.proposals) ? snapshot.proposals : [];
  return proposals.filter((p) => p.status === "pending");
}
function selectReviewedProposals(snapshot) {
  const proposals = Array.isArray(snapshot?.proposals) ? snapshot.proposals : [];
  return proposals.filter((p) => p.status !== "pending").sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? "").localeCompare(String(a.reviewedAt ?? a.updatedAt ?? ""))).slice(0, 8);
}
function buildEditorCreateState(templates) {
  const fallback = templates.some((t) => t.key === "preference") ? "preference" : templates[0]?.key ?? "blank";
  return {
    mode: "create",
    type: fallback,
    title: "",
    body: "",
    scope: "personal",
    projectId: "",
    privacy: "internal",
    tags: "",
    revisionNote: ""
  };
}
function buildEditorEditState(doc) {
  return {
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
  };
}
function validateEditorState(editor) {
  if (!editor.title.trim()) return "\u8BF7\u586B\u5199\u6807\u9898\u3002";
  if (editor.scope === "project" && !editor.projectId.trim()) {
    return "\u9879\u76EE\u8303\u56F4\u5FC5\u987B\u586B\u5199\u9879\u76EE ID\uFF08projectId\uFF09\u3002";
  }
  return null;
}
function buildDocumentSavePayload(editor) {
  const title = editor.title.trim();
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
  return payload;
}
function describeDocumentSaveNotice(result, fallbackTitle) {
  const doc = result?.document;
  return result?.changed ? result?.created ? `\u5DF2\u65B0\u5EFA\u8BB0\u5FC6\u300C${doc?.title ?? fallbackTitle}\u300DV${doc?.revision ?? 1}` : `\u5DF2\u4FDD\u5B58\u300C${doc?.title ?? fallbackTitle}\u300D\u4E3A V${doc?.revision ?? "?"}` : "\u5185\u5BB9\u6CA1\u6709\u53D8\u5316\uFF0C\u672A\u751F\u6210\u65B0\u7248\u672C\u3002";
}
function buildProposalReviewBody(proposalId, decision, resolution) {
  const body = { proposalId, decision };
  if (resolution) body.resolution = resolution;
  return body;
}
function describeProposalReviewResult(proposalId, fallbackTitle, result) {
  if (result?.outcome === "conflict") {
    return {
      conflictId: proposalId,
      notice: "\u76EE\u6807\u8BB0\u5FC6\u5DF2\u6709\u65B0\u7248\u672C\uFF1A\u8BF7\u9009\u62E9\u201C\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09\u201D\u6216\u201C\u8986\u76D6\u5F53\u524D\u76EE\u6807\u201D\u3002"
    };
  }
  if (result?.outcome === "accepted") {
    return {
      conflictId: null,
      notice: `\u5DF2\u63A5\u53D7\u63D0\u6848\uFF0C\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6\u300C${result.document?.title ?? fallbackTitle ?? ""}\u300DV${result.document?.revision ?? "?"}\u3002`
    };
  }
  if (result?.outcome === "rejected") {
    return { conflictId: null, notice: "\u5DF2\u62D2\u7EDD\u8BE5\u63D0\u6848\uFF0C\u6B63\u5F0F\u8BB0\u5FC6\u672A\u88AB\u4FEE\u6539\u3002" };
  }
  return { conflictId: null, notice: "\u63D0\u6848\u5DF2\u5904\u7406\u3002" };
}

// src/client/transport.ts
var API_PREFIX = "/api/workbench-memory";
var api = createApiClient(API_PREFIX, {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5B98\u65B9 Host \u4ECD\u5728\u8FD0\u884C\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u8BB0\u5FC6\u6570\u636E\u6839\u3002",
  notFoundMessage: "\u8BB0\u5FC6\u63D2\u4EF6\u8DEF\u7531\u672A\u6302\u8F7D\uFF08404\uFF09\u3002"
});
function describeError(error) {
  return describeWorkbenchError(error);
}
var pendingIntent = null;
var intentListeners = /* @__PURE__ */ new Set();
function publishIntent(intent) {
  pendingIntent = intent;
  for (const listener of [...intentListeners]) {
    try {
      listener(intent);
    } catch {
    }
  }
}
function takePendingIntent() {
  const intent = pendingIntent;
  pendingIntent = null;
  return intent;
}
var autoSignalListeners = /* @__PURE__ */ new Set();
function publishAutoSignal(signal) {
  for (const listener of [...autoSignalListeners]) {
    try {
      listener(signal);
    } catch {
    }
  }
}
function subscribeAutoSignal(listener) {
  autoSignalListeners.add(listener);
  return () => {
    autoSignalListeners.delete(listener);
  };
}
async function fetchAutoOverview(sessionId) {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
  return api(`/auto/overview${query}`);
}
function isBindableSessionId(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
}

// src/client/memory/glyphs.tsx
var import_jsx_runtime13 = require("react/jsx-runtime");
function MemoryBrainGlyph({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false",
      "data-nwm-brain": "",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:4:5:svg",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:17:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:18:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M12 5v13", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:19:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M6 13a2.5 2.5 0 0 1 2.5-2.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:20:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M15.5 10.5A2.5 2.5 0 0 1 18 13", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:21:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M9 17a2 2 0 0 0 3-1.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:22:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M15 17a2 2 0 0 1-3-1.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:23:7:path" })
      ]
    }
  );
}
function MemoryGearGlyph({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false",
      "data-nwm-gear": "",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:30:5:svg",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("circle", { cx: "12", cy: "12", r: "3", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:43:7:circle" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("path", { d: "M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.95 19.35a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.58 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.95a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.58a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.05 4.65a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.42 9c.24.63.85 1.04 1.56 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/glyphs.tsx:44:7:path" })
      ]
    }
  );
}

// src/client/memory/panel-views.tsx
var import_react8 = require("react");
var import_jsx_runtime14 = require("react/jsx-runtime");
function AutoStageChain({ turn }) {
  const counts = autoStageCounts(turn);
  const steps = [
    { key: "retrieved", label: "\u68C0\u7D22\u547D\u4E2D" },
    { key: "assembled", label: "\u5DF2\u7EC4\u88C5" },
    { key: "carried", label: "\u5DF2\u5B9E\u9645\u643A\u5E26" },
    { key: "referenced", label: "\u56DE\u7B54\u5F15\u7528" }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
    "div",
    {
      className: "nwm-auto-chain",
      "data-nwm-auto-chain": "",
      role: "group",
      "aria-label": `\u672C\u8F6E\u9636\u6BB5\u8BC1\u636E\uFF1A\u68C0\u7D22\u547D\u4E2D ${counts.retrieved}\uFF0C\u5DF2\u7EC4\u88C5 ${counts.assembled}\uFF0C\u5DF2\u5B9E\u9645\u643A\u5E26 ${counts.carried}\uFF0C\u56DE\u7B54\u5F15\u7528 ${counts.referenced}`,
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:15:5:div",
      children: steps.map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_react8.Fragment, { children: [
        index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nwm-auto-chain__arrow", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:24:13:span", children: "\u2192" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: `nwm-auto-chain__step nwm-auto-chain__step--${step.key}`, "data-nwm-stage": step.key, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:28:11:span", children: [
          step.label,
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { "data-nwm-count": step.key, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:29:26:b", children: counts[step.key] })
        ] })
      ] }, step.key))
    }
  );
}
function ProposalDiff({ changes }) {
  if (changes.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "nwm-diff", "data-nwm-proposal-diff": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:40:5:div", children: changes.map((change) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-diff__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:42:9:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nwm-diff__field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:43:11:span", children: change.field }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-diff__cols", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:44:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:45:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nwm-diff__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:46:15:span", children: "\u65E7" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("pre", { className: "nwm-diff__before", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:47:15:pre", children: typeof change.before === "string" ? change.before : JSON.stringify(change.before, null, 2) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:49:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nwm-diff__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:50:15:span", children: "\u65B0" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("pre", { className: "nwm-diff__after", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:51:15:pre", children: typeof change.after === "string" ? change.after : JSON.stringify(change.after, null, 2) })
      ] })
    ] })
  ] }, change.field)) });
}
function AutoSettingsFormView({
  form,
  disabled,
  busy,
  onPatch,
  onSave,
  footerNote
}) {
  const controlsDisabled = disabled === true || busy === true;
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-form nwm-auto-form--user", "data-nwm-auto-form": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:77:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "autoRecall", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:78:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:79:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:80:11:b", children: "\u81EA\u52A8\u67E5\u627E\u76F8\u5173\u8BB0\u5FC6" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:81:11:small", children: "\u56DE\u7B54\u524D\uFF0CAI \u4F1A\u5728\u4F60\u5141\u8BB8\u7684\u8303\u56F4\u5185\u67E5\u627E\u76F8\u5173\u8BB0\u5FC6\u548C\u8D44\u6599\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Switch3,
        {
          checked: form.autoRecall,
          onChange: (next) => onPatch({ autoRecall: next }),
          label: "\u81EA\u52A8\u67E5\u627E\u76F8\u5173\u8BB0\u5FC6",
          disabled: controlsDisabled
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "shortNotes", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:90:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:91:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:92:11:b", children: "\u4E34\u65F6\u4FDD\u5B58\u5BF9\u8BDD\u6458\u8981" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:93:11:small", children: "\u5BF9\u8BDD\u5B8C\u6210\u540E\uFF0C\u6682\u5B58\u76EE\u6807\u3001\u7ED3\u679C\u548C\u5F85\u529E\u4E8B\u9879\u3002\u5230\u671F\u81EA\u52A8\u5931\u6548\uFF0C\u4E0D\u4F1A\u5199\u5165\u957F\u671F\u8BB0\u5FC6\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Switch3,
        {
          checked: form.shortNotes,
          onChange: (next) => onPatch({ shortNotes: next }),
          label: "\u4E34\u65F6\u4FDD\u5B58\u5BF9\u8BDD\u6458\u8981",
          disabled: controlsDisabled
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "autoAggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:102:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:103:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:104:11:b", children: "\u5141\u8BB8\u628A\u5BF9\u8BDD\u4E2D\u7684\u8D44\u6599\u52A0\u5165\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:105:11:small", children: "\u5F00\u542F\u540E\u628A\u5F85\u786E\u8BA4\u7684\u5BF9\u8BDD\u6458\u8981\u653E\u5165\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1\uFF0C\u4E0D\u590D\u5236\u5B8C\u6574\u5BF9\u8BDD\uFF1B\u4ECD\u9700\u5728\u5177\u4F53\u5BF9\u8BDD\u53F3\u4FA7\u680F\u5F00\u542F\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Switch3,
        {
          checked: form.autoAggregate,
          onChange: (next) => onPatch({ autoAggregate: next }),
          label: "\u5141\u8BB8\u628A\u5BF9\u8BDD\u4E2D\u7684\u8D44\u6599\u52A0\u5165\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1",
          disabled: controlsDisabled
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:114:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:115:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:116:11:b", children: "\u6458\u8981\u4FDD\u7559\u5929\u6570" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:117:11:small", children: "\u53EF\u8BBE\u7F6E 1 \u5230 365 \u5929\uFF0C\u5230\u671F\u540E\u4E0D\u518D\u4F7F\u7528\u8FD9\u4EFD\u6458\u8981\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Input3,
        {
          containerClassName: "nwm-auto-days",
          type: "number",
          min: 1,
          max: 365,
          step: 1,
          inputMode: "numeric",
          "data-nwm-auto-setting": "retentionDays",
          value: form.retentionDays,
          onChange: (event) => onPatch({ retentionDays: event.target.value }),
          disabled: controlsDisabled,
          "aria-label": "\u6458\u8981\u4FDD\u7559\u5929\u6570"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nwm-auto-form__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:133:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Button3,
        {
          variant: "primary",
          size: "md",
          "data-nwm-action": "save-auto-settings",
          onClick: onSave,
          disabled: controlsDisabled,
          loading: busy === true,
          children: busy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E"
        }
      ),
      footerNote ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/panel-views.tsx:144:23:span", children: footerNote }) : null
    ] })
  ] });
}

// src/client/memory/session-store.ts
var import_react9 = require("react");
var LOADING_MEMORY_SESSION_STATE = {
  meta: null,
  phase: "loading",
  error: null,
  auto: null,
  autoError: null,
  binding: null,
  bindingUnavailable: false,
  bindingError: null,
  traces: [],
  traceTotal: 0,
  traceError: null,
  pendingCount: null,
  snapshotError: null,
  pauseBusy: false,
  pauseError: null,
  aggregateBusy: false,
  aggregateError: null,
  restoreBusy: null,
  restoreError: null
};
var memorySessionEntries = /* @__PURE__ */ new Map();
function updateMemorySessionEntry(entry, patch) {
  if (!entry.alive) return;
  entry.state = { ...entry.state, ...patch };
  for (const listener of [...entry.listeners]) {
    try {
      listener();
    } catch {
    }
  }
}
function createMemorySessionEntry(sessionId) {
  return {
    sessionId,
    state: LOADING_MEMORY_SESSION_STATE,
    listeners: /* @__PURE__ */ new Set(),
    refs: 0,
    autoReq: 0,
    secondaryReq: 0,
    autoInFlight: false,
    secondaryInFlight: false,
    ticks: 0,
    alive: false,
    timer: null,
    offSignal: null
  };
}
async function loadMemorySessionAuto(entry) {
  if (!entry.alive) return;
  const req = ++entry.autoReq;
  const current = () => entry.alive && req === entry.autoReq;
  try {
    const info = await api("/meta");
    if (!current()) return;
    if (!info?.configured) {
      updateMemorySessionEntry(entry, { meta: info ?? null, error: null, auto: null, autoError: null, phase: "unconfigured" });
      return;
    }
    if (!entry.sessionId) {
      updateMemorySessionEntry(entry, { meta: info, error: null, auto: null, autoError: "\u7F3A\u5C11\u5F53\u524D\u4F1A\u8BDD ID\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u672C\u4F1A\u8BDD\u81EA\u52A8\u8BB0\u5FC6\u3002", phase: "ready" });
      return;
    }
    try {
      const overview = await fetchAutoOverview(entry.sessionId);
      if (!current()) return;
      updateMemorySessionEntry(entry, {
        meta: info,
        error: null,
        auto: overview ?? null,
        autoError: null,
        phase: overview?.configured === false ? "unconfigured" : "ready"
      });
    } catch (err) {
      if (!current()) return;
      updateMemorySessionEntry(entry, { meta: info, error: null, autoError: describeError(err), phase: "ready" });
    }
  } catch (err) {
    if (!current()) return;
    updateMemorySessionEntry(entry, { error: describeError(err), phase: "error" });
  }
}
async function loadMemorySessionSecondary(entry) {
  if (!entry.alive) return;
  const req = ++entry.secondaryReq;
  const current = () => entry.alive && req === entry.secondaryReq;
  const bindable = isBindableSessionId(entry.sessionId);
  const patch = { bindingUnavailable: !bindable };
  if (!bindable) {
    patch.binding = null;
    patch.bindingError = null;
    patch.traces = [];
    patch.traceTotal = 0;
    patch.traceError = null;
  }
  updateMemorySessionEntry(entry, patch);
  const tasks = [];
  tasks.push(
    api("/brain/snapshot", { method: "POST", body: {} }).then((snap) => {
      if (!current()) return;
      const proposals = Array.isArray(snap?.proposals) ? snap.proposals : [];
      updateMemorySessionEntry(entry, {
        pendingCount: proposals.filter((proposal) => proposal.status === "pending").length,
        snapshotError: null
      });
    }).catch((err) => {
      if (!current()) return;
      updateMemorySessionEntry(entry, { pendingCount: null, snapshotError: describeError(err) });
    })
  );
  if (bindable) {
    tasks.push(
      api("/engine/binding/get", { method: "POST", body: { conversationId: entry.sessionId } }).then((result) => {
        if (!current()) return;
        updateMemorySessionEntry(entry, { binding: result?.binding ?? null, bindingError: null });
      }).catch((err) => {
        if (!current()) return;
        updateMemorySessionEntry(entry, { binding: null, bindingError: describeError(err) });
      })
    );
    tasks.push(
      api("/engine/traces", { method: "POST", body: { conversationId: entry.sessionId, limit: 5 } }).then((result) => {
        if (!current()) return;
        updateMemorySessionEntry(entry, {
          traces: Array.isArray(result?.traces) ? result.traces : [],
          traceTotal: Number(result?.total ?? 0),
          traceError: null
        });
      }).catch((err) => {
        if (!current()) return;
        updateMemorySessionEntry(entry, { traces: [], traceTotal: 0, traceError: describeError(err) });
      })
    );
  }
  await Promise.all(tasks);
}
function runMemorySessionAuto(entry) {
  if (!entry.alive || entry.autoInFlight) return;
  entry.autoInFlight = true;
  void loadMemorySessionAuto(entry).finally(() => {
    entry.autoInFlight = false;
  });
}
function runMemorySessionSecondary(entry) {
  if (!entry.alive || entry.secondaryInFlight) return;
  entry.secondaryInFlight = true;
  void loadMemorySessionSecondary(entry).finally(() => {
    entry.secondaryInFlight = false;
  });
}
function startMemorySessionEntry(entry) {
  entry.alive = true;
  entry.ticks = 0;
  entry.offSignal = subscribeAutoSignal((signal) => {
    if (!entry.alive || signal.sessionId !== entry.sessionId) return;
    const auto = entry.state.auto;
    if (!auto) return;
    if (typeof signal.paused === "boolean" && typeof signal.aggregateEnabled === "boolean") {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused, aggregateEnabled: signal.aggregateEnabled } });
    } else if (typeof signal.paused === "boolean") {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused } });
    } else if (typeof signal.aggregateEnabled === "boolean") {
      updateMemorySessionEntry(entry, { auto: { ...auto, aggregateEnabled: signal.aggregateEnabled } });
    }
  });
  runMemorySessionAuto(entry);
  runMemorySessionSecondary(entry);
  entry.timer = setInterval(() => {
    if (!entry.alive) return;
    entry.ticks += 1;
    const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
    if (hidden && entry.ticks % 5 !== 0) return;
    runMemorySessionAuto(entry);
    if (!hidden && entry.ticks % 8 === 0) runMemorySessionSecondary(entry);
  }, 2e3);
}
function stopMemorySessionEntry(entry) {
  entry.alive = false;
  entry.autoReq += 1;
  entry.secondaryReq += 1;
  if (entry.timer !== null) {
    clearInterval(entry.timer);
    entry.timer = null;
  }
  entry.offSignal?.();
  entry.offSignal = null;
  entry.listeners.clear();
}
function disposeMemorySessionEntries() {
  for (const entry of memorySessionEntries.values()) stopMemorySessionEntry(entry);
  memorySessionEntries.clear();
}
function subscribeMemorySession(sessionId, listener) {
  if (!sessionId) return () => {
  };
  let entry = memorySessionEntries.get(sessionId);
  if (!entry) {
    entry = createMemorySessionEntry(sessionId);
    memorySessionEntries.set(sessionId, entry);
  }
  entry.refs += 1;
  entry.listeners.add(listener);
  if (!entry.alive) startMemorySessionEntry(entry);
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    const current = memorySessionEntries.get(sessionId);
    if (!current) return;
    current.listeners.delete(listener);
    current.refs = Math.max(0, current.refs - 1);
    if (current.refs <= 0) {
      stopMemorySessionEntry(current);
      memorySessionEntries.delete(sessionId);
    }
  };
}
function getMemorySessionState(sessionId) {
  if (!sessionId) return LOADING_MEMORY_SESSION_STATE;
  return memorySessionEntries.get(sessionId)?.state ?? LOADING_MEMORY_SESSION_STATE;
}
function useMemorySessionState(sessionId) {
  const key = typeof sessionId === "string" ? sessionId : "";
  const subscribe = (0, import_react9.useCallback)((listener) => key ? subscribeMemorySession(key, listener) : () => {
  }, [key]);
  const getSnapshot = (0, import_react9.useCallback)(() => key ? getMemorySessionState(key) : LOADING_MEMORY_SESSION_STATE, [key]);
  return (0, import_react9.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
}
async function pauseMemorySession(sessionId) {
  const key = typeof sessionId === "string" ? sessionId : "";
  const entry = key ? memorySessionEntries.get(key) : void 0;
  if (!entry || entry.state.pauseBusy || !entry.state.auto) return;
  const nextPaused = !(entry.state.auto.paused === true);
  updateMemorySessionEntry(entry, { pauseBusy: true, pauseError: null });
  try {
    const result = await api("/auto/pause", { method: "POST", body: { sessionId: key, paused: nextPaused } });
    if (!entry.alive) return;
    const serverPaused = typeof result?.paused === "boolean" ? result.paused : nextPaused;
    const auto = entry.state.auto;
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, paused: serverPaused } : auto });
    publishAutoSignal({ sessionId: key, paused: serverPaused });
    void loadMemorySessionAuto(entry);
  } catch (err) {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseError: describeError(err) });
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseBusy: false });
  }
}
async function setMemorySessionAggregate(sessionId, enabled) {
  const key = typeof sessionId === "string" ? sessionId : "";
  const entry = key ? memorySessionEntries.get(key) : void 0;
  if (!entry || entry.state.aggregateBusy || !entry.state.auto) return;
  const previous = entry.state.auto.aggregateEnabled === true;
  updateMemorySessionEntry(entry, {
    aggregateBusy: true,
    aggregateError: null,
    auto: { ...entry.state.auto, aggregateEnabled: enabled }
  });
  publishAutoSignal({ sessionId: key, aggregateEnabled: enabled });
  try {
    const result = await api("/auto/aggregate", { method: "POST", body: { sessionId: key, enabled } });
    if (!entry.alive) return;
    const serverEnabled = typeof result?.enabled === "boolean" ? result.enabled : enabled;
    const auto = entry.state.auto;
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, aggregateEnabled: serverEnabled } : auto });
    publishAutoSignal({ sessionId: key, aggregateEnabled: serverEnabled });
    void loadMemorySessionAuto(entry);
  } catch (err) {
    if (!entry.alive) return;
    const auto = entry.state.auto;
    updateMemorySessionEntry(entry, {
      auto: auto ? { ...auto, aggregateEnabled: previous } : auto,
      aggregateError: describeError(err)
    });
    publishAutoSignal({ sessionId: key, aggregateEnabled: previous });
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { aggregateBusy: false });
  }
}
async function restoreMemorySessionSource(sessionId, source, busyKey) {
  const key = typeof sessionId === "string" ? sessionId : "";
  const entry = key ? memorySessionEntries.get(key) : void 0;
  if (!entry || entry.state.restoreBusy !== null) return;
  const ref = String(source?.sourceKey ?? source?.id ?? source?.rel ?? "").trim();
  if (!ref) {
    updateMemorySessionEntry(entry, { restoreError: "\u91CD\u65B0\u786E\u8BA4\u5931\u8D25\uFF1A\u8BE5\u77E5\u8BC6\u6E90\u7F3A\u5C11\u53EF\u7528\u7684\u6765\u6E90\u5F15\u7528\u3002" });
    return;
  }
  updateMemorySessionEntry(entry, { restoreBusy: busyKey, restoreError: null });
  try {
    const result = await api("/auto/restore", { method: "POST", body: { ref } });
    if (!entry.alive) return;
    const title = source.title || source.rel || source.id || ref;
    if (result && result.restored === false) {
      updateMemorySessionEntry(entry, { restoreError: `\u91CD\u65B0\u786E\u8BA4\u300C${title}\u300D\u5931\u8D25\uFF1A\u6765\u6E90\u4ECD\u4E0D\u53EF\u7528\u6216\u7248\u672C\u5C1A\u672A\u786E\u8BA4\u3002` });
    } else {
      updateMemorySessionEntry(entry, { restoreError: null });
    }
    void loadMemorySessionAuto(entry);
  } catch (err) {
    if (entry.alive) {
      const title = source.title || source.rel || source.id || ref;
      updateMemorySessionEntry(entry, { restoreError: `\u91CD\u65B0\u786E\u8BA4\u300C${title}\u300D\u5931\u8D25\uFF1A${describeError(err)}` });
    }
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { restoreBusy: null });
  }
}
function refreshMemorySession(sessionId) {
  const key = typeof sessionId === "string" ? sessionId : "";
  const entry = key ? memorySessionEntries.get(key) : void 0;
  if (!entry) return;
  void loadMemorySessionAuto(entry);
  void loadMemorySessionSecondary(entry);
}
function memoryActivityObservable(activityId, sessionId, openMain) {
  let cachedState = null;
  let cached = [];
  const compute = () => {
    const state = getMemorySessionState(sessionId);
    if (state !== cachedState) {
      cachedState = state;
      if (activityId === "no996.memory.summary") cached = buildMemoryActivityItems(state, openMain);
      else if (activityId === "memory-recall") cached = buildRecallActivityItems(state);
      else cached = buildRunActivityItems(state);
    }
    return cached;
  };
  return {
    getSnapshot: compute,
    subscribe(listener) {
      return subscribeMemorySession(sessionId, () => {
        compute();
        listener();
      });
    }
  };
}

// src/client/memory/activity-views.tsx
var import_dsh_client_ui_primitives9 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime15 = require("react/jsx-runtime");
function MemoryAutoActions({ sessionId, itemId }) {
  const state = useMemorySessionState(sessionId);
  if (itemId === "pending") {
    if (state.phase === "ready" && !state.snapshotError && state.pendingCount !== null) {
      return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nwm-act-goto", "data-activity-action": "goto", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:21:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives9.IconRightUpOutlineRegular, { size: 14 }) });
    }
    return null;
  }
  if (itemId !== "auto") return null;
  const auto = state.auto;
  const paused = auto?.paused === true;
  const canToggle = state.phase === "ready" && !!auto;
  const busy = state.pauseBusy;
  const label = paused ? "\u6062\u590D\u672C\u8F6E" : "\u6682\u505C\u672C\u6B21";
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nwm-act-actions", "data-workbench-memory-summary": "", "data-nwm-side-state": state.phase, "data-nwm-paused": paused ? "true" : "false", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:35:5:span", children: canToggle ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-nwm-side": "pause", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:37:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives9.Tooltip, { label, side: "top", delayMs: 300, portal: true, maxWidth: 180, children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
    Pressable3,
    {
      className: "nwm-act-icon-btn",
      "data-nwm-side-action": "pause",
      "aria-pressed": paused,
      "aria-label": paused ? "\u8BB0\u5FC6\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF0C\u70B9\u51FB\u6062\u590D\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6" : "\u6682\u505C\u672C\u6B21\u81EA\u52A8\u8BB0\u5FC6\uFF08\u672C\u8F6E\u4E0E\u4E0B\u4E00\u8F6E\uFF09",
      disabled: busy,
      onClick: () => void pauseMemorySession(sessionId),
      children: paused ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives9.IconPlayOutlineRegular, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives9.IconPauseOutlineRegular, { size: 14 })
    }
  ) }) }) : null });
}
function AutoMemoryDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoMemoryDetailView, { state, onRefresh: () => refreshMemorySession(sessionId) });
}
function NotesDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(NotesDetailView, { state });
}
function ReceiptsDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ReceiptsDetailView, { state });
}
function AggregateDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  const auto = state.auto;
  const aggregateEnabled = auto?.aggregateEnabled === true;
  const latestTurn = latestAutoTurn(auto?.turns);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "aggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:77:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:78:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:79:9:span", children: "\u672C\u4F1A\u8BDD\u5F52\u96C6" }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-nwm-aggregate-enabled": aggregateEnabled ? "true" : "false", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:80:9:span", children: aggregateEnabled ? "\u5DF2\u5F00\u542F" : "\u672A\u5F00\u542F\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:84:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:85:9:span", children: "\u6700\u65B0\u4E00\u8F6E\u805A\u5408" }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:86:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoAggregateLine, { aggregate: latestTurn?.aggregate, compact: false }) })
    ] }),
    auto?.settings?.autoAggregate === false ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:91:9:p", children: "\u5168\u5C40\u201C\u5141\u8BB8\u5F52\u96C6\u201D\u9ED8\u8BA4\u5173\u95ED\uFF1B\u5373\u4F7F\u672C\u4F1A\u8BDD\u5F00\u542F\uFF0C\u4E5F\u9700\u5728\u300C\u8BB0\u5FC6 \u2192 \u53EC\u56DE\u8BB0\u5F55 \u2192 \u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u300D\u4E2D\u5141\u8BB8\u624D\u4F1A\u5199\u5165\u77E5\u8BC6\u5E93 03 \u6536\u96C6\u7BB1\u5F85\u786E\u8BA4\u5F15\u7528\u3002" }) : null,
    aggregateEnabled && auto?.knowledgeAvailable !== true ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side__warn", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:96:9:div", children: "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528\uFF1A\u672C\u8F6E\u4F1A\u8BB0\u4E3A\u4E0D\u53EF\u5F52\u96C6\u6216\u8DF3\u8FC7\uFF0C\u4E0D\u5077\u5077\u8865\u4F20\u6216\u5199\u5165\u6B63\u5F0F\u8D44\u6599\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__switch", "data-nwm-side-control": "aggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:100:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
        Switch3,
        {
          checked: aggregateEnabled,
          onChange: (next) => void setMemorySessionAggregate(sessionId, next),
          label: "\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u4EC5\u672C\u4F1A\u8BDD\uFF09",
          disabled: !auto || state.aggregateBusy || !sessionId
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:107:9:span", children: state.aggregateBusy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09" })
    ] }),
    state.aggregateError ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "aggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:110:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:111:11:p", children: [
      "\u4FDD\u5B58\u5F52\u96C6\u5F00\u5173\u5931\u8D25\uFF1A",
      state.aggregateError
    ] }) }) : null
  ] });
}
function SourcesDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  const reviewSources = collectReviewSources(state.auto);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "sources-review", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:122:5:div", children: [
    reviewSources.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "nwm-side__muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:124:9:p", children: "\u6682\u65E0\u5F85\u590D\u6838\u3001\u5DF2\u5931\u6548\u6216\u4E0D\u53EF\u7528\u7684\u77E5\u8BC6\u6E90\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("ul", { className: "nwm-side__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:126:9:ul", children: reviewSources.slice(0, 5).map((source, index) => {
      const busyKey = `${source.sourceKey ?? ""}|${source.id ?? ""}|${source.rel ?? ""}|${index}`;
      const restoreRef = String(source.sourceKey ?? source.id ?? source.rel ?? "").trim();
      const busy = state.restoreBusy === busyKey;
      return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
        "li",
        {
          "data-nwm-review-source": source.id ?? source.rel ?? "",
          "data-nwm-review-state": source.state ?? "",
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:132:15:li",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:137:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Badge, { tone: "warn", children: reviewSourceBadge(source) }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nwm-auto-item__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:139:19:span", children: source.title || source.rel || source.id })
            ] }),
            source.reason ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "nwm-side__reason", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:142:19:span", children: [
              "\u539F\u56E0\uFF1A",
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoReasonCode, { code: source.reason })
            ] }) : null,
            source.rel ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:146:31:span", children: source.rel }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side__restore-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:147:17:div", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              Button3,
              {
                variant: "secondary",
                size: "sm",
                "data-nwm-action": "restore-source",
                "data-nwm-restore-ref": restoreRef || void 0,
                "data-nwm-restore-busy": busy ? "" : void 0,
                "aria-label": `\u91CD\u65B0\u786E\u8BA4\u77E5\u8BC6\u6E90 ${source.title || source.rel || source.id || restoreRef}`,
                disabled: state.restoreBusy !== null || !restoreRef,
                onClick: () => void restoreMemorySessionSource(sessionId, source, busyKey),
                children: busy ? "\u91CD\u65B0\u786E\u8BA4\u4E2D\u2026" : "\u91CD\u65B0\u786E\u8BA4"
              }
            ) })
          ]
        },
        `${source.id ?? source.rel ?? index}:${index}`
      );
    }) }),
    reviewSources.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("p", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:167:9:p", children: [
      "\u4EC5\u663E\u793A\u524D 5 \u6761\uFF0C\u5171 ",
      reviewSources.length,
      " \u6761\u3002"
    ] }) : null,
    state.restoreError ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "restore", "data-nwm-restore-error": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:170:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:171:11:p", children: state.restoreError }) }) : null
  ] });
}
function ScopeDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ScopeDetailView, { state });
}
function LegacyDetail({ sessionId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(LegacyDetailView, { state });
}
function MemoryActivityContent({ sessionId, itemId, openMain }) {
  if (itemId === "auto") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoMemoryDetail, { sessionId });
  if (itemId === "aggregate") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AggregateDetail, { sessionId });
  if (itemId === "scope") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ScopeDetail, { sessionId });
  if (itemId === "notes") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(NotesDetail, { sessionId });
  if (itemId === "receipts") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ReceiptsDetail, { sessionId });
  if (itemId === "sources") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(SourcesDetail, { sessionId });
  if (itemId === "legacy") return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(LegacyDetail, { sessionId });
  if (itemId === "pending") {
    return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side nwm-act-detail wb-ui", "data-nwm-side": "pending", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:198:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(PendingDetail, { sessionId, openMain }) });
  }
  return null;
}
function PendingDetail({ sessionId, openMain }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(PendingDetailView, { state, sessionId, openMain });
}
function RecallActivityContent({ sessionId, itemId }) {
  const state = useMemorySessionState(sessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(RecallActivityContentView, { state, itemId });
}
function RunActivityContent({ sessionId, itemId, openMain }) {
  const state = useMemorySessionState(sessionId);
  const turns = sortedAutoTurns(state.auto);
  const turn = turns.find((candidate, index) => String(candidate.turnKey || `run-${index}`) === itemId);
  if (!turn) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    "div",
    {
      className: "nwm-side nwm-act-detail wb-ui",
      "data-nwm-side": "auto-turn",
      "data-nwm-turn-key": turn.turnKey ?? void 0,
      "data-nwm-auto-status": turn.status ?? void 0,
      "data-nwm-auto-outcome": turn.recallOutcome ?? void 0,
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:222:5:div",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:229:7:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Badge, { tone: AUTO_STATUS_TONE[turn.status] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { "data-nwm-turn-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:231:11:span", children: AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? "\u2014" }) }),
          turn.recallOutcome ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Badge, { tone: AUTO_OUTCOME_TONE[turn.recallOutcome] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { "data-nwm-turn-outcome": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:235:13:span", children: [
            "\u53EC\u56DE ",
            AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome
          ] }) }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nwm-side__muted", "data-nwm-turn-time": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:238:9:span", children: formatTime(autoTurnTimestamp(turn)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoStageChain, { turn }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoOutcomeNote, { turn }),
        turn.completedReason ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__reason", "data-nwm-reason": "completed", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:245:9:div", children: [
          "\u7ED3\u675F\u539F\u56E0\uFF1A",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoReasonCode, { code: turn.completedReason })
        ] }) : null,
        turn.paused === true && turn.recallOutcome !== "paused" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--warn", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:250:9:div", children: "\u672C\u8F6E\u56E0\u201C\u672C\u6B21\u4E0D\u7528\u201D\u800C\u6682\u505C\uFF0C\u672A\u53EC\u56DE\u3001\u672A\u8BB0\u77ED\u6458\u8BB0\u3001\u672A\u5F52\u96C6\u3002" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(AutoTurnItems, { turn, emptyHint: "\u672C\u8F6E\u6CA1\u6709\u6761\u76EE\u8FDB\u5165\u68C0\u7D22/\u7EC4\u88C5/\u643A\u5E26\u9636\u6BB5\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "nwm-side__footnote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:253:7:div", children: [
          "\u9636\u6BB5\u6309\u771F\u5B9E\u8BB0\u5F55\u5206\u522B\u8BA1\u6570\uFF1A\u5DF2\u7EC4\u88C5\u4E0D\u7B49\u4E8E\u5B9E\u9645\u643A\u5E26\uFF0C\u56DE\u7B54\u5F15\u7528\u53EA\u8BA1\u663E\u5F0F\u5F15\u7528\u3002",
          turn.turn ? ` \u8F6E\u6B21 ${turn.turn}\u3002` : ""
        ] }),
        openMain ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nwm-side__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/activity-views.tsx:258:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            "data-nwm-side-action": "provenance",
            onClick: () => openMain({
              kind: "provenance",
              conversationId: sessionId ?? null,
              traceId: turn.traceId ?? null,
              turnKey: turn.turnKey ?? null
            }),
            children: "\u67E5\u770B\u4F9D\u636E"
          }
        ) }) : null
      ]
    }
  );
}

// src/client/memory/input-toggle.tsx
var import_react10 = require("react");
var import_dsh_client_ui_primitives10 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime16 = require("react/jsx-runtime");
function MemoryInputToggle({ sessionId }) {
  const [meta, setMeta] = (0, import_react10.useState)(null);
  const [overview, setOverview] = (0, import_react10.useState)(null);
  const [loadError, setLoadError] = (0, import_react10.useState)(null);
  const [actionError, setActionError] = (0, import_react10.useState)(null);
  const [busy, setBusy] = (0, import_react10.useState)(false);
  const aliveRef = (0, import_react10.useRef)(true);
  const reqRef = (0, import_react10.useRef)(0);
  const sessionKey = typeof sessionId === "string" ? sessionId : "";
  (0, import_react10.useEffect)(() => {
    aliveRef.current = true;
    setMeta(null);
    setOverview(null);
    setLoadError(null);
    setActionError(null);
    setBusy(false);
    if (!sessionKey) {
      return () => {
        aliveRef.current = false;
        reqRef.current += 1;
      };
    }
    let ticks = 0;
    let inFlight = false;
    const refresh = async () => {
      const req = ++reqRef.current;
      try {
        const info = await api("/meta");
        if (!aliveRef.current || req !== reqRef.current) return;
        setMeta(info);
        if (!info.configured) {
          setOverview(null);
          setLoadError(null);
          return;
        }
        const auto = await fetchAutoOverview(sessionKey);
        if (!aliveRef.current || req !== reqRef.current) return;
        setOverview(auto ?? null);
        setLoadError(null);
      } catch (err) {
        if (aliveRef.current && req === reqRef.current) setLoadError(describeError(err));
      }
    };
    const run = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await refresh();
      } finally {
        inFlight = false;
      }
    };
    void run();
    const timer = setInterval(() => {
      ticks += 1;
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && ticks % 5 !== 0) return;
      void run();
    }, 2e3);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        ticks = 0;
        void run();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionKey) return;
      if (typeof signal.paused === "boolean") {
        setOverview((prev) => prev ? { ...prev, paused: signal.paused } : prev);
      }
    });
    return () => {
      aliveRef.current = false;
      reqRef.current += 1;
      clearInterval(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      offSignal();
    };
  }, [sessionKey]);
  const toggle = (0, import_react10.useCallback)(async () => {
    if (!overview || busy || !sessionKey) return;
    const nextPaused = !(overview.paused === true);
    setBusy(true);
    setActionError(null);
    try {
      const result = await api("/auto/pause", { method: "POST", body: { sessionId: sessionKey, paused: nextPaused } });
      if (!aliveRef.current) return;
      const serverPaused = typeof result?.paused === "boolean" ? result.paused : nextPaused;
      setOverview((prev) => prev ? { ...prev, paused: serverPaused } : prev);
      publishAutoSignal({ sessionId: sessionKey, paused: serverPaused });
      const req = ++reqRef.current;
      fetchAutoOverview(sessionKey).then((fresh) => {
        if (!aliveRef.current || req !== reqRef.current) return;
        if (fresh) setOverview(fresh);
      }).catch(() => {
      });
    } catch (err) {
      if (aliveRef.current) setActionError(describeError(err));
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [overview, busy, sessionKey]);
  if (!sessionKey) return null;
  const configured = meta?.configured === true;
  const knownUnconfigured = meta !== null && configured === false;
  const paused = overview?.paused === true;
  const autoRecallOff = overview?.settings?.autoRecall === false;
  const titleUnconfigured = "\u8BB0\u5FC6\u672A\u8FDE\u63A5\uFF1A\u8BF7\u5148\u5728\u300C\u8BB0\u5FC6\u300D\u9762\u677F\u914D\u7F6E\u6570\u636E\u6839\u540E\u518D\u4F7F\u7528\u81EA\u52A8\u8BB0\u5FC6\u5F00\u5173\u3002";
  if (knownUnconfigured) {
    const tooltipLabel2 = "\u8BB0\u5FC6\u672A\u8FDE\u63A5\uFF0C\u8BF7\u5148\u914D\u7F6E\u6570\u636E\u6839";
    return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives10.Tooltip, { label: tooltipLabel2, side: "top", delayMs: 250, portal: true, maxWidth: 240, children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nwm-input wb-ui", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/input-toggle.tsx:129:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
      Pressable3,
      {
        className: "nwm-input__toggle is-disabled is-unconfigured wb-ui",
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": "unconfigured",
        "data-nwm-connection": "disconnected",
        disabled: true,
        "aria-pressed": false,
        "aria-label": titleUnconfigured,
        children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(MemoryBrainGlyph, {})
      }
    ) }) });
  }
  if (loadError && !overview) {
    const unknownTitle = loadError ? `\u8BB0\u5FC6\u672A\u8FDE\u63A5 \xB7 \u72B6\u6001\u672A\u77E5\uFF1A${loadError}` : "\u8BB0\u5FC6\u672A\u8FDE\u63A5 \xB7 \u72B6\u6001\u672A\u77E5";
    return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives10.Tooltip, { label: "\u8BB0\u5FC6\u672A\u8FDE\u63A5 \xB7 \u72B6\u6001\u672A\u77E5", side: "top", delayMs: 250, portal: true, maxWidth: 240, children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nwm-input wb-ui", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/input-toggle.tsx:151:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
      Pressable3,
      {
        className: "nwm-input__toggle is-disabled is-error wb-ui",
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": "error",
        "data-nwm-connection": "disconnected",
        "data-nwm-toggle-error": loadError,
        disabled: true,
        "aria-pressed": false,
        "aria-label": unknownTitle,
        children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(MemoryBrainGlyph, {})
      }
    ) }) });
  }
  if (!overview || !configured) return null;
  const state = paused ? "paused" : autoRecallOff ? "disabled" : "enabled";
  const tooltipLabel = paused ? "\u8BB0\u5FC6\u5DF2\u6682\u505C \xB7 \u70B9\u51FB\u6062\u590D" : autoRecallOff ? "\u8BB0\u5FC6\u5DF2\u5F00\u542F \xB7 \u81EA\u52A8\u53EC\u56DE\u5173\u95ED" : actionError ? "\u8BB0\u5FC6\u5DF2\u5F00\u542F \xB7 \u4E0A\u6B21\u5207\u6362\u5931\u8D25" : "\u8BB0\u5FC6\u5DF2\u5F00\u542F \xB7 \u70B9\u51FB\u6682\u505C";
  const ariaLabel = paused ? "\u8BB0\u5FC6\u5DF2\u6682\u505C\uFF0C\u70B9\u51FB\u6062\u590D\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6" : autoRecallOff ? "\u8BB0\u5FC6\u5DF2\u5F00\u542F\uFF1A\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u5173\u95ED" : actionError ? `\u8BB0\u5FC6\u5DF2\u5F00\u542F\uFF1A\u70B9\u51FB\u6682\u505C\u672C\u6B21\u4E0E\u4E0B\u4E00\u8F6E\u81EA\u52A8\u8BB0\u5FC6\uFF08\u4E0A\u6B21\u5207\u6362\u5931\u8D25\uFF1A${actionError}\uFF09` : "\u8BB0\u5FC6\u5DF2\u5F00\u542F\uFF0C\u70B9\u51FB\u6682\u505C\u672C\u6B21\u4E0E\u4E0B\u4E00\u8F6E\u81EA\u52A8\u8BB0\u5FC6";
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives10.Tooltip, { label: tooltipLabel, side: "top", delayMs: 250, portal: true, maxWidth: 240, children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { className: "nwm-input wb-ui", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/input-toggle.tsx:190:7:span", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
      Pressable3,
      {
        className: `nwm-input__toggle ${paused ? "is-paused" : ""} ${autoRecallOff ? "is-off" : ""} ${busy ? "is-busy" : ""}`.replace(/\s+/g, " ").trim(),
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": state,
        "data-nwm-connection": "connected",
        "aria-pressed": paused,
        "aria-label": ariaLabel,
        "aria-busy": busy || void 0,
        disabled: busy || autoRecallOff,
        onClick: () => void toggle(),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(MemoryBrainGlyph, {}),
          busy ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nwm-sr", role: "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/input-toggle.tsx:204:19:span", children: "\u6B63\u5728\u5207\u6362\u81EA\u52A8\u8BB0\u5FC6" }) : null
        ]
      }
    ),
    actionError ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { className: "nwm-sr", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/input-toggle.tsx:207:11:span", children: [
      "\u81EA\u52A8\u8BB0\u5FC6\u5207\u6362\u5931\u8D25\uFF1A",
      actionError
    ] }) : null
  ] }) });
}

// src/client/memory/memories-view.tsx
var import_dsh_client_ui_primitives11 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime17 = require("react/jsx-runtime");
function MemoriesView({
  uiMode,
  query,
  setQuery,
  searching,
  categoryFilter,
  setCategoryFilter,
  scopeFilter,
  setScopeFilter,
  statusFilter,
  setStatusFilter,
  filtersActive,
  hasQuery,
  clearSearchAndFilters,
  clearFilters,
  searchError,
  searchResult,
  listItems,
  filteredDocuments,
  documents,
  isWide,
  showWorkspaceList,
  selectedDoc,
  selectDoc,
  startCreate,
  startEdit,
  openHistory,
  historyLoading,
  historyError,
  history,
  backToList,
  templateName
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-memories", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:53:17:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-toolbar nwm-toolbar", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:57:19:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
        SearchField3,
        {
          value: query,
          onChange: setQuery,
          placeholder: "\u641C\u7D22\u6807\u9898\u3001\u6B63\u6587\u3001\u6807\u7B7E\u6216\u5386\u53F2\u7248\u672C\u2026",
          ariaLabel: "\u641C\u7D22\u8BB0\u5FC6",
          inputData: { "data-nwm-field": "search" },
          className: "nwm-search",
          size: "md"
        }
      ),
      searching ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "wb-spinner nwm-search-spinner", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:67:34:span" }) : null,
      uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-filters nwm-filters", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:69:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Select,
          {
            label: "\u5206\u7C7B",
            value: categoryFilter,
            onChange: (value) => setCategoryFilter(value),
            ariaLabel: "\u6309\u5206\u7C7B\u7B5B\u9009",
            triggerData: { "data-nwm-field": "category" },
            options: [
              { value: "all", label: "\u5168\u90E8\u5206\u7C7B" },
              { value: "profile", label: "\u5173\u4E8E\u6211" },
              { value: "preference", label: "\u6211\u7684\u504F\u597D" },
              { value: "business", label: "\u6211\u7684\u4E1A\u52A1" },
              { value: "experience", label: "\u6211\u7684\u7ECF\u9A8C" },
              { value: "case", label: "\u4F18\u79C0\u6848\u4F8B" },
              { value: "uncategorized", label: "\u672A\u5206\u7C7B" }
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Select,
          {
            label: "\u8303\u56F4",
            value: scopeFilter,
            onChange: (value) => setScopeFilter(value),
            ariaLabel: "\u6309\u4F5C\u7528\u57DF\u7B5B\u9009",
            triggerData: { "data-nwm-field": "scope" },
            options: [
              { value: "all", label: "\u5168\u90E8\u8303\u56F4" },
              { value: "personal", label: "\u4E2A\u4EBA" },
              { value: "workspace", label: "\u5DE5\u4F5C\u533A" },
              { value: "project", label: "\u9879\u76EE" }
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Select,
          {
            label: "\u72B6\u6001",
            value: statusFilter,
            onChange: (value) => setStatusFilter(value),
            ariaLabel: "\u6309\u72B6\u6001\u7B5B\u9009",
            triggerData: { "data-nwm-field": "status" },
            options: [
              { value: "active", label: "\u751F\u6548\u4E2D" },
              { value: "archived", label: "\u5DF2\u5F52\u6863" },
              { value: "all", label: "\u5168\u90E8" }
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(InfoHelp2, { label: "\u4F5C\u7528\u57DF\u8BF4\u660E", className: "nwm-scope-help", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-help__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:112:27:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Chip2, { tone: "accent", children: "\u4E2A\u4EBA" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:114:29:span", children: SCOPE_HINT.personal })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-help__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:116:27:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Chip2, { tone: "ok", children: "\u5DE5\u4F5C\u533A" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:118:29:span", children: SCOPE_HINT.workspace })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-help__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:120:27:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Chip2, { children: "\u9879\u76EE" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:122:29:span", children: SCOPE_HINT.project })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:124:27:p", children: "\u4F1A\u8BDD\u7EA7\u7ED1\u5B9A\u89C1\u300C\u81EA\u52A8\u8BB0\u5FC6\u300D\u4E2D\u7684\u7ED1\u5B9A\u67E5\u8BE2\u4E0E trace \u8303\u56F4\u3002" })
        ] }),
        filtersActive || hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Pressable3, { className: "wb-link nwm-reset", onClick: clearSearchAndFilters, children: "\u91CD\u7F6E" }) : null
      ] }) : hasQuery || categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "wb-filters nwm-filters", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:133:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Pressable3, { className: "wb-link nwm-reset", onClick: clearSearchAndFilters, children: "\u91CD\u7F6E" }) }) : null
    ] }),
    searchError ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Banner2, { tone: "error", role: "alert", children: [
      "\u641C\u7D22\u5931\u8D25\uFF1A",
      searchError
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "wb-list-head nwm-list__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:147:19:div", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "wb-list-head__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:148:21:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "wb-count", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:149:23:span", children: hasQuery ? searching ? "\u641C\u7D22\u4E2D\u2026" : `\u641C\u7D22\u201C${query.trim()}\u201D \xB7 ${categoryFilter === "all" ? searchResult?.total ?? listItems.length : listItems.length} \u6761` : `\u5171 ${filteredDocuments.length} \u6761` }),
      categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-filter-chip", "data-nwm-category-chip": categoryFilter, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:157:25:span", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Chip2, { tone: "accent", children: [
        memoryCategoryLabel(categoryFilter),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          Pressable3,
          {
            className: "nwm-chip-clear",
            onClick: () => setCategoryFilter("all"),
            "data-nwm-clear-category": "",
            "aria-label": "\u6E05\u9664\u5206\u7C7B\u7B5B\u9009",
            children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconCloseOutlineRegular, { size: 12 })
          }
        )
      ] }) }) : null,
      uiMode === "developer" && scopeFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Chip2, { children: [
        SCOPE_LABEL[scopeFilter] ?? scopeFilter,
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Pressable3, { className: "nwm-chip-clear", onClick: () => setScopeFilter("all"), "aria-label": "\u6E05\u9664\u8303\u56F4\u7B5B\u9009", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconCloseOutlineRegular, { size: 12 }) })
      ] }) : null,
      uiMode === "developer" && statusFilter !== "active" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Chip2, { children: [
        statusFilter === "archived" ? "\u5DF2\u5F52\u6863" : "\u5168\u90E8\u72B6\u6001",
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Pressable3, { className: "nwm-chip-clear", onClick: () => setStatusFilter("active"), "aria-label": "\u6E05\u9664\u72B6\u6001\u7B5B\u9009", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconCloseOutlineRegular, { size: 12 }) })
      ] }) : null,
      uiMode === "developer" && hasQuery && searchResult ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-list-mode", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:188:25:span", children: [
        "\u670D\u52A1\u7AEF\u641C\u7D22 \xB7 ",
        searchResult.mode === "history" ? "\u542B\u5386\u53F2" : "\u5F53\u524D\u7248\u672C"
      ] }) : null
    ] }) }),
    listItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "nwm-workspace nwm-workspace--empty", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:194:21:div", children: searching && hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "nwm-empty-stage", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:196:25:div", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(SkeletonRows2, { rows: 4, label: "\u6B63\u5728\u641C\u7D22\u8BB0\u5FC6\u2026" }) }) : hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconSearchOutlineRegular, { size: 20 }),
        title: "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5FC6",
        hint: categoryFilter !== "all" ? `\u5F53\u524D\u5206\u7C7B\u300C${memoryCategoryLabel(categoryFilter)}\u300D\u5185\u6CA1\u6709\u5339\u914D\uFF1B\u53EF\u4EE5\u6E05\u9664\u5206\u7C7B\u9650\u5B9A\u6216\u6362\u5173\u952E\u8BCD\u3002` : "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u9664\u8303\u56F4/\u72B6\u6001\u7B5B\u9009\u540E\u518D\u8BD5\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button3, { variant: "secondary", size: "sm", onClick: clearSearchAndFilters, children: "\u6E05\u9664\u641C\u7D22\u4E0E\u7B5B\u9009" })
      }
    ) : documents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconDatabaseOutlineRegular, { size: 20 }),
        title: "\u5F53\u524D\u6570\u636E\u6839\u8FD8\u6CA1\u6709\u8BB0\u5FC6\u6761\u76EE",
        hint: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u4F1A\u901A\u8FC7\u73B0\u6709 MyBrain \u5199\u5165\u670D\u52A1\u4FDD\u5B58\u4E3A\u6B63\u5F0F\u7248\u672C\u3002",
        action: uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button3, { variant: "primary", size: "md", onClick: startCreate, icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconPlusOutlineRegular, { size: 16 }), children: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6" }) : void 0
      }
    ) : categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconDatabaseOutlineRegular, { size: 20 }),
        title: `\u300C${memoryCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u4E0B\u6CA1\u6709\u6761\u76EE`,
        hint: "\u672A\u5206\u7C7B\u6216\u81EA\u5B9A\u4E49\u6A21\u677F\u7684\u8BB0\u5FC6\u53EF\u4EE5\u5728\u300C\u5168\u90E8\u5206\u7C7B\u300D\u627E\u56DE\uFF0C\u4E5F\u53EF\u4EE5\u5207\u6362\u5206\u7C7B\u6216\u72B6\u6001\u7B5B\u9009\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button3, { variant: "primary", size: "md", onClick: () => setCategoryFilter("all"), children: "\u67E5\u770B\u5168\u90E8\u6761\u76EE" })
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconDatabaseOutlineRegular, { size: 20 }),
        title: "\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u6761\u76EE",
        hint: "\u53EF\u4EE5\u5207\u6362\u8303\u56F4\u6216\u72B6\u6001\u7B5B\u9009\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Button3, { variant: "primary", size: "md", onClick: clearFilters, children: "\u6E05\u9664\u7B5B\u9009" })
      }
    ) }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: `nwm-workspace${isWide ? "" : " nwm-workspace--narrow"}${showWorkspaceList ? "" : " nwm-workspace--detail-only"}`, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:252:21:div", children: [
      showWorkspaceList ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("section", { className: "nwm-list", "aria-label": "\u8BB0\u5FC6\u5217\u8868", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:254:25:section", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "nwm-list__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:255:27:ul", children: listItems.map(({ doc, snippet, matchedIn }) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:257:31:li", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
        Pressable3,
        {
          className: `nwm-row ${selectedDoc?.id === doc.id ? "is-active" : ""}`.trim(),
          onClick: () => selectDoc(doc.id),
          "data-doc-id": doc.id,
          "aria-current": selectedDoc?.id === doc.id ? "true" : void 0,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-row__top", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:264:35:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-row__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:265:37:span", children: doc.title }),
              uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-row__rev", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:266:63:span", children: [
                "V",
                doc.revision
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-row__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:268:35:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: doc.scope === "workspace" ? "ok" : doc.scope === "project" ? "neutral" : "accent", children: SCOPE_LABEL[doc.scope] ?? doc.scope }),
              uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "muted", children: templateName(doc.type) }) : null,
              doc.privacy === "private" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "warn", children: "\u79C1\u5BC6" }) : null,
              doc.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "warn", children: "\u5DF2\u5F52\u6863" }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-row__snippet", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:276:35:span", children: snippet || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-row__foot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:277:35:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:278:37:span", children: formatTime(doc.updatedAt) }),
              uiMode === "developer" && Array.isArray(matchedIn) && matchedIn.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-row__match", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:280:39:span", children: [
                "\u547D\u4E2D\uFF1A",
                matchedIn.join(" / ")
              ] }) : null
            ] })
          ]
        }
      ) }, doc.id)) }) }) : null,
      selectedDoc ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("section", { className: "nwm-detail", "aria-label": "\u8BB0\u5FC6\u8BE6\u60C5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:291:25:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-detail__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:292:27:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-detail__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:293:29:div", children: [
            !isWide ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
              IconButton3,
              {
                label: "\u8FD4\u56DE\u5217\u8868",
                icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconChevronLeftOutlineRegular, { size: 18 }),
                onClick: backToList,
                "data-nwm-secondary-back": "",
                className: "nwm-detail__back"
              }
            ) : null,
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:303:31:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "nwm-eyebrow", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:304:33:p", children: uiMode === "developer" ? `\u8BB0\u5FC6\u8BE6\u60C5 \xB7 ${selectedDoc.id}` : "\u8BB0\u5FC6\u8BE6\u60C5" }),
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h2", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:305:33:h2", children: selectedDoc.title })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-detail__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:308:29:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
              Button3,
              {
                variant: "secondary",
                size: "sm",
                onClick: () => startEdit(selectedDoc),
                icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconEditOutlineRegular, { size: 15 }),
                children: "\u7F16\u8F91 / \u6539\u8303\u56F4"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
              Button3,
              {
                variant: "secondary",
                size: "sm",
                onClick: () => void openHistory(selectedDoc.id),
                disabled: historyLoading,
                icon: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives11.IconClockOutlineRegular, { size: 15 }),
                children: historyLoading ? "\u8BFB\u53D6\u5386\u53F2\u2026" : "\u7248\u672C\u5386\u53F2"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-detail__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:329:27:div", children: [
          uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Badge, { tone: "accent", children: [
            "V",
            selectedDoc.revision
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Badge, { tone: selectedDoc.scope === "workspace" ? "ok" : selectedDoc.scope === "project" ? "neutral" : "accent", children: [
            SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope,
            selectedDoc.scope === "project" && selectedDoc.projectId ? ` \xB7 ${selectedDoc.projectId}` : ""
          ] }),
          uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "muted", children: templateName(selectedDoc.type) }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: selectedDoc.privacy === "private" ? "warn" : "muted", children: PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: selectedDoc.status === "active" ? "ok" : "warn", children: DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status }),
          uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "muted", children: AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority }) : null
        ] }),
        uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("dl", { className: "nwm-kv", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:344:29:dl", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:345:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:346:33:dt", children: "\u66F4\u65B0\u65F6\u95F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:347:33:dd", children: formatTime(selectedDoc.updatedAt) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:349:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:350:33:dt", children: "\u6765\u6E90\u5F52\u5C5E" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:351:33:dd", children: ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:353:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:354:33:dt", children: "\u6709\u6548\u671F" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:355:33:dd", children: [
              formatTime(selectedDoc.validFrom),
              " \u2192 ",
              selectedDoc.validTo ? formatTime(selectedDoc.validTo) : "\u957F\u671F"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:359:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:360:33:dt", children: "\u6A21\u677F" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:361:33:dd", children: [
              selectedDoc.templateKey,
              " v",
              selectedDoc.templateVersion
            ] })
          ] }),
          Object.keys(selectedDoc.bindings ?? {}).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:366:33:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:367:35:dt", children: "\u7ED1\u5B9A" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:368:35:dd", children: Object.entries(selectedDoc.bindings).map(([key, value]) => `${key}=${value}`).join(" \xB7 ") })
          ] }) : null,
          Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:376:33:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:377:35:dt", children: "\u6807\u7B7E" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:378:35:dd", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-tags", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:379:37:span", children: selectedDoc.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-tag", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:381:41:span", children: [
              "#",
              tag
            ] }, tag)) }) })
          ] }) : null
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("dl", { className: "nwm-kv", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:391:29:dl", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:392:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:393:33:dt", children: "\u66F4\u65B0\u65F6\u95F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:394:33:dd", children: formatTime(selectedDoc.updatedAt) })
          ] }),
          Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:397:33:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:398:35:dt", children: "\u6807\u7B7E" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:399:35:dd", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-tags", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:400:37:span", children: selectedDoc.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-tag", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:402:41:span", children: [
              "#",
              tag
            ] }, tag)) }) })
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("article", { className: "nwm-body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:413:27:article", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:414:29:h3", children: "\u6B63\u6587" }),
          selectedDoc.body ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("pre", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:415:49:pre", children: selectedDoc.body }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:415:81:p", children: "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-sources", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:418:27:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:419:29:h3", children: "\u4F9D\u636E\u4E0E\u6765\u6E90" }),
          Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:421:31:ul", children: selectedDoc.sources.map((source, index) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:423:35:li", children: [
            uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(Badge, { tone: "muted", children: source.kind }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:425:37:span", children: source.text || "\uFF08\u672A\u9644\u539F\u8BDD\uFF09" })
          ] }, index)) }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:430:31:p", children: "\u8FD9\u6761\u8BB0\u5FC6\u6CA1\u6709\u9644\u5E26\u6765\u6E90\u539F\u8BDD\u3002" }),
          uiMode === "developer" && selectedDoc.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("p", { className: "nwm-status__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:433:31:p", children: [
            "\u672C\u7248\u8BF4\u660E\uFF1A",
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:434:38:span", children: selectedDoc.revisionNote })
          ] }) : null
        ] }),
        historyError ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(Banner2, { tone: "error", role: "alert", children: [
          "\u8BFB\u53D6\u5386\u53F2\u5931\u8D25\uFF1A",
          historyError
        ] }) : null,
        history && history.id === selectedDoc.id ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-history", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:445:29:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "nwm-history__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:446:31:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:447:33:h3", children: "\u7248\u672C\u5386\u53F2" }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:448:33:span", children: [
              "\u5171 ",
              history.revisions?.length ?? 0,
              " \u4E2A\u7248\u672C \xB7 \u5F53\u524D V",
              history.currentRevision
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ol", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:452:31:ol", children: [...history.revisions ?? []].reverse().map((entry) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:454:35:li", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("details", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:455:37:details", children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:456:39:summary", children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nwm-history__rev", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:457:41:span", children: [
                "V",
                entry.meta?.revision ?? entry.document?.revision
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-history__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:458:41:span", children: entry.meta?.title ?? entry.document?.title }),
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:459:41:span", children: formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt) }),
              uiMode === "developer" && entry.meta?.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "nwm-history__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:460:97:span", children: entry.meta.revisionNote }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("pre", { className: "nwm-history__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/memories-view.tsx:462:39:pre", children: entry.document?.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
          ] }) }, entry.meta?.revision ?? entry.document?.revision)) })
        ] }) : null
      ] }) : null
    ] })
  ] });
}

// src/client/memory/proposals-view.tsx
var import_jsx_runtime18 = require("react/jsx-runtime");
function ProposalsView({ uiMode, reviewError, pendingProposals, reviewedProposals, reviewBusy, conflictId, reviewProposal }) {
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposals", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:22:17:div", children: [
    reviewError ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Banner2, { tone: "error", role: "alert", children: [
      "\u5904\u7406\u63D0\u6848\u5931\u8D25\uFF1A",
      reviewError
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("section", { className: "nwm-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:28:19:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:29:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:30:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:31:25:h2", children: uiMode === "developer" ? "\u5F85\u786E\u8BA4\u63D0\u6848" : "AI \u5EFA\u8BAE\u8BB0\u4F4F\u7684\u5185\u5BB9" }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:32:25:p", children: uiMode === "developer" ? "\u63D0\u6848\u53EA\u80FD\u7531\u672C\u4EBA\u63A5\u53D7\u6216\u62D2\u7EDD\uFF1B\u63A5\u53D7\u540E\u624D\u901A\u8FC7\u65E2\u6709\u5199\u5165\u670D\u52A1\u751F\u6210\u6216\u66F4\u65B0\u6B63\u5F0F\u8BB0\u5FC6\u7248\u672C\u3002" : "\u4F60\u786E\u8BA4\u540E\uFF0CAI \u624D\u4F1A\u4FDD\u5B58\u6216\u66F4\u65B0\u8FD9\u6761\u8BB0\u5FC6\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Badge, { tone: pendingProposals.length > 0 ? "warn" : "muted", children: [
          pendingProposals.length,
          " \u6761\u5F85\u786E\u8BA4"
        ] })
      ] }),
      pendingProposals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        EmptyBlock,
        {
          title: uiMode === "developer" ? "\u6CA1\u6709\u5F85\u786E\u8BA4\u7684\u63D0\u6848" : "\u6682\u65F6\u6CA1\u6709\u9700\u8981\u786E\u8BA4\u7684\u5185\u5BB9",
          hint: uiMode === "developer" ? "\u73B0\u6709\u6355\u83B7 / \u590D\u76D8\u89C4\u5219\u5728\u5BF9\u8BDD\u6216\u624B\u52A8 review \u540E\u53EA\u4F1A\u751F\u6210 pending \u63D0\u6848\uFF1B\u672C\u9762\u677F\u4E0D\u5236\u9020\u5047\u5019\u9009\u3002" : "\u65B0\u7684\u5EFA\u8BAE\u51FA\u73B0\u540E\uFF0C\u4F1A\u5728\u8FD9\u91CC\u7B49\u4F60\u786E\u8BA4\u3002"
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ul", { className: "nwm-proposal-list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:50:23:ul", children: pendingProposals.map((proposal) => {
        const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`);
        const proposed = proposal.proposed ?? {};
        const changes = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : [];
        const isUpdate = Boolean(proposal.targetId);
        const whyText = typeof proposal.rationale === "string" && proposal.rationale.trim() || typeof proposal.sourceText === "string" && proposal.sourceText.trim() || `\u8FD9\u6761\u5EFA\u8BAE\u6765\u81EA${proposal.sourceKind === "manual" ? "\u624B\u52A8\u8BB0\u5F55" : proposal.sourceKind === "document" ? "\u8D44\u6599\u8BB0\u5F55" : "\u5BF9\u8BDD\u8BB0\u5F55"}\uFF0C\u786E\u8BA4\u524D\u4E0D\u4F1A\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6\u3002`;
        return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "li",
          {
            className: `nwm-proposal ${uiMode === "user" ? "nwm-proposal--user" : ""}`.trim(),
            "data-proposal-id": proposal.id,
            "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:61:29:li",
            children: [
              uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:68:35:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:69:37:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "nwm-eyebrow", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:70:39:p", children: [
                      "\u63D0\u6848 ",
                      proposal.id
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:71:39:h3", children: proposed.title || "\uFF08\u65E0\u6807\u9898\uFF09" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-detail__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:73:37:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Badge, { tone: "warn", children: PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Badge, { tone: "neutral", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Badge, { tone: "muted", children: [
                      "\u6765\u6E90\uFF1A",
                      proposal.sourceKind
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:79:35:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:80:37:span", children: [
                    "\u521B\u5EFA ",
                    formatTime(proposal.createdAt)
                  ] }),
                  proposal.targetId ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:82:39:span", children: [
                    "\u76EE\u6807 ",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:83:44:code", children: proposal.targetId }),
                    "\uFF08base V",
                    proposal.baseRevision ?? "\u2014",
                    "\uFF09"
                  ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:86:39:span", children: "\u65B0\u5EFA\u6761\u76EE" }),
                  proposed.scope ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:89:39:span", children: [
                    "\u4F5C\u7528\u57DF ",
                    SCOPE_LABEL[proposed.scope] ?? proposed.scope,
                    proposed.scope === "project" && proposed.projectId ? ` \xB7 ${proposed.projectId}` : ""
                  ] }) : null,
                  proposed.privacy ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:94:57:span", children: [
                    "\u9690\u79C1 ",
                    PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy
                  ] }) : null
                ] }),
                proposal.rationale ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "nwm-proposal__rationale", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:96:57:p", children: proposal.rationale }) : null,
                proposal.sourceText ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("blockquote", { className: "nwm-quote", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:98:37:blockquote", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:99:39:span", children: "\u6765\u6E90\u539F\u8BDD" }),
                  proposal.sourceText
                ] }) : null,
                changes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ProposalDiff, { changes }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:106:37:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:107:39:span", children: "\u63D0\u8BAE\u6B63\u6587" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("pre", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:108:39:pre", children: proposed.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
                ] })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:114:35:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:115:37:h3", children: proposed.title || "\uFF08\u65E0\u6807\u9898\uFF09" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Badge, { tone: "warn", children: isUpdate ? "\u66F4\u65B0" : "\u65B0\u5EFA" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "nwm-proposal__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:118:35:div", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("pre", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:119:37:pre", children: proposed.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:121:35:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:122:37:span", children: [
                    "\u521B\u5EFA ",
                    formatDayTime(proposal.createdAt)
                  ] }),
                  proposed.scope ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:124:39:span", children: [
                    "\u9002\u7528\u8303\u56F4 ",
                    SCOPE_LABEL[proposed.scope] ?? proposed.scope
                  ] }) : null,
                  proposed.privacy ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:128:57:span", children: [
                    "\u9690\u79C1 ",
                    PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy
                  ] }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("details", { className: "nwm-proposal__why", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:130:35:details", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:131:37:summary", children: "\u4E3A\u4EC0\u4E48\u5EFA\u8BAE\u8BB0\u4F4F\u8FD9\u6761\uFF1F" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nwm-proposal__why-body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:132:37:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:133:39:p", children: whyText }),
                    isUpdate && changes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ProposalDiff, { changes }) : null
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "nwm-proposal__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:139:31:div", children: conflictId === proposal.id ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:142:37:span", children: "\u76EE\u6807\u5DF2\u6709\u65B0\u7248\u672C\uFF0C\u8BF7\u9009\u62E9\u5904\u7406\u65B9\u5F0F\uFF1A" }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                  Button3,
                  {
                    variant: "primary",
                    size: "md",
                    "data-nwm-action": "keep-both",
                    onClick: () => void reviewProposal(proposal, "accept", "keep_both"),
                    disabled: busy,
                    children: uiMode === "developer" ? "\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09" : "\u4FDD\u7559\u4E24\u8005"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                  Button3,
                  {
                    variant: "secondary",
                    size: "md",
                    "data-nwm-action": "overwrite",
                    onClick: () => void reviewProposal(proposal, "accept", "overwrite"),
                    disabled: busy,
                    children: uiMode === "developer" ? "\u8986\u76D6\u5F53\u524D\u76EE\u6807" : "\u8986\u76D6\u76EE\u6807"
                  }
                )
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                  Button3,
                  {
                    variant: "primary",
                    size: "md",
                    "data-nwm-action": "accept",
                    onClick: () => void reviewProposal(proposal, "accept"),
                    disabled: busy,
                    children: busy ? "\u5904\u7406\u4E2D\u2026" : uiMode === "developer" ? "\u63A5\u53D7\u5E76\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6" : "\u786E\u8BA4\u8BB0\u4F4F"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                  Button3,
                  {
                    variant: "secondary",
                    size: "md",
                    "data-nwm-action": "reject",
                    onClick: () => void reviewProposal(proposal, "reject"),
                    disabled: busy,
                    children: uiMode === "developer" ? "\u62D2\u7EDD" : "\u4E0D\u4FDD\u5B58"
                  }
                )
              ] }) })
            ]
          },
          proposal.id
        );
      }) })
    ] }),
    uiMode === "developer" && reviewedProposals.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("section", { className: "nwm-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:193:21:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:194:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:195:25:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:196:27:h2", children: "\u6700\u8FD1\u5DF2\u5904\u7406" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:197:27:p", children: "\u53EA\u8BFB\u56DE\u6267\uFF0C\u6765\u81EA MyBrain \u63D0\u6848\u8BB0\u5F55\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ul", { className: "nwm-reviewed", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:200:23:ul", children: reviewedProposals.map((proposal) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:202:27:li", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Badge, { tone: proposal.status === "accepted" ? "ok" : "muted", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nwm-reviewed__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:206:29:span", children: proposal.proposed?.title ?? proposal.id }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/proposals-view.tsx:207:29:span", children: [
          PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind,
          " \xB7 \u5BA1\u6838\u4E8E ",
          formatTime(proposal.reviewedAt),
          proposal.status === "accepted" && proposal.acceptedRevision ? ` \xB7 \u2192 V${proposal.acceptedRevision}` : ""
        ] })
      ] }, proposal.id)) })
    ] }) : null
  ] });
}

// src/client/memory/developer-traces-view.tsx
var import_dsh_client_ui_primitives12 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime19 = require("react/jsx-runtime");
function DeveloperTracesView({
  intentTurnKey,
  intentTraceId,
  loadAutoOverview,
  autoLoading,
  autoOverview,
  autoNativeOnline,
  autoPaused,
  autoSettings,
  settingsForm,
  autoKnowledgeAvailable,
  autoError,
  autoTurns,
  autoForm,
  autoSaveBusy,
  editAutoForm,
  saveAutoSettings,
  autoSaveError,
  autoNotice,
  bindingConvId,
  setBindingConvId,
  lookupBinding,
  bindingLoading,
  bindingError,
  bindingResult,
  loadTraces,
  traceLoading,
  traceError,
  traceData
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-traces", "data-nwm-auto-traces": "developer", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:50:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "nwm-section nwm-auto-panel", "data-workbench-memory-auto": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:51:19:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:52:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:53:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:54:25:h2", children: "\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:55:25:p", children: "\u6765\u81EA\u5F53\u524D\u7A7A\u95F4\u7684\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\uFF08\u6700\u8FD1\u6700\u591A 10 \u8F6E\uFF09\u3002\u9636\u6BB5\u5206\u522B\u8BA1\u6570\uFF1A\u68C0\u7D22\u547D\u4E2D \u2192 \u5DF2\u7EC4\u88C5 \u2192 \u5DF2\u5B9E\u9645\u643A\u5E26 \u2192 \u56DE\u7B54\u5F15\u7528\uFF1B\u53EA\u6709\u5F15\u64CE\u5728\u5B9E\u9645\u8BF7\u6C42\u4E2D\u89C2\u5BDF\u5230\u672C\u8F6E\u6807\u8BB0\u624D\u5347\u4E3A\u201C\u5DF2\u5B9E\u9645\u643A\u5E26\u201D\uFF0C\u7EC4\u88C5\u4E0D\u7B49\u4E8E\u6A21\u578B\u5DF2\u6536\u5230\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            "data-nwm-action": "refresh-auto",
            onClick: () => void loadAutoOverview(true),
            disabled: autoLoading,
            icon: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_dsh_client_ui_primitives12.IconRefreshOutlineRegular, { size: 15 }),
            children: autoLoading ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0\u81EA\u52A8\u8BB0\u5FC6"
          }
        )
      ] }),
      autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-policy", "data-nwm-auto-policy": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:71:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-policy__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:72:25:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: autoNativeOnline ? "ok" : "warn", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { "data-nwm-native-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:74:29:span", children: autoNativeOnline ? "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u5728\u7EBF" : "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u672A\u751F\u6548" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: autoPaused ? "warn" : "ok", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { "data-nwm-paused-state": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:77:29:span", children: autoPaused ? "\u5F53\u524D\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09" : "\u539F\u751F\u94FE\u8DEF\u8FD0\u884C\u4E2D" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: autoSettings?.autoRecall === false ? "muted" : "ok", children: [
            "\u81EA\u52A8\u53EC\u56DE\u8BBE\u7F6E\uFF1A",
            autoSettings?.autoRecall === false ? "\u5173\u95ED" : "\u5F00\u542F"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: autoSettings?.shortNotes === false ? "muted" : "ok", children: [
            "\u77ED\u89C4\u5219\u6458\u8BB0\uFF1A",
            autoSettings?.shortNotes === false ? "\u5173\u95ED" : "\u5F00\u542F"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: settingsForm.autoPropose ? "ok" : "muted", children: [
            "\u81EA\u52A8\u751F\u6210\u5EFA\u8BAE\uFF1A",
            settingsForm.autoPropose ? "\u5F00\u542F" : "\u5173\u95ED"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: autoSettings?.autoAggregate === true ? "accent" : "muted", children: [
            "\u5168\u5C40\u5141\u8BB8\u5F52\u96C6\uFF1A",
            autoSettings?.autoAggregate === true ? "\u5F00\u542F" : "\u5173\u95ED\uFF08\u9ED8\u8BA4\uFF09"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: autoKnowledgeAvailable ? "ok" : "muted", children: [
            "\u77E5\u8BC6\u5E93\uFF1A",
            autoKnowledgeAvailable ? "\u53EF\u7528" : "\u4E0D\u53EF\u7528"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "nwm-auto-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:95:25:p", children: [
          "\u77ED\u6458\u8BB0\u9ED8\u8BA4\u4FDD\u7559 ",
          autoSettings?.retentionDays ?? "\u2014",
          " \u5929 \xB7 \u9884\u7B97 ",
          autoSettings?.contextBudget ?? "\u2014",
          " \u5B57\u7B26 / \u6700\u591A",
          " ",
          autoSettings?.maxRecallItems ?? "\u2014",
          " \u6761 \xB7 \u8BBE\u7F6E rev ",
          autoSettings?.revision ?? "\u2014"
        ] })
      ] }) : null,
      autoError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
        Banner2,
        {
          tone: "error",
          role: "alert",
          "data-nwm-auto-error": "",
          action: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void loadAutoOverview(true), children: "\u91CD\u8BD5" }),
          children: [
            "\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
            autoError,
            autoOverview ? "\uFF08\u4E0B\u65B9\u4E3A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u6570\u636E\uFF09" : ""
          ]
        }
      ) : null,
      autoLoading && !autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted", role: "status", "data-nwm-auto-loading": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:117:23:p", children: "\u6B63\u5728\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u2026" }) : null,
      !autoError && autoOverview && autoTurns.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { "data-nwm-auto-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:122:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        EmptyBlock,
        {
          title: "\u8FD8\u6CA1\u6709\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u8F6E\u6B21",
          hint: "\u5728\u5B98\u65B9\u5BF9\u8BDD\u53D1\u9001\u4E00\u6761\u6D88\u606F\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u8BE5\u8F6E\u7684\u771F\u5B9E\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u4E0E\u9636\u6BB5\u8BC1\u636E\uFF1B\u82E5\u4E00\u76F4\u4E3A\u7A7A\uFF0C\u8BF7\u68C0\u67E5\u539F\u751F\u94FE\u8DEF\u72B6\u6001\u4E0E\u81EA\u52A8\u53EC\u56DE\u8BBE\u7F6E\u3002"
        }
      ) }) : null,
      autoTurns.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "nwm-muted nwm-trace-total", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:131:25:p", children: [
          "\u6700\u8FD1 ",
          autoTurns.length,
          " \u8F6E\uFF08\u6700\u65B0\u5728\u524D\uFF09"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "nwm-auto-turn-list", "data-nwm-auto-turns": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:132:25:ul", children: autoTurns.map((turn, index) => {
          const target = intentTurnKey !== null && intentTurnKey === turn.turnKey;
          return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
            "li",
            {
              className: `nwm-auto-turn ${target ? "is-intent-target" : ""}`.trim(),
              "data-auto-turn-key": turn.turnKey ?? "",
              "data-nwm-auto-status": turn.status ?? "",
              "data-nwm-auto-outcome": turn.recallOutcome ?? "",
              "data-intent-target": target ? "" : void 0,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:136:31:li",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-turn__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:144:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-detail__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:145:35:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: AUTO_STATUS_TONE[turn.status] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { "data-nwm-turn-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:147:39:span", children: AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? "\u2014" }) }),
                    turn.recallOutcome ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: AUTO_OUTCOME_TONE[turn.recallOutcome] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { "data-nwm-turn-outcome": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:151:41:span", children: [
                      "\u53EC\u56DE ",
                      AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome
                    ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: "\u5C1A\u65E0\u53EC\u56DE\u7ED3\u679C" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: formatTime(autoTurnTimestamp(turn)) }),
                    turn.paused === true ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "warn", children: "\u672C\u6B21\u6682\u505C" }) : null,
                    turn.isSubagent === true ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: "\u5B50\u4EE3\u7406" }) : null,
                    turn.isReplay === true ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: "\u56DE\u653E" }) : null,
                    turn.admitted === false && turn.paused !== true ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: "\u672A\u7EB3\u5165" }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-turn__ids", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:162:35:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:163:37:span", children: [
                      "\u8F6E\u6B21 ",
                      turn.turn ?? "\u2014"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:164:37:code", children: turn.turnKey ?? "\u2014" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AutoStageChain, { turn }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AutoOutcomeNote, { turn }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("dl", { className: "nwm-kv nwm-kv--compact nwm-auto-turn__facts", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:169:33:dl", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:170:35:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:171:37:dt", children: "\u8BA4\u9886\u65F6\u95F4" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:172:37:dd", children: formatTime(turn.claimedAt ?? turn.createdAt) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:174:35:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:175:37:dt", children: "\u5DF2\u7EC4\u88C5\u65F6\u95F4" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:176:37:dd", children: formatTime(turn.assembledAt) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:178:35:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:179:37:dt", children: "\u5B9E\u9645\u643A\u5E26\u8BC1\u636E" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:180:37:dd", children: formatTime(turn.carriedAt) })
                  ] }),
                  turn.completedReason ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:183:37:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:184:39:dt", children: "\u7ED3\u675F\u539F\u56E0" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-nwm-reason": "completed", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:185:39:dd", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AutoReasonCode, { code: turn.completedReason }) })
                  ] }) : null,
                  turn.noteId ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:191:37:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:192:39:dt", children: "\u77ED\u6458\u8BB0" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:193:39:dd", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:194:41:code", children: turn.noteId }) })
                  ] }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AutoTurnItems, { turn, emptyHint: "\u672C\u8F6E\u6CA1\u6709\u6761\u76EE\u8FDB\u5165\u68C0\u7D22/\u7EC4\u88C5/\u643A\u5E26\u9636\u6BB5\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-turn__aggregate", "data-nwm-turn-aggregate": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:200:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "nwm-auto-turn__aggregate-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:201:35:span", children: "\u5F52\u96C6\u72B6\u6001" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(AutoAggregateLine, { aggregate: turn.aggregate, compact: false })
                ] })
              ]
            },
            turn.turnKey ?? index
          );
        }) })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "nwm-section", "data-workbench-memory-auto-settings": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:212:19:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:213:21:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:214:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:215:25:h2", children: "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:216:25:p", children: "\u4FDD\u5B58\u540E\u5199\u5165\u5F53\u524D\u7A7A\u95F4\u5F15\u64CE\u72B6\u6001\u5E76\u7ACB\u5373\u5237\u65B0\uFF1B\u66F4\u6539\u53EA\u5F71\u54CD\u540E\u7EED\u8F6E\u6B21\uFF0C\u5DF2\u53D1\u9001\u8BF7\u6C42\u4E0D\u80FD\u8FFD\u6EAF\u64A4\u9500\u3002\u81EA\u52A8\u53EC\u56DE\u4E0E\u77ED\u89C4\u5219\u6458\u8BB0\u9ED8\u8BA4\u5F00\u542F\uFF0C\u5141\u8BB8\u5F52\u96C6\u9ED8\u8BA4\u5173\u95ED\u4E14\u4ECD\u9700\u6309\u4F1A\u8BDD\u5F00\u542F\u3002" })
      ] }) }),
      autoError && !autoForm ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-unavailable": "", children: [
        "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u8BFB\u53D6\u5931\u8D25\uFF1A",
        autoError,
        "\u3002\u6062\u590D\u8FDE\u63A5\u540E\u624D\u80FD\u4FEE\u6539\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-form", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:226:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "autoRecall", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:227:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:228:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:229:27:b", children: "\u81EA\u52A8\u53EC\u56DE" }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:230:27:small", children: "\u539F\u751F\u6BCF\u8F6E\u5728\u6388\u6743\u3001\u4F1A\u8BDD\u7ED1\u5B9A\u3001\u65F6\u6548\u4E0E\u9884\u7B97\u5185\u68C0\u7D22\u5E76\u88C5\u914D\u8BB0\u5FC6\u4E0A\u4E0B\u6587\uFF1B\u5173\u95ED\u540E\u4E0D\u53EC\u56DE\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Switch3,
            {
              checked: settingsForm.autoRecall,
              onChange: (next) => editAutoForm({ autoRecall: next }),
              label: "\u81EA\u52A8\u53EC\u56DE",
              disabled: !autoForm || autoSaveBusy
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "shortNotes", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:239:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:240:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:241:27:b", children: "\u77ED\u89C4\u5219\u6458\u8BB0" }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:242:27:small", children: "\u4EC5\u6210\u529F\u5B8C\u6210\u7684\u7528\u6237\u8F6E\u5F02\u6B65\u8BB0\u5F55\u76EE\u6807\u3001\u7ED3\u679C\u3001\u672A\u5B8C\u6210\u9879\u4E0E\u6765\u6E90\uFF1B\u79C1\u6709\u77ED\u671F\u4FDD\u5B58\u3001\u53EF\u8FC7\u671F\uFF0C\u4E0D\u8FDB\u5165 MyBrain \u6B63\u5F0F\u5E93\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Switch3,
            {
              checked: settingsForm.shortNotes,
              onChange: (next) => editAutoForm({ shortNotes: next }),
              label: "\u77ED\u89C4\u5219\u6458\u8BB0",
              disabled: !autoForm || autoSaveBusy
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "autoPropose", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:251:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:252:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:253:27:b", children: "\u81EA\u52A8\u751F\u6210\u8BB0\u5FC6\u5EFA\u8BAE" }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:254:27:small", children: "\u4EC5\u63A7\u5236\u89C4\u5219\u7248\u81EA\u52A8\u5019\u9009\u63D0\u6848\uFF1B\u5173\u95ED\u540E\u4ECD\u53EF\u67E5\u627E\u5DF2\u6709\u8BB0\u5FC6\u3001\u4FDD\u5B58\u4E34\u65F6\u6458\u8981\uFF0C\u5E76\u624B\u52A8\u5904\u7406\u5DF2\u6709\u5EFA\u8BAE\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Switch3,
            {
              checked: settingsForm.autoPropose,
              onChange: (next) => editAutoForm({ autoPropose: next }),
              label: "\u81EA\u52A8\u751F\u6210\u8BB0\u5FC6\u5EFA\u8BAE",
              disabled: !autoForm || autoSaveBusy
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row", "data-nwm-auto-setting": "autoAggregate", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:263:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:264:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:265:27:b", children: "\u5141\u8BB8\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:266:27:small", children: "\u5373\u4F7F\u5728\u6B64\u5141\u8BB8\uFF0C\u4ECD\u9700\u5728\u4F1A\u8BDD\u53F3\u680F\u4E3A\u672C\u4F1A\u8BDD\u5355\u72EC\u5F00\u542F\uFF1B\u53EA\u5728 03 \u6536\u96C6\u7BB1\u65B0\u589E\u5F85\u786E\u8BA4\u5F15\u7528\uFF0C\u4E0D\u5199\u6B63\u5F0F\u8D44\u6599\u3001\u4E0D\u81EA\u52A8\u786E\u8BA4\u3001\u4E0D\u590D\u5236\u5168\u804A\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Switch3,
            {
              checked: settingsForm.autoAggregate,
              onChange: (next) => editAutoForm({ autoAggregate: next }),
              label: "\u5141\u8BB8\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93",
              disabled: !autoForm || autoSaveBusy
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:275:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:276:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:277:27:b", children: "\u77ED\u6458\u8BB0\u4FDD\u7559\u5929\u6570" }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:278:27:small", children: "1\u2013365 \u5929\uFF1B\u5230\u671F\u540E\u81EA\u52A8\u8FC7\u671F\uFF0C\u4E0D\u518D\u4F5C\u4E3A\u53EF\u7528\u6458\u8BB0\u643A\u5E26\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Input3,
            {
              containerClassName: "nwm-auto-days",
              type: "number",
              min: 1,
              max: 365,
              step: 1,
              inputMode: "numeric",
              "data-nwm-auto-setting": "retentionDays",
              value: settingsForm.retentionDays,
              onChange: (event) => editAutoForm({ retentionDays: event.target.value }),
              disabled: !autoForm || autoSaveBusy,
              "aria-label": "\u77ED\u6458\u8BB0\u4FDD\u7559\u5929\u6570"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-auto-form__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:295:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Button3,
          {
            variant: "primary",
            size: "md",
            "data-nwm-action": "save-auto-settings",
            onClick: () => void saveAutoSettings(),
            disabled: !autoForm || autoSaveBusy,
            loading: autoSaveBusy,
            children: autoSaveBusy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:306:23:span", children: !autoForm ? autoError ? "\u8BBE\u7F6E\u5C1A\u672A\u8BFB\u53D6\uFF0C\u6682\u4E0D\u80FD\u4FDD\u5B58\u3002" : "\u6B63\u5728\u8BFB\u53D6\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u2026" : "\u5141\u8BB8\u5F52\u96C6\u9ED8\u8BA4\u5173\u95ED\uFF1B\u4F1A\u8BDD\u7EA7\u5F00\u5173\u5728\u53F3\u680F\u300C\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09\u300D\u3002" })
      ] }),
      autoSaveError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-error": "", children: [
        "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5931\u8D25\uFF1A",
        autoSaveError
      ] }) : null,
      autoNotice ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Banner2, { tone: "ok", role: "status", "data-nwm-auto-settings-notice": "", children: autoNotice }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "nwm-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:326:19:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:327:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:328:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:329:25:h2", children: "\u53EC\u56DE traces \xB7 \u53EA\u8BFB\u5BA1\u8BA1" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:330:25:p", children: "\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u53EA\u8BFB\u4FDD\u7559\uFF0C\u4F5C\u4E3A\u5386\u53F2\u5BA1\u8BA1\uFF1B\u5B83\u4E0D\u7B49\u540C\u4E8E\u4E0A\u65B9\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u7684\u672C\u8F6E\u771F\u5B9E\u9636\u6BB5\u8BC1\u636E\u3002\u53EA\u6709\u771F\u6B63\u62FC\u5165\u8FD0\u884C\u8F93\u5165\u7684\u8BB0\u5FC6\u624D\u8BB0\u4E3A\u201C\u5DF2\u63D0\u4F9B\u201D\uFF0C\u9884\u89C8\u4E0D\u7B97\u63D0\u4F9B\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            onClick: () => void loadTraces(),
            disabled: traceLoading,
            icon: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(import_dsh_client_ui_primitives12.IconRefreshOutlineRegular, { size: 15 }),
            children: traceLoading ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0\u8BB0\u5F55"
          }
        )
      ] }),
      traceError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Banner2, { tone: "error", role: "alert", children: [
        "\u8BFB\u53D6\u53EC\u56DE\u8BB0\u5F55\u5931\u8D25\uFF1A",
        traceError
      ] }) : null,
      traceData && traceData.traces.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
        EmptyBlock,
        {
          title: "\u8FD8\u6CA1\u6709\u53EC\u56DE\u8BB0\u5F55",
          hint: "\u8BE5\u53EA\u8BFB\u5217\u8868\u6765\u81EA\u65E7\u5F15\u64CE\u5386\u53F2\u5BA1\u8BA1\u8BB0\u5F55\uFF0C\u4E3A\u7A7A\u662F\u6B63\u5E38\u72B6\u6001\uFF1B\u5B98\u65B9\u5BF9\u8BDD\u7684\u672C\u8F6E\u771F\u5B9E\u8BC1\u636E\u8BF7\u770B\u4E0A\u65B9\u300C\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u300D\u3002"
        }
      ) : null,
      traceData && traceData.traces.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "nwm-muted nwm-trace-total", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:357:25:p", children: [
          "\u663E\u793A\u6700\u8FD1 ",
          traceData.traces.length,
          " \u6761 / \u5171 ",
          traceData.total,
          " \u6761"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "nwm-trace-list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:360:25:ul", children: traceData.traces.map((trace) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
          "li",
          {
            className: `nwm-trace ${intentTraceId === trace.traceId ? "is-intent-target" : ""}`.trim(),
            "data-trace-id": trace.traceId,
            "data-intent-target": intentTraceId === trace.traceId ? "" : void 0,
            "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:362:29:li",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-trace__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:368:31:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-detail__badges", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:369:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: OUTCOME_TONE[trace.outcome] ?? "neutral", children: OUTCOME_LABEL[trace.outcome] ?? trace.outcome }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: formatTime(trace.createdAt) }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "muted", children: formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0) }),
                  trace.truncated ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Badge, { tone: "warn", children: "\u5DF2\u622A\u65AD" }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("code", { className: "nwm-trace__id", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:375:33:code", children: trace.traceId })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:377:31:dl", children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:378:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:379:35:dt", children: "\u4F1A\u8BDD" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:380:35:dd", children: trace.conversationId ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Pressable3, { className: "wb-link nwm-mono", onClick: () => setBindingConvId(trace.conversationId), children: trace.conversationId }) : "\u2014" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:390:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:391:35:dt", children: "\u8FD0\u884C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:392:35:dd", children: trace.runId ?? "\u2014" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:394:33:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:395:35:dt", children: "\u547D\u4E2D\u8303\u56F4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:396:35:dd", children: [
                    trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                    trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                    trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                    trace.scope?.channel ? `channel=${trace.scope.channel}` : null
                  ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u65E0\u7ED1\u5B9A\uFF09" })
                ] }),
                trace.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:408:35:div", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:409:37:dt", children: "\u9519\u8BEF\u7801" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:410:37:dd", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:411:39:code", children: trace.errorCode }) })
                ] }) : null
              ] }),
              Array.isArray(trace.items) && trace.items.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "nwm-trace-items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:417:33:ul", children: trace.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:419:37:li", children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(Badge, { tone: "ok", children: [
                  item.title,
                  " \xB7 V",
                  item.revision
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:423:39:span", children: [
                  item.chars,
                  " \u5B57\u7B26",
                  item.truncated ? "\uFF08\u622A\u65AD\uFF09" : ""
                ] }),
                Array.isArray(item.reasons) && item.reasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "nwm-trace-reasons", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:427:41:span", children: [
                  "\u4F9D\u636E\uFF1A",
                  item.reasons.join("\uFF1B")
                ] }) : null
              ] }, `${item.id}@${item.revision}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted nwm-trace-empty", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:433:33:p", children: "\u672C\u8F6E trace \u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u7684\u6761\u76EE\u3002" }),
              Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "nwm-status__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:436:33:p", children: [
                "\u56DE\u590D\u4E2D\u660E\u786E\u5F15\u7528\uFF1A",
                trace.referencedIds.join("\u3001")
              ] }) : null
            ]
          },
          trace.traceId
        )) })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("section", { className: "nwm-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:445:19:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:446:21:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:447:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:448:25:h2", children: "\u4F1A\u8BDD\u4F5C\u7528\u57DF\u7ED1\u5B9A \xB7 \u53EA\u8BFB\u67E5\u8BE2" }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:449:25:p", children: "\u6309\u4F1A\u8BDD ID \u8BFB\u53D6 Memory Engine \u4FDD\u5B58\u7684\u7ED1\u5B9A\u8303\u56F4\uFF08\u4EBA\u8BBE / \u4EA7\u54C1 / \u6E20\u9053 / \u9879\u76EE\uFF09\uFF1B\u672C\u9762\u677F\u4E0D\u5728\u6B64\u5904\u5199\u5165\u7ED1\u5B9A\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-binding-form", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:452:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Input3,
          {
            containerClassName: "nwm-binding-input",
            "data-nwm-field": "binding-conversation",
            value: bindingConvId,
            onChange: (event) => setBindingConvId(event.target.value),
            placeholder: "\u8F93\u5165\u4F1A\u8BDD ID\uFF0C\u6216\u70B9\u51FB\u4E0A\u65B9 trace \u4E2D\u7684\u4F1A\u8BDD",
            "aria-label": "\u4F1A\u8BDD ID",
            spellCheck: false
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-action": "lookup-binding", onClick: () => void lookupBinding(), disabled: bindingLoading, children: bindingLoading ? "\u67E5\u8BE2\u4E2D\u2026" : "\u67E5\u8BE2\u7ED1\u5B9A" })
      ] }),
      bindingError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Banner2, { tone: "error", role: "alert", children: bindingError }) : null,
      bindingResult ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:472:23:dl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:473:25:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:474:27:dt", children: "\u7ED1\u5B9A\u7248\u672C" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:475:27:dd", children: [
            "rev ",
            bindingResult.revision
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:477:25:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:478:27:dt", children: "\u66F4\u65B0\u65F6\u95F4" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:479:27:dd", children: formatTime(bindingResult.updatedAt) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:481:25:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:482:27:dt", children: "\u8303\u56F4" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/developer-traces-view.tsx:483:27:dd", children: [
            bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
            bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
            bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
            bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null
          ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09" })
        ] })
      ] }) : null
    ] })
  ] });
}

// src/client/memory/user-traces-view.tsx
var import_jsx_runtime20 = require("react/jsx-runtime");
function UserTracesView({
  settingsForm,
  autoForm,
  autoSaveBusy,
  toggleAutoMemory,
  autoError,
  autoSaveError,
  autoNotice,
  pendingProposals,
  openPendingProposals,
  autoLoading,
  autoOverview,
  learningActivities,
  expandedTurnKeys,
  setExpandedTurnKeys,
  intentTurnKey,
  autoTurns,
  editAutoForm,
  saveAutoSettings
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nwm-traces nwm-traces--user", "data-nwm-auto-traces": "user", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:37:19:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "nwm-auto-intro", "data-workbench-memory-auto": "", "data-nwm-auto-policy": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:38:21:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nwm-auto-intro__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:39:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:40:25:h2", children: "\u81EA\u52A8\u8BB0\u5FC6" }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:41:25:p", children: settingsForm.autoPropose ? "AI \u4F1A\u4ECE\u5BF9\u8BDD\u4E2D\u6574\u7406\u51FA\u503C\u5F97\u8BB0\u4F4F\u7684\u5185\u5BB9\uFF0C\u7B49\u4F60\u786E\u8BA4\u540E\u518D\u4FDD\u5B58\u3002" : "\u5DF2\u6682\u505C\u751F\u6210\u65B0\u7684\u8BB0\u5FC6\u5EFA\u8BAE\u3002\u4E4B\u524D\u4FDD\u5B58\u7684\u8BB0\u5FC6\u548C\u5F85\u786E\u8BA4\u5EFA\u8BAE\u90FD\u4F1A\u4FDD\u7559\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nwm-auto-intro__control", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:47:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { className: "nwm-auto-intro__state", "aria-live": "polite", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:48:25:span", children: settingsForm.autoPropose ? "\u5DF2\u5F00\u542F" : "\u5DF2\u5173\u95ED" }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
          Switch3,
          {
            checked: settingsForm.autoPropose,
            onChange: (next) => void toggleAutoMemory(next),
            label: "\u81EA\u52A8\u8BB0\u5FC6",
            disabled: !autoForm || autoSaveBusy
          }
        )
      ] })
    ] }),
    autoError && !autoForm ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-unavailable": "", children: [
      "\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A",
      autoError,
      "\u3002\u6062\u590D\u8FDE\u63A5\u540E\u624D\u80FD\u4FEE\u6539\u3002"
    ] }) : null,
    autoError && autoForm ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-error": "", children: [
      "\u8BFB\u53D6\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
      autoError,
      "\uFF08\u4E0B\u65B9\u4E3A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u6570\u636E\uFF09"
    ] }) : null,
    autoSaveError ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-error": "", children: [
      "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5931\u8D25\uFF1A",
      autoSaveError
    ] }) : null,
    autoNotice ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Banner2, { tone: "ok", role: "status", "data-nwm-auto-settings-notice": "", children: autoNotice }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "nwm-section", "data-nwm-learning": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:81:21:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nwm-section-head nwm-learning-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:82:23:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:83:25:h2", children: "\u6700\u8FD1\u5B66\u4E60\u52A8\u6001" }),
        pendingProposals.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Pressable3, { className: "wb-link", "data-nwm-stat": "pending", onClick: openPendingProposals, children: [
          "\u53BB\u786E\u8BA4 ",
          pendingProposals.length,
          " \u6761\u5EFA\u8BAE \u203A"
        ] }) : null
      ] }),
      autoLoading && !autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "nwm-muted", role: "status", "data-nwm-auto-loading": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:91:25:p", children: "\u6B63\u5728\u8BFB\u53D6\u6700\u8FD1\u7684\u81EA\u52A8\u8BB0\u5FC6\u2026" }) : learningActivities.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("ul", { className: "nwm-event-list", "data-nwm-learning-activities": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:95:25:ul", children: learningActivities.slice(0, 15).map((activity) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
        "li",
        {
          className: "nwm-event-row nwm-learning-row",
          "data-nwm-learning-activity": activity.proposalId,
          "data-nwm-learning-state": activity.state,
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:97:29:li",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("time", { className: "nwm-event-row__time", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:103:31:time", children: formatDayTime(activity.activityAt) }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("span", { className: "nwm-event-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:104:31:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:105:33:b", children: activity.body || activity.title }),
              /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:106:33:small", children: activity.sourceLabel })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Badge, { tone: activity.state === "accepted" ? "ok" : activity.state === "rejected" ? "muted" : "warn", children: activity.state === "accepted" ? "\u5DF2\u8BB0\u4F4F" : activity.state === "rejected" ? "\u672A\u4FDD\u5B58" : "\u5F85\u786E\u8BA4" })
          ]
        },
        activity.proposalId
      )) }) : !autoError ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
        EmptyBlock,
        {
          title: "\u8FD8\u6CA1\u6709\u65B0\u7684\u5B66\u4E60\u52A8\u6001",
          hint: "\u5728\u5BF9\u8BDD\u91CC\u804A\u4E00\u4F1A\u513F\uFF0CAI \u6574\u7406\u51FA\u503C\u5F97\u8BB0\u4F4F\u7684\u5185\u5BB9\u540E\u4F1A\u663E\u793A\u5728\u8FD9\u91CC\u3002"
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "nwm-section", "data-nwm-usage": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:122:21:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nwm-section-head nwm-usage-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:123:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:124:25:h2", children: "\u8BB0\u5FC6\u4F7F\u7528\u8BB0\u5F55" }) }),
      autoTurns.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("ul", { className: "nwm-event-list", "data-nwm-user-usage": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:127:25:ul", children: autoTurns.map((turn, index) => {
        const turnKey = typeof turn.turnKey === "string" && turn.turnKey ? turn.turnKey : `turn-${index}`;
        const itemTitles = turnItemTitles(turn);
        const isOpen = expandedTurnKeys.has(turnKey);
        const detailId = `nwm-turn-detail-${index}`;
        return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(
          "li",
          {
            className: "nwm-event-row nwm-usage-row-wrap",
            "data-auto-turn-key": typeof turn.turnKey === "string" ? turn.turnKey : "",
            "data-nwm-auto-turn-key": typeof turn.turnKey === "string" ? turn.turnKey : "",
            "data-intent-target": intentTurnKey !== null && intentTurnKey === turn.turnKey ? "" : void 0,
            "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:134:31:li",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nwm-usage-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:141:33:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("time", { className: "nwm-event-row__time", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:142:35:time", children: formatDayTime(autoTurnTimestamp(turn)) }),
                /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("span", { className: "nwm-event-row__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:143:35:span", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:144:37:b", children: buildTurnUsageSummary(turn) }),
                  itemTitles.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:145:62:small", children: itemTitles.slice(0, 3).join("\u3001") }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
                  Button3,
                  {
                    variant: "secondary",
                    size: "sm",
                    "aria-expanded": isOpen,
                    "aria-controls": detailId,
                    onClick: () => setExpandedTurnKeys((current) => {
                      const next = new Set(current);
                      if (next.has(turnKey)) next.delete(turnKey);
                      else next.add(turnKey);
                      return next;
                    }),
                    children: isOpen ? "\u6536\u8D77" : "\u8BE6\u60C5"
                  }
                )
              ] }),
              isOpen ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { id: detailId, className: "nwm-turn-detail", "data-nwm-turn-detail": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:165:35:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(AutoOutcomeNote, { turn }),
                /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("ul", { className: "nwm-turn-evidence", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:167:37:ul", children: buildTurnUsageEvidence(turn).map((line) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:169:41:li", children: line }, line)) })
              ] }) : null
            ]
          },
          turnKey
        );
      }) }) : !autoLoading && autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
        EmptyBlock,
        {
          title: "\u8FD8\u6CA1\u6709\u4F7F\u7528\u8BB0\u5F55",
          hint: "\u53D1\u9001\u4E00\u6761\u5BF9\u8BDD\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u81EA\u52A8\u8BB0\u5FC6\u7684\u4F7F\u7528\u60C5\u51B5\u3002"
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("details", { className: "nwm-fold", "data-nwm-advanced": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:186:21:details", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:187:23:summary", children: "\u9AD8\u7EA7\u8BBE\u7F6E" }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "nwm-auto-settings", "data-workbench-memory-auto-settings": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:188:23:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:189:25:div", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:190:27:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:191:29:h2", children: "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/user-traces-view.tsx:192:29:p", children: "\u8FD9\u4E9B\u8BBE\u7F6E\u53EA\u5F71\u54CD\u4E4B\u540E\u7684\u5BF9\u8BDD\uFF0C\u4E0D\u4F1A\u5220\u9664\u5DF2\u7ECF\u4FDD\u5B58\u7684\u8BB0\u5FC6\u3002" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
          AutoSettingsFormView,
          {
            form: settingsForm,
            disabled: !autoForm,
            busy: autoSaveBusy,
            onPatch: editAutoForm,
            onSave: () => void saveAutoSettings(),
            footerNote: !autoForm ? autoError ? "\u8BBE\u7F6E\u5C1A\u672A\u8BFB\u53D6\uFF0C\u6682\u4E0D\u80FD\u4FDD\u5B58\u3002" : "\u6B63\u5728\u8BFB\u53D6\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u2026" : "\u5982\u9700\u6536\u96C6\u8D44\u6599\uFF0C\u8BF7\u5728\u5BF9\u8BDD\u53F3\u4FA7\u6253\u5F00\u300C\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09\u300D\u3002"
          }
        )
      ] })
    ] })
  ] });
}

// src/client/memory/settings-view.tsx
var import_jsx_runtime21 = require("react/jsx-runtime");
function MemorySettingsView({
  uiMode,
  setUiMode,
  meta,
  showSetup,
  setShowSetup,
  setConfigError,
  configBusy,
  configError,
  submitConfig,
  closeSetup,
  brainStatus,
  pendingProposals,
  autoOverview,
  autoEngineState,
  autoEngineVersion,
  autoNativeOnline,
  autoRecallOn,
  autoRecallBudget,
  autoRecallItems,
  autoSettingsRev,
  autoSettings,
  settingsForm,
  autoForm,
  autoSaveBusy,
  autoSaveError,
  autoNotice,
  autoError,
  editAutoForm,
  saveAutoSettings,
  bindingConvId,
  setBindingConvId,
  lookupBinding,
  bindingLoading,
  bindingError,
  bindingResult
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: `nwm-settings nwm-settings--${uiMode}`, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:58:17:div", children: [
    uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
      UiModeSwitch,
      {
        mode: uiMode,
        onChange: setUiMode,
        pluginLabel: "\u8BB0\u5FC6",
        idPrefix: "nwm",
        scopeNote: "\u5168\u5DE5\u4F5C\u53F0\u5171\u7528\u8FD9\u4E00\u663E\u793A\u504F\u597D\uFF1A\u53EA\u6539\u53D8\u754C\u9762\u663E\u793A\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u6216\u4E0A\u4F20\u4EFB\u4F55\u8BB0\u5FC6\u6570\u636E\u3002"
      }
    ) : null,
    uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:70:19:div", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:71:21:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-title-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:72:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:73:25:h2", children: "\u6570\u636E\u6839" }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(InfoHelp2, { label: "\u5982\u5B9E\u8BF4\u660E", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:75:27:p", children: "\u5B98\u65B9\u5BF9\u8BDD\u7684\u539F\u751F\u6BCF\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u5DF2\u7531\u672C\u63D2\u4EF6\u63A5\u5165\uFF1A\u672C\u9762\u677F\u771F\u5B9E\u76F4\u8FDE MyBrain\u3001No996 Memory Engine \u4E0E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\uFF0C\u53EF\u8BFB\u53EF\u5199\u6B63\u5F0F\u5E93\uFF1B\u53F3\u680F\u7684\u201C\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u201D\u5206\u522B\u5C55\u793A\u68C0\u7D22\u547D\u4E2D\u3001\u5DF2\u7EC4\u88C5\u3001\u5DF2\u5B9E\u9645\u643A\u5E26\u4E0E\u56DE\u7B54\u5F15\u7528\uFF0C\u4E0D\u628A\u7EC4\u88C5\u5F53\u6210\u5B9E\u9645\u643A\u5E26\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:78:27:p", children: "\u89C4\u5219\u77ED\u6458\u8BB0\u4EC5\u79C1\u6709\u77ED\u671F\u4FDD\u5B58\u3001\u4E0D\u5199\u6B63\u5F0F\u5E93\uFF1B\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\u9ED8\u8BA4\u5173\u95ED\u4E14\u4ECD\u9700\u6309\u4F1A\u8BDD\u5F00\u542F\uFF0C\u53EA\u8FDB 03 \u6536\u96C6\u7BB1\u5F85\u786E\u8BA4\u3002\u8DE8 HOME \u5168\u5C40\u5171\u4EAB\u672A\u542F\u7528\uFF0C\u672C\u63D2\u4EF6\u4E0D\u8BFB\u53D6\u5176\u4ED6 HOME \u7684 MyBrain\u3002" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:83:23:p", children: "\u8FDE\u63A5\u4F4D\u7F6E\u3001\u5F15\u64CE\u72B6\u6001\u4E0E\u5199\u5165\u8FB9\u754C\uFF1B\u505C\u7528\u6216\u5378\u8F7D\u63D2\u4EF6\u4E0D\u4F1A\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "nwm-status", "aria-label": "\u5F53\u524D\u6570\u636E\u6839\u4E0E\u5F15\u64CE\u72B6\u6001", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:87:19:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(
          "div",
          {
            className: "nwm-status__card nwm-status__card--root",
            "data-nwm-root-source": meta?.rootSource ?? void 0,
            "data-nwm-root-locked": meta?.rootLocked === true ? "" : void 0,
            "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:88:21:div",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:93:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "nwm-status__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:94:25:span", children: "\u5F53\u524D\u6570\u636E\u6839" }),
                meta?.rootLocked === true ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: "muted", children: "\u53EA\u8BFB \xB7 Host \u914D\u7F6E\u9501\u5B9A" }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: "ok", children: "\u5DF2\u8FDE\u63A5" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("code", { className: "nwm-path", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:101:23:code", children: meta?.dataRoot }),
              /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "nwm-status__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:102:23:p", children: [
                ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014",
                " \xB7 \u6B63\u5F0F\u5E93\u8EAB\u4EFD",
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("code", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:104:25:code", children: meta?.principalId })
              ] }),
              meta?.rootLocked === true ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "nwm-status__meta", "data-nwm-root-locked-note": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:107:25:p", children: "\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u884C\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u9762\u677F\u53EA\u8BFB\u5C55\u793A\u6765\u6E90\uFF0C\u4E0D\u80FD\u5728\u754C\u9762\u4E2D\u4FEE\u6539\u3002" }) : meta?.rootLocked === false ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:111:25:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
                  Button3,
                  {
                    variant: "secondary",
                    size: "sm",
                    "data-nwm-action": "edit-config",
                    onClick: () => {
                      setConfigError(null);
                      setShowSetup((value) => !value);
                    },
                    disabled: configBusy || meta?.settingsEditable === false,
                    children: showSetup ? "\u6536\u8D77\u6570\u636E\u6839\u8BBE\u7F6E" : "\u4FEE\u6539\u6570\u636E\u6839\u2026"
                  }
                ),
                meta?.settingsEditable === false ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:125:29:span", children: "\u8BBE\u7F6E\u5B58\u50A8\u4E0D\u53EF\u7528\uFF08\u9700\u663E\u5F0F DSH_HOME \u6216 NO996_MEMORY_SETTINGS_DIR\uFF09" }) : null
              ] }) : null
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__card", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:131:21:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:132:23:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "nwm-status__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:133:25:span", children: "MyBrain \u6B63\u5F0F\u5E93" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: brainStatus?.state === "ready" ? "ok" : "warn", children: ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-stats", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:138:23:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:139:25:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:140:27:b", children: brainStatus?.counts?.activeDocuments ?? "\u2014" }),
              " \u751F\u6548"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:142:25:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:143:27:b", children: brainStatus?.counts?.archivedDocuments ?? 0 }),
              " \u5F52\u6863"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:145:25:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:146:27:b", children: brainStatus?.counts?.pendingProposals ?? pendingProposals.length }),
              " \u5F85\u786E\u8BA4"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:148:25:span", children: [
              /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("b", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:149:27:b", children: brainStatus?.counts?.revisions ?? "\u2014" }),
              " \u4FEE\u8BA2"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "nwm-status__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:152:23:p", children: [
            "\u5FEB\u7167 rev ",
            brainStatus?.snapshotRevision ?? "\u2014",
            " \xB7 \u7D22\u5F15 ",
            brainStatus?.engine?.indexState ?? "\u2014",
            " \xB7 \u641C\u7D22",
            " ",
            brainStatus?.engine?.searchBackend === "sqlite-fts5" ? "SQLite FTS5" : "\u8FDB\u7A0B\u5185\u626B\u63CF"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__card", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:158:21:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-status__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:159:23:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "nwm-status__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:160:25:span", children: "No996 Memory Engine" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: autoEngineState === "ready" ? "ok" : autoEngineState ? "warn" : "muted", children: ENGINE_STATE_LABEL[autoEngineState] ?? autoEngineState ?? "\u8BFB\u53D6\u4E2D" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-pills", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:165:23:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: autoOverview ? autoNativeOnline ? "ok" : "warn" : "muted", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { "data-nwm-panel-native-status": autoOverview ? autoNativeOnline ? "online" : "offline" : "unknown", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:167:27:span", children: autoOverview ? autoNativeOnline ? "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u5728\u7EBF" : "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u672A\u751F\u6548" : "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 \xB7 \u8BFB\u53D6\u4E2D" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Badge, { tone: autoOverview ? autoRecallOn ? "ok" : "muted" : "muted", children: autoOverview ? autoRecallOn ? "\u81EA\u52A8\u53EC\u56DE \xB7 \u5DF2\u5F00\u542F" : "\u81EA\u52A8\u53EC\u56DE \xB7 \u957F\u671F\u5173\u95ED" : "\u81EA\u52A8\u53EC\u56DE \xB7 \u7B49\u5F85\u72B6\u6001" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "nwm-status__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:183:23:p", children: [
            "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 v",
            autoEngineVersion,
            " \xB7 \u8BBE\u7F6E rev ",
            autoSettingsRev ?? "\u2014",
            " \xB7 \u81EA\u52A8\u53EC\u56DE ",
            autoRecallOn ? "\u5F00" : "\u5173",
            " \xB7 \u77ED\u89C4\u5219\u6458\u8BB0 ",
            autoOverview?.settings ? autoSettings?.shortNotes === false ? "\u5173" : "\u5F00" : "\u2014",
            " \xB7 \u81EA\u52A8\u5EFA\u8BAE",
            " ",
            settingsForm.autoPropose ? "\u5F00" : "\u5173",
            " \xB7 \u9884\u7B97",
            " ",
            autoRecallBudget ?? "\u2014",
            " \u5B57\u7B26 / ",
            autoRecallItems ?? "\u2014",
            " \u6761"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "nwm-section", "data-nwm-settings-binding": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:192:19:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:193:21:div", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:194:23:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:195:25:h2", children: "\u4F1A\u8BDD\u7ED1\u5B9A \xB7 \u53EA\u8BFB\u67E5\u8BE2" }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:196:25:p", children: "\u6309\u4F1A\u8BDD ID \u8BFB\u53D6 Memory Engine \u4FDD\u5B58\u7684\u7ED1\u5B9A\u8303\u56F4\uFF08\u4EBA\u8BBE / \u4EA7\u54C1 / \u6E20\u9053 / \u9879\u76EE\uFF09\uFF1B\u672C\u9762\u677F\u4E0D\u5728\u6B64\u5904\u5199\u5165\u7ED1\u5B9A\u3002" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-binding-form", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:199:21:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
            Input3,
            {
              containerClassName: "nwm-binding-input",
              "data-nwm-field": "binding-conversation",
              value: bindingConvId,
              onChange: (event) => setBindingConvId(event.target.value),
              placeholder: "\u8F93\u5165\u4F1A\u8BDD ID",
              "aria-label": "\u4F1A\u8BDD ID",
              spellCheck: false
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Button3, { variant: "secondary", size: "sm", "data-nwm-action": "lookup-binding", onClick: () => void lookupBinding(), disabled: bindingLoading, children: bindingLoading ? "\u67E5\u8BE2\u4E2D\u2026" : "\u67E5\u8BE2\u7ED1\u5B9A" })
        ] }),
        bindingError ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Banner2, { tone: "error", role: "alert", children: bindingError }) : null,
        bindingResult ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:219:23:dl", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:220:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:221:27:dt", children: "\u7ED1\u5B9A\u7248\u672C" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:222:27:dd", children: [
              "rev ",
              bindingResult.revision
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:224:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:225:27:dt", children: "\u66F4\u65B0\u65F6\u95F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:226:27:dd", children: formatTime(bindingResult.updatedAt) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "nwm-kv__wide", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:228:25:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:229:27:dt", children: "\u8303\u56F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:230:27:dd", children: [
              bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
              bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
              bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
              bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null
            ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09" })
          ] })
        ] }) : null
      ] }),
      showSetup && meta?.rootLocked === false ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
        SetupView,
        {
          meta,
          busy: configBusy,
          error: configError,
          onSave: (value) => void submitConfig(value),
          onCancel: closeSetup
        }
      ) : null
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "nwm-section nwm-settings-simple", "data-nwm-settings-simple": "", "data-workbench-memory-auto-settings": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:256:21:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: "nwm-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:257:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:258:25:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("h2", { className: "nwm-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:259:27:h2", children: "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "nwm-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:260:27:p", children: "\u4FDD\u5B58\u540E\u53EA\u5F71\u54CD\u4E4B\u540E\u7684\u5BF9\u8BDD\uFF0C\u5DF2\u4FDD\u5B58\u7684\u8BB0\u5FC6\u4E0D\u4F1A\u88AB\u5220\u9664\u3002" })
      ] }) }),
      autoError && !autoForm ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-unavailable": "", children: [
        "\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A",
        autoError,
        "\u3002\u6062\u590D\u8FDE\u63A5\u540E\u624D\u80FD\u4FEE\u6539\u3002"
      ] }) : null,
      autoSaveError ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Banner2, { tone: "error", role: "alert", "data-nwm-auto-settings-error": "", children: [
        "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5931\u8D25\uFF1A",
        autoSaveError
      ] }) : null,
      autoNotice ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Banner2, { tone: "ok", role: "status", "data-nwm-auto-settings-notice": "", children: autoNotice }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
        AutoSettingsFormView,
        {
          form: settingsForm,
          disabled: !autoForm,
          busy: autoSaveBusy,
          onPatch: editAutoForm,
          onSave: () => void saveAutoSettings(),
          footerNote: !autoForm ? autoError ? "\u8BBE\u7F6E\u5C1A\u672A\u8BFB\u53D6\uFF0C\u6682\u4E0D\u80FD\u4FDD\u5B58\u3002" : "\u6B63\u5728\u8BFB\u53D6\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u2026" : "\u5982\u9700\u6536\u96C6\u8D44\u6599\uFF0C\u8BF7\u5728\u5BF9\u8BDD\u53F3\u4FA7\u6253\u5F00\u300C\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09\u300D\u3002"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { className: "nwm-fold nwm-mode-fold", "data-nwm-mode-settings": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:292:23:details", children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/settings-view.tsx:293:25:summary", children: "\u663E\u793A\u6A21\u5F0F" }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
          UiModeSwitch,
          {
            mode: uiMode,
            onChange: setUiMode,
            pluginLabel: "\u8BB0\u5FC6",
            idPrefix: "nwm",
            scopeNote: "\u5168\u5DE5\u4F5C\u53F0\u5171\u7528\u8FD9\u4E00\u663E\u793A\u504F\u597D\uFF1A\u53EA\u6539\u53D8\u754C\u9762\u663E\u793A\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u6216\u4E0A\u4F20\u4EFB\u4F55\u8BB0\u5FC6\u6570\u636E\u3002"
          }
        )
      ] })
    ] })
  ] });
}

// src/client/memory/editor-sheet.tsx
var import_jsx_runtime22 = require("react/jsx-runtime");
function MemoryEditorSheet({ editor, setEditor, editorError, setEditorError, saving, saveEditor, templates, uiMode, templateName }) {
  if (!editor) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(
    SideSheet2,
    {
      open: true,
      onClose: () => {
        if (saving) return;
        setEditor(null);
        setEditorError(null);
      },
      title: editor.mode === "create" ? "\u65B0\u5EFA\u8BB0\u5FC6" : "\u7F16\u8F91\u8BB0\u5FC6",
      width: 520,
      data: { "data-nwm-sheet": "editor" },
      footer: /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "md",
            onClick: () => {
              if (saving) return;
              setEditor(null);
              setEditorError(null);
            },
            disabled: saving,
            children: "\u53D6\u6D88"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
          Button3,
          {
            variant: "primary",
            size: "md",
            "data-nwm-action": "save-document",
            onClick: () => void saveEditor(),
            loading: saving,
            children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : editor.mode === "create" ? "\u4FDD\u5B58\u8BB0\u5FC6" : "\u4FDD\u5B58\u65B0\u7248\u672C"
          }
        )
      ] }),
      children: [
        editorError ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Banner2, { tone: "error", role: "alert", "data-nwm-editor-error": "", children: editorError }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wb-form nwm-sheet-form", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/editor-sheet.tsx:63:11:div", children: [
          editor.mode === "create" ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            Select,
            {
              variant: "field",
              label: "\u5206\u7C7B",
              value: editor.type,
              onChange: (value) => setEditor({ ...editor, type: value }),
              ariaLabel: "\u5206\u7C7B",
              triggerData: { "data-nwm-field": "category" },
              options: (templates.length > 0 ? templates : [{ key: "blank", name: "\u7A7A\u767D" }]).map((tpl) => ({
                value: tpl.key,
                label: tpl.name
              }))
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Input3, { label: "\u5206\u7C7B", value: templateName(editor.type), readOnly: true, "aria-readonly": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            Input3,
            {
              label: "\u6807\u9898 *",
              "data-nwm-field": "title",
              value: editor.title,
              maxLength: 200,
              placeholder: "\u4E00\u53E5\u8BDD\u8BF4\u660E\u8FD9\u6761\u8BB0\u5FC6",
              onChange: (event) => setEditor({ ...editor, title: event.target.value })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            TextArea3,
            {
              label: "\u6B63\u6587",
              "data-nwm-field": "body",
              rows: 7,
              value: editor.body,
              placeholder: "\u8BB0\u5FC6\u5185\u5BB9\uFF1B\u8BF7\u53EA\u5199\u5165\u672C\u4EBA\u786E\u8BA4\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u7ECF\u9A8C\u3002",
              onChange: (event) => setEditor({ ...editor, body: event.target.value })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "wb-form-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/editor-sheet.tsx:96:13:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              Select,
              {
                variant: "field",
                label: "\u4F5C\u7528\u57DF",
                value: editor.scope,
                onChange: (value) => setEditor({ ...editor, scope: value }),
                ariaLabel: "\u4F5C\u7528\u57DF",
                triggerData: { "data-nwm-field": "scope" },
                options: [
                  { value: "personal", label: "\u4E2A\u4EBA" },
                  { value: "workspace", label: "\u5DE5\u4F5C\u533A" },
                  { value: "project", label: "\u9879\u76EE" }
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
              Select,
              {
                variant: "field",
                label: "\u9690\u79C1\u7EA7\u522B",
                value: editor.privacy,
                onChange: (value) => setEditor({ ...editor, privacy: value }),
                ariaLabel: "\u9690\u79C1\u7EA7\u522B",
                triggerData: { "data-nwm-field": "privacy" },
                options: [
                  { value: "private", label: "\u79C1\u5BC6\uFF08\u4E0D\u53C2\u4E0E\u53EC\u56DE\uFF09" },
                  { value: "internal", label: "\u5DE5\u4F5C\u53F0\u5185\u90E8" },
                  { value: "public", label: "\u53EF\u5F15\u7528\u5916\u53D1" }
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            Input3,
            {
              label: `\u9879\u76EE ID${editor.scope === "project" ? " *" : "\uFF08\u4EC5\u9879\u76EE\u8303\u56F4\u53EF\u586B\uFF09"}`,
              "data-nwm-field": "projectId",
              value: editor.projectId,
              disabled: editor.scope !== "project",
              placeholder: "\u4F8B\u5982 project_xxx",
              onChange: (event) => setEditor({ ...editor, projectId: event.target.value })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            Input3,
            {
              label: "\u6807\u7B7E\uFF08\u9017\u53F7\u5206\u9694\uFF09",
              "data-nwm-field": "tags",
              value: editor.tags,
              placeholder: "\u4F8B\u5982 \u5199\u4F5C\u504F\u597D, \u670B\u53CB\u5708",
              onChange: (event) => setEditor({ ...editor, tags: event.target.value })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
            Input3,
            {
              label: "\u4FEE\u8BA2\u8BF4\u660E",
              "data-nwm-field": "revisionNote",
              value: editor.revisionNote,
              maxLength: 1e3,
              placeholder: editor.mode === "create" ? "\u53EF\u9009" : "\u53EF\u9009\uFF1A\u8FD9\u6B21\u4FEE\u6539\u4E86\u4EC0\u4E48",
              onChange: (event) => setEditor({ ...editor, revisionNote: event.target.value })
            }
          ),
          uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "nwm-muted nwm-form-note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/memory/editor-sheet.tsx:148:15:p", children: editor.mode === "edit" ? `\u57FA\u4E8E V${editor.expectedRevision} \u4E50\u89C2\u5E76\u53D1\u4FDD\u5B58\uFF1B\u51B2\u7A81\u4F1A\u88AB\u539F\u6709\u670D\u52A1\u62D2\u7EDD\u3002` : "\u901A\u8FC7 POST /brain/document/save \u5199\u5165\u552F\u4E00\u6B63\u5F0F\u5E93\u3002" }) : null
        ] })
      ]
    }
  );
}

// src/client/index.tsx
var import_jsx_runtime23 = require("react/jsx-runtime");
var name = "no996-workbench-memory-client";
var inject = ["slots", "layout"];
var PANEL_KEY = "no996.workbench-memory";
function MemoryPanel() {
  const [meta, setMeta] = (0, import_react11.useState)(null);
  const [metaError, setMetaError] = (0, import_react11.useState)(null);
  const [brainStatus, setBrainStatus] = (0, import_react11.useState)(null);
  const [overview, setOverview] = (0, import_react11.useState)(null);
  const [snapshot, setSnapshot] = (0, import_react11.useState)(null);
  const [loading, setLoading] = (0, import_react11.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react11.useState)(false);
  const [loadError, setLoadError] = (0, import_react11.useState)(null);
  const [dataVersion, setDataVersion] = (0, import_react11.useState)(0);
  const [uiMode, setUiMode] = useGlobalUiMode();
  const [tab, setTab] = (0, import_react11.useState)(() => memoryInitialTab(uiMode, pendingIntent?.kind ?? null));
  const [updatesOpen, setUpdatesOpen] = (0, import_react11.useState)(false);
  const [query, setQuery] = (0, import_react11.useState)("");
  const [scopeFilter, setScopeFilter] = (0, import_react11.useState)("all");
  const [statusFilter, setStatusFilter] = (0, import_react11.useState)("active");
  const [categoryFilter, setCategoryFilter] = (0, import_react11.useState)("all");
  const [searchResult, setSearchResult] = (0, import_react11.useState)(null);
  const [searching, setSearching] = (0, import_react11.useState)(false);
  const [searchError, setSearchError] = (0, import_react11.useState)(null);
  const [selectedId, setSelectedId] = (0, import_react11.useState)(null);
  const [history, setHistory] = (0, import_react11.useState)(null);
  const [historyLoading, setHistoryLoading] = (0, import_react11.useState)(false);
  const [historyError, setHistoryError] = (0, import_react11.useState)(null);
  const [editor, setEditor] = (0, import_react11.useState)(null);
  const [editorError, setEditorError] = (0, import_react11.useState)(null);
  const [saving, setSaving] = (0, import_react11.useState)(false);
  const [reviewBusy, setReviewBusy] = (0, import_react11.useState)(null);
  const [reviewError, setReviewError] = (0, import_react11.useState)(null);
  const [conflictId, setConflictId] = (0, import_react11.useState)(null);
  const [notice, setNotice] = (0, import_react11.useState)(null);
  const [traceData, setTraceData] = (0, import_react11.useState)(null);
  const [traceLoading, setTraceLoading] = (0, import_react11.useState)(false);
  const [traceError, setTraceError] = (0, import_react11.useState)(null);
  const [bindingConvId, setBindingConvId] = (0, import_react11.useState)("");
  const [bindingResult, setBindingResult] = (0, import_react11.useState)(null);
  const [bindingError, setBindingError] = (0, import_react11.useState)(null);
  const [bindingLoading, setBindingLoading] = (0, import_react11.useState)(false);
  const [configBusy, setConfigBusy] = (0, import_react11.useState)(false);
  const [configError, setConfigError] = (0, import_react11.useState)(null);
  const [showSetup, setShowSetup] = (0, import_react11.useState)(false);
  const [intentTraceId, setIntentTraceId] = (0, import_react11.useState)(null);
  const [intentTurnKey, setIntentTurnKey] = (0, import_react11.useState)(null);
  const [intentTick, setIntentTick] = (0, import_react11.useState)(0);
  const [autoOverview, setAutoOverview] = (0, import_react11.useState)(null);
  const [autoLoading, setAutoLoading] = (0, import_react11.useState)(false);
  const [autoError, setAutoError] = (0, import_react11.useState)(null);
  const [autoForm, setAutoForm] = (0, import_react11.useState)(null);
  const [autoSaveBusy, setAutoSaveBusy] = (0, import_react11.useState)(false);
  const [autoSaveError, setAutoSaveError] = (0, import_react11.useState)(null);
  const [autoNotice, setAutoNotice] = (0, import_react11.useState)(null);
  const [expandedTurnKeys, setExpandedTurnKeys] = (0, import_react11.useState)(() => /* @__PURE__ */ new Set());
  const [isWide, setIsWide] = (0, import_react11.useState)(
    () => typeof window === "undefined" || typeof window.matchMedia !== "function" ? true : window.matchMedia("(min-width: 960px)").matches
  );
  const panelRef = (0, import_react11.useRef)(null);
  const dataGenRef = (0, import_react11.useRef)(0);
  const autoReqRef = (0, import_react11.useRef)(0);
  const autoFormDirtyRef = (0, import_react11.useRef)(false);
  const aliveRef = (0, import_react11.useRef)(true);
  const returnFocusRef = (0, import_react11.useRef)(null);
  const tabInteractedRef = (0, import_react11.useRef)(false);
  const explicitIntentRef = (0, import_react11.useRef)(pendingIntent !== null);
  const initialTabSettledRef = (0, import_react11.useRef)(false);
  (0, import_react11.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  (0, import_react11.useEffect)(() => {
    if (initialTabSettledRef.current || tabInteractedRef.current || explicitIntentRef.current) return;
    initialTabSettledRef.current = true;
    setTab(memoryInitialTab(uiMode, null));
  }, [uiMode]);
  (0, import_react11.useEffect)(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query2 = window.matchMedia("(min-width: 960px)");
    const update = () => setIsWide(query2.matches);
    update();
    query2.addEventListener("change", update);
    return () => query2.removeEventListener("change", update);
  }, []);
  const refreshData = (0, import_react11.useCallback)(async (silent = false, generation) => {
    const gen = generation ?? dataGenRef.current;
    if (silent) setRefreshing(true);
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api("/brain/status"),
        api("/engine/overview"),
        api("/brain/snapshot", { method: "POST", body: {} })
      ]);
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setBrainStatus(status);
      setOverview(engineOverview);
      setSnapshot(snap);
      setLoadError(null);
      setDataVersion((value) => value + 1);
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc) => doc.id === current)) return current;
        return null;
      });
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setLoadError(describeError(error));
    } finally {
      if (aliveRef.current && gen === dataGenRef.current && silent) setRefreshing(false);
    }
  }, []);
  const boot = (0, import_react11.useCallback)(async () => {
    const gen = ++dataGenRef.current;
    setLoading(true);
    setMetaError(null);
    setLoadError(null);
    try {
      const info = await api("/meta");
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setMeta(info);
      if (!info.configured) {
        setBrainStatus(null);
        setOverview(null);
        setSnapshot(null);
        setTraceData(null);
        setAutoOverview(null);
        setAutoError(null);
        setAutoForm(null);
        autoFormDirtyRef.current = false;
        return;
      }
      await refreshData(false, gen);
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setMetaError(describeError(error));
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setLoading(false);
    }
  }, [refreshData]);
  (0, import_react11.useEffect)(() => {
    void boot();
  }, [boot]);
  const submitConfig = (0, import_react11.useCallback)(
    async (rawRoot) => {
      setConfigError(null);
      if (!rawRoot) {
        setConfigError("\u8BF7\u586B\u5199\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84\u3002");
        return;
      }
      setConfigBusy(true);
      try {
        await api("/config", { method: "POST", body: { dataRoot: rawRoot } });
        if (!aliveRef.current) return;
        dataGenRef.current += 1;
        setConfigError(null);
        setShowSetup(false);
        setSelectedId(null);
        setHistory(null);
        setHistoryError(null);
        setSearchResult(null);
        setSearchError(null);
        setTraceData(null);
        setAutoOverview(null);
        setAutoError(null);
        setAutoForm(null);
        autoFormDirtyRef.current = false;
        setAutoSaveError(null);
        setAutoNotice(null);
        setBindingResult(null);
        setBindingError(null);
        setNotice("\u6570\u636E\u6839\u5DF2\u4FDD\u5B58\uFF0C\u6B63\u5728\u91CD\u65B0\u8BFB\u53D6 MyBrain \u4E0E Memory Engine \u72B6\u6001\u2026");
        await boot();
      } catch (error) {
        if (aliveRef.current) setConfigError(describeError(error));
      } finally {
        if (aliveRef.current) setConfigBusy(false);
      }
    },
    [boot]
  );
  (0, import_react11.useEffect)(() => {
    const applyIntent = (intent) => {
      takePendingIntent();
      explicitIntentRef.current = true;
      tabInteractedRef.current = true;
      initialTabSettledRef.current = true;
      if (intent.kind === "pending") {
        setTab("proposals");
        setUpdatesOpen(false);
        setShowSetup(false);
        setNotice(null);
        setIntentTick((value) => value + 1);
      } else if (intent.kind === "provenance") {
        setTab("traces");
        setUpdatesOpen(false);
        setShowSetup(false);
        setNotice(null);
        setIntentTraceId(intent.traceId ?? null);
        setIntentTurnKey(intent.turnKey ?? null);
        setIntentTick((value) => value + 1);
      } else if (intent.kind === "setup") {
        setConfigError(null);
        setShowSetup(true);
        setUpdatesOpen(false);
        setTab("settings");
      }
    };
    intentListeners.add(applyIntent);
    const first = takePendingIntent();
    if (first) applyIntent(first);
    return () => {
      intentListeners.delete(applyIntent);
    };
  }, []);
  (0, import_react11.useEffect)(() => {
    if (!intentTurnKey) return;
    setExpandedTurnKeys((current) => {
      if (current.has(intentTurnKey)) return current;
      const next = new Set(current);
      next.add(intentTurnKey);
      return next;
    });
  }, [intentTurnKey]);
  (0, import_react11.useEffect)(() => {
    if (intentTick === 0 || !meta?.configured) return;
    void refreshData(true);
  }, [intentTick, meta?.configured, refreshData]);
  (0, import_react11.useEffect)(() => {
    if (tab !== "traces" || !intentTraceId && !intentTurnKey) return;
    const timer = setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const nodes = root.querySelectorAll("[data-auto-turn-key], [data-trace-id]");
      for (const node of Array.from(nodes)) {
        const matchTurn = intentTurnKey !== null && node.getAttribute("data-auto-turn-key") === intentTurnKey;
        const matchTrace = intentTraceId !== null && node.getAttribute("data-trace-id") === intentTraceId;
        if (matchTurn || matchTrace) {
          try {
            node.scrollIntoView({ block: "nearest" });
          } catch {
          }
          break;
        }
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [tab, intentTraceId, intentTurnKey, traceData, autoOverview]);
  (0, import_react11.useEffect)(() => {
    if (!meta?.configured) return;
    const q = query.trim();
    if (!q) {
      setSearchResult(null);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let cancelled = false;
    const gen = dataGenRef.current;
    setSearching(true);
    setSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const result = await api("/brain/search", {
          method: "POST",
          body: buildMemorySearchRequest(q, scopeFilter, statusFilter)
        });
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearchResult(result);
      } catch (error) {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) {
          setSearchResult(null);
          setSearchError(describeError(error));
        }
      } finally {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearching(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, scopeFilter, statusFilter, meta?.configured, dataVersion]);
  const templates = Array.isArray(snapshot?.templates) ? snapshot.templates : [];
  const templateName = (0, import_react11.useCallback)(
    (key) => templateNameOf(templates, key),
    [templates]
  );
  const documents = (0, import_react11.useMemo)(() => sortDocumentsByUpdated(snapshot), [snapshot]);
  const filteredDocuments = (0, import_react11.useMemo)(
    () => filterMemoryDocuments(documents, { scopeFilter, statusFilter, categoryFilter }),
    [documents, scopeFilter, statusFilter, categoryFilter]
  );
  const hasQuery = query.trim().length > 0;
  const listItems = (0, import_react11.useMemo)(
    () => buildMemoryListItems({ hasQuery, searchResult, filteredDocuments, categoryFilter }),
    [hasQuery, searchResult, filteredDocuments, categoryFilter]
  );
  const overviewModel = (0, import_react11.useMemo)(() => buildMemoryOverview(snapshot), [snapshot]);
  const selectedDoc = (0, import_react11.useMemo)(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId);
      if (hit) return hit;
      const listed = listItems.find((item) => item?.doc?.id === selectedId);
      if (listed?.doc) return listed.doc;
    }
    if (!isWide) return null;
    return listItems[0]?.doc ?? null;
  }, [documents, selectedId, listItems, isWide]);
  const pendingProposals = (0, import_react11.useMemo)(() => selectPendingProposals(snapshot), [snapshot]);
  const reviewedProposals = (0, import_react11.useMemo)(() => selectReviewedProposals(snapshot), [snapshot]);
  const learningActivities = (0, import_react11.useMemo)(
    () => buildLearningActivities({ candidates: autoOverview?.candidates, proposals: snapshot, notes: autoOverview?.notes }),
    [autoOverview, snapshot]
  );
  const selectDoc = (0, import_react11.useCallback)((id) => {
    setSelectedId(id);
    setHistory(null);
    setHistoryError(null);
    setEditor(null);
    setEditorError(null);
  }, []);
  const openHistory = (0, import_react11.useCallback)(async (docId) => {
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
  const startCreate = (0, import_react11.useCallback)(() => {
    setEditor(buildEditorCreateState(templates));
    setEditorError(null);
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("active");
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    setUpdatesOpen(false);
    setShowSetup(false);
    setConfigError(null);
    setTab("memories");
  }, [templates]);
  const startEdit = (0, import_react11.useCallback)((doc) => {
    setEditor(buildEditorEditState(doc));
    setEditorError(null);
  }, []);
  const saveEditor = (0, import_react11.useCallback)(async () => {
    if (!editor) return;
    const title = editor.title.trim();
    const validationError = validateEditorState(editor);
    if (validationError) {
      setEditorError(validationError);
      return;
    }
    const payload = buildDocumentSavePayload(editor);
    setSaving(true);
    setEditorError(null);
    try {
      const result = await api("/brain/document/save", { method: "POST", body: payload });
      if (!aliveRef.current) return;
      const doc = result?.document;
      setEditor(null);
      setNotice(describeDocumentSaveNotice(result, title));
      if (doc?.id) setSelectedId(doc.id);
      setHistory(null);
      await refreshData(true);
    } catch (error) {
      if (aliveRef.current) setEditorError(describeError(error));
    } finally {
      if (aliveRef.current) setSaving(false);
    }
  }, [editor, refreshData]);
  const reviewProposal = (0, import_react11.useCallback)(
    async (proposal, decision, resolution) => {
      setReviewBusy(`${decision}:${proposal.id}`);
      setReviewError(null);
      setNotice(null);
      try {
        const body = buildProposalReviewBody(proposal.id, decision, resolution);
        const result = await api("/brain/proposal/review", { method: "POST", body });
        if (!aliveRef.current) return;
        const outcome = describeProposalReviewResult(proposal.id, proposal.proposed?.title ?? "", result);
        setConflictId(outcome.conflictId);
        setNotice(outcome.notice);
        await refreshData(true);
      } catch (error) {
        if (aliveRef.current) setReviewError(describeError(error));
      } finally {
        if (aliveRef.current) setReviewBusy(null);
      }
    },
    [refreshData]
  );
  const loadTraces = (0, import_react11.useCallback)(async () => {
    const gen = dataGenRef.current;
    setTraceLoading(true);
    setTraceError(null);
    try {
      const result = await api("/engine/traces", { method: "POST", body: { limit: 30 } });
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) });
    } catch (error) {
      if (aliveRef.current && gen === dataGenRef.current) {
        setTraceError(describeError(error));
        setTraceData(null);
      }
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setTraceLoading(false);
    }
  }, []);
  (0, import_react11.useEffect)(() => {
    if (tab === "traces" && meta?.configured) void loadTraces();
  }, [tab, meta?.configured, loadTraces, intentTick]);
  const loadAutoOverview = (0, import_react11.useCallback)(async (initial = false) => {
    const req = ++autoReqRef.current;
    if (initial) setAutoLoading(true);
    try {
      const result = await fetchAutoOverview();
      if (!aliveRef.current || req !== autoReqRef.current) return;
      setAutoOverview(result ?? null);
      setAutoError(null);
      if (result && typeof result === "object" && !autoFormDirtyRef.current) {
        setAutoForm((current) => autoFormFromSettings(result.settings, current));
      }
    } catch (error) {
      if (aliveRef.current && req === autoReqRef.current) setAutoError(describeError(error));
    } finally {
      if (aliveRef.current && req === autoReqRef.current) setAutoLoading(false);
    }
  }, []);
  (0, import_react11.useEffect)(() => {
    if (!meta?.configured) return;
    let ticks = 0;
    let inFlight = false;
    const run = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await loadAutoOverview(false);
      } finally {
        inFlight = false;
      }
    };
    void loadAutoOverview(true);
    const timer = setInterval(() => {
      ticks += 1;
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && ticks % 5 !== 0) return;
      void run();
    }, 2e3);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        ticks = 0;
        void run();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      autoReqRef.current += 1;
    };
  }, [tab, meta?.configured, loadAutoOverview]);
  const persistAutoSettings = (0, import_react11.useCallback)(async (form) => {
    if (!form || autoSaveBusy) return;
    const days = parseRetentionDays(form.retentionDays);
    if (days === null) {
      setAutoSaveError("\u4FDD\u7559\u5929\u6570\u5FC5\u987B\u662F 1\u2013365 \u7684\u6574\u6570\u3002");
      return;
    }
    setAutoSaveBusy(true);
    setAutoSaveError(null);
    setAutoNotice(null);
    try {
      const body = buildAutoSettingsPayload(form, autoOverview?.settings?.revision);
      const result = await api("/auto/settings", { method: "POST", body });
      if (!aliveRef.current) return;
      const saved = result?.settings;
      if (saved) {
        setAutoOverview((prev) => prev ? { ...prev, settings: saved } : prev);
        autoFormDirtyRef.current = false;
        setAutoForm((current) => autoFormFromSettings(saved, current));
      }
      setAutoNotice("\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\u3002");
      await loadAutoOverview(false);
    } catch (error) {
      if (aliveRef.current) {
        const message = describeError(error);
        setAutoSaveError(
          /revision|conflict|expected|修订|冲突|版本/i.test(message) ? `${message} \u8BBE\u7F6E\u53EF\u80FD\u5DF2\u88AB\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u8BD5\u3002` : message
        );
      }
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false);
    }
  }, [autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview]);
  const saveAutoSettings = (0, import_react11.useCallback)(async () => {
    if (!autoForm) return;
    await persistAutoSettings(autoForm);
  }, [autoForm, persistAutoSettings]);
  const saveAutoPropose = (0, import_react11.useCallback)(async (next) => {
    if (!autoForm || autoSaveBusy) return;
    const previousForm = autoForm;
    const wasDirty = autoFormDirtyRef.current;
    const optimistic = { ...previousForm, autoPropose: next };
    autoFormDirtyRef.current = true;
    setAutoForm(optimistic);
    setAutoSaveBusy(true);
    setAutoSaveError(null);
    setAutoNotice(null);
    try {
      const body = buildAutoProposeSettingsPayload(next, autoOverview?.settings?.revision);
      const result = await api("/auto/settings", { method: "POST", body });
      if (!aliveRef.current) return;
      const saved = result?.settings;
      if (saved && typeof saved === "object") {
        setAutoOverview((prev) => prev ? { ...prev, settings: saved } : prev);
        const merged = {
          ...optimistic,
          autoPropose: typeof saved.autoPropose === "boolean" ? saved.autoPropose : next
        };
        const canonical = autoFormFromSettings(saved, merged);
        autoFormDirtyRef.current = JSON.stringify(canonical) !== JSON.stringify(merged);
        setAutoForm(merged);
      } else {
        autoFormDirtyRef.current = wasDirty;
      }
      setAutoNotice("\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\u3002");
      await loadAutoOverview(false);
    } catch (error) {
      if (aliveRef.current) {
        autoFormDirtyRef.current = wasDirty;
        setAutoForm(previousForm);
        const message = describeError(error);
        setAutoSaveError(
          /revision|conflict|expected|修订|冲突|版本/i.test(message) ? `${message} \u8BBE\u7F6E\u53EF\u80FD\u5DF2\u88AB\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u8BD5\u3002` : message
        );
      }
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false);
    }
  }, [autoForm, autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview]);
  const toggleAutoMemory = saveAutoPropose;
  const lookupBinding = (0, import_react11.useCallback)(async () => {
    const conversationId = bindingConvId.trim();
    if (!conversationId) {
      setBindingError("\u8BF7\u8F93\u5165\u4F1A\u8BDD ID\u3002");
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
  const manualRefresh = (0, import_react11.useCallback)(async () => {
    if (!meta?.configured) {
      await boot();
      return;
    }
    setNotice(null);
    await refreshData(true);
    if (tab === "traces") await Promise.all([loadTraces(), loadAutoOverview(true)]);
  }, [meta?.configured, boot, refreshData, tab, loadTraces, loadAutoOverview]);
  const configured = Boolean(meta?.configured);
  const showTabs = !loading && !metaError && configured;
  const effectiveTab = showTabs ? tab : "overview";
  const autoSettings = autoOverview?.settings;
  const autoTurns = Array.isArray(autoOverview?.turns) ? [...autoOverview.turns].filter((turn) => turn && typeof turn === "object").sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a))) : [];
  const autoPaused = autoOverview?.paused === true;
  const autoNativeOnline = autoOverview ? autoOverview.native === true && autoOverview.nativeTurnInjection === true : false;
  const autoKnowledgeAvailable = autoOverview?.knowledgeAvailable === true;
  const autoStatus = autoOverview?.status ?? null;
  const autoEngineState = autoStatus?.state ?? overview?.status?.state;
  const autoEngineVersion = autoStatus?.version ?? overview?.status?.version ?? "0.1.0";
  const autoSettingsRev = autoSettings?.revision ?? overview?.settings?.revision;
  const autoRecallOn = autoOverview?.settings ? autoSettings?.autoRecall !== false : Boolean(overview?.settings?.autoRecall);
  const autoRecallBudget = autoOverview?.settings ? autoSettings?.contextBudget : overview?.settings?.contextBudget;
  const autoRecallItems = autoOverview?.settings ? autoSettings?.maxRecallItems : overview?.settings?.maxRecallItems;
  const settingsForm = autoForm ?? autoFormFromSettings(autoSettings);
  const editAutoForm = (patch) => {
    autoFormDirtyRef.current = true;
    setAutoSaveError(null);
    setAutoNotice(null);
    setAutoForm((current) => ({ ...current ?? autoFormFromSettings(autoSettings), ...patch }));
  };
  const clearFilters = () => {
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("active");
  };
  const clearSearchAndFilters = () => {
    clearFilters();
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
  };
  const backToList = () => {
    setSelectedId(null);
    if (editor) {
      setEditor(null);
      setEditorError(null);
    }
  };
  const detailActive = Boolean(selectedDoc);
  const filtersActive = memoryFiltersActive({ categoryFilter, scopeFilter, statusFilter });
  const showWorkspaceList = listItems.length > 0 && (isWide || !detailActive);
  const entriesCountForCreate = documents.length;
  const selectTab = (next) => {
    tabInteractedRef.current = true;
    initialTabSettledRef.current = true;
    if (next !== "settings") {
      setShowSetup(false);
      setConfigError(null);
    }
    if (next === "memories") setUpdatesOpen(false);
    if (next !== tab) setTab(next);
  };
  const closeSetup = () => {
    setShowSetup(false);
    setConfigError(null);
    setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const selector = meta?.configured ? '[data-nwm-action="edit-config"]' : '[data-nwm-action="setup-root"]';
      const target = root.querySelector(selector);
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
  };
  const openMemories = (filter, focusSelector) => {
    returnFocusRef.current = focusSelector;
    setCategoryFilter(filter);
    setScopeFilter("all");
    setStatusFilter("active");
    setSelectedId(null);
    setUpdatesOpen(false);
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    if (!editor?.dirty) {
      setEditor(null);
      setEditorError(null);
    }
    setShowSetup(false);
    setConfigError(null);
    setTab("memories");
  };
  const openPendingProposals = () => {
    returnFocusRef.current = '[data-nwm-stat="pending"]';
    setUpdatesOpen(false);
    setTab("proposals");
  };
  const openUpdates = () => {
    returnFocusRef.current = '[data-nwm-entry="updates"]';
    setSelectedId(null);
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    setShowSetup(false);
    setConfigError(null);
    setUpdatesOpen(true);
    setTab("memories");
  };
  const openDocumentFromUpdates = (id) => {
    if (editor?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u8BB0\u5FC6\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u4FEE\u6539\u65F6\u95F4\u89C6\u56FE\u5C06\u79BB\u5F00\u5F53\u524D\u8349\u7A3F\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setSelectedId(id);
    setEditor(null);
    setEditorError(null);
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("all");
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    setHistory(null);
    setHistoryError(null);
    setUpdatesOpen(false);
    setTab("memories");
  };
  const openTracesFromUpdates = () => {
    setUpdatesOpen(false);
    setTab("traces");
  };
  const handleRootKeyDown = (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (editor) return;
    if (showSetup) {
      event.preventDefault();
      closeSetup();
      return;
    }
    if (tab === "memories" && updatesOpen) {
      event.preventDefault();
      setUpdatesOpen(false);
      return;
    }
    if (tab === "memories" && selectedId && !isWide) {
      event.preventDefault();
      backToList();
      return;
    }
    if (tab !== "overview" && configured) {
      event.preventDefault();
      setTab("overview");
    }
  };
  (0, import_react11.useEffect)(() => {
    const root = panelRef.current;
    if (!root) return;
    if (tab === "overview" && !loading && !metaError) {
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
    }
  }, [tab, loading, metaError]);
  (0, import_react11.useEffect)(() => {
    if (!showSetup) return;
    const timer = setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const target = root.querySelector('[data-nwm-field="data-root"]') ?? root.querySelector("[data-nwm-setup] button:not([disabled])");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [showSetup]);
  const showNotices = showTabs && !(loadError && !snapshot);
  const bodyFill = showTabs && tab === "memories" && !updatesOpen && !(loadError && !snapshot);
  const headerTabs = showTabs ? memoryTabsForMode(uiMode, overviewModel.pending) : void 0;
  const showHeaderBack = showTabs && (effectiveTab === "settings" || uiMode === "user" && effectiveTab === "memories");
  const headerActions = /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
      IconButton3,
      {
        label: refreshing ? "\u5237\u65B0\u4E2D" : "\u5237\u65B0",
        icon: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(import_dsh_client_ui_primitives13.IconRefreshOutlineRegular, { size: 16 }),
        onClick: () => void manualRefresh(),
        disabled: refreshing || Boolean(metaError) || loading
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
      IconButton3,
      {
        label: "\u8BB0\u5FC6\u8BBE\u7F6E",
        icon: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(MemoryGearGlyph, { size: 17 }),
        onClick: () => selectTab("settings"),
        "data-nwm-open-settings": "",
        disabled: !showTabs || Boolean(metaError)
      }
    ),
    showTabs && (effectiveTab === "overview" || uiMode === "developer" && effectiveTab === "memories") ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
      Button3,
      {
        variant: "primary",
        size: "md",
        "data-nwm-action": "new-memory",
        onClick: startCreate,
        disabled: !snapshot,
        icon: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(import_dsh_client_ui_primitives13.IconPlusOutlineRegular, { size: 16 }),
        children: entriesCountForCreate === 0 ? "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6" : "\u65B0\u5EFA\u8BB0\u5FC6"
      }
    ) : null
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
    PageShell2,
    {
      className: "nwm-root",
      "data-workbench-memory-panel": "",
      "data-nwm-ui-mode": uiMode,
      "data-nwm-root-source": meta?.rootSource ?? void 0,
      "data-nwm-root-locked": meta?.rootLocked === true ? "" : void 0,
      onKeyDown: handleRootKeyDown,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { ref: panelRef, className: "nwm-shell", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-memory/src/client/index.tsx:1067:7:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            PageHeader2,
            {
              title: "\u8BB0\u5FC6",
              titleId: "nwm-title",
              back: showHeaderBack ? {
                label: "\u8FD4\u56DE\u8BB0\u5FC6\u9996\u9875",
                onClick: () => selectTab("overview"),
                data: { "data-nwm-header-back": "overview" }
              } : void 0,
              tabs: headerTabs,
              activeTab: effectiveTab,
              onTabChange: (key) => selectTab(key),
              tabsLabel: "\u8BB0\u5FC6\u9875\u9762\u5BFC\u822A",
              actions: headerActions
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            PageBody2,
            {
              id: `nwm-panel-${effectiveTab}`,
              "data-nwm-panel": effectiveTab,
              fill: bodyFill,
              className: "nwm-body",
              children: loading ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(MemoryLoadingView, { variant: tab === "memories" ? "entries" : "overview" }) : metaError ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(MemoryErrorView, { title: "\u8BB0\u5FC6\u672A\u8FDE\u63A5", message: metaError, onRetry: () => void boot() }) : !configured ? showSetup ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                SetupView,
                {
                  meta,
                  locked: meta?.rootLocked === true,
                  busy: configBusy,
                  error: configError,
                  onSave: (value) => void submitConfig(value),
                  onCancel: closeSetup
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                MemoryUnconfiguredView,
                {
                  locked: meta?.rootLocked === true,
                  onOpenSetup: () => {
                    setConfigError(null);
                    setShowSetup(true);
                  }
                }
              ) : loadError && !snapshot ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(MemoryErrorView, { title: "\u8BFB\u53D6\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u5931\u8D25", message: loadError, onRetry: () => void refreshData(true) }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
                showNotices && notice ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  Banner2,
                  {
                    tone: "info",
                    role: "status",
                    action: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Pressable3, { className: "wb-link", onClick: () => setNotice(null), "aria-label": "\u5173\u95ED\u63D0\u793A", children: "\u5173\u95ED" }),
                    children: notice
                  }
                ) : null,
                showNotices && loadError ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
                  Banner2,
                  {
                    tone: "error",
                    role: "alert",
                    action: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void refreshData(true), children: "\u91CD\u8BD5" }),
                    children: [
                      "\u5237\u65B0\u5931\u8D25\uFF1A",
                      loadError
                    ]
                  }
                ) : null,
                tab === "overview" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  MemoryOverview,
                  {
                    model: overviewModel,
                    mode: uiMode,
                    canCreate: Boolean(snapshot),
                    onStartCreate: startCreate,
                    onOpenEntries: () => openMemories("all", '[data-nwm-stat="entries"]'),
                    onOpenCases: () => openMemories("case", '[data-nwm-stat="cases"]'),
                    onOpenPending: openPendingProposals,
                    onOpenCategory: (key) => openMemories(key, `[data-nwm-category="${key}"]`),
                    onOpenUpdates: openUpdates
                  }
                ) : null,
                tab === "memories" && updatesOpen ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  MemoryUpdatesView,
                  {
                    model: overviewModel,
                    onOpenDocument: openDocumentFromUpdates,
                    onOpenTraces: openTracesFromUpdates,
                    onBack: () => setUpdatesOpen(false),
                    onRetry: () => void refreshData(true)
                  }
                ) : null,
                tab === "memories" && !updatesOpen ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  MemoriesView,
                  {
                    uiMode,
                    query,
                    setQuery,
                    searching,
                    categoryFilter,
                    setCategoryFilter,
                    scopeFilter,
                    setScopeFilter,
                    statusFilter,
                    setStatusFilter,
                    filtersActive,
                    hasQuery,
                    clearSearchAndFilters,
                    clearFilters,
                    searchError,
                    searchResult,
                    listItems,
                    filteredDocuments,
                    documents,
                    isWide,
                    showWorkspaceList,
                    selectedDoc,
                    selectDoc,
                    startCreate,
                    startEdit,
                    openHistory,
                    historyLoading,
                    historyError,
                    history,
                    backToList,
                    templateName
                  }
                ) : null,
                tab === "proposals" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  ProposalsView,
                  {
                    uiMode,
                    reviewError,
                    pendingProposals,
                    reviewedProposals,
                    reviewBusy,
                    conflictId,
                    reviewProposal
                  }
                ) : null,
                tab === "traces" ? uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  DeveloperTracesView,
                  {
                    intentTurnKey,
                    intentTraceId,
                    loadAutoOverview,
                    autoLoading,
                    autoOverview,
                    autoNativeOnline,
                    autoPaused,
                    autoSettings,
                    settingsForm,
                    autoKnowledgeAvailable,
                    autoError,
                    autoTurns,
                    autoForm,
                    autoSaveBusy,
                    editAutoForm,
                    saveAutoSettings,
                    autoSaveError,
                    autoNotice,
                    bindingConvId,
                    setBindingConvId,
                    lookupBinding,
                    bindingLoading,
                    bindingError,
                    bindingResult,
                    loadTraces,
                    traceLoading,
                    traceError,
                    traceData
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  UserTracesView,
                  {
                    settingsForm,
                    autoForm,
                    autoSaveBusy,
                    toggleAutoMemory,
                    autoError,
                    autoSaveError,
                    autoNotice,
                    pendingProposals,
                    openPendingProposals,
                    autoLoading,
                    autoOverview,
                    learningActivities,
                    expandedTurnKeys,
                    setExpandedTurnKeys,
                    intentTurnKey,
                    autoTurns,
                    editAutoForm,
                    saveAutoSettings
                  }
                ) : null,
                tab === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  MemorySettingsView,
                  {
                    uiMode,
                    setUiMode,
                    meta,
                    showSetup,
                    setShowSetup,
                    setConfigError,
                    configBusy,
                    configError,
                    submitConfig,
                    closeSetup,
                    brainStatus,
                    pendingProposals,
                    autoOverview,
                    autoEngineState,
                    autoEngineVersion,
                    autoNativeOnline,
                    autoRecallOn,
                    autoRecallBudget,
                    autoRecallItems,
                    autoSettingsRev,
                    autoSettings,
                    settingsForm,
                    autoForm,
                    autoSaveBusy,
                    autoSaveError,
                    autoNotice,
                    autoError,
                    editAutoForm,
                    saveAutoSettings,
                    bindingConvId,
                    setBindingConvId,
                    lookupBinding,
                    bindingLoading,
                    bindingError,
                    bindingResult
                  }
                ) : null
              ] })
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          MemoryEditorSheet,
          {
            editor,
            setEditor,
            editorError,
            setEditorError,
            saving,
            saveEditor,
            templates,
            uiMode,
            templateName
          }
        )
      ]
    }
  );
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const releaseShared = acquireSharedStyle();
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "no996-workbench-memory");
    style.textContent = panel_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
      releaseShared();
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
          label: () => "\u8BB0\u5FC6"
        },
        MemoryGlyph
      )
    ),
    "workbench-memory: sidebar entry"
  );
  ctx.effect(() => () => disposeMemorySessionEntries(), "workbench-memory: session store");
  const openMain = (intent) => {
    publishIntent(intent);
    try {
      if (ctx.layout && typeof ctx.layout.selectPanel === "function") ctx.layout.selectPanel(PANEL_KEY);
    } catch {
    }
  };
  const memoryActivities = [
    { id: "no996.memory.summary", order: 140, title: "\u8BB0\u5FC6" },
    { id: "memory-recall", order: 150, title: "\u53EC\u56DE" },
    { id: "memory-run", order: 160, title: "\u8FD0\u884C" }
  ];
  ctx.inject(["sessionPanelActivities"], (scope) => {
    for (const activity of memoryActivities) {
      scope.effect(
        () => scope.sessionPanelActivities.register({
          id: activity.id,
          order: activity.order,
          title: () => activity.title,
          showOnIsland: false,
          observe: (sessionId) => memoryActivityObservable(activity.id, sessionId, openMain)
        }),
        `workbench-memory: ${activity.id} activity`
      );
    }
  });
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.session.panel.activity.item.actions",
      () => ctx.slots.register(
        {
          name: "conversation.session.panel.activity.item.actions",
          key: "no996.memory.summary"
        },
        MemoryAutoActions
      )
    ),
    "workbench-memory: memory activity actions"
  );
  for (const entry of [
    { key: "no996.memory.summary", component: MemoryActivityContent, inject: () => ({ openMain }) },
    { key: "memory-recall", component: RecallActivityContent, inject: () => ({}) },
    { key: "memory-run", component: RunActivityContent, inject: () => ({ openMain }) }
  ]) {
    ctx.effect(
      () => ctx.slots.inject(
        "conversation.session.panel.activity.item.content",
        () => ctx.slots.register(
          {
            name: "conversation.session.panel.activity.item.content",
            key: entry.key,
            inject: entry.inject
          },
          entry.component
        )
      ),
      `workbench-memory: ${entry.key} content`
    );
  }
  const InputToggle = (props) => /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(MemoryInputToggle, { ...props });
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.input.right",
      () => ctx.slots.register(
        {
          name: "conversation.input.right",
          id: "no996.memory.toggle",
          order: 80
        },
        InputToggle
      )
    ),
    "workbench-memory: composer memory toggle"
  );
}
return module.exports; } });

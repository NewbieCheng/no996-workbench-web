// src/host.js
import { readFile as readFile6, stat as stat4 } from "node:fs/promises";

// src/server/config.js
var name = "no996-workbench-knowledge";
var inject = ["webServer", "connection"];
var PLUGIN_ID = "no996-workbench-knowledge";
var PLUGIN_VERSION = "0.4.0";
var API_PREFIX = "/api/workbench-knowledge";
var DATA_ROOT_ENV = "WORKBENCH_KNOWLEDGE_DATA_ROOT";
var WORKBENCH_DATA_ENV = "NO996_WORKBENCH_DATA_ROOT";
var FALLBACK_WORKBENCH_DATA_ENV = "WORKBENCH_DATA_ROOT";
var SETTINGS_DIR_ENV = "NO996_KNOWLEDGE_SETTINGS_DIR";
var LIBRARY_DIRNAME = "\u8D85\u7EA7AI\u52A9\u7406";
var META_DIR = ".no996";
var SKILLS_DIR = "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93";
var ARCHIVE_DIR = "10-\u5386\u53F2\u5F52\u6863";
var LOCK_FILE = "host.lock";
var STATE_FILE = "knowledge-state.json";
var MAX_CHANGES = 200;
var MAX_DRAFTS = 10;
var BRIDGE_SERVICE = "no996KnowledgeV1";
var BRIDGE_CONTRACT_VERSION = 1;
var KNOWLEDGE_BRIDGE_SERVICE = BRIDGE_SERVICE;
var KNOWLEDGE_BRIDGE_VERSION = BRIDGE_CONTRACT_VERSION;
var KNOWLEDGE_DOC_ID_PREFIX = "kb:";
var KNOWLEDGE_INBOX_PREFIX = "03-\u6536\u96C6\u7BB1/";
var KNOWLEDGE_COLLECTION_DIR = "03-\u6536\u96C6\u7BB1/03-\u804A\u5929\u8BB0\u5F55";
var KNOWLEDGE_COLLECTION_DEDUPE_PREFIX = "memory:";
var BRIDGE_DEFAULT_LIMIT = 5;
var BRIDGE_MAX_LIMIT = 50;
var BRIDGE_MAX_QUERY_CHARS = 200;
var BRIDGE_MAX_TURN_KEY = 200;
var BRIDGE_MAX_SESSION_ID = 200;
var BRIDGE_MAX_COLLECTION_TITLE = 60;
var BRIDGE_MAX_COLLECTION_CONTENT = 4e3;
var BRIDGE_MAX_COLLECTION_SOURCES = 20;
var BRIDGE_MAX_EXCERPT_CHARS = 240;
var BRIDGE_MAX_HASH_BYTES = 8 * 1024 * 1024;
var BRIDGE_MAX_CANDIDATES = 200;
var MAX_BODY_BYTES = 2 * 1024 * 1024;
var MAX_TEXT_BYTES = 1024 * 1024;
var MAX_IMAGE_BYTES = 8 * 1024 * 1024;
var MAX_WAIT_MS = 25e3;
var DEFAULT_POLL_MS = 2500;
var DEBOUNCE_MS = 120;
var TEXT_EXT = /* @__PURE__ */ new Set([".md", ".markdown", ".txt", ".json", ".jsonl", ".yaml", ".yml", ".csv"]);
var EDITABLE_EXT = /* @__PURE__ */ new Set([".md", ".markdown", ".txt", ".json", ".jsonl", ".yaml", ".yml", ".csv"]);
var IMAGE_MIME = /* @__PURE__ */ new Map([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".webp", "image/webp"],
  [".avif", "image/avif"],
  [".bmp", "image/bmp"],
  [".svg", "image/svg+xml"]
]);
var SKIP_DIRS = /* @__PURE__ */ new Set([META_DIR, ".git", "node_modules"]);
var SKIP_DIRS_LOWER = new Set([...SKIP_DIRS].map((entry) => entry.toLowerCase()));
var RESERVED_OBJECT_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
var MARKDOWN_EXT = /* @__PURE__ */ new Set([".md", ".markdown"]);
var MAX_BOOTSTRAP_JOBS = 30;
var MAX_TURN_SOURCES = 500;
var MAX_TURN_SOURCE_ITEMS = 100;
var TOP_DIRS = [
  { name: "00-\u603B\u63A7\u53F0", desc: "\u6211\u8981\u53BB\u54EA\u91CC\uFF1F\u76EE\u6807\u3001\u8D1F\u8D23\u4EBA\u3001\u4E0B\u4E00\u6B65\u3001\u6700\u65B0\u4EA4\u4ED8\u5165\u53E3", children: ["01-\u6218\u7565\u4E0E\u65B9\u5411", "02-\u5E74\u5EA6\u76EE\u6807", "03-\u5B63\u5EA6\u4E0E\u6708\u5EA6\u8BA1\u5212", "04-\u4EFB\u52A1\u4E0E\u5F85\u529E", "05-\u9879\u76EE\u7BA1\u7406", "06-\u91CD\u8981\u51B3\u7B56", "07-\u7ECF\u8425\u6570\u636E", "08-\u7CFB\u7EDF\u7BA1\u7406\u89C4\u5219"] },
  { name: "01-\u5173\u4E8E\u6211", desc: "\u6211\u662F\u8C01\uFF1F\u957F\u671F\u4E8B\u5B9E\u3001\u539F\u5219\u3001\u5199\u4F5C\u4E0E\u534F\u4F5C\u504F\u597D", children: ["01-\u4E2A\u4EBA\u6863\u6848", "02-\u4EBA\u751F\u7ECF\u5386", "03-\u804C\u4E1A\u4E0E\u9879\u76EE\u7ECF\u5386", "04-\u4EF7\u503C\u89C2\u4E0E\u539F\u5219", "05-\u601D\u7EF4\u4E0E\u5224\u65AD\u65B9\u5F0F", "06-\u80FD\u529B\u4E0E\u8D44\u6E90", "07-\u8868\u8FBE\u4E0E\u5199\u4F5C\u98CE\u683C", "08-\u5DE5\u4F5C\u4E60\u60EF\u4E0E\u504F\u597D", "09-\u4EBA\u8109\u4E0E\u793E\u4F1A\u5173\u7CFB"] },
  { name: "02-\u7528\u6237\u4E0E\u5BA2\u6237", desc: "\u6211\u4E3A\u8C01\u670D\u52A1\uFF1F\u5BA2\u6237\u6863\u6848\u3001\u9700\u6C42\u3001\u627F\u8BFA\u4E0E\u53CD\u9988", children: ["01-\u7528\u6237\u753B\u50CF", "02-\u7528\u6237\u9700\u6C42\u4E0E\u75DB\u70B9", "03-\u7528\u6237\u539F\u8BDD\u4E0E\u53CD\u9988", "04-\u7528\u6237\u884C\u4E3A\u4E0E\u6570\u636E", "05-\u5BA2\u6237\u6863\u6848", "06-\u5BA2\u6237\u6C9F\u901A\u8BB0\u5F55", "07-\u6210\u4EA4\u4E0E\u6D41\u5931\u5206\u6790", "08-\u7528\u6237\u6D1E\u5BDF"] },
  { name: "03-\u6536\u96C6\u7BB1", desc: "\u6700\u8FD1\u6536\u5230\u4E86\u4EC0\u4E48\uFF1F\u5F85\u6574\u7406\u3001\u6765\u6E90\u672A\u660E\u7684\u8D44\u6599", children: ["01-\u968F\u624B\u8BB0\u5F55", "02-\u5F55\u97F3\u4E0E\u8F6C\u5199", "03-\u804A\u5929\u8BB0\u5F55", "04-\u6587\u7AE0\u4E0E\u94FE\u63A5", "05-\u56FE\u7247\u4E0E\u622A\u56FE", "06-\u6587\u4EF6\u4E0E\u8D44\u6599", "07-\u5F85\u786E\u8BA4\u4E0E\u5F85\u5206\u7C7B"] },
  { name: "04-\u4E1A\u52A1\u9879\u76EE", desc: "\u6B63\u5728\u63A8\u8FDB\u4EC0\u4E48\uFF1F\u6267\u884C\u3001\u4F1A\u8BAE\u3001\u4EA4\u4ED8\u4E0E\u590D\u76D8", children: ["01-\u54C1\u724C\u4E0E\u5E02\u573A", "02-\u7528\u6237\u8FD0\u8425", "03-\u4EA7\u54C1\u4E0E\u670D\u52A1", "04-\u5BA2\u6237\u4EA4\u4ED8", "05-\u9500\u552E\u4E0E\u6E20\u9053", "06-\u6280\u672F\u4E0E\u7814\u53D1", "07-\u5546\u52A1\u5408\u4F5C", "08-\u516C\u53F8\u7ECF\u8425\u4E0E\u7BA1\u7406", "09-\u65B0\u4E1A\u52A1\u63A2\u7D22"] },
  { name: "05-\u5B66\u4E60\u4E0E\u60C5\u62A5", desc: "\u5916\u90E8\u6709\u54EA\u4E9B\u503C\u5F97\u5173\u6CE8\u7684\u4FE1\u606F\uFF0C\u4FDD\u7559\u539F\u6587\u51FA\u5904", children: ["01-\u4E13\u4E1A\u793E\u7FA4\u4E0E\u534F\u4F1A", "02-\u4ED8\u8D39\u8BFE\u7A0B", "03-\u4E66\u7C4D\u4E0E\u9605\u8BFB", "04-\u884C\u4E1A\u7814\u7A76", "05-\u5546\u4E1A\u60C5\u62A5", "06-\u5BF9\u6807\u7814\u7A76", "07-AI\u524D\u6CBF\u52A8\u6001", "08-\u4F18\u79C0\u5546\u4E1A\u6848\u4F8B", "09-\u5916\u90E8\u4E13\u5BB6\u4E0E\u89C2\u70B9"] },
  { name: "06-\u77E5\u8BC6\u4E0E\u65B9\u6CD5\u8BBA", desc: "\u5DF2\u7ECF\u638C\u63E1\u4E86\u4EC0\u4E48\uFF1F\u65B9\u6CD5\u3001\u9002\u7528\u6761\u4EF6\u4E0E\u9A8C\u8BC1\u7ED3\u679C", children: ["01-\u5546\u4E1A\u8BA4\u77E5\u4E0E\u6218\u7565", "02-AI\u5E94\u7528\u4E0E\u843D\u5730", "03-\u54C1\u724C\u4E0E\u5B9A\u4F4D", "04-\u5185\u5BB9\u521B\u4F5C", "05-\u6D41\u91CF\u4E0E\u83B7\u5BA2", "06-\u7528\u6237\u8FD0\u8425", "07-\u9500\u552E\u4E0E\u6210\u4EA4", "08-\u4EA7\u54C1\u4E0E\u670D\u52A1\u8BBE\u8BA1", "09-\u54A8\u8BE2\u4E0E\u4EA4\u4ED8", "10-\u8FD0\u8425\u4E0E\u4EA4\u4ED8\u8D28\u91CF", "11-\u7EC4\u7EC7\u4E0E\u7BA1\u7406", "12-\u601D\u7EF4\u6A21\u578B\u4E0E\u51B3\u7B56"] },
  { name: "07-\u5185\u5BB9\u8D44\u4EA7", desc: "\u53EF\u590D\u7528\u7684\u5185\u5BB9\u3001\u6545\u4E8B\u3001\u6848\u4F8B\u4E0E\u89C6\u89C9\u7D20\u6750", children: ["01-\u6545\u4E8B\u5E93", "02-\u89C2\u70B9\u4E0E\u8BA4\u77E5\u5E93", "03-\u6848\u4F8B\u5E93", "04-\u91D1\u53E5\u4E0E\u8868\u8FBE\u5E93", "05-\u9009\u9898\u5E93", "06-\u6807\u9898\u4E0E\u5F00\u5934\u5E93", "07-\u7206\u6B3E\u7D20\u6750\u5E93", "08-\u56FE\u6587\u5185\u5BB9\u5E93", "09-\u89C6\u9891\u5185\u5BB9\u5E93", "10-\u76F4\u64AD\u4E0E\u6F14\u8BB2\u5E93", "11-\u56FE\u7247\u4E0E\u89C6\u89C9\u8D44\u4EA7", "12-\u5DF2\u53D1\u5E03\u5185\u5BB9\u7D22\u5F15"] },
  { name: "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41", desc: "\u5DF2\u9A8C\u8BC1\u7684\u5DE5\u5177\u3001\u6A21\u677F\u3001\u6280\u80FD\u3001\u63D0\u793A\u8BCD\u4E0E\u5DE5\u4F5C\u6D41", children: ["01-Skills\u6280\u80FD\u5E93", "02-\u63D0\u793A\u8BCD\u5E93", "03-AI\u667A\u80FD\u4F53", "04-\u81EA\u52A8\u5316\u5DE5\u4F5C\u6D41", "05-MCP\u4E0E\u6570\u636E\u8FDE\u63A5", "06-\u672C\u5730\u5E94\u7528\u4E0E\u5DE5\u5177", "07-\u6807\u51C6\u6A21\u677F\u5E93", "08-\u5DE5\u5177\u4F7F\u7528\u6559\u7A0B", "09-\u7CFB\u7EDF\u914D\u7F6E", "10-\u6D4B\u8BD5\u4E0E\u8FED\u4EE3"] },
  { name: "09-\u590D\u76D8\u4E0E\u6210\u957F", desc: "\u6BCF\u65E5\u8BB0\u5F55\u3001\u590D\u76D8\u3001\u53CD\u9988\u4E0E\u8BA4\u77E5\u53D8\u5316", children: ["01-\u6BCF\u65E5\u8BB0\u5F55", "02-\u6BCF\u5468\u590D\u76D8", "03-\u6708\u5EA6\u590D\u76D8", "04-\u5B63\u5EA6\u590D\u76D8", "05-\u5E74\u5EA6\u590D\u76D8", "06-\u9879\u76EE\u590D\u76D8\u6C47\u603B", "07-\u91CD\u8981\u4E8B\u4EF6\u53CD\u601D", "08-\u8BA4\u77E5\u53D8\u5316", "09-\u7075\u611F\u4E0E\u65B0\u673A\u4F1A", "10-AI\u534F\u4F5C\u4E0E\u6539\u8FDB"] },
  { name: "10-\u5386\u53F2\u5F52\u6863", desc: "\u8FC7\u53BB\u53D1\u751F\u8FC7\u4EC0\u4E48\uFF1F\u5DF2\u7ED3\u675F\u3001\u6682\u505C\u6216\u66FF\u4EE3\u7684\u8D44\u6599", children: ["01-\u5DF2\u7ED3\u675F\u9879\u76EE", "02-\u6682\u505C\u9879\u76EE", "03-\u5386\u53F2\u4E1A\u52A1\u8D44\u6599", "04-\u65E7\u7248\u672C\u6587\u6863", "05-\u505C\u7528\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41", "06-\u5386\u53F2\u7CFB\u7EDF\u914D\u7F6E", "07-\u5386\u53F2\u5907\u4EFD"] }
];
var PROJECT_SUBDIRS = ["00-\u9879\u76EE\u8BF4\u660E", "01-\u76EE\u6807\u4E0E\u8BA1\u5212", "02-\u9879\u76EE\u8D44\u6599", "03-\u6267\u884C\u4E0E\u8FDB\u5EA6", "04-\u4F1A\u8BAE\u4E0E\u51B3\u7B56", "05-\u6210\u679C\u4E0E\u4EA4\u4ED8", "06-\u6570\u636E\u4E0E\u53CD\u9988", "07-\u9879\u76EE\u590D\u76D8"];
var PROJECT_INDEX_REL = "00-\u603B\u63A7\u53F0/05-\u9879\u76EE\u7BA1\u7406/\u9879\u76EE\u7D22\u5F15.md";
var GUIDE_REL = "00-\u603B\u63A7\u53F0/08-\u7CFB\u7EDF\u7BA1\u7406\u89C4\u5219/\u76EE\u5F55\u89C4\u5219.md";
var GUIDE_DIR_REL = "00-\u603B\u63A7\u53F0/08-\u7CFB\u7EDF\u7BA1\u7406\u89C4\u5219";
var PERSONA_DIR = "01-\u5173\u4E8E\u6211";
var PERSONA_TEMPLATE_SUBDIR = "\u4EBA\u8BBE\u6A21\u677F";
var PERSONA_TEMPLATE_DIR = `${PERSONA_DIR}/${PERSONA_TEMPLATE_SUBDIR}`;
var PERSONA_KIND = "persona";
var PERSONA_TEMPLATE_KIND = "persona-template";
var PERSONA_TEMPLATE_VERSION = 1;
var PERSONA_TEMPLATE_ASSETS_SUBDIR = "templates/persona";

// src/server/controller.js
import { randomUUID as randomUUID2 } from "node:crypto";
import { existsSync as existsSync6 } from "node:fs";
import { lstat as lstat4, mkdir as mkdir5, readdir as readdir3, stat as stat3 } from "node:fs/promises";
import { basename as basename5, dirname as dirname7, join as join5, resolve as resolve8 } from "node:path";

// src/server/errors.js
function sendJson(response, status, body) {
  if (response.writableEnded || response.destroyed) return;
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(JSON.stringify(body));
}
function sendError(response, status, code, message, action = "none") {
  sendJson(response, status, { error: { code, message, action } });
}
function readBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    request.on("data", (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        rejectBody(Object.assign(new Error("request body too large"), { code: "BODY_TOO_LARGE" }));
        try {
          request.resume();
        } catch {
        }
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (settled) return;
      settled = true;
      resolveBody(Buffer.concat(chunks));
    });
    request.on("error", (error) => {
      if (settled) return;
      settled = true;
      rejectBody(Object.assign(new Error("request body unreadable"), { code: "BODY_READ_ERROR", cause: error }));
    });
  });
}
var ROOT_MESSAGES = {
  DATA_ROOT_REQUIRED: "\u8BF7\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55",
  DATA_ROOT_NOT_ABSOLUTE: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_UNSAFE: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u4E0D\u80FD\u662F\u7CFB\u7EDF\u76D8\u6839\u3001\u7528\u6237\u4E3B\u76EE\u5F55\u6216 Host \u6570\u636E\u76EE\u5F55",
  DATA_ROOT_CONFLICT_MEMORY: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u4E0D\u80FD\u4E0E MyBrain \u6216\u8BB0\u5FC6\u5F15\u64CE\u76EE\u5F55\u91CD\u53E0",
  DATA_ROOT_UNCONFIGURED: "\u5C1A\u672A\u914D\u7F6E\u77E5\u8BC6\u5E93\u76EE\u5F55",
  SETTINGS_WRITE_FAILED: "\u65E0\u6CD5\u4FDD\u5B58\u77E5\u8BC6\u5E93\u8BBE\u7F6E"
};
function rootMessage(code) {
  return ROOT_MESSAGES[code] ?? "\u77E5\u8BC6\u5E93\u76EE\u5F55\u4E0D\u53EF\u7528";
}
var KnowledgeError = class extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
};
var BRIDGE_REASON_MESSAGES = {
  DATA_ROOT_UNCONFIGURED: "\u77E5\u8BC6\u5E93\u5C1A\u672A\u914D\u7F6E\u6570\u636E\u76EE\u5F55",
  DATA_ROOT_REQUIRED: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u672A\u914D\u7F6E",
  DATA_ROOT_NOT_ABSOLUTE: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_UNSAFE: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u4E0D\u53EF\u7528",
  DATA_ROOT_CONFLICT_MEMORY: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u4E0E\u8BB0\u5FC6\u5B58\u50A8\u51B2\u7A81",
  ROOT_MISSING: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528",
  NOT_INITIALIZED: "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316",
  LIBRARY_LOCKED: "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u5B9E\u4F8B\u4E3A\u53EA\u8BFB",
  LIBRARY_DISPOSED: "\u77E5\u8BC6\u5E93\u670D\u52A1\u5DF2\u505C\u7528",
  LIBRARY_UNAVAILABLE: "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528",
  LOAD_FAILED: "\u77E5\u8BC6\u5E93\u52A0\u8F7D\u5931\u8D25",
  OFFER_FAILED: "\u5F52\u96C6\u5199\u5165\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5"
};
function bridgeReasonMessage(code) {
  return BRIDGE_REASON_MESSAGES[code] || "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528";
}
function bridgeReasonStatus(code) {
  if (code === "LIBRARY_LOCKED") return 423;
  if (code === "ROOT_MISSING" || code === "NOT_INITIALIZED") return 409;
  return 503;
}
function bridgeOfferRejected(code, message, status) {
  const error = { code: String(code || "OFFER_FAILED"), message: String(message || bridgeReasonMessage("OFFER_FAILED")) };
  if (Number.isInteger(status)) error.status = status;
  return { ok: false, duplicate: false, status: "rejected", error };
}
function sendRouteError(response, error) {
  if (response.writableEnded || response.destroyed) return;
  if (!response.headersSent) {
    if (error instanceof KnowledgeError) {
      if (error.suggestedTarget !== void 0) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message, action: "chooseTarget", suggestedTarget: error.suggestedTarget } });
      } else {
        sendError(response, error.status, error.code, error.message);
      }
    } else if (error?.code === "ENOENT") sendError(response, 404, "NOT_FOUND", "\u76EE\u6807\u4E0D\u5B58\u5728");
    else if (error?.code === "EACCES" || error?.code === "EPERM") sendError(response, 403, "ACCESS_DENIED", "\u6CA1\u6709\u8BBF\u95EE\u8BE5\u8DEF\u5F84\u7684\u6743\u9650");
    else if (error?.code === "ENOTDIR" || error?.code === "EISDIR") sendError(response, 400, "INVALID_PATH", "\u8D44\u6E90\u8DEF\u5F84\u65E0\u6548");
    else if (error?.code === "EEXIST") sendError(response, 409, "ALREADY_EXISTS", "\u76EE\u6807\u5DF2\u5B58\u5728");
    else sendError(response, 500, "INTERNAL_ERROR", "\u77E5\u8BC6\u5E93\u5904\u7406\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
  } else {
    try {
      response.end();
    } catch {
    }
  }
}

// src/server/root-policy.js
import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname as dirname2, isAbsolute as isAbsolute2, join, parse as parsePath, relative as relative2, resolve as resolve2 } from "node:path";

// src/server/util.js
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, relative, resolve } from "node:path";
function sha256(input) {
  return createHash("sha256").update(input).digest("hex");
}
function samePath(a, b) {
  const left = resolve(a);
  const right = resolve(b);
  return process.platform === "win32" ? left.toLowerCase() === right.toLowerCase() : left === right;
}
function isWithin(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate));
  return rel === "" || !rel.startsWith("..") && !isAbsolute(rel);
}
function envValue(env, key) {
  const value = env?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function parseFrontmatter(text) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!match) return { data: {}, body: src, hasFrontmatter: false };
  const data = {};
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    let value = m[2].trim();
    if (/^[|>][+-]?$/.test(value)) {
      const block = [];
      let j = i + 1;
      while (j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === "")) {
        block.push(lines[j].replace(/^\s+/, ""));
        j += 1;
      }
      i = j - 1;
      value = block.join(" ").trim();
    } else if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    data[m[1]] = value;
  }
  return { data, body: src.slice(match[0].length), hasFrontmatter: true };
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function pathExt(rel) {
  return extname(rel).toLowerCase();
}
function isTextPath(rel) {
  return TEXT_EXT.has(pathExt(rel));
}
function isEditablePath(rel) {
  return EDITABLE_EXT.has(pathExt(rel));
}
function matchesBytes(buf, bytes, offset = 0) {
  if (buf.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[offset + i] !== bytes[i]) return false;
  }
  return true;
}
function looksLikeImage(ext, buf) {
  switch (ext) {
    case ".png":
      return matchesBytes(buf, [137, 80, 78, 71, 13, 10, 26, 10]);
    case ".jpg":
    case ".jpeg":
      return matchesBytes(buf, [255, 216, 255]);
    case ".gif":
      return matchesBytes(buf, [71, 73, 70, 56, 55, 97]) || matchesBytes(buf, [71, 73, 70, 56, 57, 97]);
    case ".webp":
      return matchesBytes(buf, [82, 73, 70, 70]) && matchesBytes(buf, [87, 69, 66, 80], 8);
    case ".bmp":
      return matchesBytes(buf, [66, 77]);
    case ".avif": {
      if (!matchesBytes(buf, [102, 116, 121, 112], 4)) return false;
      const brand = buf.subarray(8, 12).toString("latin1");
      return brand === "avif" || brand === "avis";
    }
    case ".svg": {
      const head = buf.subarray(0, 4096).toString("utf8").replace(/^\uFEFF/, "").trimStart();
      if (!/^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return false;
      return !/<script[\s>]/i.test(head) && !/<!ENTITY/i.test(head);
    }
    default:
      return false;
  }
}
function own(object, key) {
  return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);
}
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function oneLine(value, max = 500) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}
function normalizeField(value) {
  const text = String(value ?? "").replace(/\r\n?/g, "\n").trim();
  return text === "\u5F85\u8865\u5145" ? "" : text;
}
function sectionValue(body, title) {
  const lines = String(body ?? "").split(/\r?\n/);
  const pattern = new RegExp(`^##\\s*${title}\\s*$`);
  let start = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) {
      start = i + 1;
      break;
    }
  }
  if (start < 0) return "";
  const out = [];
  for (let i = start; i < lines.length; i += 1) {
    if (/^#{1,6}\s/.test(lines[i])) break;
    out.push(lines[i]);
  }
  return normalizeField(out.join("\n"));
}
function encodeLinkPath(rel) {
  return String(rel ?? "").split("/").map((segment) => segment.replace(/[ %#?[\]()<>]/g, (ch) => encodeURIComponent(ch))).join("/");
}
function escapeTableCell(value) {
  return String(value ?? "").replace(/\r?\n/g, " ").replace(/\\/g, "\\\\").replace(/\|/g, "\\|").trim();
}
async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
  await writeFile(tmp, content, "utf8");
  try {
    await rename(tmp, path);
  } catch (error) {
    await unlink(tmp).catch(() => {
    });
    throw error;
  }
}
function readLockFile(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  if (pid === process.pid) return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error?.code === "EPERM") return true;
    return false;
  }
}
function normalizeSessionIdValue(raw) {
  if (typeof raw !== "string") throw new KnowledgeError(400, "INVALID_SESSION_ID", "sessionId \u65E0\u6548");
  const id = raw.trim();
  if (!id || id.length > 128 || /[\x00-\x1f\x7f]/.test(id) || RESERVED_OBJECT_KEYS.has(id)) {
    throw new KnowledgeError(400, "INVALID_SESSION_ID", "sessionId \u5FC5\u987B\u4E3A\u975E\u7A7A\u4E14\u4E0D\u8D85\u8FC7 128 \u4E2A\u5B57\u7B26");
  }
  return id;
}
function libraryIdFor(root) {
  return `kb_${sha256(resolve(root)).slice(0, 16)}`;
}
async function readSettings(file) {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    return isPlainObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

// src/server/root-policy.js
function settingsDir(env = process.env) {
  const explicit = envValue(env, SETTINGS_DIR_ENV);
  if (explicit && isAbsolute2(explicit)) return resolve2(explicit);
  const dshHome = envValue(env, "DSH_HOME");
  if (dshHome && isAbsolute2(dshHome)) return join(resolve2(dshHome), "plugin-data");
  return join(homedir(), ".no996-workbench", "plugin-data");
}
function pathSegments(value) {
  return String(value ?? "").split(/[\\/]+/).filter(Boolean);
}
function memorySegmentConflict(value) {
  const lower = pathSegments(value).map((part) => part.toLowerCase());
  if (lower.includes(META_DIR)) return true;
  if (lower.includes("mybrain")) return true;
  for (let i = 0; i < lower.length - 1; i += 1) {
    if (lower[i] === "workbench" && lower[i + 1] === "memory-engine") return true;
  }
  return false;
}
function containsMemoryStore(root) {
  try {
    if (existsSync(join(root, "MyBrain"))) return true;
    if (existsSync(join(root, "workbench", "memory-engine"))) return true;
    if (existsSync(join(root, "memory-engine"))) return true;
  } catch {
  }
  return false;
}
function validateRoot(raw, env = process.env) {
  if (typeof raw !== "string" || raw.trim().length === 0) return { ok: false, code: "DATA_ROOT_REQUIRED" };
  if (raw.includes("\0")) return { ok: false, code: "DATA_ROOT_UNSAFE" };
  const value = raw.trim().replace(/^"(.*)"$/, "$1").trim();
  if (!value) return { ok: false, code: "DATA_ROOT_REQUIRED" };
  if (!isAbsolute2(value)) return { ok: false, code: "DATA_ROOT_NOT_ABSOLUTE" };
  let root;
  try {
    root = resolve2(value);
  } catch {
    return { ok: false, code: "DATA_ROOT_NOT_ABSOLUTE" };
  }
  if (parsePath(root).root === root) return { ok: false, code: "DATA_ROOT_UNSAFE" };
  const forbidden = [];
  try {
    forbidden.push(homedir());
  } catch {
  }
  const dshHome = envValue(env, "DSH_HOME");
  if (dshHome && isAbsolute2(dshHome)) forbidden.push(resolve2(dshHome));
  for (const entry of forbidden) {
    if (samePath(root, entry)) return { ok: false, code: "DATA_ROOT_UNSAFE" };
  }
  if (memorySegmentConflict(root)) return { ok: false, code: "DATA_ROOT_CONFLICT_MEMORY" };
  let real = null;
  try {
    if (existsSync(root)) real = realpathSync(root);
  } catch {
    real = null;
  }
  if (real) {
    if (parsePath(real).root === real) return { ok: false, code: "DATA_ROOT_UNSAFE" };
    for (const entry of forbidden) {
      if (samePath(real, entry)) return { ok: false, code: "DATA_ROOT_UNSAFE" };
    }
    if (memorySegmentConflict(real)) return { ok: false, code: "DATA_ROOT_CONFLICT_MEMORY" };
    if (containsMemoryStore(real)) return { ok: false, code: "DATA_ROOT_CONFLICT_MEMORY" };
  } else {
    try {
      let ancestor = dirname2(root);
      while (ancestor && !existsSync(ancestor)) {
        const parent = dirname2(ancestor);
        if (parent === ancestor) break;
        ancestor = parent;
      }
      if (ancestor && existsSync(ancestor)) {
        const realAncestor = realpathSync(ancestor);
        const tail = relative2(ancestor, root);
        const realCandidate = tail ? join(realAncestor, tail) : realAncestor;
        if (parsePath(realCandidate).root === realCandidate) return { ok: false, code: "DATA_ROOT_UNSAFE" };
        for (const entry of forbidden) {
          if (samePath(realCandidate, entry)) return { ok: false, code: "DATA_ROOT_UNSAFE" };
        }
        if (memorySegmentConflict(realCandidate)) return { ok: false, code: "DATA_ROOT_CONFLICT_MEMORY" };
      }
    } catch {
    }
  }
  if (containsMemoryStore(root)) return { ok: false, code: "DATA_ROOT_CONFLICT_MEMORY" };
  return { ok: true, root };
}
function resolveConfiguredRoot(config = {}, env = process.env, settings = {}) {
  const direct = typeof config?.dataRoot === "string" && config.dataRoot.trim() ? config.dataRoot.trim() : null;
  if (direct) return { ...validateRoot(direct, env), source: "config" };
  const explicit = envValue(env, DATA_ROOT_ENV);
  if (explicit) return { ...validateRoot(explicit, env), source: `env:${DATA_ROOT_ENV}` };
  const persisted = typeof settings?.dataRoot === "string" && settings.dataRoot.trim() ? settings.dataRoot.trim() : null;
  if (persisted) return { ...validateRoot(persisted, env), source: "settings" };
  const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV);
  if (workbench && isAbsolute2(workbench)) {
    const proposed = join(resolve2(workbench), LIBRARY_DIRNAME);
    return { ...validateRoot(proposed, env), source: "workbench" };
  }
  return { ok: false, code: "DATA_ROOT_UNCONFIGURED", root: null, source: null };
}
function safeRel(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const raw = input.trim().replace(/\\/g, "/");
  if (raw.includes("\0") || /[\x00-\x1f\x7f]/.test(raw)) return null;
  if (raw.startsWith("/") || /^[A-Za-z]:/.test(raw)) return null;
  if (/[<>:"|?*]/.test(raw)) return null;
  const parts = raw.split("/").filter((p) => p !== "" && p !== ".");
  if (parts.length === 0) return null;
  for (const part of parts) {
    if (part === "..") return null;
    if (part.endsWith(".") || part.endsWith(" ")) return null;
    const lower = part.toLowerCase();
    const stripped = lower.replace(/[. ]+$/g, "");
    if (SKIP_DIRS_LOWER.has(lower) || SKIP_DIRS_LOWER.has(stripped)) return null;
  }
  return parts.join("/");
}
function safeName(input) {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (!value || value.length > 120) return null;
  if (/[<>:"/\\|?*\x00-\x1f\x7f]/.test(value)) return null;
  if (value === "." || value === ".." || value.endsWith(".") || value.endsWith(" ")) return null;
  const base = value.split(".")[0].trim().toLowerCase();
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(base)) return null;
  return value;
}
function normalizeSubdirRequests(subdirs) {
  if (subdirs === void 0 || subdirs === null) return [];
  if (!Array.isArray(subdirs)) throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4");
  const out = [];
  for (const item of subdirs) {
    if (typeof item !== "string") throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u542B\u6709\u65E0\u6548\u9879");
    const raw = item.trim().replace(/\\/g, "/");
    if (!raw || raw.includes("\0") || raw.startsWith("/") || /^[A-Za-z]:/.test(raw)) {
      throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u542B\u6709\u975E\u6CD5\u8DEF\u5F84");
    }
    const segs = raw.split("/").filter((part) => part !== "" && part !== ".");
    if (segs.length === 0 || segs.some((part) => part === "..")) throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u542B\u6709\u975E\u6CD5\u8DEF\u5F84");
    if (segs.length === 1) {
      if (!TOP_DIRS.some((dir) => dir.name === segs[0])) throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u542B\u6709\u672A\u5B9A\u4E49\u7684\u9876\u7EA7\u76EE\u5F55");
      out.push(segs[0]);
    } else if (segs.length === 2) {
      const top = TOP_DIRS.find((dir) => dir.name === segs[0]);
      if (!top || !top.children.includes(segs[1])) throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u53EA\u80FD\u5F15\u7528\u6A21\u677F\u5185\u7684\u4E8C\u7EA7\u76EE\u5F55");
      out.push(`${segs[0]}/${segs[1]}`);
    } else {
      throw new KnowledgeError(400, "INVALID_SUBDIRS", "subdirs \u53EA\u80FD\u5F15\u7528\u6A21\u677F\u5185\u7684\u76EE\u5F55");
    }
  }
  return [...new Set(out)];
}

// src/server/registry.js
import { mkdir as mkdir2, readFile as readFile2 } from "node:fs/promises";
import { basename, dirname as dirname3, isAbsolute as isAbsolute3, resolve as resolve3 } from "node:path";
function normalizeRegistry(parsed) {
  const out = { version: 1, activeId: null, libraries: [], sessions: {} };
  if (!isPlainObject(parsed)) return out;
  if (Array.isArray(parsed.libraries)) {
    for (const raw of parsed.libraries) {
      if (!isPlainObject(raw) || typeof raw.root !== "string" || !raw.root.trim() || !isAbsolute3(raw.root)) continue;
      const root = resolve3(raw.root);
      const id = libraryIdFor(root);
      if (out.libraries.some((entry) => entry.id === id)) continue;
      out.libraries.push({
        id,
        name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 120) : basename(root) || "\u77E5\u8BC6\u5E93",
        root,
        mode: raw.mode === "readonly" ? "readonly" : "readwrite",
        structure: raw.structure === "custom" ? "custom" : "standard",
        createdAt: typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : nowIso()
      });
    }
  }
  if (typeof parsed.activeId === "string" && out.libraries.some((entry) => entry.id === parsed.activeId)) {
    out.activeId = parsed.activeId;
  }
  if (isPlainObject(parsed.sessions)) {
    for (const [sessionId, value] of Object.entries(parsed.sessions)) {
      if (!isPlainObject(value) || RESERVED_OBJECT_KEYS.has(sessionId)) continue;
      out.sessions[sessionId] = {
        libraryId: typeof value.libraryId === "string" && value.libraryId.trim() ? value.libraryId.trim() : null,
        enabled: value.enabled !== false
      };
    }
  }
  return out;
}
function makeRecordFor(root, name2) {
  return {
    id: libraryIdFor(root),
    name: name2 || basename(root) || "\u77E5\u8BC6\u5E93",
    root: resolve3(root),
    mode: "readwrite",
    structure: "standard",
    createdAt: nowIso()
  };
}
function ensureRecordForRoot(registry, root, extra = {}) {
  const id = libraryIdFor(root);
  let record = registry.libraries.find((entry) => entry.id === id);
  if (!record) {
    record = makeRecordFor(root, extra.name);
    if (extra.mode) record.mode = extra.mode;
    if (extra.structure) record.structure = extra.structure;
    registry.libraries.push(record);
  }
  return record;
}
async function loadRegistryFile(registryFile) {
  let parsed = null;
  try {
    parsed = JSON.parse(await readFile2(registryFile, "utf8"));
  } catch {
    parsed = null;
  }
  return normalizeRegistry(parsed);
}
async function persistRegistryFile(registry, registryFile) {
  if (!registry) return false;
  try {
    await mkdir2(dirname3(registryFile), { recursive: true });
    const persisted = { ...registry, libraries: registry.libraries.filter((entry) => !entry.suggested) };
    await atomicWrite(registryFile, `${JSON.stringify(persisted, null, 2)}
`);
    return true;
  } catch {
    return false;
  }
}

// src/server/inspect.js
import { existsSync as existsSync2, statSync, unlinkSync, writeFileSync } from "node:fs";
import { access, copyFile, lstat, mkdir as mkdir3, readFile as readFile3, readdir, rm, stat } from "node:fs/promises";
import { basename as basename2, dirname as dirname4, isAbsolute as isAbsolute4, join as join2, resolve as resolve4 } from "node:path";
function nearestExistingDirectory(target) {
  let current = resolve4(target);
  for (let i = 0; i < 200; i += 1) {
    try {
      const info = statSync(current);
      return info.isDirectory() ? current : null;
    } catch {
    }
    const parent = dirname4(current);
    if (parent === current) return null;
    current = parent;
  }
  return null;
}
function probeWritableDir(target) {
  try {
    const resolved = resolve4(target);
    let dir = null;
    if (existsSync2(resolved)) {
      const info = statSync(resolved);
      if (!info.isDirectory()) return false;
      dir = resolved;
    } else {
      dir = nearestExistingDirectory(resolved);
    }
    if (!dir) return false;
    const probe = join2(dir, `.no996-write-probe-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`);
    try {
      writeFileSync(probe, "probe", { encoding: "utf8", flag: "wx" });
    } catch {
      return false;
    }
    try {
      unlinkSync(probe);
    } catch {
    }
    return true;
  } catch {
    return false;
  }
}
async function countFilesRecursive(dir) {
  let count = 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const abs = join2(dir, entry.name);
    if (entry.isDirectory()) count += await countFilesRecursive(abs);
    else if (entry.isFile()) count += 1;
  }
  return count;
}
var KIND_LABELS = {
  "native-complete": "\u6807\u51C6\u77E5\u8BC6\u5E93",
  "native-partial": "\u90E8\u5206\u521D\u59CB\u5316\u7684\u77E5\u8BC6\u5E93",
  markdown: "\u666E\u901A Markdown \u6587\u4EF6\u5939",
  mixed: "\u6DF7\u5408\u6587\u6863\u6587\u4EF6\u5939",
  "other-kb": "\u5176\u4ED6\u77E5\u8BC6\u5E93\u6587\u4EF6\u5939",
  empty: "\u7A7A\u6587\u4EF6\u5939",
  unsupported: "\u4E0D\u652F\u6301\u7684\u6587\u4EF6\u5939"
};
function suggestCopyTarget(root, env) {
  try {
    const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV);
    const base = workbench && isAbsolute4(workbench) ? resolve4(workbench) : settingsDir(env);
    const kbDir = join2(base, "\u77E5\u8BC6\u5E93");
    const name2 = basename2(root) || "\u77E5\u8BC6\u5E93";
    const conflicts = (candidate) => existsSync2(candidate) || samePath(candidate, root) || isWithin(root, candidate) || isWithin(candidate, root);
    let target = join2(kbDir, name2);
    let suffix = 0;
    while (conflicts(target)) {
      suffix += 1;
      target = join2(kbDir, suffix === 1 ? `${name2}-\u526F\u672C` : `${name2}-\u526F\u672C${suffix}`);
      if (suffix > 999) return null;
    }
    if (!probeWritableDir(kbDir)) return null;
    return target;
  } catch {
    return null;
  }
}
async function inspectDirectory(root, env = process.env, options = {}) {
  const knownLockIds = options.knownLockInstanceIds instanceof Set ? options.knownLockInstanceIds : /* @__PURE__ */ new Set();
  const resolved = resolve4(root);
  const exists = existsSync2(resolved);
  let isDirectory = false;
  let info = null;
  if (exists) {
    try {
      info = statSync(resolved);
      isDirectory = info.isDirectory();
    } catch {
      isDirectory = false;
    }
  }
  let readable = false;
  if (exists) {
    if (isDirectory) {
      try {
        await readdir(resolved);
        readable = true;
      } catch {
        readable = false;
      }
    } else {
      readable = true;
    }
  }
  const writable = isDirectory ? probeWritableDir(resolved) : exists ? false : probeWritableDir(resolved);
  let stateWritable = false;
  if (isDirectory) {
    const metaPath = join2(resolved, META_DIR);
    if (existsSync2(metaPath)) {
      try {
        stateWritable = statSync(metaPath).isDirectory() ? probeWritableDir(metaPath) : false;
      } catch {
        stateWritable = false;
      }
    } else {
      stateWritable = writable;
    }
  } else if (!exists) {
    stateWritable = writable;
  }
  let lockConflict = false;
  let lockInfo = null;
  if (isDirectory) {
    const lock = readLockFile(join2(resolved, META_DIR, LOCK_FILE));
    if (lock && isProcessAlive(lock.pid)) {
      const ownInstance = typeof lock.instanceId === "string" && knownLockIds.has(lock.instanceId);
      if (!ownInstance) {
        lockConflict = true;
        lockInfo = lock;
      }
    }
  }
  const stats = { totalFiles: 0, indexable: 0, markdown: 0, text: 0, otherText: 0, images: 0, binary: 0, excluded: 0, tooLarge: 0, unreadable: 0 };
  const extCounts = /* @__PURE__ */ new Map();
  let excludedDirFiles = 0;
  let tmpFiles = 0;
  const presentDirs = [];
  if (isDirectory) {
    for (const dir of TOP_DIRS) {
      try {
        const st = await lstat(join2(resolved, dir.name));
        if (!st.isSymbolicLink() && st.isDirectory()) presentDirs.push(dir.name);
      } catch {
      }
    }
  }
  const walkInspect = async (absDir, relDir) => {
    let entries;
    try {
      entries = await readdir(absDir, { withFileTypes: true });
    } catch {
      stats.unreadable += 1;
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const abs = join2(absDir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      let st;
      try {
        st = await lstat(abs);
      } catch {
        stats.unreadable += 1;
        continue;
      }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) {
        const lower = entry.name.toLowerCase();
        if (lower === ".git" || lower === "node_modules" || lower === META_DIR) {
          const count = await countFilesRecursive(abs);
          excludedDirFiles += count;
          stats.excluded += count;
          stats.totalFiles += count;
          continue;
        }
        await walkInspect(abs, rel);
      } else if (st.isFile()) {
        stats.totalFiles += 1;
        if (entry.name.endsWith(".tmp")) {
          tmpFiles += 1;
          stats.excluded += 1;
          continue;
        }
        const ext = pathExt(entry.name);
        const typeKey = ext || "(none)";
        extCounts.set(typeKey, (extCounts.get(typeKey) || 0) + 1);
        if (IMAGE_MIME.has(ext)) {
          stats.images += 1;
          continue;
        }
        if (!TEXT_EXT.has(ext)) {
          stats.binary += 1;
          continue;
        }
        if (st.size > MAX_TEXT_BYTES) {
          stats.tooLarge += 1;
          continue;
        }
        try {
          await access(abs);
        } catch {
          stats.unreadable += 1;
          continue;
        }
        stats.indexable += 1;
        stats.text += 1;
        if (MARKDOWN_EXT.has(ext)) stats.markdown += 1;
        else stats.otherText += 1;
      }
    }
  };
  if (isDirectory && readable) await walkInspect(resolved, "");
  let hasState = false;
  let hasIndex = false;
  if (isDirectory) {
    const statePath = join2(resolved, META_DIR, STATE_FILE);
    if (existsSync2(statePath)) {
      hasState = true;
      try {
        const parsed = JSON.parse(await readFile3(statePath, "utf8"));
        hasIndex = Boolean(parsed && (parsed.initialized === true || isPlainObject(parsed.docs) && Object.keys(parsed.docs).length > 0));
      } catch {
        hasIndex = false;
      }
    }
  }
  const otherKb = isDirectory && [".obsidian", ".logseq", ".siyuan", ".roam"].some((name2) => existsSync2(join2(resolved, name2)));
  let kind;
  if (!exists) kind = "empty";
  else if (!isDirectory) kind = "unsupported";
  else if (otherKb) kind = "other-kb";
  else if (hasState && presentDirs.length >= TOP_DIRS.length) kind = "native-complete";
  else if (hasState || presentDirs.length > 0) kind = "native-partial";
  else if (stats.indexable > 0) {
    kind = stats.markdown > 0 && stats.otherText === 0 ? "markdown" : "mixed";
  } else if (stats.totalFiles === 0) kind = "empty";
  else kind = "unsupported";
  let permission;
  if (!exists) permission = "missing";
  else if (!readable) permission = "denied";
  else if (lockConflict) permission = "locked";
  else if (isDirectory && writable) permission = "readwrite";
  else permission = "readonly";
  const permissionSummaries = {
    missing: "\u76EE\u5F55\u4E0D\u5B58\u5728\uFF0C\u53EF\u521B\u5EFA",
    denied: "\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u76EE\u5F55",
    locked: "\u53EF\u8BFB\u53D6\uFF0C\u4F46\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u4F7F\u7528",
    readwrite: "\u53EF\u8BFB\u5199",
    readonly: "\u53EF\u8BFB\u53D6\uFF0C\u6682\u65F6\u65E0\u6CD5\u5199\u5165"
  };
  const permissions = {
    readable,
    writable,
    stateWritable,
    lockConflict,
    summary: permissionSummaries[permission] || "\u76EE\u5F55\u4E0D\u53EF\u7528"
  };
  let recommendedMode;
  if (!exists) recommendedMode = "standard";
  else if (!isDirectory) recommendedMode = "choose";
  else if (lockConflict) recommendedMode = "readonly";
  else if (kind === "native-complete") recommendedMode = writable ? "attach" : "readonly";
  else if (kind === "native-partial") recommendedMode = writable ? "standard" : "readonly";
  else if (kind === "other-kb") recommendedMode = writable ? "copy" : "readonly";
  else if (kind === "empty") recommendedMode = writable ? "standard" : "choose";
  else if (kind === "markdown" || kind === "mixed") recommendedMode = writable ? "index" : "readonly";
  else recommendedMode = "choose";
  const planMode = recommendedMode === "standard" || recommendedMode === "attach" ? "standard" : "index";
  const createDirs = planMode === "standard" && isDirectory || planMode === "standard" && !exists ? TOP_DIRS.map((dir) => dir.name).filter((name2) => !presentDirs.includes(name2)) : [];
  const createConfig = hasState ? [] : [".no996/knowledge-state.json"];
  const plan = {
    mode: planMode,
    createDirs,
    createConfig,
    modifiesExisting: false,
    willIndex: stats.indexable
  };
  const fileTypes = [...extCounts.entries()].map(([ext, count]) => ({ ext, count, indexable: TEXT_EXT.has(ext) })).sort((a, b) => b.count - a.count || a.ext.localeCompare(b.ext));
  const excludedRules = [
    { rule: "node_modules\u3001.git\u3001.no996", count: excludedDirFiles, reason: "\u7CFB\u7EDF\u4E0E\u4F9D\u8D56\u76EE\u5F55" }
  ];
  if (tmpFiles > 0) excludedRules.push({ rule: "*.tmp", count: tmpFiles, reason: "\u4E34\u65F6\u6587\u4EF6" });
  return {
    root: resolved,
    exists,
    isDirectory,
    permission,
    permissions,
    kind,
    kindLabel: KIND_LABELS[kind] || "\u6587\u4EF6\u5939",
    recommendedMode,
    stats,
    fileTypes,
    excludedRules,
    existing: { dirs: presentDirs, config: hasState, index: hasIndex },
    plan,
    copyTarget: suggestCopyTarget(resolved, env),
    lock: lockInfo ? { pid: lockInfo.pid ?? null, instanceId: lockInfo.instanceId ?? null, at: lockInfo.at ?? null } : null
  };
}
async function copyImportDirectory(sourceRaw, targetRaw) {
  if (typeof sourceRaw !== "string" || !sourceRaw.trim() || typeof targetRaw !== "string" || !targetRaw.trim()) {
    throw new KnowledgeError(400, "INVALID_INPUT", "\u9700\u8981\u63D0\u4F9B\u6E90\u76EE\u5F55\u4E0E\u76EE\u6807\u76EE\u5F55");
  }
  const source = resolve4(sourceRaw.trim());
  const target = resolve4(targetRaw.trim());
  if (samePath(source, target)) throw new KnowledgeError(400, "TARGET_IS_SOURCE", "\u76EE\u6807\u76EE\u5F55\u4E0D\u80FD\u4E0E\u6E90\u76EE\u5F55\u76F8\u540C");
  if (isWithin(source, target) || isWithin(target, source)) {
    throw new KnowledgeError(400, "TARGET_NESTED", "\u76EE\u6807\u76EE\u5F55\u4E0D\u80FD\u4E0E\u6E90\u76EE\u5F55\u4E92\u76F8\u5D4C\u5957");
  }
  let srcInfo;
  try {
    srcInfo = await stat(source);
  } catch {
    throw new KnowledgeError(404, "SOURCE_MISSING", "\u6E90\u76EE\u5F55\u4E0D\u5B58\u5728");
  }
  if (!srcInfo.isDirectory()) throw new KnowledgeError(400, "SOURCE_MISSING", "\u6E90\u8DEF\u5F84\u4E0D\u662F\u6587\u4EF6\u5939");
  if (existsSync2(target)) {
    const error = new KnowledgeError(409, "TARGET_EXISTS", "\u76EE\u6807\u76EE\u5F55\u5DF2\u5B58\u5728");
    error.suggestedTarget = suggestCopyTarget(source, process.env);
    throw error;
  }
  let copiedFiles = 0;
  let bytes = 0;
  try {
    await mkdir3(target, { recursive: true });
    const copyDir = async (srcDir, dstDir, relDir) => {
      const entries = await readdir(srcDir, { withFileTypes: true });
      for (const entry of entries) {
        const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
        const lower = entry.name.toLowerCase();
        if (lower === ".git" || lower === "node_modules") continue;
        if (rel === `${META_DIR}/${LOCK_FILE}` || rel === `${META_DIR}/trash` || rel.startsWith(`${META_DIR}/trash/`)) continue;
        const src = join2(srcDir, entry.name);
        const dst = join2(dstDir, entry.name);
        let info;
        try {
          info = await lstat(src);
        } catch {
          continue;
        }
        if (info.isSymbolicLink()) continue;
        if (info.isDirectory()) {
          await mkdir3(dst, { recursive: true });
          await copyDir(src, dst, rel);
        } else if (info.isFile()) {
          await copyFile(src, dst);
          copiedFiles += 1;
          bytes += info.size;
        }
      }
    };
    await copyDir(source, target, "");
  } catch (error) {
    await rm(target, { recursive: true, force: true }).catch(() => {
    });
    if (error instanceof KnowledgeError) throw error;
    if (error?.code === "EEXIST") throw new KnowledgeError(409, "TARGET_EXISTS", "\u76EE\u6807\u76EE\u5F55\u5DF2\u5B58\u5728");
    throw new KnowledgeError(500, "COPY_FAILED", "\u590D\u5236\u6587\u4EF6\u5939\u5931\u8D25");
  }
  return { ok: true, target, copiedFiles, bytes };
}

// src/server/library.js
import { randomUUID } from "node:crypto";
import { existsSync as existsSync4, mkdirSync, statSync as statSync3, unlinkSync as unlinkSync2, watch, writeFileSync as writeFileSync2 } from "node:fs";
import { lstat as lstat2, mkdir as mkdir4, readFile as readFile4, readdir as readdir2, realpath, rename as rename2, stat as stat2, writeFile as writeFile2 } from "node:fs/promises";
import { basename as basename4, dirname as dirname6, join as join4, resolve as resolve7, sep } from "node:path";

// src/server/persona.js
import { existsSync as existsSync3, readdirSync, readFileSync as readFileSync2, statSync as statSync2 } from "node:fs";
import { basename as basename3, dirname as dirname5, join as join3, resolve as resolve5 } from "node:path";
import { fileURLToPath } from "node:url";
var MAX_TEMPLATE_ASSET_BYTES = 256 * 1024;
function oneLine2(value, max) {
  return String(value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function personaKindOf(content) {
  try {
    const data = parseFrontmatter(content).data;
    return typeof data.kind === "string" ? data.kind.trim() : "";
  } catch {
    return "";
  }
}
function classifyPersonaDocument(rel, content) {
  const clean = String(rel ?? "").replace(/\\/g, "/");
  const kind = personaKindOf(content);
  if (kind === PERSONA_TEMPLATE_KIND) return "persona-template";
  if (kind === PERSONA_KIND) return "persona";
  if (kind) return null;
  if (!clean.startsWith(`${PERSONA_DIR}/`)) return null;
  if (clean === PERSONA_TEMPLATE_DIR || clean.startsWith(`${PERSONA_TEMPLATE_DIR}/`)) return null;
  return "persona";
}
function personaTitleFromDoc(rel, content) {
  let parsed;
  try {
    parsed = parseFrontmatter(content);
  } catch {
    parsed = { data: {}, body: String(content ?? "") };
  }
  const declared = oneLine2(parsed.data?.title, 200);
  if (declared) return declared;
  const heading = /^#\s+(.+?)\s*#*\s*$/m.exec(parsed.body ?? "");
  if (heading && oneLine2(heading[1], 200)) return oneLine2(heading[1], 200);
  const fallback = basename3(String(rel ?? ""), ".md").replace(/\.(?:markdown)$/i, "");
  return oneLine2(fallback, 200) || "\u672A\u547D\u540D\u89D2\u8272";
}
function personaExcerptFromDoc(content, max = 160) {
  let body;
  try {
    body = parseFrontmatter(content).body;
  } catch {
    body = String(content ?? "");
  }
  const lines = [];
  for (const raw of String(body).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#{1,6}\s/.test(line)) continue;
    if (/^>/.test(line)) continue;
    if (/^```/.test(line)) continue;
    if (/^[-*+]\s*$/.test(line)) continue;
    const cleaned = line.replace(/^[-*+]\s+/, "").replace(/^\d+[.)]\s+/, "").replace(/[*_`~]/g, "").trim();
    if (!cleaned) continue;
    lines.push(cleaned);
    if (lines.join(" ").length >= max) break;
  }
  return oneLine2(lines.join(" "), max);
}
function findAssetsDir(explicitDir) {
  const candidates = [];
  if (typeof explicitDir === "string" && explicitDir.trim()) candidates.push(resolve5(explicitDir));
  let dir = dirname5(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 6; depth += 1) {
    candidates.push(join3(dir, PERSONA_TEMPLATE_ASSETS_SUBDIR));
    candidates.push(join3(dir, "..", PERSONA_TEMPLATE_ASSETS_SUBDIR));
    const parent = dirname5(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const candidate of candidates) {
    const normalized = resolve5(candidate);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    try {
      if (statSync2(normalized).isDirectory()) return normalized;
    } catch {
    }
  }
  return null;
}
function loadPersonaTemplateSeeds(explicitDir) {
  const assetsDir = findAssetsDir(explicitDir);
  if (!assetsDir) {
    throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_MISSING", "\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u8D44\u6E90\u7F3A\u5931\uFF0C\u672A\u5199\u5165\u6A21\u677F");
  }
  let names;
  try {
    names = readdirSync(assetsDir, { withFileTypes: true }).filter((entry) => entry.isFile() && /\.md$/i.test(entry.name) && !entry.name.endsWith(".tmp")).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, "en"));
  } catch {
    throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_UNREADABLE", "\u65E0\u6CD5\u8BFB\u53D6\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u8D44\u6E90");
  }
  if (names.length === 0) {
    throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_MISSING", "\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u8D44\u6E90\u4E3A\u7A7A\uFF0C\u672A\u5199\u5165\u6A21\u677F");
  }
  const seeds = [];
  for (const name2 of names) {
    let content;
    try {
      const info = statSync2(join3(assetsDir, name2));
      if (!info.isFile() || info.size > MAX_TEMPLATE_ASSET_BYTES) {
        throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_INVALID", "\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u8D44\u6E90\u65E0\u6548");
      }
      content = readFileSync2(join3(assetsDir, name2), "utf8");
    } catch (error) {
      if (error instanceof KnowledgeError) throw error;
      throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_UNREADABLE", "\u65E0\u6CD5\u8BFB\u53D6\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u8D44\u6E90");
    }
    if (!content.trim()) throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_INVALID", "\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u5185\u5BB9\u4E3A\u7A7A");
    if (personaKindOf(content) !== PERSONA_TEMPLATE_KIND) {
      throw new KnowledgeError(500, "PERSONA_TEMPLATE_ASSETS_INVALID", "\u4EBA\u8BBE\u6A21\u677F\u79CD\u5B50\u7F3A\u5C11 kind: persona-template \u6807\u8BB0");
    }
    seeds.push({ name: basename3(name2), content });
  }
  return { dir: assetsDir, seeds };
}

// src/server/project-model.js
import { resolve as resolve6 } from "node:path";
var PROJECT_ROOT_DIR = "04-\u4E1A\u52A1\u9879\u76EE";
var PROJECT_README_DIR = "00-\u9879\u76EE\u8BF4\u660E";
var PROJECT_README_NAME = "README.md";
var PROJECT_MIN_TEMPLATE_SUBDIRS = 4;
function projectIdForRel(root, rel) {
  return `prj_${sha256(`${resolve6(root)}:${rel}`).slice(0, 12)}`;
}
function validProjectId(value) {
  if (typeof value !== "string") return null;
  const id = value.trim();
  if (!id || id.length < 3 || id.length > 80) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id)) return null;
  if (RESERVED_OBJECT_KEYS.has(id)) return null;
  return id;
}
function projectFromReadmeRel(rel) {
  if (typeof rel !== "string" || !rel) return null;
  const parts = rel.split("/");
  if (parts[parts.length - 1] !== PROJECT_README_NAME) return null;
  if (parts[parts.length - 2] !== PROJECT_README_DIR) return null;
  if (parts[0] !== PROJECT_ROOT_DIR) return null;
  if (parts.length === 4) {
    const name2 = parts[1];
    if (!name2) return null;
    return { rel: parts.slice(0, 2).join("/"), name: name2, categorySegment: null };
  }
  if (parts.length === 5) {
    const category = parts[1];
    const name2 = parts[2];
    if (!category || !name2) return null;
    return { rel: parts.slice(0, 3).join("/"), name: name2, categorySegment: category };
  }
  return null;
}
function frontmatterScalar(data, keys) {
  for (const key of keys) {
    const value = data?.[key];
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed) return trimmed;
  }
  return null;
}
var DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
var DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
function projectDateValue(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (DATE_ONLY.test(trimmed)) {
    const parsed = /* @__PURE__ */ new Date(`${trimmed}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : trimmed;
  }
  if (DATE_TIME.test(trimmed)) {
    const parsed = new Date(trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T"));
    return Number.isNaN(parsed.getTime()) ? null : trimmed;
  }
  return null;
}
function headingTitle(body) {
  for (const line of String(body ?? "").split(/\r?\n/)) {
    const match = /^#\s+(.+?)\s*$/.exec(line);
    if (match && match[1].trim()) return match[1].trim();
    if (/^#{2,6}\s/.test(line)) break;
  }
  return null;
}
function parseProjectReadme(text, fallbackName = "") {
  const fm = parseFrontmatter(text);
  const data = fm.data || {};
  const body = fm.body || "";
  const section = (...titles) => {
    for (const title of titles) {
      const value = sectionValue(body, title);
      if (value) return value;
    }
    return "";
  };
  return {
    data,
    title: frontmatterScalar(data, ["title"]) || headingTitle(body) || (fallbackName || ""),
    category: frontmatterScalar(data, ["category"]),
    owner: normalizeField(data.owner),
    status: frontmatterScalar(data, ["status"]),
    startedAt: projectDateValue(data.started_at),
    updatedAt: projectDateValue(data.updated_at),
    projectId: validProjectId(data.project_id),
    goal: section("\u76EE\u6807"),
    currentProgress: section("\u5F53\u524D\u8FDB\u5C55", "\u8FDB\u5C55"),
    completed: section("\u5DF2\u5B8C\u6210"),
    doing: section("\u6B63\u5728\u505A"),
    next: section("\u4E0B\u4E00\u6B65"),
    background: section("\u8BF4\u660E", "\u9879\u76EE\u80CC\u666F"),
    history: parseProjectHistory(sectionValue(body, "\u9879\u76EE\u5386\u7A0B"))
  };
}
function parseProjectHistory(text) {
  const history = [];
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const match = /^\s*[-*]\s*(\d{4}-\d{2}-\d{2})\s*(?:\||：|:)\s*(.+?)\s*$/.exec(line);
    if (!match) continue;
    const event = match[2].trim();
    if (event) history.push({ date: match[1], text: event });
  }
  return history;
}
function readmeQualifiesAsProject(parsed, presentSubdirCount) {
  if (!parsed) return false;
  if (parsed.projectId) return true;
  return Boolean(parsed.title && parsed.goal && Number(presentSubdirCount) >= PROJECT_MIN_TEMPLATE_SUBDIRS);
}
function presentProjectSubdirs(rel, dirSet) {
  let count = 0;
  for (const sub of PROJECT_SUBDIRS) {
    if (dirSet.has(`${rel}/${sub}`)) count += 1;
  }
  return count;
}
function formatProjectHistory(history) {
  if (!Array.isArray(history)) return [];
  const lines = [];
  for (const item of history) {
    let date = null;
    let text = "";
    if (typeof item === "string") {
      const parsed = parseProjectHistory(item);
      if (parsed[0]) {
        date = parsed[0].date;
        text = parsed[0].text;
      }
    } else if (item && typeof item === "object") {
      date = projectDateValue(typeof item.date === "string" ? item.date : null);
      text = oneLine(item.text, 500);
    }
    if (date && DATE_ONLY.test(date) && text) lines.push(`- ${date} | ${text}`);
  }
  return lines;
}

// src/server/starter-examples.js
var STARTER_EXAMPLES_VERSION = 1;
var topDir = (prefix, fallback) => TOP_DIRS.find((dir) => dir.name.startsWith(prefix))?.name || fallback;
var STARTER_BUSINESS_RULES_DIR = topDir("06-", "06-\u77E5\u8BC6\u4E0E\u65B9\u6CD5\u8BBA");
var STARTER_WRITING_STYLE_DIR = topDir("07-", "07-\u5185\u5BB9\u8D44\u4EA7");
function material(projectName, fileName, line) {
  return {
    name: fileName,
    content: `# ${fileName.replace(/\.md$/i, "")}

> \u6F14\u793A\u793A\u4F8B\u8D44\u6599\uFF0C\u8BF4\u660E\u300C${projectName}\u300D\u9879\u76EE\u7684\u80CC\u666F\u4E0E\u5F53\u524D\u8FDB\u5C55\uFF0C\u53EF\u76F4\u63A5\u7F16\u8F91\u6216\u66FF\u6362\u4E3A\u771F\u5B9E\u5185\u5BB9\u3002

${line}
`
  };
}
function deliveryDoc(fileName, line) {
  return {
    name: fileName,
    content: `# ${fileName.replace(/\.md$/i, "")}

> \u6F14\u793A\u793A\u4F8B\u4EA4\u4ED8\u6587\u6863\u3002

${line}
`
  };
}
var STARTER_PROJECTS = [
  {
    key: "project:\u8D85\u7EA7\u667A\u80FD\u4F53\u5E73\u53F0",
    name: "\u8D85\u7EA7\u667A\u80FD\u4F53\u5E73\u53F0",
    category: "\u5DE5\u5177\u4E0E\u7F51\u7AD9",
    goal: "\u8BA9\u7528\u6237\u66F4\u5BB9\u6613\u67E5\u770B AI \u8BB0\u5FC6\u548C\u4E1A\u52A1\u8D44\u6599\u3002",
    owner: "\u6797\u60A6\uFF08\u4EA7\u54C1\u56E2\u961F\uFF09",
    next: "\u6838\u5BF9\u77E5\u8BC6\u5E93\u56DB\u4E2A\u9875\u9762\u7684\u5E03\u5C40\uFF0C\u6536\u96C6\u53CD\u9988\u3002",
    background: "\u65E9\u671F\u9875\u9762\u628A\u8BB0\u5FC6\u3001\u8D44\u6599\u548C\u8FD0\u884C\u4FE1\u606F\u6324\u5728\u4E00\u8D77\uFF0C\u7528\u6237\u5F88\u96BE\u627E\u5230\u624B\u5934\u7684\u9879\u76EE\u548C\u4EA4\u4ED8\u3002",
    currentProgress: "\u8BB0\u5FC6\u7B2C\u4E8C\u7248\u5DF2\u53EF\u9884\u89C8\uFF0C\u6B63\u5728\u4F18\u5316\u77E5\u8BC6\u5E93\u3002",
    completed: "\u8BB0\u5FC6\u7B2C\u4E8C\u7248\u5DF2\u53EF\u9884\u89C8\uFF0C\u652F\u6301\u67E5\u770B\u3001\u786E\u8BA4\u548C\u7BA1\u7406\u81EA\u52A8\u8BB0\u5FC6\u3002",
    doing: "\u91CD\u65B0\u8BBE\u8BA1\u4E1A\u52A1\u9879\u76EE\u9875\uFF0C\u8BA9\u7528\u6237\u70B9\u4E00\u6B21\u5C31\u80FD\u770B\u5230\u9879\u76EE\u5168\u8C8C\u548C\u8FDB\u5C55\u3002",
    history: [
      { offsetDays: 0, text: "\u6839\u636E\u7528\u6237\u53CD\u9988\uFF0C\u91CD\u505A\u4E1A\u52A1\u9879\u76EE\u7684\u9605\u8BFB\u65B9\u5F0F\u3002" },
      { offsetDays: 0, text: "\u5B8C\u6210\u8BB0\u5FC6\u7B2C\u4E8C\u7248\u9884\u89C8\uFF0C\u6062\u590D\u81EA\u52A8\u8BB0\u5FC6\u680F\u76EE\u3002" },
      { offsetDays: -1, text: "\u5B8C\u6210\u77E5\u8BC6\u5E93\u63A5\u5165\uFF0C\u786E\u8BA4\u8BB0\u5FC6\u4E0E\u77E5\u8BC6\u5E93\u7684\u5206\u5DE5\u3002" },
      { offsetDays: -7, text: "\u5EFA\u7ACB\u9879\u76EE\uFF0C\u786E\u5B9A\u9996\u6279\u5185\u5BB9\u521B\u4F5C\u573A\u666F\u3002" }
    ],
    materials: [
      material("\u8D85\u7EA7\u667A\u80FD\u4F53\u5E73\u53F0", "\u81EA\u52A8\u8BB0\u5FC6\u9875\u9762\u8349\u56FE.md", "\u81EA\u52A8\u8BB0\u5FC6\u9875\u9762\u8349\u56FE\uFF1A\u5148\u8BF4\u660E AI \u4ECE\u5BF9\u8BDD\u4E2D\u6574\u7406\u5EFA\u8BAE\uFF0C\u7528\u6237\u786E\u8BA4\u540E\u518D\u4FDD\u5B58\u3002"),
      material("\u8D85\u7EA7\u667A\u80FD\u4F53\u5E73\u53F0", "\u77E5\u8BC6\u5E93\u9875\u9762\u65B9\u6848.md", "\u77E5\u8BC6\u5E93\u9875\u9762\u65B9\u6848\uFF1A\u603B\u63A7\u53F0\u3001\u4E1A\u52A1\u9879\u76EE\u3001\u6280\u80FD\u5E93\u4E0E\u6700\u8FD1\u66F4\u65B0\u56DB\u9875\u4E92\u76F8\u8854\u63A5\u3002"),
      material("\u8D85\u7EA7\u667A\u80FD\u4F53\u5E73\u53F0", "\u8BB0\u5FC6\u6A21\u5757\u53CD\u9988\u8BB0\u5F55.md", "\u8BB0\u5FC6\u6A21\u5757\u53CD\u9988\u8BB0\u5F55\uFF1A\u7528\u6237\u5E0C\u671B\u4E00\u6B21\u770B\u6E05\u9879\u76EE\u5168\u8C8C\u548C\u8FDB\u5C55\u3002")
    ],
    delivery: deliveryDoc("\u8BB0\u5FC6\u9875\u9762\u4EA4\u4E92\u9884\u89C8.md", "\u53EF\u5207\u6362\u4E09\u4E2A\u680F\u76EE\uFF0C\u67E5\u770B\u8BB0\u5FC6\u5EFA\u8BAE\u548C\u4F7F\u7528\u8BB0\u5F55\u3002")
  },
  {
    key: "project:\u4E0A\u6D77 AI \u5206\u4EAB\u4F1A",
    name: "\u4E0A\u6D77 AI \u5206\u4EAB\u4F1A",
    category: "\u6D3B\u52A8",
    goal: "\u8BA9\u4F01\u4E1A\u8D1F\u8D23\u4EBA\u4F53\u9A8C AI \u52A9\u7406\u7684\u65E5\u5E38\u7528\u6CD5\u3002",
    owner: "\u6D3B\u52A8\u7EC4",
    next: "\u786E\u8BA4\u73B0\u573A\u6F14\u793A\u987A\u5E8F\u548C\u8BBE\u5907\u3002",
    background: "\u4F01\u4E1A\u8D1F\u8D23\u4EBA\u5E0C\u671B\u4ECE\u771F\u5B9E\u4E1A\u52A1\u573A\u666F\u4E86\u89E3 AI \u80FD\u505A\u4EC0\u4E48\u3002",
    currentProgress: "\u6F14\u793A\u6D41\u7A0B\u5DF2\u6392\u597D\uFF0C\u573A\u5730\u548C\u65F6\u95F4\u5DF2\u786E\u5B9A\u3002",
    completed: "\u6F14\u793A\u6D41\u7A0B\u5DF2\u6392\u597D\uFF0C\u573A\u5730\u548C\u65F6\u95F4\u5DF2\u786E\u8BA4\u3002",
    doing: "\u6B63\u5728\u5B89\u6392\u5404\u73AF\u8282\u7684\u8BB2\u89E3\u4EBA\u548C\u6F14\u793A\u8BBE\u5907\u3002",
    history: [
      { offsetDays: 0, text: "\u6F14\u793A\u6D41\u7A0B\u5DF2\u6392\u597D\uFF0C\u573A\u5730\u548C\u65F6\u95F4\u5DF2\u786E\u5B9A\u3002" },
      { offsetDays: -2, text: "\u6536\u96C6\u53C2\u4F1A\u8005\u7684\u95EE\u9898\uFF0C\u9009\u5B9A\u73B0\u573A\u6848\u4F8B\u3002" },
      { offsetDays: -5, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u4E0A\u6D77 AI \u5206\u4EAB\u4F1A", "\u6F14\u793A\u8BBE\u5907\u6E05\u5355.md", "\u6F14\u793A\u8BBE\u5907\u6E05\u5355\uFF1A\u6295\u5F71\u3001\u97F3\u54CD\u3001\u6F14\u793A\u7535\u8111\u4E0E\u5907\u7528\u7F51\u7EDC\u3002")
    ],
    delivery: deliveryDoc("\u73B0\u573A\u6F14\u793A\u6D41\u7A0B\u5355.md", "\u5305\u542B\u5F00\u573A\u3001\u6848\u4F8B\u6F14\u793A\u3001\u4E92\u52A8\u4F53\u9A8C\u4E09\u4E2A\u73AF\u8282\u3002")
  },
  {
    key: "project:\u516C\u4F17\u53F7\u5185\u5BB9\u8FD0\u8425",
    name: "\u516C\u4F17\u53F7\u5185\u5BB9\u8FD0\u8425",
    category: "\u5185\u5BB9",
    goal: "\u6BCF\u5468\u53D1\u5E03\u4E00\u7BC7\u4F01\u4E1A AI \u5E94\u7528\u6848\u4F8B\u3002",
    owner: "\u5185\u5BB9\u7EC4",
    next: "\u8865\u5145\u5BA2\u6237\u6848\u4F8B\u4E2D\u7684\u64CD\u4F5C\u6B65\u9AA4\u3002",
    background: "\u56E2\u961F\u79EF\u7D2F\u4E86\u4E0D\u5C11\u5BA2\u6237\u6848\u4F8B\uFF0C\u9700\u8981\u7A33\u5B9A\u5730\u6574\u7406\u6210\u8BFB\u8005\u80FD\u590D\u7528\u7684\u5185\u5BB9\u3002",
    currentProgress: "\u672C\u5468\u9009\u9898\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u7BC7\u6848\u4F8B\u5B8C\u6210\u521D\u7A3F\u3002",
    completed: "\u672C\u5468\u9009\u9898\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u7BC7\u6848\u4F8B\u5DF2\u5B8C\u6210\u521D\u7A3F\u3002",
    doing: "\u6B63\u5728\u6838\u5B9E\u6848\u4F8B\u7EC6\u8282\uFF0C\u51C6\u5907\u914D\u56FE\u3002",
    history: [
      { offsetDays: -1, text: "\u672C\u5468\u9009\u9898\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u7BC7\u6848\u4F8B\u5B8C\u6210\u521D\u7A3F\u3002" },
      { offsetDays: -3, text: "\u5B8C\u6210\u7B2C\u4E00\u6279\u5BA2\u6237\u8BBF\u8C08\u3002" },
      { offsetDays: -6, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u516C\u4F17\u53F7\u5185\u5BB9\u8FD0\u8425", "\u9009\u9898\u8BA8\u8BBA\u7A3F.md", "\u9009\u9898\u8BA8\u8BBA\u7A3F\uFF1A\u672C\u5468\u4E3B\u9898\u4E3A\u4F01\u4E1A\u56E2\u961F\u5982\u4F55\u79EF\u7D2F\u53EF\u590D\u7528\u7684\u5DE5\u4F5C\u7ECF\u9A8C\u3002")
    ],
    delivery: deliveryDoc("\u672C\u5468\u9009\u9898\u6E05\u5355.md", "\u672C\u5468\u4E3B\u9898\u4E3A\u4F01\u4E1A\u56E2\u961F\u5982\u4F55\u79EF\u7D2F\u53EF\u590D\u7528\u7684\u5DE5\u4F5C\u7ECF\u9A8C\u3002")
  },
  {
    key: "project:AI \u9500\u51A0\u7CFB\u7EDF",
    name: "AI \u9500\u51A0\u7CFB\u7EDF",
    category: "\u5DE5\u5177\u4E0E\u7F51\u7AD9",
    goal: "\u5E2E\u52A9\u9500\u552E\u56E2\u961F\u6574\u7406\u5BA2\u6237\u9700\u6C42\u548C\u8DDF\u8FDB\u4E8B\u9879\u3002",
    owner: "\u9500\u552E\u7EC4",
    next: "\u6838\u5BF9\u9996\u7248\u5BA2\u6237\u9700\u6C42\u5206\u7C7B\u3002",
    background: "\u5BA2\u6237\u4FE1\u606F\u6563\u843D\u5728\u591A\u6B21\u6C9F\u901A\u4E2D\uFF0C\u9500\u552E\u63A5\u624B\u65F6\u96BE\u4EE5\u638C\u63E1\u9700\u6C42\u3002",
    currentProgress: "\u5BA2\u6237\u9700\u6C42\u5DF2\u5206\u6210\u56DB\u7C7B\u3002",
    completed: "\u5BA2\u6237\u9700\u6C42\u5DF2\u62C6\u5206\u4E3A\u56DB\u7C7B\u3002",
    doing: "\u6B63\u7528\u5386\u53F2\u6C9F\u901A\u6837\u4F8B\u68C0\u67E5\u5206\u7C7B\u3002",
    history: [
      { offsetDays: -1, text: "\u5BA2\u6237\u9700\u6C42\u5DF2\u5206\u6210\u56DB\u7C7B\u3002" },
      { offsetDays: -4, text: "\u6574\u7406\u4E86\u9500\u552E\u56E2\u961F\u7684\u5178\u578B\u6C9F\u901A\u8BB0\u5F55\u3002" },
      { offsetDays: -7, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("AI \u9500\u51A0\u7CFB\u7EDF", "\u5BA2\u6237\u9700\u6C42\u5206\u7C7B\u521D\u7A3F.md", "\u5BA2\u6237\u9700\u6C42\u5206\u7C7B\u521D\u7A3F\uFF1A\u6309\u9884\u7B97\u3001\u573A\u666F\u3001\u51B3\u7B56\u4EBA\u548C\u65F6\u95F4\u56DB\u7C7B\u6574\u7406\u3002")
    ],
    delivery: null
  },
  {
    key: "project:\u76F4\u64AD\u8FD0\u8425",
    name: "\u76F4\u64AD\u8FD0\u8425",
    category: "\u5185\u5BB9",
    goal: "\u628A\u76F4\u64AD\u590D\u76D8\u7ED3\u8BBA\u7528\u5230\u4E0B\u4E00\u573A\u76F4\u64AD\u3002",
    owner: "\u8FD0\u8425\u7EC4",
    next: "\u9009\u51FA\u4E09\u6BB5\u503C\u5F97\u590D\u7528\u7684\u8BB2\u89E3\u7247\u6BB5\u3002",
    background: "\u6BCF\u6B21\u76F4\u64AD\u7684\u7ECF\u9A8C\u5F88\u96BE\u4F20\u5230\u4E0B\u4E00\u573A\u3002",
    currentProgress: "\u5DF2\u5B8C\u6210\u4E0A\u4E00\u573A\u76F4\u64AD\u590D\u76D8\uFF0C\u6574\u7406\u51FA\u516D\u6BB5\u5019\u9009\u7247\u6BB5\u3002",
    completed: "\u5DF2\u5B8C\u6210\u4E0A\u4E00\u573A\u76F4\u64AD\u590D\u76D8\uFF0C\u6574\u7406\u51FA\u516D\u6BB5\u5019\u9009\u7247\u6BB5\u3002",
    doing: "\u6B63\u5728\u6BD4\u8F83\u4E0D\u540C\u8BB2\u89E3\u7247\u6BB5\u7684\u89C2\u4F17\u53CD\u9988\u3002",
    history: [
      { offsetDays: -3, text: "\u5DF2\u5B8C\u6210\u4E0A\u4E00\u573A\u76F4\u64AD\u590D\u76D8\u3002" },
      { offsetDays: -5, text: "\u6574\u7406\u76F4\u64AD\u8F6C\u5199\u7A3F\u548C\u89C2\u4F17\u63D0\u95EE\u3002" },
      { offsetDays: -8, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u76F4\u64AD\u8FD0\u8425", "\u811A\u672C\u8349\u7A3F.md", "\u811A\u672C\u8349\u7A3F\uFF1A\u4E0B\u4E00\u573A\u76F4\u64AD\u7684\u5F00\u573A\u4E0E\u6392\u54C1\u987A\u5E8F\u3002")
    ],
    delivery: deliveryDoc("\u76F4\u64AD\u590D\u76D8\u62A5\u544A.md", "\u6574\u7406\u4E86\u4EA7\u54C1\u51FA\u573A\u987A\u5E8F\u3001\u8BB2\u89E3\u4EAE\u70B9\u548C\u89C2\u4F17\u95EE\u9898\u3002")
  },
  {
    key: "project:\u5C0F\u7EA2\u4E66\u8D26\u53F7\u8FD0\u8425",
    name: "\u5C0F\u7EA2\u4E66\u8D26\u53F7\u8FD0\u8425",
    category: "\u5185\u5BB9",
    goal: "\u5B8C\u6210\u9996\u6279\u7B14\u8BB0\u6D4B\u8BD5\u3002",
    owner: "\u5185\u5BB9\u7EC4",
    next: "\u5BF9\u6BD4\u524D\u4E09\u7BC7\u7B14\u8BB0\u7684\u6536\u85CF\u548C\u8BC4\u8BBA\u3002",
    background: "\u7528\u6237\u53CD\u9988\u5206\u6563\u5728\u591A\u7BC7\u7B14\u8BB0\u4E0B\uFF0C\u9700\u8981\u7EDF\u4E00\u6D4B\u8BD5\u540E\u518D\u653E\u5927\u3002",
    currentProgress: "\u9996\u6279\u4E09\u7BC7\u7B14\u8BB0\u5DF2\u53D1\u5E03\u3002",
    completed: "\u9996\u6279\u4E09\u7BC7\u7B14\u8BB0\u5DF2\u53D1\u5E03\u3002",
    doing: "\u6B63\u5728\u6574\u7406\u300A\u7B14\u8BB0\u6D4B\u8BD5\u8BA1\u5212\u300B\u7684\u53CD\u9988\u3002",
    history: [
      { offsetDays: -4, text: "\u9996\u6279\u4E09\u7BC7\u7B14\u8BB0\u5DF2\u53D1\u5E03\u3002" },
      { offsetDays: -6, text: "\u786E\u5B9A\u672C\u9636\u6BB5\u76EE\u6807\uFF0C\u6574\u7406\u4E86\u7B2C\u4E00\u6279\u9879\u76EE\u8D44\u6599\u3002" },
      { offsetDays: -9, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u5C0F\u7EA2\u4E66\u8D26\u53F7\u8FD0\u8425", "\u7B14\u8BB0\u6D4B\u8BD5\u8BB0\u5F55.md", "\u7B14\u8BB0\u6D4B\u8BD5\u8BB0\u5F55\uFF1A\u9996\u6279\u4E09\u7BC7\u7B14\u8BB0\u7684\u53D1\u5E03\u4E0E\u4E92\u52A8\u60C5\u51B5\u3002")
    ],
    delivery: deliveryDoc("\u7B14\u8BB0\u6D4B\u8BD5\u8BA1\u5212.md", "\u6309\u4E3B\u9898\u6D4B\u8BD5\u4E09\u7BC7\u7B14\u8BB0\u7684\u6536\u85CF\u548C\u8BC4\u8BBA\u8868\u73B0\u3002")
  },
  {
    key: "project:\u4F01\u4E1A AI \u5B9E\u6218\u8BFE",
    name: "\u4F01\u4E1A AI \u5B9E\u6218\u8BFE",
    category: "\u8BFE\u7A0B",
    goal: "\u8BA9\u5B66\u5458\u72EC\u7ACB\u5B8C\u6210\u5DE5\u4F5C\u6D41\u3002",
    owner: "\u6559\u7814\u7EC4",
    next: "\u4E3A\u7B2C\u4E8C\u8282\u8BFE\u5F55\u5236\u64CD\u4F5C\u793A\u8303\u3002",
    background: "\u5B66\u5458\u60F3\u8DDF\u7740\u771F\u5B9E\u64CD\u4F5C\u5B8C\u6210\u7EC3\u4E60\uFF0C\u800C\u4E0D\u662F\u53EA\u542C\u6982\u5FF5\u3002",
    currentProgress: "\u8BFE\u7A0B\u5927\u7EB2\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u8282\u6F14\u793A\u5DF2\u5F55\u5236\u3002",
    completed: "\u8BFE\u7A0B\u5927\u7EB2\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u8282\u6F14\u793A\u5DF2\u5F55\u5236\u3002",
    doing: "\u6B63\u5728\u6574\u7406\u300A\u8BFE\u7A0B\u5927\u7EB2\u300B\u7684\u53CD\u9988\u3002",
    history: [
      { offsetDays: -5, text: "\u8BFE\u7A0B\u5927\u7EB2\u5DF2\u5B9A\uFF0C\u7B2C\u4E00\u8282\u6F14\u793A\u5DF2\u5F55\u5236\u3002" },
      { offsetDays: -7, text: "\u786E\u5B9A\u672C\u9636\u6BB5\u76EE\u6807\uFF0C\u6574\u7406\u4E86\u7B2C\u4E00\u6279\u9879\u76EE\u8D44\u6599\u3002" },
      { offsetDays: -10, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u4F01\u4E1A AI \u5B9E\u6218\u8BFE", "\u8BFE\u7A0B\u8D44\u6599.md", "\u8BFE\u7A0B\u8D44\u6599\uFF1A\u7B2C\u4E00\u8282\u6F14\u793A\u7684\u64CD\u4F5C\u6B65\u9AA4\u4E0E\u7EC3\u4E60\u3002")
    ],
    delivery: deliveryDoc("\u8BFE\u7A0B\u5927\u7EB2.md", "\u8BFE\u7A0B\u5927\u7EB2\uFF1A\u4ECE\u8BA4\u8BC6\u5DE5\u5177\u5230\u72EC\u7ACB\u5B8C\u6210\u4E00\u4E2A\u5DE5\u4F5C\u6D41\u3002")
  },
  {
    key: "project:\u5BA2\u6237\u6848\u4F8B\u5E93",
    name: "\u5BA2\u6237\u6848\u4F8B\u5E93",
    category: "\u5DE5\u5177\u4E0E\u7F51\u7AD9",
    goal: "\u8BA9\u9500\u552E\u5FEB\u901F\u627E\u5230\u9002\u7528\u6848\u4F8B\u3002",
    owner: "\u9500\u552E\u7EC4",
    next: "\u8865\u5145\u96F6\u552E\u884C\u4E1A\u5BA2\u6237\u7684\u4F7F\u7528\u53CD\u9988\u3002",
    background: "\u4E0D\u540C\u9500\u552E\u91CD\u590D\u5BFB\u627E\u540C\u4E00\u6279\u6848\u4F8B\uFF0C\u53E3\u5F84\u4E5F\u4E0D\u7EDF\u4E00\u3002",
    currentProgress: "\u6848\u4F8B\u5DF2\u6309\u884C\u4E1A\u5206\u7C7B\u3002",
    completed: "\u6848\u4F8B\u5DF2\u6309\u884C\u4E1A\u5206\u7C7B\u3002",
    doing: "\u6B63\u5728\u6574\u7406\u300A\u6848\u4F8B\u5206\u7C7B\u8868\u300B\u7684\u53CD\u9988\u3002",
    history: [
      { offsetDays: -6, text: "\u6848\u4F8B\u5DF2\u6309\u884C\u4E1A\u5206\u7C7B\u3002" },
      { offsetDays: -8, text: "\u786E\u5B9A\u672C\u9636\u6BB5\u76EE\u6807\uFF0C\u6574\u7406\u4E86\u7B2C\u4E00\u6279\u9879\u76EE\u8D44\u6599\u3002" },
      { offsetDays: -11, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u5BA2\u6237\u6848\u4F8B\u5E93", "\u6848\u4F8B\u6536\u96C6\u6E05\u5355.md", "\u6848\u4F8B\u6536\u96C6\u6E05\u5355\uFF1A\u6309\u884C\u4E1A\u5F85\u8865\u7684\u5BA2\u6237\u4F7F\u7528\u53CD\u9988\u3002")
    ],
    delivery: deliveryDoc("\u6848\u4F8B\u5206\u7C7B\u8868.md", "\u6309\u884C\u4E1A\u3001\u89C4\u6A21\u548C\u4F7F\u7528\u573A\u666F\u5206\u7C7B\u7684\u6848\u4F8B\u8868\u3002")
  },
  {
    key: "project:\u676D\u5DDE\u7EBF\u4E0B\u6C99\u9F99",
    name: "\u676D\u5DDE\u7EBF\u4E0B\u6C99\u9F99",
    category: "\u6D3B\u52A8",
    goal: "\u786E\u5B9A\u6C99\u9F99\u8BAE\u7A0B\u3002",
    owner: "\u6D3B\u52A8\u7EC4",
    next: "\u786E\u8BA4\u5206\u4EAB\u5609\u5BBE\u548C\u5230\u573A\u65F6\u95F4\u3002",
    background: "\u672C\u5730\u4F01\u4E1A\u5E0C\u671B\u9762\u5BF9\u9762\u4EA4\u6D41\u7ECF\u9A8C\u3002",
    currentProgress: "\u9996\u8F6E\u9080\u8BF7\u51FD\u5DF2\u53D1\u9001\u3002",
    completed: "\u9996\u8F6E\u9080\u8BF7\u51FD\u5DF2\u53D1\u9001\u3002",
    doing: "\u6B63\u5728\u6574\u7406\u300A\u9080\u8BF7\u51FD\u300B\u7684\u53CD\u9988\u3002",
    history: [
      { offsetDays: -7, text: "\u9996\u8F6E\u9080\u8BF7\u51FD\u5DF2\u53D1\u9001\u3002" },
      { offsetDays: -9, text: "\u786E\u5B9A\u672C\u9636\u6BB5\u76EE\u6807\uFF0C\u6574\u7406\u4E86\u7B2C\u4E00\u6279\u9879\u76EE\u8D44\u6599\u3002" },
      { offsetDays: -12, text: "\u542F\u52A8\u9879\u76EE\uFF0C\u660E\u786E\u672C\u9636\u6BB5\u76EE\u6807\u3002" }
    ],
    materials: [
      material("\u676D\u5DDE\u7EBF\u4E0B\u6C99\u9F99", "\u6C99\u9F99\u8BAE\u7A0B\u8349\u6848.md", "\u6C99\u9F99\u8BAE\u7A0B\u8349\u6848\uFF1A\u4E3B\u9898\u5206\u4EAB\u4E0E\u81EA\u7531\u4EA4\u6D41\u7684\u5B89\u6392\u3002")
    ],
    delivery: deliveryDoc("\u9080\u8BF7\u51FD.md", "\u9996\u8F6E\u9080\u8BF7\u51FD\u5DF2\u53D1\u9001\uFF0C\u7B49\u5F85\u786E\u8BA4\u5230\u573A\u3002")
  }
];
var STARTER_DOCS = [
  {
    key: "doc:\u6F14\u793A\u4E1A\u52A1\u89C4\u5219",
    dir: STARTER_BUSINESS_RULES_DIR,
    name: "\u6F14\u793A\u4E1A\u52A1\u89C4\u5219.md",
    content: "# \u6F14\u793A\u4E1A\u52A1\u89C4\u5219\n\n> \u6F14\u793A\u793A\u4F8B\u6587\u6863\uFF0C\u7528\u6765\u8BF4\u660E\u4E1A\u52A1\u8D44\u6599\u5728\u77E5\u8BC6\u5E93\u4E2D\u7684\u57FA\u672C\u653E\u6CD5\uFF0C\u53EF\u76F4\u63A5\u7F16\u8F91\u6216\u66FF\u6362\u3002\n\n- \u4E00\u4EFD\u539F\u4EF6\u53EA\u7EF4\u62A4\u4E00\u4E2A\u6B63\u5F0F\u4F4D\u7F6E\uFF0C\u5176\u4ED6\u4F4D\u7F6E\u7528\u94FE\u63A5\u5F15\u7528\u3002\n- \u9879\u76EE\u8FDB\u5C55\u5148\u5199\u300C\u5F53\u524D\u8FDB\u5C55 / \u5DF2\u5B8C\u6210 / \u6B63\u5728\u505A / \u4E0B\u4E00\u6B65\u300D\uFF0C\u518D\u8865\u8D44\u6599\u548C\u4EA4\u4ED8\u3002\n- \u6F14\u793A\u5185\u5BB9\u4E0E\u771F\u5B9E\u4E1A\u52A1\u5185\u5BB9\u5206\u5F00\u5B58\u653E\u3002\n"
  },
  {
    key: "doc:\u6F14\u793A\u5199\u4F5C\u98CE\u683C",
    dir: STARTER_WRITING_STYLE_DIR,
    name: "\u6F14\u793A\u5199\u4F5C\u98CE\u683C.md",
    content: "# \u6F14\u793A\u5199\u4F5C\u98CE\u683C\n\n> \u6F14\u793A\u793A\u4F8B\u6587\u6863\uFF0C\u7528\u6765\u8BF4\u660E\u5199\u4F5C\u98CE\u683C\u8D44\u6599\u5728\u77E5\u8BC6\u5E93\u4E2D\u7684\u57FA\u672C\u653E\u6CD5\uFF0C\u53EF\u76F4\u63A5\u7F16\u8F91\u6216\u66FF\u6362\u3002\n\n- \u6807\u9898\u5148\u8BF4\u6E05\u8BFB\u8005\u80FD\u5F97\u5230\u4EC0\u4E48\uFF0C\u907F\u514D\u5938\u5F20\u548C\u50AC\u4FC3\u3002\n- \u6B63\u6587\u7528\u81EA\u7136\u8BED\u6C14\uFF0C\u5C11\u7528\u611F\u53F9\u53F7\u3002\n- \u793A\u4F8B\u53EA\u8868\u8FBE\u98CE\u683C\u503E\u5411\uFF0C\u4E0D\u4EE3\u8868\u4EFB\u4F55\u5177\u4F53\u4F5C\u8005\u3002\n"
  }
];
var STARTER_SKILLS = [
  {
    key: "skill:\u5C0F\u7EA2\u4E66\u7B14\u8BB0\u5199\u4F5C",
    dirName: "\u5C0F\u7EA2\u4E66\u7B14\u8BB0\u5199\u4F5C",
    name: "space-xhs-writer",
    displayName: "\u5C0F\u7EA2\u4E66\u7B14\u8BB0\u5199\u4F5C",
    description: "\u628A\u4EA7\u54C1\u3001\u7ECF\u5386\u6216\u7D20\u6750\u5199\u6210\u4E00\u7BC7\u5B8C\u6574\u7684\u5C0F\u7EA2\u4E66\u7B14\u8BB0\u3002",
    category: "\u5185\u5BB9\u521B\u4F5C",
    input: "\u4E3B\u9898\u3001\u4EA7\u54C1\u4ECB\u7ECD\u6216\u4E00\u6BB5\u4E2A\u4EBA\u7ECF\u5386",
    output: "\u7B14\u8BB0\u6B63\u6587\u3001\u5F00\u5934\u3001\u4E92\u52A8\u7ED3\u5C3E\u3001\u6807\u7B7E\u548C\u81EA\u68C0\u7ED3\u679C",
    example: "\u628A\u6211\u7B2C\u4E00\u6B21\u7ED9\u4F01\u4E1A\u505A AI \u57F9\u8BAD\u7684\u7ECF\u5386\u5199\u6210\u5C0F\u7EA2\u4E66\u7B14\u8BB0\u3002"
  },
  {
    key: "skill:\u76F4\u64AD\u6574\u573A\u7B56\u5212",
    dirName: "\u76F4\u64AD\u6574\u573A\u7B56\u5212",
    name: "helin-livestream-planning-master",
    displayName: "\u76F4\u64AD\u6574\u573A\u7B56\u5212",
    description: "\u4ECE\u9884\u70ED\u5230\u6392\u54C1\uFF0C\u89C4\u5212\u4E00\u573A\u5E26\u8D27\u6216\u83B7\u5BA2\u76F4\u64AD\u3002",
    category: "\u76F4\u64AD\u7535\u5546",
    input: "\u76F4\u64AD\u5E73\u53F0\u3001\u76EE\u6807\u548C\u4EA7\u54C1\u6E05\u5355",
    output: "\u6574\u573A\u76F4\u64AD\u65B9\u6848\uFF0C\u6216\u5355\u72EC\u7684\u9884\u70ED\u3001\u6392\u54C1\u65B9\u6848",
    example: "\u5E2E\u6211\u7B56\u5212\u4E00\u573A\u89C6\u9891\u53F7\u77E5\u8BC6\u4ED8\u8D39\u76F4\u64AD\uFF0C\u91CD\u70B9\u5B89\u6392\u5F00\u573A\u548C\u6392\u54C1\u3002"
  },
  {
    key: "skill:\u516C\u4F17\u53F7\u957F\u6587\u6392\u7248",
    dirName: "\u516C\u4F17\u53F7\u957F\u6587\u6392\u7248",
    name: "wechat-longform-formatter",
    displayName: "\u516C\u4F17\u53F7\u957F\u6587\u6392\u7248",
    description: "\u4E3A\u5DF2\u6709\u6587\u7AE0\u9009\u62E9\u7248\u5F0F\uFF0C\u751F\u6210\u53EF\u9884\u89C8\u7684\u516C\u4F17\u53F7\u6392\u7248\u3002",
    category: "\u5185\u5BB9\u521B\u4F5C",
    input: "\u5DF2\u5199\u597D\u7684\u516C\u4F17\u53F7\u6587\u7AE0\u4E0E\u98CE\u683C\u504F\u597D",
    output: "\u6807\u9898\u3001\u6392\u7248\u6B63\u6587\u548C\u53EF\u6253\u5F00\u7684 HTML \u6587\u4EF6",
    example: "\u4FDD\u7559\u6587\u7AE0\u539F\u6587\uFF0C\u5E2E\u6211\u6392\u6210\u9002\u5408\u624B\u673A\u9605\u8BFB\u7684\u516C\u4F17\u53F7\u6587\u7AE0\u3002"
  },
  {
    key: "skill:\u8BBF\u8C08\u89C6\u9891\u5305\u88C5",
    dirName: "\u8BBF\u8C08\u89C6\u9891\u5305\u88C5",
    name: "video-wrapper",
    displayName: "\u8BBF\u8C08\u89C6\u9891\u5305\u88C5",
    description: "\u6839\u636E\u5B57\u5E55\u8BBE\u8BA1\u82B1\u5B57\u3001\u4EBA\u7269\u4ECB\u7ECD\u548C\u7AE0\u8282\u6807\u9898\u3002",
    category: "\u89C6\u9891\u5236\u4F5C",
    input: "\u8BBF\u8C08\u89C6\u9891\u4E0E\u5BF9\u5E94\u5B57\u5E55",
    output: "\u5148\u7ED9\u51FA\u5305\u88C5\u5EFA\u8BAE\uFF0C\u786E\u8BA4\u540E\u518D\u6E32\u67D3\u89C6\u9891",
    example: "\u7ED9\u8FD9\u6BB5\u8BBF\u8C08\u8BBE\u8BA1\u4EBA\u7269\u4ECB\u7ECD\u548C\u7AE0\u8282\u6807\u9898\uFF0C\u5148\u7ED9\u6211\u770B\u5EFA\u8BAE\u3002"
  },
  {
    key: "skill:\u5C0F\u7EA2\u4E66\u6807\u9898\u751F\u6210",
    dirName: "\u5C0F\u7EA2\u4E66\u6807\u9898\u751F\u6210",
    name: "space-xhs-title",
    displayName: "\u5C0F\u7EA2\u4E66\u6807\u9898\u751F\u6210",
    description: "\u4E3A\u540C\u4E00\u4E2A\u9009\u9898\u751F\u6210\u591A\u4E2A\u6807\u9898\uFF0C\u5E76\u6BD4\u8F83\u641C\u7D22\u8BCD\u548C\u4EBA\u7FA4\u5339\u914D\u5EA6\u3002",
    category: "\u5185\u5BB9\u521B\u4F5C",
    input: "\u4E3B\u9898\u3001\u7B14\u8BB0\u8349\u7A3F\u6216\u73B0\u6709\u6807\u9898",
    output: "\u5019\u9009\u6807\u9898\u3001\u8BC4\u5206\u548C\u6BD4\u8F83\u7ED3\u679C",
    example: "\u4E3A\u8FD9\u6BB5 AI \u529E\u516C\u7B14\u8BB0\u8D77\u4E00\u7EC4\u6807\u9898\uFF0C\u8BF4\u660E\u54EA\u4E9B\u66F4\u9002\u5408\u4F01\u4E1A\u8001\u677F\u3002"
  },
  {
    key: "skill:\u76F4\u64AD\u5E26\u8D27\u590D\u76D8",
    dirName: "\u76F4\u64AD\u5E26\u8D27\u590D\u76D8",
    name: "helin-analyze-livestream-commerce",
    displayName: "\u76F4\u64AD\u5E26\u8D27\u590D\u76D8",
    description: "\u4ECE\u76F4\u64AD\u8F6C\u5199\u7A3F\u91CC\u627E\u51FA\u6392\u54C1\u987A\u5E8F\u548C\u4FC3\u5355\u73AF\u8282\u3002",
    category: "\u76F4\u64AD\u7535\u5546",
    input: "\u4E2D\u6587\u76F4\u64AD\u5E26\u8D27\u56DE\u653E\u8F6C\u5199\u7A3F",
    output: "\u5E26\u6709\u539F\u6587\u4F9D\u636E\u7684\u76F4\u64AD\u62C6\u89E3\u62A5\u544A",
    example: "\u6309\u5546\u54C1\u51FA\u573A\u987A\u5E8F\u62C6\u89E3\u8FD9\u573A\u76F4\u64AD\uFF0C\u6807\u51FA\u6BCF\u6B21\u4FC3\u5355\u7684\u8BDD\u672F\u3002"
  }
];
function starterSkillContent(skill) {
  const lines = [
    "---",
    `name: ${skill.name}`,
    `description: ${skill.description}`,
    `display_name: ${skill.displayName}`,
    `category: ${skill.category}`,
    `input: ${skill.input}`,
    `output: ${skill.output}`,
    `example: ${skill.example}`,
    "---",
    "",
    `# ${skill.displayName}`,
    "",
    skill.description,
    "",
    `## \u4F60\u63D0\u4F9B

${skill.input}`,
    "",
    `## \u4F60\u5F97\u5230

${skill.output}`,
    "",
    `## \u4F7F\u7528\u793A\u4F8B

\u201C${skill.example}\u201D`,
    ""
  ];
  return lines.join("\n");
}
function starterHistoryFor(project, day = /* @__PURE__ */ new Date()) {
  const base = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  return (project.history || []).map((entry) => {
    const date = new Date(base);
    date.setDate(date.getDate() + (Number(entry.offsetDays) || 0));
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const dayOfMonth = String(date.getDate()).padStart(2, "0");
    return { date: `${date.getFullYear()}-${month}-${dayOfMonth}`, text: entry.text };
  });
}

// src/server/library.js
function emptyState() {
  return {
    version: 1,
    libraryId: null,
    createdAt: null,
    initialized: false,
    structure: null,
    revision: 0,
    docs: {},
    skills: {},
    projects: {},
    deliveries: {},
    offers: {},
    changes: [],
    sessionBindings: {},
    personaTemplateInit: null,
    starterExamples: null
  };
}
var KnowledgeLibrary = class {
  constructor(root, env = process.env, options = {}) {
    this.root = resolve7(root);
    this.env = env;
    this.options = options;
    this.externalState = typeof options.stateDir === "string" && options.stateDir.trim() ? resolve7(options.stateDir) : null;
    this.stateDir = this.externalState || join4(this.root, META_DIR);
    this.stateFile = join4(this.stateDir, STATE_FILE);
    this.lockFile = join4(this.stateDir, LOCK_FILE);
    this.name = typeof options.name === "string" && options.name.trim() ? options.name.trim() : basename4(this.root) || "\u77E5\u8BC6\u5E93";
    this.forcedReadOnly = options.readonly === true || options.readOnly === true || options.mode === "readonly";
    this.instanceId = typeof options.instanceId === "string" && options.instanceId ? options.instanceId : randomUUID();
    this.state = emptyState();
    this.loaded = false;
    this.loadPromise = null;
    this.queue = Promise.resolve();
    this.watchHandle = null;
    this.pollTimer = null;
    this.debounceTimer = null;
    this.watching = false;
    this.disposed = false;
    this.lastScanAt = null;
    this.lastScanError = null;
    this.lastReason = null;
    this.watcherMode = "off";
    this.missingRoot = !existsSync4(this.root);
    this.readOnly = this.forcedReadOnly;
    this.lockConflict = null;
    this.lockHeld = false;
    this.waiters = /* @__PURE__ */ new Set();
    this.onDocsChanged = typeof options.onDocsChanged === "function" ? options.onDocsChanged : null;
  }
  async load() {
    if (this.loaded) return;
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = this._load().finally(() => {
      this.loadPromise = null;
    });
    return this.loadPromise;
  }
  async _load() {
    this.missingRoot = !existsSync4(this.root);
    if (!this.missingRoot) {
      try {
        const parsed = JSON.parse(await readFile4(this.stateFile, "utf8"));
        if (parsed && parsed.version === 1) {
          const base = emptyState();
          this.state = { ...base, ...parsed };
          for (const key of ["docs", "skills", "projects", "deliveries", "offers", "sessionBindings"]) {
            if (!isPlainObject(this.state[key])) this.state[key] = {};
          }
          if (!Array.isArray(this.state.changes)) this.state.changes = [];
          this.state.revision = Number.isInteger(this.state.revision) && this.state.revision >= 0 ? this.state.revision : 0;
        }
      } catch {
      }
    }
    const expectedLibraryId = libraryIdFor(this.root);
    if (!this.state.libraryId || this.state.libraryId !== expectedLibraryId) {
      this.state.libraryId = expectedLibraryId;
      if (!this.state.createdAt) this.state.createdAt = nowIso();
    }
    if (!this.missingRoot && !this.disposed) {
      const rootStat = await stat2(this.root).catch(() => null);
      if (rootStat && rootStat.isDirectory()) {
        if (!this.state.initialized) this.state.initialized = await this._detectInitializedFs();
        if (this.state.initialized && !this.disposed) this.tryAcquireLock();
      }
    }
    this.loaded = true;
  }
  async persist() {
    if (!this.state.initialized || this.disposed) return false;
    if (this.forcedReadOnly) {
      if (!this.externalState || !this.lockHeld || this.lockConflict) return false;
    } else if (this.readOnly || !this.lockHeld) return false;
    if (!existsSync4(this.root)) return false;
    try {
      await mkdir4(this.stateDir, { recursive: true });
      const copy = { ...this.state, changes: (Array.isArray(this.state.changes) ? this.state.changes : []).slice(-MAX_CHANGES) };
      await atomicWrite(this.stateFile, `${JSON.stringify(copy, null, 2)}
`);
      return true;
    } catch {
      this.lastScanError = "STATE_WRITE_FAILED";
      return false;
    }
  }
  serialize(work) {
    const run = this.queue.then(work, work);
    this.queue = run.then(() => void 0, () => void 0);
    return run;
  }
  /* ------------------------------- locking ------------------------------- */
  markLockConflict(existing, reason = "LOCK_CONFLICT") {
    this.lockHeld = false;
    this.readOnly = true;
    this.lockConflict = existing ? {
      pid: Number.isInteger(existing.pid) ? existing.pid : null,
      instanceId: typeof existing.instanceId === "string" ? existing.instanceId : null,
      at: existing.at || existing.acquiredAt || null
    } : { pid: null, instanceId: null, at: null, reason };
  }
  tryAcquireLock() {
    if (this.lockHeld) return true;
    if (this.disposed) return false;
    if (!existsSync4(this.root)) return false;
    try {
      mkdirSync(this.stateDir, { recursive: true });
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const at = nowIso();
        const payload = JSON.stringify({ pid: process.pid, instanceId: this.instanceId, at, acquiredAt: at });
        try {
          writeFileSync2(this.lockFile, payload, { encoding: "utf8", flag: "wx" });
          this.lockHeld = true;
          this.readOnly = this.forcedReadOnly;
          this.lockConflict = null;
          return true;
        } catch (error) {
          if (error?.code !== "EEXIST") {
            this.markLockConflict(null, "LOCK_IO_ERROR");
            return false;
          }
          const existing = readLockFile(this.lockFile);
          if (existing && existing.instanceId === this.instanceId && isProcessAlive(existing.pid)) {
            this.lockHeld = true;
            this.readOnly = this.forcedReadOnly;
            this.lockConflict = null;
            return true;
          }
          if (!existing || !isProcessAlive(existing.pid)) {
            try {
              unlinkSync2(this.lockFile);
            } catch {
            }
            continue;
          }
          this.markLockConflict(existing);
          return false;
        }
      }
      this.markLockConflict(null, "LOCK_BUSY");
      return false;
    } catch {
      this.markLockConflict(null, "LOCK_IO_ERROR");
      return false;
    }
  }
  releaseLockSync() {
    if (!this.lockHeld) return;
    try {
      const current = readLockFile(this.lockFile);
      if (current && current.instanceId === this.instanceId) unlinkSync2(this.lockFile);
    } catch {
    }
    this.lockHeld = false;
  }
  async assertWritable() {
    if (this.disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u5DF2\u505C\u7528");
    if (!existsSync4(this.root)) {
      this.missingRoot = true;
      throw new KnowledgeError(409, "ROOT_MISSING", "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528");
    }
    if (!this.lockHeld) this.tryAcquireLock();
    if (!this.lockHeld || this.lockConflict || this.readOnly && !this.forcedReadOnly) {
      throw new KnowledgeError(423, "LIBRARY_LOCKED", "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u5B9E\u4F8B\u4E3A\u53EA\u8BFB\uFF1B\u8BF7\u5173\u95ED\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u540E\u91CD\u8BD5");
    }
    if (this.forcedReadOnly) throw new KnowledgeError(403, "READ_ONLY", "\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u4FEE\u6539\u6587\u6863");
  }
  async assertStateWritable() {
    if (this.disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u5DF2\u505C\u7528");
    if (!existsSync4(this.root)) {
      this.missingRoot = true;
      throw new KnowledgeError(409, "ROOT_MISSING", "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528");
    }
    if (!this.lockHeld) this.tryAcquireLock();
    if (!this.lockHeld || this.lockConflict || this.readOnly && !this.forcedReadOnly) {
      throw new KnowledgeError(423, "LIBRARY_LOCKED", "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u5B9E\u4F8B\u4E3A\u53EA\u8BFB\uFF1B\u8BF7\u5173\u95ED\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u540E\u91CD\u8BD5");
    }
    if (this.forcedReadOnly && !this.externalState) throw new KnowledgeError(403, "READ_ONLY", "\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F");
  }
  /* ------------------------------- paths --------------------------------- */
  async _detectInitializedFs() {
    if (!existsSync4(this.root)) return false;
    for (const dir of TOP_DIRS) {
      try {
        const s = await stat2(join4(this.root, dir.name));
        if (s.isDirectory()) return true;
      } catch {
      }
    }
    return false;
  }
  async detectInitialized() {
    await this.load();
    return this._detectInitializedFs();
  }
  async resolveSafe(rel) {
    const clean = safeRel(rel);
    if (!clean) throw new KnowledgeError(400, "INVALID_PATH", "\u65E0\u6548\u7684\u8D44\u6E90\u8DEF\u5F84");
    const target = resolve7(this.root, clean);
    if (!isWithin(this.root, target)) throw new KnowledgeError(400, "INVALID_PATH", "\u8D44\u6E90\u8DEF\u5F84\u8D85\u51FA\u77E5\u8BC6\u5E93\u6839");
    try {
      const realRoot = await realpath(this.root);
      let existing = target;
      while (!existsSync4(existing)) {
        const parent = dirname6(existing);
        if (parent === existing) break;
        existing = parent;
      }
      if (existsSync4(existing)) {
        const realExisting = await realpath(existing);
        if (!isWithin(realRoot, realExisting)) throw new KnowledgeError(403, "PATH_ESCAPE", "\u8D44\u6E90\u8DEF\u5F84\u6307\u5411\u77E5\u8BC6\u5E93\u4E4B\u5916");
      }
    } catch (error) {
      if (error instanceof KnowledgeError) throw error;
    }
    return { rel: clean, abs: target };
  }
  /* ------------------------------- scanning ------------------------------ */
  async scanFile(abs) {
    const s = await stat2(abs);
    if (!s.isFile()) return null;
    return { size: s.size, mtimeMs: Math.round(s.mtimeMs) };
  }
  async walk(absDir, relDir, out) {
    let entries;
    try {
      entries = await readdir2(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase();
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith(".tmp")) continue;
      const abs = join4(absDir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) continue;
      let info = null;
      try {
        info = await lstat2(abs);
      } catch {
        continue;
      }
      if (info.isSymbolicLink()) continue;
      if (info.isDirectory()) {
        if (!isWithin(this.root, abs)) continue;
        out.dirs.push(rel);
        await this.walk(abs, rel, out);
      } else if (info.isFile()) {
        out.files.push({ rel, abs });
      }
    }
  }
  async hashFile(abs) {
    try {
      const s = await stat2(abs);
      if (s.size > 8 * 1024 * 1024) return `size:${s.size}:${Math.round(s.mtimeMs)}`;
      return sha256(await readFile4(abs));
    } catch {
      return null;
    }
  }
  async reconcile(reason = "scan", progress = null) {
    return this.serialize(() => this._reconcile(reason, progress));
  }
  async _reconcile(reason = "scan", progress = null) {
    if (this.disposed) return;
    if (!existsSync4(this.root)) {
      this.missingRoot = true;
      this.lastScanAt = nowIso();
      this.stopFsWatch();
      this.lastReason = reason;
      return;
    }
    const rootStat = await stat2(this.root).catch(() => null);
    if (!rootStat || !rootStat.isDirectory()) {
      this.missingRoot = true;
      this.lastScanAt = nowIso();
      this.stopFsWatch();
      this.lastReason = reason;
      return;
    }
    this.missingRoot = false;
    if (!this.state.initialized) {
      if (await this._detectInitializedFs()) this.state.initialized = true;
      else {
        this.lastScanAt = nowIso();
        this.lastScanError = null;
        this.lastReason = reason;
        this.ensureFsWatch();
        return;
      }
    }
    if (!this.lockHeld && !this.disposed) this.tryAcquireLock();
    const collected = { dirs: [], files: [] };
    await this.walk(this.root, "", collected);
    const nextDocs = {};
    const prevDocs = isPlainObject(this.state.docs) ? this.state.docs : {};
    const changes = [];
    const at = nowIso();
    const progressTotal = collected.files.filter((file) => isTextPath(file.rel)).length;
    let progressDone = 0;
    const reportProgress = () => {
      if (typeof progress !== "function") return;
      try {
        progress(progressDone, progressTotal);
      } catch {
      }
    };
    for (const file of collected.files) {
      const rel = file.rel;
      let s;
      try {
        s = await this.scanFile(file.abs);
      } catch {
        continue;
      }
      if (!s) continue;
      const prev = prevDocs[rel];
      let hash = prev && prev.size === s.size && prev.mtimeMs === s.mtimeMs ? prev.hash : null;
      if (!hash) hash = await this.hashFile(file.abs);
      if (!hash) continue;
      if (prev && prev.hash === hash) {
        nextDocs[rel] = { ...prev, size: s.size, mtimeMs: s.mtimeMs };
        if (isTextPath(rel)) {
          progressDone += 1;
          reportProgress();
        }
        continue;
      }
      nextDocs[rel] = { hash, size: s.size, mtimeMs: s.mtimeMs, kind: isTextPath(rel) ? "document" : "file", updatedAt: at };
      changes.push({ type: prev ? "updated" : "added", rel, at });
      if (isTextPath(rel)) {
        progressDone += 1;
        reportProgress();
      }
    }
    for (const rel of Object.keys(prevDocs)) {
      if (!nextDocs[rel]) changes.push({ type: "removed", rel, at });
    }
    this.state.docs = nextDocs;
    await this.scanSkills(collected.files, nextDocs, changes, at);
    const discovery = await this.discoverProjects(collected, nextDocs);
    if (changes.length > 0 || discovery.changed) {
      const nextRevision = (this.state.revision || 0) + 1;
      const stamped = changes.map((c) => ({ revision: nextRevision, type: c.type, rel: c.rel, at: c.at || at }));
      this.state.revision = nextRevision;
      const previousChanges = Array.isArray(this.state.changes) ? this.state.changes : [];
      this.state.changes = [...previousChanges, ...stamped].slice(-MAX_CHANGES);
      this.state.lastChangeAt = at;
      this.lastScanAt = at;
      this.lastScanError = null;
      await this.persist();
      this.notifyWaiters();
      if (stamped.length > 0) this.emitDocsChanged({ revision: this.state.revision, changes: stamped, reason, at });
    } else {
      this.lastScanAt = at;
      this.lastScanError = null;
    }
    this.lastReason = reason;
    this.ensureFsWatch();
  }
  /**
   * Register standard projects found by the scan but missing from
   * `state.projects` (copied/legacy folders). Registration only writes the
   * library state file — source folders, READMEs and the generated project
   * index are never touched, so read-only external-state libraries work too.
   * Returns whether the registration set changed (one revision bump upstream).
   */
  async discoverProjects(collected, nextDocs) {
    const result = { changed: false, added: [], migrated: [] };
    if (!isPlainObject(this.state.projects)) this.state.projects = {};
    const dirSet = new Set(collected.dirs);
    const candidates = [];
    for (const file of collected.files) {
      const located = projectFromReadmeRel(file.rel);
      if (!located) continue;
      if (safeRel(file.rel) !== file.rel || safeRel(located.rel) !== located.rel) continue;
      candidates.push({ ...located, readmeRel: file.rel, abs: file.abs });
    }
    if (candidates.length === 0) return result;
    const byRel = /* @__PURE__ */ new Map();
    for (const [id, project] of Object.entries(this.state.projects)) {
      if (project && typeof project.rel === "string") byRel.set(project.rel, { id, project });
    }
    const groups = /* @__PURE__ */ new Map();
    for (const candidate of candidates) {
      let parsed = null;
      try {
        const info = await lstat2(candidate.abs);
        if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue;
        parsed = parseProjectReadme(await readFile4(candidate.abs, "utf8"), candidate.name);
      } catch {
        continue;
      }
      const present = presentProjectSubdirs(candidate.rel, dirSet);
      if (!readmeQualifiesAsProject(parsed, present)) continue;
      const id = parsed.projectId || projectIdForRel(this.root, candidate.rel);
      const readmeDoc = nextDocs[candidate.readmeRel];
      const mtimeMs = Number(readmeDoc?.mtimeMs);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push({
        ...candidate,
        id,
        owner: parsed.owner || "",
        category: candidate.categorySegment || (safeName(parsed.category || "") || "\u672A\u5206\u7C7B"),
        createdAt: Number.isFinite(mtimeMs) && mtimeMs > 0 ? new Date(mtimeMs).toISOString() : typeof this.state.createdAt === "string" && this.state.createdAt ? this.state.createdAt : null
      });
    }
    for (const [id, group] of groups) {
      const registered = own(this.state.projects, id) ? this.state.projects[id] : null;
      const registeredExists = Boolean(registered && typeof registered.rel === "string" && existsSync4(join4(this.root, registered.rel)));
      if (registeredExists) continue;
      const viable = group.filter((candidate2) => {
        const holder = byRel.get(candidate2.rel);
        return !holder || holder.id === id;
      });
      if (viable.length !== 1) continue;
      const candidate = viable[0];
      if (registered) {
        const previousRel = registered.rel;
        registered.rel = candidate.rel;
        registered.name = candidate.name;
        registered.category = candidate.category;
        if (candidate.owner) registered.owner = candidate.owner;
        const delivery = isPlainObject(this.state.deliveries) ? this.state.deliveries[id] : null;
        if (delivery && typeof delivery.rel === "string" && typeof previousRel === "string" && delivery.rel.startsWith(`${previousRel}/`)) {
          const suffix = delivery.rel.slice(previousRel.length);
          const movedRel = `${candidate.rel}${suffix}`;
          if (own(nextDocs, movedRel)) delivery.rel = movedRel;
        }
        byRel.delete(previousRel);
        byRel.set(candidate.rel, { id, project: registered });
        result.changed = true;
        result.migrated.push(id);
        continue;
      }
      const project = {
        id,
        name: candidate.name,
        category: candidate.category,
        rel: candidate.rel,
        owner: candidate.owner,
        createdAt: candidate.createdAt
      };
      this.state.projects[id] = project;
      byRel.set(candidate.rel, { id, project });
      result.changed = true;
      result.added.push(id);
    }
    return result;
  }
  emitDocsChanged(event) {
    if (this.disposed || typeof this.onDocsChanged !== "function") return;
    try {
      this.onDocsChanged(event);
    } catch {
    }
  }
  async scanSkills(files, nextDocs, changes, at) {
    const skillMap = {};
    const skillsState = isPlainObject(this.state.skills) ? this.state.skills : {};
    const prefix = `${SKILLS_DIR}/`;
    const byDir = /* @__PURE__ */ new Map();
    for (const file of files) {
      if (!file.rel.startsWith(prefix)) continue;
      const rest = file.rel.slice(prefix.length);
      const parts = rest.split("/");
      if (parts.length < 2) continue;
      const skillDir = parts[0];
      if (!byDir.has(skillDir)) byDir.set(skillDir, []);
      byDir.get(skillDir).push(file);
    }
    for (const [skillName, rawFiles] of byDir) {
      const relDir = `${SKILLS_DIR}/${skillName}`;
      const skillFiles = rawFiles.slice().sort((a, b) => a.rel.localeCompare(b.rel));
      const main = skillFiles.find((f) => f.rel === `${relDir}/SKILL.md`);
      if (!main) continue;
      const fileList = skillFiles.map((f) => f.rel.slice(relDir.length + 1));
      const manifest = skillFiles.map((f) => `${f.rel.slice(relDir.length + 1)}:${nextDocs[f.rel]?.hash || ""}`).sort().join("\n");
      const packageHash = sha256(manifest);
      const prev = own(skillsState, relDir) ? skillsState[relDir] : null;
      const source = { kind: "local", rel: relDir };
      const hostEffective = { status: "unknown", version: null };
      if (prev && prev.valid && prev.hash === packageHash && own(prev, "displayName")) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective };
        continue;
      }
      if (prev && !prev.valid && prev.currentHash === packageHash && own(prev, "displayName")) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective };
        continue;
      }
      let parsed = { data: {}, body: "", hasFrontmatter: false };
      let readError = null;
      try {
        parsed = parseFrontmatter(await readFile4(main.abs, "utf8"));
      } catch {
        readError = "SKILL.md \u65E0\u6CD5\u8BFB\u53D6";
      }
      const skillNm = typeof parsed.data.name === "string" ? parsed.data.name.trim() : "";
      const description = typeof parsed.data.description === "string" ? parsed.data.description.trim() : "";
      const version = typeof parsed.data.version === "string" && parsed.data.version.trim() ? parsed.data.version.trim() : null;
      const displayScalar = (...keys) => {
        for (const key of keys) {
          const value = parsed.data[key];
          if (typeof value === "string" && value.trim()) return value.trim();
        }
        return null;
      };
      const skillCategory = displayScalar("category");
      const skillInput = displayScalar("input");
      const skillOutput = displayScalar("output");
      const skillExample = displayScalar("example");
      const displayName = displayScalar("display_name", "displayName", "title") || skillNm || (prev && typeof prev.name === "string" && prev.name.trim() ? prev.name.trim() : "") || skillName;
      const displayFields = {
        displayName,
        ...skillCategory ? { category: skillCategory } : {},
        ...skillInput ? { input: skillInput } : {},
        ...skillOutput ? { output: skillOutput } : {},
        ...skillExample ? { example: skillExample } : {}
      };
      const valid = Boolean(parsed.hasFrontmatter && skillNm && description);
      if (!valid) {
        const error = readError || (!parsed.hasFrontmatter ? "SKILL.md \u7F3A\u5C11\u6709\u6548\u7684 frontmatter\uFF08\u9700\u5305\u542B name \u4E0E description\uFF09" : "SKILL.md \u7684 frontmatter \u7F3A\u5C11 name \u6216 description");
        let record;
        if (prev && (prev.valid || (prev.revision || 0) > 0 || prev.status === "invalid")) {
          const base = prev.valid ? prev : prev;
          record = {
            ...base,
            ...displayFields,
            rel: relDir,
            name: base.name || skillNm || skillName,
            description: base.description || description || "",
            version: base.version ?? version ?? null,
            revision: base.revision || 0,
            hash: base.hash ?? (prev.valid ? prev.hash : null),
            valid: false,
            status: "invalid",
            error,
            currentHash: packageHash,
            files: fileList,
            updatedAt: base.updatedAt ?? null,
            detectedAt: prev.status === "invalid" ? prev.detectedAt || at : at,
            lastSeenAt: at,
            source,
            hostEffective
          };
        } else {
          record = {
            rel: relDir,
            ...displayFields,
            name: skillNm || skillName,
            description: description || "",
            version,
            revision: 0,
            hash: packageHash,
            currentHash: packageHash,
            valid: false,
            status: "invalid",
            error,
            files: fileList,
            updatedAt: null,
            detectedAt: at,
            lastSeenAt: at,
            source,
            hostEffective
          };
        }
        for (const key of ["category", "input", "output", "example"]) {
          if (!own(displayFields, key)) delete record[key];
        }
        skillMap[relDir] = record;
        const prevSig = prev ? `${prev.status}:${prev.currentHash || prev.hash || ""}:${prev.error || ""}` : "none";
        const nextSig = `invalid:${packageHash}:${error}`;
        if (prevSig !== nextSig) changes.push({ type: "skill-updated", rel: relDir, at });
        continue;
      }
      const priorRevision = prev ? Number.isInteger(prev.revision) ? prev.revision : 0 : 0;
      const samePackage = Boolean(prev && prev.valid && prev.hash === packageHash);
      const nextRevision = samePackage ? priorRevision : priorRevision + 1;
      skillMap[relDir] = {
        rel: relDir,
        ...displayFields,
        name: skillNm,
        description,
        version,
        revision: nextRevision,
        hash: packageHash,
        currentHash: packageHash,
        valid: true,
        status: "valid",
        error: null,
        files: fileList,
        updatedAt: samePackage ? prev.updatedAt ?? at : at,
        detectedAt: null,
        lastSeenAt: at,
        source,
        hostEffective
      };
      if (!samePackage) changes.push({ type: "skill-updated", rel: relDir, at });
    }
    for (const rel of Object.keys(skillsState)) {
      if (!own(skillMap, rel)) changes.push({ type: "skill-removed", rel, at });
    }
    this.state.skills = skillMap;
  }
  /* ------------------------------ bootstrap ------------------------------ */
  async initLibrary({ includeTemplates = false, subdirs = void 0, fullSubdirs = false } = {}) {
    const extra = normalizeSubdirRequests(subdirs);
    const includeAll = includeTemplates === true || fullSubdirs === true;
    return this.serialize(async () => {
      await this.load();
      if (this.disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u5DF2\u505C\u7528");
      if (existsSync4(this.root)) {
        const st = await stat2(this.root).catch(() => null);
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, "BOOTSTRAP_CONFLICT", "\u77E5\u8BC6\u5E93\u6839\u8DEF\u5F84\u5DF2\u5B58\u5728\u4F46\u4E0D\u662F\u76EE\u5F55");
      } else {
        try {
          await mkdir4(this.root, { recursive: true });
        } catch {
          throw new KnowledgeError(403, "ACCESS_DENIED", "\u65E0\u6CD5\u521B\u5EFA\u77E5\u8BC6\u5E93\u76EE\u5F55");
        }
        this.missingRoot = false;
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, "LIBRARY_LOCKED", "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u5B9E\u4F8B\u4E3A\u53EA\u8BFB\uFF1B\u8BF7\u5173\u95ED\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u540E\u91CD\u8BD5");
      }
      this.missingRoot = false;
      const created = [];
      const existing = [];
      const conflicts = [];
      const topStatus = /* @__PURE__ */ new Map();
      const ensureDir = async (rel) => {
        const abs = join4(this.root, rel);
        let info = null;
        try {
          info = await lstat2(abs);
        } catch (error) {
          if (error?.code !== "ENOENT") {
            if (!conflicts.includes(rel)) conflicts.push(rel);
            return false;
          }
        }
        if (info) {
          if (info.isSymbolicLink() || !info.isDirectory()) {
            if (!conflicts.includes(rel)) conflicts.push(rel);
            return false;
          }
          if (!existing.includes(rel)) existing.push(rel);
          return true;
        }
        try {
          await mkdir4(abs);
          if (!created.includes(rel)) created.push(rel);
          return true;
        } catch (error) {
          if (error?.code === "EEXIST") {
            const again = await lstat2(abs).catch(() => null);
            if (again && again.isDirectory() && !again.isSymbolicLink()) {
              if (!existing.includes(rel)) existing.push(rel);
              return true;
            }
          }
          if (!conflicts.includes(rel)) conflicts.push(rel);
          return false;
        }
      };
      for (const dir of TOP_DIRS) {
        const ok = await ensureDir(dir.name);
        topStatus.set(dir.name, ok);
      }
      const ensureChild = async (rel) => {
        const topName = rel.split("/")[0];
        if (topStatus.get(topName) === false) {
          if (!conflicts.includes(rel)) conflicts.push(rel);
          return false;
        }
        return ensureDir(rel);
      };
      if (topStatus.get("00-\u603B\u63A7\u53F0") !== false) await ensureChild("00-\u603B\u63A7\u53F0/05-\u9879\u76EE\u7BA1\u7406");
      const selectedChildren = /* @__PURE__ */ new Set();
      if (includeAll) {
        for (const dir of TOP_DIRS) {
          for (const child of dir.children) selectedChildren.add(`${dir.name}/${child}`);
        }
      }
      for (const entry of extra) {
        if (entry.includes("/")) selectedChildren.add(entry);
      }
      for (const dir of TOP_DIRS) {
        for (const child of dir.children) {
          const rel = `${dir.name}/${child}`;
          if (selectedChildren.has(rel)) await ensureChild(rel);
        }
      }
      if (topStatus.get("00-\u603B\u63A7\u53F0") !== false) {
        const guideDirOk = await ensureChild(GUIDE_DIR_REL);
        if (guideDirOk) {
          const guideAbs = join4(this.root, GUIDE_REL);
          let ginfo = null;
          try {
            ginfo = await lstat2(guideAbs);
          } catch {
          }
          if (ginfo) {
            if (ginfo.isSymbolicLink() || !ginfo.isFile()) {
              if (!conflicts.includes(GUIDE_REL)) conflicts.push(GUIDE_REL);
            } else if (!existing.includes(GUIDE_REL)) {
              existing.push(GUIDE_REL);
            }
          } else {
            const lines = ["# \u77E5\u8BC6\u5E93\u76EE\u5F55\u89C4\u5219", "", "\u672C\u5E93\u9075\u5FAA\u300A\u8D85\u7EA7AI\u52A9\u7406 \xB7 \u77E5\u8BC6\u5E93\u76EE\u5F55\u6846\u67B6\u4E0E\u4F7F\u7528\u6307\u5357\u300B\u901A\u7528\u7248 V1.0\uFF1A\u4E00\u4EFD\u539F\u4EF6\u53EA\u7EF4\u62A4\u4E00\u4E2A\u6B63\u5F0F\u4F4D\u7F6E\uFF0C\u5176\u4ED6\u4F4D\u7F6E\u7528\u94FE\u63A5\u5F15\u7528\u3002", "", "| \u76EE\u5F55 | \u7528\u9014 |", "|---|---|", ...TOP_DIRS.map((d) => `| ${d.name} | ${d.desc} |`), ""];
            try {
              await writeFile2(guideAbs, lines.join("\n"), { encoding: "utf8", flag: "wx" });
              created.push(GUIDE_REL);
            } catch (error) {
              if (error?.code === "EEXIST") existing.push(GUIDE_REL);
              else throw error;
            }
          }
        }
      }
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso();
      this.state.initialized = true;
      if (this.state.structure !== "custom") this.state.structure = "standard";
      const persisted = await this.persist();
      if (!persisted) throw new KnowledgeError(500, "STATE_WRITE_FAILED", "\u65E0\u6CD5\u5199\u5165\u77E5\u8BC6\u5E93\u5143\u6570\u636E");
      return { initialized: true, created, existing, conflicts };
    });
  }
  /**
   * Index an existing folder without creating the 11 standard directories or
   * any guide document. Used for `mode: "index"` and for readonly libraries
   * whose metadata lives in an external state directory.
   */
  async initIndexOnly() {
    return this.serialize(async () => {
      await this.load();
      if (this.disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u5DF2\u505C\u7528");
      if (existsSync4(this.root)) {
        const st = await stat2(this.root).catch(() => null);
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, "BOOTSTRAP_CONFLICT", "\u77E5\u8BC6\u5E93\u6839\u8DEF\u5F84\u5DF2\u5B58\u5728\u4F46\u4E0D\u662F\u76EE\u5F55");
      } else {
        if (this.forcedReadOnly) throw new KnowledgeError(409, "ROOT_MISSING", "\u53EA\u8BFB\u6A21\u5F0F\u9700\u8981\u5DF2\u5B58\u5728\u7684\u77E5\u8BC6\u5E93\u76EE\u5F55");
        try {
          await mkdir4(this.root, { recursive: true });
        } catch {
          throw new KnowledgeError(403, "ACCESS_DENIED", "\u65E0\u6CD5\u521B\u5EFA\u77E5\u8BC6\u5E93\u76EE\u5F55");
        }
        this.missingRoot = false;
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, "LIBRARY_LOCKED", "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u5B9E\u4F8B\u4E3A\u53EA\u8BFB\uFF1B\u8BF7\u5173\u95ED\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u540E\u91CD\u8BD5");
      }
      this.missingRoot = false;
      this.state.structure = "custom";
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso();
      this.state.initialized = true;
      const persisted = await this.persist();
      if (!persisted) throw new KnowledgeError(500, "STATE_WRITE_FAILED", "\u65E0\u6CD5\u5199\u5165\u77E5\u8BC6\u5E93\u5143\u6570\u636E");
      return { initialized: true, created: [], existing: [], conflicts: [], mode: "index", structure: "custom" };
    });
  }
  /**
   * Seed the optional first-run example content through the ordinary library
   * services (createProject/createDocument/setDelivery). The bootstrap
   * controller only calls this for a brand-new empty writable standard
   * library; each item is recorded in `state.starterExamples` as it finishes
   * so a retry resumes instead of overwriting user edits. Per-item failures
   * are reported as warnings and never roll back the built library.
   */
  async seedStarterExamples() {
    await this.load();
    const emptyResult = (reason) => ({ seeded: false, reason, version: STARTER_EXAMPLES_VERSION, created: [], skipped: [], warnings: [], completed: [] });
    if (this.disposed) return emptyResult("LIBRARY_DISPOSED");
    if (!this.state.initialized) return emptyResult("NOT_INITIALIZED");
    try {
      await this.assertWritable();
    } catch (error) {
      return emptyResult(error?.code || "READ_ONLY");
    }
    const previous = isPlainObject(this.state.starterExamples) && this.state.starterExamples.version === STARTER_EXAMPLES_VERSION ? this.state.starterExamples : null;
    const completedSet = new Set(Array.isArray(previous?.completed) ? previous.completed.filter((k) => typeof k === "string") : []);
    const created = [];
    const skipped = [];
    const warnings = [];
    const persistRecord = async () => {
      this.state.starterExamples = {
        version: STARTER_EXAMPLES_VERSION,
        completed: [...completedSet],
        updatedAt: nowIso()
      };
      await this.persist();
    };
    const markDone = async (key) => {
      if (completedSet.has(key)) {
        skipped.push(key);
        return;
      }
      completedSet.add(key);
      created.push(key);
      await persistRecord();
    };
    const upsertDocument = async (dir, name2, content) => {
      const rel = dir ? `${dir}/${name2}` : name2;
      const target = await this.resolveSafe(rel);
      if (existsSync4(target.abs)) return "existing";
      try {
        await this.createDocument({ dir, name: name2, content });
        return "created";
      } catch (error) {
        if (error?.code === "ALREADY_EXISTS") return "existing";
        throw error;
      }
    };
    for (const spec of STARTER_PROJECTS) {
      if (completedSet.has(spec.key)) {
        skipped.push(spec.key);
        continue;
      }
      try {
        const relDir = `04-\u4E1A\u52A1\u9879\u76EE/${spec.category}/${spec.name}`;
        let project = Object.values(this.state.projects || {}).find((p) => p && p.rel === relDir) || null;
        if (!project) {
          try {
            const res = await this.createProject({
              name: spec.name,
              category: spec.category,
              goal: spec.goal,
              owner: spec.owner,
              next: spec.next,
              description: spec.background,
              background: spec.background,
              currentProgress: spec.currentProgress,
              completed: spec.completed,
              doing: spec.doing,
              history: starterHistoryFor(spec)
            });
            project = res.project;
          } catch (error) {
            if (error?.code !== "PROJECT_EXISTS") throw error;
            project = Object.values(this.state.projects || {}).find((p) => p && p.rel === relDir) || null;
            if (!project) throw error;
          }
        }
        for (const mat of spec.materials) {
          await upsertDocument(`${relDir}/02-\u9879\u76EE\u8D44\u6599`, mat.name, mat.content);
        }
        if (spec.delivery) {
          await upsertDocument(`${relDir}/05-\u6210\u679C\u4E0E\u4EA4\u4ED8`, spec.delivery.name, spec.delivery.content);
          const deliveryRel = `${relDir}/05-\u6210\u679C\u4E0E\u4EA4\u4ED8/${spec.delivery.name}`;
          const current = isPlainObject(this.state.deliveries) ? this.state.deliveries[project.id] : null;
          const currentUsable = Boolean(current?.rel && existsSync4(join4(this.root, current.rel)));
          if (!currentUsable && existsSync4(join4(this.root, deliveryRel))) {
            await this.setDelivery({ projectId: project.id, rel: deliveryRel });
          }
        }
        await markDone(spec.key);
      } catch (error) {
        warnings.push({ key: spec.key, message: error?.message || String(error) });
      }
    }
    for (const doc of STARTER_DOCS) {
      if (completedSet.has(doc.key)) {
        skipped.push(doc.key);
        continue;
      }
      try {
        await upsertDocument(doc.dir, doc.name, doc.content);
        await markDone(doc.key);
      } catch (error) {
        warnings.push({ key: doc.key, message: error?.message || String(error) });
      }
    }
    for (const skill of STARTER_SKILLS) {
      if (completedSet.has(skill.key)) {
        skipped.push(skill.key);
        continue;
      }
      try {
        await upsertDocument(`${SKILLS_DIR}/${skill.dirName}`, "SKILL.md", starterSkillContent(skill));
        await markDone(skill.key);
      } catch (error) {
        warnings.push({ key: skill.key, message: error?.message || String(error) });
      }
    }
    await this.reconcile("starter-examples");
    await persistRecord();
    return {
      seeded: true,
      reason: null,
      version: STARTER_EXAMPLES_VERSION,
      created,
      skipped,
      warnings,
      completed: [...completedSet]
    };
  }
  /* -------------------------------- tree --------------------------------- */
  async tree() {
    await this.load();
    if (!existsSync4(this.root)) return { children: [], initialized: !!this.state.initialized };
    const root = { name: "\u8D85\u7EA7AI\u52A9\u7406", rel: "", type: "dir", children: [] };
    await this.buildTree(this.root, "", root, 0);
    return { children: root.children, initialized: !!this.state.initialized };
  }
  async buildTree(absDir, relDir, node, depth) {
    if (depth > 12) return;
    let entries;
    try {
      entries = await readdir2(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name, "zh-CN");
    });
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase();
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith(".tmp")) continue;
      const childAbs = join4(absDir, entry.name);
      const childRel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) continue;
      let info = null;
      try {
        info = await lstat2(childAbs);
      } catch {
        continue;
      }
      if (info.isSymbolicLink()) continue;
      if (info.isDirectory()) {
        const child = { name: entry.name, rel: childRel, type: "dir", children: [] };
        await this.buildTree(childAbs, childRel, child, depth + 1);
        node.children.push(child);
      } else if (info.isFile()) {
        const doc = this.state.docs?.[childRel];
        node.children.push({
          name: entry.name,
          rel: childRel,
          type: "file",
          kind: isTextPath(childRel) ? "document" : "file",
          editable: isEditablePath(childRel),
          size: doc?.size ?? info.size ?? null,
          updatedAt: doc?.updatedAt ?? null,
          skill: childRel.endsWith("/SKILL.md") && childRel.startsWith(`${SKILLS_DIR}/`) ? childRel.slice(SKILLS_DIR.length + 1).split("/")[0] : null
        });
      }
    }
  }
  /* ------------------------------ documents ------------------------------ */
  async readDocument(rel) {
    await this.load();
    const target = await this.resolveSafe(rel);
    if (!existsSync4(target.abs)) throw new KnowledgeError(404, "DOCUMENT_NOT_FOUND", "\u6587\u6863\u4E0D\u5B58\u5728");
    const s = await stat2(target.abs);
    if (!s.isFile()) throw new KnowledgeError(400, "NOT_A_FILE", "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6");
    if (!isTextPath(target.rel)) {
      return { rel: target.rel, binary: true, editable: false, size: s.size, mtimeMs: s.mtimeMs };
    }
    if (s.size > MAX_TEXT_BYTES) {
      return { rel: target.rel, binary: false, editable: false, tooLarge: true, size: s.size, content: "", hash: `size:${s.size}:${Math.round(s.mtimeMs)}`, mtimeMs: s.mtimeMs };
    }
    const buf = await readFile4(target.abs);
    const content = buf.toString("utf8");
    return { rel: target.rel, content, editable: isEditablePath(target.rel), hash: sha256(buf), size: s.size, mtimeMs: s.mtimeMs, revision: this.state.revision, kind: "document" };
  }
  async saveDocument(rel, content, expectedHash) {
    if (typeof content !== "string") throw new KnowledgeError(400, "INVALID_INPUT", "content \u5FC5\u987B\u662F\u6587\u672C");
    if (Buffer.byteLength(content, "utf8") > MAX_TEXT_BYTES) throw new KnowledgeError(413, "DOCUMENT_TOO_LARGE", "\u6587\u6863\u8D85\u8FC7 1 MiB \u4E0A\u9650");
    if (expectedHash !== void 0 && expectedHash !== null && typeof expectedHash !== "string") throw new KnowledgeError(400, "INVALID_INPUT", "expectedHash \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      const target = await this.resolveSafe(rel);
      if (!isEditablePath(target.rel)) throw new KnowledgeError(400, "NOT_EDITABLE", "\u4EC5\u652F\u6301\u7F16\u8F91 Markdown\u3001\u6587\u672C\u4E0E\u914D\u7F6E\u7C7B\u6587\u6863");
      const exists = existsSync4(target.abs);
      if (exists) {
        const s2 = await stat2(target.abs);
        if (!s2.isFile()) throw new KnowledgeError(409, "NOT_A_FILE", "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6");
        const current = sha256(await readFile4(target.abs));
        if (!expectedHash || current !== expectedHash) throw new KnowledgeError(409, "HASH_CONFLICT", "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u4FDD\u5B58");
      } else if (expectedHash && expectedHash !== "NEW") {
        throw new KnowledgeError(409, "DOCUMENT_MISSING", "\u6587\u6863\u5DF2\u4E0D\u5B58\u5728\uFF0C\u65E0\u6CD5\u6309\u65E7\u7248\u672C\u4FDD\u5B58");
      }
      await mkdir4(dirname6(target.abs), { recursive: true });
      if (!exists) {
        try {
          await writeFile2(target.abs, content, { encoding: "utf8", flag: "wx" });
        } catch (error) {
          if (error?.code === "EEXIST") throw new KnowledgeError(409, "ALREADY_EXISTS", "\u540C\u540D\u6587\u6863\u5DF2\u5B58\u5728");
          throw error;
        }
      } else {
        await atomicWrite(target.abs, content);
      }
      await this._reconcile("save");
      const s = await stat2(target.abs);
      const raw = await readFile4(target.abs);
      return { rel: target.rel, hash: sha256(raw), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs };
    });
  }
  async createDocument(input = {}) {
    const { dir, name: fileName, content } = input ?? {};
    const cleanDir = dir ? safeRel(dir) : "";
    if (dir && !cleanDir) throw new KnowledgeError(400, "INVALID_PATH", "\u65E0\u6548\u76EE\u5F55");
    let clean = safeName(fileName);
    if (!clean) throw new KnowledgeError(400, "INVALID_NAME", "\u6587\u4EF6\u540D\u65E0\u6548");
    if (!pathExt(clean)) clean += ".md";
    if (!isEditablePath(clean)) throw new KnowledgeError(400, "NOT_EDITABLE", "\u4EC5\u652F\u6301\u521B\u5EFA\u6587\u672C\u7C7B\u6587\u6863");
    if (typeof content === "string" && Buffer.byteLength(content, "utf8") > MAX_TEXT_BYTES) throw new KnowledgeError(413, "DOCUMENT_TOO_LARGE", "\u6587\u6863\u8FC7\u5927");
    if (content !== void 0 && content !== null && typeof content !== "string") throw new KnowledgeError(400, "INVALID_INPUT", "content \u5FC5\u987B\u662F\u6587\u672C");
    const rel = cleanDir ? `${cleanDir}/${clean}` : clean;
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      const target = await this.resolveSafe(rel);
      if (existsSync4(target.abs)) throw new KnowledgeError(409, "ALREADY_EXISTS", "\u540C\u540D\u6587\u6863\u5DF2\u5B58\u5728");
      await mkdir4(dirname6(target.abs), { recursive: true });
      const body = typeof content === "string" ? content : `# ${clean.replace(/\.[^.]+$/, "")}

`;
      try {
        await writeFile2(target.abs, body, { encoding: "utf8", flag: "wx" });
      } catch (error) {
        if (error?.code === "EEXIST") throw new KnowledgeError(409, "ALREADY_EXISTS", "\u540C\u540D\u6587\u6863\u5DF2\u5B58\u5728");
        throw error;
      }
      await this._reconcile("create");
      const s = await stat2(target.abs);
      return { rel: target.rel, hash: sha256(await readFile4(target.abs)), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs };
    });
  }
  /* ------------------------------ folders -------------------------------- */
  /**
   * Verify that every segment of a root-relative directory already exists and
   * is a real directory (never a symbolic link). Used before creating a folder
   * so a symlinked parent can never redirect the write outside the library.
   */
  async assertExistingDirectory(relDir, label = "\u76EE\u5F55") {
    const parts = String(relDir ?? "").split("/").filter(Boolean);
    let acc = "";
    for (const part of parts) {
      acc = acc ? `${acc}/${part}` : part;
      const target = await this.resolveSafe(acc);
      let info = null;
      try {
        info = await lstat2(target.abs);
      } catch (error) {
        if (error?.code === "ENOENT") throw new KnowledgeError(404, "PARENT_NOT_FOUND", `${label}\u4E0D\u5B58\u5728`);
        if (error?.code === "ENOTDIR") throw new KnowledgeError(400, "PARENT_NOT_DIRECTORY", `${label}\u4E0D\u662F\u6587\u4EF6\u5939`);
        throw error;
      }
      if (info.isSymbolicLink()) throw new KnowledgeError(403, "PATH_ESCAPE", "\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B\u7B26\u53F7\u94FE\u63A5");
      if (!info.isDirectory()) throw new KnowledgeError(400, "PARENT_NOT_DIRECTORY", `${label}\u4E0D\u662F\u6587\u4EF6\u5939`);
    }
    return true;
  }
  /**
   * Create one real empty folder inside the library root. `parent` must already
   * exist as a directory; the target must not exist. No recursive creation of
   * missing parents, no overwrite, no deletion, no private `.no996` segment.
   */
  async createFolder(input = {}) {
    const rawName = input && typeof input === "object" ? input.name : void 0;
    const name2 = safeName(rawName);
    if (!name2) throw new KnowledgeError(400, "INVALID_NAME", "\u6587\u4EF6\u5939\u540D\u79F0\u65E0\u6548");
    const lowerName = name2.toLowerCase();
    if (SKIP_DIRS_LOWER.has(lowerName) || lowerName.endsWith(".tmp")) {
      throw new KnowledgeError(400, "INVALID_NAME", "\u8BE5\u6587\u4EF6\u5939\u540D\u79F0\u4E0D\u53EF\u7528");
    }
    const rawParent = input && typeof input === "object" && input.parent !== void 0 && input.parent !== null ? input.parent : "";
    if (typeof rawParent !== "string") throw new KnowledgeError(400, "INVALID_PATH", "\u7236\u76EE\u5F55\u8DEF\u5F84\u65E0\u6548");
    let parentRel = "";
    if (rawParent.trim() !== "") {
      parentRel = safeRel(rawParent);
      if (!parentRel) throw new KnowledgeError(400, "INVALID_PATH", "\u7236\u76EE\u5F55\u8DEF\u5F84\u65E0\u6548");
    }
    const rel = parentRel ? `${parentRel}/${name2}` : name2;
    if (!safeRel(rel)) throw new KnowledgeError(400, "INVALID_PATH", "\u6587\u4EF6\u5939\u8DEF\u5F84\u65E0\u6548");
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u8BF7\u5148\u521D\u59CB\u5316\u77E5\u8BC6\u5E93");
      if (parentRel) await this.assertExistingDirectory(parentRel, "\u7236\u76EE\u5F55");
      const target = await this.resolveSafe(rel);
      try {
        await mkdir4(target.abs);
      } catch (error) {
        if (error?.code === "EEXIST") {
          throw new KnowledgeError(409, "ALREADY_EXISTS", "\u540C\u540D\u6587\u4EF6\u5939\u6216\u6587\u4EF6\u5DF2\u5B58\u5728");
        }
        if (error?.code === "ENOENT") throw new KnowledgeError(404, "PARENT_NOT_FOUND", "\u7236\u76EE\u5F55\u4E0D\u5B58\u5728");
        if (error?.code === "ENOTDIR") throw new KnowledgeError(400, "PARENT_NOT_DIRECTORY", "\u7236\u8DEF\u5F84\u4E0D\u662F\u6587\u4EF6\u5939");
        if (error?.code === "EACCES" || error?.code === "EPERM") {
          throw new KnowledgeError(403, "ACCESS_DENIED", "\u6CA1\u6709\u6743\u9650\u521B\u5EFA\u8BE5\u6587\u4EF6\u5939");
        }
        throw error;
      }
      const at = nowIso();
      this.state.revision = (this.state.revision || 0) + 1;
      const stamped = { revision: this.state.revision, type: "folder-added", rel, at };
      const previousChanges = Array.isArray(this.state.changes) ? this.state.changes : [];
      this.state.changes = [...previousChanges, stamped].slice(-MAX_CHANGES);
      this.state.lastChangeAt = at;
      this.lastScanAt = at;
      await this.persist();
      this.notifyWaiters();
      this.emitDocsChanged({ revision: this.state.revision, changes: [stamped], reason: "folder-create", at });
      return { rel, name: name2, parent: parentRel, created: true, revision: this.state.revision };
    });
  }
  /* ------------------------------ personas ------------------------------- */
  personaTemplateInitState() {
    const marker = isPlainObject(this.state.personaTemplateInit) ? this.state.personaTemplateInit : null;
    const libraryId = this.state.libraryId || null;
    return {
      done: Boolean(marker && marker.libraryId === libraryId && Number(marker.version) >= PERSONA_TEMPLATE_VERSION),
      version: marker && Number.isFinite(Number(marker.version)) ? Number(marker.version) : null,
      at: marker && typeof marker.at === "string" ? marker.at : null,
      dir: PERSONA_TEMPLATE_DIR
    };
  }
  /**
   * One-time starter template initialization into the bound library's relative
   * `01-关于我/人设模板/` folder. The "initialized" marker lives in the
   * library's own private state (per libraryId + template version) and is only
   * written after every seed was created or already existed. Existing files
   * and folders are never overwritten; a partial failure keeps retryable.
   */
  async ensurePersonaTemplates() {
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u8BF7\u5148\u521D\u59CB\u5316\u77E5\u8BC6\u5E93");
      const libraryId = this.state.libraryId || null;
      const marker = isPlainObject(this.state.personaTemplateInit) ? this.state.personaTemplateInit : null;
      if (marker && marker.libraryId === libraryId && Number(marker.version) >= PERSONA_TEMPLATE_VERSION) {
        return {
          ok: true,
          alreadyInitialized: true,
          created: [],
          existing: [],
          dir: PERSONA_TEMPLATE_DIR,
          version: PERSONA_TEMPLATE_VERSION,
          libraryId,
          revision: this.state.revision
        };
      }
      const assets = loadPersonaTemplateSeeds(this.options.personaTemplatesDir);
      const parts = PERSONA_TEMPLATE_DIR.split("/");
      let acc = "";
      for (const part of parts) {
        acc = acc ? `${acc}/${part}` : part;
        const target = await this.resolveSafe(acc);
        let info = null;
        try {
          info = await lstat2(target.abs);
        } catch (error) {
          if (error?.code !== "ENOENT") throw error;
        }
        if (info) {
          if (info.isSymbolicLink()) throw new KnowledgeError(403, "PATH_ESCAPE", "\u6A21\u677F\u76EE\u5F55\u8DEF\u5F84\u4E0D\u80FD\u662F\u7B26\u53F7\u94FE\u63A5");
          if (!info.isDirectory()) {
            throw new KnowledgeError(409, "PATH_CONFLICT", `\u300C${acc}\u300D\u5DF2\u5B58\u5728\u4E14\u4E0D\u662F\u6587\u4EF6\u5939\uFF0C\u672A\u521B\u5EFA\u6A21\u677F\u76EE\u5F55`);
          }
          continue;
        }
        try {
          await mkdir4(target.abs);
        } catch (error) {
          if (error?.code === "EEXIST") {
            const again = await lstat2(target.abs).catch(() => null);
            if (again && again.isDirectory() && !again.isSymbolicLink()) continue;
            throw new KnowledgeError(409, "PATH_CONFLICT", "\u6A21\u677F\u76EE\u5F55\u521B\u5EFA\u51B2\u7A81\uFF0C\u672A\u8986\u76D6\u5DF2\u6709\u5185\u5BB9");
          }
          if (error?.code === "EACCES" || error?.code === "EPERM") {
            throw new KnowledgeError(403, "PERMISSION_DENIED", "\u6CA1\u6709\u6743\u9650\u521B\u5EFA\u4EBA\u8BBE\u6A21\u677F\u6587\u4EF6\u5939");
          }
          throw error;
        }
      }
      const created = [];
      const existing = [];
      for (const seed of assets.seeds) {
        const rel = `${PERSONA_TEMPLATE_DIR}/${seed.name}`;
        const target = await this.resolveSafe(rel);
        let info = null;
        try {
          info = await lstat2(target.abs);
        } catch (error) {
          if (error?.code !== "ENOENT") throw error;
        }
        if (info) {
          existing.push(rel);
          continue;
        }
        try {
          await writeFile2(target.abs, seed.content, { encoding: "utf8", flag: "wx" });
          created.push(rel);
        } catch (error) {
          if (error?.code === "EEXIST") {
            existing.push(rel);
            continue;
          }
          if (error?.code === "EACCES" || error?.code === "EPERM") {
            throw new KnowledgeError(403, "PERMISSION_DENIED", "\u6CA1\u6709\u6743\u9650\u5199\u5165\u4EBA\u8BBE\u6A21\u677F\u6587\u4EF6\uFF1B\u5DF2\u521B\u5EFA\u7684\u6A21\u677F\u4FDD\u7559\uFF0C\u53EF\u7A0D\u540E\u91CD\u8BD5");
          }
          throw error;
        }
      }
      const at = nowIso();
      this.state.personaTemplateInit = {
        version: PERSONA_TEMPLATE_VERSION,
        libraryId,
        dir: PERSONA_TEMPLATE_DIR,
        at,
        files: assets.seeds.map((seed) => seed.name)
      };
      const persisted = await this.persist();
      if (!persisted) {
        this.state.personaTemplateInit = marker;
        throw new KnowledgeError(500, "STATE_WRITE_FAILED", "\u65E0\u6CD5\u4FDD\u5B58\u6A21\u677F\u521D\u59CB\u5316\u6807\u8BB0\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
      }
      await this._reconcile("persona-templates");
      return {
        ok: true,
        alreadyInitialized: false,
        created,
        existing,
        dir: PERSONA_TEMPLATE_DIR,
        version: PERSONA_TEMPLATE_VERSION,
        libraryId,
        revision: this.state.revision,
        at
      };
    });
  }
  /**
   * Live catalog of role documents (`kind: persona` or legacy path) and
   * templates (`kind: persona-template`) from indexed Markdown files. Never
   * synthesizes built-in cards; missing/uninitialized libraries return honest
   * empty lists with a reason. Templates only carry their content so a new
   * draft can copy them; roles are metadata + excerpt.
   */
  async personaCatalog() {
    await this.load();
    const libraryId = this.state.libraryId || null;
    const base = {
      available: false,
      initialized: !!this.state.initialized,
      libraryId,
      revision: Number.isInteger(this.state.revision) ? this.state.revision : 0,
      readOnly: !!this.readOnly || !!this.forcedReadOnly,
      lockConflict: this.lockConflict ? { ...this.lockConflict } : null,
      templateDir: PERSONA_TEMPLATE_DIR,
      templateVersion: PERSONA_TEMPLATE_VERSION,
      templateInit: this.personaTemplateInitState(),
      roles: [],
      templates: [],
      reason: null
    };
    if (this.disposed) return { ...base, reason: "LIBRARY_DISPOSED" };
    if (this.missingRoot || !existsSync4(this.root)) return { ...base, reason: "ROOT_MISSING" };
    if (!this.state.initialized) return { ...base, reason: "NOT_INITIALIZED" };
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {};
    const roles = [];
    const templates = [];
    const revision = base.revision;
    for (const [rel, doc] of Object.entries(docs)) {
      if (!doc || doc.kind !== "document") continue;
      if (!/\.(?:md|markdown)$/i.test(rel)) continue;
      if (Number(doc.size) > MAX_TEXT_BYTES) continue;
      let safe;
      try {
        safe = await this.resolveSafe(rel);
      } catch {
        continue;
      }
      let info;
      try {
        info = await lstat2(safe.abs);
      } catch {
        continue;
      }
      if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue;
      let bytes;
      try {
        bytes = await readFile4(safe.abs);
      } catch {
        continue;
      }
      const content = bytes.toString("utf8");
      const classification = classifyPersonaDocument(rel, content);
      if (!classification) continue;
      const item = {
        rel,
        title: personaTitleFromDoc(rel, content),
        hash: sha256(bytes),
        revision,
        updatedAt: doc.updatedAt || null,
        kind: classification,
        excerpt: personaExcerptFromDoc(content)
      };
      if (classification === "persona-template") templates.push({ ...item, content });
      else roles.push(item);
    }
    const byTitle = (a, b) => a.title.localeCompare(b.title, "zh-CN") || a.rel.localeCompare(b.rel);
    roles.sort(byTitle);
    templates.sort(byTitle);
    return { ...base, available: true, roles, templates };
  }
  async moveDocument(input = {}) {
    const { rel, toDir, newName } = input ?? {};
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      const source = await this.resolveSafe(rel);
      let sourceInfo = null;
      try {
        sourceInfo = await stat2(source.abs);
      } catch {
        sourceInfo = null;
      }
      if (!sourceInfo) throw new KnowledgeError(404, "DOCUMENT_NOT_FOUND", "\u6587\u6863\u4E0D\u5B58\u5728");
      if (!sourceInfo.isFile()) throw new KnowledgeError(400, "NOT_A_FILE", "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6");
      const defaultDirRaw = dirname6(source.rel);
      const defaultDir = defaultDirRaw === "." ? "" : defaultDirRaw.replace(/\\/g, "/");
      const dirInput = toDir === void 0 || toDir === null ? defaultDir : toDir;
      let cleanDir;
      if (dirInput === "") cleanDir = "";
      else {
        cleanDir = safeRel(dirInput);
        if (!cleanDir) throw new KnowledgeError(400, "INVALID_PATH", "\u65E0\u6548\u76EE\u6807\u76EE\u5F55");
      }
      let finalName;
      if (newName === void 0 || newName === null || newName === "") finalName = source.rel.split("/").pop();
      else finalName = safeName(newName);
      if (!finalName) throw new KnowledgeError(400, "INVALID_NAME", "\u540D\u79F0\u65E0\u6548");
      const destRel = cleanDir ? `${cleanDir}/${finalName}` : finalName;
      const dest = await this.resolveSafe(destRel);
      if (existsSync4(dest.abs)) throw new KnowledgeError(409, "ALREADY_EXISTS", "\u76EE\u6807\u4F4D\u7F6E\u5DF2\u6709\u540C\u540D\u6587\u4EF6");
      await mkdir4(dirname6(dest.abs), { recursive: true });
      await rename2(source.abs, dest.abs);
      await this._reconcile("move");
      return { rel: dest.rel, previousRel: source.rel, revision: this.state.revision };
    });
  }
  async deleteDocument(input = {}) {
    const { rel } = input ?? {};
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      const source = await this.resolveSafe(rel);
      let info = null;
      try {
        info = await stat2(source.abs);
      } catch {
        info = null;
      }
      if (!info) throw new KnowledgeError(404, "DOCUMENT_NOT_FOUND", "\u6587\u6863\u4E0D\u5B58\u5728");
      if (!info.isFile()) throw new KnowledgeError(400, "NOT_A_FILE", "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6");
      const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      const trash = join4(this.root, META_DIR, "trash", stamp, source.rel);
      await mkdir4(dirname6(trash), { recursive: true });
      await rename2(source.abs, trash);
      await this._reconcile("delete");
      return { rel: source.rel, trashed: true, revision: this.state.revision };
    });
  }
  /* ------------------------------- projects ------------------------------ */
  async createProject(input = {}) {
    const { name: projectName, category, goal, owner, next, description, status, startedAt, currentProgress, completed, doing, history, background } = input ?? {};
    const clean = safeName(projectName);
    if (!clean) throw new KnowledgeError(400, "INVALID_NAME", "\u9879\u76EE\u540D\u79F0\u65E0\u6548");
    let cleanCategory = category !== void 0 && category !== null && String(category).trim() ? safeName(String(category)) : "\u672A\u5206\u7C7B";
    if (!cleanCategory) throw new KnowledgeError(400, "INVALID_NAME", "\u5206\u7C7B\u540D\u79F0\u65E0\u6548");
    const goalText = normalizeField(goal);
    const nextText = normalizeField(next);
    const ownerText = oneLine(owner);
    const backgroundText = normalizeField(background);
    const descText = [normalizeField(description), backgroundText].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join("\n\n");
    const statusText = oneLine(status) || "ongoing";
    const startedText = projectDateValue(startedAt) || null;
    const progressText = normalizeField(currentProgress);
    const completedText = normalizeField(completed);
    const doingText = normalizeField(doing);
    const historyLines = formatProjectHistory(history);
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u8BF7\u5148\u521D\u59CB\u5316\u77E5\u8BC6\u5E93");
      const relDir = `04-\u4E1A\u52A1\u9879\u76EE/${cleanCategory}/${clean}`;
      const absDir = join4(this.root, relDir);
      if (existsSync4(absDir)) throw new KnowledgeError(409, "PROJECT_EXISTS", "\u540C\u540D\u9879\u76EE\u76EE\u5F55\u5DF2\u5B58\u5728");
      const projectId = `prj_${sha256(`${resolve7(this.root)}:${relDir}`).slice(0, 12)}`;
      if (own(this.state.projects, projectId) && existsSync4(join4(this.root, this.state.projects[projectId].rel))) {
        throw new KnowledgeError(409, "PROJECT_EXISTS", "\u540C\u540D\u9879\u76EE\u5DF2\u767B\u8BB0");
      }
      for (const sub of PROJECT_SUBDIRS) await mkdir4(join4(absDir, sub), { recursive: true });
      const now = nowIso();
      const readme = [
        "---",
        `project_id: ${projectId}`,
        `title: ${oneLine(clean)}`,
        `category: ${oneLine(cleanCategory)}`,
        `owner: ${ownerText}`,
        `status: ${statusText}`,
        `started_at: ${startedText || now.slice(0, 10)}`,
        `updated_at: ${now.slice(0, 10)}`,
        "---",
        "",
        `# ${oneLine(clean)}`,
        "",
        `## \u76EE\u6807

${goalText}`,
        "",
        `## \u5F53\u524D\u8FDB\u5C55

${progressText}`,
        "",
        `## \u5DF2\u5B8C\u6210

${completedText}`,
        "",
        `## \u6B63\u5728\u505A

${doingText}`,
        "",
        `## \u8D1F\u8D23\u4EBA

${ownerText}`,
        "",
        `## \u4E0B\u4E00\u6B65

${nextText}`,
        "",
        `## \u8BF4\u660E

${descText}`,
        "",
        "## \u9879\u76EE\u5386\u7A0B\n",
        ...historyLines.length > 0 ? historyLines : [""],
        "",
        "## \u76EE\u5F55\n",
        ...PROJECT_SUBDIRS.map((s) => `- ${s}`),
        ""
      ].join("\n");
      await writeFile2(join4(absDir, "00-\u9879\u76EE\u8BF4\u660E", "README.md"), readme, { encoding: "utf8", flag: "wx" });
      this.state.projects[projectId] = { id: projectId, name: clean, category: cleanCategory, rel: relDir, owner: ownerText, createdAt: now };
      await this.persist();
      await this.writeProjectIndex();
      await this._reconcile("project-create");
      return { project: await this.getProject(projectId), revision: this.state.revision };
    });
  }
  deliveryView(project) {
    const delivery = this.state.deliveries?.[project.id];
    if (!delivery?.rel) return null;
    const rel = delivery.rel;
    const name2 = rel.split("/").pop();
    const exists = existsSync4(join4(this.root, rel));
    if (!exists) return { rel, name: name2, setAt: delivery.setAt ?? null, exists: false, updatedAt: null, hash: null, size: null };
    const doc = this.state.docs?.[rel];
    let updatedAt = doc?.updatedAt ?? null;
    let size = doc?.size ?? null;
    if (!doc) {
      try {
        const info = statSync3(join4(this.root, rel));
        if (info) {
          updatedAt = new Date(info.mtimeMs).toISOString();
          size = info.size;
        }
      } catch {
      }
    }
    return { rel, name: name2, setAt: delivery.setAt ?? null, exists: true, updatedAt, hash: doc?.hash ?? null, size };
  }
  draftCandidates(project, delivery) {
    const prefix = `${project.rel}/`;
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {};
    const deliveryRel = delivery && delivery.exists ? delivery.rel : null;
    const deliveryDoc2 = deliveryRel ? docs[deliveryRel] : null;
    const deliveryMtime = deliveryDoc2 ? Number(deliveryDoc2.mtimeMs) : null;
    const list = [];
    for (const [rel, doc] of Object.entries(docs)) {
      if (!rel.startsWith(prefix)) continue;
      if (rel === deliveryRel) continue;
      if (rel === `${project.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`) continue;
      if (deliveryDoc2 && deliveryMtime !== null && !(Number(doc.mtimeMs) > deliveryMtime)) continue;
      list.push({ rel, name: rel.split("/").pop(), updatedAt: doc.updatedAt ?? null, hash: doc.hash ?? null, size: doc.size ?? null, mtimeMs: doc.mtimeMs ?? null });
    }
    list.sort((a, b) => (Number(b.mtimeMs) || 0) - (Number(a.mtimeMs) || 0) || a.rel.localeCompare(b.rel, "zh-CN"));
    return list.slice(0, MAX_DRAFTS);
  }
  async describeProject(project) {
    const empty = {
      title: project.name || "",
      status: typeof project.status === "string" && project.status.trim() ? project.status.trim() : "ongoing",
      startedAt: projectDateValue(project.startedAt) || (typeof project.createdAt === "string" && project.createdAt ? project.createdAt : null),
      updatedAt: null,
      background: "",
      currentProgress: "",
      completed: "",
      doing: "",
      goal: "",
      next: "",
      owner: normalizeField(project.owner),
      history: []
    };
    let parsed = null;
    try {
      parsed = parseProjectReadme(await readFile4(join4(this.root, project.rel, "00-\u9879\u76EE\u8BF4\u660E", "README.md"), "utf8"), project.name || "");
    } catch {
    }
    let maxMtime = null;
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {};
    const prefix = `${project.rel}/`;
    for (const [rel, doc] of Object.entries(docs)) {
      if (!rel.startsWith(prefix)) continue;
      const mtime = Number(doc?.mtimeMs);
      if (Number.isFinite(mtime) && mtime > 0 && (maxMtime === null || mtime > maxMtime)) maxMtime = mtime;
    }
    const fields = parsed ? {
      title: parsed.title || empty.title,
      status: parsed.status || empty.status,
      startedAt: parsed.startedAt || empty.startedAt,
      updatedAt: parsed.updatedAt || (maxMtime !== null ? new Date(maxMtime).toISOString() : typeof project.createdAt === "string" && project.createdAt ? project.createdAt : null),
      background: parsed.background,
      currentProgress: parsed.currentProgress,
      completed: parsed.completed,
      doing: parsed.doing,
      goal: parsed.goal,
      next: parsed.next,
      owner: parsed.data.owner !== void 0 ? parsed.owner : empty.owner,
      history: parsed.history
    } : {
      ...empty,
      updatedAt: maxMtime !== null ? new Date(maxMtime).toISOString() : typeof project.createdAt === "string" && project.createdAt ? project.createdAt : null
    };
    const delivery = this.deliveryView(project);
    const drafts = this.draftCandidates(project, delivery);
    return { ...project, ...fields, delivery, drafts };
  }
  publicProject(project) {
    const delivery = this.deliveryView(project);
    return {
      ...project,
      title: typeof project.title === "string" && project.title.trim() ? project.title : project.name || "",
      status: typeof project.status === "string" && project.status.trim() ? project.status : "ongoing",
      startedAt: projectDateValue(project.startedAt) || (typeof project.createdAt === "string" && project.createdAt ? project.createdAt : null),
      updatedAt: projectDateValue(project.updatedAt) || (typeof project.createdAt === "string" && project.createdAt ? project.createdAt : null),
      background: typeof project.background === "string" ? project.background : "",
      currentProgress: typeof project.currentProgress === "string" ? project.currentProgress : "",
      completed: typeof project.completed === "string" ? project.completed : "",
      doing: typeof project.doing === "string" ? project.doing : "",
      goal: typeof project.goal === "string" ? project.goal : "",
      next: typeof project.next === "string" ? project.next : "",
      history: Array.isArray(project.history) ? project.history : [],
      delivery,
      drafts: this.draftCandidates(project, delivery)
    };
  }
  async listProjects() {
    await this.load();
    const result = [];
    for (const p of Object.values(this.state.projects || {})) {
      if (!p || typeof p.rel !== "string" || !existsSync4(join4(this.root, p.rel))) continue;
      result.push(await this.describeProject(p));
    }
    return result;
  }
  async getProject(projectId) {
    if (typeof projectId !== "string" || !projectId) return null;
    const projects = await this.listProjects();
    return projects.find((p) => p.id === projectId) || null;
  }
  async setDelivery(input = {}) {
    const { projectId, rel } = input ?? {};
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      const project = typeof projectId === "string" && own(this.state.projects, projectId) ? this.state.projects[projectId] : null;
      if (!project || !existsSync4(join4(this.root, project.rel))) throw new KnowledgeError(404, "PROJECT_NOT_FOUND", "\u9879\u76EE\u4E0D\u5B58\u5728");
      const target = await this.resolveSafe(rel);
      let info = null;
      try {
        info = await stat2(target.abs);
      } catch {
        info = null;
      }
      if (!info) throw new KnowledgeError(404, "DOCUMENT_NOT_FOUND", "\u4EA4\u4ED8\u6587\u4EF6\u4E0D\u5B58\u5728");
      if (!info.isFile()) throw new KnowledgeError(400, "NOT_A_FILE", "\u4EA4\u4ED8\u76EE\u6807\u5FC5\u987B\u662F\u6587\u4EF6");
      if (!target.rel.startsWith(`${project.rel}/`) || !isWithin(join4(this.root, project.rel), target.abs)) {
        throw new KnowledgeError(400, "OUTSIDE_PROJECT", "\u4EA4\u4ED8\u6587\u4EF6\u5FC5\u987B\u4F4D\u4E8E\u8BE5\u9879\u76EE\u76EE\u5F55\u5185");
      }
      try {
        const realProject = await realpath(join4(this.root, project.rel));
        const realTarget = await realpath(target.abs);
        if (!isWithin(realProject, realTarget)) throw new KnowledgeError(400, "OUTSIDE_PROJECT", "\u4EA4\u4ED8\u6587\u4EF6\u5FC5\u987B\u4F4D\u4E8E\u8BE5\u9879\u76EE\u76EE\u5F55\u5185");
      } catch (error) {
        if (error instanceof KnowledgeError) throw error;
      }
      const before = this.state.revision;
      this.state.deliveries[projectId] = { rel: target.rel, setAt: nowIso() };
      await this.writeProjectIndex();
      await this._reconcile("delivery-set");
      if (this.state.revision === before) {
        this.bumpRevision();
        await this.persist();
        this.notifyWaiters();
      }
      return { project: await this.getProject(projectId), revision: this.state.revision };
    });
  }
  bumpRevision(at = nowIso()) {
    this.state.revision = (this.state.revision || 0) + 1;
    this.state.lastChangeAt = at;
  }
  async writeProjectIndex() {
    const projects = await this.listProjects();
    const lines = ["# \u9879\u76EE\u7D22\u5F15", "", "> \u7531\u77E5\u8BC6\u5E93\u63D2\u4EF6\u6839\u636E\u300C\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8\u300D\u7EF4\u62A4\uFF1B\u53EF\u76F4\u63A5\u67E5\u770B\uFF0C\u4E0D\u9700\u8981\u624B\u6539\u6B64\u8868\u3002", "", "| \u9879\u76EE | \u5206\u7C7B | \u8D1F\u8D23\u4EBA | \u4E0B\u4E00\u6B65 | \u6700\u65B0\u4EA4\u4ED8 |", "|---|---|---|---|---|"];
    for (const p of projects) {
      const delivery = p.delivery && p.delivery.exists ? `[${escapeTableCell(p.delivery.name)}](../../${encodeLinkPath(p.delivery.rel)})` : "\u672A\u6307\u5B9A";
      const row = `| [${escapeTableCell(p.name)}](../../${encodeLinkPath(p.rel)}/00-\u9879\u76EE\u8BF4\u660E/README.md) | ${escapeTableCell(p.category)} | ${escapeTableCell(p.owner || "\u5F85\u8865\u5145")} | ${escapeTableCell(p.next || "\u5F85\u8865\u5145")} | ${delivery} |`;
      lines.push(row);
    }
    lines.push("");
    const target = join4(this.root, PROJECT_INDEX_REL.replace(/\//g, sep));
    await mkdir4(dirname6(target), { recursive: true });
    await atomicWrite(target, lines.join("\n"));
  }
  /* -------------------------------- search ------------------------------- */
  async search(input = {}) {
    const { query, limit = 30, includeArchive = false } = input ?? {};
    await this.load();
    const q = String(query ?? "").trim().toLowerCase();
    if (!q) return [];
    const terms = Array.from(new Set(q.split(/\s+/).filter(Boolean)));
    const results = [];
    for (const [rel, doc] of Object.entries(this.state.docs || {})) {
      if (doc.kind !== "document") continue;
      if (!includeArchive && rel.startsWith(`${ARCHIVE_DIR}/`)) continue;
      let text;
      try {
        text = await readFile4(join4(this.root, rel), "utf8");
      } catch {
        continue;
      }
      const title = rel.split("/").pop().replace(/\.[^.]+$/, "");
      const titleLower = `${title}
${rel}`.toLowerCase();
      const bodyLower = text.toLowerCase();
      let titleHits = 0;
      let contentHits = 0;
      let firstIndex = -1;
      for (const term of terms) {
        if (titleLower.includes(term)) titleHits += 1;
        const at = bodyLower.indexOf(term);
        if (at >= 0) {
          contentHits += 1;
          if (firstIndex < 0) firstIndex = at;
        }
      }
      if (titleHits + contentHits < terms.length) continue;
      const nameHit = titleHits > 0;
      const index = firstIndex;
      const contentSnippet = index >= 0 ? text.slice(Math.max(0, index - 50), index + 110).replace(/\s+/g, " ").trim() : text.slice(0, 120).replace(/\s+/g, " ").trim();
      const excerpt = index >= 0 ? contentSnippet : `${rel} \xB7 ${contentSnippet}`.trim();
      results.push({
        rel,
        title,
        excerpt,
        matchedIn: contentHits > 0 ? "content" : "name",
        updatedAt: doc.updatedAt || this.lastScanAt || nowIso(),
        score: titleHits * 10 + contentHits
      });
      if (results.length >= 200) break;
    }
    results.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel));
    const numericLimit = Number(limit);
    const take = Math.min(Math.max(Number.isFinite(numericLimit) ? Math.floor(numericLimit) : 30, 1), 100);
    return results.slice(0, take);
  }
  /* --------------------------------- inbox ------------------------------- */
  async offerInbox(input = {}) {
    const { dedupeKey, title, content, source } = input ?? {};
    return this.serialize(async () => {
      await this.load();
      await this.assertWritable();
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316");
      if (typeof dedupeKey !== "string" && typeof dedupeKey !== "number") throw new KnowledgeError(400, "DEDUPE_KEY_REQUIRED", "\u7F3A\u5C11\u53BB\u91CD\u952E");
      const key = String(dedupeKey).trim().slice(0, 200);
      if (!key) throw new KnowledgeError(400, "DEDUPE_KEY_REQUIRED", "\u7F3A\u5C11\u53BB\u91CD\u952E");
      if (RESERVED_OBJECT_KEYS.has(key)) throw new KnowledgeError(400, "INVALID_DEDUPE_KEY", "\u53BB\u91CD\u952E\u65E0\u6548");
      if (own(this.state.offers, key) && this.state.offers[key] && this.state.offers[key].rel) {
        return { duplicate: true, rel: this.state.offers[key].rel, at: this.state.offers[key].at, revision: this.state.revision };
      }
      const stamp = nowIso().replace(/[:.]/g, "-");
      const rawTitle = oneLine(title || "\u4F1A\u8BDD\u6458\u5F55", 80).replace(/[\\/:*?"<>|]/g, " ").trim();
      const cleanTitle = safeName(rawTitle.slice(0, 60)) || "\u4F1A\u8BDD\u6458\u5F55";
      let rel = `03-\u6536\u96C6\u7BB1/03-\u804A\u5929\u8BB0\u5F55/${stamp}-${cleanTitle}.md`;
      if (!rel.startsWith("03-\u6536\u96C6\u7BB1/")) throw new KnowledgeError(400, "INVALID_PATH", "\u6536\u4EF6\u76EE\u5F55\u65E0\u6548");
      const sourceLine = oneLine(JSON.stringify(source ?? {}), 2e3);
      const body = typeof content === "string" ? content : content === void 0 || content === null ? "\uFF08\u672A\u9644\u6B63\u6587\uFF0C\u4EC5\u767B\u8BB0\u6765\u6E90\uFF09" : String(content);
      const lines = ["---", `title: ${cleanTitle}`, `captured_at: ${nowIso()}`, `source: ${sourceLine}`, "status: pending", "---", "", `# ${cleanTitle}`, "", body, ""];
      const abs = resolve7(this.root, rel);
      await mkdir4(dirname6(abs), { recursive: true });
      try {
        await writeFile2(abs, lines.join("\n"), { encoding: "utf8", flag: "wx" });
      } catch (error) {
        if (error?.code === "EEXIST") {
          rel = `03-\u6536\u96C6\u7BB1/03-\u804A\u5929\u8BB0\u5F55/${stamp}-${cleanTitle}-${sha256(key).slice(0, 6)}.md`;
          await writeFile2(resolve7(this.root, rel), lines.join("\n"), { encoding: "utf8", flag: "wx" });
        } else throw error;
      }
      this.state.offers[key] = { rel, at: nowIso() };
      await this._reconcile("inbox");
      return { duplicate: false, rel, revision: this.state.revision };
    });
  }
  /* ---------------------- M2 authorized collection ---------------------- */
  /**
   * Write one pending chat excerpt into `03-收集箱/03-聊天记录/`.
   * The caller (bridge) has already validated and normalized the input; this
   * method owns serialization, lock checks, idempotent dedupe through
   * `state.offers`, no-overwrite writes, persistence and index refresh.
   */
  async offerCollectionPending(input = {}) {
    const { dedupeKey, turnKey, sessionId, title, content, sources, reason, at } = input ?? {};
    return this.serialize(async () => {
      await this.load();
      if (this.disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u5DF2\u505C\u7528");
      if (!existsSync4(this.root)) {
        this.missingRoot = true;
        throw new KnowledgeError(409, "ROOT_MISSING", "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528");
      }
      this.missingRoot = false;
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316");
      await this.assertWritable();
      if (!isPlainObject(this.state.offers)) this.state.offers = {};
      if (own(this.state.offers, dedupeKey) && isPlainObject(this.state.offers[dedupeKey]) && typeof this.state.offers[dedupeKey].rel === "string") {
        const existing = this.state.offers[dedupeKey];
        return {
          duplicate: true,
          rel: existing.rel,
          at: existing.at ?? null,
          revision: this.state.revision || 0,
          status: "pending"
        };
      }
      const cleanTitle = safeName(String(title ?? "").slice(0, BRIDGE_MAX_COLLECTION_TITLE)) || "\u4F1A\u8BDD\u6458\u8BB0";
      const capturedAt = typeof at === "string" && at ? at : nowIso();
      const stamp = capturedAt.replace(/[:.]/g, "-");
      const keyHash = sha256(String(dedupeKey));
      const sourceList = Array.isArray(sources) ? sources : [];
      const lines = [
        "---",
        `title: ${cleanTitle}`,
        "status: pending",
        `captured_at: ${capturedAt}`,
        "source: memory-collection",
        `turn_key: ${JSON.stringify(String(turnKey))}`,
        `session_id: ${JSON.stringify(String(sessionId))}`,
        ...reason ? [`reason: ${JSON.stringify(String(reason))}`] : [],
        `sources: ${JSON.stringify(sourceList)}`,
        "---",
        "",
        `# ${cleanTitle}`,
        "",
        "> \u5F85\u786E\u8BA4\u7684\u4F1A\u8BDD\u6458\u8BB0\uFF1A\u786E\u8BA4\u524D\u4E0D\u4F5C\u4E3A\u6B63\u5F0F\u77E5\u8BC6\u63D0\u4F9B\u3002",
        "",
        String(content ?? ""),
        ""
      ];
      const body = lines.join("\n");
      let rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}.md`;
      let written = false;
      let lastError = null;
      for (let attempt = 0; attempt < 5 && !written; attempt += 1) {
        if (attempt === 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}.md`;
        else if (attempt > 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}-${attempt}.md`;
        const abs = resolve7(this.root, rel);
        if (!isWithin(this.root, abs) || !rel.startsWith(KNOWLEDGE_INBOX_PREFIX)) {
          throw new KnowledgeError(400, "INVALID_PATH", "\u6536\u4EF6\u76EE\u5F55\u65E0\u6548");
        }
        await mkdir4(dirname6(abs), { recursive: true });
        try {
          await writeFile2(abs, body, { encoding: "utf8", flag: "wx" });
          written = true;
        } catch (error) {
          lastError = error;
          if (error?.code !== "EEXIST") break;
        }
      }
      if (!written) {
        if (lastError?.code === "EEXIST") throw new KnowledgeError(409, "OFFER_COLLISION", "\u5F52\u96C6\u6587\u4EF6\u5DF2\u5B58\u5728\uFF0C\u672A\u8986\u76D6\u5DF2\u6709\u6587\u4EF6");
        throw new KnowledgeError(500, "OFFER_FAILED", "\u5F52\u96C6\u5199\u5165\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
      }
      this.state.offers[dedupeKey] = {
        rel,
        at: capturedAt,
        status: "pending",
        title: cleanTitle,
        sessionId: String(sessionId),
        turnKey: String(turnKey),
        sources: sourceList,
        ...reason ? { reason: String(reason) } : {}
      };
      await this.persist();
      await this._reconcile("inbox-offer");
      return { duplicate: false, rel, at: capturedAt, revision: this.state.revision, status: "pending" };
    });
  }
  /* -------------------------------- skills ------------------------------- */
  async skills() {
    await this.load();
    return Object.values(this.state.skills || {}).map((record) => ({
      rel: record.rel,
      name: record.name,
      displayName: typeof record.displayName === "string" && record.displayName.trim() ? record.displayName : record.name || null,
      category: typeof record.category === "string" && record.category.trim() ? record.category : null,
      input: typeof record.input === "string" && record.input.trim() ? record.input : null,
      output: typeof record.output === "string" && record.output.trim() ? record.output : null,
      example: typeof record.example === "string" && record.example.trim() ? record.example : null,
      description: record.description,
      version: record.version ?? null,
      revision: Number.isInteger(record.revision) ? record.revision : 0,
      hash: record.hash ?? null,
      valid: record.valid !== false,
      status: record.status || (record.valid === false ? "invalid" : "valid"),
      error: record.error ?? null,
      files: Array.isArray(record.files) ? [...record.files] : [],
      updatedAt: record.updatedAt ?? null,
      detectedAt: record.detectedAt ?? null,
      source: { kind: "local", rel: record.rel },
      hostEffective: { status: "unknown", version: null }
    })).sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  }
  /* ---------------------------- session binding -------------------------- */
  normalizeSessionId(raw) {
    return normalizeSessionIdValue(raw);
  }
  async getBinding(rawSessionId) {
    const sessionId = this.normalizeSessionId(rawSessionId);
    await this.load();
    const stored = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null;
    const binding = stored ? {
      sessionId,
      projectId: stored.projectId ?? null,
      pinned: Array.isArray(stored.pinned) ? [...stored.pinned] : [],
      updatedAt: stored.updatedAt ?? null
    } : { sessionId, projectId: null, pinned: [], updatedAt: null };
    const project = binding.projectId ? await this.getProject(binding.projectId) : null;
    return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision };
  }
  async setBinding(input = {}) {
    const sessionId = this.normalizeSessionId(input?.sessionId);
    return this.serialize(async () => {
      await this.load();
      await this.assertStateWritable();
      if (!this.state.initialized) throw new KnowledgeError(409, "NOT_INITIALIZED", "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316");
      if (input.expectedRevision !== void 0 && input.expectedRevision !== null) {
        if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) {
          throw new KnowledgeError(400, "INVALID_REVISION", "expectedRevision \u5FC5\u987B\u662F\u975E\u8D1F\u6574\u6570");
        }
        if (input.expectedRevision !== this.state.revision) {
          throw new KnowledgeError(409, "REVISION_CONFLICT", "\u77E5\u8BC6\u5E93\u4FEE\u8BA2\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
        }
      }
      const existing = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null;
      let nextProjectId = existing?.projectId ?? null;
      if (own(input, "projectId") && input.projectId !== void 0) {
        if (input.projectId === null) nextProjectId = null;
        else if (typeof input.projectId !== "string" || !input.projectId.trim()) {
          throw new KnowledgeError(400, "INVALID_PROJECT", "projectId \u65E0\u6548");
        } else {
          const pid = input.projectId.trim();
          const project2 = own(this.state.projects, pid) ? this.state.projects[pid] : null;
          if (!project2 || !existsSync4(join4(this.root, project2.rel))) throw new KnowledgeError(404, "PROJECT_NOT_FOUND", "\u9879\u76EE\u4E0D\u5B58\u5728");
          nextProjectId = pid;
        }
      }
      let nextPinned = existing && Array.isArray(existing.pinned) ? [...existing.pinned] : [];
      if (own(input, "pinned") && input.pinned !== void 0) {
        if (!Array.isArray(input.pinned)) throw new KnowledgeError(400, "INVALID_PINNED", "pinned \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4");
        const out = [];
        const seen = /* @__PURE__ */ new Set();
        for (const item of input.pinned) {
          if (typeof item !== "string") throw new KnowledgeError(400, "INVALID_PINNED", "pinned \u542B\u6709\u65E0\u6548\u8DEF\u5F84");
          let resolved;
          try {
            resolved = await this.resolveSafe(item);
          } catch {
            throw new KnowledgeError(400, "INVALID_PINNED", "pinned \u542B\u6709\u65E0\u6548\u6216\u8D8A\u754C\u7684\u8D44\u6E90\u8DEF\u5F84");
          }
          let st = null;
          try {
            st = await stat2(resolved.abs);
          } catch {
            st = null;
          }
          if (!st || !st.isFile()) throw new KnowledgeError(400, "INVALID_PINNED", "pinned \u53EA\u80FD\u5305\u542B\u5E93\u5185\u5B58\u5728\u7684\u6587\u4EF6");
          if (!seen.has(resolved.rel)) {
            seen.add(resolved.rel);
            out.push(resolved.rel);
          }
        }
        nextPinned = out;
      }
      const at = nowIso();
      const binding = { sessionId, projectId: nextProjectId, pinned: [...nextPinned], updatedAt: at };
      this.state.sessionBindings[sessionId] = binding;
      this.bumpRevision(at);
      await this.persist();
      this.notifyWaiters();
      const project = nextProjectId ? await this.getProject(nextProjectId) : null;
      return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision };
    });
  }
  /* --------------------------------- meta -------------------------------- */
  meta() {
    const forcedReadOnly = !!this.forcedReadOnly;
    const mode = forcedReadOnly ? "readonly" : "readwrite";
    const readOnly = !!this.readOnly || forcedReadOnly;
    const structure = this.state.structure === "custom" ? "custom" : "standard";
    let permissionSummary = "\u53EF\u8BFB\u5199";
    if (this.missingRoot) permissionSummary = "\u76EE\u5F55\u4E0D\u5B58\u5728";
    else if (this.lockConflict) permissionSummary = "\u53EF\u8BFB\u53D6\uFF0C\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u4F7F\u7528";
    else if (forcedReadOnly) permissionSummary = "\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u6587\u6863\u4E0D\u53EF\u4FEE\u6539";
    return {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: true,
      root: this.root,
      name: this.name,
      structure,
      mode,
      initialized: !!this.state.initialized,
      libraryId: this.state.libraryId,
      revision: this.state.revision,
      docsCount: Object.keys(this.state.docs || {}).length,
      skillsCount: Object.keys(this.state.skills || {}).length,
      projectsCount: existsSync4(this.root) ? Object.values(this.state.projects || {}).filter((p) => p && typeof p.rel === "string" && existsSync4(join4(this.root, p.rel))).length : Object.keys(this.state.projects || {}).length,
      lastScanAt: this.lastScanAt,
      lastScanError: this.lastScanError || null,
      lastChangeAt: this.state.lastChangeAt || null,
      watcher: this.watcherMode,
      missingRoot: !!this.missingRoot,
      readOnly,
      lockConflict: this.lockConflict || null,
      permissionSummary,
      hasLibraryState: existsSync4(this.stateFile),
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS
    };
  }
  /* -------------------------- changes & long-poll ------------------------ */
  changesSnapshot(since, { all = false } = {}) {
    const revision = this.state.revision || 0;
    const list = Array.isArray(this.state.changes) ? this.state.changes : [];
    const normalize = (c) => ({ revision: c.revision, type: c.type, rel: c.rel, at: c.at });
    let reset = false;
    let changes = [];
    if (all) {
      changes = list.map(normalize);
    } else if (typeof since !== "number" || !Number.isFinite(since) || since < 0 || since > revision) {
      reset = true;
    } else {
      const earliest = list.length > 0 ? Math.min(...list.map((c) => Number(c.revision) || 0)) : null;
      if (earliest !== null && since < earliest && revision > since) reset = true;
      if (!reset) changes = list.filter((c) => Number(c.revision) > since).map(normalize);
    }
    return {
      revision,
      libraryId: this.state.libraryId || null,
      reset,
      changes,
      lastScanAt: this.lastScanAt || null,
      initialized: !!this.state.initialized,
      missingRoot: !!this.missingRoot,
      watcher: this.watcherMode || "off",
      lastChangeAt: this.state.lastChangeAt || null
    };
  }
  waitForRevisionChange(since, waitMs, registerCancel) {
    return new Promise((resolveWait) => {
      if (this.disposed) {
        resolveWait({ disposed: true });
        return;
      }
      if (this.state.revision !== since) {
        resolveWait({ changed: true });
        return;
      }
      let settled = false;
      let timer = null;
      let offCancel = null;
      const waiter = {
        since,
        finish: (result) => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          this.waiters.delete(waiter);
          try {
            if (typeof offCancel === "function") offCancel();
          } catch {
          }
          resolveWait(result);
        }
      };
      this.waiters.add(waiter);
      timer = setTimeout(() => waiter.finish({ timedOut: true }), Math.max(1, waitMs));
      timer.unref?.();
      if (typeof registerCancel === "function") {
        offCancel = registerCancel(() => waiter.finish({ cancelled: true }));
      }
      if (this.state.revision !== since) waiter.finish({ changed: true });
    });
  }
  notifyWaiters() {
    for (const waiter of [...this.waiters]) {
      if (this.state.revision !== waiter.since) waiter.finish({ changed: true });
    }
  }
  /* ------------------------------- watcher ------------------------------- */
  startWatching() {
    if (this.disposed) return;
    this.watching = true;
    const configured = Number(this.env?.NO996_KNOWLEDGE_POLL_MS);
    const pollMs = Number.isFinite(configured) && configured > 0 ? Math.max(20, Math.floor(configured)) : DEFAULT_POLL_MS;
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        void this.reconcile("poll").catch(() => {
        });
      }, pollMs);
      this.pollTimer.unref?.();
    }
    this.ensureFsWatch();
    if (!this.watchHandle) this.watcherMode = "poll";
  }
  ensureFsWatch() {
    if (this.disposed) return;
    if (!this.watching) return;
    if (this.watchHandle) return;
    if (!this.state.initialized || this.missingRoot || !existsSync4(this.root)) {
      this.watcherMode = "poll";
      return;
    }
    try {
      const handle = watch(this.root, { recursive: true, persistent: false }, (_event, filename) => {
        if (filename) {
          const parts = String(filename).split(/[\\/]/);
          if (parts.some((p) => SKIP_DIRS_LOWER.has(p.toLowerCase()) || p.toLowerCase().endsWith(".tmp"))) return;
        }
        this.scheduleReconcile("watch");
      });
      handle.on("error", () => {
        if (this.watchHandle === handle) {
          this.watchHandle = null;
          try {
            handle.close();
          } catch {
          }
        }
        if (this.watching && !this.disposed) this.watcherMode = "poll";
      });
      handle.on("close", () => {
        if (this.watchHandle === handle) this.watchHandle = null;
        if (this.watching && !this.disposed && this.watcherMode === "fs.watch") this.watcherMode = "poll";
      });
      this.watchHandle = handle;
      this.watcherMode = "fs.watch";
    } catch {
      this.watchHandle = null;
      this.watcherMode = "poll";
    }
  }
  stopFsWatch() {
    if (this.watchHandle) {
      const handle = this.watchHandle;
      this.watchHandle = null;
      try {
        handle.close();
      } catch {
      }
    }
    if (this.watcherMode === "fs.watch") this.watcherMode = this.watching && !this.disposed ? "poll" : "off";
  }
  scheduleReconcile(reason) {
    if (this.disposed) return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.reconcile(reason).catch(() => {
      });
    }, DEBOUNCE_MS);
    this.debounceTimer.unref?.();
  }
  stopWatching() {
    this.watching = false;
    if (this.watchHandle) {
      const handle = this.watchHandle;
      this.watchHandle = null;
      try {
        handle.close();
      } catch {
      }
    }
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = null;
    this.watcherMode = "off";
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopWatching();
    this.releaseLockSync();
    for (const waiter of [...this.waiters]) waiter.finish({ disposed: true });
    this.waiters.clear();
  }
};
var Library = KnowledgeLibrary;

// src/server/bridge.js
import { existsSync as existsSync5 } from "node:fs";
import { lstat as lstat3, readFile as readFile5 } from "node:fs/promises";
function bridgeTitleFromRel(rel) {
  const name2 = String(rel ?? "").split("/").pop() || String(rel ?? "");
  return name2.replace(/\.[^.]+$/, "") || name2;
}
function isArchivedRel(rel) {
  return rel === ARCHIVE_DIR || String(rel).startsWith(`${ARCHIVE_DIR}/`);
}
function isInboxRel(rel) {
  return rel === "03-\u6536\u96C6\u7BB1" || String(rel).startsWith(KNOWLEDGE_INBOX_PREFIX);
}
function relMatchesPrefix(rel, prefix) {
  return rel === prefix || rel.startsWith(`${prefix}/`);
}
function extractBridgeRef(refOrRel) {
  let raw = refOrRel;
  let expectedLibraryId = null;
  if (isPlainObject(raw)) {
    if (typeof raw.libraryId === "string" && raw.libraryId) expectedLibraryId = raw.libraryId;
    if (typeof raw.rel === "string" && raw.rel.trim()) raw = raw.rel;
    else if (typeof raw.id === "string" && raw.id.trim()) raw = raw.id;
    else if (typeof raw.ref === "string" && raw.ref.trim()) raw = raw.ref;
    else return { ok: false, reason: "INVALID_REF" };
  }
  if (typeof raw !== "string") return { ok: false, reason: "INVALID_REF" };
  let value = raw.trim();
  if (!value) return { ok: false, reason: "INVALID_REF" };
  if (value.toLowerCase().startsWith(KNOWLEDGE_DOC_ID_PREFIX)) value = value.slice(KNOWLEDGE_DOC_ID_PREFIX.length);
  if (!value) return { ok: false, reason: "INVALID_REF" };
  return { ok: true, raw: value, expectedLibraryId };
}
function parseBridgeScope(raw) {
  const out = {
    prefixes: [],
    projectIds: [],
    rels: [],
    personaIds: [],
    productIds: [],
    includeInbox: false,
    filtered: false,
    invalid: false,
    prefixConstraint: false,
    projectConstraint: false,
    relConstraint: false,
    personaConstraint: false,
    productConstraint: false,
    currentPersonaRel: null,
    currentPersonaHash: null
  };
  if (raw === void 0 || raw === null || raw === "") return out;
  const addPrefix = (value) => {
    if (typeof value !== "string") {
      out.invalid = true;
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      out.invalid = true;
      return;
    }
    const clean = safeRel(trimmed);
    if (!clean) {
      out.invalid = true;
      return;
    }
    if (isInboxRel(clean)) out.includeInbox = true;
    if (!isArchivedRel(clean)) out.prefixes.push(clean);
  };
  const addExactRel = (value) => {
    if (typeof value !== "string") {
      out.invalid = true;
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      out.invalid = true;
      return;
    }
    const clean = safeRel(trimmed);
    if (!clean) {
      out.invalid = true;
      return;
    }
    if (isInboxRel(clean)) out.includeInbox = true;
    if (!isArchivedRel(clean)) out.rels.push(clean);
  };
  const addScopeId = (list, value) => {
    if (typeof value !== "string" || !value.trim()) {
      out.invalid = true;
      return;
    }
    list.push(value.trim());
  };
  if (typeof raw === "string") {
    out.filtered = true;
    out.prefixConstraint = true;
    addPrefix(raw);
    out.prefixes = [...new Set(out.prefixes)];
    return out;
  }
  if (Array.isArray(raw)) {
    out.filtered = true;
    out.prefixConstraint = true;
    for (const entry of raw) addPrefix(entry);
    out.prefixes = [...new Set(out.prefixes)];
    return out;
  }
  if (!isPlainObject(raw)) {
    out.invalid = true;
    return out;
  }
  if (own(raw, "includeInbox") && raw.includeInbox !== void 0) {
    if (raw.includeInbox === true) out.includeInbox = true;
    else if (raw.includeInbox !== false) out.invalid = true;
  }
  for (const key of ["relPrefix", "prefix", "relPrefixes", "prefixes"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    out.filtered = true;
    out.prefixConstraint = true;
    const value = raw[key];
    if (Array.isArray(value)) {
      for (const entry of value) addPrefix(entry);
    } else {
      addPrefix(value);
    }
  }
  for (const key of ["rel", "rels"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    out.filtered = true;
    out.relConstraint = true;
    const value = raw[key];
    if (Array.isArray(value)) {
      for (const entry of value) addExactRel(entry);
    } else {
      addExactRel(value);
    }
  }
  const addProject = (value) => {
    if (typeof value !== "string" || !value.trim()) {
      out.invalid = true;
      return;
    }
    out.projectIds.push(value.trim());
  };
  for (const key of ["projectId", "projectIds"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    out.filtered = true;
    out.projectConstraint = true;
    if (key === "projectIds") {
      if (!Array.isArray(raw[key])) out.invalid = true;
      else for (const entry of raw[key]) addProject(entry);
    } else {
      addProject(raw[key]);
    }
  }
  for (const key of ["personaId", "personaIds"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    out.filtered = true;
    out.personaConstraint = true;
    if (key === "personaIds") {
      if (!Array.isArray(raw[key])) out.invalid = true;
      else for (const entry of raw[key]) addScopeId(out.personaIds, entry);
    } else {
      addScopeId(out.personaIds, raw[key]);
    }
  }
  for (const key of ["productId", "productIds"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    out.filtered = true;
    out.productConstraint = true;
    if (key === "productIds") {
      if (!Array.isArray(raw[key])) out.invalid = true;
      else for (const entry of raw[key]) addScopeId(out.productIds, entry);
    } else {
      addScopeId(out.productIds, raw[key]);
    }
  }
  if (own(raw, "libraryId") && raw.libraryId !== void 0 && raw.libraryId !== null) {
    if (typeof raw.libraryId !== "string" || !raw.libraryId.trim()) out.invalid = true;
    else out.libraryId = raw.libraryId.trim();
  }
  if (own(raw, "sessionId") && raw.sessionId !== void 0 && raw.sessionId !== null) {
    if (typeof raw.sessionId !== "string" || !raw.sessionId.trim()) out.invalid = true;
    else out.sessionId = raw.sessionId.trim();
  }
  if (own(raw, "turn") && raw.turn !== void 0 && raw.turn !== null) {
    const value = raw.turn;
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) out.turn = value;
    else if (typeof value === "string" && value.trim()) out.turn = value.trim();
    else out.invalid = true;
  }
  for (const key of ["currentPersonaRel", "personaRel"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    if (typeof raw[key] !== "string") {
      out.invalid = true;
      continue;
    }
    const clean = safeRel(raw[key]);
    if (!clean) {
      out.invalid = true;
      continue;
    }
    if (isArchivedRel(clean)) {
      out.invalid = true;
      continue;
    }
    out.currentPersonaRel = clean;
  }
  for (const key of ["currentPersonaHash", "personaHash"]) {
    if (!own(raw, key) || raw[key] === void 0 || raw[key] === null) continue;
    if (typeof raw[key] !== "string" || !/^[0-9a-f]{64}$/.test(raw[key])) {
      out.invalid = true;
      continue;
    }
    out.currentPersonaHash = raw[key];
  }
  out.prefixes = [...new Set(out.prefixes)];
  out.projectIds = [...new Set(out.projectIds)];
  out.rels = [...new Set(out.rels)];
  out.personaIds = [...new Set(out.personaIds)];
  out.productIds = [...new Set(out.productIds)];
  return out;
}
function scopeProjectPrefixes(scope, projects) {
  const out = [];
  if (!scope.projectConstraint) return out;
  for (const projectId of scope.projectIds) {
    if (!own(projects, projectId)) continue;
    const project = projects[projectId];
    if (!isPlainObject(project) || typeof project.rel !== "string") continue;
    const cleanRel = safeRel(project.rel);
    if (!cleanRel || isArchivedRel(cleanRel)) continue;
    out.push(cleanRel);
  }
  return [...new Set(out)];
}
function scopeIdValues(value) {
  if (typeof value !== "string") return [];
  const out = [];
  const cleaned = value.trim().replace(/^\[|\]$/g, "");
  for (const part of cleaned.split(/[,\s]+/)) {
    const id = part.trim().replace(/^["']|["']$/g, "");
    if (id) out.push(id);
  }
  return out;
}
function documentScopeMetadata(text) {
  let data = {};
  try {
    data = parseFrontmatter(text).data;
  } catch {
    data = {};
  }
  const personaIds = /* @__PURE__ */ new Set();
  const productIds = /* @__PURE__ */ new Set();
  for (const key of ["personaId", "persona", "personaIds"]) {
    for (const id of scopeIdValues(data[key])) personaIds.add(id);
  }
  for (const key of ["productId", "product", "productIds"]) {
    for (const id of scopeIdValues(data[key])) productIds.add(id);
  }
  return { personaIds, productIds };
}
function scopeAllowsMetadata(scope, meta) {
  if (scope.personaConstraint) {
    if (meta.personaIds.size === 0) return false;
    if (![...meta.personaIds].some((id) => scope.personaIds.includes(id))) return false;
  } else if (meta.personaIds.size > 0) {
    return false;
  }
  if (scope.productConstraint) {
    if (meta.productIds.size === 0) return false;
    if (![...meta.productIds].some((id) => scope.productIds.includes(id))) return false;
  } else if (meta.productIds.size > 0) {
    return false;
  }
  return true;
}
function scopeAllowsRelStructure(scope, projects, rel) {
  if (scope.prefixConstraint) {
    if (scope.prefixes.length === 0) return false;
    if (!scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false;
  }
  if (scope.projectConstraint) {
    const projectPrefixes = scopeProjectPrefixes(scope, projects);
    if (projectPrefixes.length === 0) return false;
    if (!projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false;
  }
  if (scope.relConstraint) {
    if (scope.rels.length === 0) return false;
    if (!scope.rels.includes(rel)) return false;
  }
  if (!scope.includeInbox && isInboxRel(rel)) return false;
  return true;
}
function validateBridgeCollectionInput(input) {
  const fail = (code, message) => ({ ok: false, code, message });
  if (!isPlainObject(input)) return fail("INVALID_INPUT", "\u5F52\u96C6\u53C2\u6570\u5FC5\u987B\u662F\u5BF9\u8C61");
  if (typeof input.turnKey !== "string") return fail("INVALID_TURN_KEY", "turnKey \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  const turnKey = input.turnKey.trim();
  if (!turnKey || turnKey.length > BRIDGE_MAX_TURN_KEY || /[\u0000-\u001f\u007f]/.test(turnKey)) {
    return fail("INVALID_TURN_KEY", "turnKey \u5FC5\u987B\u975E\u7A7A\u4E14\u4E0D\u8D85\u8FC7 200 \u4E2A\u5B57\u7B26");
  }
  if (typeof input.sessionId !== "string") return fail("INVALID_SESSION_ID", "sessionId \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  const sessionId = input.sessionId.trim();
  if (!sessionId || sessionId.length > BRIDGE_MAX_SESSION_ID || /[\u0000-\u001f\u007f]/.test(sessionId)) {
    return fail("INVALID_SESSION_ID", "sessionId \u5FC5\u987B\u975E\u7A7A\u4E14\u4E0D\u8D85\u8FC7 200 \u4E2A\u5B57\u7B26");
  }
  let title = "\u4F1A\u8BDD\u6458\u8BB0";
  if (input.title !== void 0 && input.title !== null) {
    if (typeof input.title !== "string") return fail("INVALID_TITLE", "title \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
    if (input.title.length > 400) return fail("INVALID_TITLE", "title \u8FC7\u957F");
    const cleaned = oneLine(input.title, 160).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").replace(/^[.\s]+/, "").trim();
    if (cleaned) {
      const candidate = safeName(cleaned.slice(0, BRIDGE_MAX_COLLECTION_TITLE));
      if (candidate) title = candidate;
    }
  }
  if (typeof input.content !== "string") return fail("INVALID_CONTENT", "content \u5FC5\u987B\u662F\u5F15\u64CE\u751F\u6210\u7684\u77ED\u6458\u8BB0\u6587\u672C");
  const content = input.content.replace(/\r\n?/g, "\n").trim();
  if (!content) return fail("INVALID_CONTENT", "content \u4E0D\u80FD\u4E3A\u7A7A");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(content)) return fail("INVALID_CONTENT", "content \u542B\u6709\u65E0\u6548\u63A7\u5236\u5B57\u7B26");
  if (Array.from(content).length > BRIDGE_MAX_COLLECTION_CONTENT) {
    return fail("CONTENT_TOO_LONG", "content \u4EC5\u63A5\u53D7\u4E0D\u8D85\u8FC7 4000 \u5B57\u7684\u5F15\u64CE\u6458\u8BB0");
  }
  if (!Array.isArray(input.sources)) return fail("INVALID_SOURCES", "sources \u5FC5\u987B\u662F\u6570\u7EC4");
  if (input.sources.length > BRIDGE_MAX_COLLECTION_SOURCES) return fail("TOO_MANY_SOURCES", "sources \u6700\u591A 20 \u9879");
  const sources = [];
  for (const source of input.sources) {
    if (!isPlainObject(source)) return fail("INVALID_SOURCES", "sources \u542B\u6709\u65E0\u6548\u9879");
    const out = {};
    let hasRef = false;
    if (source.id !== void 0 && source.id !== null) {
      if (typeof source.id !== "string") return fail("INVALID_SOURCES", "sources.id \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
      const id = source.id.trim();
      if (!id || id.length > 200 || /[\u0000-\u001f\u007f]/.test(id)) return fail("INVALID_SOURCES", "sources.id \u65E0\u6548");
      out.id = id;
      hasRef = true;
    }
    if (source.rel !== void 0 && source.rel !== null) {
      if (typeof source.rel !== "string") return fail("INVALID_SOURCES", "sources.rel \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
      const rel = safeRel(source.rel);
      if (!rel || isArchivedRel(rel)) return fail("INVALID_SOURCES", "sources.rel \u65E0\u6548");
      out.rel = rel;
      hasRef = true;
    }
    if (!hasRef) return fail("INVALID_SOURCES", "sources \u6BCF\u9879\u81F3\u5C11\u9700\u8981 id \u6216 rel");
    if (source.hash !== void 0 && source.hash !== null) {
      if (typeof source.hash !== "string" || !/^[A-Za-z0-9:_-]{1,128}$/.test(source.hash)) {
        return fail("INVALID_SOURCES", "sources.hash \u65E0\u6548");
      }
      out.hash = source.hash;
    }
    if (source.title !== void 0 && source.title !== null) {
      if (typeof source.title !== "string") return fail("INVALID_SOURCES", "sources.title \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
      out.title = oneLine(source.title, 200);
    }
    sources.push(out);
  }
  let reason = null;
  if (input.reason !== void 0 && input.reason !== null) {
    if (typeof input.reason !== "string") return fail("INVALID_REASON", "reason \u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
    if (input.reason.length > 400) return fail("INVALID_REASON", "reason \u8FC7\u957F");
    reason = oneLine(input.reason, 200).trim() || null;
  }
  return { ok: true, value: { turnKey, sessionId, title, content, sources, reason } };
}
function createKnowledgeBridge(getLibrary, options = {}) {
  const readLibrary = typeof getLibrary === "function" ? getLibrary : () => getLibrary;
  const opts = isPlainObject(options) ? options : {};
  const isServiceDisposed = typeof opts.isDisposed === "function" ? opts.isDisposed : () => false;
  const rootReason = typeof opts.rootReason === "function" ? opts.rootReason : () => "DATA_ROOT_UNCONFIGURED";
  const listeners = /* @__PURE__ */ new Set();
  const turnSources = /* @__PURE__ */ new Map();
  function normalizeTurnValue(turn) {
    if (isPlainObject(turn) && own(turn, "turn")) turn = turn.turn;
    if (typeof turn === "number" && Number.isFinite(turn)) return turn;
    if (typeof turn === "string" && turn.trim()) return turn.trim();
    return null;
  }
  function normalizeSessionValue(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  }
  async function prepareLibrary(lib) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (isServiceDisposed()) return { lib: null, reason: "LIBRARY_DISPOSED" };
      if (!lib) {
        const reason = rootReason();
        return { lib: null, reason: typeof reason === "string" && reason ? reason : "DATA_ROOT_UNCONFIGURED" };
      }
      if (lib.disposed) return { lib: null, reason: "LIBRARY_DISPOSED" };
      if (!lib.loaded) {
        try {
          await lib.load();
        } catch {
        }
        continue;
      }
      if (lib.disposed) return { lib: null, reason: "LIBRARY_DISPOSED" };
      if (lib.missingRoot || !existsSync5(lib.root)) return { lib: null, reason: "ROOT_MISSING" };
      if (!lib.state || !lib.state.initialized) return { lib: null, reason: "NOT_INITIALIZED" };
      const readonlyAllowed = lib.forcedReadOnly && lib.externalState && lib.lockHeld && !lib.lockConflict;
      if (!readonlyAllowed && (lib.readOnly || !lib.lockHeld || lib.lockConflict)) return { lib: null, reason: "LIBRARY_LOCKED" };
      if (lib.lockConflict || !lib.lockHeld) return { lib: null, reason: "LIBRARY_LOCKED" };
      return { lib, reason: null };
    }
    return { lib: null, reason: "LIBRARY_UNAVAILABLE" };
  }
  async function loadState() {
    return prepareLibrary(readLibrary());
  }
  async function resolveTarget(optionsInput, scope) {
    if (isServiceDisposed()) return { reason: "LIBRARY_DISPOSED" };
    const sessionId = normalizeSessionValue(optionsInput.sessionId) || (scope ? normalizeSessionValue(scope.sessionId) : null);
    let libraryId = typeof optionsInput.libraryId === "string" && optionsInput.libraryId.trim() ? optionsInput.libraryId.trim() : null;
    if (!libraryId && scope && typeof scope.libraryId === "string" && scope.libraryId.trim()) libraryId = scope.libraryId.trim();
    const rawTurn = optionsInput.turn !== void 0 ? optionsInput.turn : scope ? scope.turn : void 0;
    const turn = normalizeTurnValue(rawTurn);
    if (sessionId && typeof opts.resolveSession === "function") {
      const resolved = await opts.resolveSession(sessionId, libraryId);
      if (resolved && resolved.disabled) return { sessionId, turn, libraryId, disabled: true, reason: "SESSION_DISABLED" };
      if (resolved && resolved.lib) return { sessionId, turn, libraryId, lib: resolved.lib, libraryName: resolved.libraryName || resolved.lib.name || null };
      return { sessionId, turn, libraryId, reason: resolved?.reason || "LIBRARY_UNAVAILABLE" };
    }
    if (libraryId && typeof opts.resolveLibraryById === "function") {
      const lib = await opts.resolveLibraryById(libraryId);
      if (!lib) return { sessionId, turn, libraryId, reason: "LIBRARY_UNAVAILABLE" };
      return { sessionId, turn, libraryId, lib, libraryName: lib.name || null };
    }
    return { sessionId, turn, libraryId, lib: readLibrary() };
  }
  function recordTurnSources(sessionId, turn, libraryId, libraryName, items) {
    if (!sessionId || turn === null || turn === void 0) return;
    const key = `${sessionId}:${String(turn)}`;
    let entry = turnSources.get(key);
    if (!entry) {
      if (turnSources.size >= MAX_TURN_SOURCES) {
        const oldest = turnSources.keys().next().value;
        if (oldest !== void 0) turnSources.delete(oldest);
      }
      entry = { sessionId, turn, at: nowIso(), libraryId: libraryId || null, libraryName: libraryName || null, items: [] };
    }
    entry.at = nowIso();
    entry.libraryId = libraryId || entry.libraryId || null;
    entry.libraryName = libraryName || entry.libraryName || null;
    const merged = /* @__PURE__ */ new Map();
    for (const item of entry.items) {
      if (!item) continue;
      merged.set(`${item.libraryId || ""}:${item.id || item.rel}`, item);
    }
    for (const item of items) {
      if (!item || !item.rel) continue;
      const record = {
        id: item.id,
        rel: item.rel,
        title: item.title,
        libraryId: item.libraryId || libraryId || null,
        libraryName: item.libraryName || libraryName || null,
        hash: item.hash,
        excerpt: item.excerpt
      };
      merged.set(`${record.libraryId || ""}:${record.id || record.rel}`, record);
    }
    entry.items = [...merged.values()].slice(0, MAX_TURN_SOURCE_ITEMS);
    turnSources.set(key, entry);
  }
  function getTurnSources(sessionId, turn) {
    const sid = typeof sessionId === "string" ? sessionId.trim() : String(sessionId ?? "");
    const normalizedTurn = normalizeTurnValue(turn);
    const entry = normalizedTurn === null ? null : turnSources.get(`${sid}:${String(normalizedTurn)}`);
    if (!entry) return { sessionId: sid, turn: normalizedTurn, at: null, libraryId: null, libraryName: null, items: [] };
    return {
      sessionId: entry.sessionId,
      turn: entry.turn,
      at: entry.at,
      libraryId: entry.libraryId || null,
      libraryName: entry.libraryName || null,
      items: entry.items.map((item) => ({ ...item }))
    };
  }
  async function searchAuthorized(query, searchOptions = {}) {
    try {
      const optionsInput = isPlainObject(searchOptions) ? searchOptions : {};
      const scope = parseBridgeScope(optionsInput.scope);
      const route = await resolveTarget(optionsInput, scope);
      if (route.disabled) return { available: false, items: [], libraryId: null, libraryName: null, reason: "SESSION_DISABLED" };
      if (!route.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: route.reason || "DATA_ROOT_UNCONFIGURED" };
      const state = await prepareLibrary(route.lib);
      if (!state.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: state.reason };
      const lib = state.lib;
      const libraryId = lib.state.libraryId || null;
      const libraryName = lib.name || route.libraryName || null;
      const revision = Number.isInteger(lib.state.revision) ? lib.state.revision : 0;
      const empty = (extra = {}) => ({ available: true, items: [], libraryId, libraryName, revision, ...extra });
      let limit = Number(optionsInput.limit);
      limit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), BRIDGE_MAX_LIMIT) : BRIDGE_DEFAULT_LIMIT;
      if (typeof query !== "string") return empty();
      const q = query.trim().toLowerCase().slice(0, BRIDGE_MAX_QUERY_CHARS);
      if (!q) return empty();
      if (scope.invalid) return empty({ reason: "INVALID_SCOPE" });
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {};
      const projectPrefixes = scopeProjectPrefixes(scope, projects);
      if (scope.projectConstraint && projectPrefixes.length === 0) return empty();
      if (scope.prefixConstraint && scope.prefixes.length === 0) return empty();
      if (scope.relConstraint && scope.rels.length === 0) return empty();
      if (scope.personaConstraint && scope.personaIds.length === 0) return empty();
      if (scope.productConstraint && scope.productIds.length === 0) return empty();
      const exactRels = scope.relConstraint ? new Set(scope.rels) : null;
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {};
      const candidates = [];
      let personaSelection = null;
      if (scope.currentPersonaRel) {
        const personaRel = scope.currentPersonaRel;
        const selected = { required: true, available: false, rel: personaRel };
        try {
          const doc = own(docs, personaRel) ? docs[personaRel] : null;
          if (!doc || doc.kind !== "document") {
            personaSelection = { ...selected, reason: "PERSONA_NOT_FOUND" };
          } else {
            const safe = await lib.resolveSafe(personaRel);
            const info = await lstat3(safe.abs);
            if (info.isSymbolicLink() || !info.isFile()) {
              personaSelection = { ...selected, reason: "PERSONA_NOT_FOUND" };
            } else if (info.size > MAX_TEXT_BYTES) {
              personaSelection = { ...selected, reason: "PERSONA_TOO_LARGE" };
            } else {
              const bytes = await readFile5(safe.abs);
              const text = bytes.toString("utf8");
              const classification = classifyPersonaDocument(personaRel, text);
              const hash = sha256(bytes);
              if (classification === "persona-template") {
                personaSelection = { ...selected, reason: "PERSONA_IS_TEMPLATE" };
              } else if (classification !== "persona") {
                personaSelection = { ...selected, reason: "PERSONA_NOT_ROLE" };
              } else if (scope.currentPersonaHash && hash !== scope.currentPersonaHash) {
                personaSelection = { ...selected, reason: "PERSONA_CHANGED", hash };
              } else {
                const title = personaTitleFromDoc(personaRel, text);
                personaSelection = {
                  required: true,
                  available: true,
                  id: `${KNOWLEDGE_DOC_ID_PREFIX}${personaRel}`,
                  rel: personaRel,
                  title,
                  hash,
                  revision,
                  excerpt: personaExcerptFromDoc(text, BRIDGE_MAX_EXCERPT_CHARS)
                };
              }
            }
          }
        } catch {
          personaSelection = { ...selected, reason: "PERSONA_UNREADABLE" };
        }
      }
      for (const [rel, doc] of Object.entries(docs)) {
        if (!doc || doc.kind !== "document") continue;
        if (typeof rel !== "string" || !safeRel(rel)) continue;
        if (isArchivedRel(rel)) continue;
        if (!scope.includeInbox && isInboxRel(rel)) continue;
        if (scope.prefixConstraint && !scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue;
        if (scope.projectConstraint && !projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue;
        if (exactRels && !exactRels.has(rel)) continue;
        if (Number(doc.size) > MAX_TEXT_BYTES) continue;
        let bytes;
        try {
          const safe = await lib.resolveSafe(rel);
          const info = await lstat3(safe.abs);
          if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue;
          bytes = await readFile5(safe.abs);
        } catch {
          continue;
        }
        if (!bytes || bytes.length > MAX_TEXT_BYTES) continue;
        const text = bytes.toString("utf8");
        if (scope.currentPersonaRel) {
          const classification = classifyPersonaDocument(rel, text);
          if (classification === "persona-template") continue;
          if (classification === "persona" && rel !== scope.currentPersonaRel) continue;
        }
        if (!scopeAllowsMetadata(scope, documentScopeMetadata(text))) continue;
        const title = bridgeTitleFromRel(rel);
        const nameHit = title.toLowerCase().includes(q) || rel.toLowerCase().includes(q);
        const index = text.toLowerCase().indexOf(q);
        if (!nameHit && index < 0) continue;
        const contentSnippet = index >= 0 ? text.slice(Math.max(0, index - 50), index + 120).replace(/\s+/g, " ").trim() : text.slice(0, 120).replace(/\s+/g, " ").trim();
        const excerpt = (index >= 0 ? contentSnippet : `${rel} \xB7 ${contentSnippet}`).trim().slice(0, BRIDGE_MAX_EXCERPT_CHARS);
        candidates.push({
          score: (nameHit ? 10 : 0) + (index >= 0 ? 1 : 0),
          item: { id: `${KNOWLEDGE_DOC_ID_PREFIX}${rel}`, rel, title, excerpt, hash: sha256(bytes), revision }
        });
        if (candidates.length >= BRIDGE_MAX_CANDIDATES) break;
      }
      candidates.sort((a, b) => b.score - a.score || a.item.rel.localeCompare(b.item.rel));
      const routed = Boolean(route.sessionId || route.libraryId);
      const personaItem = personaSelection && personaSelection.available ? {
        id: personaSelection.id,
        rel: personaSelection.rel,
        title: personaSelection.title,
        excerpt: personaSelection.excerpt,
        hash: personaSelection.hash,
        revision: personaSelection.revision
      } : null;
      const businessLimit = personaItem ? Math.max(0, limit - 1) : limit;
      const items = candidates.filter((entry) => entry.item.rel !== personaSelection?.rel).slice(0, businessLimit).map((entry) => {
        const item = { ...entry.item };
        if (routed) {
          item.libraryId = libraryId;
          item.libraryName = libraryName;
        }
        return item;
      });
      if (personaItem) {
        if (routed) {
          personaItem.libraryId = libraryId;
          personaItem.libraryName = libraryName;
        }
        items.unshift(personaItem);
      }
      if (route.sessionId && route.turn !== null) recordTurnSources(route.sessionId, route.turn, libraryId, libraryName, items);
      return {
        available: true,
        items,
        libraryId,
        libraryName,
        revision,
        ...personaSelection ? { persona: personaSelection } : {}
      };
    } catch {
      return { available: false, items: [], libraryId: null, reason: "SEARCH_FAILED" };
    }
  }
  async function resolveAuthorized(refOrRel, options2 = {}) {
    try {
      const optionsInput = isPlainObject(options2) ? options2 : {};
      const scope = optionsInput.scope !== void 0 && optionsInput.scope !== null ? parseBridgeScope(optionsInput.scope) : null;
      const route = await resolveTarget(optionsInput, scope);
      if (route.disabled) return { available: false, reason: "SESSION_DISABLED" };
      if (!route.lib) return { available: false, reason: route.reason || "DATA_ROOT_UNCONFIGURED" };
      const state = await prepareLibrary(route.lib);
      if (!state.lib) return { available: false, reason: state.reason };
      const lib = state.lib;
      if (scope && scope.invalid) return { available: false, reason: "INVALID_SCOPE" };
      const extracted = extractBridgeRef(refOrRel);
      if (!extracted.ok) return { available: false, reason: extracted.reason };
      const libraryId = lib.state.libraryId || null;
      const libraryName = lib.name || route.libraryName || null;
      if (extracted.expectedLibraryId && extracted.expectedLibraryId !== libraryId) {
        return { available: false, reason: "LIBRARY_CHANGED" };
      }
      const clean = safeRel(extracted.raw);
      if (!clean) return { available: false, reason: "INVALID_PATH" };
      if (isArchivedRel(clean)) return { available: false, reason: "ARCHIVED" };
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {};
      if (scope && !scopeAllowsRelStructure(scope, projects, clean)) return { available: false, reason: "OUT_OF_SCOPE" };
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {};
      const doc = own(docs, clean) ? docs[clean] : null;
      if (!doc) return { available: false, reason: "NOT_INDEXED" };
      if (doc.kind !== "document") return { available: false, reason: "NOT_DOCUMENT" };
      let safe;
      try {
        safe = await lib.resolveSafe(clean);
      } catch (error) {
        return { available: false, reason: error instanceof KnowledgeError ? error.code : "INVALID_PATH" };
      }
      let info;
      try {
        info = await lstat3(safe.abs);
      } catch (error) {
        return { available: false, reason: error?.code === "ENOENT" || error?.code === "ENOTDIR" ? "NOT_FOUND" : "UNREADABLE" };
      }
      if (info.isSymbolicLink()) return { available: false, reason: "PATH_ESCAPE" };
      if (!info.isFile()) return { available: false, reason: "NOT_FOUND" };
      if (info.size > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: "FILE_TOO_LARGE" };
      let bytes;
      try {
        bytes = await readFile5(safe.abs);
      } catch (error) {
        return { available: false, reason: error?.code === "ENOENT" ? "NOT_FOUND" : "UNREADABLE" };
      }
      if (bytes.length > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: "FILE_TOO_LARGE" };
      if (scope && scope.currentPersonaRel) {
        const classification = classifyPersonaDocument(clean, bytes.toString("utf8"));
        if (classification === "persona-template") return { available: false, reason: "OUT_OF_SCOPE" };
        if (classification === "persona" && clean !== scope.currentPersonaRel) return { available: false, reason: "OUT_OF_SCOPE" };
        if (clean === scope.currentPersonaRel && scope.currentPersonaHash && sha256(bytes) !== scope.currentPersonaHash) {
          return { available: false, reason: "PERSONA_CHANGED" };
        }
      }
      if (scope && !scopeAllowsMetadata(scope, documentScopeMetadata(bytes.toString("utf8")))) {
        return { available: false, reason: "OUT_OF_SCOPE" };
      }
      return {
        available: true,
        id: `${KNOWLEDGE_DOC_ID_PREFIX}${clean}`,
        rel: clean,
        title: bridgeTitleFromRel(clean),
        hash: sha256(bytes),
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        libraryId,
        libraryName
      };
    } catch {
      return { available: false, reason: "RESOLVE_FAILED" };
    }
  }
  async function offerCollection(input) {
    try {
      const validation = validateBridgeCollectionInput(input);
      if (!validation.ok) return bridgeOfferRejected(validation.code, validation.message, 400);
      const state = await loadState();
      if (!state.lib) {
        const code = state.reason || "LIBRARY_UNAVAILABLE";
        return bridgeOfferRejected(code, bridgeReasonMessage(code), bridgeReasonStatus(code));
      }
      const value = validation.value;
      try {
        const result = await state.lib.offerCollectionPending({
          dedupeKey: `${KNOWLEDGE_COLLECTION_DEDUPE_PREFIX}${value.turnKey}`,
          turnKey: value.turnKey,
          sessionId: value.sessionId,
          title: value.title,
          content: value.content,
          sources: value.sources,
          reason: value.reason
        });
        return {
          ok: true,
          duplicate: result.duplicate === true,
          rel: result.rel,
          revision: result.revision,
          status: "pending",
          libraryId: state.lib.state.libraryId || null
        };
      } catch (error) {
        if (error instanceof KnowledgeError) return bridgeOfferRejected(error.code, error.message, error.status);
        return bridgeOfferRejected("OFFER_FAILED", bridgeReasonMessage("OFFER_FAILED"), 500);
      }
    } catch {
      return bridgeOfferRejected("OFFER_FAILED", bridgeReasonMessage("OFFER_FAILED"), 500);
    }
  }
  function onChange(listener) {
    if (typeof listener !== "function") return () => {
    };
    if (isServiceDisposed()) return () => {
    };
    listeners.add(listener);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      listeners.delete(listener);
    };
  }
  function emit(event) {
    for (const listener of [...listeners]) {
      try {
        const result = listener(event);
        if (result && typeof result.catch === "function") result.catch(() => {
        });
      } catch {
      }
    }
  }
  function emitFromLibrary(lib, event) {
    if (isServiceDisposed()) return;
    if (readLibrary() !== lib) return;
    const changes = Array.isArray(event?.changes) ? event.changes.map((entry) => ({ revision: entry.revision, type: entry.type, rel: entry.rel, at: entry.at })) : [];
    emit({
      type: "docs-changed",
      libraryId: lib.state?.libraryId || null,
      revision: Number.isInteger(lib.state?.revision) ? lib.state.revision : 0,
      at: typeof event?.at === "string" && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === "string" ? event.reason : "scan",
      changes
    });
  }
  function notifyControllerEvent(event) {
    emit({
      type: event?.type === "library-disposed" ? "library-disposed" : "library-rebound",
      libraryId: event?.libraryId ?? null,
      revision: Number.isInteger(event?.revision) ? event.revision : 0,
      at: typeof event?.at === "string" && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === "string" ? event.reason : void 0
    });
  }
  function clearListeners() {
    listeners.clear();
    turnSources.clear();
  }
  async function getSessionBinding(sessionId) {
    try {
      if (typeof sessionId !== "string" || !sessionId.trim()) {
        return { projectId: null, pinned: [], available: false, reason: "INVALID_SESSION" };
      }
      const sid = sessionId.trim();
      if (isServiceDisposed()) return { projectId: null, pinned: [], available: false, reason: "LIBRARY_DISPOSED" };
      let selection = null;
      if (typeof opts.getSessionSelection === "function") {
        try {
          selection = await opts.getSessionSelection(sid);
        } catch {
          selection = null;
        }
      }
      if (selection && selection.enabled === false) {
        return {
          projectId: null,
          pinned: [],
          available: true,
          enabled: false,
          libraryId: selection.libraryId ?? null,
          libraryName: selection.libraryName ?? null,
          reason: selection.reason || "SESSION_DISABLED"
        };
      }
      let targetLib = selection && selection.lib ? selection.lib : null;
      if (!targetLib && typeof opts.resolveSession === "function") {
        const resolved = await opts.resolveSession(sid);
        if (resolved && resolved.disabled) {
          return {
            projectId: null,
            pinned: [],
            available: true,
            enabled: false,
            libraryId: selection?.libraryId ?? null,
            libraryName: selection?.libraryName ?? resolved.libraryName ?? null,
            reason: "SESSION_DISABLED"
          };
        }
        if (resolved && resolved.lib) targetLib = resolved.lib;
      }
      if (!targetLib) targetLib = readLibrary();
      const state = await prepareLibrary(targetLib);
      if (!state.lib) {
        return {
          projectId: null,
          pinned: [],
          available: false,
          enabled: selection?.enabled !== false,
          libraryId: selection?.libraryId ?? targetLib?.state?.libraryId ?? null,
          libraryName: targetLib?.name ?? selection?.libraryName ?? null,
          reason: state.reason || "LIBRARY_UNAVAILABLE"
        };
      }
      const result = await state.lib.getBinding(sid);
      return {
        projectId: result?.binding?.projectId ?? null,
        pinned: Array.isArray(result?.binding?.pinned) ? [...result.binding.pinned] : [],
        available: true,
        enabled: true,
        libraryId: state.lib.state.libraryId || null,
        libraryName: state.lib.name || null
      };
    } catch {
      return { projectId: null, pinned: [], available: false, reason: "BINDING_UNAVAILABLE" };
    }
  }
  const service = {
    version: BRIDGE_CONTRACT_VERSION,
    searchAuthorized,
    resolveAuthorized,
    offerCollection,
    onChange,
    search: searchAuthorized,
    resolve: resolveAuthorized,
    getSessionBinding,
    getTurnSources
  };
  Object.defineProperties(service, {
    _emitFromLibrary: { value: emitFromLibrary, enumerable: false },
    _notifyControllerEvent: { value: notifyControllerEvent, enumerable: false },
    _clearListeners: { value: clearListeners, enumerable: false },
    _listenerCount: { get: () => listeners.size, enumerable: false }
  });
  return service;
}

// src/server/routes.js
async function authorizePeer({ admit, peer, request }) {
  let admission;
  if (peer) admission = { peer };
  else {
    try {
      admission = await admit(request);
    } catch {
      admission = { rejection: 401 };
    }
  }
  if (!admission || "rejection" in admission) {
    const status = typeof admission?.rejection === "number" ? admission.rejection : 401;
    return {
      ok: false,
      status,
      code: status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
      message: "\u672A\u6388\u6743\u7684\u8BF7\u6C42"
    };
  }
  const admitted = admission.peer;
  if (!admitted || admitted.principal?.kind !== "owner" || admitted.signal?.aborted) {
    return { ok: false, status: 403, code: "FORBIDDEN", message: "\u4EC5\u5DF2\u8BA4\u8BC1\u7684 owner \u53EF\u4EE5\u8BBF\u95EE\u77E5\u8BC6\u5E93" };
  }
  return { ok: true };
}
function parseApiPath(pathname) {
  if (pathname.startsWith(`${API_PREFIX}/`)) return pathname.slice(API_PREFIX.length + 1);
  if (pathname === API_PREFIX) return "";
  return null;
}
async function readJsonRequestBody(request) {
  let raw;
  try {
    raw = await readBody(request);
  } catch (error) {
    if (error?.code === "BODY_TOO_LARGE") return { ok: false, status: 413, code: "BODY_TOO_LARGE", message: "\u8BF7\u6C42\u4F53\u8D85\u8FC7\u4E0A\u9650" };
    return { ok: false, status: 400, code: "INVALID_INPUT", message: "\u65E0\u6CD5\u8BFB\u53D6\u8BF7\u6C42\u4F53" };
  }
  if (raw.length === 0) return { ok: true, body: {} };
  try {
    const parsed = JSON.parse(raw.toString("utf8"));
    if (!isPlainObject(parsed)) throw new Error("not object");
    return { ok: true, body: parsed };
  } catch {
    return { ok: false, status: 400, code: "INVALID_INPUT", message: "\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F\u5408\u6CD5 JSON \u5BF9\u8C61" };
  }
}
function parseChangesQuery(searchParams) {
  const rawSince = searchParams.get("since");
  const since = rawSince === null || rawSince === "" ? 0 : Number(rawSince);
  const rawWait = Number(searchParams.get("wait") || 0);
  const wait = Number.isFinite(rawWait) ? Math.min(Math.max(Math.floor(rawWait), 0), MAX_WAIT_MS) : 0;
  const all = searchParams.get("all") === "1" || searchParams.get("history") === "1";
  return { since, wait, all };
}
function unconfiguredChanges(since, all) {
  const reset = all ? false : typeof since !== "number" || !Number.isFinite(since) || since < 0 || since > 0;
  return { revision: 0, libraryId: null, reset, changes: [], lastScanAt: null, initialized: false, missingRoot: false, watcher: "off", lastChangeAt: null };
}
async function handleLibraryRoute({ method, sub, body = {}, url, request, response, library }) {
  switch (`${method} ${sub}`) {
    case "GET tree":
      sendJson(response, 200, await library.tree());
      return;
    case "GET skills":
      sendJson(response, 200, { skills: await library.skills(), revision: library.state.revision, lastScanAt: library.lastScanAt });
      return;
    case "GET projects":
      sendJson(response, 200, { projects: await library.listProjects(), revision: library.state.revision });
      return;
    case "POST document/read":
      sendJson(response, 200, await library.readDocument(body.rel));
      return;
    case "POST document/save":
      sendJson(response, 200, await library.saveDocument(body.rel, body.content, body.expectedHash));
      return;
    case "POST document/create":
      sendJson(response, 200, await library.createDocument(body));
      return;
    case "POST document/move":
      sendJson(response, 200, await library.moveDocument(body));
      return;
    case "POST folder/create":
      sendJson(response, 200, await library.createFolder(body));
      return;
    case "GET persona/catalog":
      sendJson(response, 200, await library.personaCatalog());
      return;
    case "POST persona/templates/init":
      sendJson(response, 200, await library.ensurePersonaTemplates());
      return;
    case "POST document/delete": {
      if (body.confirm !== true) {
        sendError(response, 400, "CONFIRM_REQUIRED", "\u5220\u9664\u9700\u8981\u660E\u786E\u786E\u8BA4");
        return;
      }
      sendJson(response, 200, await library.deleteDocument(body));
      return;
    }
    case "POST search":
      sendJson(response, 200, { results: await library.search(body) });
      return;
    case "POST project/create":
      sendJson(response, 200, await library.createProject(body));
      return;
    case "POST delivery/set":
      sendJson(response, 200, await library.setDelivery(body));
      return;
    case "POST sync":
      await library.reconcile("manual");
      sendJson(response, 200, { revision: library.state.revision, lastScanAt: library.lastScanAt });
      return;
    case "POST inbox/offer":
      sendJson(response, 200, await library.offerInbox(body));
      return;
    default:
      sendError(response, 404, "NOT_FOUND", "\u63A5\u53E3\u4E0D\u5B58\u5728\u6216\u65B9\u6CD5\u4E0D\u53D7\u652F\u6301");
      return;
  }
}

// src/server/controller.js
function createKnowledgeController({ config = {}, env = process.env, admit, settingsFile: explicitSettingsFile = null, watchEnabled = true, libraryRoute = handleLibraryRoute }) {
  const settingsDirPath = explicitSettingsFile ? dirname7(resolve8(explicitSettingsFile)) : settingsDir(env);
  const settingsFile = explicitSettingsFile || join5(settingsDirPath, "no996-workbench-knowledge.json");
  const registryFile = join5(settingsDirPath, "libraries.json");
  let library = null;
  let activeRoot = null;
  let activeSource = null;
  let activeError = null;
  let bindingToken = 0;
  let disposed = false;
  let lastRebind = null;
  let registry = null;
  let registryLoaded = false;
  const instances = /* @__PURE__ */ new Map();
  const jobs = /* @__PURE__ */ new Map();
  const indexingIds = /* @__PURE__ */ new Set();
  function rootLocked() {
    return Boolean(typeof config?.dataRoot === "string" && config.dataRoot.trim() || envValue(env, DATA_ROOT_ENV));
  }
  function knownLockInstanceIds() {
    const ids = /* @__PURE__ */ new Set();
    for (const entry of instances.values()) {
      if (entry?.lib?.instanceId) ids.add(entry.lib.instanceId);
    }
    return ids;
  }
  function computeSource(root) {
    if (typeof config?.dataRoot === "string" && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env);
      if (cfg.ok && samePath(cfg.root, root)) return "config";
    }
    const envRaw = envValue(env, DATA_ROOT_ENV);
    if (envRaw) {
      const ev = validateRoot(envRaw, env);
      if (ev.ok && samePath(ev.root, root)) return `env:${DATA_ROOT_ENV}`;
    }
    return "settings";
  }
  function rootSourceFor(recordRoot, resolution, persisted) {
    if (typeof config?.dataRoot === "string" && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env);
      if (cfg.ok && samePath(cfg.root, recordRoot)) return "config";
    }
    const envRaw = envValue(env, DATA_ROOT_ENV);
    if (envRaw) {
      const ev = validateRoot(envRaw, env);
      if (ev.ok && samePath(ev.root, recordRoot)) return `env:${DATA_ROOT_ENV}`;
    }
    if (typeof persisted?.dataRoot === "string" && persisted.dataRoot.trim()) {
      const pv = validateRoot(persisted.dataRoot, env);
      if (pv.ok && samePath(pv.root, recordRoot)) return "settings";
    }
    if (resolution?.ok && resolution.root && samePath(resolution.root, recordRoot)) return resolution.source;
    return "settings";
  }
  async function ensureRegistryLoaded() {
    if (registryLoaded && registry) return registry;
    registry = await loadRegistryFile(registryFile);
    registryLoaded = true;
    return registry;
  }
  async function persistRegistry() {
    return persistRegistryFile(registry, registryFile);
  }
  function disposeEntry(entry) {
    if (!entry) return;
    try {
      entry.lib?.dispose();
    } catch {
    }
    if (instances.get(entry.record.id) === entry) instances.delete(entry.record.id);
  }
  async function ensureInstance(record) {
    const existing = instances.get(record.id);
    const desiredExternal = record.mode === "readonly";
    if (existing && existing.lib && !existing.lib.disposed && samePath(existing.record.root, record.root) && existing.external === desiredExternal) {
      existing.record = { ...record };
      existing.lib.name = record.name;
      await existing.ready;
      return existing;
    }
    if (existing) disposeEntry(existing);
    const external = desiredExternal;
    const stateDir = external ? join5(settingsDirPath, "library-state", record.id) : void 0;
    const lib = new KnowledgeLibrary(record.root, env, {
      name: record.name,
      stateDir,
      readonly: external,
      onDocsChanged: (event) => bridge._emitFromLibrary(lib, event)
    });
    const entry = { record: { ...record }, lib, mode: record.mode, external, root: record.root, watching: false, ready: null };
    instances.set(record.id, entry);
    entry.ready = (async () => {
      try {
        await lib.load();
      } catch {
      }
      if (disposed || lib.disposed) return;
      if (lib.state.initialized) {
        try {
          await lib.reconcile("startup");
        } catch {
        }
      }
      if (disposed || lib.disposed) return;
      if (watchEnabled && !entry.watching) {
        entry.watching = true;
        try {
          lib.startWatching();
        } catch {
        }
      }
    })();
    await entry.ready;
    return entry;
  }
  async function loadAllInstances() {
    await ensureRegistryLoaded();
    for (const record of [...registry.libraries]) {
      try {
        await ensureInstance(record);
      } catch {
      }
    }
  }
  function recordStatus(record) {
    const entry = instances.get(record.id);
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null);
    const meta = lib ? lib.meta() : null;
    return {
      initialized: Boolean(lib?.state?.initialized),
      docsCount: lib ? Object.keys(lib.state.docs || {}).length : 0,
      readOnly: Boolean(meta?.readOnly),
      missingRoot: lib ? Boolean(lib.missingRoot) : true,
      lastScanError: lib?.lastScanError || null,
      indexing: indexingIds.has(record.id)
    };
  }
  function recordPublic(record) {
    return {
      id: record.id,
      name: record.name,
      root: record.root,
      mode: record.mode,
      structure: record.structure,
      active: registry?.activeId === record.id,
      status: recordStatus(record)
    };
  }
  function isVisibleRecord(record) {
    if (!record) return false;
    if (!record.suggested) return true;
    return Boolean(instances.get(record.id)?.lib?.state?.initialized);
  }
  function visibleRecords() {
    if (!registry || !Array.isArray(registry.libraries)) return [];
    return registry.libraries.filter(isVisibleRecord);
  }
  async function listLibrariesInternal() {
    await loadAllInstances();
    return visibleRecords().map(recordPublic);
  }
  function defaultSelection() {
    const activeId = registry?.activeId || null;
    if (!activeId) return { libraryId: null, enabled: false };
    const record = visibleRecords().find((entry2) => entry2.id === activeId);
    if (!record) return { libraryId: activeId, enabled: false };
    const entry = instances.get(activeId);
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null);
    return { libraryId: activeId, enabled: Boolean(lib?.state?.initialized) };
  }
  function getSelectionSync(sessionId) {
    const stored = registry?.sessions && own(registry.sessions, sessionId) ? registry.sessions[sessionId] : null;
    if (stored) {
      let libraryId = stored.libraryId ?? null;
      if (libraryId && !visibleRecords().some((entry) => entry.id === libraryId)) libraryId = null;
      let enabled = stored.enabled !== false;
      if (!libraryId && enabled) {
        const fallback = defaultSelection();
        libraryId = fallback.libraryId;
        if (!libraryId) enabled = false;
      }
      return { libraryId, enabled };
    }
    return defaultSelection();
  }
  async function selectionView(sessionId) {
    await loadAllInstances();
    const selection = getSelectionSync(sessionId);
    const records = visibleRecords();
    const record = selection.libraryId ? records.find((entry) => entry.id === selection.libraryId) : null;
    const libraries = records.map(recordPublic);
    let libraryView = null;
    if (record) {
      const pub = recordPublic(record);
      libraryView = { id: pub.id, name: pub.name, root: pub.root, mode: pub.mode, structure: pub.structure, status: pub.status };
    }
    return { sessionId, enabled: selection.enabled, libraryId: selection.libraryId, library: libraryView, libraries };
  }
  async function resolveSessionLibrary(sessionId) {
    await ensureRegistryLoaded();
    const selection = getSelectionSync(sessionId);
    let record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null;
    if (!record && registry.activeId) record = visibleRecords().find((entry) => entry.id === registry.activeId) || null;
    let lib = null;
    if (record) {
      try {
        lib = (await ensureInstance(record)).lib;
      } catch {
        lib = null;
      }
    }
    if (!lib) lib = library;
    return { selection, record, lib };
  }
  const bridge = createKnowledgeBridge(() => library, {
    isDisposed: () => disposed,
    rootReason: () => activeError || "DATA_ROOT_UNCONFIGURED",
    resolveSession: async (sessionId, libraryIdOverride) => {
      if (disposed) return { reason: "LIBRARY_DISPOSED" };
      await ensureRegistryLoaded();
      const selection = getSelectionSync(sessionId);
      if (!selection.enabled) return { disabled: true, reason: "SESSION_DISABLED" };
      const targetId = libraryIdOverride || selection.libraryId || registry.activeId || null;
      const record = targetId ? visibleRecords().find((entry) => entry.id === targetId) : null;
      if (!record) return { reason: libraryIdOverride ? "LIBRARY_UNAVAILABLE" : activeError || "LIBRARY_UNAVAILABLE" };
      try {
        const entry = await ensureInstance(record);
        return { lib: entry.lib, libraryName: entry.record.name || entry.lib.name };
      } catch {
        return { reason: "LIBRARY_UNAVAILABLE" };
      }
    },
    resolveLibraryById: async (libraryId) => {
      if (disposed) return null;
      await ensureRegistryLoaded();
      const record = visibleRecords().find((entry) => entry.id === libraryId);
      if (!record) return null;
      try {
        return (await ensureInstance(record)).lib;
      } catch {
        return null;
      }
    },
    getSessionSelection: async (sessionId) => {
      if (disposed) return { enabled: false, libraryId: null, libraryName: null, reason: "LIBRARY_DISPOSED" };
      await ensureRegistryLoaded();
      const selection = getSelectionSync(sessionId);
      const record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null;
      if (selection.enabled && record) {
        try {
          const entry = await ensureInstance(record);
          return { ...selection, lib: entry.lib, libraryName: entry.record.name || entry.lib.name };
        } catch {
        }
      }
      return { ...selection, libraryName: record?.name ?? null };
    }
  });
  async function rebindInternal() {
    const my = ++bindingToken;
    let persisted = {};
    if (!rootLocked()) {
      persisted = await readSettings(settingsFile);
      if (my !== bindingToken) return;
    }
    await ensureRegistryLoaded();
    if (my !== bindingToken) return;
    const resolution = resolveConfiguredRoot(config, env, persisted);
    let activeRecord = null;
    let source = resolution.ok ? resolution.source : null;
    let errorCode = resolution.ok ? null : resolution.code;
    let persistNeeded = false;
    if (rootLocked()) {
      if (resolution.ok) {
        const id = libraryIdFor(resolution.root);
        activeRecord = registry.libraries.find((entry2) => entry2.id === id) || null;
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root);
          registry.libraries.push(activeRecord);
          persistNeeded = true;
        }
        if (registry.activeId !== id) {
          registry.activeId = id;
          persistNeeded = true;
        }
        source = resolution.source;
      } else {
        activeRecord = null;
        errorCode = resolution.code;
      }
    } else {
      const existingActive = registry.activeId ? registry.libraries.find((entry2) => entry2.id === registry.activeId) : null;
      if (existingActive) {
        activeRecord = existingActive;
        source = rootSourceFor(activeRecord.root, resolution, persisted);
      } else if (resolution.ok) {
        const id = libraryIdFor(resolution.root);
        activeRecord = registry.libraries.find((entry2) => entry2.id === id) || null;
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root);
          if (resolution.source === "workbench") activeRecord.suggested = true;
          registry.libraries.push(activeRecord);
        }
        registry.activeId = id;
        if (resolution.source !== "workbench") persistNeeded = true;
        source = resolution.source;
      }
    }
    if (persistNeeded) await persistRegistry().catch(() => {
    });
    if (my !== bindingToken) return;
    if (!activeRecord) {
      activeRoot = null;
      activeSource = null;
      activeError = errorCode || "DATA_ROOT_UNCONFIGURED";
      library = null;
      if (disposed) return;
      bridge._notifyControllerEvent({ type: "library-rebound", libraryId: null, revision: 0, reason: activeError, at: nowIso() });
      return;
    }
    let entry = null;
    try {
      entry = await ensureInstance(activeRecord);
    } catch {
      entry = null;
    }
    if (my !== bindingToken || disposed) return;
    if (!entry) {
      activeRoot = activeRecord.root;
      activeSource = source || "settings";
      activeError = "LIBRARY_UNAVAILABLE";
      library = null;
      return;
    }
    activeRoot = activeRecord.root;
    activeSource = source || "settings";
    activeError = null;
    library = entry.lib;
    bridge._notifyControllerEvent({
      type: "library-rebound",
      libraryId: library.state.libraryId || activeRecord.id,
      revision: Number.isInteger(library.state.revision) ? library.state.revision : 0,
      reason: "bound",
      at: nowIso()
    });
  }
  function rebind() {
    const run = rebindInternal();
    lastRebind = run;
    run.catch(() => {
    }).finally(() => {
      if (lastRebind === run) lastRebind = null;
    });
    return run;
  }
  function publicMeta() {
    const settingsEditable = !rootLocked();
    const base = {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: false,
      root: null,
      rootSource: activeSource || null,
      rootError: activeError || "DATA_ROOT_UNCONFIGURED",
      settingsEditable,
      initialized: false,
      libraryId: null,
      name: null,
      structure: null,
      mode: "readwrite",
      revision: 0,
      docsCount: 0,
      skillsCount: 0,
      projectsCount: 0,
      lastScanAt: null,
      lastScanError: null,
      lastChangeAt: null,
      watcher: "off",
      missingRoot: false,
      readOnly: false,
      lockConflict: null,
      permissionSummary: "\u5C1A\u672A\u914D\u7F6E\u77E5\u8BC6\u5E93\u76EE\u5F55",
      hasLibraryState: false,
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS
    };
    if (!activeRoot) return base;
    if (!library) return { ...base, root: activeRoot };
    return { ...library.meta(), rootSource: activeSource, rootError: null, settingsEditable };
  }
  function trimJobs() {
    while (jobs.size > MAX_BOOTSTRAP_JOBS) {
      let victim = null;
      for (const [key, job] of jobs) {
        if (job.state !== "running") {
          victim = key;
          break;
        }
      }
      if (!victim) victim = jobs.keys().next().value;
      if (victim === void 0) break;
      jobs.delete(victim);
    }
  }
  function publicJob(job) {
    return {
      id: job.id,
      state: job.state,
      stage: job.stage,
      label: job.label,
      processed: job.processed,
      total: job.total,
      logs: job.logs.map((entry) => ({ ...entry })),
      error: job.error ? { ...job.error } : null,
      result: job.result
    };
  }
  function jobLog(job, stage, message, level = "info") {
    job.logs.push({ at: nowIso(), stage, message, level });
    if (job.logs.length > 400) job.logs.splice(0, job.logs.length - 400);
  }
  function jobStage(job, stage, label) {
    job.stage = stage;
    job.label = label;
  }
  async function countIndexableFiles(lib) {
    const collected = { dirs: [], files: [] };
    try {
      await lib.walk(lib.root, "", collected);
    } catch {
      return 0;
    }
    return collected.files.filter((file) => isTextPath(file.rel)).length;
  }
  function isRetryableError(error) {
    if (error instanceof KnowledgeError) return false;
    const code = error?.code;
    if (["EACCES", "EPERM", "ENOENT", "ENOTDIR", "EISDIR", "EEXIST", "EROFS"].includes(code)) return false;
    return true;
  }
  function startBootstrapJob(body) {
    const validation = validateRoot(body.dataRoot, env);
    if (!validation.ok) throw new KnowledgeError(400, validation.code, rootMessage(validation.code));
    const root = validation.root;
    if (rootLocked() && (!activeRoot || !samePath(root, activeRoot))) {
      throw new KnowledgeError(403, "ROOT_LOCKED", "\u5F53\u524D Host \u7684\u6570\u636E\u6839\u7531\u542F\u52A8\u914D\u7F6E\u56FA\u5B9A\uFF0C\u4E0D\u80FD\u66F4\u6539");
    }
    const mode = body.mode === void 0 || body.mode === null || body.mode === "" ? "standard" : body.mode;
    if (mode !== "standard" && mode !== "index") throw new KnowledgeError(400, "INVALID_MODE", "mode \u53EA\u80FD\u662F standard \u6216 index");
    if (body.readOnly !== void 0 && typeof body.readOnly !== "boolean") throw new KnowledgeError(400, "INVALID_INPUT", "readOnly \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
    if (body.includeExamples !== void 0 && typeof body.includeExamples !== "boolean") throw new KnowledgeError(400, "INVALID_INPUT", "includeExamples \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
    const subdirs = normalizeSubdirRequests(body.subdirs);
    const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true;
    const job = {
      id: `job_${randomUUID2()}`,
      state: "running",
      stage: "permission",
      label: "\u68C0\u67E5\u76EE\u5F55\u6743\u9650",
      processed: 0,
      total: 0,
      logs: [],
      error: null,
      result: null,
      _root: root,
      _mode: mode,
      _subdirs: subdirs,
      _includeTemplates: includeTemplates,
      _readOnly: body.readOnly === true,
      _includeExamples: body.includeExamples === true,
      _createdAt: Date.now()
    };
    jobs.set(job.id, job);
    trimJobs();
    void runBootstrapJob(job);
    return job.id;
  }
  async function runBootstrapJob(job) {
    const root = job._root;
    const libraryId = libraryIdFor(root);
    let createdEntry = null;
    let replacedEntry = null;
    let existingEntry = null;
    let lib = null;
    const rollback = async () => {
      if (createdEntry) {
        try {
          createdEntry.lib.dispose();
        } catch {
        }
        if (instances.get(libraryId) === createdEntry) instances.delete(libraryId);
      }
      if (replacedEntry) {
        try {
          const restored = await ensureInstance(replacedEntry.record);
          if (registry && registry.activeId === replacedEntry.record.id) {
            library = restored.lib;
            activeRoot = replacedEntry.record.root;
            activeError = null;
          }
        } catch {
        }
      } else if (existingEntry && !existingEntry.lib.disposed && instances.get(libraryId) === existingEntry) {
        if (registry && registry.activeId === libraryId) {
          library = existingEntry.lib;
          activeRoot = existingEntry.record.root;
          activeError = null;
        }
      }
    };
    try {
      jobStage(job, "permission", "\u68C0\u67E5\u76EE\u5F55\u6743\u9650");
      jobLog(job, "permission", "\u6B63\u5728\u68C0\u67E5\u76EE\u6807\u76EE\u5F55\u6743\u9650");
      const rootStat = await stat3(root).catch(() => null);
      if (rootStat && !rootStat.isDirectory()) throw new KnowledgeError(409, "BOOTSTRAP_CONFLICT", "\u76EE\u6807\u8DEF\u5F84\u5DF2\u5B58\u5728\u4F46\u4E0D\u662F\u6587\u4EF6\u5939");
      const rootExists = Boolean(rootStat);
      if (job._readOnly && !rootExists) throw new KnowledgeError(409, "ROOT_MISSING", "\u53EA\u8BFB\u6A21\u5F0F\u9700\u8981\u5DF2\u5B58\u5728\u7684\u77E5\u8BC6\u5E93\u76EE\u5F55");
      const writable = probeWritableDir(root);
      const effectiveReadOnly = job._readOnly === true || !writable;
      if (!writable && !job._readOnly) jobLog(job, "permission", "\u76EE\u5F55\u4E0D\u53EF\u5199\uFF0C\u5C06\u4EE5\u53EA\u8BFB\u6A21\u5F0F\u5EFA\u7ACB\u5916\u90E8\u7D22\u5F15", "warn");
      else if (job._readOnly) jobLog(job, "permission", "\u6309\u8BF7\u6C42\u4F7F\u7528\u53EA\u8BFB\u6A21\u5F0F", "info");
      else jobLog(job, "permission", "\u76EE\u5F55\u53EF\u8BFB\u5199");
      let examplesEligible = false;
      if (job._includeExamples === true) {
        let rootEmpty = false;
        if (rootExists && rootStat?.isDirectory()) {
          try {
            rootEmpty = (await readdir3(root)).length === 0;
          } catch {
            rootEmpty = false;
          }
        }
        await ensureRegistryLoaded();
        const priorEntry = instances.get(libraryId) || null;
        const priorBlocks = Boolean(
          priorEntry?.lib?.state?.initialized || priorEntry?.lib?.lockConflict || Object.keys(priorEntry?.lib?.state?.projects || {}).length > 0 || Object.keys(priorEntry?.lib?.state?.docs || {}).length > 1
        );
        examplesEligible = job._mode === "standard" && !effectiveReadOnly && !priorBlocks && (!rootExists || rootEmpty);
        if (!examplesEligible) jobLog(job, "permission", "\u672A\u521B\u5EFA\u793A\u4F8B\u5185\u5BB9\uFF1A\u8FD9\u4E0D\u662F\u65B0\u5EFA\u7684\u7A7A\u77E5\u8BC6\u5E93", "warn");
      }
      jobStage(job, "config", "\u51C6\u5907\u77E5\u8BC6\u5E93\u914D\u7F6E");
      jobLog(job, "config", "\u6B63\u5728\u51C6\u5907\u77E5\u8BC6\u5E93\u72B6\u6001\u4E0E\u914D\u7F6E");
      if (!rootExists) {
        try {
          await mkdir5(root, { recursive: true });
        } catch {
          throw new KnowledgeError(403, "PERMISSION_DENIED", "\u65E0\u6CD5\u521B\u5EFA\u77E5\u8BC6\u5E93\u76EE\u5F55");
        }
      }
      await ensureRegistryLoaded();
      const existingRecord = registry.libraries.find((entry2) => entry2.id === libraryId) || null;
      const recordName = existingRecord?.name || basename5(root) || "\u77E5\u8BC6\u5E93";
      const desiredMode = effectiveReadOnly ? "readonly" : "readwrite";
      existingEntry = instances.get(libraryId) || null;
      if (existingEntry && !existingEntry.lib.disposed && samePath(existingEntry.record.root, root) && existingEntry.external === effectiveReadOnly) {
        lib = existingEntry.lib;
      } else {
        if (existingEntry) {
          replacedEntry = existingEntry;
          try {
            existingEntry.lib.dispose();
          } catch {
          }
          instances.delete(libraryId);
        }
        const stateDir = effectiveReadOnly ? join5(settingsDirPath, "library-state", libraryId) : void 0;
        const createdLib = new KnowledgeLibrary(root, env, {
          name: recordName,
          stateDir,
          readonly: effectiveReadOnly,
          onDocsChanged: (event) => bridge._emitFromLibrary(createdLib, event)
        });
        lib = createdLib;
        createdEntry = {
          record: existingRecord ? { ...existingRecord } : makeRecordFor(root, recordName),
          lib: createdLib,
          mode: desiredMode,
          external: effectiveReadOnly,
          root,
          watching: false,
          ready: Promise.resolve()
        };
        instances.set(libraryId, createdEntry);
      }
      indexingIds.add(libraryId);
      let initTry = 0;
      for (; ; ) {
        initTry += 1;
        try {
          await lib.load();
          if (effectiveReadOnly || job._mode === "index") await lib.initIndexOnly();
          else await lib.initLibrary({ includeTemplates: job._includeTemplates, fullSubdirs: job._includeTemplates, subdirs: job._subdirs });
          break;
        } catch (error) {
          if (initTry < 2 && isRetryableError(error)) {
            jobLog(job, "config", `\u521D\u59CB\u5316\u9047\u5230\u4E34\u65F6\u9519\u8BEF\uFF0C\u6B63\u5728\u91CD\u8BD5\uFF08${initTry}/2\uFF09`, "warn");
            await sleep(120);
            continue;
          }
          throw error;
        }
      }
      if (effectiveReadOnly && job._mode === "standard") {
        jobLog(job, "config", "\u53EA\u8BFB\u6A21\u5F0F\u4E0D\u521B\u5EFA 11 \u4E2A\u76EE\u5F55\uFF0C\u5DF2\u6309\u4FDD\u7559\u7ED3\u6784\u65B9\u5F0F\u5EFA\u7ACB\u7D22\u5F15", "warn");
      }
      jobLog(job, "config", `\u77E5\u8BC6\u5E93\u914D\u7F6E\u5DF2\u51C6\u5907\uFF08${effectiveReadOnly ? "\u53EA\u8BFB\u5916\u90E8\u72B6\u6001" : job._mode === "index" ? "\u4FDD\u7559\u76EE\u5F55\u7ED3\u6784" : "\u6807\u51C6 11 \u76EE\u5F55"}\uFF09`);
      jobStage(job, "index", "\u6B63\u5728\u5EFA\u7ACB\u7D22\u5F15");
      jobLog(job, "index", "\u5F00\u59CB\u626B\u63CF\u5E76\u7D22\u5F15\u6587\u6863");
      job.processed = 0;
      job.total = await countIndexableFiles(lib);
      let reconcileTry = 0;
      for (; ; ) {
        reconcileTry += 1;
        try {
          await lib.reconcile("bootstrap-run", (processed, total) => {
            job.processed = processed;
            if (Number.isFinite(total)) job.total = total;
          });
          break;
        } catch (error) {
          if (reconcileTry < 2 && isRetryableError(error)) {
            jobLog(job, "index", `\u7D22\u5F15\u9047\u5230\u4E34\u65F6\u9519\u8BEF\uFF0C\u6B63\u5728\u91CD\u8BD5\uFF08${reconcileTry}/2\uFF09`, "warn");
            await sleep(120);
            continue;
          }
          throw error;
        }
      }
      if (job.processed === 0 && job.total === 0) jobLog(job, "index", "\u76EE\u5F55\u4E2D\u6CA1\u6709\u53EF\u7D22\u5F15\u7684\u6587\u672C\u6587\u4EF6");
      else jobLog(job, "index", `\u5DF2\u5904\u7406 ${job.processed}/${job.total} \u4E2A\u6587\u672C\u6587\u4EF6`);
      if (examplesEligible) {
        jobStage(job, "index", "\u521B\u5EFA\u793A\u4F8B\u9879\u76EE\u548C\u8D44\u6599");
        try {
          const seed = await lib.seedStarterExamples();
          if (seed.reason) jobLog(job, "index", `\u793A\u4F8B\u5185\u5BB9\u672A\u521B\u5EFA\uFF1A${seed.reason}`, "warn");
          for (const warning of seed.warnings || []) {
            jobLog(job, "index", `\u793A\u4F8B\u5185\u5BB9 ${warning.key} \u672A\u521B\u5EFA\uFF1A${warning.message}`, "warn");
          }
          if (Array.isArray(seed.created) && seed.created.length > 0) {
            jobLog(job, "index", `\u5DF2\u521B\u5EFA ${seed.created.length} \u9879\u793A\u4F8B\u5185\u5BB9`);
          }
          await lib.reconcile("bootstrap-examples");
        } catch (error) {
          jobLog(job, "index", `\u793A\u4F8B\u5185\u5BB9\u521B\u5EFA\u5931\u8D25\uFF0C\u5DF2\u5EFA\u77E5\u8BC6\u5E93\u4FDD\u7559\uFF1A${error?.message || "\u672A\u77E5\u9519\u8BEF"}`, "warn");
        }
      }
      jobStage(job, "verify", "\u6821\u9A8C\u7D22\u5F15\u7ED3\u679C");
      jobLog(job, "verify", "\u6B63\u5728\u6821\u9A8C\u7D22\u5F15\u7ED3\u679C");
      await lib.load();
      if (!lib.state.initialized) throw new KnowledgeError(500, "VERIFY_FAILED", "\u77E5\u8BC6\u5E93\u521D\u59CB\u5316\u6821\u9A8C\u5931\u8D25");
      if (!existsSync6(lib.stateFile)) throw new KnowledgeError(500, "VERIFY_FAILED", "\u77E5\u8BC6\u5E93\u72B6\u6001\u6587\u4EF6\u7F3A\u5931");
      const docsCount = Object.keys(lib.state.docs || {}).length;
      jobLog(job, "verify", `\u5DF2\u7D22\u5F15 ${docsCount} \u4E2A\u6587\u4EF6\uFF0C\u4FEE\u8BA2 ${lib.state.revision || 0}`);
      if (disposed) throw new KnowledgeError(503, "LIBRARY_DISPOSED", "\u77E5\u8BC6\u5E93\u670D\u52A1\u5DF2\u505C\u7528");
      const record = existingRecord || makeRecordFor(root, recordName);
      record.root = root;
      record.name = record.name || recordName;
      record.mode = desiredMode;
      record.structure = lib.state.structure === "custom" ? "custom" : "standard";
      if (record.suggested) delete record.suggested;
      if (!existingRecord) registry.libraries.push(record);
      registry.activeId = record.id;
      if (!rootLocked()) {
        try {
          await mkdir5(dirname7(settingsFile), { recursive: true });
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: root }, null, 2)}
`);
        } catch {
          throw new KnowledgeError(500, "SETTINGS_WRITE_FAILED", rootMessage("SETTINGS_WRITE_FAILED"));
        }
      }
      await persistRegistry();
      let entry = instances.get(record.id);
      if (!entry) {
        entry = { record: { ...record }, lib, mode: desiredMode, external: effectiveReadOnly, root, watching: false, ready: Promise.resolve() };
        instances.set(record.id, entry);
      } else {
        entry.record = { ...record };
        entry.mode = desiredMode;
        entry.external = effectiveReadOnly;
        entry.root = root;
      }
      lib.name = record.name;
      library = lib;
      activeRoot = root;
      activeSource = computeSource(root);
      activeError = null;
      if (watchEnabled && !entry.watching) {
        entry.watching = true;
        try {
          lib.startWatching();
        } catch {
        }
      }
      bridge._notifyControllerEvent({
        type: "library-rebound",
        libraryId: lib.state.libraryId || record.id,
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        reason: "bootstrap",
        at: nowIso()
      });
      job.processed = job.total;
      job.state = "done";
      job.stage = "done";
      job.label = "\u5B8C\u6210";
      job.result = publicMeta();
    } catch (error) {
      try {
        await rollback();
      } catch {
      }
      job.state = "error";
      job.stage = "error";
      job.label = "\u5931\u8D25";
      let code = "BOOTSTRAP_FAILED";
      let message = "\u77E5\u8BC6\u5E93\u521D\u59CB\u5316\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5";
      let action = "retry";
      if (error instanceof KnowledgeError) {
        code = error.code;
        message = error.message;
        action = error.status === 403 ? "chooseDirectory" : "none";
      } else if (error?.code === "EACCES" || error?.code === "EPERM") {
        code = "PERMISSION_DENIED";
        message = "\u6CA1\u6709\u6743\u9650\u8BBF\u95EE\u76EE\u6807\u76EE\u5F55";
        action = "chooseDirectory";
      } else if (error?.code === "ENOSPC") {
        code = "NO_SPACE";
        message = "\u78C1\u76D8\u7A7A\u95F4\u4E0D\u8DB3";
        action = "retry";
      }
      job.error = { code, message, action };
      jobLog(job, "error", `${code}: ${message}`, "error");
    } finally {
      indexingIds.delete(libraryId);
    }
  }
  async function handler(request, response, peer) {
    try {
      const gate = await authorizePeer({ admit, peer, request });
      if (!gate.ok) {
        sendError(response, gate.status, gate.code, gate.message);
        return;
      }
      if (lastRebind) await lastRebind.catch(() => {
      });
      const url = new URL(request.url ?? "/", "http://dsh.invalid");
      const pathname = url.pathname;
      let sub = parseApiPath(pathname);
      if (sub === null) {
        sendError(response, 404, "NOT_FOUND", "\u63A5\u53E3\u4E0D\u5B58\u5728");
        return;
      }
      const method = String(request.method ?? "GET").toUpperCase();
      let body = {};
      if (method !== "GET" && method !== "HEAD") {
        const parsed = await readJsonRequestBody(request);
        if (!parsed.ok) {
          sendError(response, parsed.status, parsed.code, parsed.message);
          return;
        }
        body = parsed.body;
      }
      if (sub === "" || sub === "/") sub = "meta";
      if (sub === "meta" && method === "GET") {
        sendJson(response, 200, publicMeta());
        return;
      }
      if (sub === "config" && method === "POST") {
        if (rootLocked()) {
          sendError(response, 403, "ROOT_LOCKED", "\u5F53\u524D Host \u7684\u6570\u636E\u6839\u7531\u542F\u52A8\u914D\u7F6E\u56FA\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u4E2D\u66F4\u6539");
          return;
        }
        const validation = validateRoot(body.dataRoot, env);
        if (!validation.ok) {
          sendError(response, 400, validation.code, rootMessage(validation.code));
          return;
        }
        await ensureRegistryLoaded();
        const record = ensureRecordForRoot(registry, validation.root, { mode: "readwrite" });
        registry.activeId = record.id;
        try {
          await mkdir5(settingsDir(env), { recursive: true });
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}
`);
        } catch {
          sendError(response, 500, "SETTINGS_WRITE_FAILED", rootMessage("SETTINGS_WRITE_FAILED"));
          return;
        }
        await persistRegistry().catch(() => {
        });
        await rebind();
        sendJson(response, 200, publicMeta());
        return;
      }
      if (sub === "bootstrap/inspect" && method === "POST") {
        let candidate;
        if (body.dataRoot !== void 0 && body.dataRoot !== null && body.dataRoot !== "") candidate = validateRoot(body.dataRoot, env);
        else if (activeRoot) candidate = validateRoot(activeRoot, env);
        else candidate = { ok: false, code: activeError || "DATA_ROOT_UNCONFIGURED" };
        if (!candidate.ok) {
          sendError(response, 400, candidate.code || "DATA_ROOT_UNCONFIGURED", rootMessage(candidate.code));
          return;
        }
        const analysis = await inspectDirectory(candidate.root, env, { knownLockInstanceIds: knownLockInstanceIds() });
        sendJson(response, 200, analysis);
        return;
      }
      if (sub === "bootstrap/preview" && method === "POST") {
        let candidate;
        if (body.dataRoot !== void 0 && body.dataRoot !== null && body.dataRoot !== "") candidate = validateRoot(body.dataRoot, env);
        else if (activeRoot) candidate = validateRoot(activeRoot, env);
        else candidate = { ok: false, code: activeError || "DATA_ROOT_UNCONFIGURED" };
        if (!candidate.ok) {
          sendError(response, 400, candidate.code || "DATA_ROOT_UNCONFIGURED", rootMessage(candidate.code));
          return;
        }
        const root = candidate.root;
        const analysis = await inspectDirectory(root, env, { knownLockInstanceIds: knownLockInstanceIds() });
        let rootExists = false;
        let rootIsDir = false;
        let rootConflict = false;
        try {
          const st = await stat3(root);
          rootExists = true;
          if (st.isDirectory()) rootIsDir = true;
          else rootConflict = true;
        } catch {
        }
        const dirs = [];
        for (const dir of TOP_DIRS) {
          let status = "missing";
          if (rootExists) {
            if (!rootIsDir) status = "conflict";
            else {
              try {
                const st = await lstat4(join5(root, dir.name));
                if (st.isSymbolicLink() || !st.isDirectory()) status = "conflict";
                else status = "existing";
              } catch {
                status = "missing";
              }
            }
          }
          dirs.push({ name: dir.name, desc: dir.desc, status, children: [...dir.children] });
        }
        sendJson(response, 200, { ...analysis, root, rootExists, rootIsDir, rootConflict, dirs, template: TOP_DIRS });
        return;
      }
      if (sub === "bootstrap/run" && method === "POST") {
        const jobId = startBootstrapJob(body);
        sendJson(response, 200, { jobId });
        return;
      }
      if (sub === "bootstrap/job" && method === "GET") {
        const id = url.searchParams.get("id");
        const job = id ? jobs.get(id) : null;
        if (!job) {
          sendError(response, 404, "JOB_NOT_FOUND", "\u521D\u59CB\u5316\u4EFB\u52A1\u4E0D\u5B58\u5728\u6216\u5DF2\u8FC7\u671F");
          return;
        }
        sendJson(response, 200, publicJob(job));
        return;
      }
      if (sub === "library/copy-import" && method === "POST") {
        const result = await copyImportDirectory(body.source, body.target);
        sendJson(response, 200, result);
        return;
      }
      if (sub === "libraries" && method === "GET") {
        await ensureRegistryLoaded();
        const libraries = await listLibrariesInternal();
        sendJson(response, 200, { activeId: registry.activeId || null, libraries });
        return;
      }
      if (sub === "libraries/activate" && method === "POST") {
        await ensureRegistryLoaded();
        const id = typeof body.id === "string" ? body.id.trim() : "";
        if (!id) {
          sendError(response, 400, "INVALID_INPUT", "\u7F3A\u5C11\u77E5\u8BC6\u5E93 id");
          return;
        }
        const record = registry.libraries.find((entry2) => entry2.id === id);
        if (!record) {
          sendError(response, 404, "LIBRARY_NOT_FOUND", "\u77E5\u8BC6\u5E93\u4E0D\u5B58\u5728");
          return;
        }
        if (rootLocked() && (!activeRoot || !samePath(record.root, activeRoot))) {
          sendError(response, 403, "ROOT_LOCKED", "\u5F53\u524D Host \u7684\u6570\u636E\u6839\u7531\u542F\u52A8\u914D\u7F6E\u56FA\u5B9A\uFF0C\u4E0D\u80FD\u5207\u6362\u77E5\u8BC6\u5E93");
          return;
        }
        const entry = await ensureInstance(record);
        registry.activeId = id;
        if (!rootLocked()) {
          try {
            await mkdir5(dirname7(settingsFile), { recursive: true });
            await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: record.root }, null, 2)}
`);
          } catch {
            sendError(response, 500, "SETTINGS_WRITE_FAILED", rootMessage("SETTINGS_WRITE_FAILED"));
            return;
          }
        }
        await persistRegistry();
        library = entry.lib;
        activeRoot = record.root;
        activeSource = computeSource(record.root);
        activeError = null;
        bridge._notifyControllerEvent({
          type: "library-rebound",
          libraryId: entry.lib.state.libraryId || record.id,
          revision: Number.isInteger(entry.lib.state.revision) ? entry.lib.state.revision : 0,
          reason: "activate",
          at: nowIso()
        });
        sendJson(response, 200, publicMeta());
        return;
      }
      if (sub === "libraries/rename" && method === "POST") {
        await ensureRegistryLoaded();
        const id = typeof body.id === "string" ? body.id.trim() : "";
        const record = id ? registry.libraries.find((entry2) => entry2.id === id) : null;
        if (!record) {
          sendError(response, 404, "LIBRARY_NOT_FOUND", "\u77E5\u8BC6\u5E93\u4E0D\u5B58\u5728");
          return;
        }
        const newName = typeof body.name === "string" ? body.name.trim() : "";
        if (!newName || newName.length > 120 || /[\x00-\x1f\x7f]/.test(newName)) {
          sendError(response, 400, "INVALID_NAME", "\u77E5\u8BC6\u5E93\u540D\u79F0\u65E0\u6548");
          return;
        }
        record.name = newName;
        const entry = instances.get(id);
        if (entry?.lib) entry.lib.name = newName;
        await persistRegistry();
        sendJson(response, 200, { ok: true });
        return;
      }
      if (sub === "libraries/remove" && method === "POST") {
        await ensureRegistryLoaded();
        const id = typeof body.id === "string" ? body.id.trim() : "";
        const index = id ? registry.libraries.findIndex((entry2) => entry2.id === id) : -1;
        if (index < 0) {
          sendError(response, 404, "LIBRARY_NOT_FOUND", "\u77E5\u8BC6\u5E93\u4E0D\u5B58\u5728");
          return;
        }
        const record = registry.libraries[index];
        if (rootLocked() && activeRoot && samePath(record.root, activeRoot)) {
          sendError(response, 403, "ROOT_LOCKED", "\u5F53\u524D Host \u7684\u6570\u636E\u6839\u7531\u542F\u52A8\u914D\u7F6E\u56FA\u5B9A\uFF0C\u4E0D\u80FD\u79FB\u9664");
          return;
        }
        registry.libraries.splice(index, 1);
        for (const [sessionId, selection] of Object.entries(registry.sessions)) {
          if (selection && selection.libraryId === id) delete registry.sessions[sessionId];
        }
        const wasActive = registry.activeId === id;
        const entry = instances.get(id);
        if (entry) {
          try {
            entry.lib.dispose();
          } catch {
          }
          instances.delete(id);
        }
        if (wasActive) {
          let next = registry.libraries.find((candidate) => instances.get(candidate.id)?.lib?.state?.initialized) || registry.libraries[0] || null;
          if (next) {
            let nextEntry = null;
            try {
              nextEntry = await ensureInstance(next);
            } catch {
              nextEntry = null;
            }
            if (nextEntry) {
              registry.activeId = next.id;
              library = nextEntry.lib;
              activeRoot = next.root;
              activeSource = computeSource(next.root);
              activeError = null;
              if (!rootLocked()) {
                try {
                  await mkdir5(dirname7(settingsFile), { recursive: true });
                  await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: next.root }, null, 2)}
`);
                } catch {
                }
              }
              bridge._notifyControllerEvent({
                type: "library-rebound",
                libraryId: nextEntry.lib.state.libraryId || next.id,
                revision: Number.isInteger(nextEntry.lib.state.revision) ? nextEntry.lib.state.revision : 0,
                reason: "remove",
                at: nowIso()
              });
            }
          } else {
            registry.activeId = null;
            library = null;
            activeRoot = null;
            activeSource = null;
            activeError = "DATA_ROOT_UNCONFIGURED";
            bridge._notifyControllerEvent({ type: "library-rebound", libraryId: null, revision: 0, reason: "remove", at: nowIso() });
          }
        }
        await persistRegistry();
        sendJson(response, 200, { ok: true });
        return;
      }
      if (sub === "session/selection/get" && method === "POST") {
        const sessionId = normalizeSessionIdValue(body.sessionId);
        sendJson(response, 200, await selectionView(sessionId));
        return;
      }
      if (sub === "session/selection/set" && method === "POST") {
        const sessionId = normalizeSessionIdValue(body.sessionId);
        await loadAllInstances();
        const current = getSelectionSync(sessionId);
        let enabled = current.enabled;
        if (own(body, "enabled") && body.enabled !== void 0) {
          if (typeof body.enabled !== "boolean") {
            sendError(response, 400, "INVALID_INPUT", "enabled \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
            return;
          }
          enabled = body.enabled;
        }
        let libraryId = current.libraryId;
        if (own(body, "libraryId") && body.libraryId !== void 0) {
          if (body.libraryId === null) libraryId = null;
          else if (typeof body.libraryId !== "string" || !body.libraryId.trim()) {
            sendError(response, 400, "INVALID_INPUT", "libraryId \u65E0\u6548");
            return;
          } else {
            const id = body.libraryId.trim();
            const record = registry.libraries.find((entry2) => entry2.id === id);
            if (!record) {
              sendError(response, 404, "LIBRARY_NOT_FOUND", "\u77E5\u8BC6\u5E93\u4E0D\u5B58\u5728");
              return;
            }
            const entry = await ensureInstance(record);
            if (!entry.lib.state.initialized) {
              sendError(response, 409, "LIBRARY_NOT_INITIALIZED", "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316");
              return;
            }
            libraryId = id;
          }
        }
        registry.sessions[sessionId] = { libraryId: libraryId ?? null, enabled };
        if (!await persistRegistry()) {
          sendError(response, 500, "SETTINGS_WRITE_FAILED", rootMessage("SETTINGS_WRITE_FAILED"));
          return;
        }
        sendJson(response, 200, await selectionView(sessionId));
        return;
      }
      if (sub === "session/sources" && method === "POST") {
        const sessionId = normalizeSessionIdValue(body.sessionId);
        const turn = isPlainObject(body.turn) && own(body.turn, "turn") ? body.turn.turn : body.turn;
        if (!(typeof turn === "number" && Number.isFinite(turn)) && !(typeof turn === "string" && turn.trim())) {
          sendError(response, 400, "INVALID_TURN", "turn \u65E0\u6548");
          return;
        }
        sendJson(response, 200, bridge.getTurnSources(sessionId, turn));
        return;
      }
      if (sub === "session/binding/get" && method === "POST") {
        const sessionId = normalizeSessionIdValue(body.sessionId);
        const { selection, record, lib } = await resolveSessionLibrary(sessionId);
        if (!lib) {
          sendError(response, 503, activeError || "DATA_ROOT_UNCONFIGURED", rootMessage(activeError || "DATA_ROOT_UNCONFIGURED"));
          return;
        }
        const result = await lib.getBinding(sessionId);
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null
        });
        return;
      }
      if (sub === "session/binding/set" && method === "POST") {
        const sessionId = normalizeSessionIdValue(body.sessionId);
        const { selection, record, lib } = await resolveSessionLibrary(sessionId);
        if (!lib) {
          sendError(response, 503, activeError || "DATA_ROOT_UNCONFIGURED", rootMessage(activeError || "DATA_ROOT_UNCONFIGURED"));
          return;
        }
        const result = await lib.setBinding(body);
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null
        });
        return;
      }
      if (sub === "bootstrap/confirm" && method === "POST") {
        normalizeSubdirRequests(body.subdirs);
        const locked = rootLocked();
        if (body.dataRoot !== void 0 && body.dataRoot !== null && body.dataRoot !== "") {
          const validation = validateRoot(body.dataRoot, env);
          if (!validation.ok) {
            sendError(response, 400, validation.code, rootMessage(validation.code));
            return;
          }
          if (locked) {
            if (!activeRoot || !samePath(validation.root, activeRoot)) {
              sendError(response, 403, "ROOT_LOCKED", "\u5F53\u524D Host \u7684\u6570\u636E\u6839\u7531\u542F\u52A8\u914D\u7F6E\u56FA\u5B9A\uFF0C\u4E0D\u80FD\u66F4\u6539");
              return;
            }
          } else if (!activeRoot || !samePath(validation.root, activeRoot)) {
            await ensureRegistryLoaded();
            const record = ensureRecordForRoot(registry, validation.root, { mode: "readwrite" });
            registry.activeId = record.id;
            try {
              await mkdir5(settingsDir(env), { recursive: true });
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}
`);
            } catch {
              sendError(response, 500, "SETTINGS_WRITE_FAILED", rootMessage("SETTINGS_WRITE_FAILED"));
              return;
            }
            await persistRegistry().catch(() => {
            });
            await rebind();
          }
        }
        if (!library) {
          sendError(response, 503, activeError || "DATA_ROOT_UNCONFIGURED", rootMessage(activeError || "DATA_ROOT_UNCONFIGURED"));
          return;
        }
        const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true;
        const result = await library.initLibrary({ includeTemplates, fullSubdirs: body.fullSubdirs === true, subdirs: body.subdirs });
        await library.reconcile("bootstrap");
        if (watchEnabled) {
          const entry = [...instances.values()].find((item) => item.lib === library);
          if (entry) entry.watching = true;
          library.startWatching();
        }
        await ensureRegistryLoaded();
        const activeRecord = registry.libraries.find((entry) => entry.id === registry.activeId);
        if (activeRecord) {
          activeRecord.mode = library.forcedReadOnly ? "readonly" : "readwrite";
          activeRecord.structure = library.state.structure === "custom" ? "custom" : "standard";
          activeRecord.name = activeRecord.name || library.name;
          if (!rootLocked() && activeSource === "workbench") {
            try {
              await mkdir5(dirname7(settingsFile), { recursive: true });
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: activeRecord.root }, null, 2)}
`);
              activeSource = "settings";
            } catch {
            }
          }
          await persistRegistry().catch(() => {
          });
        }
        sendJson(response, 200, { ...result, ...publicMeta(), revision: library.state.revision });
        return;
      }
      if (sub === "changes" && method === "GET") {
        const { since, wait, all } = parseChangesQuery(url.searchParams);
        if (!library) {
          sendJson(response, 200, unconfiguredChanges(since, all));
          return;
        }
        let snapshot = library.changesSnapshot(since, { all });
        if (!all && wait > 0 && snapshot.revision === since && !snapshot.reset) {
          const controller = new AbortController();
          const onClose = () => {
            if (!response.writableEnded) controller.abort();
          };
          response.on("close", onClose);
          request.on("aborted", onClose);
          await library.waitForRevisionChange(since, wait, (cb) => {
            if (controller.signal.aborted) {
              cb();
              return () => {
              };
            }
            controller.signal.addEventListener("abort", cb, { once: true });
            return () => controller.signal.removeEventListener("abort", cb);
          });
          response.removeListener("close", onClose);
          request.removeListener("aborted", onClose);
          if (controller.signal.aborted || response.destroyed) return;
          snapshot = library.changesSnapshot(since, { all });
        }
        sendJson(response, 200, snapshot);
        return;
      }
      const activeLibrary = library;
      if (!activeLibrary) {
        sendError(response, 503, activeError || "DATA_ROOT_UNCONFIGURED", rootMessage(activeError || "DATA_ROOT_UNCONFIGURED"));
        return;
      }
      await libraryRoute({ method, sub, body, url, request, response, library: activeLibrary });
      return;
    } catch (error) {
      sendRouteError(response, error);
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    bindingToken += 1;
    const previous = library;
    library = null;
    const previousLibraryId = previous?.state?.libraryId ?? null;
    const previousRevision = Number.isInteger(previous?.state?.revision) ? previous.state.revision : 0;
    for (const entry of [...instances.values()]) {
      try {
        entry.lib?.dispose();
      } catch {
      }
    }
    instances.clear();
    bridge._notifyControllerEvent({
      type: "library-disposed",
      libraryId: previousLibraryId,
      revision: previousRevision,
      reason: "disposed",
      at: nowIso()
    });
    bridge._clearListeners();
  }
  return {
    handler,
    rebind,
    publicMeta,
    dispose,
    get library() {
      return library;
    },
    get service() {
      return bridge;
    },
    get bridge() {
      return bridge;
    },
    get settingsFile() {
      return settingsFile;
    },
    get registryFile() {
      return registryFile;
    }
  };
}

// src/host.js
async function serveRawImage({ library, rel, request, response }) {
  const target = await library.resolveSafe(rel);
  const ext = pathExt(target.rel);
  const mime = IMAGE_MIME.get(ext);
  if (!mime) throw new KnowledgeError(415, "UNSUPPORTED_MEDIA_TYPE", "\u4EC5\u652F\u6301\u8BFB\u53D6\u56FE\u7247\u6587\u4EF6");
  let info;
  try {
    info = await stat4(target.abs);
  } catch {
    throw new KnowledgeError(404, "ASSET_NOT_FOUND", "\u56FE\u7247\u4E0D\u5B58\u5728");
  }
  if (!info.isFile()) throw new KnowledgeError(404, "ASSET_NOT_FOUND", "\u56FE\u7247\u4E0D\u5B58\u5728");
  if (info.size > MAX_IMAGE_BYTES) throw new KnowledgeError(413, "OVERSIZED_ASSET", "\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650");
  const buf = await readFile6(target.abs);
  if (buf.length > MAX_IMAGE_BYTES) throw new KnowledgeError(413, "OVERSIZED_ASSET", "\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650");
  if (!looksLikeImage(ext, buf)) throw new KnowledgeError(415, "UNSUPPORTED_MEDIA_TYPE", "\u6587\u4EF6\u5185\u5BB9\u4E0D\u662F\u53D7\u652F\u6301\u7684\u56FE\u7247");
  const etag = `"${sha256(buf)}"`;
  const headers = {
    "content-type": mime,
    "cache-control": "private, max-age=0, must-revalidate",
    "x-content-type-options": "nosniff",
    etag
  };
  if (mime === "image/svg+xml") {
    headers["content-security-policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
  }
  if (request.headers["if-none-match"] === etag) {
    response.writeHead(304, headers);
    response.end();
    return;
  }
  response.writeHead(200, { ...headers, "content-length": String(buf.length) });
  response.end(buf);
}
async function dispatchLibraryRoute(context) {
  const { method, sub } = context;
  switch (`${method} ${sub}`) {
    case "GET raw":
      await serveRawImage({
        library: context.library,
        rel: context.url.searchParams.get("rel"),
        request: context.request,
        response: context.response
      });
      return;
    default:
      await handleLibraryRoute(context);
  }
}
function createKnowledgeServer(options = {}) {
  const ownerPeer = { principal: { kind: "owner" }, signal: new AbortController().signal };
  const config = options.config ?? (options.dataRoot ? { dataRoot: options.dataRoot } : {});
  const env = options.env ?? process.env;
  const admit = typeof options.admission === "function" ? options.admission : () => ({ peer: ownerPeer });
  const controller = createKnowledgeController({
    config,
    env,
    admit,
    settingsFile: options.settingsFile ?? null,
    watchEnabled: options.watch !== false,
    libraryRoute: dispatchLibraryRoute
  });
  const ready = controller.rebind();
  return {
    handler: controller.handler,
    get library() {
      return controller.library;
    },
    get service() {
      return controller.bridge;
    },
    get bridge() {
      return controller.bridge;
    },
    get meta() {
      return controller.publicMeta();
    },
    rebind: controller.rebind,
    ready,
    close: () => controller.dispose(),
    dispose: () => controller.dispose()
  };
}
function apply(ctx, config = {}) {
  const controller = createKnowledgeController({
    config,
    env: process.env,
    admit: (request) => ctx.connection.admit(request),
    libraryRoute: dispatchLibraryRoute
  });
  if (typeof ctx.provide === "function") {
    ctx.provide(BRIDGE_SERVICE, controller.bridge);
  }
  ctx.effect(
    () => ctx.webServer.register({
      kind: "prefix",
      path: API_PREFIX,
      auth: "required",
      handler: controller.handler
    }),
    "workbench-knowledge: authenticated API routes"
  );
  ctx.effect(() => () => {
    try {
      controller.dispose();
    } catch {
    }
  }, "workbench-knowledge: release lock, watchers and waiters");
  void controller.rebind();
  return controller;
}
export {
  API_PREFIX,
  ARCHIVE_DIR,
  BRIDGE_CONTRACT_VERSION,
  BRIDGE_DEFAULT_LIMIT,
  BRIDGE_MAX_COLLECTION_CONTENT,
  BRIDGE_MAX_COLLECTION_SOURCES,
  BRIDGE_MAX_COLLECTION_TITLE,
  BRIDGE_MAX_LIMIT,
  BRIDGE_MAX_QUERY_CHARS,
  BRIDGE_MAX_SESSION_ID,
  BRIDGE_MAX_TURN_KEY,
  BRIDGE_SERVICE,
  DATA_ROOT_ENV,
  FALLBACK_WORKBENCH_DATA_ENV,
  KNOWLEDGE_BRIDGE_SERVICE,
  KNOWLEDGE_BRIDGE_VERSION,
  KNOWLEDGE_COLLECTION_DEDUPE_PREFIX,
  KNOWLEDGE_COLLECTION_DIR,
  KNOWLEDGE_DOC_ID_PREFIX,
  KNOWLEDGE_INBOX_PREFIX,
  KnowledgeLibrary,
  LIBRARY_DIRNAME,
  LOCK_FILE,
  Library,
  MAX_CHANGES,
  MAX_DRAFTS,
  META_DIR,
  PLUGIN_ID,
  PLUGIN_VERSION,
  PROJECT_SUBDIRS,
  SETTINGS_DIR_ENV,
  SKILLS_DIR,
  STATE_FILE,
  TOP_DIRS,
  WORKBENCH_DATA_ENV,
  apply,
  createKnowledgeBridge,
  createKnowledgeServer,
  inject,
  isWithin,
  name,
  parseFrontmatter,
  resolveConfiguredRoot,
  safeName,
  safeRel,
  settingsDir,
  validateRoot
};

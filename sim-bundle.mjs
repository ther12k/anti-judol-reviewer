// @bun
// node_modules/elysia/dist/constants.mjs
function mapBack(map) {
  const keys = Object.keys(map);
  const result = {};
  for (let i = 0;i < keys.length; i++)
    result[map[keys[i]]] = keys[i];
  return result;
}
var StatusMap = {
  Continue: 100,
  "Switching Protocols": 101,
  Processing: 102,
  "Early Hints": 103,
  OK: 200,
  Created: 201,
  Accepted: 202,
  "Non-Authoritative Information": 203,
  "No Content": 204,
  "Reset Content": 205,
  "Partial Content": 206,
  "Multi-Status": 207,
  "Already Reported": 208,
  "Multiple Choices": 300,
  "Moved Permanently": 301,
  Found: 302,
  "See Other": 303,
  "Not Modified": 304,
  "Temporary Redirect": 307,
  "Permanent Redirect": 308,
  "Bad Request": 400,
  Unauthorized: 401,
  "Payment Required": 402,
  Forbidden: 403,
  "Not Found": 404,
  "Method Not Allowed": 405,
  "Not Acceptable": 406,
  "Proxy Authentication Required": 407,
  "Request Timeout": 408,
  Conflict: 409,
  Gone: 410,
  "Length Required": 411,
  "Precondition Failed": 412,
  "Payload Too Large": 413,
  "URI Too Long": 414,
  "Unsupported Media Type": 415,
  "Range Not Satisfiable": 416,
  "Expectation Failed": 417,
  "I'm a teapot": 418,
  "Enhance Your Calm": 420,
  "Misdirected Request": 421,
  "Unprocessable Content": 422,
  Locked: 423,
  "Failed Dependency": 424,
  "Too Early": 425,
  "Upgrade Required": 426,
  "Precondition Required": 428,
  "Too Many Requests": 429,
  "Request Header Fields Too Large": 431,
  "Unavailable For Legal Reasons": 451,
  "Internal Server Error": 500,
  "Not Implemented": 501,
  "Bad Gateway": 502,
  "Service Unavailable": 503,
  "Gateway Timeout": 504,
  "HTTP Version Not Supported": 505,
  "Variant Also Negotiates": 506,
  "Insufficient Storage": 507,
  "Loop Detected": 508,
  "Not Extended": 510,
  "Network Authentication Required": 511
};
var traceEventIndex = {
  request: 0,
  parse: 1,
  transform: 2,
  beforeHandle: 3,
  handle: 4,
  afterHandle: 5,
  mapResponse: 6,
  afterResponse: 7,
  error: 8
};
var StatusMapBack = mapBack(StatusMap);
var dangerousKeys = new Set([
  "__proto__",
  "constructor",
  "prototype"
]);
var isDynamicRegex = /[:*]/;
var needEncodeRegex = /[^A-Za-z0-9\-_.!~*'();,/?:@&=+$#]/;
var PROBLEM_JSON = "application/problem+json";

// node_modules/elysia/dist/universal/constants.mjs
var isBun = typeof Bun !== "undefined";
var isFastly = typeof fastly !== "undefined";
var isCloudflareWorker = (() => {
  try {
    if (typeof caches !== "undefined" && typeof caches.default !== "undefined")
      return true;
    if (typeof WebSocketPair !== "undefined")
      return true;
  } catch {
    return false;
  }
  return false;
})();
var hasHeaderShorthand = isBun ? "toJSON" in new Headers : false;

// node_modules/elysia/dist/universal/file.mjs
var text = "text/";
var application = "application/";
var image = "image/";
var msft365 = "application/vnd.openxmlformats-officedocument.";
var mime = {
  html: `${text}html`,
  htm: `${text}html`,
  css: `${text}css`,
  js: `${application}javascript`,
  ts: `${application}typescript`,
  json: `${application}json`,
  xml: `${application}xml`,
  jpg: `${image}jpeg`,
  jpeg: `${image}jpeg`,
  png: `${image}png`,
  gif: `${image}gif`,
  webp: `${image}webp`,
  avif: `${image}avif`,
  svg: `${image}svg+xml`,
  ico: `${image}x-icon`,
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/x-wav",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  pdf: `${application}pdf`,
  txt: `${text}plain`,
  csv: `${text}csv`,
  zip: `${application}zip`,
  doc: `${application}msword`,
  docx: `${msft365}wordprocessingml.document`,
  xls: `${application}vnd.ms-excel`,
  xlsx: `${msft365}spreadsheetml.sheet`,
  ppt: `${application}vnd.ms-powerpoint`,
  pptx: `${msft365}presentationml.presentation`
};
var createReadStream;
var stat;
var readFile;
function warnMissing() {
  console.warn(/* @__PURE__ */ new Error("[Elysia] `file` require `fs` which is not available in this environment"));
}
var ElysiaFile = class {
  #value;
  constructor(path) {
    this.path = path;
    if (isBun)
      this.#value = Bun.file(path);
    else if (!createReadStream || !stat) {
      if (typeof window !== "undefined") {
        console.warn("Browser environment does not support file");
        return;
      }
      if (typeof process === "undefined" || typeof process.getBuiltinModule !== "function") {
        warnMissing();
        return;
      }
      const fs = process.getBuiltinModule("fs");
      if (!fs || typeof fs.createReadStream !== "function" || typeof fs.promises?.stat !== "function") {
        warnMissing();
        return;
      }
      createReadStream = fs.createReadStream;
      stat = fs.promises.stat;
      readFile = fs.promises.readFile;
    }
  }
  static isElysiaFile(value) {
    return typeof value === "object" && value !== null && #value in value;
  }
  get stats() {
    if (isBun || !stat)
      return;
    const value = stat(this.path);
    value.catch(() => {});
    return value;
  }
  get value() {
    if (isBun)
      return this.#value;
    const stream = createReadStream?.(this.path);
    stream?.on?.("error", () => {});
    return stream;
  }
  async read() {
    return new File([await readFile(this.path)], this.path.split(/[\\/]/).pop(), { type: this.type });
  }
  slice(start, end) {
    if (isBun)
      return this.#value?.slice(start, end);
    const stream = createReadStream?.(this.path, {
      start,
      end: end - 1
    });
    stream?.on?.("error", () => {});
    return stream;
  }
  get type() {
    const index = this.path.lastIndexOf(".");
    return mime[index === -1 ? "" : this.path.slice(index + 1).toLowerCase()] || "application/octet-stream";
  }
};
Object.defineProperty(ElysiaFile, "name", { value: "ElysiaFile" });

// node_modules/elysia/dist/utils.mjs
var nullObject = () => Object.create(null);
var EmptyObject = /* @__PURE__ */ (() => {
  function EmptyObject() {}
  EmptyObject.prototype = Object.freeze(Object.create(null));
  return Object.freeze(EmptyObject);
})();
var mapDeriveEntry = (fn) => [fn, "mapDerive"];
var deriveEntryFn = (entry) => Array.isArray(entry) ? entry[0] : entry;
var isMapDeriveEntry = (entry) => Array.isArray(entry) && entry[1] === "mapDerive";
var isPlainDeriveEntry = (entry) => Array.isArray(entry) && entry[1] === "beforeHandle";
function occurrenceDeriveEntries(hooks, at) {
  const derived = /* @__PURE__ */ new Set;
  const entries = [];
  for (let i = hooks.length;i--; ) {
    const entry = at[i];
    if (entry !== undefined) {
      entries.push(entry);
      derived.add(hooks[i]);
    } else if (derived.has(hooks[i]))
      entries.push([hooks[i], "beforeHandle"]);
  }
  return entries.reverse();
}
var deriveQueues = (entries) => entries && Map.groupBy(entries, deriveEntryFn);
function isEmpty(obj) {
  for (const _ in obj)
    return false;
  return true;
}
var isNotEmpty = (obj) => obj && !isEmpty(obj);
var FNV_OFFSET_BASIS = 2166136261;
var FNV_PRIME = 16777619;
function evictOldestHalf(cache) {
  const keep = [...cache].slice(cache.size >> 1);
  cache.clear();
  for (const entry of keep)
    cache.set(entry[0], entry[1]);
}
function fnv1a(str, hash = FNV_OFFSET_BASIS) {
  const len = str.length;
  for (let i = 0;i < len; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}
function pluginHash(str) {
  let mix = 2654435769;
  const len = str.length;
  for (let i = 0;i < len; i++) {
    mix = Math.imul(mix ^ str.charCodeAt(i), 1540483477);
    mix ^= mix >>> 15;
  }
  return (mix >>> 16) * 4294967296 + fnv1a(str);
}
var compositionKeys = Object.freeze([
  "allOf",
  "anyOf",
  "oneOf",
  "~cookieFrom"
]);
function refTargets(roots, models = {}) {
  const targets = nullObject();
  const add = (name, schema) => (targets[name] ??= /* @__PURE__ */ new Set).add(schema);
  const wild = [];
  const base = "https://x/";
  const tail = (id, raw) => (raw || !URL.canParse(id, base) ? id.split(/[?#]/)[0] : new URL(id, base).pathname).split(/[/:]/).pop();
  const plain = (key) => key && new URL(key, base).pathname === "/" + key;
  const seen = /* @__PURE__ */ new Set;
  const index = (node) => {
    if (!node || typeof node !== "object" || seen.has(node))
      return;
    seen.add(node);
    const id = node.$id;
    if (typeof id === "string") {
      const key = tail(id);
      if (!id)
        wild.push(node);
      else if (plain(key))
        add(key, node);
      else
        add(id, node);
    }
    for (const key in node)
      index(node[key]);
    index(node["~cookieFrom"]);
  };
  for (const name in models)
    add(name, models[name]);
  roots.concat(Object.values(models)).forEach(index);
  return (name) => {
    const key = tail(name);
    const byPath = !name.includes("#") && plain(key) && key === tail(name, true);
    return new Set([...targets[name] ?? [], ...byPath ? [...targets[key] ?? [], ...wild] : []]);
  };
}
var macroOrigin = /* @__PURE__ */ new WeakMap;
function realmId(ref) {
  const realm = globalThis;
  const registry = realm["~elysiaSeedIds"] ??= {
    ids: /* @__PURE__ */ new WeakMap,
    next: 0
  };
  let id = registry.ids.get(ref);
  if (id === undefined)
    registry.ids.set(ref, id = ++registry.next);
  return id;
}
var COMPACT_CHUNK_SIZE = 32;
var emptyCompactBeforeHandlePrefix = {
  length: 0,
  added: []
};
var compactBeforeHandleMemos = /* @__PURE__ */ new WeakMap;
var compactBeforeHandleFunctions = /* @__PURE__ */ new WeakSet;
var compactBeforeHandleValues = (hook) => {
  if (!hook)
    return [];
  for (const key in hook)
    if (key !== "beforeHandle")
      return false;
  const value = hook.beforeHandle;
  if (value === undefined)
    return [];
  if (typeof value === "function")
    return [value];
  if (!Array.isArray(value))
    return false;
  for (let i = 0;i < value.length; i++)
    if (typeof value[i] !== "function")
      return false;
  return value.slice();
};
var isCompactBeforeHandleOnly = (hook) => compactBeforeHandleValues(hook) !== false;
function compactBeforeHandleConflicts(hook) {
  const values = compactBeforeHandleValues(hook);
  if (values === false)
    return true;
  for (let i = 0;i < values.length; i++)
    if (compactBeforeHandleFunctions.has(values[i]))
      return true;
  return false;
}
function compactBeforeHandlePrefix(start) {
  if (!start || start.dup)
    return;
  const pending = [];
  let node = start;
  let prefix = emptyCompactBeforeHandlePrefix;
  while (node) {
    const cached = compactBeforeHandleMemos.get(node);
    if (cached) {
      prefix = cached;
      break;
    }
    if (cached === undefined && !("combine" in node) && !node.dup) {
      const values = compactBeforeHandleValues(node.added);
      if (values !== false) {
        pending.push({
          node,
          values
        });
        node = node.parent;
        continue;
      }
    }
    compactBeforeHandleMemos.set(node, false);
    for (let i = 0;i < pending.length; i++)
      compactBeforeHandleMemos.set(pending[i].node, false);
    return;
  }
  for (let i = pending.length - 1;i >= 0; i--) {
    const item = pending[i];
    const added = item.values;
    if (added.length) {
      let tail = prefix.tail;
      let length = prefix.length;
      for (let j = 0;j < added.length; j++) {
        const fn = added[j];
        compactBeforeHandleFunctions.add(fn);
        if (tail && tail.values.length < COMPACT_CHUNK_SIZE)
          tail = {
            parent: tail.parent,
            values: [...tail.values, fn]
          };
        else
          tail = {
            parent: tail,
            values: [fn]
          };
        length++;
      }
      prefix = {
        tail,
        length,
        previous: prefix.length ? prefix : undefined,
        added
      };
    }
    compactBeforeHandleMemos.set(item.node, prefix);
  }
  return prefix.length ? prefix : undefined;
}
var deriveSlot = 15;
var detailSlot = 14;
function withLayer(outer, layer) {
  if (!outer?.size)
    return layer;
  const merged = new Map(outer);
  for (const [id, bits] of layer)
    merged.set(id, (merged.get(id) ?? 0) | bits);
  return merged;
}
function installsOverlap(a, b) {
  for (const [id, bits] of a)
    if ((b.get(id) ?? 0) & bits)
      return true;
  return false;
}
function installBits(added) {
  let bits = 0;
  if (!added)
    return bits;
  const derives = deriveQueues(added["~deriveEntries"]);
  for (const key in added) {
    const v = added[key];
    const slot = key === "detail" ? detailSlot : installEvents.indexOf(key);
    if (v == null || slot === -1)
      continue;
    if (key === "beforeHandle")
      for (const fn of Array.isArray(v) ? v : [v])
        bits |= 1 << (derives?.get(fn)?.shift() === undefined ? slot : deriveSlot);
    else if (!Array.isArray(v) || v.length)
      bits |= 1 << slot;
  }
  return bits;
}
function shadowed(head, resolveAdded) {
  let node;
  const shadow = /* @__PURE__ */ new Map;
  const later = /* @__PURE__ */ new Map;
  for (node = head;node; node = node.parent) {
    const id = node.key;
    if (id === undefined)
      continue;
    const held = later.get(id) ?? 0;
    if (held)
      shadow.set(node, held);
    later.set(id, held | installBits(resolveAdded ? resolveAdded(node) : node.added));
  }
  return shadow;
}
function flattenChain(start, resolveAdded, skip, info) {
  if (!start)
    return;
  const result = nullObject();
  const nodes = [start];
  const phases = [0];
  let outer = skip;
  let layer;
  let roles;
  let ranks;
  let shadow;
  while (nodes.length) {
    const node = nodes.pop();
    const phase = phases.pop();
    if (phase === 2) {
      if (layer?.size) {
        outer = withLayer(outer, layer);
        layer = undefined;
      }
      ranks = undefined;
      continue;
    }
    if (phase === 1) {
      const { key: id, propagated, scope } = node;
      const counted = id !== undefined;
      if (info && counted)
        info.named = true;
      const done = counted ? (outer?.get(id) ?? 0) | (shadow?.get(node) ?? 0) : 0;
      let bits = 0;
      const added = resolveAdded ? resolveAdded(node) : node.added;
      const derives = deriveQueues(added?.["~deriveEntries"]);
      if (added)
        for (const key in added) {
          const v = added[key];
          if (v == null || key === "~deriveEntries")
            continue;
          const slot = installEvents.indexOf(key);
          if (key === "beforeHandle") {
            for (const fn of Array.isArray(v) ? v : [v]) {
              const entry = derives?.get(fn)?.shift();
              if (counted) {
                const bit = 1 << (entry === undefined ? slot : deriveSlot);
                if (done & bit)
                  continue;
                bits |= bit;
              }
              const list = result.beforeHandle ??= [];
              if (entry !== undefined)
                (roles ??= [])[list.length] = entry;
              list.push(fn);
            }
            continue;
          }
          if (counted && slot !== -1) {
            if (done & 1 << slot)
              continue;
            if (!Array.isArray(v) || v.length)
              bits |= 1 << slot;
          }
          if (slot !== -1 || key === "schemas") {
            const existing = result[key];
            if (Array.isArray(v))
              if (existing)
                for (let i = 0;i < v.length; i++)
                  existing.push(v[i]);
              else
                result[key] = v.slice();
            else if (existing)
              existing.push(v);
            else
              result[key] = [v];
          } else if (schemaProperties.has(key)) {
            const rank = scope === "global" ? 0 : scope === "plugin" && !propagated ? 1 : 2;
            const held = ranks ??= nullObject();
            if (rank < (held[key] ?? 0))
              continue;
            held[key] = rank;
            result[key] = v;
          } else if (key === "detail") {
            if (counted) {
              if (done & 1 << detailSlot)
                continue;
              bits |= 1 << detailSlot;
            }
            result.detail = mergeDetail(result.detail, v);
          } else
            result[key] = v;
        }
      if (bits) {
        layer ??= /* @__PURE__ */ new Map;
        layer.set(id, (layer.get(id) ?? 0) | bits);
      }
      continue;
    }
    if ("combine" in node) {
      if (node.combine) {
        nodes.push(node.combine);
        phases.push(0);
      }
      if (node.over) {
        nodes.push(node);
        phases.push(2);
        nodes.push(node.over);
        phases.push(0);
      }
    } else {
      if (phase === 0)
        shadow = node.dup ? shadowed(node, resolveAdded) : undefined;
      nodes.push(node);
      phases.push(1);
      if (node.parent) {
        nodes.push(node.parent);
        phases.push(3);
      }
    }
  }
  if (info)
    info.installs = layer?.size ? withLayer(outer, layer) : outer;
  if (roles)
    result["~deriveEntries"] = occurrenceDeriveEntries(result.beforeHandle, roles);
  if (isNotEmpty(result))
    return result;
}
var macroTableEpoch = 0;
var macroEpoch = () => macroTableEpoch;
var invalidateMacroEpoch = () => {
  macroTableEpoch++;
};
var flattenChainMemos = /* @__PURE__ */ new WeakMap;
function clearFlattenChainMemo(root) {
  flattenChainMemos.delete(root);
}
var emptyFlatten = Object.freeze(nullObject());
function flattenMemoOf(root) {
  let bucket = flattenChainMemos.get(root);
  if (!bucket || bucket.e !== macroTableEpoch) {
    bucket = {
      e: macroTableEpoch,
      per: /* @__PURE__ */ new WeakMap,
      info: /* @__PURE__ */ new WeakMap
    };
    flattenChainMemos.set(root, bucket);
  }
  return bucket;
}
function flattenChainInfo(root, start, resolveAdded) {
  if (!start)
    return;
  const bucket = flattenMemoOf(root);
  const known = bucket.info.get(start);
  if (known || bucket.plain?.has(start))
    return known;
  flattenChainMemoReadonly(root, start, resolveAdded, undefined, true);
  return bucket.info.get(start);
}
function flattenChainMemoReadonly(root, start, resolveAdded, skip, withInfo = false) {
  if (!start)
    return;
  const bucket = flattenMemoOf(root);
  let memo = bucket.per;
  if (skip) {
    const skipped = bucket.skipped ??= /* @__PURE__ */ new WeakMap;
    memo = skipped.get(start);
    if (!memo)
      skipped.set(start, memo = /* @__PURE__ */ new WeakMap);
  }
  let cached = memo.get(skip ?? start);
  if (cached === undefined || withInfo) {
    const info = withInfo ? {} : undefined;
    const flat = flattenChain(start, resolveAdded, skip, info) ?? emptyFlatten;
    if (cached === undefined)
      memo.set(skip ?? start, cached = flat);
    if (info)
      if (info.named)
        bucket.info.set(start, info);
      else
        (bucket.plain ??= /* @__PURE__ */ new WeakSet).add(start);
  }
  if (cached !== emptyFlatten)
    return cached;
}
function flattenChainMemo(root, start, resolveAdded, skip) {
  const cached = flattenChainMemoReadonly(root, start, resolveAdded, skip);
  if (cached)
    return cloneHook(cached);
}
var notLatin = /[^\x00-\xFF]/;
var redirect = (url, status = 302) => new Response(null, {
  status,
  headers: { location: notLatin.test(url) ? encodeURI(url) : url }
});
var ElysiaForm = class {
};
Object.defineProperty(ElysiaForm, "name", { value: "ElysiaForm" });
var ELYSIA_FORM_PROTOTYPE = ElysiaForm.prototype;
var isElysiaForm = (value) => value instanceof ElysiaForm || value != null && Object.getPrototypeOf(value)?.constructor?.name === "ElysiaForm";
function appendFormField(formData, key, value) {
  if (value === undefined || value === null)
    return;
  if (value instanceof Blob)
    formData.append(key, value);
  else if (value instanceof ElysiaFile)
    formData.append(key, value.value);
  else if (typeof value === "object")
    formData.append(key, JSON.stringify(value));
  else
    formData.append(key, "" + value);
}
function formToFormData(value) {
  const formData = new FormData;
  for (const key in value) {
    const field = value[key];
    if (Array.isArray(field))
      for (const item of field)
        appendFormField(formData, key, item);
    else
      appendFormField(formData, key, field);
  }
  return formData;
}
var assignOwn = (target, source) => source != null && Object.hasOwn(source, "__proto__") ? Object.defineProperties(target, Object.getOwnPropertyDescriptors(source)) : Object.assign(target, source);
var getLoosePath = (path) => path.charCodeAt(path.length - 1) === 47 ? path.slice(0, -1) : path + "/";
var byteStreams = /* @__PURE__ */ new WeakSet;
var isByteStream = (value) => typeof value === "object" && value !== null && byteStreams.has(value);
var sseLineBreak = /\r\n|\r|\n/g;
var sseData = (value) => {
  if (value.indexOf(`
`) === -1 && value.indexOf("\r") === -1)
    return "data: " + value + `
`;
  return value.split(sseLineBreak).map((line) => `data: ${line}
`).join("");
};
var _enc = new TextEncoder;
var _constantTimeEqual;
var _resolveConstantTimeEqual = () => {
  let native;
  if (isBun && typeof crypto?.timingSafeEqual === "function")
    native = (a, b) => crypto.timingSafeEqual(a, b);
  else
    try {
      const _crypto = globalThis.process?.getBuiltinModule?.("node:crypto");
      if (typeof _crypto?.timingSafeEqual === "function")
        native = _crypto.timingSafeEqual;
    } catch {}
  if (!native)
    return (a, b) => {
      if (a.length !== b.length)
        return false;
      let mismatch = 0;
      for (let i = 0;i < a.length; i++)
        mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
      return mismatch === 0;
    };
  const compare = native;
  return (a, b) => {
    const ab = _enc.encode(a);
    const bb = _enc.encode(b);
    return ab.length !== bb.length ? false : compare(ab, bb);
  };
};
var constantTimeEqual = (a, b) => (_constantTimeEqual ??= _resolveConstantTimeEqual())(a, b);
var isRecordNumber = (x) => {
  if (typeof x !== "object")
    return false;
  const keys = Object.keys(x);
  return keys.length > 0 && keys.every((k) => !isNaN(+k));
};
function mergeResponse(a, b) {
  const aRecord = isRecordNumber(a);
  const bRecord = isRecordNumber(b);
  if (aRecord && bRecord)
    return Object.assign({}, a, b);
  if (aRecord && b)
    return Object.assign({}, a, { 200: b });
  if (a && bRecord)
    return Object.assign({ 200: a }, b);
  return b ?? a;
}
var hookSchemaKeys = [
  "body",
  "headers",
  "params",
  "query",
  "cookie",
  "response"
];
var schemaProperties = new Set(hookSchemaKeys);
var hookEventKeys = [
  "parse",
  "transform",
  "derive",
  "beforeHandle",
  "afterHandle",
  "mapResponse",
  "afterResponse",
  "error",
  "trace",
  "handler",
  "~introspect"
];
var lifecycleEvents = [
  "start",
  "stop",
  "trace",
  "request",
  "parse",
  "transform",
  "beforeHandle",
  "afterHandle",
  "mapResponse",
  "afterResponse",
  "error"
];
var eventProperties = new Set(lifecycleEvents);
var installEvents = [
  ...lifecycleEvents,
  "handler",
  "~introspect"
];
function hookToGuard(a) {
  if (a.schema !== "merge") {
    if (a.schema !== undefined && a.schema !== "override")
      throw new Error(`[Elysia] Invalid guard schema ${JSON.stringify(a.schema)}, expected 'merge' or 'override' (1.x 'standalone' is 'merge')`);
    return a;
  }
  if (a.body || a.headers || a.params || a.query || a.cookie || a.response) {
    a.schemas ??= [];
    const schema = Object.create(null);
    for (const key of hookSchemaKeys)
      if (a[key]) {
        schema[key] = a[key];
        a[key] = undefined;
      }
    a.schemas.push(schema);
  }
  return a;
}
function coalesceSchemas(existing, incoming) {
  for (const entry of incoming) {
    if (!entry || typeof entry !== "object")
      continue;
    let merged = false;
    for (let i = 0;i < existing.length; i++) {
      const e = existing[i];
      let canMerge = true;
      for (const k in entry)
        if (k in e && e[k] !== entry[k]) {
          canMerge = false;
          break;
        }
      if (canMerge) {
        existing[i] = Object.assign(nullObject(), e, entry);
        merged = true;
        break;
      }
    }
    if (!merged)
      existing.push(entry);
  }
}
var macroSource = /* @__PURE__ */ new WeakMap;
var hookOrigin = /* @__PURE__ */ new WeakMap;
var topPath = Object.freeze([]);
var paths = /* @__PURE__ */ new WeakMap;
function pathOf(parent, key) {
  if (!parent.length)
    parent = topPath;
  let children = paths.get(parent);
  if (!children)
    paths.set(parent, children = /* @__PURE__ */ new Map);
  let path = children.get(key);
  if (!path)
    children.set(key, path = Object.freeze([...parent, key]));
  return path;
}
var list = (v) => Array.isArray(v) ? v : [v];
var prepend = (a, b) => !a ? b : !b ? a : list(b).concat(list(a));
function mergeDetail(outer, inner) {
  if (!outer)
    return inner;
  const merged = clonePlainDeep(outer);
  if (!inner)
    return merged;
  guardNonPlainLeaves(merged, inner);
  const rest = nullObject();
  for (const key of Object.keys(inner)) {
    const value = inner[key];
    if (!Array.isArray(value))
      rest[key] = value;
    else
      merged[key] = key === "tags" && Array.isArray(merged.tags) ? [...new Set(merged.tags.concat(value))] : clonePlainDeep(value);
  }
  return mergeDeep(merged, rest);
}
function mergeHook(a, b) {
  if (!b)
    return a;
  if (!a)
    return b;
  for (const key of hookSchemaKeys)
    if (!a[key] && b[key])
      a[key] = b[key];
    else if (key === "response" && a.response && b.response)
      a.response = mergeResponse(b.response, a.response);
  for (const key of hookEventKeys)
    if (a[key] || b[key])
      a[key] = prepend(a[key], b[key]);
  if (a.schemas || b.schemas)
    a.schemas = prepend(a.schemas, b.schemas);
  const detail = b.detail;
  if (detail)
    a.detail = mergeDetail(detail, a.detail);
  const aDerive = a["~deriveEntries"];
  const bDerive = b["~deriveEntries"];
  if (aDerive || bDerive)
    a["~deriveEntries"] = prepend(aDerive, bDerive);
  return a;
}
var createErrorEventHandler = (fn, error) => {
  const handler = (context) => {
    if (context.error instanceof error)
      return fn(context);
  };
  const prototype = error?.prototype;
  if (typeof prototype === "object" && prototype !== null && prototype !== Error.prototype && !(prototype instanceof Error))
    handler["~errorClass"] = error;
  const declared = Object.getOwnPropertyDescriptor(fn, "~inference");
  if (declared && "value" in declared)
    handler["~inference"] = declared.value;
  return handler;
};
var isObject = (item) => item && typeof item === "object" && !Array.isArray(item);
var isClass = (v) => Object.prototype.toString.call(v) !== "[object Object]" || v.toString && v.toString().startsWith("[object ") && v.toString() !== "[object Object]" || isNotEmpty(Object.getPrototypeOf(v));
function mergeDeep(target, source, skipKeys, override = true, mergeArray = false, seen, cloneAdopt) {
  if (!isObject(target) || !isObject(source))
    return target;
  if (seen?.has(source))
    return target;
  const keys = Object.keys(source);
  const targetFrozen = Object.isFrozen(target);
  for (let i = 0;i < keys.length; i++) {
    const key = keys[i];
    const value = source[key];
    if (skipKeys?.includes(key) || dangerousKeys.has(key))
      continue;
    if (mergeArray && Array.isArray(value)) {
      const existing = target[key];
      target[key] = Array.isArray(existing) ? existing.concat(value) : value;
      continue;
    }
    const valueIsObject = isObject(value);
    if (!valueIsObject || !(key in target) || isClass(value)) {
      if ((override || !(key in target)) && !targetFrozen)
        try {
          target[key] = valueIsObject && cloneAdopt !== undefined && isPlainObject(value) ? clonePlainDecorators(value, cloneAdopt.map ??= /* @__PURE__ */ new WeakMap) : value;
        } catch {}
      continue;
    }
    if (!Object.isFrozen(target[key])) {
      seen ??= /* @__PURE__ */ new WeakSet;
      seen.add(source);
      try {
        target[key] = mergeDeep(target[key], value, skipKeys, override, mergeArray, seen, cloneAdopt);
      } catch {}
    }
  }
  seen?.delete(source);
  return target;
}
function cloneHook(src) {
  const out = nullObject();
  for (const key in src) {
    const value = src[key];
    out[key] = Array.isArray(value) ? value.slice() : value;
  }
  return out;
}
function clonePlainDeep(value, seen) {
  if (Array.isArray(value)) {
    seen ??= /* @__PURE__ */ new WeakMap;
    const hit = seen.get(value);
    if (hit)
      return hit;
    const out = [];
    seen.set(value, out);
    for (let i = 0;i < value.length; i++)
      out[i] = clonePlainDeep(value[i], seen);
    return out;
  }
  if (isPlainObject(value)) {
    seen ??= /* @__PURE__ */ new WeakMap;
    const hit = seen.get(value);
    if (hit)
      return hit;
    const out = nullObject();
    seen.set(value, out);
    for (const key in value)
      out[key] = clonePlainDeep(value[key], seen);
    return out;
  }
  return value;
}
function guardNonPlainLeaves(target, source) {
  for (const key in source) {
    if (!Object.hasOwn(source, key))
      continue;
    const sv = source[key];
    if (!isObject(sv) || isClass(sv))
      continue;
    const tv = target[key];
    if (tv === undefined || !isObject(tv))
      continue;
    if (isPlainObject(tv)) {
      guardNonPlainLeaves(tv, sv);
      continue;
    }
    target[key] = clonePlainDeep(sv);
  }
}
function joinPath(base, path) {
  if (!path)
    return base;
  const baseEndsWithSlash = base.charCodeAt(base.length - 1) === 47;
  const pathStartsWithSlash = path.charCodeAt(0) === 47;
  if (baseEndsWithSlash && pathStartsWithSlash)
    return base + path.slice(1);
  if (!baseEndsWithSlash && !pathStartsWithSlash)
    return base + "/" + path;
  return base + path;
}
var requestId = isBun ? Bun.randomUUIDv7 : crypto.randomUUID.bind(crypto);
var authorityEnd = (url) => url.charCodeAt(4) === 58 ? 7 : url.charCodeAt(5) === 58 ? 8 : url.indexOf("://") + 3;
function replaceUrlPath(url, path) {
  const i = url.indexOf("/", authorityEnd(url));
  const qs = url.indexOf("?", i);
  return `${url.slice(0, i)}${path.charCodeAt(0) === 47 ? "" : "/"}${path}${qs === -1 ? "" : url.slice(qs)}`;
}
function isPlainObject(v) {
  if (!v || typeof v !== "object" || Array.isArray(v))
    return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
function clonePlainDecorators(source, seen = /* @__PURE__ */ new WeakMap) {
  const existing = seen.get(source);
  if (existing)
    return existing;
  const out = nullObject();
  seen.set(source, out);
  for (const key in source)
    copyKey(source, out, key, seen);
  const own = Reflect.ownKeys(source);
  if (own.length !== Object.keys(source).length)
    for (const key of own) {
      const descriptor = Object.getOwnPropertyDescriptor(source, key);
      if (!descriptor || descriptor.enumerable && typeof key === "string")
        continue;
      try {
        copyKey(source, out, key, seen, descriptor);
      } catch {}
    }
  if (!Object.isExtensible(source))
    Object.preventExtensions(out);
  return out;
}
var copyKey = (source, out, key, seen, descriptor = Object.getOwnPropertyDescriptor(source, key)) => {
  let value = source[key];
  if (isPlainObject(value))
    value = clonePlainDecorators(value, seen);
  if (!descriptor || descriptor.writable !== false && descriptor.enumerable && descriptor.configurable)
    out[key] = value;
  else
    Object.defineProperty(out, key, {
      value,
      writable: descriptor.writable ?? true,
      enumerable: descriptor.enumerable,
      configurable: descriptor.configurable
    });
};
function prefix(prefix, models) {
  const prefixed = nullObject();
  for (const key in models)
    prefixed[`${prefix}.${key}`] = models[key];
  return prefixed;
}
prefix.capitalize = function prefixModelsCapitalize(prefix, models) {
  const prefixed = nullObject();
  for (const key in models)
    prefixed[`${prefix}.${key.charAt(0).toUpperCase() + key.slice(1)}`] = models[key];
  return prefixed;
};
function serializeMacroSeed(_key, value) {
  switch (typeof value) {
    case "function":
      return "\x00ref:" + realmId(value);
    case "bigint":
      return "\x00bigint:" + value.toString();
    case "symbol": {
      const key = Symbol.keyFor(value);
      return key === undefined ? "\x00ref:" + realmId(value) : "\x00symfor:" + key;
    }
    case "undefined":
      return "\x00undefined";
    default:
      return value;
  }
}
var throwLifecycleErrors = (errors) => {
  if (errors.length === 1)
    throw errors[0];
  if (errors.length)
    throw new AggregateError(errors, "Multiple lifecycle failures");
};
var isDisposable = (value) => {
  if (value == null)
    return false;
  const kind = typeof value;
  if (kind !== "object" && kind !== "function")
    return false;
  try {
    return typeof value[Symbol.asyncDispose] === "function" || typeof value[Symbol.dispose] === "function";
  } catch {
    return false;
  }
};
var singletons = /* @__PURE__ */ new WeakSet;
var isSingleton = (value) => singletons.has(value);
function pushHeld(object, into, seen) {
  if (ArrayBuffer.isView(object))
    return;
  let all = false;
  try {
    all = typeof object !== "function" && object !== globalThis && !(object instanceof Error);
  } catch {}
  try {
    const keys = all ? Reflect.ownKeys(object) : [...Object.keys(object), ...Object.getOwnPropertySymbols(object)];
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(object, key);
      if (descriptor && "value" in descriptor)
        enqueue(descriptor.value, into, seen);
    }
  } catch {}
}
function enqueue(value, into, seen) {
  if (value == null)
    return;
  const kind = typeof value;
  if (kind !== "object" && kind !== "function")
    return;
  const object = value;
  if (seen.has(object))
    return;
  seen.add(object);
  singletons.add(object);
  into.push(object);
}
function markLevels(level, depth, seen) {
  while (level.length && depth > 0) {
    const next = [];
    for (const object of level)
      pushHeld(object, next, seen);
    level = next;
    depth--;
  }
}
var markSingletons = (value, depth = 4) => {
  const seen = /* @__PURE__ */ new Set;
  const level = [];
  enqueue(value, level, seen);
  markLevels(level, depth, seen);
};
var markPropertySingletons = (object) => {
  const seen = /* @__PURE__ */ new Set;
  const level = [];
  pushHeld(object, level, seen);
  markLevels(level, 4, seen);
};
var isSocketQuiet = (socket) => socket.readyState === 3 && !socket.data.inflight && !socket.data.opening && !socket.data.settling;
var isHTMLBundle = (value) => Object.prototype.toString.call(value) === "[object HTMLBundle]" || typeof value === "object" && value !== null && typeof value.index === "string" && Array.isArray(value.files);

// node_modules/elysia/dist/universal/env.mjs
var nodeEnv = typeof process !== "undefined" && process?.env ? process.env : undefined;
var env = nodeEnv ?? nullObject();
var hasReadableEnv = nodeEnv !== undefined;

// node_modules/elysia/dist/type/bridge.mjs
var live;
function ensure() {
  if (!live)
    throw new Error("Typebox module isn't initialized. Call `setupTypebox` from 'elysia' before the app handles requests: 'elysia/base' skips the automatic registration, and a bundler drops it when `t` is never read.");
  return live;
}
function stub(name) {
  return function(...args) {
    return ensure()[name](...args);
  };
}
function stubClass(name) {
  return class {
    constructor(...args) {
      return new (ensure())[name](...args);
    }
  };
}
var Compile = /* @__PURE__ */ stub("Compile");
var Create = /* @__PURE__ */ stub("Create");
var applyCoercions = /* @__PURE__ */ stub("applyCoercions");
var TypeBoxValidator = /* @__PURE__ */ stubClass("TypeBoxValidator");
var TypeBoxValidatorCache = /* @__PURE__ */ stubClass("TypeBoxValidatorCache");
var coerceFormData = /* @__PURE__ */ stub("coerceFormData");
var coerceQuery = /* @__PURE__ */ stub("coerceQuery");
var coerceRoot = /* @__PURE__ */ stub("coerceRoot");
var coerceStringToStructure = /* @__PURE__ */ stub("coerceStringToStructure");
var coerceBody = /* @__PURE__ */ stub("coerceBody");
var hasTypes = /* @__PURE__ */ stub("hasTypes");
var mayHaveFileType = /* @__PURE__ */ stub("mayHaveFileType");
var HasCodec = /* @__PURE__ */ stub("HasCodec");
var Intersect = /* @__PURE__ */ stub("Intersect");
var Ref = /* @__PURE__ */ stub("Ref");
var Clone = /* @__PURE__ */ stub("Clone");
var warmTypebox = /* @__PURE__ */ stub("warmTypebox");
var preloadTypebox = () => {
  return;
};
var isBridgeLive = () => live !== undefined;

// node_modules/elysia/dist/universal/is-production.mjs
var isProduction = () => !hasReadableEnv || (env.NODE_ENV ?? env.ENV) === "production";

// node_modules/elysia/dist/type/constants.mjs
var ELYSIA_TYPES = {
  Numeric: 1,
  Integer: 2,
  BooleanString: 3,
  ObjectString: 4,
  ArrayString: 5,
  Date: 6,
  Nullable: 7,
  MaybeEmpty: 8,
  UnionEnum: 9,
  File: 10,
  Files: 11,
  Form: 12,
  ArrayBuffer: 13,
  Uint8Array: 14,
  NoValidate: 15,
  ConstString: 16
};
var primitiveElysiaTypes = new Set([
  ELYSIA_TYPES.Numeric,
  ELYSIA_TYPES.Integer,
  ELYSIA_TYPES.BooleanString,
  ELYSIA_TYPES.Date,
  ELYSIA_TYPES.File,
  ELYSIA_TYPES.Files,
  ELYSIA_TYPES.ArrayBuffer,
  ELYSIA_TYPES.Uint8Array
]);
var noEnumerable = { enumerable: false };

// node_modules/elysia/dist/adapter/skip-clone.mjs
var skipClone = /* @__PURE__ */ new WeakSet;

// node_modules/elysia/dist/error.mjs
var expectedCache = /* @__PURE__ */ new WeakMap;
function freezeExpected(value) {
  if (!value || typeof value !== "object")
    return typeof value !== "function";
  if (!Array.isArray(value) && value.constructor !== Object)
    return;
  for (const key in value)
    if (!freezeExpected(value[key]))
      return;
  return Object.freeze(value);
}
function isCacheableExpected(value, visited = /* @__PURE__ */ new Set) {
  if (value === null || value === undefined)
    return true;
  const t = typeof value;
  if (t === "string" || t === "number" || t === "boolean" || t === "bigint")
    return true;
  if (t !== "object")
    return false;
  const obj = value;
  if (visited.has(obj))
    return true;
  const proto = Object.getPrototypeOf(obj);
  if (proto !== Object.prototype && proto !== null && !Array.isArray(obj))
    return false;
  visited.add(obj);
  for (const key in obj)
    if (!isCacheableExpected(obj[key], visited))
      return false;
  return true;
}
var ElysiaError = class extends Error {
  constructor(message, cause) {
    super(message);
    this.name = this.constructor.name;
    if (cause)
      this.cause = cause;
  }
  toResponse(headers) {
    return problemResponse(elysiaErrorProblem(this), headers);
  }
};
function problemTypeOf(code) {
  if (code === undefined)
    return;
  const base = HTTPError.typeBase;
  if (!base)
    return code;
  return (base.endsWith("/") ? base : base + "/") + code;
}
function elysiaErrorProblem(error) {
  const status = error.status ?? 500;
  return {
    type: error.type ?? "about:blank",
    code: error.code,
    status,
    detail: error.response !== undefined && error.response !== StatusMapBack[status] ? error.response : undefined
  };
}
function defineData(target, key, value, enumerable = true) {
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable,
    configurable: true
  });
}
function defineProblemType(prototype) {
  Object.defineProperty(prototype, "type", {
    get() {
      return problemTypeOf(this.code);
    },
    set(value) {
      defineData(this, "type", value);
    },
    enumerable: true,
    configurable: true
  });
}
defineProblemType(ElysiaError.prototype);
var InternalServerError = class extends ElysiaError {
  constructor(response = "Internal Server Error", cause) {
    super(response, cause);
    this.response = response;
    this.status = 500;
    this.code = "internal-server-error";
  }
};
var NotFound = class extends ElysiaError {
  constructor(response = "Not Found") {
    super(response);
    this.response = response;
    this.status = 404;
    this.code = "not-found";
  }
};
var InvalidCookie = class InvalidCookie extends ElysiaError {
  constructor(key, response = key ? `"${key}" is an invalid cookie` : "Invalid Cookie", status) {
    super(response);
    this.key = key;
    this.response = response;
    this.status = 400;
    this.code = "invalid-cookie";
    if (status)
      this.status = status;
  }
  static signature(key) {
    return new InvalidCookie(key, `"${key}" has invalid cookie signature`);
  }
  static secret(key) {
    const advice = `${key ? `Cookie "${key}"` : "A cookie"} is signed but \`cookie.secrets\` is missing or empty`;
    const error = new InvalidCookie(key, isProduction() ? "Internal Server Error" : advice, 500);
    error.message = advice;
    return error;
  }
};
var ParseError = class extends ElysiaError {
  constructor(cause) {
    super("Bad Request", cause);
    this.status = 400;
    this.response = "Bad Request";
    this.code = "parse";
  }
  toResponse(headers) {
    const cause = this.cause;
    return problemResponse({
      ...elysiaErrorProblem(this),
      detail: !isProduction() && cause?.message != null ? String(cause.message) : undefined
    }, headers);
  }
};
var segmentString = (part) => typeof part === "object" && part !== null ? part.key + "" : part + "";
var propertyAccessor = (path) => {
  if (Array.isArray(path))
    return path.length ? "/" + path.map(segmentString).join("/") : "root";
  if (typeof path === "string")
    return path || "root";
  return "root";
};
function walkComposition(schema, parts, seen = /* @__PURE__ */ new WeakSet) {
  if (parts.length === 0)
    return schema;
  if (!schema || typeof schema !== "object" || seen.has(schema))
    return;
  seen.add(schema);
  try {
    const branches = schema.anyOf ?? schema.oneOf ?? schema.allOf;
    if (Array.isArray(branches))
      for (let i = 0;i < branches.length; i++) {
        const result = walkComposition(branches[i], parts, seen);
        if (result !== undefined)
          return result;
      }
    const [head, ...rest] = parts;
    if (schema.properties?.[head])
      return walkComposition(schema.properties[head], rest, seen);
    if (schema.additionalProperties && typeof schema.additionalProperties === "object")
      return walkComposition(schema.additionalProperties, rest, seen);
    if (schema.items)
      return walkComposition(schema.items, rest, seen);
  } finally {
    seen.delete(schema);
  }
}
var decodePointer = (pointer) => pointer.replace(/~1/g, "/").replace(/~0/g, "~");
var walkSubSchema = (schema, instancePath) => !schema || !instancePath ? schema : walkComposition(schema, instancePath.split("/").filter(Boolean).map(decodePointer));
var FOUND_ECHO_LIMIT = 8192;
var FOUND_ECHO_OMITTED = `[value exceeds ${FOUND_ECHO_LIMIT} byte echo limit]`;
function jsonStringLengthWithin(value, budget) {
  budget -= 2;
  for (let i = 0;i < value.length && budget >= 0; i++) {
    const code = value.charCodeAt(i);
    if (code === 34 || code === 92)
      budget -= 2;
    else if (code < 32)
      budget -= code === 8 || code === 9 || code === 10 || code === 12 || code === 13 ? 2 : 6;
    else if (code < 128)
      budget--;
    else if (code < 2048)
      budget -= 2;
    else if (code >= 55296 && code <= 56319) {
      const low = value.charCodeAt(i + 1);
      if (low >= 56320 && low <= 57343) {
        budget -= 4;
        i++;
      } else
        budget -= 6;
    } else if (code >= 56320 && code <= 57343)
      budget -= 6;
    else
      budget -= 3;
  }
  return budget;
}
var jsonLengthWithin = (value, budget) => {
  if (budget < 0)
    return -1;
  switch (typeof value) {
    case "object":
      break;
    case "string":
      return jsonStringLengthWithin(value, budget);
    case "number":
      return budget - (Number.isFinite(value) ? String(value).length : 4);
    case "boolean":
      return budget - (value ? 4 : 5);
    default:
      return budget - 4;
  }
  if (value === null)
    return budget - 4;
  if (Array.isArray(value)) {
    budget -= 2;
    for (let i = 0;i < value.length; i++) {
      budget = jsonLengthWithin(value[i], budget - (i ? 1 : 0));
      if (budget < 0)
        return -1;
    }
    return budget;
  }
  budget -= 2;
  let first = true;
  for (const key in value) {
    budget = jsonStringLengthWithin(key, budget - (first ? 0 : 1)) - 1;
    if (budget < 0)
      return -1;
    budget = jsonLengthWithin(value[key], budget);
    if (budget < 0)
      return -1;
    first = false;
  }
  return budget;
};
function subValueAt(value, path) {
  let parts;
  if (typeof path === "string")
    parts = path.split("/").filter(Boolean).map(decodePointer);
  else if (Array.isArray(path))
    parts = path;
  if (!parts)
    return;
  let current = value;
  for (let i = 0;i < parts.length; i++) {
    if (current === null || typeof current !== "object")
      return;
    const part = parts[i];
    current = current[typeof part === "object" && part !== null ? part.key : part];
  }
  return current;
}
var issueLocator = new Set([
  "keyword",
  "schemaPath",
  "instancePath",
  "path"
]);
function scopeIssues(errors) {
  let budget = FOUND_ECHO_LIMIT;
  let out;
  for (let i = 0;i < errors.length; i++) {
    const issue = errors[i];
    if (!issue || typeof issue !== "object") {
      out?.push(issue);
      continue;
    }
    let scoped;
    for (const key in issue) {
      if (issueLocator.has(key))
        continue;
      const member = issue[key];
      const remaining = jsonLengthWithin(member, budget);
      if (remaining >= 0) {
        budget = remaining;
        continue;
      }
      scoped ??= { ...issue };
      if (member === null || typeof member !== "object" || Array.isArray(member)) {
        scoped[key] = FOUND_ECHO_OMITTED;
        continue;
      }
      const narrowed = {};
      for (const name in member) {
        const value = member[name];
        const rest = jsonLengthWithin(value, budget);
        if (rest >= 0) {
          narrowed[name] = value;
          budget = rest;
        } else
          narrowed[name] = FOUND_ECHO_OMITTED;
      }
      scoped[key] = narrowed;
    }
    if (!scoped) {
      out?.push(issue);
      continue;
    }
    out ??= errors.slice(0, i);
    out.push(scoped);
  }
  return out ?? errors;
}
var lazyErrors = {
  get() {
    return this["~resolve"]().errors;
  },
  set(v) {
    defineData(this, "errors", v);
  },
  enumerable: true,
  configurable: true
};
var ValidationError = class extends ElysiaError {
  #thunk;
  #findCustomError;
  #state;
  constructor(type, value, errors, schema, findCustomError) {
    super(undefined);
    this.type = type;
    this.value = value;
    this.status = 422;
    this.code = "validation";
    this.allowUnsafeValidationDetails = false;
    if (type === "response")
      this.status = 500;
    this.schema = schema;
    this.#thunk = typeof errors === "function" ? errors : () => errors;
    this.#findCustomError = findCustomError;
    Object.defineProperty(this, "errors", lazyErrors);
  }
  "~resolve"() {
    if (this.#state)
      return this.#state;
    const { type, value } = this;
    const production = isProduction();
    const allowUnsafe = this.allowUnsafeValidationDetails;
    const findCustomError = this.#findCustomError;
    let resolved;
    let custom;
    if (production && !allowUnsafe && findCustomError) {
      const hit = findCustomError(value);
      resolved = hit ? [{ instancePath: hit.instancePath }] : [];
      if (hit && hit.error !== undefined)
        custom = typeof hit.error === "function" ? hit.error({
          type: "validation",
          on: type,
          found: undefined
        }) : hit.error;
    } else {
      resolved = this.#thunk() ?? [];
      if (resolved.length > 64)
        resolved = resolved.slice(0, 64);
      resolved = scopeIssues(resolved);
      let sub = walkSubSchema(this.schema, resolved[0]?.instancePath);
      const missing = resolved[0]?.keyword === "required" && sub?.properties ? resolved[0].params?.requiredProperties : undefined;
      if (Array.isArray(missing)) {
        for (const key of missing)
          if (sub.properties[key]?.error !== undefined) {
            sub = sub.properties[key];
            break;
          }
      }
      if (sub?.error !== undefined)
        custom = typeof sub.error === "function" ? sub.error(production && !allowUnsafe ? {
          type: "validation",
          on: type,
          found: undefined
        } : {
          type: "validation",
          on: type,
          value,
          errors: resolved
        }) : sub.error;
    }
    const message = custom !== undefined ? typeof custom === "string" ? custom : JSON.stringify(custom) : resolved[0]?.message ? resolved[0].message : `Validation error on ${type ?? "unknown"}`;
    return this.#state = {
      errors: resolved,
      custom,
      message
    };
  }
  get message() {
    return this["~resolve"]().message;
  }
  set message(v) {
    defineData(this, "message", v, false);
  }
  get "~verr"() {
    return true;
  }
  get customError() {
    return this["~resolve"]().custom;
  }
  set customError(v) {
    defineData(this, "customError", v);
  }
  get all() {
    if (!this.errors)
      return [];
    return this.#collapseCoercionErrors(this.errors.filter(Boolean)).map((e) => {
      if (!e)
        return e;
      const raw = e.path ?? e.instancePath;
      const issue = {
        path: Array.isArray(raw) && raw.length ? raw.map(segmentString).join(".") : typeof raw === "string" && raw ? decodePointer(raw.replace(/^\//, "").replace(/\//g, ".")) : "root",
        message: e.message ?? "",
        schemaPath: e.schemaPath,
        params: e.params
      };
      defineData(issue, "value", this.value, false);
      return issue;
    });
  }
  #collapseCoercionErrors(errors) {
    if (!this.schema || !errors.length)
      return errors;
    let coercionPaths;
    let seen;
    let out;
    for (let i = 0;i < errors.length; i++) {
      const e = errors[i];
      const path = e?.instancePath;
      if (typeof path !== "string" || typeof e?.schemaPath !== "string" || e.keyword !== "anyOf" && !e.schemaPath.includes("/anyOf")) {
        out?.push(e);
        continue;
      }
      coercionPaths ??= /* @__PURE__ */ new Map;
      let isCoercion = coercionPaths.get(path);
      if (isCoercion === undefined) {
        const sub = walkSubSchema(this.schema, path);
        isCoercion = !!sub?.["~elyTyp"] && primitiveElysiaTypes.has(sub["~elyTyp"]);
        coercionPaths.set(path, isCoercion);
      }
      if (!isCoercion) {
        out?.push(e);
        continue;
      }
      out ??= errors.slice(0, i);
      seen ??= /* @__PURE__ */ new Set;
      if (seen.has(path))
        continue;
      seen.add(path);
      const internal = e.keyword === "~refine" || e.keyword === "anyOf";
      out.push({
        ...e,
        keyword: internal ? "type" : e.keyword,
        schemaPath: e.schemaPath.replace(/\/anyOf(\/\d+)?$/, ""),
        params: internal ? {} : e.params,
        message: internal ? e.params?.message ?? e.message : e.message
      });
    }
    return out ?? errors;
  }
  get #productionDetail() {
    return isProduction() && !this.allowUnsafeValidationDetails;
  }
  detail(message) {
    if (!this.#productionDetail)
      return {
        type: "validation",
        on: this.type,
        message,
        errors: this.all
      };
    return {
      type: this.type === "response" ? "internal-server-error" : "validation",
      on: this.type,
      message
    };
  }
  get payload() {
    const server = this.type === "response";
    if (this.#productionDetail) {
      if (server)
        return internalServerErrorProblem();
      const first = (this.errors ?? []).find(Boolean);
      return {
        type: "validation",
        code: "validation",
        title: "Validation Error",
        status: 422,
        on: this.type,
        property: first ? propertyAccessor(first.instancePath ?? (Array.isArray(first.path) ? first.path : undefined)) : "root"
      };
    }
    const errors = this.#collapseCoercionErrors((this.errors ?? []).filter(Boolean));
    const first = errors[0];
    const property = first ? propertyAccessor(first.instancePath ?? first.path) : "root";
    const detail = first?.message ?? this.message;
    let expected;
    const schemaForExpected = first?.schema ?? this.schema;
    if (schemaForExpected)
      if (expectedCache.has(schemaForExpected))
        expected = expectedCache.get(schemaForExpected);
      else
        try {
          const created = Create(schemaForExpected);
          if (isCacheableExpected(created))
            try {
              const snapshot = structuredClone(created);
              expected = snapshot;
              if (freezeExpected(snapshot))
                expectedCache.set(schemaForExpected, snapshot);
            } catch {
              expected = created;
            }
          else
            expected = created;
        } catch {}
    const value = this.value;
    let found;
    if (jsonLengthWithin(value, FOUND_ECHO_LIMIT) >= 0)
      found = value;
    else {
      const sub = subValueAt(value, first?.instancePath ?? first?.path);
      if (sub !== undefined && jsonLengthWithin(sub, FOUND_ECHO_LIMIT) >= 0)
        found = sub;
      else
        found = FOUND_ECHO_OMITTED;
    }
    return {
      ...server ? internalServerErrorProblem() : {
        type: "validation",
        code: "validation",
        title: "Validation Error",
        status: 422
      },
      detail,
      on: this.type,
      property,
      found,
      expected,
      errors
    };
  }
  toResponse(headers) {
    if (this.type === "response" && this.#productionDetail)
      return problemResponse(this.payload, headers);
    if (this.customError !== undefined) {
      const isString = typeof this.customError === "string";
      const response = new Response(isString ? this.customError : JSON.stringify(this.customError), {
        status: this.type === "response" ? 500 : this.status ?? 422,
        headers: {
          ...headers,
          "content-type": isString ? "text/plain" : "application/json"
        }
      });
      skipClone.add(response);
      return response;
    }
    return problemResponse(this.payload, headers);
  }
};
var emptyHttpStatus = new Set([
  101,
  204,
  205,
  304,
  307,
  308
]);
var ElysiaStatus = class {
  constructor(code, res, headers) {
    const response = res ?? (code in StatusMapBack ? StatusMapBack[code] : code);
    this.status = StatusMap[code] ?? code;
    if (!emptyHttpStatus.has(this.status))
      this.response = response;
    else if (headers) {
      const kept = {};
      for (const key of Object.keys(headers))
        if (key.toLowerCase() !== "content-type")
          kept[key] = headers[key];
      headers = kept;
    }
    this.headers = headers;
  }
};
Object.defineProperty(ElysiaStatus, "name", { value: "ElysiaStatus" });
var status = (code, response) => new ElysiaStatus(code, response);
var titleOf = (status) => StatusMapBack[status] ?? "Error";
function problemBody(p) {
  const status = typeof p.status === "string" ? StatusMap[p.status] ?? 500 : p.status ?? 500;
  const body = {
    type: "about:blank",
    ...p,
    status
  };
  body.title ??= titleOf(status);
  return body;
}
function problemResponse(p, headers) {
  const body = problemBody(p);
  let json = null;
  if (!emptyHttpStatus.has(body.status))
    try {
      json = JSON.stringify(body);
    } catch {
      json = JSON.stringify(body, (_, value) => typeof value === "bigint" ? value + "" : value);
    }
  const response = new Response(json, {
    status: body.status,
    headers: {
      ...headers,
      "content-type": PROBLEM_JSON
    }
  });
  skipClone.add(response);
  return response;
}
var internalServerErrorProblem = () => ({
  type: problemTypeOf("internal-server-error"),
  code: "internal-server-error",
  title: "Internal Server Error",
  status: 500
});
function internalServerErrorBody(error) {
  const body = internalServerErrorProblem();
  if (!isProduction()) {
    if (error?.message != null)
      body.detail = error.message;
    if (error?.name)
      body.name = error.name;
    const cause = error?.cause;
    if (cause instanceof Error || Error.isError?.(cause))
      body.cause = {
        name: String(cause.name),
        message: String(cause.message)
      };
    else if (typeof cause === "string" || typeof cause === "number" || typeof cause === "boolean")
      body.cause = cause;
  }
  return body;
}
function internalServerErrorBodyString(error) {
  try {
    return JSON.stringify(internalServerErrorBody(error));
  } catch {
    try {
      const safe = internalServerErrorBody(error);
      delete safe.cause;
      return JSON.stringify(safe);
    } catch {
      return JSON.stringify(internalServerErrorProblem());
    }
  }
}
function internalServerErrorResponse(error) {
  const body = internalServerErrorBodyString(error);
  const response = new Response(body, {
    status: 500,
    headers: { "content-type": PROBLEM_JSON }
  });
  skipClone.add(response);
  return response;
}
function problem(statusOrDetail, detail) {
  const body = typeof statusOrDetail === "object" ? statusOrDetail : {
    ...detail,
    status: statusOrDetail
  };
  return new ElysiaStatus(body.status ?? 500, problemBody(body), { "content-type": PROBLEM_JSON });
}
var HTTPError = class HTTPError extends Error {
  static id(code, status) {
    const Tagged = class extends HTTPError {
      constructor(..._args) {
        super(..._args);
        this.code = code;
      }
    };
    defineProblemType(Tagged.prototype);
    Tagged.prototype.name = code;
    Object.defineProperty(Tagged, "name", {
      value: code,
      configurable: true
    });
    const resolved = typeof status === "string" ? StatusMap[status] : status;
    if (typeof resolved === "number")
      Tagged.prototype.status = resolved;
    return Tagged;
  }
};

// node_modules/elysia/dist/adapter/response-ownership.mjs
var borrowedResponses = /* @__PURE__ */ new WeakSet;
var isBorrowedResponse = (response) => borrowedResponses.has(response);

// node_modules/elysia/dist/package.mjs
var version = "2.0.0-rc.7";

// node_modules/elysia/dist/compile/aot.mjs
var AOT_ABI = `${version}:${12}`;
var sharedAotFingerprint = Object.freeze({ abi: AOT_ABI });
var createAotFingerprint = () => sharedAotFingerprint;
var activeSession;
var newCompilerSession = () => ({ sucroseCache: /* @__PURE__ */ new Map });
function beginCompilerSession(app) {
  const session = activeSession ?? (activeSession = newCompilerSession());
  if (env.ELYSIA_AOT_BUILD && !session.external) {
    session.external = true;
    session.capture = /* @__PURE__ */ new Map;
  }
  if (session.app && session.app !== app)
    throw new Error("[Elysia] Another compiler session is already active.");
  session.app = app;
  app["~compilerSession"] = session;
  return session;
}
function endCompilerSession(app, session, failed = false) {
  const holder = app;
  if (holder["~compilerSession"] === session)
    delete holder["~compilerSession"];
  if (session.app === app)
    session.app = undefined;
  if (session.external && (!failed || session.explicitCapture))
    return;
  session.sucroseCache.clear();
  session.capture = undefined;
  session.handlerCapture = undefined;
  if (activeSession === session)
    activeSession = undefined;
}
var getCompilerSession = () => activeSession;
var reconstructImpl;
var routeShapeImpl;
var replayImpl;
var drifted;
var aotDriftMessage = (method, path) => `[elysia-aot] ${method} ${path} differs from the AOT build`;
function warnAotDrift(method, path) {
  const key = method + " " + path;
  if (drifted?.has(key))
    return;
  drifted ??= /* @__PURE__ */ new Set;
  drifted.add(key);
  console.warn(aotDriftMessage(method, path) + ", compiled at runtime");
}
var registered;
var claimed;
var programs = /* @__PURE__ */ new WeakMap;
var programFor = (id) => id ? programs.get(id) : undefined;
var replayMissing = () => /* @__PURE__ */ new Error("[elysia-aot] Replay module is not installed: please rebuild th server");
function replayHandlerParams(...args) {
  const resolve = replayImpl?.resolveHandlerParams;
  if (!resolve)
    throw replayMissing();
  return resolve(...args);
}
function frozenRouteValidator(hook, root, method, path) {
  const build = replayImpl?.buildFrozenRouteValidator;
  if (build)
    return build(hook, root, method, path);
  const program = programFor(root["~programId"]);
  if (program && (program.lazyGroups?.length || isNotEmpty(program.validators)))
    throw replayMissing();
}
var Compiled = class {
  static register(manifest, key = "") {
    (registered ??= nullObject())[key] = manifest;
    claimed ??= nullObject();
  }
  static claim(id, fingerprint, key = "") {
    const manifest = registered?.[key];
    if (!manifest) {
      if (claimed && claimed[key]?.deref() !== id && !isAotBuildEnv())
        throw new Error(`[elysia-aot] App "${key}" has no AOT manifest. Name and export it, .mount() ones too`);
      return false;
    }
    if (manifest.fingerprint.abi !== fingerprint.abi)
      throw new Error(`[elysia-aot] Mismatch fingerprint: the manifest was built for elysia ${manifest.fingerprint.abi}, this is ${fingerprint.abi} (version:format). Rebuild the app`);
    claimed[key] = new WeakRef(id);
    registered[key] = undefined;
    programs.set(id, {
      ...manifest,
      builtGroups: /* @__PURE__ */ new Set
    });
    return true;
  }
  static set reconstruct(impl) {
    reconstructImpl = impl;
  }
  static get routeShape() {
    return routeShapeImpl;
  }
  static set routeShape(impl) {
    routeShapeImpl = impl;
  }
  static set replay(impl) {
    replayImpl = impl;
  }
  static getHandler(id, method, path) {
    return programFor(id)?.handlers?.[method]?.[path];
  }
  static hasProgram(id) {
    return programFor(id) !== undefined;
  }
  static getValidator(method, path, slot, id) {
    const program = programFor(id);
    if (!program)
      return;
    let programValidators = program.validators;
    let e = programValidators?.[method]?.[path]?.[slot];
    if (e !== undefined || !program.lazyGroupOf)
      return e;
    const g = program.lazyGroupOf[method]?.[path];
    if (g !== undefined && !program.builtGroups.has(g)) {
      program.builtGroups.add(g);
      const slice = program.lazyGroups[g]();
      program.lazyGroups[g] = undefined;
      programValidators ??= program.validators = nullObject();
      for (const m in slice) {
        const into = programValidators[m] ??= nullObject();
        Object.assign(into, slice[m]);
      }
      e = programValidators?.[method]?.[path]?.[slot];
    }
    return e;
  }
  static hasValidator(method, path, slot, id) {
    const program = programFor(id);
    if (!program)
      return false;
    return program.validators?.[method]?.[path]?.[slot] !== undefined || program.lazyGroupOf?.[method]?.[path] !== undefined;
  }
  static getPlanRebuilder(id) {
    return programFor(id)?.planRebuilder;
  }
  static release(id) {
    programs.delete(id);
  }
  static clear() {
    registered = undefined;
    claimed = undefined;
    programs = /* @__PURE__ */ new WeakMap;
    drifted?.clear();
  }
};
var EMPTY_EXTERNALS = Object.freeze([]);
var aotActivationError = () => /* @__PURE__ */ new Error("Elysia AOT capture module is not activated.");
var captureGet = (loc) => activeSession?.capture?.get(`${loc.method}_${loc.path}_${loc.slot}`);
var isAotBuildEnv = () => !!env.ELYSIA_AOT_BUILD;
var isResponseParam = (name) => /^v[rs]\d+$/.test(name);
var isBridgeNotInitialized = (error) => error instanceof Error && error.message.startsWith("Typebox module isn't initialized");
function inAotBuild() {
  if (activeSession?.capture === undefined && !isAotBuildEnv())
    return false;
  if (captureImpl === undefined)
    throw aotActivationError();
  return true;
}
var Capture = {
  set(loc, partial) {
    if (inAotBuild())
      captureImpl.set(loc, partial);
  },
  get: captureGet,
  handler(v) {
    if (inAotBuild())
      captureImpl.handler(v);
  },
  isAotBuildEnv
};
var captureImpl;

// node_modules/elysia/dist/compile/utils.mjs
var isSingleSchema = (schema) => ("~kind" in schema) || ("~elyAcl" in schema) || ("~standard" in schema);
function isAsyncFunction(fn) {
  return fn.constructor.name === "AsyncFunction" || fn.constructor.name === "AsyncGeneratorFunction";
}
var matchArrow = /^(?:[\w$]+|\([\w$\s,.[\]{}:]*\))\s*=>([\s\S]*)$/;
var matchFunction = /^(?:function(?:\s+[\w$]+)?|[\w$]+)\s*\([\w$\s,.[\]{}:]*\)\s*(\{[\s\S]*\})$/;
var matchLiteral = /^(?:true|false|null|-?\d+(?:\.\d+)?|'[^'\\]*'|"[^"\\]*")$/;
var mayReturnPromiseCache = /* @__PURE__ */ new WeakMap;
var resetMayReturnPromiseCache = () => {
  mayReturnPromiseCache = /* @__PURE__ */ new WeakMap;
};
function mayReturnPromise(fn) {
  let result = mayReturnPromiseCache.get(fn);
  if (result !== undefined)
    return result;
  const literal = Function.prototype.toString.call(fn).trim();
  const arrow = matchArrow.exec(literal);
  const body = (arrow?.[1] ?? matchFunction.exec(literal)?.[1])?.trimStart();
  const neverPromise = body?.startsWith("{") && body.endsWith("}") && !/\breturn\b/.test(body) || arrow && matchLiteral.test(body);
  result = literal.includes("[native code]") || !neverPromise;
  mayReturnPromiseCache.set(fn, result);
  return result;
}
var isAsyncLifecycle = (handlers) => handlers ? Array.isArray(handlers) ? handlers.some(isAsyncFunction) : isAsyncFunction(handlers) : false;

// node_modules/elysia/dist/type/shared.mjs
var sharedReferenceCaches = /* @__PURE__ */ new Set;
function clearSharedReferenceCaches() {
  for (const cache of sharedReferenceCaches)
    cache.clear();
}
var pureRefinements = /* @__PURE__ */ new WeakSet;
function pureRefine(node) {
  const refinements = typeof node === "object" && node !== null ? node["~refine"] : undefined;
  if (Array.isArray(refinements)) {
    for (const refinement of refinements)
      if (refinement && typeof refinement === "object")
        pureRefinements.add(refinement);
  }
  return node;
}
var isPureRefinement = (refinement) => pureRefinements.has(refinement);
var coerceLeafCache = /* @__PURE__ */ new Map;
function clearCoerceLeafCache() {
  coerceLeafCache.clear();
}
function copyNonEnumerable(src, target, skipKey) {
  for (const key of Object.getOwnPropertyNames(src)) {
    const desc = Object.getOwnPropertyDescriptor(src, key);
    if (!desc || desc.enumerable || key === skipKey)
      continue;
    Object.defineProperty(target, key, {
      value: desc.value,
      enumerable: false,
      writable: true,
      configurable: true
    });
  }
}
function cloneNode(node, out) {
  if (out !== node)
    return out;
  const target = {
    ...node,
    "~kind": node["~kind"]
  };
  copyNonEnumerable(node, target, "~kind");
  return Object.defineProperty(target, "~kind", noEnumerable);
}
function nonAdditionalProperties(node, seen = /* @__PURE__ */ new WeakMap, open = false, seenOpen = /* @__PURE__ */ new WeakMap, defs) {
  if (!node || typeof node !== "object")
    return node;
  defs = node.$defs ?? defs;
  const def = open && node.$ref && defs?.[node.$ref];
  if (def) {
    const r = cloneNode(def, nonAdditionalProperties(def, seen, true, seenOpen, defs));
    delete r.$id;
    return r;
  }
  const memo = open ? seenOpen : seen;
  const closed = memo.get(node);
  if (closed)
    return closed;
  memo.set(node, node);
  let out = node;
  const set = (key, value) => {
    out = cloneNode(node, out);
    out[key] = value;
  };
  const single = (key, top) => {
    const v = node[key];
    const r = nonAdditionalProperties(v, seen, top, seenOpen, defs);
    if (r !== v)
      set(key, r);
  };
  const record = (key) => {
    const children = node[key];
    let copy;
    for (const k in children) {
      const v = children[k];
      const r = nonAdditionalProperties(v, seen, false, seenOpen, defs);
      if (r !== v)
        (copy ??= { ...children })[k] = r;
    }
    if (copy)
      set(key, copy);
  };
  if (node.properties)
    record("properties");
  if (node.items && !Array.isArray(node.items))
    single("items");
  for (const key of [
    "items",
    "anyOf",
    "allOf",
    "oneOf"
  ]) {
    const arr = node[key];
    if (!Array.isArray(arr))
      continue;
    const branch = key === "allOf" || open && key !== "items";
    let copy;
    for (let i = 0;i < arr.length; i++) {
      const r = nonAdditionalProperties(arr[i], seen, branch, seenOpen, defs);
      if (r !== arr[i])
        (copy ??= [...arr])[i] = r;
    }
    if (copy)
      set(key, copy);
  }
  if (node.additionalProperties && typeof node.additionalProperties === "object")
    single("additionalProperties");
  if (node.patternProperties)
    record("patternProperties");
  if (node.$defs)
    record("$defs");
  for (const key of ["then", "else"])
    single(key, true);
  if (!open && !("additionalProperties" in node)) {
    const members = "if" in node ? [out.then, out.else] : out.allOf;
    if (Array.isArray(members)) {
      if (!("unevaluatedProperties" in node) && !members.some((member) => member?.type === "array")) {
        out = cloneNode(node, out);
        out.unevaluatedProperties = false;
      }
    } else if (node.type === "object" || node["~kind"] === "Object") {
      out = cloneNode(node, out);
      out.additionalProperties = false;
    }
  }
  memo.set(node, out);
  return out;
}

// node_modules/elysia/dist/type/validator/clean-safe.mjs
function schemaSome(schema, test, seen = /* @__PURE__ */ new WeakSet, prune, conditional = false) {
  if (!schema || typeof schema !== "object" || seen.has(schema))
    return false;
  seen.add(schema);
  if (test(schema))
    return true;
  if (prune && prune(schema))
    return false;
  const props = schema.properties;
  if (props) {
    for (const k in props)
      if ((conditional || Object.hasOwn(props, k)) && schemaSome(props[k], test, seen, prune, conditional))
        return true;
  }
  const items = schema.items;
  if (Array.isArray(items)) {
    for (const it of items)
      if (schemaSome(it, test, seen, prune, conditional))
        return true;
  } else if (items && schemaSome(items, test, seen, prune, conditional))
    return true;
  for (const k of [
    "anyOf",
    "allOf",
    "oneOf"
  ]) {
    const arr = schema[k];
    if (Array.isArray(arr)) {
      for (const x of arr)
        if (schemaSome(x, test, seen, prune, conditional))
          return true;
    }
  }
  if (schema.additionalProperties && typeof schema.additionalProperties === "object" && schemaSome(schema.additionalProperties, test, seen, prune, conditional))
    return true;
  if (schema.not && schemaSome(schema.not, test, seen, prune, conditional))
    return true;
  if (conditional) {
    for (const k of [
      "if",
      "then",
      "else"
    ])
      if (schema[k] && schemaSome(schema[k], test, seen, prune, true))
        return true;
  }
  const pp = schema.patternProperties;
  if (pp) {
    for (const k in pp)
      if (schemaSome(pp[k], test, seen, prune, conditional))
        return true;
  }
  return false;
}
var hasClosedObject = (schema) => schemaSome(schema, (node) => node.additionalProperties === false);
var notStripped = /* @__PURE__ */ new TypeError;
function keptKeys(cleaned, value) {
  if (cleaned === value || cleaned === null || typeof cleaned !== "object")
    return value;
  const isArray = Array.isArray(cleaned);
  if (!isArray && !isPlainObject(cleaned))
    return value;
  if (value === null || typeof value !== "object" || isArray !== Array.isArray(value))
    throw notStripped;
  if (isArray) {
    if (cleaned.length !== value.length)
      throw notStripped;
    return cleaned.map((item, i) => keptKeys(item, value[i]));
  }
  const kept = {};
  for (const key in cleaned) {
    if (key === "__proto__")
      throw notStripped;
    const property = keptKeys(cleaned[key], value[key]);
    if (property !== undefined)
      kept[key] = property;
  }
  return kept;
}
function stripRejected(clean, value) {
  try {
    const cleaned = clean(value);
    if (cleaned !== value)
      return keptKeys(cleaned, value);
  } catch {}
}

// node_modules/elysia/dist/type/utils.mjs
var prunePrimitive = (node) => ("~elyTyp" in node) && primitiveElysiaTypes.has(node["~elyTyp"]);
var refTarget = (node) => node.$ref && node.$defs ? node.$defs[node.$ref] : undefined;
function hasProperty(key, schema) {
  if (!schema)
    return false;
  const seen = /* @__PURE__ */ new WeakSet;
  const test = (node) => {
    if (key in node)
      return true;
    const target = refTarget(node);
    return target ? schemaSome(target, test, seen, prunePrimitive) : false;
  };
  return schemaSome(schema, test, seen, prunePrimitive);
}

// node_modules/elysia/dist/validator/index.mjs
var Validator = class Validator {
  constructor() {
    this.isAsync = true;
    this.mayReturnPromise = false;
  }
  static reference(schema, models) {
    if (typeof schema !== "string")
      return schema;
    if (models && schema in models)
      return models[schema];
    throw new Error(`Schema reference "${schema}" not found in models`);
  }
  static create(name, options) {
    if (name == null) {
      if (!options?.schemas?.length)
        return;
      name = options.schemas[0];
      options = {
        ...options,
        schemas: options.schemas.slice(1)
      };
    }
    const schema = Validator.reference(name, options?.models);
    if (options?.schemas?.some((v) => typeof v === "string")) {
      const models = options.models;
      options = {
        ...options,
        schemas: options.schemas.map((v) => Validator.reference(v, models))
      };
    }
    if (schema != null && typeof schema.Check === "function" && "evaluateResult" in schema && !("~standard" in schema))
      throw new Error("[Elysia] Compiled schema detected. Please pass t.Schema instead.");
    let isIntersectable = false;
    if (options?.schemas?.length)
      if ("~kind" in schema && options.schemas.every((v) => ("~kind" in v) || ("~elyAcl" in v)))
        isIntersectable = true;
      else
        return new MultiValidator(schema, options);
    if ("~kind" in schema || "~elyAcl" in schema) {
      const skipCache = options?.normalize === false || !!options?.sanitize;
      const aot = options?.aot;
      const slot = options?.slot;
      const normalizeKey = (options?.normalize === "typebox" ? "typebox" : "") + (slot?.startsWith("response") ? "\x00r" : "") + (options?.eager ? "\x00e" : "");
      const appHasFrozen = !!aot && !!slot && Compiled.hasValidator(aot.method, aot.path, slot, options?.app?.["~programId"]);
      const appSpecific = appHasFrozen || inAotBuild();
      const app = options?.app;
      const bypassCache = !!aot && !!slot && inAotBuild() || appHasFrozen && options?.normalize !== "typebox" || appSpecific && !app;
      let cache = appSpecific ? app ? tbCaches.get(app) : undefined : tbCache;
      if (!isIntersectable && !skipCache && !bypassCache && cache) {
        const cached = cache.get(schema, options?.coerces, normalizeKey, options?.models);
        if (cached)
          return cached;
      } else if (!cache && !bypassCache) {
        const created = new TypeBoxValidatorCache;
        cache = created;
        if (appSpecific && app)
          tbCaches.set(app, created);
        else
          tbCache = created;
      }
      const validator = new TypeBoxValidator(schema, options, typeof name === "string" ? name : undefined, isIntersectable);
      if (!isIntersectable && !skipCache && !bypassCache)
        cache.set(schema, options?.coerces, validator, normalizeKey, options?.models);
      return validator;
    }
    if ("~standard" in schema)
      return new StandardValidator(schema);
    throw new Error("Elysia Validator support only TypeBox and Standard Schema");
  }
  static response(schema, options) {
    if (schema == null) {
      if (!options?.schemas?.length)
        return;
      schema = options.schemas[0];
      options = {
        ...options,
        schemas: options.schemas.slice(1)
      };
    }
    schema = Validator.reference(schema, options?.models);
    const responseSlot = (status) => options?.aot ? `response:${status}` : undefined;
    if (isSingleSchema(schema))
      return new Map([[200, Validator.create(schema, {
        ...options,
        slot: responseSlot(200),
        schemas: options?.schemas?.map((s) => toStatusBased(s)[200])?.filter(Boolean)
      })]]);
    const entries = Object.entries(schema);
    return new Map(entries.map(([k, v]) => [+k, v instanceof Validator ? v : Validator.create(v, {
      ...options,
      slot: responseSlot(k),
      schemas: options?.schemas?.map((s) => toStatusBased(s)[k])?.filter(Boolean)
    })]));
  }
  static clear() {
    tbCache?.clear();
    tbCaches = /* @__PURE__ */ new WeakMap;
    clearCoerceLeafCache();
    clearSharedReferenceCaches();
  }
};
var toStatusBased = (schema) => isSingleSchema(schema) ? { 200: schema } : schema;
var isAsyncStandardSchema = (schema) => isAsyncFunction(schema["~standard"].validate);
var asyncStandardSchemaError = () => /* @__PURE__ */ new Error("[Elysia] An asynchronous Standard Schema was used where only synchronous validation is supported.");
var StandardValidator = class extends Validator {
  #validate;
  constructor(schema) {
    super();
    this.mayReturnPromise = true;
    this.#validate = schema["~standard"].validate;
    this.isAsync = isAsyncStandardSchema(schema);
  }
  #sync(value) {
    const q = this.#validate(value);
    if (typeof q?.then === "function")
      throw asyncStandardSchemaError();
    return q;
  }
  Check(value) {
    return "value" in this.#sync(value);
  }
  Errors(value) {
    return this.#sync(value).issues ?? [];
  }
  EncodeFrom(value) {
    return this.From(value);
  }
  From(value, type, allowAsync = this.isAsync) {
    const q = this.#validate(value);
    if (typeof q?.then === "function") {
      if (!allowAsync)
        throw asyncStandardSchemaError();
      return Promise.resolve(q).then((resolved) => {
        if ("issues" in resolved)
          throw new ValidationError(type, value, resolved.issues);
        return resolved.value;
      });
    }
    if (q.issues)
      throw new ValidationError(type, value, q.issues);
    return q.value;
  }
};
var MultiValidator = class MultiValidator extends Validator {
  #schemas;
  #codecs;
  #hasDefaults;
  #stripsRejected;
  #asyncMembers;
  constructor(schema, options) {
    super();
    this.isAsync = false;
    let typeboxObjects;
    const schemas = [schema].concat(options.schemas);
    const codecs = [];
    const hasDefaults = [];
    const stripsRejected = [];
    const asyncMembers = [];
    const shouldClose = options?.normalize === false;
    const compileMember = (rawSchema, hd) => {
      rawSchema = TypeBoxValidator.own(rawSchema);
      let coercedSchema = applyCoercions(rawSchema, options?.coerces);
      if (shouldClose)
        coercedSchema = nonAdditionalProperties(coercedSchema);
      const compiled = Compile(coercedSchema);
      codecs.push(HasCodec(coercedSchema));
      hasDefaults.push(hd);
      stripsRejected.push(!shouldClose && hasClosedObject(coercedSchema));
      if (TypeBoxValidator.isAsyncMember(coercedSchema, compiled)) {
        this.isAsync = true;
        asyncMembers.push(Validator.create(rawSchema, {
          coerces: options?.coerces,
          normalize: options?.normalize,
          models: options?.models,
          sanitize: options?.sanitize
        }));
      } else
        asyncMembers.push(null);
      return compiled;
    };
    for (let i = 0;i < schemas.length; i++) {
      const schema = schemas[i];
      const isTypeBox = "~kind" in schema;
      if (!isTypeBox && !("~standard" in schema))
        throw new Error("Elysia Validator support only TypeBox and Standard Schema");
      if (isTypeBox)
        if (schema["~kind"] === "Object") {
          typeboxObjects ??= [];
          typeboxObjects.push(schema);
          schemas.splice(i, 1);
          i--;
        } else
          schemas[i] = compileMember(schema, hasProperty("default", schema));
      else {
        this.mayReturnPromise = true;
        if (isAsyncStandardSchema(schema))
          this.isAsync = true;
        codecs.push(false);
        hasDefaults.push(false);
        stripsRejected.push(false);
        asyncMembers.push(null);
      }
    }
    if (typeboxObjects)
      schemas.push(compileMember(Intersect(typeboxObjects), typeboxObjects.some((s) => hasProperty("default", s))));
    this.#schemas = schemas;
    this.#codecs = codecs;
    this.#hasDefaults = hasDefaults;
    this.#stripsRejected = stripsRejected;
    this.#asyncMembers = asyncMembers;
  }
  static #merge(snapshot, result) {
    if (snapshot === undefined)
      return result;
    if (Array.isArray(snapshot) && Array.isArray(result)) {
      snapshot.push(...result);
      return snapshot;
    }
    if (typeof snapshot === "object" && typeof result === "object")
      return assignOwn(snapshot, result);
    throw new Error("Unable to merged value with different type");
  }
  static #syncStandard(schema, value) {
    const q = schema["~standard"].validate(value);
    if (typeof q?.then === "function")
      throw asyncStandardSchemaError();
    return q;
  }
  Check(value) {
    for (let i = 0;i < this.#schemas.length; i++) {
      const validator = this.#schemas[i];
      if ("~standard" in validator) {
        if (MultiValidator.#syncStandard(validator, value).issues)
          return false;
        continue;
      }
      const compiled = validator;
      if (!this.#codecs[i]) {
        if (!compiled.Check(value))
          return false;
        continue;
      }
      try {
        compiled.Decode(value);
      } catch {
        return false;
      }
    }
    return true;
  }
  Errors(value) {
    const errors = [];
    for (const schema of this.#schemas)
      if ("~standard" in schema) {
        const issues = MultiValidator.#syncStandard(schema, value).issues;
        if (issues)
          errors.push(...issues);
      } else
        errors.push(...schema.Errors(value));
    return errors;
  }
  #cloneForMember(value) {
    return this.#schemas.length > 1 && value !== null && typeof value === "object" ? Clone(value) : value;
  }
  EncodeFrom(value) {
    return this.From(value);
  }
  From(value, type, allowAsync = this.isAsync) {
    return this.#fromLoop(value, 0, undefined, type, allowAsync);
  }
  #fromLoop(value, start, snapshot, type, allowAsync = this.isAsync) {
    for (let i = start;i < this.#schemas.length; i++) {
      const validator = this.#schemas[i];
      if ("~standard" in validator) {
        const q = validator["~standard"].validate(value);
        if (typeof q?.then === "function") {
          if (!allowAsync)
            throw asyncStandardSchemaError();
          return Promise.resolve(q).then((resolved) => {
            if (resolved.issues)
              throw new ValidationError(type, value, resolved.issues);
            return this.#fromLoop(value, i + 1, MultiValidator.#merge(snapshot, resolved.value), type, allowAsync);
          });
        }
        if (q.issues)
          throw new ValidationError(type, value, q.issues);
        snapshot = MultiValidator.#merge(snapshot, q.value);
        continue;
      }
      const asyncTbv = this.#asyncMembers[i];
      if (asyncTbv) {
        if (!allowAsync)
          throw asyncStandardSchemaError();
        return asyncTbv.FromAsync(this.#cloneForMember(value), type).then((result) => this.#fromLoop(value, i + 1, MultiValidator.#merge(snapshot, result), type, allowAsync));
      }
      const compiled = validator;
      let v = this.#cloneForMember(value);
      if (this.#hasDefaults[i])
        v = compiled.Default(v);
      let memberValue;
      if (this.#codecs[i])
        try {
          memberValue = compiled.Clean(compiled.Decode(v));
        } catch {
          throw new ValidationError(type, value, () => compiled.Errors(value));
        }
      else {
        if (!compiled.Check(v)) {
          const stripped = this.#stripsRejected[i] ? stripRejected((v) => compiled.Clean(structuredClone(v)), v) : undefined;
          if (stripped === undefined || !compiled.Check(stripped))
            throw new ValidationError(type, value, () => compiled.Errors(v));
          v = stripped;
        }
        memberValue = compiled.Clean(v);
      }
      snapshot = MultiValidator.#merge(snapshot, memberValue);
    }
    return snapshot;
  }
};
var tbCache;
var tbCaches = /* @__PURE__ */ new WeakMap;

// node_modules/elysia/dist/context.mjs
var contextCache = /* @__PURE__ */ new WeakMap;
var sharedEmptyDecorator = null;
var sharedEmptyContext = null;
var defer = {
  configurable: true,
  get() {
    const queue = this["~afterResponse"] ??= [];
    const append = (fn) => queue.push(fn);
    Object.defineProperty(this, "defer", { value: append });
    return append;
  }
};
var Decorator = class {
};
Object.defineProperty(Decorator.prototype, "defer", defer);
function decoratorMembers(members) {
  for (const key of dangerousKeys)
    delete members[key];
  for (const key of Reflect.ownKeys(members))
    markSingletons(members[key], 0);
  return members;
}
function clearContextCache(app) {
  if (app !== undefined) {
    contextCache.delete(app);
    return;
  }
  contextCache = /* @__PURE__ */ new WeakMap;
  sharedEmptyDecorator = null;
  sharedEmptyContext = null;
}
function buildEmptyContext(members, headers = null) {
  const immutableHeaders = headers !== null && Object.isFrozen(headers);

  class Context extends Decorator {
    constructor(request) {
      super();
      this.request = request;
      if (immutableHeaders)
        this.set = {
          headers,
          status: undefined,
          cookie: undefined
        };
      else
        this.set = {
          headers: headers === null ? new EmptyObject : Object.assign(new EmptyObject, headers),
          status: undefined,
          cookie: undefined
        };
    }
  }
  Object.assign(Context.prototype, decoratorMembers(members));
  return Context;
}
var emptyMembers = {
  status,
  problem,
  redirect
};
function contextMembers(app) {
  const ext = app["~ext"];
  if (!ext?.decorator && !ext?.store)
    return emptyMembers;
  return {
    ...ext.decorator,
    store: ext.store,
    status,
    problem,
    redirect
  };
}
function createContext(app) {
  const cached = contextCache.get(app);
  if (cached)
    return cached;
  const ext = app["~ext"];
  const adapter = app["~config"]?.adapter;
  const headers = ext?.headers && isNotEmpty(ext.headers) ? Object.assign(nullObject(), ext.headers) : null;
  if (headers && (!adapter || adapter.response.supportsDefaultHeaderSink)) {
    Object.defineProperty(headers, "\x00", { value: headers });
    Object.freeze(headers);
  }
  const context = headers === null && !ext?.decorator && !ext?.store ? sharedEmptyContext ??= buildEmptyContext(emptyMembers) : buildEmptyContext(contextMembers(app), headers);
  contextCache.set(app, context);
  return context;
}

// node_modules/elysia/dist/generation.mjs
var frozenRootOf = (root) => root["~generation"] ?? root;
var resolvedTraceOf = (root) => frozenRootOf(root)["~ext"]?.capability?.trace?.provider;
var traceCapabilityRequired = "[Elysia] .trace() requires the trace capability: import { trace } from 'elysia/trace' and .use(trace())";
var resolvedWsOf = (root) => {
  const frozen = frozenRootOf(root);
  const provider = frozen["~ext"]?.capability?.ws?.provider;
  if (!provider)
    return;
  return {
    provider,
    config: frozen["~wsConfig"]
  };
};
var wsCapabilityRequired = "[Elysia] .ws() requires the WebSocket capability: import { websocket } from 'elysia/websocket' and .use(websocket())";

// node_modules/elysia/dist/cookie/crypto.mjs
var removeTrailingEquals = /=+$/g;
var algorithm = {
  name: "HMAC",
  hash: "SHA-256"
};
var encoder = new TextEncoder;
var _nodeCrypto;
function nodeCrypto() {
  try {
    _nodeCrypto ??= globalThis.process?.getBuiltinModule?.("node:crypto");
  } catch {}
  return _nodeCrypto;
}
var bunCryptoHasher = (() => {
  const hasher = globalThis.Bun?.CryptoHasher;
  if (typeof hasher !== "function" || typeof hasher.prototype?.copy !== "function")
    return;
  return hasher;
})();
var hmacProvider = bunCryptoHasher ? "bun" : typeof nodeCrypto()?.createHmac === "function" ? "node" : "subtle";
var hasSyncHmac = hmacProvider !== "subtle";
function coerceValue(val) {
  if (typeof val === "object")
    return JSON.stringify(val);
  if (typeof val !== "string")
    return val + "";
  return val;
}
var bunHasherCache = /* @__PURE__ */ new Map;
var bunHasherVerified = false;
function signCookieBun(val, secret) {
  if (!bunHasherVerified) {
    if (new bunCryptoHasher("sha256", "elysia").update("probe").digest("base64") !== "bzs6y9cVmkYub8fplSKaOuuqMqJlDwhMypFT/jSdCEk=")
      throw new Error("Bun.CryptoHasher failed the HMAC self-test, refusing to sign or verify cookies");
    bunHasherVerified = true;
  }
  let keyed = bunHasherCache.get(secret);
  if (!keyed) {
    if (bunHasherCache.size >= 256)
      evictOldestHalf(bunHasherCache);
    bunHasherCache.set(secret, keyed = new bunCryptoHasher("sha256", secret));
  }
  return `${val}.${keyed.copy().update(val).digest("base64").replace(removeTrailingEquals, "")}`;
}
var signCookieNode = (val, secret) => `${val}.${nodeCrypto().createHmac("sha256", secret).update(val).digest("base64").replace(removeTrailingEquals, "")}`;
var signCookieSyncImpl = hmacProvider === "bun" ? signCookieBun : signCookieNode;
var keyCache = /* @__PURE__ */ new Map;
function importSecretKey(secret) {
  let key = keyCache.get(secret);
  if (key) {
    if (keyCache.size >= 256) {
      keyCache.delete(secret);
      keyCache.set(secret, key);
    }
    return key;
  }
  if (keyCache.size >= 256)
    evictOldestHalf(keyCache);
  key = crypto.subtle.importKey("raw", encoder.encode(secret), algorithm, false, ["sign"]);
  key.catch(() => {
    if (keyCache.get(secret) === key)
      keyCache.delete(secret);
  });
  keyCache.set(secret, key);
  return key;
}
async function signCookieSubtle(val, secret) {
  const hmacBuffer = await crypto.subtle.sign("HMAC", await importSecretKey(secret), encoder.encode(val));
  return `${val}.${btoa(String.fromCharCode(...new Uint8Array(hmacBuffer))).replace(removeTrailingEquals, "")}`;
}
var deriveSignKey = (secret, name) => `${name.length}\x00${name}${secret}`;
async function signCookie(val, secret, name) {
  val = coerceValue(val);
  if (!secret?.trim())
    throw new TypeError("Secret key must be provided");
  if (name !== undefined)
    secret = deriveSignKey(secret, name);
  if (hasSyncHmac)
    return signCookieSyncImpl(val, secret);
  return signCookieSubtle(val, secret);
}
function signCookieSync(val, secret, name) {
  val = coerceValue(val);
  if (!secret?.trim())
    throw new TypeError("Secret key must be provided");
  if (!hasSyncHmac)
    throw new Error("signCookieSync called without a sync HMAC available");
  if (name !== undefined)
    secret = deriveSignKey(secret, name);
  return signCookieSyncImpl(val, secret);
}
async function unsignCookie(input, secret, name) {
  if (typeof input !== "string")
    throw new TypeError("Signed cookie string must be provided.");
  const dot = input.lastIndexOf(".");
  if (dot === -1) {
    if (secret === null)
      return input;
    return false;
  }
  const tentativeValue = input.slice(0, dot);
  if (!secret?.trim())
    return false;
  return constantTimeEqual(await signCookie(tentativeValue, secret, name), input) ? tentativeValue : false;
}
function unsignCookieSync(input, secret, name) {
  if (typeof input !== "string")
    throw new TypeError("Signed cookie string must be provided.");
  const dot = input.lastIndexOf(".");
  if (dot === -1) {
    if (secret === null)
      return input;
    return false;
  }
  const tentativeValue = input.slice(0, dot);
  if (!secret?.trim())
    return false;
  return constantTimeEqual(signCookieSync(tentativeValue, secret, name), input) ? tentativeValue : false;
}
function unsignWithSecretsSync(name, value, secrets, legacy) {
  if (typeof value !== "string")
    throw InvalidCookie.signature(name);
  for (let pass = 0;pass < 2; pass++) {
    const bound = pass === 0 ? name : undefined;
    if (typeof secrets === "string") {
      const temp = unsignCookieSync(value, secrets, bound);
      if (temp !== false)
        return temp;
    } else if (Array.isArray(secrets))
      for (let i = 0;i < secrets.length; i++) {
        const temp = unsignCookieSync(value, secrets[i], bound);
        if (temp !== false)
          return temp;
      }
    if (!legacy)
      break;
  }
  throw InvalidCookie.signature(name);
}
async function unsignWithSecrets(name, value, secrets, legacy) {
  if (typeof value !== "string")
    throw InvalidCookie.signature(name);
  for (let pass = 0;pass < 2; pass++) {
    const bound = pass === 0 ? name : undefined;
    if (typeof secrets === "string") {
      const temp = await unsignCookie(value, secrets, bound);
      if (temp !== false)
        return temp;
    } else if (Array.isArray(secrets))
      for (let i = 0;i < secrets.length; i++) {
        const temp = await unsignCookie(value, secrets[i], bound);
        if (temp !== false)
          return temp;
      }
    if (!legacy)
      break;
  }
  throw InvalidCookie.signature(name);
}
var rawJsonValue = /* @__PURE__ */ new WeakMap;
function maybeJsonDecode(value) {
  if (typeof value === "string" && value.length > 1) {
    const starts = value.charCodeAt(0);
    const ends = value.charCodeAt(value.length - 1);
    if (starts === 123 && ends === 125 || starts === 91 && ends === 93)
      try {
        const parsed = JSON.parse(value);
        if (parsed !== null && typeof parsed === "object")
          rawJsonValue.set(parsed, value);
        return parsed;
      } catch {}
  }
  return value;
}
function resolvePendingCookie(entry, name, set) {
  const value = entry.value;
  let decoded;
  try {
    if (typeof value !== "string")
      throw InvalidCookie.signature(name);
    if (!hasSyncHmac)
      throw new Error(`sync HMAC not missing on "${name}"`);
    decoded = unsignWithSecretsSync(name, value, entry["~unsign"], !entry["~strict"]);
  } catch (error) {
    if (!set?.["~forgedAbsent"] || !(error instanceof InvalidCookie))
      throw error;
    entry.value = entry["~unsign"] = undefined;
    return;
  }
  const resolvedValue = maybeJsonDecode(decoded);
  entry.value = resolvedValue;
  if (resolvedValue !== null && typeof resolvedValue === "object") {
    const raw = rawJsonValue.get(resolvedValue);
    entry["~raw"] = raw !== undefined ? raw : JSON.stringify(resolvedValue);
  }
  entry["~unsign"] = undefined;
}

// node_modules/elysia/dist/cookie/config.mjs
var ATTRIBUTE_KEYS = new Set([
  "domain",
  "expires",
  "httpOnly",
  "maxAge",
  "path",
  "priority",
  "sameSite",
  "secure",
  "partitioned"
]);
function getAttributes(source) {
  if (!source)
    return;
  let out;
  for (const key of Object.keys(source))
    if (ATTRIBUTE_KEYS.has(key))
      (out ??= nullObject())[key] = source[key];
  return out;
}
var hasUsableSecret = (secrets) => Array.isArray(secrets) ? secrets.some((s) => !!s?.trim()) : !!secrets?.trim();
var emptyGathered = () => ({
  config: nullObject(),
  fields: nullObject()
});
function comparableConfig(config) {
  const out = nullObject();
  for (const key of Object.keys(config).sort())
    if (key !== "sign" && key !== "~unset")
      out[key] = key === "secrets" ? listKey(config[key]) : config[key];
  return out;
}
var signlessKey = (from) => {
  const fields = nullObject();
  for (const name of Object.keys(from.fields).sort()) {
    const field = comparableConfig(from.fields[name]);
    if (Object.keys(field).length)
      fields[name] = field;
  }
  return JSON.stringify([comparableConfig(from.config), fields]);
};
var badRefError = () => /* @__PURE__ */ new Error("[Elysia] Cookie schema `$ref` is unresolvable or ambiguous; use a model name or `$id` instead");
var listKey = (value) => JSON.stringify(typeof value === "string" ? [value] : value);
function foldConfig(into, config) {
  for (const key in config) {
    const value = config[key];
    const prev = into[key];
    if (value === undefined)
      continue;
    if (prev === undefined)
      into[key] = value;
    else if (key === "sign")
      into.sign = prev === true || value === true || [].concat(prev, value);
    else if ((key === "secrets" || key === "legacySignature") && listKey(prev) !== listKey(value))
      throw new Error(`[Elysia] Merged cookie schemas disagree on \`${key}\``);
  }
}
function fieldCodec(schema) {
  const encode = schema?.["~codec"]?.encode;
  if (encode)
    return encode;
  let found;
  for (const member of schema?.anyOf ?? []) {
    const kind = member?.["~kind"];
    if (kind === "Null" || kind === "Undefined")
      continue;
    const codec = fieldCodec(member);
    if (!codec || found)
      return;
    found = codec;
  }
  return found;
}
function compileCookieConfig(routeSchema, appConfig, models, schemas) {
  const roots = [routeSchema, ...(schemas ?? []).map((schema) => schema?.cookie).reverse()].map((schema) => typeof schema === "string" ? models?.[schema] : schema);
  let findTargets;
  const resolve = (name) => (findTargets ??= refTargets(roots, models))(name);
  const gather = (schema, into, field, path) => {
    if (!schema || path.has(schema))
      return;
    path.add(schema);
    const ref = schema.$ref;
    const targets = typeof ref === "string" ? [...resolve(ref)] : [ref];
    if (typeof ref === "string" && !targets.length || schema.$dynamicRef !== undefined || schema.$recursiveRef !== undefined)
      throw badRefError();
    if (field === undefined) {
      foldConfig(into.config, schema.config);
      for (const name in schema.properties)
        gather(schema.properties[name], into, name, /* @__PURE__ */ new Set);
    } else {
      if (typeof ref !== "string")
        (into.schemas ??= nullObject())[field] ??= schema;
      if (schema.config)
        foldConfig(into.fields[field] ??= nullObject(), schema.config);
    }
    if (targets.length > 1) {
      let first;
      for (const target of targets) {
        const from = emptyGathered();
        gather(target, from, field, path);
        if ((first ??= signlessKey(from)) !== signlessKey(from))
          throw badRefError();
        foldConfig(into.config, from.config);
        for (const name in from.schemas)
          (into.schemas ??= nullObject())[name] ??= from.schemas[name];
        for (const name in from.fields)
          foldConfig(into.fields[name] ??= nullObject(), from.fields[name]);
      }
    } else
      gather(targets[0], into, field, path);
    for (const key of compositionKeys)
      if (Array.isArray(schema[key]))
        for (const member of schema[key])
          gather(member, into, field, path);
    if (schema["~kind"] === "Deferred")
      for (const operand of [].concat(schema.parameters?.[0]))
        gather(operand, into, field, path);
    path.delete(schema);
  };
  const route = emptyGathered();
  for (const root of roots)
    gather(root, route, undefined, /* @__PURE__ */ new Set);
  const routeConfig = route.config;
  const fieldConfigs = route.fields;
  const appAttributes = getAttributes(appConfig);
  const routeAttributes = getAttributes(routeConfig);
  const defaults = appAttributes && routeAttributes ? {
    ...appAttributes,
    ...routeAttributes
  } : appAttributes ?? routeAttributes ?? nullObject();
  if (!defaults.path)
    defaults.path = "/";
  const rawSign = routeConfig.sign ?? appConfig?.sign;
  let globalSign;
  if (rawSign === undefined)
    globalSign = undefined;
  else if (rawSign === true)
    globalSign = true;
  else if (Array.isArray(rawSign))
    globalSign = rawSign.length ? rawSign : undefined;
  else
    globalSign = [rawSign];
  const globalSecrets = routeConfig.secrets !== undefined ? routeConfig.secrets : appConfig?.secrets;
  const fields = nullObject();
  let hasSign = false;
  for (const name in fieldConfigs) {
    const config = fieldConfigs[name];
    const sign = config.secrets != null || config.sign === true || config["~unset"] === true;
    if (sign)
      hasSign = true;
    fields[name] = {
      secrets: config.secrets,
      sign,
      defaults: getAttributes(config),
      legacySignature: config.legacySignature
    };
  }
  if (globalSign !== undefined)
    hasSign = true;
  if (hasSign) {
    if (globalSign !== undefined && !hasUsableSecret(globalSecrets)) {
      const fieldsWithOwnSecrets = /* @__PURE__ */ new Set;
      for (const name in fields)
        if (hasUsableSecret(fields[name].secrets))
          fieldsWithOwnSecrets.add(name);
      const fieldKeys = Object.keys(fields);
      if (globalSign === true ? fieldKeys.length === 0 || fieldKeys.some((n) => !fieldsWithOwnSecrets.has(n)) : globalSign.some((n) => !fieldsWithOwnSecrets.has(n)))
        throw InvalidCookie.secret();
    }
    for (const name in fields)
      if (fields[name].sign && !hasUsableSecret(fields[name].secrets) && !hasUsableSecret(globalSecrets))
        throw InvalidCookie.secret(name);
  }
  let encode;
  for (const name in route.schemas) {
    const codec = fieldCodec(route.schemas[name]);
    if (codec)
      (encode ??= nullObject())[name] = codec;
  }
  return {
    defaults,
    encode,
    fields,
    globalSign,
    globalSignSet: Array.isArray(globalSign) ? new Set(globalSign) : undefined,
    globalSecrets,
    hasSign,
    verify: appConfig?.verify ?? "lazy",
    legacySignature: (routeConfig.legacySignature ?? appConfig?.legacySignature) !== false
  };
}
var acceptsLegacySignature = (name, config) => config.fields[name]?.legacySignature ?? config.legacySignature;
function resolveSignSecrets(name, config) {
  const field = config.fields[name];
  if (field?.sign)
    return field.secrets ?? config.globalSecrets;
  if (config.globalSign === true || config.globalSignSet?.has(name) === true)
    return hasUsableSecret(config.globalSecrets) ? config.globalSecrets : "";
}
function isCookieSigned(name, config) {
  const secrets = resolveSignSecrets(name, config);
  if (secrets !== undefined && (config.fields[name]?.sign || config.globalSecrets !== undefined))
    return {
      signed: true,
      secrets
    };
  if (config.fields[name]?.sign || config.globalSign === true || config.globalSignSet?.has(name) === true)
    throw InvalidCookie.secret();
  return { signed: false };
}

// node_modules/elysia/dist/validator/route.mjs
var isTb = (schema) => ("~kind" in schema);
function pickMerge(schemas, key) {
  if (!schemas)
    return;
  const result = [];
  for (let i = 0;i < schemas.length; i++) {
    const v = schemas[i][key];
    if (v)
      result.push(v);
  }
  return result;
}
var FILE_TYPES = [ELYSIA_TYPES.File, ELYSIA_TYPES.Files];
var coerceFile = (schema) => schema["~elyTyp"] === ELYSIA_TYPES.Form || mayHaveFileType(schema) && hasTypes(FILE_TYPES, schema) ? coerceFormData() : coerceBody();
var SLOTS = [
  ["body", coerceFile],
  ["headers", coerceStringToStructure],
  ["query", coerceQuery],
  ["params", coerceRoot],
  ["cookie", coerceStringToStructure]
];
var RouteValidator = class {
  constructor(route, options) {
    if (!route)
      return;
    const mergeSchemas = options?.schemas;
    for (const [slot, coerce] of SLOTS) {
      const merge = pickMerge(mergeSchemas, slot);
      if (!route[slot] && !merge?.length)
        continue;
      const reference = Validator.reference(route[slot] ?? merge[0], options?.models);
      const tb = isTb(reference) ? reference : merge?.find(isTb);
      const coerces = tb ? coerce(tb) : undefined;
      this[slot] = Validator.create(route[slot], {
        ...options,
        slot,
        schemas: merge,
        coerces
      });
    }
    const responseMerge = pickMerge(mergeSchemas, "response");
    this.response = Validator.response(route.response, {
      ...options,
      schemas: responseMerge
    });
  }
};

// node_modules/elysia/dist/compile/handler/reconstruct.mjs
var Reconstruct = class {
  static validator(hook, root, method, path, liveOnly = false) {
    const frozenRoot = frozenRootOf(root);
    if (!liveOnly && !isBridgeLive()) {
      const frozen = frozenRouteValidator(hook, root, method, path);
      if (frozen)
        return frozen;
    }
    try {
      return new RouteValidator(hook, {
        models: frozenRoot["~ext"]?.models,
        app: root,
        normalize: frozenRoot["~config"]?.normalize,
        sanitize: frozenRoot["~config"]?.sanitize,
        schemas: hook?.schemas,
        aot: liveOnly ? undefined : {
          method,
          path
        },
        eager: frozenRoot["~config"]?.precompile
      });
    } catch (error) {
      if (!isBridgeNotInitialized(error))
        throw error;
      if (liveOnly)
        throw new Error("Route requires live compilation but the TypeBox bridge is not initialized", { cause: error });
      const frozen = frozenRouteValidator(hook, root, method, path);
      if (frozen)
        return frozen;
      throw error;
    }
  }
  static cookie(hook, root) {
    const frozenRoot = frozenRootOf(root);
    return compileCookieConfig(hook?.cookie, frozenRoot["~config"]?.cookie, frozenRoot["~ext"]?.models, hook?.schemas);
  }
  static trace(hook, root) {
    const traceHandlers = hook?.trace;
    if (!traceHandlers)
      return;
    if (!traceHandlers.length)
      return traceHandlers;
    const provider = resolvedTraceOf(root);
    if (!provider)
      throw new Error(traceCapabilityRequired);
    return traceHandlers.map((fn) => provider.createTracer(fn));
  }
};

// node_modules/elysia/dist/compile/jit-probe.mjs
var armed = false;
var reasons = /* @__PURE__ */ new Set;
var JITProbe = class {
  static record(reason) {
    if (!armed)
      return;
    reasons.add(reason);
  }
  static begin() {
    armed = true;
    reasons.clear();
  }
  static end() {
    armed = false;
    const fired = [...reasons];
    reasons.clear();
    return {
      jit: fired.length === 0,
      reasons: fired
    };
  }
};

// node_modules/elysia/dist/compile/lexer.mjs
var prefixKeywords = new Set([
  "await",
  "case",
  "delete",
  "do",
  "else",
  "extends",
  "in",
  "instanceof",
  "new",
  "of",
  "return",
  "throw",
  "typeof",
  "void",
  "yield"
]);
var isSpace = (char) => char === 32 || char >= 9 && char <= 13 || char >= 128 && /\s/.test(String.fromCharCode(char));
var isIdentifierStart = (char) => char >= 65 && char <= 90 || char >= 97 && char <= 122 || char === 36 || char === 95 || char >= 128 && !isSpace(char);
var isIdentifierPart = (char) => isIdentifierStart(char) || char >= 48 && char <= 57;
function opensControlHeader(tokens) {
  let keyword = tokens.length - 1;
  if (keyword > 0 && tokens[keyword].value === "await" && tokens[keyword - 1].value === "for")
    keyword--;
  if (keyword < 0)
    return false;
  const { k, value: v } = tokens[keyword];
  if (k !== "i" || v !== "if" && v !== "while" && v !== "for" && v !== "with")
    return false;
  if (keyword === 0)
    return true;
  const before = tokens[keyword - 1];
  return !(before.k === "p" && (before.value === "." || before.value === "?." || before.value === "#"));
}
function scanTokens(source) {
  const tokens = [];
  let index = 0;
  let canEndExpression = false;
  const headerParens = [];
  const skipUnicodeEscape = () => {
    index += 2;
    if (source.charCodeAt(index) === 123) {
      const end = source.indexOf("}", index + 1);
      if (end === -1)
        return false;
      index = end + 1;
      return true;
    }
    for (let digit = 0;digit < 4; digit++) {
      const hex = source.charCodeAt(index + digit);
      if (!(hex >= 48 && hex <= 57 || hex >= 65 && hex <= 70 || hex >= 97 && hex <= 102))
        return false;
    }
    index += 4;
    return true;
  };
  const scanCode = (templateExpression = false) => {
    let templateDepth = 0;
    while (index < source.length) {
      const char = source.charCodeAt(index);
      if (isSpace(char)) {
        index++;
        continue;
      }
      if (char === 92 && source.charCodeAt(index + 1) !== 117)
        return false;
      if (char === 47) {
        const next = source.charCodeAt(index + 1);
        if (next === 47) {
          index += 2;
          while (index < source.length && source.charCodeAt(index) !== 10 && source.charCodeAt(index) !== 13 && source.charCodeAt(index) !== 8232 && source.charCodeAt(index) !== 8233)
            index++;
          continue;
        }
        if (next === 42) {
          index += 2;
          while (index + 1 < source.length && !(source.charCodeAt(index) === 42 && source.charCodeAt(index + 1) === 47))
            index++;
          if (index + 1 >= source.length)
            return false;
          index += 2;
          continue;
        }
        if (!canEndExpression) {
          const previous = tokens.length ? tokens[tokens.length - 1] : undefined;
          if (previous?.k === "i" && (previous.value === "of" || previous.value === "await" || previous.value === "yield"))
            return false;
          index++;
          let escaped = false;
          let characterClass = false;
          let closed = false;
          while (index < source.length) {
            const regexChar = source.charCodeAt(index++);
            if (escaped) {
              escaped = false;
              continue;
            }
            if (regexChar === 92) {
              escaped = true;
              continue;
            }
            if (regexChar === 91)
              characterClass = true;
            else if (regexChar === 93)
              characterClass = false;
            else if (regexChar === 47 && !characterClass) {
              closed = true;
              break;
            } else if (regexChar === 10 || regexChar === 13)
              return false;
          }
          if (!closed)
            return false;
          while (isIdentifierPart(source.charCodeAt(index)))
            index++;
          canEndExpression = true;
          continue;
        }
        const previous = tokens.length ? tokens[tokens.length - 1] : undefined;
        if (previous?.k === "p" && previous.value === "}" || previous?.k === "i" && /[\n\r\u2028\u2029]/.test(source.slice(previous.at, index)))
          return false;
        tokens.push({
          k: "p",
          value: "/",
          at: index
        });
        index++;
        canEndExpression = false;
        continue;
      }
      if (char === 34 || char === 39) {
        const quote = char;
        const start = ++index;
        let escaped = false;
        while (index < source.length) {
          const stringChar = source.charCodeAt(index);
          if (escaped)
            escaped = false;
          else if (stringChar === 92)
            escaped = true;
          else if (stringChar === quote)
            break;
          else if (stringChar === 10 || stringChar === 13)
            return false;
          index++;
        }
        if (index >= source.length)
          return false;
        tokens.push({
          k: "s",
          value: source.slice(start, index),
          at: start - 1
        });
        index++;
        canEndExpression = true;
        continue;
      }
      if (char === 96) {
        index++;
        let closed = false;
        while (index < source.length) {
          const templateChar = source.charCodeAt(index);
          if (templateChar === 92) {
            index += 2;
            continue;
          }
          if (templateChar === 96) {
            index++;
            closed = true;
            break;
          }
          if (templateChar === 36 && source.charCodeAt(index + 1) === 123) {
            index += 2;
            canEndExpression = false;
            if (!scanCode(true))
              return false;
            continue;
          }
          index++;
        }
        if (!closed)
          return false;
        canEndExpression = true;
        continue;
      }
      if (isIdentifierStart(char) || char === 92 && source.charCodeAt(index + 1) === 117) {
        const start = index;
        if (char === 92) {
          if (!skipUnicodeEscape())
            return false;
        } else
          index++;
        while (index < source.length) {
          const identifierChar = source.charCodeAt(index);
          if (isIdentifierPart(identifierChar)) {
            index++;
            continue;
          }
          if (identifierChar === 92 && source.charCodeAt(index + 1) === 117) {
            if (!skipUnicodeEscape())
              return false;
            continue;
          }
          break;
        }
        const identifierText = source.slice(start, index);
        let value;
        if (!identifierText.includes("\\u"))
          value = identifierText;
        else {
          let decoded = "";
          let failed = false;
          for (let i = 0;i < identifierText.length; i++) {
            if (identifierText.charCodeAt(i) !== 92 || identifierText.charCodeAt(i + 1) !== 117) {
              decoded += identifierText[i];
              continue;
            }
            i += 2;
            let hex;
            if (identifierText.charCodeAt(i) === 123) {
              const end = identifierText.indexOf("}", i + 1);
              if (end === -1) {
                failed = true;
                break;
              }
              hex = identifierText.slice(i + 1, end);
              i = end;
            } else {
              hex = identifierText.slice(i, i + 4);
              if (hex.length !== 4) {
                failed = true;
                break;
              }
              i += 3;
            }
            const codePoint = Number.parseInt(hex, 16);
            if (!Number.isFinite(codePoint) || codePoint > 1114111) {
              failed = true;
              break;
            }
            decoded += String.fromCodePoint(codePoint);
          }
          value = failed ? undefined : decoded;
        }
        if (value === undefined)
          return false;
        canEndExpression = !prefixKeywords.has(value);
        if (!canEndExpression && tokens.length) {
          const previous = tokens[tokens.length - 1];
          canEndExpression = previous.k === "p" && (previous.value === "." || previous.value === "?." || previous.value === "#");
        }
        tokens.push({
          k: "i",
          value,
          at: start
        });
        continue;
      }
      const leadingDot = char === 46 && source.charCodeAt(index + 1) >= 48 && source.charCodeAt(index + 1) <= 57;
      if (char >= 48 && char <= 57 || leadingDot) {
        index++;
        while (isIdentifierPart(source.charCodeAt(index)))
          index++;
        if (!leadingDot && source.charCodeAt(index) === 46) {
          index++;
          while (isIdentifierPart(source.charCodeAt(index)))
            index++;
        }
        canEndExpression = true;
        continue;
      }
      if (templateExpression) {
        if (char === 123)
          templateDepth++;
        else if (char === 125) {
          if (templateDepth === 0) {
            index++;
            return true;
          }
          templateDepth--;
        }
      }
      let value = source[index];
      const pair = source.slice(index, index + 2);
      const triple = source.slice(index, index + 3);
      if (triple === "...")
        value = triple;
      else if (pair === "?." || pair === "=>" || pair === "++" || pair === "--")
        value = pair;
      if (value === "(")
        headerParens.push(opensControlHeader(tokens));
      tokens.push({
        k: "p",
        value,
        at: index
      });
      index += value.length;
      if (value !== "++" && value !== "--")
        canEndExpression = value === ")" && !headerParens.pop() || value === "]" || value === "}";
    }
    return !templateExpression;
  };
  return scanCode() ? tokens : undefined;
}

// node_modules/elysia/dist/declared-inference.mjs
var declarable = [
  "query",
  "headers",
  "body",
  "cookie",
  "set",
  "route",
  "afterResponse"
];
function declaredInference(fn) {
  if (typeof fn !== "function")
    return;
  const value = Object.getOwnPropertyDescriptor(fn, "~inference")?.value;
  if (value === null || typeof value !== "object")
    return;
  const declared = {
    query: false,
    headers: false,
    body: false,
    cookie: false,
    set: false,
    route: false
  };
  for (const field of declarable)
    if (value[field] === true)
      declared[field] = true;
  return Object.freeze(declared);
}

// node_modules/elysia/dist/sucrose.mjs
var allAccessed = Object.freeze({
  query: true,
  headers: true,
  body: true,
  cookie: true,
  set: true,
  route: true,
  afterResponse: true
});
var isAllAccessed = (i) => i.query && i.headers && i.body && i.cookie && i.set && i.route && i.afterResponse;
var DEFAULT_CACHE_LIMIT = 1024;
var globalSourceCache = /* @__PURE__ */ new Map;
var functionCaches = /* @__PURE__ */ new WeakMap;
function clearSucroseCache() {
  globalSourceCache.clear();
  getCompilerSession()?.sucroseCache.clear();
  functionCaches = /* @__PURE__ */ new WeakMap;
}
var mergeInference = (a, b) => ({
  body: a.body || b.body,
  cookie: a.cookie || b.cookie,
  headers: a.headers || b.headers,
  query: a.query || b.query,
  set: a.set || b.set,
  route: a.route || b.route,
  ...a.afterResponse || b.afterResponse ? { afterResponse: true } : {}
});
var defaultSucrose = () => ({
  query: false,
  headers: false,
  body: false,
  cookie: false,
  set: false,
  route: false
});
var emptyInference = Object.freeze(defaultSucrose());
var lineBreak = /[\n\r\u2028\u2029]/;
var channel = (value) => {
  switch (value) {
    case "query":
    case "headers":
    case "body":
    case "cookie":
    case "set":
    case "route":
      return value;
    case "defer":
      return "afterResponse";
  }
};
function computedDestructuringChannel(tokens, index, channelOf) {
  const property = tokens[index + 1];
  return property?.k === "s" && !property.value.includes("\\") && tokens[index + 2]?.value === "]" && channelOf(property.value.slice(1)) || false;
}
var thisFreeMembers = new Set("status problem redirect send publish subscribe unsubscribe close".split(" "));
function inferParameterReads(source, channelOf, strict = false) {
  if (!source || source.includes("[native code]") || source.trimStart().startsWith("class"))
    return null;
  let tokens;
  try {
    tokens = scanTokens(source);
  } catch {
    return null;
  }
  if (!tokens?.length)
    return null;
  for (const token of tokens)
    if (token.k === "s")
      token.value = `"${token.value}`;
  const keys = /* @__PURE__ */ new Set;
  const isCall = (at, grouped) => {
    while (grouped && tokens[at]?.value === ")")
      at++;
    return tokens[at]?.value === "(" || tokens[at]?.value === "?." && tokens[at + 1]?.value === "(" || /^[^\s}`]*\s*`/.test(source.slice(tokens[at - 1].at + 1, tokens[at]?.at).replace(/\\u\{\w*\}|\/\*[\s\S]*?\*\/|\/\/.*/g, ""));
  };
  const isOpaqueKey = (at) => tokens[at].value === ":" && tokens[at - 1]?.k !== "i" && tokens[at - 1]?.value !== "]";
  let arrow = -1;
  const callableStart = tokens[0].value === "async" ? 1 : 0;
  if (tokens[callableStart]?.value !== "function") {
    let parentheses = 0;
    let brackets = 0;
    let braces = 0;
    for (let i = callableStart;i < tokens.length; i++) {
      const value = tokens[i].value;
      if (value === "(")
        parentheses++;
      else if (value === ")")
        parentheses--;
      else if (value === "[")
        brackets++;
      else if (value === "]")
        brackets--;
      else if (value === "{") {
        if (parentheses === 0 && brackets === 0 && braces === 0)
          break;
        braces++;
      } else if (value === "}")
        braces--;
      else if (value === "=>" && parentheses === 0 && brackets === 0 && braces === 0) {
        arrow = i;
        break;
      }
    }
  }
  let parameterStart = -1;
  let parameterEnd = -1;
  let bodyStart = -1;
  if (arrow !== -1) {
    bodyStart = arrow + 1;
    if (tokens[arrow - 1]?.value === ")") {
      let depth = 1;
      for (let i = arrow - 2;i >= 0; i--)
        if (tokens[i].value === ")")
          depth++;
        else if (tokens[i].value === "(" && --depth === 0) {
          parameterStart = i + 1;
          parameterEnd = arrow - 1;
          break;
        }
    } else {
      parameterStart = arrow - 1;
      parameterEnd = arrow;
    }
  } else {
    let brackets = 0;
    for (let i = 0;i < tokens.length; i++) {
      const value = tokens[i].value;
      if (value === "[")
        brackets++;
      else if (value === "]")
        brackets--;
      else if (value === "(" && brackets === 0) {
        parameterStart = i + 1;
        let depth = 1;
        for (let j = i + 1;j < tokens.length; j++)
          if (tokens[j].value === "(")
            depth++;
          else if (tokens[j].value === ")" && --depth === 0) {
            parameterEnd = j;
            bodyStart = j + 1;
            break;
          }
        break;
      }
    }
  }
  if (parameterStart < 0 || parameterEnd < parameterStart || bodyStart < 0)
    return null;
  const aliases = /* @__PURE__ */ new Set;
  const first = tokens[parameterStart];
  if (parameterStart === parameterEnd) {} else if (first?.k === "i")
    aliases.add(first.value);
  else if (first?.value === "{") {
    let depth = 0;
    for (let i = parameterStart;i < parameterEnd; i++) {
      const token = tokens[i];
      if (token.value === "{")
        depth++;
      else if (token.value === "}")
        depth--;
      else if (token.value === "," && depth === 0)
        break;
      else if (token.value === "[" && depth === 1 && (tokens[i - 1]?.value === "{" || tokens[i - 1]?.value === ",")) {
        const computed = computedDestructuringChannel(tokens, i, channelOf);
        if (computed === false)
          return null;
        keys.add(computed);
      } else if (token.value === "..." && depth === 1) {
        const rest = tokens[i + 1];
        if (rest?.k === "i")
          aliases.add(rest.value);
      } else if (depth === 1 && isOpaqueKey(i))
        return null;
      else if (token.k === "i" && depth === 1) {
        if (token.value === "ws" && (tokens[i - 1]?.value === "{" || tokens[i - 1]?.value === ",")) {
          const renamed = tokens[i + 1]?.value === ":" && tokens[i + 2]?.k === "i" ? tokens[i + 2].value : token.value;
          aliases.add(renamed);
          continue;
        }
        if (tokens[i - 1]?.value === ":")
          continue;
        const key = channelOf(token.value);
        if (key)
          keys.add(key);
      }
    }
  } else
    return null;
  let nesting = 0;
  let later = false;
  for (let i = parameterStart;i < parameterEnd; i++) {
    const { k, value } = tokens[i];
    if (k === "s")
      continue;
    if (value === "(" || value === "[" || value === "{")
      nesting++;
    else if (value === ")" || value === "]" || value === "}")
      nesting--;
    else if (value === "," && nesting === 0)
      later = true;
    else if (k === "i" && (value === "arguments" || value === "eval" || later && aliases.has(value)))
      return null;
  }
  const declared = (at) => {
    const slot = tokens[at - 1]?.value;
    if (slot !== "," && slot !== "const" && slot !== "let" && slot !== "var")
      return false;
    for (let j = at - 1, depth = 0;j >= bodyStart; j--) {
      const { value } = tokens[j];
      if (!depth && (value === ";" || value === "in" || value !== "," && lineBreak.test(source.slice(tokens[j].at, tokens[j + 1].at))))
        return false;
      if (value === ")" || value === "]" || value === "}")
        depth++;
      else if (value === "(" || value === "[" || value === "{") {
        if (!depth--)
          return false;
      } else if (!depth && (value === "const" || value === "let" || value === "var")) {
        const before = tokens[j - 1]?.value;
        return before !== "." && before !== "?.";
      }
    }
    return false;
  };
  const patterns = [];
  let closedPattern;
  for (let i = bodyStart;i < tokens.length; i++) {
    const token = tokens[i];
    if (token.value === "{") {
      patterns.push([
        /* @__PURE__ */ new Set,
        undefined,
        i
      ]);
      closedPattern = undefined;
      continue;
    }
    if (token.value === "}") {
      closedPattern = patterns.pop();
      continue;
    }
    if (patterns.length) {
      const current = patterns[patterns.length - 1];
      if (token.value === "[" && (tokens[i - 1]?.value === "{" || tokens[i - 1]?.value === ",")) {
        const computed = computedDestructuringChannel(tokens, i, channelOf);
        current[0].add(computed);
      } else if (token.value === "..." && tokens[i + 1]?.k === "i")
        current[1] = tokens[i + 1].value;
      else if (isOpaqueKey(i))
        current[0].add(false);
      else if (token.k === "i" && tokens[i - 1]?.value !== ":") {
        const key = channelOf(token.value);
        if (key)
          current[0].add(key);
      }
    }
    if (token.value === "=") {
      const right = tokens[i + 1];
      let member = i + 2;
      const optional = tokens[member]?.value === "?.";
      if (optional)
        member++;
      if (right?.k === "i" && aliases.has(right.value) && tokens[member]?.value !== "." && tokens[member]?.value !== "[" && (tokens[member]?.k !== "i" || !optional)) {
        const left = tokens[i - 1];
        if (left?.k === "i") {
          const member = tokens[i - 2]?.value;
          if (strict || member === "." || member === "?." || !declared(i - 1))
            return null;
          aliases.add(left.value);
        } else if (left?.value === "}" && closedPattern) {
          for (const key of closedPattern[0]) {
            if (key === false)
              return null;
            keys.add(key);
          }
          if (closedPattern[1]) {
            if (!declared(closedPattern[2]))
              return null;
            aliases.add(closedPattern[1]);
          }
        }
      }
      continue;
    }
    if (token.k !== "i")
      continue;
    const before = tokens[i - 1]?.value;
    if (before === "." || before === "?.")
      continue;
    if (token.value === "arguments" || token.value === "eval")
      return null;
    if (!aliases.has(token.value))
      continue;
    if (i + 1 < tokens.length) {
      for (let j = token.at + 1;j < tokens[i + 1].at; j++)
        if (source.charCodeAt(j) === 96)
          return null;
    }
    let next = i + 1;
    if (tokens[next]?.value === "?.")
      next++;
    if (tokens[next]?.value === ".")
      next++;
    if (tokens[next]?.k === "i" && next > i + 1) {
      const member = tokens[next].value;
      const call = isCall(next + 1, tokens[i - 1]?.value === "(");
      const key = channelOf(member, call);
      if (key)
        keys.add(key);
      else if (call && !thisFreeMembers.has(member))
        return null;
      continue;
    }
    if (tokens[next]?.value === "[") {
      const property = tokens[next + 1];
      const key = property?.k === "s" && !property.value.includes("\\") && channelOf(property.value.slice(1), isCall(next + 3, tokens[i - 1]?.value === "("));
      if (!key || tokens[next + 2]?.value !== "]")
        return null;
      keys.add(key);
      continue;
    }
    if (tokens[i - 1]?.value === "=" && (tokens[i - 2]?.k === "i" || tokens[i - 2]?.value === "}"))
      continue;
    return null;
  }
  return keys;
}
var lifeCycleEvents = [
  "request",
  "beforeHandle",
  "parse",
  "error",
  "transform",
  "afterHandle",
  "mapResponse",
  "afterResponse"
];
function sucrose(handler, lifeCycle) {
  let inference;
  let merged = false;
  const events = [];
  if (typeof handler === "function")
    events.push(handler);
  if (lifeCycle)
    for (const name of lifeCycleEvents) {
      const array = lifeCycle[name];
      if (array) {
        for (let i = 0;i < array.length; i++)
          if (name !== "parse" || typeof array[i] === "function")
            events.push(array[i]);
      }
    }
  const session = getCompilerSession();
  const sourceCache = session?.external ? session.sucroseCache : globalSourceCache;
  for (let i = 0;i < events.length; i++) {
    const event = events[i];
    if (!event)
      continue;
    let inferred = functionCaches.get(event);
    if (!inferred) {
      const declared = declaredInference(event);
      if (declared)
        inferred = declared;
      else if (typeof event === "function" && Object.hasOwn(event, "toString"))
        inferred = allAccessed;
      else {
        const content = event.toString();
        const key = fnv1a(content);
        const cached = sourceCache.get(key);
        if (cached && cached.content === content) {
          inferred = cached.inference;
          if (sourceCache.size >= DEFAULT_CACHE_LIMIT) {
            sourceCache.delete(key);
            sourceCache.set(key, cached);
          }
        } else {
          const channels = inferParameterReads(content, channel);
          if (channels) {
            const fresh = defaultSucrose();
            for (const c of channels)
              fresh[c] = true;
            inferred = Object.freeze(fresh);
          } else
            inferred = allAccessed;
          if (sourceCache.size >= DEFAULT_CACHE_LIMIT)
            evictOldestHalf(sourceCache);
          sourceCache.set(key, {
            content,
            inference: inferred
          });
        }
      }
      if (typeof event === "function")
        functionCaches.set(event, inferred);
    }
    if (inference) {
      inference = mergeInference(inference, inferred);
      merged = true;
    } else
      inference = inferred;
    if (isAllAccessed(inference))
      break;
  }
  if (!inference)
    return emptyInference;
  return merged ? Object.freeze(inference) : inference;
}

// node_modules/elysia/dist/adapter/index.mjs
var createAdapter = (adapter) => adapter;

// node_modules/elysia/dist/cookie/lib.mjs
function parse(str) {
  const obj = new EmptyObject;
  const len = str.length;
  if (len < 2)
    return obj;
  let i = 0;
  while (i < len) {
    const eq = str.indexOf("=", i);
    if (eq === -1)
      break;
    let semi = str.indexOf(";", i);
    if (semi === -1)
      semi = len;
    if (eq > semi) {
      i = str.lastIndexOf(";", eq - 1) + 1;
      continue;
    }
    let ks = i, ke = eq, c;
    while (ks < ke && ((c = str.charCodeAt(ks)) === 32 || c === 9))
      ks++;
    while (ke > ks && ((c = str.charCodeAt(ke - 1)) === 32 || c === 9))
      ke--;
    const key = str.slice(ks, ke);
    if (obj[key] === undefined && !dangerousKeys.has(key)) {
      let vs = eq + 1, ve = semi;
      while (vs < ve && ((c = str.charCodeAt(vs)) === 32 || c === 9))
        vs++;
      while (ve > vs && ((c = str.charCodeAt(ve - 1)) === 32 || c === 9))
        ve--;
      obj[key] = str.slice(vs, ve);
    }
    i = semi + 1;
  }
  return obj;
}
var PRIORITY = "; Priority=";
var SAMESITE = "; SameSite=";
var COOKIE_NAME_INVALID = /[\x00-\x1F\x7F()<>@,;:\\"/[\]?={} \t]/;
var COOKIE_ATTR_INVALID = /[\x00-\x1F\x7F;]/;
function serialize(name, value = "", options) {
  if (COOKIE_NAME_INVALID.test(name))
    throw new InvalidCookie(`[Elysia] Invalid cookie name ${JSON.stringify(name)}. Cookie names cannot contain separators, whitespace, or control characters.`);
  if (value)
    value = encodeURIComponent(value);
  let str = `${name}=${value}`;
  const maxAge = options.maxAge;
  if (maxAge !== undefined) {
    const age = Math.floor(maxAge);
    if (!Number.isFinite(age))
      throw new InvalidCookie(`Invalid cookie Max-Age ${JSON.stringify(maxAge)}.`);
    str += "; Max-Age=" + age;
  }
  const domain = options.domain;
  if (domain) {
    if (COOKIE_ATTR_INVALID.test(domain))
      throw new InvalidCookie(`Invalid cookie Domain ${JSON.stringify(domain)}.`);
    str += "; Domain=" + domain;
  }
  const path = options.path;
  if (path) {
    if (COOKIE_ATTR_INVALID.test(path))
      throw new InvalidCookie(`Invalid cookie Path ${JSON.stringify(path)}.`);
    str += "; Path=" + path;
  }
  const expires = options.expires;
  if (expires)
    str += "; Expires=" + expires.toUTCString();
  if (options.httpOnly)
    str += "; HttpOnly";
  if (options.secure)
    str += "; Secure";
  if (options.partitioned)
    str += "; Partitioned";
  const priority = options.priority;
  if (priority) {
    if (priority === "low")
      str += `${PRIORITY}Low`;
    else if (priority === "medium")
      str += `${PRIORITY}Medium`;
    else if (priority === "high")
      str += `${PRIORITY}High`;
  }
  const sameSite = options.sameSite;
  if (sameSite) {
    if (sameSite === true || sameSite === "strict")
      str += `${SAMESITE}Strict`;
    else if (sameSite === "lax")
      str += `${SAMESITE}Lax`;
    else if (sameSite === "none")
      str += `${SAMESITE}None`;
  }
  return str;
}

// node_modules/elysia/dist/cookie/serialize.mjs
function cookieWire(cookies, key, property) {
  let value = property.value;
  const encode = cookies["~encode"]?.[key];
  if (typeof value === "object") {
    const json = JSON.stringify(value);
    if (property["~raw"] === json)
      return;
    if (!encode)
      return json;
  }
  if (encode && !property["~remove"] && property["~signed"] !== value)
    value = encode(value);
  return typeof value === "object" ? JSON.stringify(value) : value;
}
function serializeCookie(cookies) {
  if (!cookies || !isNotEmpty(cookies))
    return;
  let set;
  let isArray = false;
  for (const key of Object.keys(cookies)) {
    if (!key)
      continue;
    const property = cookies[key];
    if (!property)
      continue;
    if (property.value === undefined || property.value === null)
      continue;
    const value = cookieWire(cookies, key, property);
    if (value === undefined)
      continue;
    const v = serialize(key, value, property);
    if (set)
      if (isArray)
        set.push(v);
      else {
        set = [set, v];
        isArray = true;
      }
    else
      set = v;
  }
  return set;
}

// node_modules/elysia/dist/adapter/utils.mjs
var setCookie = "set-cookie";
var hget = (h, k) => h instanceof Headers ? h.get(k) : h[k];
function hput(h, k, v, soft) {
  if (h instanceof Headers) {
    if (!soft || !h.has(k))
      h.set(k, v);
  } else if (!soft || !h[k])
    h[k] = v;
}
function materializeSetHeaders(set) {
  const headers = set.headers;
  if (headers["\x00"] !== headers)
    return headers;
  return set.headers = Object.assign(new EmptyObject, headers);
}
var sseFormat = (data) => sseData(data) + `
`;
var identityFormat = (data) => data;
var textEncoder = new TextEncoder;
function normalizeContentType(contentType) {
  if (contentType === "application/json")
    return contentType;
  const end = contentType.indexOf(";");
  return (end === -1 ? contentType : contentType.slice(0, end)).trim().toLowerCase();
}
function handleFile(response, set, request, size = response.size) {
  const rangeHeader = request?.headers.get("range");
  if (rangeHeader) {
    const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
    if (match) {
      let start;
      let end;
      if (!match[1] && match[2]) {
        const suffix = parseInt(match[2]);
        start = Math.max(0, size - suffix);
        end = size - 1;
      } else {
        start = match[1] ? parseInt(match[1]) : 0;
        end = match[2] ? Math.min(parseInt(match[2]), size - 1) : size - 1;
      }
      if (!match[1] && !match[2] || start >= size || start > end)
        return new Response(null, {
          status: 416,
          headers: mergeHeaders(new Headers({ "content-range": `bytes */${size}` }), set?.headers ?? new EmptyObject)
        });
      const contentLength = end - start + 1;
      const rangeHeaders = new Headers({
        "accept-ranges": "bytes",
        "content-range": `bytes ${start}-${end}/${size}`,
        "content-length": String(contentLength)
      });
      return new Response(response.slice(start, end + 1, response.type), {
        status: 206,
        headers: mergeHeaders(rangeHeaders, set?.headers ?? new EmptyObject)
      });
    }
  }
  const body = "value" in response ? response.value : response;
  const immutable = set && (set.status === 206 || set.status === 304 || set.status === 412 || set.status === 416);
  const defaultHeader = immutable ? new EmptyObject : { "accept-ranges": "bytes" };
  if (!immutable && size)
    defaultHeader["content-range"] = `bytes 0-${size - 1}/${size}`;
  if (!set && !size)
    return new Response(body);
  if (!set)
    return new Response(body, { headers: defaultHeader });
  if (set.headers instanceof Headers) {
    for (const key of Object.keys(defaultHeader))
      if (!set.headers.has(key))
        set.headers.append(key, defaultHeader[key]);
    if (immutable) {
      set.headers.delete("content-length");
      set.headers.delete("accept-ranges");
    }
    return new Response(body, set);
  }
  return new Response(body, {
    status: set.status,
    headers: Object.assign(defaultHeader, set.headers)
  });
}
function normalizeHeaders(set) {
  const headers = set.headers;
  if (!(headers instanceof Headers))
    return;
  const flat = new EmptyObject;
  for (const [key, value] of headers)
    if (key !== setCookie)
      flat[key] = value;
  const cookies = headers.getSetCookie();
  if (cookies.length)
    flat[setCookie] = cookies;
  set.headers = flat;
}
function parseSetCookies(headers, setCookie) {
  if (!headers)
    return headers;
  headers.delete("set-cookie");
  for (let i = 0;i < setCookie.length; i++)
    headers.append("set-cookie", setCookie[i]);
  return headers;
}
var describesFields = (schema) => schema?.type === "object" || schema?.type === "array" || !!schema?.allOf?.some(describesFields);
var hasFields = (value) => Array.isArray(value) || Object.prototype.toString.call(value) === "[object Object]";
var unwrapChunk = (chunk, value, typedSSE) => typeof chunk.toSSE === "function" ? {
  ...chunk,
  ...value,
  data: value.data
} : typedSSE ? value.data : value;
function cleanChunk(validator, chunk, typedSSE) {
  const payload = typeof chunk.toSSE === "function" ? { ...chunk } : typedSSE ? { data: chunk } : chunk;
  if (validator.Clean)
    return hasFields(payload) || !describesFields(validator.schema) ? unwrapChunk(chunk, validator.Clean(payload), typedSSE) : chunk;
  try {
    const parsed = validator.From(payload, "response", true);
    return parsed instanceof Promise ? parsed.then((value) => unwrapChunk(chunk, value, typedSSE), () => chunk) : unwrapChunk(chunk, parsed, typedSSE);
  } catch {
    return chunk;
  }
}
function createStreamHandler({ mapResponse, mapCompactResponse }) {
  return async (generator, set, request, skipFormat, owned = false) => {
    if (request === null)
      return;
    if (isByteStream(generator)) {
      if (generator.locked)
        throw new TypeError("Cannot transfer a locked or consumed byte stream");
      if (set) {
        handleSet(set);
        hput(materializeSetHeaders(set), "content-type", "application/octet-stream", 1);
        return new Response(generator, set);
      }
      return new Response(generator, { headers: { "content-type": "application/octet-stream" } });
    }
    const pickChunk = set?.["~chunk"];
    if (pickChunk)
      set["~chunk"] = undefined;
    const typedSSE = !skipFormat && "sse" in generator && generator.sse === true;
    const sourceIterator = typeof generator.next === "function" ? generator : undefined;
    let init = typedSSE ? undefined : generator.next?.();
    if (init instanceof Promise || typeof init?.then === "function")
      init = await init;
    const sign = set?.["~sign"];
    if (sign)
      try {
        await sign(set);
      } catch (error) {
        try {
          await generator.return?.(undefined);
        } catch {}
        throw error;
      }
    if (set)
      handleSet(set);
    const yieldedStream = init?.value instanceof ReadableStream;
    if (yieldedStream)
      generator = init.value;
    else if (init && (typeof init?.done === "undefined" || init?.done)) {
      let value = init.value;
      if (pickChunk) {
        if (value instanceof Promise || typeof value?.then === "function")
          value = await value;
        const wrapped = value instanceof ElysiaStatus;
        const validator = pickChunk(wrapped ? value.status : set?.status ?? 200);
        if (validator) {
          let body = wrapped ? value.response : value;
          if (body instanceof Promise || typeof body?.then === "function")
            body = await body;
          if (typeof body?.next === "function") {
            if (set)
              set["~chunk"] = pickChunk;
          } else if (!(body instanceof Error) && !(body instanceof Response) && !(body instanceof ReadableStream))
            body = await (validator.mayReturnPromise ? validator.From(body, "response", true) : validator.EncodeFrom(body, "response"));
          if (wrapped)
            value.response = body;
          else
            value = body;
        }
      }
      if (set)
        return mapResponse(value, set, request, owned);
      return mapCompactResponse(value, request, owned);
    }
    const isSSE = typedSSE || !skipFormat && ((typeof init?.value?.toSSE === "function" ? init.value.sse : undefined) ?? generator?.sse ?? (set && hget(set.headers, "content-type")?.startsWith("text/event-stream")));
    const format = isSSE ? sseFormat : identityFormat;
    const contentType = isSSE ? "text/event-stream" : init?.value && typeof init?.value === "object" ? ArrayBuffer.isView(init.value) ? "application/octet-stream" : "application/json" : "text/plain";
    set ??= {
      status: 200,
      headers: new EmptyObject
    };
    const headers = materializeSetHeaders(set);
    if (!typedSSE)
      hput(headers, "transfer-encoding", "chunked", 1);
    hput(headers, "content-type", contentType, 1);
    hput(headers, "cache-control", "no-cache", 1);
    const sourceStream = generator instanceof ReadableStream ? generator : undefined;
    let streamReader;
    const iterator = sourceStream ? {
      next: () => (streamReader ??= sourceStream.getReader()).read(),
      async return() {
        if (!streamReader) {
          await sourceStream.cancel();
          return {
            done: true,
            value: undefined
          };
        }
        try {
          await streamReader.cancel();
        } finally {
          streamReader.releaseLock();
        }
        return {
          done: true,
          value: undefined
        };
      }
    } : sourceIterator ?? generator[Symbol.asyncIterator]();
    const outerIterator = yieldedStream && !init.done ? sourceIterator : undefined;
    let end = false;
    let finalizing;
    let onAbort;
    const signal = request?.signal;
    const cleanupAbort = () => {
      if (signal && onAbort) {
        signal.removeEventListener("abort", onAbort);
        onAbort = undefined;
      }
    };
    const safeReturn = async (target) => {
      try {
        await target?.return?.();
      } catch {}
    };
    const finalize = (mode, controller, error) => {
      if (end)
        return finalizing;
      end = true;
      cleanupAbort();
      finalizing = safeReturn(iterator).then(() => safeReturn(outerIterator));
      if (!controller)
        return finalizing;
      try {
        if (mode === "error")
          controller.error(error);
        else
          controller.close();
      } catch {}
    };
    const enqueueValue = (controller, value) => {
      if (typeof value.toSSE === "function") {
        controller.enqueue(textEncoder.encode(value.toSSE()));
        return;
      }
      if (value instanceof Blob)
        return value.arrayBuffer().then((buffer) => {
          controller.enqueue(new Uint8Array(buffer));
        });
      if (value instanceof ArrayBuffer) {
        controller.enqueue(new Uint8Array(value));
        return;
      }
      if (ArrayBuffer.isView(value)) {
        controller.enqueue(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
        return;
      }
      if (typeof value === "object")
        controller.enqueue(textEncoder.encode(format(JSON.stringify(value))));
      else
        controller.enqueue(textEncoder.encode(format(value.toString())));
    };
    const validator = sourceStream ? undefined : pickChunk?.(set.status ?? 200);
    const enqueueChunk = validator?.Clean || validator?.mayReturnPromise ? (controller, value) => {
      const cleaned = cleanChunk(validator, value, typedSSE);
      return cleaned instanceof Promise && cleaned !== value ? cleaned.then((value) => enqueueValue(controller, value)) : enqueueValue(controller, cleaned);
    } : enqueueValue;
    let controller;
    const fail = (error) => {
      finalize("error", controller, error);
    };
    const step = (result) => {
      while (true) {
        if (result.done || end) {
          finalize("close", controller);
          return;
        }
        const chunk = result.value;
        if (chunk !== undefined && chunk !== null)
          return enqueueChunk(controller, chunk);
        const next = iterator.next();
        if (typeof next.then === "function")
          return Promise.resolve(next).then(step);
        result = next;
      }
    };
    return new Response(new ReadableStream({
      start(c) {
        controller = c;
        if (signal) {
          onAbort = () => finalize("close", controller);
          if (signal.aborted)
            onAbort();
          else
            signal.addEventListener("abort", onAbort, { once: true });
        }
        if (!init || init.value instanceof ReadableStream || init.value === undefined || init.value === null)
          return;
        try {
          return enqueueChunk(controller, init.value)?.catch(fail);
        } catch (error) {
          fail(error);
        }
      },
      pull() {
        if (end)
          return;
        try {
          const next = iterator.next();
          return (typeof next.then === "function" ? Promise.resolve(next).then(step) : step(next))?.catch(fail);
        } catch (error) {
          fail(error);
        }
      },
      cancel() {
        finalize("close");
      }
    }, typedSSE ? { highWaterMark: 0 } : undefined), set);
  };
}
function handleSet(set) {
  if (typeof set.status === "string")
    set.status = StatusMap[set.status];
  if (set.headers instanceof Headers)
    normalizeHeaders(set);
  const proto = Object.getPrototypeOf(set.headers);
  if (proto !== null && proto !== Object.prototype && proto !== EmptyObject.prototype) {
    const flat = new EmptyObject;
    for (const key of Object.keys(set.headers))
      flat[key] = set.headers[key];
    set.headers = flat;
  }
  if (set.cookie && isNotEmpty(set.cookie)) {
    const pending = set["~sign"]?.(set);
    if (pending) {
      pending.catch(() => {});
      throw new Error("[Elysia] a signed cookie was written while the response was mapped");
    }
    materializeSetHeaders(set);
    const cookie = serializeCookie(set.cookie);
    if (cookie) {
      const existing = set.headers[setCookie];
      if (existing) {
        const kept = typeof existing === "string" ? [existing] : existing;
        const added = (typeof cookie === "string" ? [cookie] : cookie).filter((value) => !kept.includes(value));
        set.headers[setCookie] = added.length ? kept.concat(added) : existing;
      } else
        set.headers[setCookie] = cookie;
    }
  }
  if (set.headers[setCookie] && Array.isArray(set.headers[setCookie]))
    set.headers = parseSetCookies(new Headers(set.headers), set.headers[setCookie]);
}
function applySetHeaders(target, setHeaders, present) {
  let cookies;
  for (const [key, value] of setHeaders instanceof Headers ? setHeaders : Object.entries(setHeaders))
    if (key === setCookie) {
      cookies ??= target.getSetCookie();
      if (!cookies.includes(value)) {
        target.append(key, value);
        cookies.push(value);
      }
    } else if (!present.has(key))
      target.set(key, value);
}
function mergeHeaders(responseHeaders, setHeaders) {
  const headers = new Headers(responseHeaders);
  applySetHeaders(headers, setHeaders, responseHeaders);
  return headers;
}
function cancelPropagatingBody(clonedBody, orphanedBranch, preserveOrphan = false) {
  const reader = clonedBody.getReader();
  return new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done)
        controller.close();
      else
        controller.enqueue(value);
    },
    cancel(reason) {
      if (preserveOrphan) {
        reader.cancel(reason).catch(() => {});
        return;
      }
      orphanedBranch.cancel(reason);
      return reader.cancel(reason);
    }
  });
}
function createResponseHandler() {
  return (response, set, request, owned = false) => {
    if (skipClone.has(response) && !response.bodyUsed) {
      skipClone.delete(response);
      owned = true;
    }
    const explicitlyBorrowed = isBorrowedResponse(response);
    const borrowed = !owned || explicitlyBorrowed;
    const mustClone = owned && explicitlyBorrowed;
    if (!borrowed && response.bodyUsed)
      throw new TypeError("Cannot reuse a consumed Response across requests");
    let status;
    if (set) {
      status = response.status === 200 ? set.status : response.status;
      if (typeof status === "string")
        status = StatusMap[status];
      const statusUnchanged = status === undefined || status === response.status;
      if (!mustClone && statusUnchanged && !set.cookie && !isNotEmpty(set.headers))
        return response;
    } else if (!mustClone)
      return response;
    if (!borrowed && response.body?.locked)
      throw new TypeError("Cannot patch a Response whose body is locked");
    let body = response.body;
    if (borrowed) {
      const cloned = response.clone();
      body = cloned.body && response.body ? cancelPropagatingBody(cloned.body, response.body, explicitlyBorrowed) : cloned.body;
    }
    return new Response(body, set ? {
      headers: mergeHeaders(response.headers, set.headers),
      status,
      statusText: response.statusText
    } : {
      headers: response.headers,
      status: response.status,
      statusText: response.statusText
    });
  };
}
function teeChunkCost(chunk) {
  if (typeof chunk === "string")
    return chunk.length;
  if (typeof chunk !== "object" || chunk === null)
    return 64;
  const byteLength = chunk.byteLength;
  if (typeof byteLength === "number")
    return byteLength;
  const size = chunk.size;
  if (typeof size === "number")
    return size;
  return 64;
}
var doneResult = {
  done: true,
  value: undefined
};
function observeStream(source) {
  if (source.locked || isByteStream(source))
    return;
  const reader = source.getReader();
  const [value, observer] = tee({ [Symbol.asyncIterator]: () => ({
    next: () => reader.read(),
    return: (reason) => reader.cancel(reason).then(() => ({
      done: true,
      value: undefined
    }))
  }) });
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const result = await value.next();
        if (result.done)
          controller.close();
        else
          controller.enqueue(result.value);
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      return value.return?.(reason);
    }
  }, { highWaterMark: 0 });
  if (source.sse === true)
    body.sse = true;
  return [
    body,
    observer,
    value
  ];
}
function tee(source, cap = 64, capBytes = 1 << 22) {
  const iterator = source[Symbol.asyncIterator]?.() ?? source[Symbol.iterator]();
  const buffer = [];
  const sizes = [];
  let windowBytes = 0;
  let done = false;
  let stopped = false;
  let failed = false;
  let sourceError;
  let drainResume = null;
  let pending = null;
  let finish;
  const completed = new Promise((resolve, reject) => finish = {
    resolve,
    reject
  });
  completed.catch(() => {});
  const resumeProducer = () => {
    if (drainResume) {
      const resume = drainResume;
      drainResume = null;
      resume();
    }
  };
  const stop = (p) => {
    pending = null;
    p?.resolve(doneResult);
    if (stopped)
      return;
    stopped = done = true;
    buffer.length = sizes.length = windowBytes = 0;
    resumeProducer();
    try {
      const r = iterator.return?.();
      if (r && typeof r.then === "function")
        r.catch(() => {});
    } catch {}
    finish.resolve(doneResult);
  };
  (async () => {
    try {
      while (!stopped) {
        const result = await iterator.next();
        if (result.done || stopped)
          break;
        const p = pending;
        if (p) {
          pending = null;
          p.resolve({
            done: false,
            value: result.value
          });
          continue;
        }
        buffer.push(result.value);
        sizes.push(teeChunkCost(result.value));
        windowBytes += sizes[sizes.length - 1];
        if ((buffer.length >= cap || windowBytes >= capBytes) && !stopped)
          await new Promise((resolve) => {
            drainResume = resolve;
          });
      }
    } catch (error) {
      failed = !stopped;
      sourceError = error;
    } finally {
      done = true;
      const p = pending;
      pending = null;
      if (failed) {
        p?.reject(sourceError);
        finish.reject(sourceError);
      } else {
        p?.resolve(doneResult);
        finish.resolve(doneResult);
      }
    }
  })();
  const value = Object.assign(Object.create(null), {
    [Symbol.asyncIterator]() {
      return this;
    },
    next: () => {
      if (buffer.length) {
        const value = buffer.shift();
        windowBytes -= sizes.shift();
        if (buffer.length < cap && windowBytes < capBytes)
          resumeProducer();
        return Promise.resolve({
          done: false,
          value
        });
      }
      if (failed)
        return Promise.reject(sourceError);
      if (done)
        return Promise.resolve(doneResult);
      return new Promise((resolve, reject) => pending = {
        resolve,
        reject
      });
    },
    return: (result) => {
      stop(pending);
      return Promise.resolve({
        done: true,
        value: result
      });
    },
    throw: (error) => {
      stop(pending);
      return Promise.reject(error);
    }
  });
  const observer = Object.assign(Object.create(null), {
    [Symbol.asyncIterator]() {
      return this;
    },
    next: () => completed,
    return: (result) => Promise.resolve({
      done: true,
      value: result
    }),
    throw: (error) => Promise.reject(error)
  });
  if (source.sse === true)
    value.sse = true;
  return [value, observer];
}

// node_modules/elysia/dist/cookie/cookie.mjs
var FORWARDED_KEYS = [
  "expires",
  "maxAge",
  "domain",
  "path",
  "secure",
  "httpOnly",
  "sameSite",
  "priority",
  "partitioned"
];
function clearRaw(cookie) {
  if (cookie["~raw"] !== undefined)
    cookie["~raw"] = undefined;
}
var rejectSecrets = (name, config) => {
  if (config && typeof config === "object" && "secrets" in config)
    throw new Error(`[Elysia] cookie "${name}" can't take \`secrets\`: set signing on the app or route cookie config`);
  return config;
};
var Cookie = class {
  #name;
  #setRef;
  #initial;
  #encode;
  #encodedJar;
  constructor(name, setRef, initial = Object.create(null), encode) {
    this.#name = name;
    this.#setRef = setRef;
    this.#encode = encode;
    this.#initial = initial;
  }
  static isCookie(v) {
    return typeof v === "object" && v !== null && #name in v;
  }
  get #jar() {
    const jar = this.#setRef.cookie ??= new EmptyObject;
    if (this.#encode && this.#encodedJar !== jar) {
      this.#encodedJar = jar;
      let encoders = jar["~encode"];
      if (!encoders)
        Object.defineProperty(jar, "~encode", { value: encoders = new EmptyObject });
      encoders[this.#name] = this.#encode;
    }
    return jar;
  }
  get cookie() {
    const c = this.#setRef.cookie?.[this.#name] ?? this.#initial;
    if (c && c["~unsign"] !== undefined)
      resolvePendingCookie(c, this.#name, this.#setRef);
    return c;
  }
  set cookie(jar) {
    this.#jar[this.#name] = rejectSecrets(this.#name, jar);
  }
  get setCookie() {
    const j = this.#jar;
    const fresh = !(this.#name in j);
    const entry = fresh ? this.#initial : j[this.#name];
    if (entry && entry["~unsign"] !== undefined)
      resolvePendingCookie(entry, this.#name, this.#setRef);
    if (fresh)
      j[this.#name] = entry;
    return entry;
  }
  get value() {
    const cookie = this.cookie;
    const value = cookie.value;
    if (value !== null && typeof value === "object" && cookie["~raw"] !== undefined) {
      const j = this.#jar;
      if (!(this.#name in j))
        j[this.#name] = cookie;
    }
    return value;
  }
  set value(value) {
    if (this.cookie.value === value && (!value || typeof value !== "object"))
      return;
    const j = this.#jar;
    if (!(this.#name in j))
      j[this.#name] = Object.assign(new EmptyObject, this.#initial);
    j[this.#name].value = value;
  }
  update(config) {
    const next = rejectSecrets(this.#name, typeof config === "function" ? config(Object.assign(new EmptyObject, this.cookie)) : config);
    const cookie = Object.assign(this.cookie, next);
    clearRaw(cookie);
    this.cookie = cookie;
    return this;
  }
  set(config) {
    const next = rejectSecrets(this.#name, typeof config === "function" ? config(Object.assign(new EmptyObject, this.cookie)) : config);
    const cookie = Object.assign(new EmptyObject, this.#initial, { value: this.value }, next);
    clearRaw(cookie);
    this.cookie = cookie;
    return this;
  }
  remove() {
    if (this.value === undefined)
      return;
    this.set({
      expires: /* @__PURE__ */ new Date(0),
      maxAge: 0,
      value: ""
    });
    Object.defineProperty(this.cookie, "~remove", { value: 1 });
    return this;
  }
  toJSON() {
    return this.value;
  }
  toString() {
    return typeof this.value === "object" ? JSON.stringify(this.value) : this.value?.toString() ?? "";
  }
};
Object.defineProperty(Cookie, "name", { value: "Cookie" });
for (const key of FORWARDED_KEYS)
  Object.defineProperty(Cookie.prototype, key, {
    get() {
      return this.cookie[key];
    },
    set(v) {
      const cookie = this.setCookie;
      cookie[key] = v;
      clearRaw(cookie);
    }
  });

// node_modules/elysia/dist/adapter/web-standard/handler.mjs
var textPlainInit = { headers: { "content-type": "text/plain" } };
function handleElysiaFile(file, set = { headers: new EmptyObject }, request) {
  const contentType = file.type;
  const headers = materializeSetHeaders(set);
  if (contentType !== "application/octet-stream")
    hput(headers, "content-type", contentType);
  const stats = file.stats;
  if (stats)
    return stats.then((stat) => {
      const size = stat.size;
      if (size !== undefined && set.status !== 206 && set.status !== 304 && set.status !== 412 && set.status !== 416)
        hput(headers, "content-length", size);
      return handleFile(file, set, request, size);
    });
  return handleFile(file.value, set, request);
}
function responseTag(response) {
  if (typeof response === "string")
    return "String";
  if (response == null)
    return;
  const constructor = Object.getPrototypeOf(response)?.constructor;
  if (typeof constructor !== "function")
    return typeof response.next === "function" ? "" : undefined;
  return constructor.name;
}
function mapResponseWithSet(response, set, request, owned) {
  handleSet(set);
  const headers = set.headers;
  if (!isBun && (set.status === 204 || set.status === 304 || set.status === 205) && !(response instanceof Response) && !(response instanceof ElysiaStatus))
    return new Response(null, set);
  switch (responseTag(response)) {
    case "String":
      if (!isBun && !hget(headers, "content-type"))
        hput(materializeSetHeaders(set), "content-type", "text/plain");
      return new Response(response, set);
    case "Array":
      return Response.json(response, set);
    case "ElysiaForm":
      return new Response(formToFormData(response), set);
    case "Object":
      if (typeof response?.next === "function")
        return handleStream(response, set, request, undefined, owned);
      return Response.json(response, set);
    case "Number":
    case "Boolean":
      return new Response(response + "", set);
    case "ElysiaFile":
      return handleElysiaFile(response, set, request);
    case "File":
    case "Blob":
      return handleFile(response, set, request);
    case "ElysiaStatus":
      return withStatus(response, set, request, owned);
    case undefined:
      return response ? Response.json(response, set) : new Response(null, set);
    case "Response":
      return handleResponse(response, set, request, owned);
    case "Error":
      return errorToResponse(response, set, request, owned);
    case "Promise":
      return response.then((x) => mapResponseWithSet(x, set, request, owned));
    case "Function":
      return mapResponseWithSet(response(), set, request, owned);
    case "FormData":
      return new Response(response, set);
    default:
      return mapFallback(response, set, request, owned);
  }
}
function withStatus(response, set, request, owned) {
  let extra;
  if (set) {
    set.status = response.status;
    extra = response.headers;
  } else {
    const status = response.status;
    extra = response.headers;
    if (isBun && !extra) {
      const body = response.response;
      if (typeof body === "string")
        return new Response(body, { status });
      return mapResponseWithSet(body, {
        status,
        headers: new EmptyObject
      }, request, owned);
    }
    set = {
      status,
      headers: new EmptyObject
    };
  }
  if (extra) {
    const headers = materializeSetHeaders(set);
    for (const [key, value] of Object.entries(response.headers))
      if (key.toLowerCase() !== "set-cookie")
        hput(headers, key, value);
      else if (headers instanceof Headers)
        for (const cookie of [].concat(value))
          headers.append(key, cookie);
      else if (headers["set-cookie"])
        headers["set-cookie"] = [].concat(headers["set-cookie"], value);
      else
        headers["set-cookie"] = value;
  }
  return mapResponseWithSet(response.response, set, request, owned);
}
var checkRemovedSetRedirect = !isProduction();
function mapResponse(response, set, request, owned) {
  if (checkRemovedSetRedirect && Object.hasOwn(set, "redirect") && !isProduction()) {
    delete set.redirect;
    throw new Error("[Elysia] set.redirect was removed in 2.0 \u2014 return redirect(url) instead");
  }
  const headers = set.headers;
  if (set.status !== undefined || set.cookie || headers["\x00"] === headers || isNotEmpty(headers))
    return mapResponseWithSet(response, set, request, owned);
  if (response instanceof ElysiaStatus)
    return withStatus(response, set, request, owned);
  if (response instanceof Response)
    return owned ? handleResponse(response, undefined, request, true) : response;
  if (response instanceof Promise)
    return response.then((x) => mapResponse(x, set, request, owned));
  if (typeof response?.next === "function" || response instanceof ReadableStream)
    return handleStream(response, set, request, undefined, owned);
  return mapCompactResponse(response, request, owned);
}
var textHeaders = isBun ? undefined : textPlainInit;
function mapCompactResponse(response, request, owned) {
  switch (responseTag(response)) {
    case "String":
      return new Response(response, textHeaders);
    case "Array":
      return Response.json(response);
    case "ElysiaForm":
      return new Response(formToFormData(response));
    case "Object":
      if (typeof response?.next === "function")
        return handleStream(response, undefined, request, undefined, owned);
      return Response.json(response);
    case "Number":
    case "Boolean":
      return new Response(response + "");
    case "ElysiaFile":
      return handleElysiaFile(response, undefined, request);
    case "File":
    case "Blob":
      return handleFile(response, undefined, request);
    case "ElysiaStatus":
      return withStatus(response, undefined, request, owned);
    case undefined:
      return response ? Response.json(response) : new Response("");
    case "Response":
      return owned ? handleResponse(response, undefined, request, true) : response;
    case "Error":
      return errorToResponse(response, undefined, request, owned);
    case "Promise":
      return response.then((x) => mapCompactResponse(x, request, owned));
    case "Function":
      return mapCompactResponse(response(), request, owned);
    case "FormData":
      return new Response(response);
    default:
      return mapFallback(response, undefined, request, owned);
  }
}
function errorToResponse(error, set, request, owned = false) {
  if (error?.toResponse) {
    const targetSet = set ?? { headers: new EmptyObject };
    const apply = (resolved) => {
      if (resolved instanceof Response)
        targetSet.status = resolved.status;
      return mapResponse(resolved, targetSet, request, owned);
    };
    const raw = error.toResponse();
    return typeof raw?.then === "function" ? raw.then(apply) : apply(raw);
  }
  const status = set?.status && set.status !== 200 ? set.status : 500;
  const body = internalServerErrorBody(error);
  body.status = status;
  const headers = set ? materializeSetHeaders(set) : new EmptyObject;
  hput(headers, "content-type", PROBLEM_JSON);
  return new Response(JSON.stringify(body), {
    status,
    headers
  });
}
function mapFallback(response, set, request, owned = false) {
  if (response instanceof Response)
    return handleResponse(response, set, request, owned);
  if (response instanceof Error)
    return errorToResponse(response, set, request, owned);
  if (response instanceof ElysiaStatus)
    return withStatus(response, set, request, owned);
  if (response instanceof ElysiaFile)
    return handleElysiaFile(response, set, request);
  if (isElysiaForm(response))
    return new Response(formToFormData(response), set);
  if (typeof response?.next === "function" || response instanceof ReadableStream)
    return handleStream(response, set, request, undefined, owned);
  if (typeof response?.then === "function")
    return response.then((x) => remap(x, set, request, owned));
  if (Array.isArray(response))
    return Response.json(response, set);
  if (typeof response?.toResponse === "function")
    return remap(response.toResponse(), set, request, owned);
  if (responseTag(response) === "Cookie" && Cookie.isCookie(response))
    return remap(response.value, set, request, owned);
  return new Response(response, set);
}
function remap(response, set, request, owned) {
  return set ? mapResponse(response, set, request, owned) : mapCompactResponse(response, request, owned);
}
var handleResponse = createResponseHandler();
var handleStream = createStreamHandler({
  mapResponse,
  mapCompactResponse
});

// node_modules/elysia/dist/adapter/web-standard/utils.mjs
var DOT = 46;
var BRACKET_O = 91;
var BRACKET_C = 93;
var QUOTE_1 = 39;
var QUOTE_2 = 34;
var ZERO = 48;
var NINE = 57;
var BRACE_O = 123;
var BRACE_C = 125;
var HAS_FILE = typeof File !== "undefined";
var HAS_NESTING = /[.[]/;
var MAX_NESTING = 64;
var MAX_NESTED_NODES = 1e5;
function tryParseJson(val) {
  const code = val.charCodeAt(0);
  const closer = code === BRACE_O ? BRACE_C : code === BRACKET_O ? BRACKET_C : 0;
  if (closer === 0 || val.charCodeAt(val.length - 1) !== closer)
    return;
  try {
    const p = JSON.parse(val);
    if (p)
      return p;
  } catch {}
}
function resolveValue(entries) {
  const length = entries.length;
  if (length === 1) {
    const v = entries[0];
    return typeof v === "string" ? tryParseJson(v) ?? v : v;
  }
  let jsonObj;
  let files;
  const result = new Array(length);
  for (let i = 0;i < length; i++) {
    const e = entries[i];
    if (typeof e === "string") {
      const parsed = tryParseJson(e);
      if (jsonObj === undefined && parsed && !Array.isArray(parsed))
        jsonObj = parsed;
      result[i] = parsed ?? e;
    } else {
      if (HAS_FILE && e instanceof File)
        (files ??= []).push(e);
      result[i] = e;
    }
  }
  if (files && jsonObj) {
    if (files.length === 1 && !("file" in jsonObj))
      jsonObj.file = files[0];
    else if (!("files" in jsonObj))
      jsonObj.files = files;
    return jsonObj;
  }
  return result;
}
function setNested(body, path, value, budget) {
  let current = body;
  let i = 0;
  let depth = 0;
  const len = path.length;
  while (i < len) {
    if (++depth > MAX_NESTING)
      return;
    let key;
    let nextIsArrayIdx = false;
    if (path.charCodeAt(i) === BRACKET_O) {
      const ch2 = path.charCodeAt(++i);
      if (ch2 === QUOTE_1 || ch2 === QUOTE_2) {
        const start = ++i;
        while (i < len && path.charCodeAt(i) !== ch2)
          i++;
        key = path.slice(start, i);
        i += 2;
      } else {
        const start = i;
        let allDigits = i < len;
        while (i < len && path.charCodeAt(i) !== BRACKET_C) {
          const c = path.charCodeAt(i);
          if (c < ZERO || c > NINE)
            allDigits = false;
          i++;
        }
        const segment = path.slice(start, i);
        key = allDigits ? +segment : segment;
        i++;
      }
    } else {
      const start = i;
      while (i < len) {
        const c = path.charCodeAt(i);
        if (c === DOT || c === BRACKET_O)
          break;
        i++;
      }
      key = path.slice(start, i);
    }
    if (path.charCodeAt(i) === DOT)
      i++;
    if (typeof key === "string" && dangerousKeys.has(key))
      return;
    if (Array.isArray(current) && !(typeof key === "number" && Number.isInteger(key) && key >= 0 && key <= current.length))
      return;
    if (i >= len) {
      current[key] = value;
      return;
    }
    if (path.charCodeAt(i) === BRACKET_O) {
      const code = path.charCodeAt(i + 1);
      nextIsArrayIdx = code >= ZERO && code <= NINE;
    }
    const existing = current[key];
    if (existing === undefined) {
      if (--budget.left < 0)
        return;
      current = current[key] = nextIsArrayIdx ? [] : new EmptyObject;
      continue;
    }
    if (typeof existing === "object" && (!HAS_FILE || !(existing instanceof File))) {
      current = existing;
      continue;
    }
    if (typeof existing === "string") {
      const parsed = tryParseJson(existing);
      if (parsed && !Array.isArray(parsed)) {
        current = current[key] = parsed;
        continue;
      }
    }
    if (--budget.left < 0)
      return;
    current = current[key] = nextIsArrayIdx ? [] : new EmptyObject;
  }
}
function formDataToObject(form) {
  const body = new EmptyObject;
  let grouped;
  form.forEach((value, key) => {
    const list = (grouped ??= /* @__PURE__ */ new Map).get(key);
    if (list)
      list.push(value);
    else
      grouped.set(key, [value]);
  });
  if (!grouped)
    return body;
  const budget = { left: MAX_NESTED_NODES };
  for (const [key, entries] of grouped)
    if (HAS_NESTING.test(key))
      setNested(body, key, resolveValue(entries), budget);
    else if (!(key in body))
      body[key] = resolveValue(entries);
  return body;
}

// node_modules/deuri/index.js
var TRANSITION = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 7, 7, 10, 9, 9, 9, 11, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
var NEXT_STATE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 24, 36, 48, 60, 72, 84, 96, 0, 12, 12, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 48, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
var MASK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 0, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
var value = (code) => code > 47 && code < 58 ? code - 48 : code > 64 && code < 71 ? code - 55 : code > 96 && code < 103 ? code - 87 : 255;
var deuri_default = (str) => {
  let percentIdx = str.indexOf("%");
  if (percentIdx === -1)
    return str;
  let maxPercentIdx = str.length - 3;
  if (percentIdx > maxPercentIdx)
    return str;
  for (let decoded = "", codepoint = 0, startOfOctets = percentIdx, state = 12, startIdx = 0, high, low;; ) {
    if ((high = value(str.charCodeAt(percentIdx + 1))) === 255 || (low = value(str.charCodeAt(percentIdx + 2))) === 255) {
      if (state !== 12) {
        decoded += str.slice(startIdx, startOfOctets) + "\uFFFD";
        state = 12;
        startIdx = percentIdx;
      }
      percentIdx = str.indexOf("%", percentIdx + 1);
    } else {
      high = high << 4 | low;
      state = NEXT_STATE[state + TRANSITION[high]];
      if (state === 0) {
        decoded += str.slice(startIdx, startOfOctets) + "\uFFFD";
        state = 12;
        if (percentIdx === startOfOctets) {
          startIdx = percentIdx + 3;
          percentIdx = str.indexOf("%", startIdx);
        } else {
          startIdx = startOfOctets = percentIdx;
          codepoint = 0;
          continue;
        }
      } else {
        codepoint = codepoint << 6 | MASK[high];
        if (state === 12) {
          decoded += str.slice(startIdx, startOfOctets) + (codepoint <= 65535 ? String.fromCharCode(codepoint) : String.fromCharCode(55232 + (codepoint >> 10), 56320 | 1023 & codepoint));
          startIdx = percentIdx + 3;
          percentIdx = str.indexOf("%", startIdx);
        } else {
          percentIdx += 3;
          if (str.charCodeAt(percentIdx) === 37 && !(percentIdx > maxPercentIdx))
            continue;
          decoded += str.slice(startIdx, startOfOctets) + "\uFFFD";
          state = 12;
          startIdx = percentIdx;
          percentIdx = str.indexOf("%", startIdx + 1);
        }
      }
    }
    if (percentIdx === -1 || percentIdx > maxPercentIdx)
      return decoded + str.slice(startIdx);
    startOfOctets = percentIdx;
    codepoint = 0;
  }
};

// node_modules/elysia/dist/parse-query.mjs
var KEY_HAS_PLUS = 1;
var KEY_NEEDS_DECODE = 2;
var VALUE_HAS_PLUS = 4;
var VALUE_NEEDS_DECODE = 8;
function splitRawParts(raw, flags) {
  const parts = raw.split(",");
  if (flags & VALUE_NEEDS_DECODE)
    for (let i = 0;i < parts.length; i++)
      parts[i] = deuri_default(parts[i]) ?? parts[i];
  return parts;
}
function parseQueryFromURL(input, startIndex = input.indexOf("?", 11), array, object) {
  const result = new EmptyObject;
  if (startIndex === -1)
    return result;
  let flags = 0;
  const inputLength = input.length;
  let startingIndex = startIndex;
  let equalityIndex = startingIndex;
  for (let i = startIndex + 1;i < inputLength; i++)
    switch (input.charCodeAt(i)) {
      case 38:
        processKeyValuePairFromURL(input, i, result, startingIndex, equalityIndex, flags, array, object);
        startingIndex = i;
        equalityIndex = i;
        flags = 0;
        break;
      case 61:
        if (equalityIndex <= startingIndex)
          equalityIndex = i;
        else
          flags |= VALUE_NEEDS_DECODE;
        break;
      case 43:
        if (equalityIndex > startingIndex)
          flags |= VALUE_HAS_PLUS;
        else
          flags |= KEY_HAS_PLUS;
        break;
      case 37:
        if (equalityIndex > startingIndex)
          flags |= VALUE_NEEDS_DECODE;
        else
          flags |= KEY_NEEDS_DECODE;
        break;
    }
  if (startingIndex < inputLength)
    processKeyValuePairFromURL(input, inputLength, result, startingIndex, equalityIndex, flags, array, object);
  return result;
}
function processKeyValuePairFromURL(input, endIndex, result, startingIndex, equalityIndex, flags, array, object) {
  const hasBothKeyValuePair = equalityIndex > startingIndex;
  const effectiveEqualityIndex = hasBothKeyValuePair ? equalityIndex : endIndex;
  const keySlice = input.slice(startingIndex + 1, effectiveEqualityIndex);
  if (!hasBothKeyValuePair && keySlice.length === 0)
    return;
  let finalKey = keySlice;
  if (flags & KEY_HAS_PLUS)
    finalKey = finalKey.replace(/\+/g, " ");
  if (flags & KEY_NEEDS_DECODE)
    finalKey = deuri_default(finalKey) || finalKey;
  let finalValue = "";
  if (hasBothKeyValuePair) {
    let valueSlice = input.slice(equalityIndex + 1, endIndex);
    if (flags & VALUE_HAS_PLUS)
      valueSlice = valueSlice.replace(/\+/g, " ");
    if (flags & VALUE_NEEDS_DECODE)
      valueSlice = deuri_default(valueSlice) || valueSlice;
    finalValue = valueSlice;
  }
  const currentValue = result[finalKey];
  if (array && array?.[finalKey]) {
    let rawValue = hasBothKeyValuePair ? input.slice(equalityIndex + 1, endIndex) : "";
    if (flags & VALUE_HAS_PLUS)
      rawValue = rawValue.replace(/\+/g, " ");
    const rawBracket = rawValue.charCodeAt(0) === 91 && rawValue.charCodeAt(rawValue.length - 1) === 93;
    const decodedBracket = !rawBracket && finalValue.charCodeAt(0) === 91 && finalValue.charCodeAt(finalValue.length - 1) === 93;
    if (rawBracket || decodedBracket) {
      let toBracketArray;
      if (rawBracket)
        toBracketArray = rawValue.length === 2 ? [] : splitRawParts(rawValue.slice(1, -1), flags);
      else {
        const inner = finalValue.slice(1, -1);
        toBracketArray = inner === "" ? [] : inner.split(",");
      }
      if (object && object?.[finalKey])
        try {
          finalValue = JSON.parse(finalValue);
        } catch {
          finalValue = toBracketArray;
        }
      else
        finalValue = toBracketArray;
      if (currentValue === undefined)
        result[finalKey] = finalValue;
      else if (Array.isArray(currentValue))
        for (let i = 0;i < finalValue.length; i++)
          currentValue.push(finalValue[i]);
      else {
        result[finalKey] = finalValue;
        result[finalKey].unshift(currentValue);
      }
    } else {
      if (object && object?.[finalKey] && finalValue.charCodeAt(0) === 123)
        try {
          finalValue = JSON.parse(finalValue);
        } catch {}
      else if (currentValue === undefined && !(object && object?.[finalKey]) && rawValue.indexOf(",") !== -1)
        finalValue = splitRawParts(rawValue, flags);
      if (currentValue === undefined)
        result[finalKey] = Array.isArray(finalValue) ? finalValue : [finalValue];
      else if (Array.isArray(currentValue))
        currentValue.push(finalValue);
      else
        result[finalKey] = [currentValue, finalValue];
    }
  } else if (object?.[finalKey] && finalValue.charCodeAt(0) === 123)
    try {
      result[finalKey] = JSON.parse(finalValue);
    } catch {
      result[finalKey] = finalValue;
    }
  else
    result[finalKey] = finalValue;
}
function parseQuery(input) {
  const result = new EmptyObject;
  let flags = 0;
  const inputLength = input.length;
  let startingIndex = -1;
  let equalityIndex = -1;
  for (let i = 0;i < inputLength; i++)
    switch (input.charCodeAt(i)) {
      case 38:
        processKeyValuePair(input, i, result, startingIndex, equalityIndex, flags);
        startingIndex = i;
        equalityIndex = i;
        flags = 0;
        break;
      case 61:
        if (equalityIndex <= startingIndex)
          equalityIndex = i;
        else
          flags |= VALUE_NEEDS_DECODE;
        break;
      case 43:
        if (equalityIndex > startingIndex)
          flags |= VALUE_HAS_PLUS;
        else
          flags |= KEY_HAS_PLUS;
        break;
      case 37:
        if (equalityIndex > startingIndex)
          flags |= VALUE_NEEDS_DECODE;
        else
          flags |= KEY_NEEDS_DECODE;
        break;
    }
  if (startingIndex < inputLength)
    processKeyValuePair(input, inputLength, result, startingIndex, equalityIndex, flags);
  return result;
}
function processKeyValuePair(input, endIndex, result, startingIndex, equalityIndex, flags) {
  const hasBothKeyValuePair = equalityIndex > startingIndex;
  const effectiveEqualityIndex = hasBothKeyValuePair ? equalityIndex : endIndex;
  const keySlice = input.slice(startingIndex + 1, effectiveEqualityIndex);
  if (!hasBothKeyValuePair && keySlice.length === 0)
    return;
  let finalKey = keySlice;
  if (flags & KEY_HAS_PLUS)
    finalKey = finalKey.replace(/\+/g, " ");
  if (flags & KEY_NEEDS_DECODE)
    finalKey = deuri_default(finalKey) || finalKey;
  let finalValue = "";
  if (hasBothKeyValuePair) {
    let valueSlice = input.slice(equalityIndex + 1, endIndex);
    if (flags & VALUE_HAS_PLUS)
      valueSlice = valueSlice.replace(/\+/g, " ");
    if (flags & VALUE_NEEDS_DECODE)
      valueSlice = deuri_default(valueSlice) || valueSlice;
    finalValue = valueSlice;
  }
  const currentValue = result[finalKey];
  if (currentValue === undefined)
    result[finalKey] = finalValue;
  else if (Array.isArray(currentValue))
    currentValue.push(finalValue);
  else
    result[finalKey] = [currentValue, finalValue];
}

// node_modules/elysia/dist/adapter/web-standard/parse.mjs
function parseFormData(context) {
  return context.request.formData().then(formDataToObject);
}
var parse2 = {
  arrayBuffer: (context) => context.request.arrayBuffer(),
  formData: parseFormData,
  json: (context) => context.request.json(),
  text: (context) => context.request.text(),
  urlencoded: (context) => context.request.text().then(parseQuery),
  default(context, ct) {
    switch (ct.charCodeAt(12)) {
      case 106:
        if (ct === "application/json")
          return context.request.json();
        break;
      case 120:
        if (ct === "application/x-www-form-urlencoded")
          return context.request.text().then(parseQuery);
        break;
      case 111:
        if (ct === "application/octet-stream")
          return context.request.arrayBuffer();
        break;
      case 114:
        if (ct === "multipart/form-data")
          return parseFormData(context);
    }
    if (ct.charCodeAt(0) === 116 && ct.startsWith("text/"))
      return context.request.text();
    if (ct.endsWith("+json"))
      return context.request.json();
  }
};

// node_modules/elysia/dist/adapter/web-standard/index.mjs
var WebStandardAdapter = createAdapter({
  parse: parse2,
  response: {
    map: mapResponse,
    supportsDefaultHeaderSink: true,
    compact: mapCompactResponse
  }
});

// node_modules/elysia/dist/adapter/origin.mjs
var origin = { request: undefined };

// node_modules/elysia/dist/handler/utils.mjs
var isPreallocateResponseUnsafe = isCloudflareWorker || isFastly || env.ELYSIA_PREALLOCATE_RESPONSE === "false";
var emptyResponse = isPreallocateResponseUnsafe ? { clone: () => new Response(null) } : new Response(null);
var notFoundBase;
var notFoundBody;
var notFoundResponse;
function getNotFoundBody() {
  const base = HTTPError.typeBase;
  if (notFoundBody === undefined || base !== notFoundBase) {
    notFoundBase = base;
    notFoundResponse = undefined;
    notFoundBody = JSON.stringify({
      type: problemTypeOf("not-found"),
      code: "not-found",
      status: 404,
      title: "Not Found"
    });
  }
  return notFoundBody;
}
var notFoundInit = {
  status: 404,
  headers: { "content-type": PROBLEM_JSON }
};
function getNotFound() {
  const body = getNotFoundBody();
  if (isPreallocateResponseUnsafe)
    return new Response(body, notFoundInit);
  return (notFoundResponse ??= new Response(body, notFoundInit)).clone();
}
function forwardError(value) {
  if (value instanceof Error)
    throw value;
  return value;
}
function returnedErrorClasses(hook) {
  const error = hook?.error;
  if (!error)
    return;
  let into;
  const list = Array.isArray(error) ? error : [error];
  for (let i = 0;i < list.length; i++) {
    const errorClass = list[i]?.["~errorClass"];
    if (errorClass && !into?.includes(errorClass))
      (into ??= []).push(errorClass);
  }
  return into;
}
var forwardErrorOf = (classes) => (value) => {
  if (value instanceof Error)
    throw value;
  for (let i = 0;i < classes.length; i++)
    if (value instanceof classes[i])
      throw value;
  return value;
};
function finalizeRouteError(app, context, error, sign, route, result, step) {
  const finalize = app["~finalizeError"];
  if (!finalize)
    throw error;
  return finalize(context, error, sign, false, route, result, step);
}
var finalizeRouteErrorOf = (route) => route?.error?.length || route?.mapResponse?.length || route?.runAfterResponse?.length ? (app, context, error, sign, result, step) => finalizeRouteError(app, context, error, sign, route, result, step) : finalizeRouteError;
function registerDeriveDisposable(context, value, scan = context) {
  if (!isDisposable(value))
    return;
  if (isSingleton(value))
    return;
  for (const key in scan)
    if (scan[key] === value)
      return;
  const stack = context["~dispose"] ??= [];
  for (const release of stack)
    if (release.value === value)
      return;
  const disposable = value;
  const asyncDispose = disposable[Symbol.asyncDispose];
  const dispose = typeof asyncDispose === "function" ? asyncDispose : disposable[Symbol.dispose];
  const release = () => dispose.call(value);
  release.value = value;
  stack.push(release);
}
async function drainDisposables(context) {
  const stack = context["~dispose"];
  if (!stack)
    return;
  try {
    if (!Array.isArray(stack))
      throw new TypeError("Invalid disposable stack");
    const errors = [];
    while (stack.length)
      try {
        await stack.pop()();
      } catch (error) {
        errors.push(error);
      }
    if (errors.length)
      throw errors.length === 1 ? errors[0] : new AggregateError(errors, "Multiple disposers failed");
  } catch (error) {
    console.error(error);
  }
}

// node_modules/elysia/dist/compile/handler/utils.mjs
var noTrace = {
  begin: "",
  end: () => ""
};
function cloneResponse(r) {
  if (r instanceof Response) {
    const cloned = r.clone();
    skipClone.add(cloned);
    return cloned;
  }
  return r;
}
function cloneStaticValue(value) {
  if (ElysiaFile.isElysiaFile(value))
    return value;
  try {
    const cloned = structuredClone(value);
    if (Object.getPrototypeOf(value) === ElysiaStatus.prototype)
      Object.setPrototypeOf(cloned, ElysiaStatus.prototype);
    return cloned;
  } catch {
    return value;
  }
}
function hasRequestBody(request) {
  const length = request.headers.get("content-length");
  if (length !== null)
    return length !== "0";
  if (request.headers.get("transfer-encoding") !== null)
    return true;
  return request.body != null;
}
function armEntryAbort(context) {
  const sig = context["~sig"];
  if (sig !== undefined)
    return sig.aborted === true;
  if (context.request === origin.request)
    return false;
  return (context["~sig"] = context.request.signal).aborted;
}
var traceName = (fn) => fn?.name && typeof fn.name === "string" ? fn.name : "anonymous";
var traceChild = (report, fn) => report?.resolveChild(traceName(fn)) ?? noTrace;
var toArray = (v) => Array.isArray(v) ? v : [v];
var mapTransform = /* @__PURE__ */ map((i, fn, [mode, report, arm]) => {
  const t = traceChild(report, fn);
  const call = mode ? awaitSite(`tf${at(i)}(c)`, fn, mode, "_tf", arm) : `tf${at(i)}(c)
`;
  return t.begin + call + t.end();
});
var deriveKeyCache = /* @__PURE__ */ new WeakMap;
function extractDeriveKeys(fn) {
  const cached = deriveKeyCache.get(fn);
  if (cached !== undefined)
    return cached;
  let src;
  try {
    src = Function.prototype.toString.call(fn);
  } catch {
    src = undefined;
  }
  const result = src === undefined || src.includes("[native code]") || src.includes("...") ? null : returnedObjectKeys(src);
  deriveKeyCache.set(fn, result);
  return result;
}
function returnedObjectKeys(src) {
  const tokens = scanTokens(src);
  if (!tokens)
    return null;
  const isPunct = (i, value) => tokens[i]?.k === "p" && tokens[i].value === value;
  const spaceOnlyAfter = (i) => {
    const token = tokens[i];
    return /^[ \t\n\r]*$/.test(src.slice(token.at + token.value.length + (token.k === "s" ? 2 : 0), tokens[i + 1]?.at));
  };
  let open = -1;
  let parens = 0;
  let depth = 0;
  for (let i = 0;i < tokens.length; i++) {
    const { k, value } = tokens[i];
    if (k === "i") {
      if (depth === 0 && value === "function")
        break;
    } else if (k !== "p")
      continue;
    else if (value === "(" || value === "[" || value === "{")
      depth++;
    else if (value === ")" || value === "]" || value === "}")
      depth--;
    else if (depth === 0 && value === "=>") {
      if (!spaceOnlyAfter(i))
        return null;
      if (isPunct(i + 1, "(")) {
        if (!spaceOnlyAfter(i + 1) || !isPunct(i + 2, "{"))
          return null;
        open = i + 2;
        parens = 1;
      } else if (!isPunct(i + 1, "{"))
        return null;
      break;
    }
  }
  if (open === -1) {
    let at = -1;
    for (let i = 0;i < tokens.length; i++) {
      const { k, value } = tokens[i];
      if (k !== "i")
        continue;
      if (value === "return") {
        if (at !== -1)
          return null;
        at = i;
      } else if (value.includes("return") && /[^\w$]/.test(value))
        return null;
    }
    if (at === -1)
      return null;
    for (;spaceOnlyAfter(at) && isPunct(at + 1, "("); at++)
      parens++;
    if (!spaceOnlyAfter(at) || !isPunct(at + 1, "{"))
      return null;
    open = at + 1;
  }
  const keys = [];
  let i = open + 1;
  while (!isPunct(i, "}")) {
    const key = tokens[i];
    if (!key || (key.k === "s" ? key.value.includes("\\") : key.k !== "i" || !/^[\w$]+$/.test(key.value)) || !spaceOnlyAfter(i) || !isPunct(i + 1, ":"))
      return null;
    keys.push(key.value);
    for (depth = 0, i += 2;; i++) {
      const token = tokens[i];
      if (!token)
        return null;
      if (token.k !== "p")
        continue;
      const { value } = token;
      if (value === "(" || value === "[" || value === "{")
        depth++;
      else if (value === ")" || value === "]" || value === "}") {
        if (depth === 0) {
          if (value !== "}")
            return null;
          break;
        }
        depth--;
      } else if (value === "," && depth === 0)
        break;
    }
    if (isPunct(i, ","))
      i++;
  }
  for (;parens; parens--)
    if (!isPunct(++i, ")"))
      return null;
  return i + 1 === tokens.length || isPunct(i + 1, ";") || isPunct(i + 1, "}") ? keys : null;
}
function mergeDerive(context, derivative) {
  if (Object.hasOwn(derivative, "__proto__")) {
    for (const key of Object.keys(derivative))
      registerDeriveDisposable(context, derivative[key]);
    assignOwn(context, derivative);
  } else {
    const own = Object.assign({}, derivative);
    for (const key of Reflect.ownKeys(own)) {
      registerDeriveDisposable(context, own[key]);
      context[key] = own[key];
    }
  }
}
function replaceDeriveContext(context, derivative) {
  const next = Object.create(Object.getPrototypeOf(context));
  assignOwn(next, derivative);
  next.request = context.request;
  next["~sig"] = context["~sig"];
  next["~afterResponse"] = context["~afterResponse"];
  next["~dispose"] = context["~dispose"];
  next.store = context.store;
  next.set = context.set;
  next.body = context.body;
  next.query = context.query;
  next.params = context.params;
  next.headers = context.headers;
  next.cookie = context.cookie;
  next.server = context.server;
  next.path = context.path;
  next.route = context.route;
  next.rid = context.rid;
  next.trace = context.trace;
  next.qi = context.qi;
  next.responseValue = context.responseValue;
  next.error = context.error;
  next.status = context.status;
  next.redirect = context.redirect;
  return next;
}
function deriveModes(hooks, entries) {
  const queues = deriveQueues(entries);
  if (!queues)
    return;
  let found = false;
  const modes = Array(hooks.length);
  for (let i = 0;i < hooks.length; i++) {
    const entry = queues.get(hooks[i])?.shift();
    if (entry === undefined || isPlainDeriveEntry(entry))
      continue;
    modes[i] = isMapDeriveEntry(entry);
    found = true;
  }
  return found ? modes : undefined;
}
var deriveEntriesOf = (part) => part?.["~deriveEntries"];
function sharesDerive(part, index, parts) {
  const entries = deriveEntriesOf(part);
  if (entries)
    for (let i = 0;i < parts.length; i++) {
      const other = parts[i]?.beforeHandle;
      if (i === index || !other)
        continue;
      for (let j = 0;j < entries.length; j++) {
        const fn = deriveEntryFn(entries[j]);
        if (Array.isArray(other) ? other.includes(fn) : other === fn)
          return true;
      }
    }
  return false;
}
function joinDeriveEntries(parts) {
  if (!parts.some(sharesDerive))
    return;
  const hooks = [];
  let at;
  for (const part of parts) {
    const value = part?.beforeHandle;
    if (!value)
      continue;
    const queues = deriveQueues(deriveEntriesOf(part));
    for (const fn of toArray(value)) {
      const entry = queues?.get(fn)?.shift();
      if (entry !== undefined && !isPlainDeriveEntry(entry))
        (at ??= [])[hooks.length] = entry;
      hooks.push(fn);
    }
  }
  if (at)
    return occurrenceDeriveEntries(hooks, at);
}
function mapBeforeHandle(_hooks, derive, link, mode, report, abortGuard, arm, errorClasses) {
  const hooks = toArray(_hooks);
  const modes = deriveModes(hooks, derive);
  const tail = asyncTail(mode);
  let code = "";
  let needsEs = false;
  const early = "if(tmp instanceof es||tmp instanceof Error" + (errorClasses ? "||ec.some((C)=>tmp instanceof C)" : "") + `)_r=tmp
`;
  for (let i = 0;i < hooks.length; i++) {
    const fn = hooks[i];
    const guard = i > 0 ? `${abortGuard ? `!${abortGuard}&&` : ""}_r===undefined` : undefined;
    if (tail)
      code += tailStage(tail, guard);
    else if (guard)
      code += `if(${guard}){
`;
    const t = traceChild(report, fn);
    code += t.begin;
    code += awaitSite(`bf${at(i)}(c)`, fn, mode, "tmp", arm);
    if (modes?.[i] !== undefined) {
      needsEs = true;
      if (modes[i]) {
        link(replaceDeriveContext, "rdc");
        link(registerDeriveDisposable, "dsp");
        code += early + `else if(tmp){if(typeof tmp==='object'||typeof tmp==='function'){const _pc=c;c=rdc(c,tmp);for(const _k of Reflect.ownKeys(tmp))dsp(c,c[_k],_pc)}tmp=undefined}
`;
      } else {
        const keys = extractDeriveKeys(fn);
        const keyed = !!keys && !!keys.length && !keys.includes("__proto__");
        const merge = keyed ? keys.map((k) => `_v=tmp[${JSON.stringify(k)}];dsp(c,_v);c[${JSON.stringify(k)}]=_v`).join(";") : "mdr(c,tmp)";
        if (keyed)
          link(registerDeriveDisposable, "dsp");
        else
          link(mergeDerive, "mdr");
        code += early + `else if(tmp){${merge};tmp=undefined}
`;
      }
    } else
      code += `if(tmp!==undefined)_r=tmp
`;
    code += t.end("tmp");
    if (tail || guard)
      code += `}
`;
  }
  if (needsEs) {
    link(ElysiaStatus, "es");
    if (errorClasses)
      link(errorClasses, "ec");
  }
  return code;
}
var compactBeforeHandleChunks = (prefix) => {
  const chunks = [];
  for (let chunk = prefix.tail;chunk; chunk = chunk.parent)
    chunks.push(chunk);
  return chunks;
};
function runBeforeHandlePrefix(prefix, context, abort) {
  const chunks = compactBeforeHandleChunks(prefix);
  let first = true;
  for (let i = chunks.length - 1;i >= 0; i--) {
    const values = chunks[i].values;
    for (let j = 0;j < values.length; j++) {
      if (!first && abort && context["~sig"]?.aborted)
        return;
      first = false;
      const result = values[j](context);
      if (result !== undefined)
        return result;
    }
  }
}
async function runBeforeHandlePrefixAsync(prefix, context, abort) {
  const chunks = compactBeforeHandleChunks(prefix);
  let first = true;
  for (let i = chunks.length - 1;i >= 0; i--) {
    const values = chunks[i].values;
    for (let j = 0;j < values.length; j++) {
      if (!first && abort && context["~sig"]?.aborted)
        return;
      first = false;
      let result = values[j](context);
      if (typeof result?.then === "function") {
        result = await result;
        if (abort)
          context["~sig"] ??= context.request.signal;
      }
      if (result !== undefined)
        return result;
    }
  }
}
function mapChainHook(_hooks, prefix, mode, report, abortGuard, arm) {
  const hooks = toArray(_hooks);
  const tail = asyncTail(mode);
  let code = "";
  for (let i = 0;i < hooks.length; i++) {
    const fn = hooks[i];
    const guard = i > 0 ? `${abortGuard ? `!${abortGuard}&&` : ""}tmp===undefined` : undefined;
    if (tail)
      code += tailStage(tail, guard);
    else if (guard)
      code += `if(${guard}){
`;
    const t = traceChild(report, fn);
    code += t.begin;
    code += awaitSite(`${prefix}${at(i)}(c)`, fn, mode, "tmp", arm);
    code += t.end("tmp");
    if (tail || guard)
      code += `}
`;
  }
  code += tailPlain(mode, `if(tmp!==undefined)_r=c.responseValue=tmp
`);
  return code;
}
var mapAfterResponse = /* @__PURE__ */ map((i, fn, [report]) => {
  const t = traceChild(report, fn);
  const call = isAsyncFunction(fn) ? `await ar${at(i)}(c)
` : `let _ar=ar${at(i)}(c)
if(typeof _ar?.then==='function')await _ar
`;
  return `try{${t.begin}${call}${t.end()}}catch(_e){${t.end("_e")}console.error(_e)}
`;
});
var mapError = /* @__PURE__ */ map((i, fn, [mode, arm, answered]) => awaitSite(`er${at(i)}(c)`, fn, mode, "_r", arm) + `if(_r!==undefined){
${answered}}
`);
function map(map) {
  return function(event, rest, abortGuard, tail) {
    if (Array.isArray(event)) {
      let code = "";
      for (let i = 0;i < event.length; i++) {
        const guard = i > 0 && abortGuard ? `!${abortGuard}` : undefined;
        if (tail)
          code += tailStage(tail, guard);
        else if (guard)
          code += `if(${guard}){
`;
        code += map(i, event[i], rest);
        if (tail || guard)
          code += `}
`;
      }
      return code;
    } else if (tail)
      return tailStage(tail) + map(undefined, event, rest) + `}
`;
    else
      return map(undefined, event, rest);
  };
}
var at = (index) => index === undefined ? "" : `[${index}]`;
function arrayItemSchema(v) {
  if (!v)
    return;
  if (v.type === "array" || v["~kind"] === "Array")
    return v.items;
  if (Array.isArray(v.anyOf))
    for (const x of v.anyOf) {
      const it = arrayItemSchema(x);
      if (it)
        return it;
    }
}
function containsObjectSchema(v) {
  if (!v)
    return false;
  if (v.type === "object" || v["~kind"] === "Object")
    return true;
  if (Array.isArray(v.anyOf))
    return v.anyOf.some(containsObjectSchema);
  return false;
}
function containsArray(v, seen) {
  if (!v || typeof v !== "object")
    return false;
  if (seen?.has(v))
    return false;
  if (v.type === "array" || v["~kind"] === "Array")
    return true;
  if (v["~elyTyp"] === ELYSIA_TYPES.ArrayString)
    return true;
  for (const key of [
    "anyOf",
    "allOf",
    "oneOf"
  ]) {
    const arr = v[key];
    if (Array.isArray(arr)) {
      seen ??= /* @__PURE__ */ new WeakSet;
      seen.add(v);
      for (const x of arr)
        if (containsArray(x, seen))
          return true;
    }
  }
  return false;
}
function getQueryParseArgsCollect(node, seen, state) {
  if (!node || typeof node !== "object" || seen.has(node))
    return;
  seen.add(node);
  const props = node.properties;
  if (props)
    for (const k in props) {
      const v = props[k];
      const isArray = containsArray(v);
      if (isArray)
        (state.array ??= Object.create(null))[k] = 1;
      if (isArray && containsObjectSchema(arrayItemSchema(v)) || v?.["~elyTyp"] === ELYSIA_TYPES.ObjectString)
        (state.object ??= Object.create(null))[k] = 1;
    }
  for (const key of [
    "anyOf",
    "allOf",
    "oneOf"
  ]) {
    const arr = node[key];
    if (Array.isArray(arr))
      for (const x of arr)
        getQueryParseArgsCollect(x, seen, state);
  }
}
var queryParseChannelsCache = /* @__PURE__ */ new WeakMap;
function getQueryParseChannels(querySchema) {
  if (!querySchema || typeof querySchema !== "object")
    return;
  const cached = queryParseChannelsCache.get(querySchema);
  if (cached !== undefined)
    return cached ?? undefined;
  const state = {
    array: undefined,
    object: undefined
  };
  getQueryParseArgsCollect(querySchema, /* @__PURE__ */ new WeakSet, state);
  const result = state.array || state.object ? state : null;
  queryParseChannelsCache.set(querySchema, result);
  return result ?? undefined;
}
var asyncTail = (mode) => typeof mode === "object" && mode.async ? mode : undefined;
function awaitSite(call, fn, mode, target, arm = "") {
  if (typeof mode !== "object")
    return `${target}=${call}
${awaitGuard(fn, mode, target, arm)}`;
  const k = mode.n++;
  mode.sites.push(`${mode.e ? "e:" : ""}${target}=${call}`);
  return mode.async ? `${target}=_rk===${k}?_y:${call}
if(_rk===${k}||typeof ${target}?.then==='function'){${arm ? `;${arm}
` : ""}${target}=await ${target}}
` : `${target}=${call}
if(typeof ${target}?.then==='function')return _t(c,${k},${target},${mode.r ? "_r" : "undefined"},${mode.e ? "e" : "undefined"}${mode.live})
`;
}
var tailStage = (mode, guard) => `if(_rk<=${mode.n}${guard ? `&&(_rk===${mode.n}||${guard})` : ""}){
`;
var tailPlain = (mode, code) => !code || !asyncTail(mode) ? code : mode.n ? `if(_rk<${mode.n}){
${code}}
` : "";
function awaitGuard(fn, mode, target, arm = "") {
  if (!mode)
    return "";
  const code = `${arm ? `;${arm}
` : ""}${target}=await ${target}
`;
  return isAsyncFunction(fn) ? code : `if(typeof ${target}?.then==='function'){${code}}
`;
}

// node_modules/elysia/dist/cookie/utils.mjs
function parseCookieRawSync(cookieString, _config) {
  if (!cookieString)
    return new EmptyObject;
  const cookies = parse(cookieString);
  const out = cookies;
  for (const name in cookies) {
    const v = cookies[name];
    if (v === undefined)
      continue;
    out[name] = maybeJsonDecode(deuri_default(v));
  }
  return out;
}
function parseCookieRawDeferred(cookieString, _config) {
  return cookieString ? parse(cookieString) : new EmptyObject;
}
function parseCookieRawLazy(cookieString, config) {
  if (!cookieString)
    return new EmptyObject;
  const cookies = parse(cookieString);
  const out = cookies;
  for (const name in cookies) {
    const v = cookies[name];
    if (v === undefined)
      continue;
    const decoded = deuri_default(v);
    out[name] = resolveSignSecrets(name, config) !== undefined ? decoded : maybeJsonDecode(decoded);
  }
  return out;
}
var invalidSignatureMarker = () => {
  const marker = nullObject();
  marker["~invalid"] = 1;
  return marker;
};
async function parseCookieRaw(cookieString, config, lazy) {
  if (!config.hasSign)
    return parseCookieRawSync(cookieString, config);
  if (hasSyncHmac)
    return parseCookieRawSigned(cookieString, config, lazy);
  if (!cookieString)
    return new EmptyObject;
  const cookies = parse(cookieString);
  const out = cookies;
  for (const name in cookies) {
    const v = cookies[name];
    if (v === undefined)
      continue;
    let value = deuri_default(v);
    const signCheck = resolveSignSecrets(name, config);
    if (signCheck !== undefined)
      try {
        value = await unsignWithSecrets(name, value, signCheck, acceptsLegacySignature(name, config));
      } catch (error) {
        if (!lazy || !(error instanceof InvalidCookie))
          throw error;
        out[name] = invalidSignatureMarker();
        continue;
      }
    out[name] = maybeJsonDecode(value);
  }
  return out;
}
function parseCookieRawSigned(cookieString, config, lazy) {
  if (!config.hasSign)
    return parseCookieRawSync(cookieString, config);
  if (!cookieString)
    return new EmptyObject;
  const cookies = parse(cookieString);
  const out = cookies;
  for (const name in cookies) {
    const v = cookies[name];
    if (v === undefined)
      continue;
    let value = deuri_default(v);
    const signCheck = resolveSignSecrets(name, config);
    if (signCheck !== undefined)
      try {
        value = unsignWithSecretsSync(name, value, signCheck, acceptsLegacySignature(name, config));
      } catch (error) {
        if (!lazy || !(error instanceof InvalidCookie))
          throw error;
        out[name] = invalidSignatureMarker();
        continue;
      }
    out[name] = maybeJsonDecode(value);
  }
  return out;
}
var CookieJarHandler = class {
  constructor(setRef, config, lazySign, deferDecode) {
    this.setRef = setRef;
    this.config = config;
    this.lazySign = lazySign;
    this.deferDecode = deferDecode;
    this.materialized = undefined;
    this.cache = undefined;
  }
  materialize(store, name) {
    const done = this.materialized;
    if (done !== undefined && (done === name || typeof done === "object" && done[name]))
      return store[name];
    const config = this.config;
    const rawValue = store[name];
    const fieldDefaults = config.fields[name]?.defaults;
    const entry = Object.assign(new EmptyObject, config.defaults, fieldDefaults);
    entry.value = this.deferDecode ? maybeJsonDecode(deuri_default(rawValue)) : rawValue;
    if (entry.expires instanceof Date)
      entry.expires = new Date(entry.expires.getTime());
    if (rawValue?.["~invalid"] === 1 && Object.getPrototypeOf(rawValue) === null)
      entry["~unsign"] = 1;
    else if (this.lazySign && typeof entry.value === "string") {
      const secrets = resolveSignSecrets(name, config);
      if (secrets !== undefined) {
        entry["~unsign"] = secrets;
        if (!acceptsLegacySignature(name, config))
          entry["~strict"] = 1;
      }
    } else {
      const value = entry.value;
      if (value !== null && typeof value === "object") {
        const raw = rawJsonValue.get(value);
        entry["~raw"] = raw !== undefined ? raw : JSON.stringify(value);
      }
    }
    store[name] = entry;
    const seen = this.materialized;
    if (seen === undefined)
      this.materialized = name;
    else if (typeof seen === "string") {
      const record = new EmptyObject;
      record[seen] = record[name] = 1;
      this.materialized = record;
    } else
      seen[name] = 1;
    return entry;
  }
  settle(store, key) {
    if (!(key in store))
      return;
    const entry = this.materialize(store, key);
    if (entry["~unsign"] !== undefined)
      resolvePendingCookie(entry, key, this.setRef);
  }
  get(store, key) {
    return (this.cache ??= new EmptyObject)[key] ??= new Cookie(key, this.setRef, key in store ? this.materialize(store, key) : Object.assign(new EmptyObject, this.config.defaults, this.config.fields[key]?.defaults), this.config.encode?.[key]);
  }
  has(store, key) {
    if (typeof key === "string")
      this.settle(store, key);
    return Reflect.has(store, key);
  }
  ownKeys(store) {
    const keys = Reflect.ownKeys(store);
    for (let i = 0;i < keys.length; i++)
      this.settle(store, keys[i]);
    return keys;
  }
  getOwnPropertyDescriptor(store, key) {
    if (typeof key === "string")
      this.settle(store, key);
    return Reflect.getOwnPropertyDescriptor(store, key);
  }
};
function buildCookieJar(set, raw, config, lazySign, deferDecode) {
  return new Proxy(raw, new CookieJarHandler(set, config, lazySign, deferDecode));
}
function collectSignPending(cookies, config) {
  if (!cookies || !config.hasSign)
    return;
  let pending;
  for (const key in cookies) {
    const property = cookies[key];
    if (!property)
      continue;
    const r = isCookieSigned(key, config);
    if (!r.signed)
      continue;
    let value = property.value;
    if (value === undefined || value === null)
      continue;
    if (property["~signed"] === value)
      continue;
    value = cookieWire(cookies, key, property);
    if (value === undefined)
      continue;
    if (typeof value !== "string")
      value = value + "";
    const secret = Array.isArray(r.secrets) ? r.secrets[0] ?? null : r.secrets;
    if (!secret?.trim())
      throw new TypeError(`Cookie field "${key}" is signed but no \`secrets\` is provided.`);
    (pending ??= []).push([
      property,
      value,
      deriveSignKey(secret, key)
    ]);
  }
  return pending;
}
function dropSigned(cookies, config, set) {
  let marked = false;
  try {
    if (set)
      Object.defineProperty(set, "~signFailed", {
        value: true,
        configurable: true
      });
    marked = true;
  } catch {}
  const signed = (name) => config.fields[name]?.sign || config.globalSign === true || config.globalSignSet?.has(name);
  let kept = false;
  try {
    for (const name in cookies)
      if (signed(name))
        try {
          if (!Reflect.deleteProperty(cookies, name))
            kept = true;
        } catch {
          kept = true;
        }
  } catch {
    kept = true;
  }
  if ((kept || !marked) && set?.cookie === cookies) {
    const copy = new EmptyObject;
    if (!marked)
      Object.defineProperty(copy, "~signFailed", { value: true });
    try {
      for (const name in cookies)
        if (!signed(name))
          copy[name] = cookies[name];
    } catch {}
    set.cookie = copy;
  }
}
function signCookieValues(cookies, config, set) {
  let pending;
  try {
    if (set?.["~signFailed"])
      throw new TypeError("A signed cookie of this request failed to sign");
    pending = collectSignPending(cookies, config);
    if (!pending)
      return;
    if (hasSyncHmac) {
      for (let i = 0;i < pending.length; i++) {
        const [property, value, key] = pending[i];
        property["~signed"] = property.value = signCookieSyncImpl(value, key);
      }
      return;
    }
  } catch (error) {
    dropSigned(cookies, config, set);
    throw error;
  }
  return signSettled(pending, cookies, config, set);
}
async function signSettled(pending, cookies, config, set) {
  try {
    for (let pass = 1;; pass++) {
      await signPending(pending);
      if (set)
        cookies = set.cookie;
      const next = collectSignPending(cookies, config);
      if (!next)
        return;
      if (pass === 4)
        throw new TypeError("Signed cookies kept changing while being signed");
      pending = next;
    }
  } catch (error) {
    dropSigned(set ? set.cookie : cookies, config, set);
    throw error;
  }
}
async function signPending(pending) {
  for (let i = 0;i < pending.length; i++) {
    const [property, value, key] = pending[i];
    property["~signed"] = property.value = await signCookie(value, key);
  }
}

// node_modules/elysia/dist/handler/error.mjs
var defineQuery = (context, value) => Object.defineProperty(context, "query", {
  value,
  writable: true,
  enumerable: true,
  configurable: true
});
var lazyQuery = {
  configurable: true,
  enumerable: true,
  get() {
    const value = parseQueryFromURL(this.request.url, this.qi);
    defineQuery(this, value);
    return value;
  },
  set(value) {
    defineQuery(this, value);
  }
};
function parseQuery2(context) {
  const c = context;
  if (c.query !== undefined || c.qi === undefined)
    return;
  Object.defineProperty(context, "query", lazyQuery);
}
var signFailed = (set) => set["~signFailed"] === true || !Object.isExtensible(set) && set.cookie?.["~signFailed"] === true;
function maskedResponse(context, thrown) {
  try {
    console.error(thrown);
  } catch {}
  const headers = { "content-type": PROBLEM_JSON };
  try {
    context.set.status = 500;
    const source = context.set.headers;
    for (const [name, value] of source instanceof Headers ? source : Object.entries(source)) {
      const key = name.toLowerCase();
      if (key === "vary" || key.startsWith("access-control-"))
        headers[key] = value;
    }
    return new Response(internalServerErrorBodyString(undefined), {
      status: 500,
      headers
    });
  } catch {
    return internalServerErrorResponse(undefined);
  }
}
var claimsProblemType = (error, type) => typeof type === "string" ? error?.["~verr"] !== true && error?.constructor?.name !== "ValidationError" : error instanceof HTTPError;
function adoptErrorType(result, error) {
  const body = result?.response;
  const type = error?.type;
  if (typeof type !== "string" || !claimsProblemType(error, type) || body?.type !== "about:blank" || result.headers?.["content-type"] !== "application/problem+json")
    return result;
  const code = error.code;
  return new ElysiaStatus(result.status, {
    ...body,
    type,
    ...typeof code === "string" ? { code } : {}
  }, result.headers);
}
function fallbackResponse(context, error, mapResponse) {
  let r;
  if (typeof error?.toResponse === "function")
    try {
      r = error.toResponse();
    } catch {}
  if (r instanceof Promise)
    return r.then((resolved) => resolved instanceof Response ? mapResponse(resolved, context.set, context) : fallbackErrorResponse(context, error, mapResponse), () => fallbackErrorResponse(context, error, mapResponse));
  if (r instanceof Response)
    return mapResponse(r, context.set, context);
  return fallbackErrorResponse(context, error, mapResponse);
}
var resolveStatus = (status) => typeof status === "string" ? StatusMap[status] ?? +status : status;
function errorStatus(status) {
  const resolved = resolveStatus(status);
  return typeof resolved === "number" && resolved % 1 === 0 && resolved >= 200 && resolved <= 599 ? resolved : 500;
}
function statusFallbackBody(error, status, mask = "Internal Server Error", asDetail) {
  const masked = isProduction() && status >= 500;
  const response = error.response;
  const declared = typeof response !== "string" && (error instanceof Error || Error.isError?.(error)) ? undefined : response;
  if (declared !== undefined && !(masked && typeof declared === "object"))
    return declared;
  if (masked)
    return mask;
  const message = error.message ?? "";
  return asDetail && message === "" && !Object.hasOwn(error, "message") ? undefined : message;
}
function problemOf(self, type, detail, status, claimsProblem, members) {
  const code = claimsProblem ? self.code : undefined;
  return new ElysiaStatus(status, problemBody({
    type: typeof type === "string" ? type : "about:blank",
    ...typeof code === "string" ? { code } : {},
    ...members,
    ...detail === undefined ? {} : { detail },
    status
  }), { "content-type": PROBLEM_JSON });
}
function extensionOf(self) {
  const extension = self.extension;
  const members = typeof extension === "function" && extension.call(self);
  if (!isPlainObject(members) && !(members && Object.getPrototypeOf(members) === EmptyObject.prototype))
    return;
  const served = new EmptyObject;
  for (const [key, value] of Object.entries(members))
    if (typeof value !== "function" && key !== "type" && key !== "code" && key !== "status" && (key !== "detail" || typeof value === "string"))
      served[key] = value;
  return served;
}
function readAnnotation(self, key, claimsProblem) {
  const annotation = self[key];
  return typeof annotation === "function" ? claimsProblem && key === "value" ? annotation.call(self) : undefined : annotation;
}
function fallbackErrorResponse(context, error, mapResponse) {
  if (error instanceof ElysiaStatus || error instanceof Response)
    return mapResponse(error, context.set, context);
  const self = error ?? {};
  const status = self.status ? errorStatus(self.status) : resolveStatus(self.status);
  const owned = error instanceof HTTPError;
  const type = self.type;
  const claimsProblem = claimsProblemType(error, type);
  const served = typeof status === "number" ? status : resolveStatus(context.set.status);
  const failed = (cause) => maskedResponse(context, cause);
  function mergeHeaders() {
    const headers = owned && self.headers;
    if (headers)
      Object.assign(materializeSetHeaders(context.set), headers);
  }
  const legacy = () => {
    if (error?.status)
      return mapResponse(statusFallbackBody(error, status), context.set, context);
    if (error?.message != null && (context.set.status === undefined || context.set.status === 200))
      context.set.status = 500;
    return mapResponse(internalServerErrorResponse(error), context.set, context);
  };
  let members;
  const serveMessage = () => {
    if (!claimsProblem)
      return legacy();
    mergeHeaders();
    return mapResponse(problemOf(self, type, members?.detail ?? statusFallbackBody(error, served, titleOf(served), true), served, claimsProblem, members), context.set, context);
  };
  const serveAnnotation = (key) => {
    let annotation;
    try {
      annotation = readAnnotation(self, key, claimsProblem);
      if (key === "detail" && claimsProblem)
        members = extensionOf(self);
    } catch (cause) {
      return failed(cause);
    }
    if (annotation === undefined)
      return key === "value" ? serveAnnotation("detail") : serveMessage();
    if (key === "value" && annotation instanceof Promise)
      return annotation.then((resolved) => {
        if (resolved === undefined)
          return serveAnnotation("detail");
        mergeHeaders();
        return mapResponse(resolved, context.set, context);
      }, failed);
    mergeHeaders();
    return mapResponse(key === "value" ? annotation : problemOf(self, type, annotation, served, claimsProblem, members), context.set, context);
  };
  if (error?.["~verr"] === true)
    return mapResponse(error.type === "response" ? internalServerErrorResponse(undefined) : new ElysiaStatus(422, problemBody({
      type: "validation",
      code: "validation",
      title: "Validation Error",
      status: 422
    }), { "content-type": PROBLEM_JSON }), context.set, context);
  if (owned || error instanceof Error && typeof status === "number" && status >= 100 && !(isProduction() && status >= 500))
    return serveAnnotation("value");
  if (claimsProblem && error instanceof Error && typeof status === "number" && status >= 500)
    return mapResponse(problemOf(self, type, titleOf(status), status, false), context.set, context);
  return legacy();
}
function applyErrorStatus(context, error) {
  if (error?.status)
    context.set.status = errorStatus(error.status);
  else if (context.set.status === undefined || context.set.status === 200)
    context.set.status = 500;
}
var isPristineNotFound = (context, error) => error instanceof NotFound && error.response === "Not Found" && !context.set.cookie && !isNotEmpty(context.set.headers);
function createErrorHandler(onErrors, mapResponse, allowUnsafe = false, cachedNotFound = false) {
  const total = onErrors?.length ?? 0;
  const map = (sign) => sign ? (response, set, context) => mapResponse(response, set, context, sign) : mapResponse;
  const serve = (context, error, result, sign) => {
    if (result === undefined)
      return cachedNotFound && !sign && isPristineNotFound(context, error) ? getNotFound() : fallbackResponse(context, error, map(sign));
    if (result instanceof Error) {
      context.error = result;
      context.set.status = errorStatus(result.status);
      return fallbackResponse(context, result, map(sign));
    }
    if (result instanceof ElysiaStatus || result instanceof Response)
      context.set.status = result.status;
    else if (context.set.status === undefined || context.set.status === 200)
      context.set.status = 500;
    return map(sign)(adoptErrorType(result, error), context.set, context);
  };
  const signed = (context, response) => signFailed(context.set) ? maskedResponse(context, /* @__PURE__ */ new Error("Failed to sign cookies")) : response;
  const settle = (context, error, result, sign) => {
    const response = serve(context, error, result, sign);
    return typeof response?.then === "function" ? Promise.resolve(response).then((response) => signed(context, response)) : signed(context, response);
  };
  const run = (context, error, sign, i) => {
    for (;i < total; i++) {
      const result = onErrors[i](context);
      if (typeof result?.then === "function")
        return Promise.resolve(result).then((result) => result === undefined ? run(context, error, sign, i + 1) : settle(context, error, result, sign));
      if (result !== undefined)
        return settle(context, error, result, sign);
    }
    return settle(context, error, undefined, sign);
  };
  return (context, error, sign, result, step) => {
    if (step === 2)
      return maskedResponse(context, error);
    if (step)
      return settle(context, error, result, sign);
    if (total)
      materializeSetHeaders(context.set);
    context.error = error;
    if (allowUnsafe && error?.["~verr"] === true)
      error.allowUnsafeValidationDetails = true;
    applyErrorStatus(context, error);
    parseQuery2(context);
    return run(context, error, sign, 0);
  };
}

// node_modules/elysia/dist/compile/handler/jit.mjs
var warnAotDrift2 = warnAotDrift;
var awaitValue = (value, arm = "") => arm ? `await (_av=(${value}),${arm},_av)` : `await ${value}`;
var factoryCache = /* @__PURE__ */ new Map;
var captureHeaderShorthand;
var onEmit;
var asyncTailOn;
var targetsBun = () => captureHeaderShorthand ?? isBun;
function builtinParser(adapter, parse, link, arm) {
  switch (parse) {
    case "formdata":
    case "multipart/form-data":
      link(adapter.formData, "pf");
      return `c.body=${awaitValue("pf(c)", arm)}
`;
    case "json":
    case "application/json":
      link(adapter.json, "pj");
      return `c.body=${awaitValue("pj(c)", arm)}
`;
    case "urlencoded":
    case "application/x-www-form-urlencoded":
      link(adapter.urlencoded, "pu");
      return `c.body=${awaitValue("pu(c)", arm)}
`;
    case "arrayBuffer":
    case "application/octet-stream":
      link(adapter.arrayBuffer, "pa");
      return `c.body=${awaitValue("pa(c)", arm)}
`;
    case "text":
    case "text/plain":
      link(adapter.text, "pt");
      return `c.body=${awaitValue("pt(c)", arm)}
`;
    case "none":
      return "";
    default:
      throw new Error(`Unsupported content type: ${parse}`);
  }
}
function parse3(adapter, hook, bodyVali, hasHeaders, link, report, arm) {
  let parsers = hook?.parse;
  if (typeof parsers === "string" || parsers?.length === 1 && typeof parsers[0] === "string") {
    if (parsers.length === 1)
      parsers = parsers[0];
    const builtinName = parsers;
    const child = report?.resolveChild(builtinName);
    const begin = child ? child.begin : "";
    const end = child ? child.end() : "";
    return begin + builtinParser(adapter, parsers, link, arm) + end;
  }
  const hasFn = !!parsers?.some((p) => typeof p === "function");
  let hasType = false;
  const bodyKind = hasFn ? undefined : schemaMediaKind(bodyVali?.schema);
  let code = `let ct=((${hasHeaders ? "c.headers['content-type']" : "c.request.headers.get('content-type')"})||'')
let cti=ct.indexOf(";")
if(cti!==-1)ct=ct.slice(0,cti)
` + (hasFn ? `c.contentType=ct
` : "");
  if (parsers)
    for (let i = 0;i < parsers.length; i++) {
      const parser = parsers[i];
      if (typeof parser === "function") {
        link(hook, "ho");
        const child = report?.resolveChild(parser.name || "anonymous");
        if (i)
          code += "if(!hasBody){";
        if (child)
          code += child.begin;
        code += `_bp=ho.parse[${i}](c)
` + awaitGuard(parser, true, "_bp", arm) + `c.body=_bp
`;
        code += `hasBody=c.body!==undefined
`;
        if (child)
          code += child.end();
        if (i)
          code += `}
`;
      } else {
        hasType = true;
        const child = report?.resolveChild(parser);
        if (i)
          code += `if(!hasBody){
`;
        if (child)
          code += child.begin;
        code += builtinParser(adapter, parser, link, arm);
        if (child)
          code += child.end();
        if (i)
          code += `}
`;
        break;
      }
    }
  if (!hasType) {
    const child = report?.resolveChild("default");
    const begin = child ? child.begin : "";
    const end = child ? child.end() : "";
    const guard = bodyVali ? "ct" : "ct&&hb(c.request)";
    const mediaGuard = bodyKind === 1 ? "cj||ce==='application/x-www-form-urlencoded'||ce==='multipart/form-data'" : bodyKind === 2 ? "cj||(ce.charCodeAt(0)===116&&ce.startsWith('text/'))" : bodyKind === 3 ? "ce==='multipart/form-data'||ce==='application/octet-stream'" : undefined;
    code += `let ce=nc(ct)
let cj=(ce.charCodeAt(12)===106&&ce==='application/json')||ce.endsWith('+json')
`;
    link(normalizeContentType, "nc");
    if (mediaGuard) {
      code += `if(ct&&!(${mediaGuard}))throw new es(415,'Unsupported Media Type')
`;
      link(ElysiaStatus, "es");
    }
    const value = `c.body=cj?${awaitValue("pj(c)", arm)}:${awaitValue("pd(c,ce)", arm)}
`;
    code += hasFn ? `if(!hasBody&&${guard}){${begin}${value}${end}}
` : `if(${guard}){${begin}${value}${end}}
`;
    if (!bodyVali)
      link(hasRequestBody, "hb");
    link(adapter.json, "pj");
    link(adapter.default, "pd");
  }
  return hasFn ? `let hasBody=false,_bp
` + code : code;
}
function schemaMediaKind(schema) {
  if (!schema || typeof schema !== "object" || "~standard" in schema)
    return;
  const elyType = schema["~elyTyp"];
  if (elyType === ELYSIA_TYPES.File || elyType === ELYSIA_TYPES.Files)
    return 3;
  if (elyType === ELYSIA_TYPES.Form)
    return 1;
  const kind = schema["~kind"];
  if (kind === "Object" || kind === "Array" || kind === "FormData" || schema.type === "object" || schema.type === "array")
    return 1;
  if (kind === "File")
    return 3;
  if (kind === "String" || kind === "Number" || kind === "Integer" || kind === "Boolean" || kind === "Null" || kind === "Undefined" || kind === "Literal" || schema.type !== undefined && [
    "string",
    "number",
    "integer",
    "boolean",
    "null"
  ].includes(schema.type))
    return 2;
  const branches = schema.anyOf ?? schema.oneOf ?? schema.allOf;
  if (!Array.isArray(branches) || !branches.length)
    return;
  let result;
  for (let i = 0;i < branches.length; i++) {
    const branch = schemaMediaKind(branches[i]);
    if (branch === undefined || result !== undefined && result !== branch)
      return;
    result = branch;
  }
  return result;
}
var fromArgs = (type, isAsync) => `'${type}'${isAsync ? ",true" : ""}`;
var createInlineHandler = (map, h) => (c) => {
  const r = h(c);
  if (r instanceof Error)
    throw r;
  if (typeof r?.then === "function")
    return Promise.resolve(r).then((v) => map(forwardError(v), c.request, true));
  return map(r, c.request, true);
};
var createInlineSetHandler = (map, h) => (c) => {
  const r = h(c);
  if (r instanceof Error)
    throw r;
  if (typeof r?.then === "function")
    return Promise.resolve(r).then((v) => map(forwardError(v), c.set, c.request, true));
  return map(r, c.set, c.request, true);
};
var createInlineDefaultHeaderHandler = (map, h) => (c) => {
  materializeSetHeaders(c.set);
  const r = h(c);
  if (r instanceof Error)
    throw r;
  if (typeof r?.then === "function")
    return Promise.resolve(r).then((v) => map(forwardError(v), c.set, c.request, true));
  return map(r, c.set, c.request, true);
};
var isBareArrow = /^(?:async\s*)?\(\s*\)\s*=>/;
var isSucroseOpaque = /arguments|eval|\[native code\]/;
function inlineBareRoute(handler, adapter) {
  if (Capture.isAotBuildEnv() || inAotBuild())
    return;
  if (Object.hasOwn(handler, "toString"))
    return;
  const source = Function.prototype.toString.call(handler);
  if (!isBareArrow.test(source) || isSucroseOpaque.test(source))
    return;
  const compact = adapter.response.compact;
  return compact ? createInlineHandler(compact, handler) : undefined;
}
function compactBeforeHandleLane(localHook, flatAppHook, inheritedChain, named, hasCallback) {
  if (hasCallback || inAotBuild() || Capture.isAotBuildEnv() || !isCompactBeforeHandleOnly(localHook) || !isCompactBeforeHandleOnly(flatAppHook))
    return;
  const prefix = compactBeforeHandlePrefix(inheritedChain);
  return prefix && !named && !compactBeforeHandleConflicts(localHook) && !compactBeforeHandleConflicts(flatAppHook) ? prefix : undefined;
}
function compileHandlerJit(options, tailPass) {
  const { method, path, handler, root, errorRoot, hook, adapter, isHandleFunction, isStaticResponse, isPromiseHandler, errorClasses, state, shape } = options;
  const { vali, inference, cookieConfig, needsCookie, beforeHandlePrefix, tracePhases, hasAnyPhase, traceHandleOn, descriptor: { async: isAsync, tail: tailRoute, responseMode, hasBody, bodyValiIsAsync, headersValiIsAsync, paramsValiIsAsync, queryValiIsAsync, cookieValiIsAsync, responseValiAsync, hasCookieSign, syncCookieSign, asyncCookieSign, lazyCookieVerify, hasErrorHook, hasAfterResponse, hasBeforeHandle, hasAfterHandle, hasMapResponse, hasResponseValidator, hasTrace, traceCount, hasLifecycleHook, syncErrorHook, syncAfterResponse } } = state;
  const hasStaticAfterResponse = !!hook?.afterResponse?.length;
  const hasDeriveDispose = !!hook?.["~deriveEntries"]?.length;
  const hasDynamicAfterResponse = !!inference.afterResponse || hasDeriveDispose;
  const hasStl = (hasAfterResponse || hasTrace || hasDeriveDispose) && !syncAfterResponse;
  const tail = tailRoute && (asyncTailOn ?? targetsBun());
  const asyncMode = tail ? tailPass ?? {
    async: false,
    n: 0,
    live: hasStl ? ",_stl,_sv" : "",
    sites: []
  } : isAsync;
  const plain = (code) => tailPlain(asyncMode, code);
  const seenKeys = new Set(["rt", "fre"]);
  const paramValues = [errorRoot, finalizeRouteErrorOf(hook)];
  const aliasKeys = [];
  function link(v, key) {
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      paramValues.push(v);
      aliasKeys.push(key);
    }
  }
  if (errorClasses)
    link(forwardErrorOf(errorClasses), "ie");
  const fwd = errorClasses ? "ie" : "fe";
  const rethrow = (v) => errorClasses ? `ie(${v})
` : `if(${v} instanceof Error)throw ${v}
`;
  const abortOn = hasLifecycleHook && root["~config"]?.abortSignal !== false;
  const abortPeek = "c['~sig']?.aborted";
  const arm = abortOn ? "_as??=(c['~sig']??=c.request.signal)" : "";
  let abortSchedule = "";
  let abortDiscard = "";
  const abortCheck = () => abortOn ? plain(abortSchedule || abortDiscard ? `if(${abortPeek}){${abortDiscard}${abortSchedule}return emp.clone()}
` : `if(${abortPeek})return emp.clone()
`) : "";
  const abortChainGuard = () => abortOn ? abortPeek : undefined;
  const phaseOn = (phase) => hasTrace && (tracePhases === null || tracePhases.has(phase));
  const beginTrace = (phase, total, name = phase) => {
    if (!phaseOn(phase))
      return "";
    const index = traceEventIndex[phase];
    let s = "";
    for (let i = 0;i < traceCount; i++)
      s += `rp${i}=tr${i}.b(${index},${total}${name !== phase ? "," + JSON.stringify(name) : ""})||tr${i}.begin(${index},{id:c.rid,event:'${phase}',name:${JSON.stringify(name)},begin:performance.now(),total:${total}})
`;
    return s;
  };
  const endTrace = (phase, errBinding) => {
    if (!phaseOn(phase))
      return "";
    let s = "";
    for (let i = 0;i < traceCount; i++)
      s += `tr${i}.r(rp${i}${errBinding ? "," + errBinding : ""})
`;
    return s;
  };
  const buildReport = (phase) => {
    if (!phaseOn(phase))
      return;
    return { resolveChild(name) {
      let begin = "";
      for (let i = 0;i < traceCount; i++)
        begin += `rpc${i}=rp${i}.shift?.()?.({id:c.rid,event:'${phase}',name:${JSON.stringify(name)},begin:performance.now()})
`;
      return {
        begin,
        end(errBinding) {
          let close = "";
          for (let i = 0;i < traceCount; i++)
            if (errBinding)
              close += `if(${errBinding} instanceof Error){if(rpc${i})rpc${i}(${errBinding});else tr${i}.gc(rp${i},${errBinding})}else{rpc${i}?.()}
`;
            else
              close += `rpc${i}?.()
`;
          return close;
        }
      };
    } };
  };
  const needsStaticClone = !isHandleFunction && !isStaticResponse && !isPromiseHandler && (hasAfterHandle || hasMapResponse) && typeof handler === "object" && handler !== null;
  if (needsStaticClone)
    link(cloneStaticValue, "scl");
  const callHandler = () => isHandleFunction ? awaitSite("h(c)", handler, asyncMode, "_r", arm) : isStaticResponse ? `_r=cr(h)
` : isPromiseHandler ? `_r=h.then(cr)
` : needsStaticClone ? `_r=scl(h)
` : `_r=h
`;
  const stageSite = (call, target, fn, at = "") => asyncTail(asyncMode) ? tailStage(asyncTail(asyncMode)) + awaitSite(call, fn, asyncMode, target, at) + `}
` : awaitSite(call, fn, asyncMode, target, at);
  let code = `${isAsync && !tail ? "async " : ""}function route(c){
`;
  if (abortOn) {
    link(emptyResponse, "emp");
    link(armEntryAbort, "ea");
    code += `if(ea(c))return emp.clone()
`;
  }
  if (hasStl)
    code += `let _stl,_sv
`;
  const thenSign = asyncCookieSign && !isAsync;
  if (asyncCookieSign && isAsync)
    code += `let _sg
`;
  if (hasTrace) {
    link(Reconstruct.trace(hook, root), "tr");
    link(requestId, "rid");
    code += `c.rid??=rid()
`;
    for (let i = 0;i < traceCount; i++)
      code += `let rp${i},rpc${i},_hr${i};
`;
    code += `c.trace??=[`;
    for (let i = 0;i < traceCount; i++)
      code += (i ? "," : "") + `tr[${i}](c)`;
    code += `]
`;
    for (let i = 0;i < traceCount; i++)
      code += `const tr${i}=c.trace[${i}]
`;
    code += `let _trs
`;
  }
  let inlineUnsafe = false;
  if ((hasTrace || inference.route) && isDynamicRegex.test(path)) {
    code += `c.route=${JSON.stringify(path)}
`;
    inlineUnsafe = true;
  }
  const head = code;
  code = "";
  code += `try{
`;
  if (responseMode === "set-with-default-headers" && (inference.set || hasTrace)) {
    link(materializeSetHeaders, "msh");
    code += plain(`msh(c.set)
`);
  }
  const hasHeaders = inference.headers || !!vali?.headers;
  if (inference.query || vali?.query) {
    const channels = getQueryParseChannels(vali?.query?.schema);
    let parseArgs = "";
    if (channels?.array) {
      link(channels.array, "qa");
      parseArgs = ",qa";
    }
    if (channels?.object) {
      link(channels.object, "qo");
      parseArgs += `${channels.array ? "" : ",undefined"},qo`;
    }
    code += plain(`c.query=pq(c.request.url,c.qi${parseArgs})
`);
    link(parseQueryFromURL, "pq");
  }
  if (hasHeaders) {
    if (captureHeaderShorthand === undefined && inAotBuild())
      code += plain(`c.headers=c.request.headers.toJSON?.()??Object.fromEntries(c.request.headers)
`);
    else
      code += plain(`c.headers=${captureHeaderShorthand ?? hasHeaderShorthand ? "c.request.headers.toJSON()" : "Object.fromEntries(c.request.headers)"}
`);
    inlineUnsafe = true;
  }
  if (hasBody) {
    const parseLen = Array.isArray(hook?.parse) ? hook.parse.length : 0;
    if (hasTrace)
      code += beginTrace("parse", parseLen);
    const parseCode = parse3(adapter.parse, hook, vali?.body, hasHeaders, link, buildReport("parse"), arm);
    const preserveParseStatus = seenKeys.has("es");
    link(ParseError, "pe");
    code += `try{
` + parseCode + `}catch(e){${preserveParseStatus ? `if(e instanceof es)throw e
` : ""}throw new pe(e)}
`;
    if (hasTrace)
      code += endTrace("parse");
    code += abortCheck();
  } else if (hasTrace)
    code += beginTrace("parse", 0) + endTrace("parse");
  if (hook?.transform?.length || hasTrace) {
    const transformLen = hook?.transform?.length ?? 0;
    code += beginTrace("transform", transformLen);
    if (transformLen) {
      link(hook.transform, "tf");
      if (isAsync)
        code += `let _tf
`;
      code += mapTransform(hook.transform, [
        asyncMode,
        buildReport("transform"),
        arm
      ], abortChainGuard(), asyncTail(asyncMode));
    }
    code += endTrace("transform");
    if (transformLen)
      code += abortCheck();
  }
  for (const [slot, slotIsAsync] of [
    ["body", bodyValiIsAsync],
    ["headers", headersValiIsAsync],
    ["params", paramsValiIsAsync],
    ["query", queryValiIsAsync]
  ])
    if (vali?.[slot]) {
      link(vali, "va");
      const value = `va.${slot}.From(c.${slot},${fromArgs(slot, slotIsAsync)})`;
      code += plain(`c.${slot}=${slotIsAsync ? awaitValue(value, arm) : value}
`);
    }
  if (cookieConfig && !needsCookie)
    link(cookieConfig, "cc");
  else if (cookieConfig) {
    const cookieStart = code.length;
    link(buildCookieJar, "bcj");
    link(cookieConfig, "cc");
    const asyncLazyVerify = asyncCookieSign && cookieConfig.verify === "lazy" && !vali?.cookie;
    const cookieHeaderExpr = hasHeaders && !vali?.headers ? "c.headers['cookie']" : "c.request.headers.get('cookie')";
    if (lazyCookieVerify) {
      link(parseCookieRawLazy, "pcrl");
      code += `let _ck=pcrl(${cookieHeaderExpr},cc)
`;
      code += `c.cookie=bcj(c.set,_ck,cc,1)
`;
    } else {
      let deferDecode = false;
      if (!hasCookieSign && !cookieValiIsAsync)
        if (!vali?.cookie) {
          link(parseCookieRawDeferred, "pcrd");
          code += `let _ck=pcrd(${cookieHeaderExpr},cc)
`;
          deferDecode = true;
        } else {
          link(parseCookieRawSync, "pcrs");
          code += `let _ck=pcrs(${cookieHeaderExpr},cc)
`;
        }
      else if (syncCookieSign && !cookieValiIsAsync) {
        link(parseCookieRawSigned, "pcrsg");
        code += `let _ck=pcrsg(${cookieHeaderExpr},cc)
`;
      } else {
        link(parseCookieRaw, "pcr");
        code += `let _ck=${awaitValue(`pcr(${cookieHeaderExpr},cc${asyncLazyVerify ? ",1" : ""})`, arm)}
`;
      }
      if (vali?.cookie) {
        link(vali, "va");
        const cookieRoot = hook?.cookie;
        const cookieIsOptional = !!cookieRoot?.["~optional"] && cookieRoot["~elyTyp"] !== ELYSIA_TYPES.MaybeEmpty;
        const value = `va.cookie.From(_ck,${fromArgs("cookie", cookieValiIsAsync)})`;
        const validateExpr = `_ck=${cookieValiIsAsync ? awaitValue(value, arm) : value}
`;
        if (cookieIsOptional)
          code += `if(Object.keys(_ck).length){${validateExpr}}
`;
        else
          code += validateExpr;
      }
      code += `c.cookie=bcj(c.set,_ck,cc${deferDecode ? ",undefined,1" : ""})
`;
    }
    code = code.slice(0, cookieStart) + plain(code.slice(cookieStart));
  }
  const compactEligible = responseMode === "compact";
  const res = adapter.response;
  const responseMap = res.map;
  const responseCompact = compactEligible ? res.compact : undefined;
  const portableCompact = compactEligible && (Capture.isAotBuildEnv() || inAotBuild());
  const hasSet = !compactEligible || !responseCompact && !portableCompact;
  if (hasSet)
    link(responseMap, "rm");
  else
    link(responseCompact, "rc");
  const map = hasSet ? "rm" : "rc";
  if (portableCompact)
    link(responseMap, "rm");
  const mapValue = (value) => portableCompact ? `(rc?rc(${value},c.request,true):rm(${value},c.set,c.request,true))` : hasSet ? `${map}(${value},c.set,c.request,true)` : `${map}(${value},c.request,true)`;
  if (isStaticResponse || isPromiseHandler)
    link(cloneResponse, "cr");
  if (hasStaticAfterResponse)
    link(hook.afterResponse, "ar");
  const drainTraceStream = traceHandleOn ? `let _ser
if(_trs){try{for await(const v of _trs){}}catch(_te){_ser=_te}}
` : "";
  let resolveHandlePostDrain = "";
  if (traceHandleOn)
    for (let i = 0;i < traceCount; i++)
      resolveHandlePostDrain += `tr${i}.r(_hr${i},_ser)
`;
  const traceNeedsSchedule = traceHandleOn || phaseOn("afterResponse");
  if (hasDeriveDispose)
    link(drainDisposables, "dds");
  const deriveDisposeOnly = hasDeriveDispose && !hasAfterResponse && !hasTrace;
  const disposeGuard = deriveDisposeOnly ? "c['~dispose']&&" : "";
  const scheduleAfterResponse = hasAfterResponse || traceNeedsSchedule || hasDeriveDispose ? (deriveDisposeOnly ? `if(c['~dispose']){
` : "") + `c._arf=true
queueMicrotask(async()=>{if(_stl){try{for await(const v of _stl){}}catch{}}
` + drainTraceStream + resolveHandlePostDrain + beginTrace("afterResponse", hook?.afterResponse?.length ?? 0) + (hasStaticAfterResponse ? mapAfterResponse(hook.afterResponse, [buildReport("afterResponse")]) : "") + (hasDynamicAfterResponse ? `let _q=c['~afterResponse']
if(_q){let _l=_q.length
for(let _i=0;_i<_l;_i++){try{await _q[_i](c)}catch(_e){console.error(_e)}}
` + (!isProduction() ? `if(_q.length!==_l)console.warn('[elysia] defer() called from inside the afterResponse drain is ignored')
` : "") + `}
` : "") + (hasDeriveDispose ? `await dds(c)
` : "") + endTrace("afterResponse") + `})
` + (deriveDisposeOnly ? `}
` : "") : "";
  const dedupSchedule = !!scheduleAfterResponse && !syncAfterResponse && !syncErrorHook;
  const scheduleArgs = tail ? "c,_stl" : "";
  const scheduleDecl = dedupSchedule ? `function _sc(${scheduleArgs}){
${scheduleAfterResponse}}
` : "";
  const schedule = dedupSchedule ? `_sc(${scheduleArgs})
` : scheduleAfterResponse;
  const syncScheduleDecl = syncAfterResponse && scheduleAfterResponse ? `function _scf(c,_stl){
${scheduleAfterResponse}}
` : "";
  const catchSchedule = dedupSchedule ? `_sc(${scheduleArgs})
` : syncScheduleDecl ? `_scf(c)
` : "";
  abortSchedule = hasDeriveDispose ? syncAfterResponse ? catchSchedule : schedule : "";
  const freThenSchedule = (arg) => catchSchedule ? `if(c._arf)return fre(rt,c,${arg})
${deriveDisposeOnly ? `if(c['~dispose'])` : ""}c._arf=true
const _fr=fre(rt,c,${arg})
return typeof _fr?.then==='function'?_fr.then((_v)=>{${catchSchedule}return _v
}):(${catchSchedule.trim()},_fr)
` : `return fre(rt,c,${arg})
`;
  const mapThenSchedule = (s, onReject) => `if(typeof _m?.then==='function')return Promise.resolve(_m).then((_v)=>{
${s}return _v
},${onReject})
` + s + `return _m
`;
  const awaitSign = `_sg=scv(c.set.cookie,cc,c.set)
if(_sg){${arm ? `${arm}
` : ""}await _sg}
`;
  const signPrefix = syncCookieSign ? `scv(c.set.cookie,cc,c.set)
` : asyncCookieSign && isAsync ? awaitSign : "";
  const signMap = (value) => thenSign ? `(c.set.cookie||typeof _r?.then==='function'?_sgt(c,_r,(_r)=>${value}):${value})` : value;
  const settleSign = syncCookieSign && !isAsync && !syncAfterResponse;
  if (syncCookieSign || asyncCookieSign)
    link(signCookieValues, "scv");
  const streamSign = hasCookieSign ? `c.set['~sign']=_sgn
` : "";
  let factoryHelpers = thenSign || settleSign ? `function _sgt(c,_r,m){
if(typeof _r?.then==='function')return Promise.resolve(_r).then((_v)=>_sgt(c,_v,m))
` + streamSign + `const _sg=scv(c.set.cookie,cc,c.set)
return _sg?_sg.then(()=>m(_r)):m(_r)
}
` : "";
  let tailCatch = -1;
  if (hasBeforeHandle || hasAfterHandle || hasMapResponse || hasAfterResponse || hasResponseValidator || hasCookieSign || hasTrace) {
    code += `let _r${asyncTail(asyncMode) ? "=_lr" : ""},tmp${hasDeriveDispose ? ",_v" : ""}
`;
    if (typeof asyncMode === "object")
      asyncMode.r = true;
    if (hasBeforeHandle || hasTrace) {
      const bfLen = (beforeHandlePrefix?.length ?? 0) + (hook?.beforeHandle?.length ?? 0);
      code += beginTrace("beforeHandle", bfLen);
      if (hasBeforeHandle) {
        if (beforeHandlePrefix) {
          link(beforeHandlePrefix, "bp");
          const rbpAbort = abortOn ? ",1" : "";
          if (isAsync) {
            link(runBeforeHandlePrefixAsync, "rbp");
            code += `tmp=${awaitValue(`rbp(bp,c${rbpAbort})`, arm)}
`;
          } else {
            link(runBeforeHandlePrefix, "rbp");
            code += `tmp=rbp(bp,c${rbpAbort})
`;
          }
          code += `if(tmp!==undefined)_r=tmp
`;
        }
        if (hook?.beforeHandle?.length) {
          link(hook.beforeHandle, "bf");
          const deriveEntries = hook["~deriveEntries"];
          const chainGuard = abortChainGuard();
          const mapped = mapBeforeHandle(hook.beforeHandle, deriveEntries, link, asyncMode, buildReport("beforeHandle"), chainGuard, arm, errorClasses);
          code += beforeHandlePrefix ? `if(${chainGuard ? `!${chainGuard}&&` : ""}_r===undefined){
${mapped}}
` : mapped;
        }
      }
      code += endTrace("beforeHandle");
      if (hasBeforeHandle)
        code += abortCheck();
    }
    if (hasAfterResponse || traceHandleOn || hasDeriveDispose) {
      link(tee, "tee");
      link(observeStream, "obs");
    }
    const teeBlock = (hasAfterResponse || traceHandleOn || hasDeriveDispose) && !syncAfterResponse ? `if(${disposeGuard}_r&&(_r[Symbol.iterator]||_r[Symbol.asyncIterator])&&typeof _r.next==='function'){
const _s=tee(_r)
_sv=_r=_s[0]
` + (traceHandleOn ? `_trs=_s[1]
` : `_stl=_s[1]
`) + `}else if(${disposeGuard}_r instanceof ReadableStream){const _o=obs(_r)
if(_o){_r=_o[0];_stl=_o[1];_sv=_o[2]}}
` : "";
    if (traceHandleOn) {
      const handleName = traceName(handler);
      code += beginTrace("handle", 1, handleName);
      const handleChild = buildReport("handle").resolveChild(handleName);
      code += handleChild.begin;
      if (hasBeforeHandle)
        code += `if(_r===undefined){
${callHandler()}${teeBlock}}
`;
      else
        code += callHandler() + teeBlock;
      code += handleChild.end("_r");
      code += `if(_trs){
`;
      for (let i = 0;i < traceCount; i++)
        code += `_hr${i}=rp${i};
`;
      code += `}else{
`;
      code += endTrace("handle");
      code += `}
`;
    } else if (isHandleFunction && asyncTail(asyncMode))
      code += tailStage(asyncTail(asyncMode), hasBeforeHandle ? "_r===undefined" : undefined) + callHandler() + teeBlock + `}
`;
    else if (hasBeforeHandle)
      code += plain(`if(_r===undefined){
${callHandler()}${teeBlock}}
`);
    else
      code += plain(callHandler() + teeBlock);
    if (teeBlock)
      abortDiscard = `_sv?.return()
`;
    code += abortCheck();
    if (syncAfterResponse) {
      if (!errorClasses)
        link(forwardError, "fe");
      factoryHelpers += syncScheduleDecl + `function _fin(c,_r){
` + rethrow("_r") + `if(_r&&(_r[Symbol.iterator]||_r[Symbol.asyncIterator])&&typeof _r.next==='function'){
const _s=tee(_r)
return _fin2(c,_s[0],_s[1],_s[0])
}
if(_r instanceof ReadableStream){const _o=obs(_r)
if(_o)return _fin2(c,_o[0],_o[1],_o[2])}
return _fin2(c,_r)
}
function _fin2(c,_r,_stl,_sv){try{
c.responseValue=_r
` + signPrefix + streamSign + `const _m=${signMap(mapValue("_r"))}
` + mapThenSchedule(syncScheduleDecl ? `_scf(c,_stl)
` : scheduleAfterResponse, `(_e)=>{_sv?.return()
${freThenSchedule("_e")}}`) + `}catch(_e){_sv?.return();throw _e}}
`;
      code += `if(typeof _r?.then==='function')return Promise.resolve(_r).then(${fwd}).then((_v)=>_fin(c,_v)).catch((_e)=>{${freThenSchedule("_e")}})
return _fin(c,_r)
`;
    } else {
      code += plain(rethrow("_r"));
      if (!isAsync) {
        if (!errorClasses)
          link(forwardError, "fe");
        code += `${errorClasses ? "" : "else "}if(typeof _r?.then==='function')_r=Promise.resolve(_r).then(${fwd})
`;
      }
      if (hasAfterHandle || hasMapResponse || hasAfterResponse || hasTrace)
        code += plain(`c.responseValue=_r
`);
      if (hasAfterHandle || hasTrace) {
        const afLen = hook?.afterHandle?.length ?? 0;
        code += beginTrace("afterHandle", afLen);
        if (hasAfterHandle) {
          link(hook.afterHandle, "af");
          code += mapChainHook(hook.afterHandle, "af", asyncMode, buildReport("afterHandle"), abortChainGuard(), arm);
        }
        code += endTrace("afterHandle");
        if (hasAfterHandle)
          code += abortCheck() + plain(rethrow("_r"));
      }
      if (hasMapResponse || hasTrace) {
        const mrLen = hook?.mapResponse?.length ?? 0;
        code += beginTrace("mapResponse", mrLen);
        if (hasMapResponse) {
          link(hook.mapResponse, "mr");
          code += mapChainHook(hook.mapResponse, "mr", asyncMode, buildReport("mapResponse"), abortChainGuard(), arm);
        }
        code += endTrace("mapResponse");
        if (hasMapResponse)
          code += abortCheck();
      }
      if (hasResponseValidator) {
        link(ElysiaStatus, "es");
        link(StatusMap, "sm");
        let pick = "";
        let i = 0;
        for (const [status, v] of vali.response) {
          link(status, `vs${i}`);
          link(v, `vr${i}`);
          pick += `_st==vs${i}?vr${i}:`;
          i++;
        }
        pick += "undefined";
        const encodeStatus = responseValiAsync ? `(_vr.mayReturnPromise?_vr.From(_r.response,'response',true):_vr.EncodeFrom(_r.response,'response'))` : `_vr.EncodeFrom(_r.response,'response')`;
        const encodeBody = responseValiAsync ? `(_vr.mayReturnPromise?_vr.From(_r,'response',true):_vr.EncodeFrom(_r,'response'))` : `_vr.EncodeFrom(_r,'response')`;
        const streamClean = `c.set['~chunk']=_st=>${pick}
`;
        code += plain(`if(_r instanceof es){
const _st=_r.status,_vr=${pick}
` + (isAsync && !tail ? `if(_vr&&_r.response instanceof Promise)_r.response=${awaitValue("_r.response", arm)}
` : "") + `if(typeof _r.response?.next==='function')${streamClean}else if(_vr){
c['~validated']=_st
_r.response=${responseValiAsync ? awaitValue(encodeStatus, arm) : encodeStatus}
}
}else if(typeof _r?.next==='function')${streamClean}else if(!(_r instanceof Response)&&!(_r instanceof ReadableStream)){
const _sr=c.set.status??200,_st=typeof _sr==='string'?(sm[_sr]??_sr):_sr,_vr=${pick}
if(_vr){
c['~validated']=_st
_r=${responseValiAsync ? awaitValue(encodeBody, arm) : encodeBody}
}
}
`);
        code += abortCheck();
      }
      const deferSchedule = !!schedule;
      code += plain((settleSign ? "" : signPrefix) + streamSign);
      const mapped = mapValue("_r");
      const finalMap = settleSign ? `(typeof _r?.then==='function'?_sgt(c,_r,(_r)=>${mapped}):(${signPrefix.trim()},${mapped}))` : signMap(mapped);
      const onMapReject = syncErrorHook ? `(_e)=>_ce(_e,c)` : dedupSchedule ? `(_e)=>{${freThenSchedule("_e")}}` : `(_e)=>fre(rt,c,_e)`;
      if (tail)
        code += `let _m
${stageSite(finalMap, "_m")}` + (deferSchedule ? schedule : "") + `return _m
`;
      else if (isAsync)
        code += deferSchedule ? `const _m=await ${finalMap}
${schedule}return _m
` : `return await ${finalMap}
`;
      else {
        code += `const _m=${finalMap}
`;
        code += deferSchedule ? mapThenSchedule(schedule, onMapReject) : `return typeof _m?.then==='function'?Promise.resolve(_m).catch(${onMapReject}):_m
`;
      }
    }
  } else if (isHandleFunction) {
    if (!isAsync && !errorClasses)
      link(forwardError, "fe");
    const finalMap = mapValue("_r");
    if (typeof asyncMode === "object") {
      code += `let _r${asyncTail(asyncMode) ? "=_lr" : ""}
`;
      asyncMode.r = true;
      code += stageSite("h(c)", "_r", handler, arm);
    } else
      code += `let ${callHandler()}`;
    code += abortCheck() + plain(rethrow("_r")) + (tail ? `let _m
${stageSite(finalMap, "_m")}return _m
` : isAsync ? `return await ${finalMap}
` : `if(typeof _r?.then==='function')_r=Promise.resolve(_r).then(${fwd})
const _m=${finalMap}
return typeof _m?.then==='function'?Promise.resolve(_m).catch((_e)=>${syncErrorHook ? "_ce(_e,c)" : "fre(rt,c,_e)"}):_m
`);
  } else
    code += plain(`const _m=${mapValue(isStaticResponse ? "cr(h)" : isPromiseHandler ? "h.then(cr)" : "h")}
return typeof _m?.then==='function'?Promise.resolve(_m).catch((_e)=>fre(rt,c,_e)):_m
`);
  if (hasErrorHook || hasTrace) {
    let body = "";
    if (hasTrace) {
      if (hasAnyPhase)
        for (let i = 0;i < traceCount; i++)
          body += `tr${i}.r(rp${i},e);rpc${i}?.(e)
`;
      body += beginTrace("error", hook?.error?.length ?? 0);
    }
    if (hasErrorHook) {
      link(hook.error, "er");
      link(applyErrorStatus, "aes");
      const allowUnsafeDetail = !!root["~config"]?.allowUnsafeValidationDetails;
      if (allowUnsafeDetail)
        link(ValidationError, "verr");
      let errorJar = "";
      if (cookieConfig && needsCookie) {
        const [parseRaw, key, jarArgs] = !hasCookieSign ? [
          parseCookieRawDeferred,
          "pcrd",
          ",undefined,1"
        ] : syncCookieSign ? [
          parseCookieRawLazy,
          "pcrl",
          ",1"
        ] : [
          parseCookieRaw,
          "pcr",
          ""
        ];
        link(parseRaw, key);
        const raw = `${key}(c.request.headers.get('cookie'),cc${asyncCookieSign ? ",1" : ""})`;
        errorJar = (hasCookieSign ? `c.set['~forgedAbsent']=1
` : "") + `c.cookie??=bcj(c.set,${asyncCookieSign ? awaitValue(raw, arm) : raw},cc${jarArgs})
`;
      }
      const errorHead = plain(`c.error=e
` + (allowUnsafeDetail ? `if(e instanceof verr)e.allowUnsafeValidationDetails=true
` : ``) + `aes(c,e)
` + errorJar);
      if (typeof asyncMode === "object") {
        tailCatch = asyncMode.n;
        asyncMode.r = false;
        asyncMode.e = true;
      }
      const beforeSettle = endTrace("error") + (abortOn ? `if((${arm}).aborted){${hasDeriveDispose ? schedule : ""}return emp.clone()}
` : "");
      const settle = (result) => beforeSettle + freThenSchedule(`e,undefined,${result},1`);
      body += errorHead + (abortOn && asyncCookieSign ? `if(${abortPeek}){${beforeSettle}}
` : "") + `let _r
` + mapError(hook.error, [
        asyncMode,
        arm,
        settle("_r")
      ], abortChainGuard(), asyncTail(asyncMode)) + settle("undefined");
    } else
      body += endTrace("error") + freThenSchedule("e");
    const hookThrew = `catch(_ee){${endTrace("error")}${freThenSchedule(hasErrorHook ? "_ee,undefined,undefined,2" : "_ee").trimEnd()}}}
`;
    const syncFirst = typeof asyncMode === "object" && !asyncMode.async;
    if (syncErrorHook || syncFirst) {
      const live = syncFirst ? asyncMode.live : "";
      factoryHelpers += `function _ce(e,c${live}){${abortOn ? `let _as
` : ""}try{
${body}}${hookThrew}`;
      code += `}catch(e){return _ce(e,c${live})}
`;
    } else
      code += `}catch(e){try{
${body}}${hookThrew}`;
  } else
    code += catchSchedule ? `}catch(e){${freThenSchedule("e")}}
` : `}catch(e){return fre(rt,c,e)}
`;
  if (tailPass)
    return code;
  code += "}";
  code = head + (abortOn && code.includes("_as") ? `let _as
` : "") + (abortOn && code.includes("_av") ? `let _av
` : "") + (tail ? "" : scheduleDecl) + code;
  if (tail) {
    const { n, live, sites } = asyncMode;
    const pass = {
      async: true,
      n: 0,
      live,
      sites: []
    };
    const pipeline = compileHandlerJit(options, pass);
    if (pass.sites.join(`
`) !== sites.join(`
`) || !pipeline.startsWith(`try{
`))
      throw new Error("[elysia] async tail out of step with its route");
    factoryHelpers += scheduleDecl + `async function _t(c,_rk,_y,_lr,_le${live}){
` + (abortOn && pipeline.includes("_as") ? `let _as
` : "") + `try{
` + (tailCatch !== -1 && tailCatch < n ? `if(_rk>=${tailCatch})throw _le
` : "") + pipeline.slice(5) + `}
`;
  }
  if (syncCookieSign || asyncCookieSign) {
    code = code.replaceAll("fre(rt,c,", "_sfre(rt,c,");
    factoryHelpers = factoryHelpers.replaceAll("fre(rt,c,", "_sfre(rt,c,") + `function _sgn(s){return scv(s.cookie,cc,s)}
function _sfre(rt,c,e,_s,r,p){return fre(rt,c,e,_sgn,r,p)}
`;
  }
  if (factoryHelpers)
    code = `(function(){
${factoryHelpers}return ${code}})()`;
  const alias = aliasKeys.join(",");
  const fullAlias = alias ? `rt,fre,${alias}` : "rt,fre";
  Capture.handler({
    method,
    path,
    alias: fullAlias,
    code,
    k: shape,
    setCookie: state.canSetCookie
  });
  onEmit?.(code);
  const isGeneratorHandler = isHandleFunction && handler.constructor.name.endsWith("GeneratorFunction");
  if (!hasTrace && isHandleFunction && !isGeneratorHandler && !inlineUnsafe) {
    if (alias === "rc" || !isAsync && !syncErrorHook && alias === "rc,fe")
      return createInlineHandler(responseCompact, handler);
    else if (alias === "rm" || alias === "msh,rm" || !isAsync && !syncErrorHook && (alias === "rm,fe" || alias === "msh,rm,fe"))
      return responseMode === "set-with-default-headers" && inference.set ? createInlineDefaultHeaderHandler(responseMap, handler) : createInlineSetHandler(responseMap, handler);
  }
  JITProbe.record("handler:new-function");
  const key = fnv1a(code, fnv1a(fullAlias + `
`));
  let factory = factoryCache.get(key);
  if (!factory || String(factory) !== `function anonymous(h,${fullAlias}
) {
return ${code}
}`) {
    if (factoryCache.size >= 256)
      evictOldestHalf(factoryCache);
    factory = new Function("h", fullAlias, `return ${code}`);
    factoryCache.set(key, factory);
  }
  return factory(handler, ...paramValues);
}

// node_modules/elysia/dist/compile/handler/index.mjs
function applyHook(localHook, appHook, rootHook) {
  let hook;
  if (localHook && appHook)
    hook = mergeHook(cloneHook(localHook), appHook);
  else {
    const base = localHook ? cloneHook(localHook) : appHook;
    if (!rootHook)
      return base;
    hook = base ?? nullObject();
  }
  if (rootHook)
    mergeHook(hook, rootHook);
  return hook;
}
function promoteDerive(hook) {
  const derive = hook.derive;
  if (derive === undefined)
    return;
  const arr = Array.isArray(derive) ? derive : [derive];
  if (arr.length) {
    const existing = hook.beforeHandle;
    hook.beforeHandle = existing ? Array.isArray(existing) ? [...arr, ...existing] : [...arr, existing] : arr;
    const entries = hook["~deriveEntries"] ??= [];
    for (let i = 0;i < arr.length; i++)
      entries.push(arr[i]);
  }
  hook.derive = undefined;
}
function runIntrospect(hook) {
  const introspects = hook?.["~introspect"];
  if (!introspects)
    return;
  if (hook.response && isRecordNumber(hook.response))
    hook.response = { ...hook.response };
  for (let i = 0;i < introspects.length; i++)
    introspects[i](hook);
  delete hook["~introspect"];
}
function memoScope(memos, root, scope) {
  let bucket = memos.get(root);
  if (!bucket || bucket.e !== macroEpoch()) {
    bucket = {
      e: macroEpoch(),
      per: /* @__PURE__ */ new WeakMap
    };
    memos.set(root, bucket);
  }
  let perScope = bucket.per.get(scope);
  if (!perScope) {
    perScope = /* @__PURE__ */ new WeakMap;
    bucket.per.set(scope, perScope);
  }
  return perScope;
}
function hasMacroKey(hook, scopeMacro, rootMacro) {
  if (scopeMacro || rootMacro) {
    for (const key in hook)
      if (scopeMacro && key in scopeMacro || rootMacro && key in rootMacro)
        return true;
  }
  return false;
}
function applyMacros(hook, scope, frozenRoot, scopeMacro, rootMacro) {
  if (scopeMacro) {
    frozenRootOf(scope)["~applyMacro"](hook);
    if (rootMacro) {
      for (const k in hook)
        if (k in scopeMacro)
          delete hook[k];
    }
  }
  if (rootMacro)
    frozenRoot["~applyMacro"](hook);
}
var localHookMemos = /* @__PURE__ */ new WeakMap;
function resolveLocalHook(scope, hook, root = scope) {
  if (!hook)
    return hook;
  const frozenRoot = frozenRootOf(root);
  const scopeMacro = frozenRootOf(scope)["~ext"]?.macro;
  const rootMacro = root === scope ? undefined : frozenRoot["~ext"]?.macro;
  if (!hasMacroKey(hook, scopeMacro, rootMacro))
    return hook;
  const perScope = memoScope(localHookMemos, root, scope);
  let resolved = perScope.get(hook);
  if (resolved === undefined) {
    resolved = cloneHook(hook);
    applyMacros(resolved, scope, frozenRoot, scopeMacro, rootMacro);
    perScope.set(hook, resolved);
  }
  return resolved;
}
var chainNodeMemos = /* @__PURE__ */ new WeakMap;
function resolveChainNode(root, node) {
  const added = node.added;
  if (!added)
    return added;
  const scope = localMacroRoot(node.owner ?? root, root);
  const frozenRoot = frozenRootOf(root);
  const scopeMacro = frozenRootOf(scope)["~ext"]?.macro;
  const rootMacro = root === scope ? undefined : frozenRoot["~ext"]?.macro;
  const needsMacro = hasMacroKey(added, scopeMacro, rootMacro);
  if (!needsMacro && added.derive === undefined)
    return added;
  const perScope = memoScope(chainNodeMemos, root, scope);
  let resolved = perScope.get(added);
  if (resolved === undefined) {
    resolved = cloneHook(added);
    if (needsMacro)
      applyMacros(resolved, scope, frozenRoot, scopeMacro, rootMacro);
    promoteDerive(resolved);
    perScope.set(added, resolved);
  }
  return resolved;
}
function chainResolver(root) {
  const frozenRoot = frozenRootOf(root);
  return frozenRoot["~ext"]?.macro || frozenRoot["~scopeChildren"] ? (node) => resolveChainNode(root, node) : undefined;
}
var localMacroRoot = (instance, root) => instance !== root && instance["~scopeChild"] === true && frozenRootOf(instance)["~ext"]?.macro ? instance : root;
var macroKeyOf = (instance, root) => {
  const scope = frozenRootOf(localMacroRoot(instance, root))["~ext"]?.macro;
  const top = frozenRootOf(root)["~ext"]?.macro;
  return (key) => !!scope && (key in scope) || !!top && (key in top);
};
function attachSource(hooks, root, [, , , instance, local, appHook, inheritedChain, macroScope], written) {
  const source = /* @__PURE__ */ new Map;
  const add = (fn, from, role, path) => {
    const list = source.get(fn);
    if (list)
      list.push({
        from,
        role,
        path
      });
    else
      source.set(fn, [{
        from,
        role,
        path
      }]);
  };
  const listed = (list, from) => {
    if (list)
      for (let i = 0;i < list.length; i += 3)
        add(list[i], from, list[i + 1], list[i + 2]);
  };
  const wrote = (hook, from, owner) => {
    const isMacro = macroKeyOf(owner, root);
    for (const key in hook)
      if (!isMacro(key) || from === "guard" && key === "derive") {
        for (const fn of [hook[key]].flat())
          if (typeof fn === "function")
            add(fn, from, key, pathOf(topPath, key));
      }
  };
  listed(local && macroSource.get(local), "route");
  const compiled = local && resolveLocalHook(localMacroRoot(macroScope ?? instance, root), local, root);
  if (compiled !== local)
    listed(macroSource.get(compiled), "route");
  if (written)
    wrote(written, "route", macroScope ?? instance);
  const resolve = chainResolver(root);
  const seen = /* @__PURE__ */ new Set;
  const collect = (node) => {
    const stored = node.added;
    const added = resolve ? resolve(node) : stored;
    if (!added || seen.has(added))
      return added;
    seen.add(added);
    listed(macroSource.get(added), "guard");
    const origin = hookOrigin.get((node.registration ?? node).added);
    if (origin === true) {
      const derives = stored["~deriveEntries"];
      if (derives)
        for (const entry of derives)
          add(deriveEntryFn(entry), "call", "derive", topPath);
      else
        for (const key in stored)
          for (const fn of [stored[key]].flat())
            if (typeof fn === "function")
              add(fn, "call", key, topPath);
    } else if (origin)
      wrote(origin, "guard", node.owner ?? root);
    return added;
  };
  flattenChain(appHook, collect);
  if (instance !== root)
    flattenChain(inheritedChain, collect);
  hooks["~source"] = source;
}
function isEmptyPipelineHook(hook) {
  if (!hook)
    return true;
  for (const key in hook) {
    if (key === "detail" || key === "tags" || key === "error")
      continue;
    const value = hook[key];
    if (value !== undefined && value !== false && (!Array.isArray(value) || value.length))
      return false;
  }
  return true;
}
function mapStaticValue(response, map, set, value) {
  const mapped = map === mapResponse ? mapResponse(value, set, null) : Reflect.apply(map, response, [value, set]);
  if (!(mapped instanceof Response))
    return;
  const body = value instanceof ElysiaStatus ? value.response : value;
  if ((typeof body === "string" || typeof body === "number" || typeof body === "boolean") && !mapped.headers.has("content-type"))
    mapped.headers.set("content-type", "text/plain;charset=utf-8");
  return mapped;
}
function buildNativeStaticResponse(route, root) {
  const [, , handler, instance, localHook, appHook, inheritedChain, macroScope] = route;
  if (typeof handler === "function" || handler instanceof Error || handler instanceof Promise)
    return;
  const frozenRoot = frozenRootOf(root);
  const adapter = frozenRoot["~config"]?.adapter ?? defaultAdapter;
  const ownedHook = resolveLocalHook(localMacroRoot(macroScope ?? instance, root), localHook, root);
  const resolve = chainResolver(root);
  const hook = applyHook(ownedHook, flattenChainMemo(root, appHook, resolve), instance !== root ? flattenChainMemoReadonly(root, inheritedChain, resolve) : undefined);
  if (hook && !isEmptyPipelineHook(hook))
    return;
  const callback = instance !== root ? callbackErrors(inheritedChain, appHook, root, resolve) : undefined;
  if (returnedErrorClasses({ error: withCallbackErrors(hook?.error, callback ?? []) })?.some((C) => handler instanceof C))
    return;
  const rootHeaders = frozenRoot["~ext"]?.headers;
  if (handler instanceof Response && !rootHeaders)
    return handler;
  const response = adapter.response;
  const map = response.map;
  return mapStaticValue(response, map, { headers: rootHeaders ? Object.assign(nullObject(), rootHeaders) : nullObject() }, handler);
}
function toArray2(name, hook) {
  if (typeof hook[name] === "function")
    hook[name] = [hook[name]];
}
function composeRouteHook(instance, localHook, appHook, inheritedChain, root, macroScope, allowCompactPrefix = false) {
  const resolve = chainResolver(root);
  localHook = resolveLocalHook(localMacroRoot(macroScope ?? instance, root), localHook, root);
  if (localHook && localHook.derive !== undefined) {
    localHook = cloneHook(localHook);
    promoteDerive(localHook);
  }
  const own = instance !== root ? flattenChainInfo(root, appHook, resolve) : undefined;
  let skip;
  if (own?.installs) {
    const outer = flattenChainInfo(root, inheritedChain, resolve)?.installs;
    if (outer) {
      if (own.outer !== outer) {
        own.outer = outer;
        own.overlap = installsOverlap(own.installs, outer);
      }
      if (own.overlap)
        skip = outer;
    }
  }
  const flatAppHook = flattenChainMemo(root, appHook, resolve, skip);
  const callback = instance !== root ? callbackErrors(inheritedChain, appHook, root, resolve) : undefined;
  const compactPrefix = allowCompactPrefix && instance !== root && resolve === undefined ? compactBeforeHandleLane(localHook, flatAppHook, inheritedChain, own?.named, !!callback) : undefined;
  if (compactPrefix) {
    let hook = applyHook(localHook, flatAppHook, undefined);
    hook ??= nullObject();
    hook["~beforeHandlePrefix"] = compactPrefix;
    return hook;
  }
  const inherited = instance !== root ? flattenChainMemoReadonly(root, inheritedChain, resolve) : undefined;
  const deriveEntries = joinDeriveEntries([
    inherited,
    flatAppHook,
    localHook
  ]);
  let hook = applyHook(localHook, flatAppHook, inherited ? cloneHook(inherited) : undefined);
  if (deriveEntries)
    hook["~deriveEntries"] = deriveEntries;
  if (callback) {
    hook ??= nullObject();
    hook.error = withCallbackErrors(hook.error, callback);
  }
  return hook;
}
function callbackErrors(start, appHook, root, resolve) {
  let out;
  let outer = null;
  for (let node = start;node && "combine" in node; node = node.combine)
    if (node.callback) {
      if (outer === null)
        outer = flattenChainInfo(root, start, resolve)?.installs;
      if (!flattenChainMemoReadonly(root, node.callback, resolve, outer)?.error)
        continue;
      const has = /* @__PURE__ */ new Set;
      const collect = (n) => {
        has.add(registrationOf(n));
      };
      flattenChain(node.inner, collect);
      flattenChain(appHook, collect);
      const error = flattenChain(node.callback, (n) => has.has(registrationOf(n)) ? undefined : resolve ? resolve(n) : n.added, outer)?.error;
      if (error)
        out = [].concat(error, out ?? []);
    }
  return out;
}
var registrationOf = (n) => n.key ?? n.registration ?? n;
var withCallbackErrors = (own, callback) => [].concat(own ?? [], callback);
var throwsOnCall = (error) => () => {
  throw error;
};
var htmlBundleHandler = (method, path) => () => {
  throw new Error(`[Elysia] ${method} ${path} is an HTML bundle, only Bun's native router serves it`);
};
function compileHandler(route, root, liveOnly = false) {
  let [method, path, handler, instance, localHook, appHook, inheritedChain, macroScope] = route;
  const frozenRoot = frozenRootOf(root);
  const adapter = frozenRoot["~config"]?.adapter ?? defaultAdapter;
  const mountMeta = typeof handler === "function" ? handler["~mount"] : undefined;
  if (mountMeta) {
    const { handle, suffixLen } = mountMeta;
    const rawRoot = suffixLen ? path.slice(0, path.length - suffixLen) : path;
    const encRoot = encodeURI(rawRoot);
    const rawLen = rawRoot.length;
    const encLen = encRoot.length;
    handler = (c) => handle(new Request(replaceUrlPath(c.request.url, c.path.slice(c.path.startsWith(encRoot) ? encLen : rawLen) || "/"), c.request));
  }
  const reconstructed = liveOnly ? undefined : Compiled.getHandler(frozenRoot["~programId"], method, path);
  if (!reconstructed)
    liveOnly ||= Compiled.hasProgram(frozenRoot["~programId"]);
  const hook = composeRouteHook(instance, localHook, appHook, inheritedChain, root, macroScope, !reconstructed);
  if (hook) {
    promoteDerive(hook);
    runIntrospect(hook);
    const namedParsers = frozenRoot["~ext"]?.parser;
    if (namedParsers && hook.parse) {
      const resolve = (p) => typeof p === "string" && (p in namedParsers) ? namedParsers[p] : p;
      hook.parse = Array.isArray(hook.parse) ? hook.parse.map(resolve) : resolve(hook.parse);
    }
    toArray2("parse", hook);
    toArray2("transform", hook);
    toArray2("beforeHandle", hook);
    toArray2("afterHandle", hook);
    toArray2("mapResponse", hook);
    toArray2("afterResponse", hook);
    toArray2("error", hook);
    toArray2("handler", hook);
  }
  const buildValidator = () => hook ? Reconstruct.validator(hook, root, method, path, liveOnly) : undefined;
  const errorClasses = returnedErrorClasses(hook);
  if (handler instanceof Error || typeof handler !== "function" && errorClasses?.some((C) => handler instanceof C))
    handler = throwsOnCall(handler);
  else if (isHTMLBundle(handler))
    handler = htmlBundleHandler(method, path);
  const wrappers = hook?.handler;
  if (wrappers && typeof handler === "function")
    for (let i = wrappers.length - 1;i >= 0; i--)
      handler = wrappers[i](handler);
  const declaresResponse = !!hook && (hook.response != null || !!hook.schemas?.some((schema) => schema?.response));
  const isHandleFunction = typeof handler === "function";
  if (!isHandleFunction && !(handler instanceof Promise) && !(!targetsBun() && handler instanceof ElysiaFile) && !declaresResponse) {
    const rootHeaders = frozenRoot["~ext"]?.headers;
    const set = { headers: rootHeaders ? Object.assign(nullObject(), rootHeaders) : nullObject() };
    const response = adapter.response;
    const mapped = mapStaticValue(response, response.map, set, handler);
    if (mapped)
      handler = mapped;
  }
  const isStaticResponse = !isHandleFunction && handler instanceof Response;
  const isPromiseHandler = !isHandleFunction && handler instanceof Promise;
  let shape;
  if (reconstructed || inAotBuild()) {
    shape = Compiled.routeShape?.(hook, handler, root);
    if (reconstructed && (!shape || reconstructed.k !== shape)) {
      let live;
      try {
        live = compileHandler(route, root, true);
      } catch (cause) {
        throw new Error(aotDriftMessage(method, path), { cause });
      }
      warnAotDrift2(method, path);
      return live;
    }
  }
  if (reconstructed)
    return reconstructed.f(handler, ...replayHandlerParams(reconstructed.a, {
      root,
      parse: adapter.parse,
      res: adapter.response,
      hook: hook ?? nullObject(),
      vali: reconstructed.a.some((name) => name === "va" || isResponseParam(name)) ? buildValidator() : undefined,
      cookieConfig: reconstructed.a.includes("cc") ? Reconstruct.cookie(hook, root) : undefined,
      tracers: reconstructed.a.includes("tr") ? Reconstruct.trace(hook, root) : undefined
    }));
  const requestHooks = flattenChainMemoReadonly(root, root["~hookChain"], chainResolver(root))?.request;
  if (hook === undefined && !requestHooks && !errorClasses && isHandleFunction && !mountMeta && (method === "GET" || method === "HEAD") && !root["~hasTrace"] && !isNotEmpty(frozenRoot["~ext"]?.headers)) {
    const inline = inlineBareRoute(handler, adapter);
    if (inline)
      return inline;
  }
  const state = describeRoute({
    method,
    handler,
    root,
    adapter,
    hook,
    requestHooks,
    buildValidator,
    isHandleFunction,
    isStaticResponse,
    isPromiseHandler
  });
  return compileHandlerJit({
    method,
    path,
    handler,
    root: frozenRoot,
    errorRoot: root,
    hook,
    adapter,
    isHandleFunction,
    isStaticResponse,
    isPromiseHandler,
    errorClasses,
    state,
    shape
  });
}

// node_modules/elysia/dist/route-table.mjs
var RouteFlag = {
  WS: 1,
  Dynamic: 2,
  Encode: 4,
  ExactDuplicate: 8,
  JITCold: 16
};
function buildRouteTable(declaredRoutes) {
  const length = declaredRoutes.length;
  const method = new Array(length);
  const path = new Array(length);
  const handler = new Array(length);
  const owner = new Array(length);
  const localHook = new Array(length);
  const appHook = new Array(length);
  const inheritedChain = new Array(length);
  const flags = new Array(length);
  let hasLoose = false;
  let macroScope;
  for (let i = 0;i < length; i++) {
    const route = declaredRoutes[i];
    const p = path[i] = route[1];
    method[i] = route[0];
    handler[i] = route[2];
    owner[i] = route[3];
    localHook[i] = route[4];
    appHook[i] = route[5];
    inheritedChain[i] = route[6];
    const isDynamic = p.indexOf(":") !== -1 || p.indexOf("*") !== -1;
    flags[i] = (route[0] === "WS" ? RouteFlag.WS : 0) | (isDynamic ? RouteFlag.Dynamic : 0) | (needEncodeRegex.test(p) ? RouteFlag.Encode : 0);
    if (!isDynamic && (p.length === 0 || p.charCodeAt(p.length - 1) === 47))
      hasLoose = true;
    if (route[7])
      (macroScope ??= /* @__PURE__ */ new Map).set(i, route[7]);
  }
  return {
    length,
    method,
    path,
    handler,
    owner,
    localHook,
    appHook,
    inheritedChain,
    flags,
    hasLoose,
    macroScope
  };
}
var routeRow = (table, id) => {
  return [
    table.method[id],
    table.path[id],
    table.handler[id],
    table.owner[id],
    table.localHook[id],
    table.appHook[id],
    table.inheritedChain[id],
    table.macroScope?.get(id)
  ];
};

// node_modules/elysia/dist/adapter/bun/index.mjs
function runLifecycle(epoch, callback, ...args) {
  const invoking = epoch.invoking;
  epoch.invoking = true;
  try {
    return callback(...args);
  } finally {
    epoch.invoking = invoking;
  }
}
var unavailableFetch = () => new Response(null, {
  headers: { connection: "close" },
  status: 503
});
function releaseLifecycle(app, ext, createdExt) {
  delete ext.stop;
  delete ext.cleanupEpoch;
  if (createdExt && app["~ext"] === ext && !Object.keys(ext).length)
    app["~ext"] = undefined;
}
async function waitForServerRequests(server, abandoned) {
  while (server.pendingRequests && !abandoned())
    await Bun.sleep(1);
}
async function settleServerWebSockets(lifecycle, errors) {
  if (!lifecycle)
    return true;
  lifecycle.closing = true;
  let failed = false;
  do {
    for (const socket of lifecycle.sockets)
      if (socket.readyState < 3)
        try {
          socket.terminate();
        } catch (error) {
          errors.push(error);
          failed = true;
        }
    if (failed)
      return false;
    await Bun.sleep(1);
    const abandon = lifecycle.abandon === true;
    for (const socket of lifecycle.sockets)
      if (abandon || isSocketQuiet(socket)) {
        delete socket.data["~lifecycleRun"];
        lifecycle.sockets.delete(socket);
      }
  } while (lifecycle.sockets.size);
  return true;
}
var withOrigin = (fetch2) => (request, server) => {
  origin.request = request;
  try {
    return fetch2(request, server);
  } finally {
    origin.request = undefined;
  }
};
var isNativeStaticMethod = (method) => method === "GET" || method === "POST" || method === "PUT" || method === "DELETE" || method === "PATCH" || method === "HEAD" || method === "OPTIONS";
function expandOptional(path) {
  const at = path.indexOf("?");
  if (at === -1)
    return [path];
  const start = path.lastIndexOf("/", at);
  const rest = path.slice(at + 1);
  return [...expandOptional(path.slice(0, start) + rest), ...expandOptional(path.slice(0, at) + rest)].map((variant) => variant || "/");
}
function isNativePath(path) {
  const names = /* @__PURE__ */ new Set;
  const segments = path.split("/");
  for (let i = 0;i < segments.length; i++) {
    const segment = segments[i];
    if (segment.indexOf("*") !== -1) {
      if (segment !== "*" || i !== segments.length - 1)
        return false;
    } else if (segment.indexOf(":") !== -1) {
      if (!/^:[A-Za-z_$][\w$]*$/.test(segment))
        return false;
      if (names.has(segment))
        return false;
      names.add(segment);
    }
  }
  return true;
}
function collectNativeRoutes(app, handoff, promote) {
  let table = app["~generation"]?.routeTable ?? (promote ? app["~routeTable"] : undefined);
  if (!table) {
    const declared = app["~routes"];
    if (!declared.some((r) => isNativeStaticMethod(r[0]) && isHTMLBundle(r[2])))
      return;
    table = buildRouteTable(declared);
  }
  const length = table.length;
  if (!length)
    return;
  let promoteResponses = false;
  if (promote) {
    const frozenRoot = frozenRootOf(app);
    const fetchLevelHook = flattenChain(frozenRoot["~hookChain"]);
    promoteResponses = app["~config"]?.nativeStaticResponse !== false && !fetchLevelHook?.request?.length && !fetchLevelHook?.trace?.length && !frozenRoot["~ext"]?.hoc?.length;
  }
  const { method: methods, path: paths, handler: handlers, flags } = table;
  const isPromotable = (h) => promoteResponses && typeof h !== "function" && !(h instanceof Error) && !(h instanceof Promise);
  const strictPath = app["~config"]?.strictPath === true;
  const routeIndex = /* @__PURE__ */ new Map;
  let dynamic;
  let bundles;
  let hasCandidate = false;
  for (let i = 0;i < length; i++) {
    const method = methods[i];
    if (!isNativeStaticMethod(method))
      continue;
    const h = handlers[i];
    const bundle = isHTMLBundle(h);
    if (bundle && !isProduction()) {
      const row = routeRow(table, i);
      if (row[4] || row[5] || row[6])
        console.warn(`[Elysia] ${method} ${paths[i]} is an HTML bundle served natively, hooks do not run for it`);
    }
    if (flags[i] & RouteFlag.Dynamic) {
      if (bundle && handoff) {
        (dynamic ??= /* @__PURE__ */ new Set).add(method);
        (bundles ??= []).push(i);
      }
      continue;
    }
    if (bundle || isPromotable(h))
      hasCandidate = true;
    const path = paths[i];
    let pathsByMethod = routeIndex.get(method);
    if (!pathsByMethod)
      routeIndex.set(method, pathsByMethod = /* @__PURE__ */ new Map);
    pathsByMethod.set(path, i);
    if (!strictPath && (flags[i] & RouteFlag.Encode) !== 0) {
      const encoded = encodeURI(path);
      if (encoded !== path && !pathsByMethod.has(encoded))
        pathsByMethod.set(encoded, -1);
    }
  }
  if (!hasCandidate && !dynamic)
    return;
  let routes;
  const add = (method, path, value) => ((routes ??= nullObject())[path] ??= nullObject())[method] = value;
  if (hasCandidate)
    for (let i = 0;i < length; i++) {
      const method = methods[i];
      const pathsByMethod = routeIndex.get(method);
      const path = paths[i];
      if (pathsByMethod?.get(path) !== i)
        continue;
      const h = handlers[i];
      const value = isHTMLBundle(h) ? h : isPromotable(h) ? buildNativeStaticResponse(routeRow(table, i), app) : undefined;
      if (!value)
        continue;
      const needsEncode = (flags[i] & RouteFlag.Encode) !== 0;
      add(method, needsEncode ? encodeURI(path) : path, value);
      if (!strictPath) {
        const loose = getLoosePath(path);
        if (loose !== path && !pathsByMethod.has(loose))
          add(method, needsEncode ? encodeURI(loose) : loose, value);
      }
    }
  if (!dynamic)
    return routes;
  const handoffs = [];
  for (let i = 0;i < length; i++) {
    const method = methods[i];
    const path = paths[i];
    if (isHTMLBundle(handlers[i]))
      continue;
    const targets = method === "*" ? dynamic : dynamic.has(method) ? [method] : undefined;
    if (!targets)
      continue;
    for (const variant of expandOptional(path)) {
      const loose = strictPath || variant.endsWith("*") ? variant : getLoosePath(variant);
      for (const raw of loose === variant ? [variant] : [variant, loose]) {
        if (!isNativePath(raw)) {
          if (!isProduction())
            console.warn(`[Elysia] ${method} ${path} cannot be expressed in Bun's router, so :param / * HTML bundles are not served natively (they would shadow it)`);
          return routes;
        }
        const encoded = encodeURI(raw);
        for (const target of targets) {
          if (!/[^ -~]/.test(raw))
            handoffs.push([raw, target]);
          if (encoded !== raw)
            handoffs.push([encoded, target]);
        }
      }
    }
  }
  for (const i of bundles)
    add(methods[i], paths[i], handlers[i]);
  for (const [key, method] of handoffs)
    (routes[key] ??= nullObject())[method] ??= handoff;
  return routes;
}
var BunAdapter = createAdapter({
  parse: WebStandardAdapter.parse,
  response: WebStandardAdapter.response,
  listen(app, options, callback) {
    if (app.server || app["~ext"]?.stop)
      throw new Error("[Elysia] Cannot call listen() while a server or teardown is active");
    const requestReady = Promise.withResolvers();
    function gatedFetch(request, srv) {
      return live && app.server === server ? live(request, srv) : requestReady.promise.then(() => {
        if (app.server !== server || !live || wsDrifted && request.headers.has("upgrade"))
          return unavailableFetch();
        return live(request, srv);
      });
    }
    const _options = typeof options === "object" ? {
      ...options,
      fetch: gatedFetch
    } : {
      port: +options,
      fetch: gatedFetch
    };
    const _config = app["~config"]?.serve;
    const serve = _config ? {
      ..._config,
      ..._options
    } : _options;
    const handoff = (request, server) => serve.fetch(request, server);
    const htmlRoutes = collectNativeRoutes(app, app.pending ? undefined : handoff);
    const wsBound = (app["~hasWS"] ? app["~ext"]?.capability?.ws?.provider : undefined)?.declaredOptions(app);
    if (wsBound)
      serve.websocket = {
        ...wsBound,
        message() {}
      };
    const server = app.server = Bun.serve(serve.routes || serve.error || htmlRoutes ? {
      ...serve,
      error: unavailableFetch,
      routes: htmlRoutes ?? {}
    } : serve);
    let live;
    let wsDrifted = false;
    let shutdownAttempt;
    let wsLifecycle;
    let modulesReady;
    let setupsSettled;
    const build = () => {
      const fetch2 = app.fetch;
      let routes;
      try {
        routes = collectNativeRoutes(app, handoff, true);
      } catch (error) {
        console.warn("[Elysia] Native static promotion was skipped:", error);
      }
      let websocket;
      if (app["~hasWS"]) {
        const resolved = resolvedWsOf(app);
        if (!resolved)
          throw new Error("[Elysia] internal: WebSocket routes are present but no capability provider was resolved");
        wsDrifted = !!wsBound && !Bun.deepEquals(wsBound, resolved.config ?? {});
        const handler = resolved.provider.buildGlobalWSHandler();
        websocket = resolved.config ? Object.assign(handler, resolved.config) : handler;
        const setter = Object.getOwnPropertyDescriptor(handler, "~lifecycle")?.set;
        if (setter) {
          wsLifecycle = {
            closing: false,
            sockets: /* @__PURE__ */ new Set,
            run: runLifecycle.bind(null, epoch)
          };
          setter.call(handler, wsLifecycle);
        }
      }
      return {
        fetch: fetch2,
        routes,
        websocket
      };
    };
    let startupFailure;
    let forceRequested = false;
    const force = Promise.withResolvers();
    const abandon = Promise.withResolvers();
    let forceDone = false;
    let nativeStopped = false;
    let abandoned = false;
    let published = false;
    let cleanupCompleted = false;
    let idleRequired = false;
    let cleanupFailures;
    let observedOutcome;
    const epochCleanup = [];
    const createdExt = app["~ext"] === undefined;
    const ext = app["~ext"] ??= nullObject();
    const epoch = {
      setup: false,
      invoking: false
    };
    const registerCleanup = (handler) => {
      if (!epoch.setup)
        throw new Error("[Elysia] .onStop() called after its onStart epoch settled");
      if (Array.isArray(handler))
        epochCleanup.push(...handler);
      else
        epochCleanup.push(handler);
      return true;
    };
    const gate = () => {
      live = undefined;
      try {
        server.reload({
          ...serve,
          fetch: unavailableFetch,
          error: unavailableFetch,
          routes: {}
        });
      } catch (error) {
        return { error };
      }
    };
    const nativeStop = async (closeActiveConnections, errors) => {
      try {
        const stopping = server.stop(closeActiveConnections);
        await (closeActiveConnections ? stopping : Promise.race([stopping, force.promise]));
        if (!closeActiveConnections && forceRequested && !forceDone)
          return false;
        nativeStopped = true;
        if (closeActiveConnections) {
          forceDone = true;
          forceRequested = false;
        }
        return true;
      } catch (error) {
        if (closeActiveConnections)
          forceRequested = true;
        errors.push(error);
        return false;
      }
    };
    const isAbandoned = () => abandoned;
    const quiesce = async (force) => {
      const errors = [];
      if (!published)
        return {
          errors,
          releasable: await nativeStop(true, errors),
          safe: true
        };
      if (force && !idleRequired && !wsLifecycle?.closing) {
        const stopped = await nativeStop(true, errors);
        return {
          errors,
          releasable: stopped,
          safe: stopped
        };
      }
      const gateFailure = gate();
      if (gateFailure)
        errors.push(gateFailure.error);
      let socketsSettled = await settleServerWebSockets(wsLifecycle, errors);
      await Promise.resolve();
      let close = forceRequested || gateFailure !== undefined || !socketsSettled;
      if (!close && nativeStopped)
        await waitForServerRequests(server, isAbandoned);
      idleRequired = true;
      let stopped = true;
      while (!nativeStopped || forceRequested && !forceDone) {
        if (nativeStopped)
          close = true;
        stopped = await nativeStop(close, errors);
        if (stopped) {
          if (socketsSettled)
            socketsSettled = await settleServerWebSockets(wsLifecycle, errors);
          continue;
        }
        if (close)
          break;
        await waitForServerRequests(server, isAbandoned);
        close = true;
      }
      let idleClosed = true;
      if (idleRequired) {
        const closeIdle = server.closeIdleConnections;
        if (closeIdle)
          try {
            closeIdle.call(server);
          } catch (error) {
            errors.push(error);
            idleClosed = false;
          }
        if (idleClosed && !gateFailure)
          idleRequired = false;
      }
      const safe = socketsSettled && stopped && idleClosed && (!gateFailure || forceDone);
      return {
        errors,
        releasable: safe,
        safe
      };
    };
    const setup = () => {
      const onSetup = ext.setup;
      if (!onSetup)
        return;
      epoch.setup = true;
      ext.cleanupEpoch = registerCleanup;
      let pendingSetups;
      for (let i = 0;i < onSetup.length; i++) {
        if (app.server !== server)
          break;
        try {
          const result = runLifecycle(epoch, onSetup[i], app);
          if (result && typeof result.then === "function")
            (pendingSetups ??= []).push(Promise.resolve(result));
        } catch (error) {
          if (!pendingSetups)
            epoch.setup = false;
          stop(true, { error }).catch(() => {});
          throw error;
        }
      }
      if (pendingSetups) {
        setupsSettled = Promise.allSettled(pendingSetups);
        return Promise.all(pendingSetups).then(() => epoch.setup = false);
      }
      epoch.setup = false;
    };
    const stop = (closeActiveConnections, failure) => {
      const reentrant = epoch.invoking;
      if (failure)
        startupFailure ??= failure;
      if (closeActiveConnections === true) {
        force.resolve();
        if (!failure)
          abandon.resolve();
        if (!forceDone)
          forceRequested = true;
      }
      requestReady.resolve();
      if (app.server === server)
        app.server = undefined;
      let outcome;
      if (shutdownAttempt) {
        if (closeActiveConnections === true && !forceDone) {
          abandoned = true;
          if (wsLifecycle)
            wsLifecycle.abandon = true;
        }
        outcome = shutdownAttempt;
      } else {
        const { promise, resolve, reject } = Promise.withResolvers();
        outcome = shutdownAttempt = promise;
        const quiescence = quiesce(forceRequested);
        let releasable = false;
        let abandonedSetups;
        (async () => {
          try {
            await Promise.resolve();
            if (modulesReady)
              try {
                await Promise.race([modulesReady, force.promise]);
              } catch (error) {
                startupFailure ??= { error };
              }
            if (setupsSettled) {
              const setupResults = await Promise.race([setupsSettled, abandon.promise]);
              if (!setupResults)
                abandonedSetups = setupsSettled;
              else if (!startupFailure)
                for (let i = 0;i < setupResults.length; i++) {
                  const result = setupResults[i];
                  if (result.status === "rejected") {
                    startupFailure = { error: result.reason };
                    break;
                  }
                }
            }
            epoch.setup = false;
            const errors = [];
            const quiesced = await quiescence;
            if (startupFailure)
              errors.push(startupFailure.error);
            errors.push(...quiesced.errors);
            releasable = quiesced.releasable;
            if (!quiesced.safe) {
              if (cleanupFailures)
                errors.push(...cleanupFailures);
              throwLifecycleErrors(errors);
            }
            if (!cleanupCompleted) {
              const persistentCleanup = ext.cleanup ?? [];
              const persistentCleanupLength = persistentCleanup.length;
              const length = persistentCleanupLength + epochCleanup.length;
              for (let n = 0;n < length; n++) {
                const i = startupFailure ? length - 1 - n : n;
                const handler = i < persistentCleanupLength ? persistentCleanup[i] : epochCleanup[i - persistentCleanupLength];
                try {
                  await runLifecycle(epoch, handler, app);
                } catch (error) {
                  (cleanupFailures ??= []).push(error);
                }
              }
              cleanupCompleted = true;
              epochCleanup.length = 0;
            }
            if (cleanupFailures)
              errors.push(...cleanupFailures);
            const release = () => releaseLifecycle(app, ext, createdExt);
            if (releasable && abandonedSetups)
              abandonedSetups.then((results) => {
                for (const result of results)
                  if (result.status === "rejected")
                    console.error("[Elysia] onStart abandoned by stop(true) failed:", result.reason);
                release();
              });
            else if (releasable)
              release();
            throwLifecycleErrors(errors);
          } finally {
            epoch.setup = false;
            if (!releasable)
              shutdownAttempt = undefined;
          }
        })().then(resolve, reject);
      }
      if (!reentrant)
        return outcome;
      if (observedOutcome !== outcome) {
        observedOutcome = outcome;
        outcome.catch((error) => {
          console.error("[Elysia] stop() failed:", error);
        });
      }
      return Promise.resolve();
    };
    ext.stop = stop;
    const publish = () => {
      if (app.server !== server) {
        requestReady.resolve();
        return;
      }
      try {
        const built = build();
        live = serve.fetch = withOrigin(built.fetch);
        published = true;
        if (built.websocket)
          serve.websocket = built.websocket;
        if (built.routes)
          serve.routes = built.routes;
        try {
          server.reload(serve);
        } catch (error) {
          if (!serve.routes)
            throw error;
          delete serve.routes;
          console.warn("[Elysia] Native static promotion was skipped:", error);
          try {
            server.reload(serve);
          } catch (fallbackError) {
            console.error("[Elysia] Failed to reload Bun server:", fallbackError);
            throw fallbackError;
          }
        }
        if (callback)
          callback(server);
      } catch (error) {
        startupFailure ??= { error };
        throw error;
      }
      requestReady.resolve();
    };
    const start = () => {
      modulesReady = undefined;
      if (app.server !== server) {
        requestReady.resolve();
        return;
      }
      const setupReady = setup();
      if (setupReady)
        return setupReady.then(publish);
      publish();
    };
    try {
      const modules = modulesReady = app.modules;
      const preload = preloadTypebox();
      (preload ? Promise.all([modules, preload]) : modules).then(start).catch((error) => stop(true, { error })).catch((error) => {
        console.error("[Elysia] listen() failed:", error);
        if (typeof process !== "undefined")
          process.exitCode = 1;
      });
    } catch (error) {
      stop(true, { error }).catch(console.error);
      throw error;
    }
  }
});

// node_modules/elysia/dist/adapter/constants.mjs
var defaultAdapter = isBun ? BunAdapter : WebStandardAdapter;

// node_modules/elysia/dist/compile/handler/descriptor.mjs
function releaseAnalysisCaches() {
  clearSucroseCache();
  resetMayReturnPromiseCache();
}
var noTracePhases = /* @__PURE__ */ new Set;
var lifecycleMayReturnPromise = (handlers) => handlers ? Array.isArray(handlers) ? handlers.some(mayReturnPromise) : mayReturnPromise(handlers) : false;
var compactPrefixInference = /* @__PURE__ */ new WeakMap;
var compactPrefixAsync = /* @__PURE__ */ new WeakMap;
var inferCompactPrefix = (prefix) => {
  const cached = compactPrefixInference.get(prefix);
  if (cached)
    return cached;
  const pending = [];
  let current = prefix;
  let inference;
  while (current) {
    inference = compactPrefixInference.get(current);
    if (inference)
      break;
    pending.push(current);
    current = current.previous;
  }
  for (let i = pending.length - 1;i >= 0; i--) {
    const item = pending[i];
    const added = sucrose(undefined, { beforeHandle: item.added });
    inference = inference ? mergeInference(inference, added) : added;
    compactPrefixInference.set(item, inference);
  }
  return inference;
};
function compactPrefixForcesAsync(prefix) {
  const cached = compactPrefixAsync.get(prefix);
  if (cached !== undefined)
    return cached;
  const pending = [];
  let current = prefix;
  let value = false;
  while (current) {
    const previous = compactPrefixAsync.get(current);
    if (previous !== undefined) {
      value = previous;
      break;
    }
    pending.push(current);
    current = current.previous;
  }
  for (let i = pending.length - 1;i >= 0; i--) {
    const item = pending[i];
    for (let j = 0;!value && j < item.added.length; j++) {
      const fn = item.added[j];
      value = mayReturnPromise(fn);
    }
    compactPrefixAsync.set(item, value);
  }
  return value;
}
var isAsyncValidator = (vali) => (vali?.isAsync ?? true) || vali?.mayReturnPromise === true;
function describeRoute(input) {
  const { method, handler, root, adapter, hook, requestHooks, buildValidator, isHandleFunction, isStaticResponse, isPromiseHandler } = input;
  const vali = buildValidator();
  const beforeHandlePrefix = hook?.["~beforeHandlePrefix"];
  JITProbe.record("sucrose");
  let inference = sucrose(handler, hook);
  if (beforeHandlePrefix)
    inference = mergeInference(inference, inferCompactPrefix(beforeHandlePrefix));
  if (requestHooks && !inference.set && sucrose(undefined, { request: requestHooks }).set)
    inference = {
      ...inference,
      set: true
    };
  const parseLength = Array.isArray(hook?.parse) ? hook.parse.length : 0;
  const parseFirst = Array.isArray(hook?.parse) ? hook.parse[0] : hook?.parse;
  const hasMergeBody = !!hook?.schemas?.some((s) => s?.body);
  const bodylessMethod = method === "GET" || method === "HEAD";
  const hasBody = !!hook?.body || hasMergeBody || !bodylessMethod && (parseLength > 0 || inference.body) && parseFirst !== "none";
  const bodyValiIsAsync = hasBody && isAsyncValidator(vali?.body);
  const headersValiIsAsync = vali?.headers && isAsyncValidator(vali.headers);
  const paramsValiIsAsync = vali?.params && isAsyncValidator(vali.params);
  const queryValiIsAsync = vali?.query && isAsyncValidator(vali.query);
  const cookieValiIsAsync = vali?.cookie && isAsyncValidator(vali.cookie);
  const needsCookie = !!vali?.cookie || !!inference.cookie;
  let cookieConfig = needsCookie || frozenRootOf(root)["~config"]?.cookie?.sign ? Reconstruct.cookie(hook, root) : undefined;
  if (!needsCookie && !cookieConfig?.hasSign)
    cookieConfig = undefined;
  const hasCookieSign = !!cookieConfig?.hasSign;
  const syncCookieSign = hasCookieSign && hasSyncHmac && !inAotBuild();
  const asyncCookieSign = hasCookieSign && !syncCookieSign;
  const lazyCookieVerify = syncCookieSign && cookieConfig?.verify === "lazy" && !vali?.cookie;
  const hasErrorHook = !!hook?.error?.length;
  const hasStaticAfterResponse = !!hook?.afterResponse?.length;
  const hasAfterResponse = hasStaticAfterResponse || !!inference.afterResponse;
  const hasBeforeHandle = !!beforeHandlePrefix?.length || !!hook?.beforeHandle?.length;
  const hasAfterHandle = !!hook?.afterHandle?.length;
  const hasMapResponse = !!hook?.mapResponse?.length;
  const hasResponseValidator = !!vali?.response;
  const traceHandlers = hook?.trace ?? undefined;
  const hasTrace = !!traceHandlers?.length;
  const traceCount = hasTrace ? traceHandlers.length : 0;
  const hasLifecycleHook = parseLength > 0 || !!hook?.transform?.length || hasBeforeHandle || hasAfterHandle || hasMapResponse || hasErrorHook || hasAfterResponse;
  const traceProvider = hasTrace ? resolvedTraceOf(root) : undefined;
  if (hasTrace && !traceProvider)
    throw new Error(traceCapabilityRequired);
  const tracePhases = hasTrace ? traceProvider.unionTracePhases(traceHandlers) : noTracePhases;
  const phaseOn = (phase) => hasTrace && (tracePhases === null || tracePhases.has(phase));
  const hasAnyPhase = hasTrace && (tracePhases === null || tracePhases.size > 0);
  const traceHandleOn = phaseOn("handle");
  const responseValiAsync = !!vali?.response && [...vali.response.values()].some(isAsyncValidator);
  const handlerIsAsync = isHandleFunction && isAsyncFunction(handler);
  const errorHookForcesAsync = hasErrorHook && (hasAfterHandle || hasMapResponse || hasResponseValidator || isAsyncLifecycle(hook?.error) || lifecycleMayReturnPromise(hook?.error));
  const afterResponseForcesAsync = hasStaticAfterResponse && isAsyncLifecycle(hook?.afterResponse) || hasAfterResponse && (hasAfterHandle || hasMapResponse || hasResponseValidator || hasErrorHook);
  const traceForcesAsync = (traceHandleOn || phaseOn("error") || phaseOn("afterResponse")) && isHandleFunction && !handlerIsAsync && mayReturnPromise(handler);
  const handlerResultObserved = isHandleFunction && !handlerIsAsync && (hasResponseValidator || hasAfterHandle || hasMapResponse) && mayReturnPromise(handler);
  const lifecycleForcesAsync = !!hook && ((beforeHandlePrefix ? compactPrefixForcesAsync(beforeHandlePrefix) : false) || lifecycleMayReturnPromise(hook.beforeHandle) || lifecycleMayReturnPromise(hook.transform) || lifecycleMayReturnPromise(hook.afterHandle) || lifecycleMayReturnPromise(hook.mapResponse));
  const isAsync = hasBody || handlerIsAsync || errorHookForcesAsync || traceForcesAsync || afterResponseForcesAsync || handlerResultObserved || lifecycleForcesAsync || asyncCookieSign && needsCookie || responseValiAsync || headersValiIsAsync || paramsValiIsAsync || queryValiIsAsync || cookieValiIsAsync;
  const callHandlerSyncOnAsync = isAsync && isHandleFunction && !handlerIsAsync;
  const tail = isAsync && !(hasErrorHook && hasMapResponse) && !hasBody && !handlerIsAsync && !asyncCookieSign && !responseValiAsync && !hasTrace && !beforeHandlePrefix?.length && !bodyValiIsAsync && !headersValiIsAsync && !paramsValiIsAsync && !queryValiIsAsync && !cookieValiIsAsync && !(hook && (isAsyncLifecycle(hook.afterHandle) || isAsyncLifecycle(hook.beforeHandle) || isAsyncLifecycle(hook.transform) || isAsyncLifecycle(hook.mapResponse) || isAsyncLifecycle(hook.error)));
  const syncErrorHook = hasErrorHook && !isAsync && !hasTrace;
  const syncAfterResponse = hasAfterResponse && !isAsync && !hasTrace && !hasErrorHook;
  const handlerKind = isHandleFunction ? "function" : isStaticResponse ? "response" : isPromiseHandler ? "promise" : "static-value";
  const writesSet = inference.cookie || inference.set || needsCookie || hasAfterResponse || hasErrorHook || hasTrace;
  const hasSetEffects = writesSet || hasResponseValidator;
  const canSetCookie = writesSet || hasBeforeHandle || !!hook?.transform?.length || !!hook?.["~deriveEntries"]?.length || adapter !== defaultAdapter;
  const hasDefaultHeaders = isNotEmpty(frozenRootOf(root)["~ext"]?.headers);
  const responseMode = hasDefaultHeaders && !!adapter.response.supportsDefaultHeaderSink ? hasSetEffects ? "set-with-default-headers" : "default-headers" : hasSetEffects || hasDefaultHeaders ? "set" : "compact";
  return {
    descriptor: {
      handlerKind,
      async: !!isAsync,
      tail: !!tail,
      responseMode,
      hasBeforeHandle,
      hasAfterHandle,
      hasMapResponse,
      hasAfterResponse,
      hasErrorHook,
      hasResponseValidator,
      hasTrace,
      traceCount,
      hasLifecycleHook,
      hasBody,
      bodyValiIsAsync: !!bodyValiIsAsync,
      headersValiIsAsync: !!headersValiIsAsync,
      paramsValiIsAsync: !!paramsValiIsAsync,
      queryValiIsAsync: !!queryValiIsAsync,
      cookieValiIsAsync: !!cookieValiIsAsync,
      responseValiAsync,
      hasCookieSign,
      syncCookieSign,
      asyncCookieSign,
      lazyCookieVerify,
      handlerIsAsync,
      callHandlerSyncOnAsync: !!callHandlerSyncOnAsync,
      syncErrorHook,
      syncAfterResponse
    },
    vali,
    inference,
    cookieConfig,
    needsCookie,
    canSetCookie,
    beforeHandlePrefix,
    traceHandlers,
    tracePhases,
    hasAnyPhase,
    traceHandleOn
  };
}

// node_modules/elysia/dist/handler/fetch.mjs
function extractPath(url, context) {
  const s = url.indexOf("/", authorityEnd(url));
  const q = context.qi = url.indexOf("?", s);
  return context.path = q === -1 ? url.slice(s) : url.substring(s, q);
}
function notFound(context) {
  const set = context.set;
  if (set.cookie || isNotEmpty(set.headers)) {
    handleSet(set);
    hput(materializeSetHeaders(set), "content-type", PROBLEM_JSON, 1);
    return new Response(getNotFoundBody(), {
      status: 404,
      headers: set.headers
    });
  }
  return getNotFound();
}
function decodeParams(params) {
  for (const key in params) {
    const value = params[key];
    if (value.indexOf("%") !== -1)
      params[key] = deuri_default(value.replace(/%(?=2f|5c)/gi, "%25")) ?? value;
  }
  return params;
}
function createListenedContext(app) {
  const Context = createContext(app);
  const hoc = app["~ext"]?.hoc;
  const origins = app["~ext"]?.hocOrigin;
  if (!hoc || !origins)
    return Context;
  const listeners = [];
  for (let i = 0;i < hoc.length; i++) {
    const origin2 = origins[i];
    const listener = typeof origin2 === "object" && origin2.wrap === hoc[i] ? origin2.context : undefined;
    if (listener && !listeners.includes(listener))
      listeners.push(listener);
  }
  if (!listeners.length)
    return Context;
  return function(request) {
    const context = new Context(request);
    for (let i = 0;i < listeners.length; i++)
      try {
        listeners[i](context);
      } catch (error) {
        console.error(error);
      }
    return context;
  };
}
function sent(context, afterResponse, response) {
  try {
    if (response instanceof Response)
      context.set.status = response.status;
  } catch {}
  afterResponse?.(context);
  return response;
}
function finalizeError(context, handleError, afterResponse, error, sign, result, step) {
  let response;
  try {
    response = handleError(context, error, sign, result, step);
  } catch (thrown) {
    response = maskedResponse(context, thrown);
  }
  return response instanceof Promise ? response.then((response) => sent(context, afterResponse, response), (thrown) => sent(context, afterResponse, maskedResponse(context, thrown))) : sent(context, afterResponse, response);
}
var catchError = (context, handleError, afterResponse) => (error) => finalizeError(context, handleError, afterResponse, error);
function dispatchResult(result, context, handleError, afterResponse) {
  if (result instanceof Promise)
    return result.catch(catchError(context, handleError, afterResponse));
  if (typeof result?.then === "function")
    return Promise.resolve(result).catch(catchError(context, handleError, afterResponse));
  return result;
}
function findRoute(context, request, map, router, onNotFound, handleError, afterResponse, strictPath, hasWS, hasDynamicWS, app) {
  const path = context.path;
  const method = request.method;
  if (hasWS) {
    const wsMap = map["WS"];
    if (method === "GET") {
      const handler = path.length === 1 && path === "/" ? wsMap?.["/"] : wsMap?.[path];
      const found = handler === undefined && hasDynamicWS ? router?.find("WS", path) : undefined;
      if (handler !== undefined || found) {
        const upgrade = request.headers.get("upgrade");
        if (upgrade && upgrade.toLowerCase() === "websocket") {
          if (handler)
            return dispatchResult(handler(context), context, handleError, afterResponse);
          context.params = path.indexOf("%") === -1 ? found.params : decodeParams(found.params);
          return dispatchResult(found.store(context), context, handleError, afterResponse);
        }
      }
    }
  }
  const methodMap = map[method];
  let handler;
  if (path.length > 1) {
    handler = methodMap?.[path];
    if (!handler)
      if (!strictPath && path.charCodeAt(path.length - 1) === 47) {
        const loose = path.slice(0, -1);
        handler = loose.length > 1 ? methodMap?.[loose] : methodMap?.[path[0]];
        if (!handler) {
          const anyMap = map["*"];
          handler = anyMap?.[path] ?? anyMap?.[loose];
        }
      } else
        handler = map["*"]?.[path];
  } else
    handler = methodMap?.[context.path] || map["*"]?.[path];
  if (handler)
    return dispatchResult(typeof handler === "number" ? app["~dispatch"](~handler, context) : handler(context), context, handleError, afterResponse);
  const found = router?.find(method, path) ?? router?.find("*", path);
  if (found) {
    context.params = path.indexOf("%") === -1 ? found.params : decodeParams(found.params);
    const store = found.store;
    const dynamic = typeof store === "number" ? undefined : store;
    return dispatchResult(dynamic ? dynamic(context) : app["~dispatch"](store, context), context, handleError, afterResponse);
  }
  return onNotFound(context);
}
function createFetchHandler(app) {
  const Context = createListenedContext(app);
  const map = app["~map"] ?? nullObject();
  const router = app["~router"];
  const hasWS = !!app["~hasWS"];
  const hasDynamicWS = hasWS && !!app["~hasDynamicWS"];
  const strictPath = !!app["~config"]?.strictPath;
  const hook = flattenChain(app["~hookChain"]);
  const errorHooks = hook?.error;
  const requestHooks = hook?.request;
  const afterResponseHooks = hook?.afterResponse;
  const mapResponseHooks = hook?.mapResponse;
  const traceHandlers = hook?.trace;
  const hasError = !!errorHooks;
  const abortSignal = app["~config"]?.abortSignal !== false;
  const armEager = (request, context) => {
    if (!abortSignal || request === origin.request)
      return false;
    return (context["~sig"] = request.signal).aborted;
  };
  const armedAbort = (context) => abortSignal && context["~sig"]?.aborted === true;
  const baseMapResponse = (app["~config"]?.adapter ?? defaultAdapter).response.map;
  function finalMap(response, set, request, sign) {
    if (!sign)
      return baseMapResponse(response, set, request, true);
    set["~sign"] = sign;
    let pending;
    try {
      pending = sign(set);
    } catch {}
    return pending ? pending.then(() => baseMapResponse(response, set, request, true), () => baseMapResponse(response, set, request, true)) : baseMapResponse(response, set, request, true);
  }
  const plainMap = (response, set, context, sign) => finalMap(response, set, context.request, sign);
  function mapWithHooks(mapResponseHooks, abort, response, set, context, sign) {
    context.responseValue = response;
    const request = context.request;
    const aborted = () => abort && armedAbort(context);
    const done = (value) => aborted() ? emptyResponse.clone() : finalMap(value, set, request, sign);
    const run = (i) => {
      for (;i < mapResponseHooks.length; i++) {
        if (aborted())
          return emptyResponse.clone();
        const result = mapResponseHooks[i](context);
        if (typeof result?.then === "function") {
          if (abort)
            context["~sig"] ??= request.signal;
          return Promise.resolve(result).then((resolved) => resolved === undefined ? run(i + 1) : done(resolved));
        }
        if (result !== undefined)
          return done(result);
      }
      return done(response);
    };
    return run(0);
  }
  const mapResponse = mapResponseHooks?.length ? mapWithHooks.bind(null, mapResponseHooks, false) : plainMap;
  const allowUnsafe = app["~config"]?.allowUnsafeValidationDetails;
  const handleError = createErrorHandler(errorHooks, mapResponse, allowUnsafe, !mapResponseHooks?.length);
  const handleRouteError = errorHooks || mapResponseHooks?.length ? createErrorHandler(undefined, plainMap, allowUnsafe) : handleError;
  const rootCookie = frozenRootOf(app)["~config"]?.cookie;
  let rootCookieConfig;
  if (rootCookie?.sign)
    try {
      rootCookieConfig = compileCookieConfig(undefined, rootCookie);
    } catch {
      rootCookieConfig = {
        ...compileCookieConfig(undefined, {
          ...rootCookie,
          secrets: "~"
        }),
        globalSecrets: undefined
      };
    }
  const rootSign = rootCookieConfig?.hasSign ? (set) => set.cookie && signCookieValues(set.cookie, rootCookieConfig, set) : undefined;
  const hasTrace = !!traceHandlers?.length;
  const traceProvider = hasTrace ? app["~resolvedCapability"]("trace") : undefined;
  const tracePhases = hasTrace ? traceProvider.unionTracePhases(traceHandlers) : null;
  const traceRequestPhase = hasTrace && (tracePhases === null || tracePhases.has("request"));
  const traceAfterResponsePhase = hasTrace && (tracePhases === null || tracePhases.has("afterResponse"));
  if ((traceRequestPhase || traceAfterResponsePhase) && typeof traceProvider.requestLane !== "function")
    throw new Error("[Elysia] the trace capability comes from an older elysia copy without request/afterResponse tracing: install a single elysia version");
  const tracerFactories = hasTrace ? traceHandlers.map((fn) => traceProvider.createTracer(fn)) : undefined;
  const traceAR = traceAfterResponsePhase ? traceProvider.afterResponseBracket(tracerFactories) : undefined;
  const afterResponse = (context, status, afterResponses = afterResponseHooks) => {
    if (context._arf)
      return;
    const queue = context["~afterResponse"];
    if (!afterResponses?.length && !traceAR && !queue?.length && !context["~dispose"])
      return;
    context._arf = true;
    if (status !== undefined)
      context.set.status = status;
    queueMicrotask(async () => {
      if (afterResponses?.length || queue?.length)
        materializeSetHeaders(context.set);
      const end = traceAR?.(context, afterResponses);
      if (afterResponses)
        for (let i = 0;i < afterResponses.length; i++)
          try {
            await afterResponses[i](context);
          } catch (e) {
            console.error(e);
          }
      const deferred = context["~afterResponse"];
      if (deferred) {
        const total = deferred.length;
        for (let i = 0;i < total; i++)
          try {
            await deferred[i](context);
          } catch (e) {
            console.error(e);
          }
      }
      await drainDisposables(context);
      end?.();
    });
  };
  const fail = (context, error, sign = rootSign) => finalizeError(context, handleError, afterResponse, error, sign);
  const routeAfterResponse = (context, status) => afterResponse(context, status, null);
  const failRoute = (context, error, sign) => finalizeError(context, handleRouteError, routeAfterResponse, error, sign);
  const routeHandlers = /* @__PURE__ */ new WeakMap;
  app["~finalizeError"] = (context, error, sign, wholeChain, route, result, step) => {
    if (wholeChain)
      return fail(context, error, sign);
    if (!route)
      return failRoute(context, error, sign);
    let handle = routeHandlers.get(route);
    if (!handle) {
      handle = createErrorHandler(route.error?.length ? route.error : undefined, route.mapResponse?.length ? mapWithHooks.bind(null, route.mapResponse, abortSignal) : plainMap, allowUnsafe);
      routeHandlers.set(route, handle);
    }
    return finalizeError(context, handle, route.runAfterResponse ? (context) => afterResponse(context, undefined, route.runAfterResponse) : routeAfterResponse, error, sign, result, step);
  };
  const onNotFound = (context) => {
    if (hasError)
      return fail(context, new NotFound);
    if (rootSign && context.set.cookie)
      return finalizeError(context, handleRouteError, afterResponse, new NotFound, rootSign);
    afterResponse(context, 404);
    return notFound(context);
  };
  const mapEarly = (rootSign && ((response, set, context) => {
    const checked = (r) => signFailed(set) ? fail(context, new InternalServerError) : r;
    const mapped = mapResponse(response, set, context, rootSign);
    return typeof mapped?.then === "function" ? Promise.resolve(mapped).then(checked) : checked(mapped);
  })) ?? mapResponse;
  const earlyErrorClasses = returnedErrorClasses({ error: errorHooks });
  const forwardEarly = earlyErrorClasses ? forwardErrorOf(earlyErrorClasses) : forwardError;
  if (traceRequestPhase)
    return traceProvider.requestLane({
      Context,
      onRequests: requestHooks,
      tracerFactories,
      abortSignal,
      armEager,
      armedAbort,
      extractPath,
      mapResponse: (response, set, context) => mapEarly(forwardEarly(response), set, context),
      forward: forwardEarly,
      afterResponse,
      fail,
      failRoute,
      route: (context, request) => findRoute(context, request, map, router, onNotFound, handleRouteError, routeAfterResponse, strictPath, hasWS, hasDynamicWS, app)
    });
  if (requestHooks) {
    const onRequests = requestHooks;
    const respond = (context, result) => {
      const response = mapEarly(result, context.set, context);
      if (typeof response?.then === "function")
        return Promise.resolve(response).then((response) => {
          afterResponse(context);
          return response;
        }, (error) => fail(context, error));
      afterResponse(context);
      return response;
    };
    const run = (context, request, i) => {
      let routed = false;
      try {
        for (;i < onRequests.length; i++) {
          const result = onRequests[i](context);
          if (typeof result?.then === "function")
            return resume(context, request, i, result);
          if (abortSignal && context["~sig"]?.aborted)
            return emptyResponse.clone();
          if (result !== undefined)
            return respond(context, forwardEarly(result));
        }
        routed = true;
        return findRoute(context, request, map, router, onNotFound, handleRouteError, routeAfterResponse, strictPath, hasWS, hasDynamicWS, app);
      } catch (error) {
        return (routed ? failRoute : fail)(context, error);
      }
    };
    const resume = (context, request, i, pending) => {
      if (abortSignal)
        context["~sig"] ??= request.signal;
      return Promise.resolve(pending).then((result) => {
        if (armedAbort(context))
          return emptyResponse.clone();
        if (result === undefined)
          return run(context, request, i + 1);
        try {
          return respond(context, forwardEarly(result));
        } catch (error) {
          return fail(context, error);
        }
      }, (error) => fail(context, error));
    };
    return (request, server) => {
      const context = new Context(request);
      materializeSetHeaders(context.set);
      if (armEager(request, context))
        return emptyResponse.clone();
      extractPath(request.url, context);
      context.server = server ?? null;
      return run(context, request, 0);
    };
  }
  return (request, server) => {
    const context = new Context(request);
    extractPath(request.url, context);
    context.server = server ?? null;
    try {
      return findRoute(context, request, map, router, onNotFound, handleRouteError, routeAfterResponse, strictPath, hasWS, hasDynamicWS, app);
    } catch (error) {
      return failRoute(context, error);
    }
  };
}
function applyHoc(app, fetch2) {
  const hoc = app["~ext"]?.hoc;
  if (!hoc?.length)
    return fetch2;
  let handler = fetch2;
  for (let i = hoc.length - 1;i >= 0; i--)
    handler = hoc[i](handler, app);
  return handler;
}

// node_modules/elysia/dist/schema-snapshot.mjs
var modelSnapshots = /* @__PURE__ */ new WeakMap;
var modelSources = /* @__PURE__ */ new WeakMap;
var modelPristine = /* @__PURE__ */ new WeakMap;
var modelNames = /* @__PURE__ */ new WeakMap;
var hookSnapshots = /* @__PURE__ */ new WeakMap;
var interned = /* @__PURE__ */ new Map;
var INTERN_LIMIT = 1024;
var produced = /* @__PURE__ */ new WeakSet;
var clonableProtos = /* @__PURE__ */ new WeakMap;
var immutableNodes = /* @__PURE__ */ new WeakMap;
var isEnumerable = Object.prototype.propertyIsEnumerable;
var schemaProtoMarkers = new Set([
  "~kind",
  "~standard",
  "~unsafe"
]);
var schemaSlots = [
  "body",
  "query",
  "params",
  "headers",
  "cookie"
];
var snapshotCalls = 0;
function isClonableProto(proto) {
  if (proto === null || proto === Object.prototype)
    return true;
  const memo = clonableProtos.get(proto);
  if (memo !== undefined)
    return memo;
  let clonable = true;
  for (const key of Object.getOwnPropertyNames(proto))
    if (!schemaProtoMarkers.has(key)) {
      clonable = false;
      break;
    }
  if (clonable && Object.getOwnPropertySymbols(proto).length)
    clonable = false;
  if (clonable)
    clonable = isClonableProto(Object.getPrototypeOf(proto));
  clonableProtos.set(proto, clonable);
  return clonable;
}
function isImmutableNode(value) {
  const memo = immutableNodes.get(value);
  if (memo !== undefined)
    return memo;
  if (!Object.isFrozen(value))
    return false;
  let immutable = true;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!("value" in descriptor) || descriptor.value !== null && typeof descriptor.value === "object") {
      immutable = false;
      break;
    }
  }
  immutableNodes.set(value, immutable);
  return immutable;
}
function copyMarker(marker, copies) {
  let out = copies.get(marker);
  if (!out)
    copies.set(marker, out = Array.isArray(marker) ? marker.map((refinement) => {
      const copy = { ...refinement };
      if (isPureRefinement(refinement))
        pureRefine({ "~refine": [copy] });
      return copy;
    }) : { ...marker });
  return out;
}
function deepCloneSchema(value, freeze, seen, copies, canShare = true) {
  if (value === null || typeof value !== "object")
    return value;
  const cached = seen?.get(value);
  if (cached)
    return cached;
  if (Array.isArray(value)) {
    const out = [];
    seen ??= /* @__PURE__ */ new Map;
    seen.set(value, out);
    for (let i = 0;i < value.length; i++)
      out[i] = deepCloneSchema(value[i], freeze, seen, copies);
    return freeze ? Object.freeze(out) : out;
  }
  const source = modelPristine.get(value);
  if (source) {
    seen ??= /* @__PURE__ */ new Map;
    const copy = deepCloneSchema(source, freeze, seen, copies, canShare);
    seen.set(value, copy);
    return copy;
  }
  if (canShare && isImmutableNode(value))
    return value;
  const proto = Object.getPrototypeOf(value);
  if (!isClonableProto(proto))
    return value;
  const out = Object.create(proto);
  seen ??= /* @__PURE__ */ new Map;
  seen.set(value, out);
  const keys = Object.getOwnPropertyNames(value);
  const allEnumerable = Object.keys(value).length === keys.length;
  for (let i = 0;i < keys.length; i++) {
    const key = keys[i];
    const property = value[key];
    if (!allEnumerable && !isEnumerable.call(value, key)) {
      Object.defineProperty(out, key, {
        value: key === "~cookieFrom" ? deepCloneSchema(property, freeze, seen, copies) : (key === "~refine" || key === "~codec") && property && typeof property === "object" ? copyMarker(property, copies) : property,
        enumerable: false,
        writable: true,
        configurable: true
      });
      continue;
    }
    const cloned = deepCloneSchema(property, freeze, seen, copies);
    if (key === "__proto__")
      assignOwn(out, { [key]: cloned });
    else
      out[key] = cloned;
  }
  const symbols = Object.getOwnPropertySymbols(value);
  for (let i = 0;i < symbols.length; i++) {
    const key = symbols[i];
    const property = value[key];
    if (isEnumerable.call(value, key))
      out[key] = deepCloneSchema(property, freeze, seen, copies);
    else
      Object.defineProperty(out, key, {
        value: property,
        enumerable: false,
        writable: true,
        configurable: true
      });
  }
  return freeze ? Object.freeze(out) : out;
}
var refIds = /* @__PURE__ */ new WeakMap;
var nextRefId = 0;
function refKey(value) {
  let id = refIds.get(value);
  if (id === undefined)
    refIds.set(value, id = ++nextRefId);
  return "r" + id + ";";
}
var byRefKey = (value, state) => value !== null && (typeof value === "object" || typeof value === "function") ? refKey(value) : fingerprint(value, undefined, state);
function fingerprint(value, seen, state, canShare = true) {
  if (value === null)
    return "z;";
  const type = typeof value;
  if (type !== "object")
    switch (type) {
      case "string":
        return "s" + value.length + ":" + value;
      case "number":
        return "n" + (Object.is(value, -0) ? "-0" : value) + ";";
      case "boolean":
        return value ? "T;" : "F;";
      case "function":
        return refKey(value);
      case "undefined":
        return "u;";
      case "bigint":
        return "g" + value + ";";
      default:
        state.bail = true;
        return "y;";
    }
  const backReference = seen?.get(value);
  if (backReference !== undefined)
    return "b" + backReference + ";";
  if (Array.isArray(value)) {
    seen ??= /* @__PURE__ */ new Map;
    seen.set(value, seen.size);
    let out = "[";
    for (let i = 0;i < value.length; i++)
      out += fingerprint(value[i], seen, state);
    return out + "];";
  }
  if (canShare && isImmutableNode(value))
    return refKey(value);
  const proto = Object.getPrototypeOf(value);
  if (!isClonableProto(proto))
    return refKey(value);
  seen ??= /* @__PURE__ */ new Map;
  seen.set(value, seen.size);
  let out = "{" + (proto === null ? "p;" : proto === Object.prototype ? "q;" : refKey(proto));
  const keys = Object.getOwnPropertyNames(value);
  const allEnumerable = Object.keys(value).length === keys.length;
  for (let i = 0;i < keys.length; i++) {
    const key = keys[i];
    const property = value[key];
    out += "k" + key.length + ":" + key;
    const hidden = !allEnumerable && !isEnumerable.call(value, key);
    out += hidden && key !== "~cookieFrom" ? "!" + byRefKey(property, state) : (hidden ? "~" : "=") + fingerprint(property, seen, state);
  }
  if (Object.getOwnPropertySymbols(value).length)
    state.bail = true;
  return out + "};";
}
function cloneOrWarn(object, freeze) {
  try {
    return deepCloneSchema(object, freeze, undefined, /* @__PURE__ */ new Map, false);
  } catch (error) {
    console.warn("[Elysia] schema snapshot failed; schema kept by reference:", error);
  }
}
function snapshotSchema(schema, name) {
  if (schema === null || typeof schema !== "object")
    return schema;
  const object = schema;
  if ("~standard" in object)
    return schema;
  snapshotCalls++;
  if (name !== undefined) {
    const pristine = modelPristine.get(object) ?? cloneOrWarn(object, false);
    if (pristine === undefined)
      return schema;
    const cloned = cloneOrWarn(pristine, false);
    if (cloned === undefined)
      return schema;
    modelSources.set(cloned, modelSources.get(object) ?? object);
    modelPristine.set(cloned, pristine);
    modelNames.set(cloned, name);
    produced.add(cloned);
    return cloned;
  }
  if (produced.has(object) && !Object.isFrozen(object))
    return schema;
  const existing = modelSnapshots.get(object);
  if (existing)
    return existing;
  const cloned = cloneOrWarn(object, false);
  if (cloned === undefined)
    return schema;
  modelSnapshots.set(object, cloned);
  produced.add(cloned);
  return cloned;
}
function internSchema(schema, intern, models) {
  if (schema === null || typeof schema !== "object")
    return schema;
  const object = schema;
  if ("~standard" in object)
    return schema;
  const source = modelSources.get(object);
  if (source) {
    if (models?.table[modelNames.get(object)] === object)
      return schema;
    const model = models && modelIndex(models).get(source);
    if (model)
      return model;
    return internSchema(modelPristine.get(object), intern, models);
  }
  if (produced.has(object))
    return schema;
  const model = models && modelIndex(models).get(object);
  if (model)
    return model;
  const existing = hookSnapshots.get(object);
  if (existing)
    return existing;
  let key;
  if (intern) {
    const state = { bail: false };
    try {
      key = fingerprint(object, undefined, state, false);
    } catch {}
    if (state.bail)
      key = undefined;
  }
  if (key !== undefined) {
    const shared = interned.get(key);
    if (shared !== undefined) {
      if (interned.size >= INTERN_LIMIT) {
        interned.delete(key);
        interned.set(key, shared);
      }
      hookSnapshots.set(object, shared);
      return shared;
    }
  }
  const cloned = cloneOrWarn(object, true);
  if (cloned === undefined)
    return schema;
  hookSnapshots.set(object, cloned);
  produced.add(cloned);
  if (key !== undefined) {
    if (interned.size >= INTERN_LIMIT)
      evictOldestHalf(interned);
    interned.set(key, cloned);
  }
  return cloned;
}
function modelIndex(models) {
  if (models.index)
    return models.index;
  const index = models.index = /* @__PURE__ */ new Map;
  for (const name in models.table) {
    const model = models.table[name];
    const source = modelSources.get(model);
    if (source && !index.has(source))
      index.set(source, model);
  }
  return index;
}
function snapshotSlots(target, intern, models) {
  for (const slot of schemaSlots)
    if (target[slot] != null)
      target[slot] = internSchema(target[slot], intern, models);
  const response = target.response;
  if (response != null)
    if (typeof response === "object" && !("~standard" in response) && isStatusMap(response)) {
      let next = {};
      const state = { bail: false };
      let key = "M";
      for (const status in response) {
        const schema = internSchema(response[status], intern, models);
        Object.defineProperty(next, status, {
          value: schema,
          enumerable: true
        });
        key += status.length + ":" + status + byRefKey(schema, state);
      }
      if (key === "M")
        target.response = next;
      else {
        if (intern && !state.bail) {
          const shared = interned.get(key);
          if (shared === undefined) {
            if (interned.size >= INTERN_LIMIT)
              evictOldestHalf(interned);
            interned.set(key, next);
          } else {
            if (interned.size >= INTERN_LIMIT) {
              interned.delete(key);
              interned.set(key, shared);
            }
            next = shared;
          }
        }
        target.response = Object.freeze(next);
      }
    } else
      target.response = internSchema(response, intern, models);
}
function isStatusMap(response) {
  if ("type" in response || "~kind" in response || "$ref" in response)
    return false;
  for (const key in response)
    if (!Number.isInteger(Number(key)))
      return false;
  return true;
}
var hasSlot = (target) => schemaSlots.some((slot) => target[slot] != null) || target.response != null;
function snapshotHookSchemas(hook, models) {
  if (!hook)
    return hook;
  const needsCopy = hasSlot(hook);
  const schemas = hook.schemas;
  if (!needsCopy && !(Array.isArray(schemas) && schemas.some((e) => e && hasSlot(e))))
    return hook;
  snapshotCalls++;
  const intern = !env.ELYSIA_AOT_BUILD;
  const scope = models && { table: models };
  const copy = Object.assign(Object.create(Object.getPrototypeOf(hook)), hook);
  snapshotSlots(copy, intern, scope);
  if (Array.isArray(schemas))
    copy.schemas = schemas.map((entry) => {
      if (!entry || typeof entry !== "object")
        return entry;
      const entryCopy = Object.assign(Object.create(Object.getPrototypeOf(entry)), entry);
      snapshotSlots(entryCopy, intern, scope);
      return entryCopy;
    });
  return copy;
}

// node_modules/memoirist/dist/index.mjs
function setInert(node, code, child) {
  const inert = node.inert;
  if (inert === null) {
    node.inert = [child];
    node.inertMin = code;
    return;
  }
  const min = node.inertMin;
  if (code < min) {
    const shift = min - code | 0;
    const rebased = new Array(inert.length + shift);
    for (let i = 0;i < inert.length; i++)
      if (inert[i] !== undefined)
        rebased[i + shift] = inert[i];
    rebased[0] = child;
    node.inert = rebased;
    node.inertMin = code;
    return;
  }
  inert[code - min] = child;
}
function getInert(node, code) {
  const index = code - node.inertMin | 0;
  return index >= 0 ? node.inert[index] : undefined;
}
function createNode(part, inert) {
  const node = {
    part,
    store: null,
    nullProto: false,
    paramStore: null,
    storeNames: null,
    inert: null,
    inertMin: 0,
    params: null,
    wildcardStore: null,
    wildcardStoreNames: null
  };
  if (inert)
    for (const child of inert)
      setInert(node, child.part.charCodeAt(0) | 0, child);
  return node;
}
function resetNode(node, part, inert) {
  node.part = part;
  node.store = null;
  node.nullProto = false;
  node.paramStore = null;
  node.storeNames = null;
  node.inert = null;
  node.inertMin = 0;
  for (const child of inert)
    setInert(node, child.part.charCodeAt(0) | 0, child);
  node.params = null;
  node.wildcardStore = null;
  node.wildcardStoreNames = null;
}
function cloneNode2(node, part) {
  return {
    ...node,
    part
  };
}
function createParamNode() {
  return {
    store: null,
    storeNames: null,
    nullProto: false,
    inert: null
  };
}
function composeOnParam(fns) {
  return function(value, key) {
    let current = value;
    let mutated = false;
    for (let i = 0;i < fns.length; i++) {
      const result = fns[i](current, key);
      if (result !== undefined) {
        current = result;
        mutated = true;
      }
    }
    return mutated ? current : undefined;
  };
}
function wildcardLeaf(node, value, onParam) {
  const names = node.wildcardStoreNames;
  if (names.length > 1) {
    matchedNames = names;
    matchedIndex = names.length - 2;
  }
  return {
    store: node.wildcardStore,
    params: seedParams("*", value, onParam, node.nullProto)
  };
}
var needsNullProto = (names) => names.indexOf("__proto__") !== -1;
function seedParams(name, value, onParam, nullProto) {
  const params = nullProto ? Object.create(null) : {};
  params[name] = onParam ? applyParam(value, name, onParam) : value;
  return params;
}
var applyParam = (value, name, onParam) => onParam(value, name) ?? value;
var matchedNames = [];
var matchedIndex = 0;
var optionalParamsRegex = /(\/:\w+\?)/g;
function splitPath(path) {
  const inertParts = [];
  const paramParts = [];
  let start = 0;
  let from = 0;
  for (;; ) {
    const colon = path.indexOf(":", from);
    if (colon === -1) {
      inertParts.push(path.slice(start));
      break;
    }
    let end = path.indexOf("/", colon + 2);
    if (end === -1)
      end = path.length;
    if (end - colon < 2) {
      from = colon + 1;
      continue;
    }
    const token = path.slice(colon, end);
    if (token.indexOf(`
`) !== -1) {
      from = colon + 1;
      continue;
    }
    inertParts.push(path.slice(start, colon));
    paramParts.push(token);
    start = end;
    from = end;
  }
  return [inertParts, paramParts];
}
var Memoirist = class {
  root = Object.create(null);
  onParam;
  loosePath = false;
  constructor(options) {
    if (options?.loosePath)
      this.loosePath = true;
    const onParam = options?.onParam;
    if (onParam)
      this.onParam = Array.isArray(onParam) ? onParam.length === 1 ? onParam[0] : composeOnParam(onParam) : onParam;
  }
  add(method, path, store) {
    if (!path)
      path = "/";
    else if (path[0] !== "/")
      path = `/${path}`;
    const isWildcard = path[path.length - 1] === "*";
    if (path.indexOf("?") !== -1 ? path.match(optionalParamsRegex) : null) {
      const segments = path.slice(1).split("/");
      const isOptional = (s) => s.length > 1 && s.charCodeAt(0) === 58 && s.charCodeAt(s.length - 1) === 63;
      let tailStart = segments.length;
      while (tailStart > 0 && isOptional(segments[tailStart - 1]))
        tailStart--;
      let midIdx = -1;
      for (let i = 0;i < tailStart; i++)
        if (isOptional(segments[i])) {
          midIdx = i;
          break;
        }
      if (midIdx !== -1) {
        const without = segments.slice();
        without.splice(midIdx, 1);
        this.add(method, "/" + without.join("/"), store);
        const kept = segments.slice();
        kept[midIdx] = kept[midIdx].slice(0, -1);
        this.add(method, "/" + kept.join("/"), store);
        return store;
      }
      const head = segments.slice(0, tailStart);
      const fullTail = segments.slice(tailStart).map((s) => s.slice(0, -1));
      for (let k = 0;k <= fullTail.length; k++) {
        const parts = head.concat(fullTail.slice(0, k));
        const newPath = parts.length === 0 ? "/" : "/" + parts.join("/");
        this.add(method, newPath, store);
      }
      return store;
    }
    if (isWildcard)
      path = path.slice(0, -1);
    const [inertParts, paramParts] = splitPath(path);
    if (inertParts[inertParts.length - 1] === "")
      inertParts.pop();
    let node;
    if (!this.root[method])
      node = this.root[method] = createNode("/");
    else
      node = this.root[method];
    let paramPartsIndex = 0;
    const paramNames = [];
    for (let i = 0;i < inertParts.length; ++i) {
      let part = inertParts[i];
      if (i > 0) {
        const param = paramParts[paramPartsIndex++].slice(1);
        paramNames.push(param);
        if (node.params === null)
          node.params = createParamNode();
        const params = node.params;
        if (params.inert === null) {
          node = params.inert = createNode(part);
          continue;
        }
        node = params.inert;
      }
      for (let j = 0;; ) {
        if (j === part.length) {
          if (j < node.part.length) {
            const childNode = cloneNode2(node, node.part.slice(j));
            resetNode(node, part, [childNode]);
          }
          break;
        }
        if (j === node.part.length) {
          const inert = node.inert === null ? undefined : getInert(node, part.charCodeAt(j) | 0);
          if (inert) {
            node = inert;
            part = part.slice(j);
            j = 0;
            continue;
          }
          const childNode = createNode(part.slice(j));
          setInert(node, part.charCodeAt(j) | 0, childNode);
          node = childNode;
          break;
        }
        if (part[j] !== node.part[j]) {
          const existingChild = cloneNode2(node, node.part.slice(j));
          const newChild = createNode(part.slice(j));
          resetNode(node, node.part.slice(0, j), [existingChild, newChild]);
          node = newChild;
          break;
        }
        ++j;
      }
    }
    if (paramPartsIndex < paramParts.length) {
      const name = paramParts[paramPartsIndex].slice(1);
      paramNames.push(name);
      if (node.params === null)
        node.params = createParamNode();
      node.params.store = store;
      node.params.storeNames = paramNames;
      node.params.nullProto = needsNullProto(paramNames);
      return node.params.store;
    }
    if (isWildcard) {
      paramNames.push("*");
      node.wildcardStore = store;
      node.wildcardStoreNames = paramNames;
      node.nullProto = needsNullProto(paramNames);
      return node.wildcardStore;
    }
    if (paramNames.length === 0)
      node.store = store;
    else {
      node.paramStore = store;
      node.storeNames = paramNames;
      node.nullProto = needsNullProto(paramNames);
    }
    return store;
  }
  find(method, url) {
    const root = this.root[method];
    if (!root)
      return null;
    const found = matchRoute(url, url.length, root, 0, this.onParam);
    if (found || !this.loosePath || url.length <= 1)
      return found;
    const loose = url.charCodeAt(url.length - 1) === 47 ? url.slice(0, -1) : url + "/";
    return matchRoute(loose, loose.length, root, 0, this.onParam);
  }
};
function matchRoute(url, urlLength, node, startIndex, onParam) {
  const part = node.part;
  const length = part.length;
  const endIndex = startIndex + length | 0;
  if (length > 1) {
    if (endIndex > urlLength)
      return null;
    if (length < 15) {
      for (let i = 1, j = startIndex + 1;i < length; ++i, ++j)
        if (part.charCodeAt(i) !== url.charCodeAt(j))
          return null;
    } else if (url.slice(startIndex, endIndex) !== part)
      return null;
  }
  if (endIndex === urlLength) {
    if (node.store !== null)
      return {
        store: node.store,
        params: {}
      };
    if (node.paramStore !== null) {
      const names = node.storeNames;
      matchedNames = names;
      matchedIndex = names.length - 1;
      return {
        store: node.paramStore,
        params: node.nullProto ? Object.create(null) : {}
      };
    }
    if (node.wildcardStore !== null)
      return wildcardLeaf(node, "", onParam);
    return null;
  }
  if (node.inert !== null) {
    const inert = getInert(node, url.charCodeAt(endIndex) | 0);
    if (inert !== undefined) {
      const route = matchRoute(url, urlLength, inert, endIndex, onParam);
      if (route !== null)
        return route;
    }
  }
  if (node.params !== null) {
    const { store, storeNames, inert } = node.params;
    const slashIndex = url.indexOf("/", endIndex) | 0;
    if (slashIndex !== endIndex) {
      if (slashIndex === -1 || slashIndex >= urlLength) {
        if (store !== null) {
          const names = storeNames;
          const last = names.length - 1;
          if (last > 0) {
            matchedNames = names;
            matchedIndex = last - 1;
          }
          return {
            store,
            params: seedParams(names[last], url.substring(endIndex, urlLength), onParam, node.params.nullProto)
          };
        }
      } else if (inert !== null) {
        const route = matchRoute(url, urlLength, inert, slashIndex, onParam);
        if (route !== null) {
          const name = matchedNames[matchedIndex--];
          const value = url.substring(endIndex, slashIndex);
          route.params[name] = onParam ? applyParam(value, name, onParam) : value;
          return route;
        }
      }
    }
  }
  if (node.wildcardStore !== null)
    return wildcardLeaf(node, url.substring(endIndex, urlLength), onParam);
  return null;
}

// node_modules/elysia/dist/base.mjs
var useNodesBuffer = [];
var chainKeys = /* @__PURE__ */ new WeakMap;
var keyCounters = /* @__PURE__ */ new WeakMap;
var requestOrigins = /* @__PURE__ */ new WeakMap;
var hocOriginOf = (o) => typeof o === "object" ? o.origin : o;
var emptyHistory = Object.freeze([]);
var mergeCookieConfig = (outer, inner) => outer || inner ? {
  ...outer,
  ...inner
} : undefined;
var routeCookieConfigs = /* @__PURE__ */ new WeakMap;
var mutationEpoch = 0;
var extCallbackIndexes = /* @__PURE__ */ new WeakMap;
var hasHook = (v) => v != null && (!Array.isArray(v) || v.length > 0);
var hollow = (added) => {
  for (const key in added)
    if (key !== "schema" && hasHook(added[key]))
      return false;
  return true;
};
var mergeExtCallbacks = (target, incoming) => {
  if (!target)
    return incoming.slice();
  let seen = extCallbackIndexes.get(target);
  if (!seen)
    extCallbackIndexes.set(target, seen = /* @__PURE__ */ new Set);
  for (let i = seen.size;i < target.length; i++)
    seen.add(target[i]);
  for (const fn of incoming)
    if (!seen.has(fn)) {
      target.push(fn);
      seen.add(fn);
    }
  return target;
};
var markStoredSingletons = (table, source) => {
  if (!table)
    return;
  for (const key in source)
    markSingletons(table[key]);
};
var sharedTables = [
  "decorator",
  "store",
  "headers",
  "models",
  "parser"
];
var canRegisterLoose = (path, isDynamic) => !isDynamic && (path.length === 0 || path.charCodeAt(path.length - 1) === 47);
var isSchemaValue = (value) => {
  if (value == null || typeof value === "string")
    return true;
  if (typeof value !== "object" && typeof value !== "function")
    return false;
  return isSingleSchema(value) || typeof value.Check === "function";
};
var toModel = (key, value) => {
  if ("~standard" in value)
    return value;
  value = snapshotSchema(value, key);
  value.$id ??= key;
  return value;
};
var assertScope = (scope) => {
  if (scope !== undefined && scope !== "local" && scope !== "plugin" && scope !== "global")
    throw new Error(`[Elysia] Invalid hook scope ${JSON.stringify(scope)}, expected 'local', 'plugin' or 'global' (1.x 'scoped' is 'plugin')`);
};
var warnedLegacyScope = false;
var legacyScope = ({ as }) => {
  if (!warnedLegacyScope) {
    warnedLegacyScope = true;
    console.warn("[Elysia] { as: scope } is deprecated, pass the scope as the first argument instead ('scoped' is now 'plugin')");
  }
  return as === "scoped" ? "plugin" : as;
};
var hasHookKeys = (value) => {
  for (const key in value)
    if (schemaProperties.has(key) || eventProperties.has(key) || key === "detail" || key === "tags")
      return true;
  return false;
};
var assertNoResolve = (hook, where, macro) => {
  const resolve = hook.resolve;
  if ((typeof resolve === "function" || Array.isArray(resolve)) && !(macro && ("resolve" in macro)))
    throw new Error(`[Elysia] ${where}: "resolve" was removed in 2.0, use "derive" instead`);
};
function assertSchemaShape(hook, where) {
  for (const key in hook) {
    if (!schemaProperties.has(key))
      continue;
    const value = hook[key];
    if (isSchemaValue(value))
      continue;
    if (key === "response" && isPlainObject(value)) {
      let isStatusMap = true;
      for (const status in value)
        if (status !== "default" && isNaN(+status) || !isSchemaValue(value[status])) {
          isStatusMap = false;
          break;
        }
      if (isStatusMap)
        continue;
    }
    throw new Error(`[Elysia] ${where}: "${key}" is not a schema \u2014 use t.Object({ ... })`);
  }
}
function expandPaths(path, needsEncode, registerLoose, explicit) {
  const variants = [path];
  if (needsEncode) {
    const encoded = encodeURI(path);
    if (encoded !== path)
      variants.push(encoded);
  }
  if (!registerLoose)
    return variants;
  const paths = [];
  for (let v = 0;v < variants.length; v++) {
    const p = variants[v];
    paths.push(p);
    const loose = getLoosePath(p);
    if (loose !== p && !explicit?.has(loose))
      paths.push(loose);
  }
  return paths;
}
var Elysia = class Elysia {
  #pending = 0;
  get history() {
    const generation = this["~generation"];
    if (this.#isCacheable && this.cachedGeneration === generation && this.cachedEpoch === mutationEpoch && this.cachedHistory !== undefined)
      return this.cachedHistory;
    if (this.declaredRoutes === undefined && this["~routeTable"]?.length)
      this.#materializeDeclaredRoutes();
    if (!this.declaredRoutes?.length)
      return emptyHistory;
    const history = new Array(this.declaredRoutes.length);
    for (let sequence = 0;sequence < this.declaredRoutes.length; sequence++) {
      const route = this.declaredRoutes[sequence];
      const source = this.routeSources?.[sequence];
      history[sequence] = Object.freeze({
        sequence,
        method: route[0],
        path: route[1],
        ...source === undefined ? {} : { source }
      });
    }
    Object.freeze(history);
    if (this.#isCacheable) {
      this.#cacheRoutes(generation);
      this.cachedHistory = history;
    }
    return history;
  }
  get ["~routes"]() {
    if (this.declaredRoutes === undefined && this["~routeTable"]?.length)
      this.#materializeDeclaredRoutes();
    if (!this.declaredRoutes?.length)
      return [];
    const routes = this.declaredRoutes;
    if (!this["~ext"]?.macro && !this["~scopeChildren"])
      return routes;
    return routes.map((r) => {
      const localHook = r[4];
      if (!localHook)
        return r;
      const resolved = resolveLocalHook(localMacroRoot(r[7] ?? r[3] ?? this, this), localHook, this);
      if (resolved === localHook)
        return r;
      return [
        r[0],
        r[1],
        r[2],
        r[3],
        resolved,
        r[5],
        r[6],
        r[7]
      ];
    });
  }
  ["~addRoute"](route, sourceIndex) {
    this.#registerRoute(route, undefined, sourceIndex === undefined ? undefined : routeCookieConfigs.get(this)?.[sourceIndex]);
    return this;
  }
  get ["~programId"]() {
    return this;
  }
  static #nextScopeChild;
  constructor(config) {
    const scopeChild = Elysia.#nextScopeChild;
    Elysia.#nextScopeChild = undefined;
    this["~config"] = config;
    this["~ext"] = undefined;
    this["~hookChain"] = undefined;
    this["~wsConfig"] = undefined;
    this.server = undefined;
    this["~router"] = undefined;
    this["~map"] = undefined;
    this["~routeTable"] = undefined;
    this["~hasWS"] = undefined;
    this["~hasDynamicWS"] = undefined;
    this["~hasTrace"] = undefined;
    this["~finalizeError"] = undefined;
    this["~aotFingerprint"] = undefined;
    this["~compilerSession"] = undefined;
    this["~generation"] = undefined;
    this["~scopeChild"] = scopeChild;
    this["~scopeChildren"] = undefined;
    if (config) {
      const { prefix, name, seed, adapter } = config;
      this["~Prefix"] = prefix ? prefix.charCodeAt(0) === 47 ? prefix : `/${prefix}` : undefined;
      if (name)
        this.hash = pluginHash(JSON.stringify(seed === undefined ? [name] : [name, seed], serializeMacroSeed));
      if (adapter?.setup)
        this.#useFn(adapter.setup);
    } else
      this["~Prefix"] = undefined;
  }
  get routes() {
    const generation = this["~generation"];
    if (this.#isCacheable && this.cachedGeneration === generation && this.cachedEpoch === mutationEpoch && this.cachedRoutes !== undefined)
      return this.cachedRoutes;
    const declared = this["~routes"];
    if (!declared.length)
      return [];
    const routes = declared.map(([method, path, handler, instance, hook, appHook, inheritedChain, macroScope], index) => {
      const merged = composeRouteHook(instance, hook, appHook, inheritedChain, this, macroScope);
      runIntrospect(merged);
      if (merged)
        attachSource(merged, this, declared[index], this.declaredRoutes?.[index]?.[4]);
      if (merged?.schemas?.length)
        for (const entry of merged.schemas) {
          if (!entry?.response)
            continue;
          merged.response = mergeResponse(merged.response, entry.response);
        }
      if (merged?.response)
        merged.response = isRecordNumber(merged.response) ? { ...merged.response } : { 200: merged.response };
      return {
        method,
        path,
        handler,
        hooks: merged
      };
    });
    if (this.#isCacheable && !isProduction()) {
      Object.freeze(routes);
      this.#cacheRoutes(generation);
      this.cachedRoutes = routes;
    }
    return routes;
  }
  decorate(typeOrNameOrDecorators, nameOrDecorators, value) {
    return this.#setField("decorator", arguments.length, typeOrNameOrDecorators, nameOrDecorators, value);
  }
  #setField(field, argCount, typeOrName, nameOrValue, value) {
    let as = "append";
    let name = "";
    switch (argCount) {
      case 1:
        value = typeOrName;
        break;
      case 2:
        if (typeOrName === "append" || typeOrName === "override")
          as = typeOrName;
        else
          name = typeOrName;
        value = nameOrValue;
        break;
      case 3:
        as = typeOrName;
        name = nameOrValue;
        break;
      default:
        return this;
    }
    this.#assertTableMutable(field === "store" ? "state" : "decorate");
    if (dangerousKeys.has(name))
      return this;
    const ext = this.#ext;
    let fresh = true;
    for (let app = this;fresh && app; app = app.scopeParent)
      fresh = !app["~ext"]?.[field];
    const target = this.#table(field);
    switch (typeof value) {
      case "object":
        if (!value)
          return this;
        if (name) {
          const existing = target[name];
          if (existing && typeof existing === "object" && !Array.isArray(existing) && !Array.isArray(value))
            target[name] = mergeDeep(target[name], value, undefined, as === "override");
          else
            target[name] = value;
          markSingletons(target[name]);
          return this;
        }
        if (fresh) {
          Object.assign(target, value);
          for (const key of dangerousKeys)
            delete target[key];
        } else
          ext[field] = mergeDeep(target, value, undefined, as === "override");
        markStoredSingletons(ext[field], value);
        return this;
      case "function":
        if (name) {
          if (as === "override" || !(name in target)) {
            target[name] = value;
            markSingletons(value);
          }
        } else {
          const table = value(target);
          if (table && typeof table === "object")
            for (const key of dangerousKeys)
              delete table[key];
          ext[field] = table;
          markStoredSingletons(ext[field], ext[field]);
        }
        return this;
      default:
        if (as === "override" || !(name in target))
          target[name] = value;
        return this;
    }
  }
  state(typeOrNameOrStore, nameOrStore, value) {
    return this.#setField("store", arguments.length, typeOrNameOrStore, nameOrStore, value);
  }
  headers(headers) {
    this.#assertTableMutable("headers");
    Object.assign(this.#table("headers"), headers);
    return this;
  }
  #on(type, fn, scope = this["~config"]?.as) {
    this.#assertMutable(type);
    if (scope && typeof scope === "object")
      scope = legacyScope(scope) ?? this["~config"]?.as;
    assertScope(scope);
    const added = nullObject();
    added[type] = fn;
    hookOrigin.set(added, true);
    if (type === "trace")
      this["~hasTrace"] = true;
    this.#pushChainNode(added, scope);
    return this;
  }
  #pushChainNode(added, scope, registration, origin, owner, key, dup) {
    const parent = this["~hookChain"];
    const refs = parent !== undefined && parent.refs || Elysia.#hookHasString(added);
    if (!registration && (scope === "plugin" || scope === "global") && !hollow(added))
      key = this.#nameRegistration();
    if (parent?.dup)
      dup = true;
    const node = registration ? {
      added,
      parent,
      refs,
      scope,
      propagated: true,
      owner,
      origin,
      registration,
      key
    } : {
      added,
      parent,
      refs,
      scope,
      owner: this["~scopeChild"] ? this : undefined,
      origin: this.hash,
      key
    };
    if (dup || !registration && key !== undefined && this.#holdKey(key, node))
      node.dup = true;
    this["~hookChain"] = node;
  }
  #holdKey(key, registration) {
    let keys = chainKeys.get(this);
    if (!keys)
      chainKeys.set(this, keys = /* @__PURE__ */ new Map);
    if (keys.has(key))
      return true;
    keys.set(key, registration);
  }
  #nameRegistration() {
    if (this.hash === undefined)
      return;
    let counter = keyCounters.get(this);
    if (!counter)
      keyCounters.set(this, counter = {
        p: this.hash.toString(36) + ":",
        n: 0
      });
    return [counter.p, counter.n++].join("");
  }
  #onBranch(type, scopeOrFn, fn) {
    return fn ? this.#on(type, fn, scopeOrFn) : this.#on(type, scopeOrFn);
  }
  onRequest(fn) {
    return this.#on("request", fn, "global");
  }
  onParse(scopeOrFnOrName, fn) {
    if (fn === undefined && typeof scopeOrFnOrName === "string") {
      const named = this["~ext"]?.parser?.[scopeOrFnOrName];
      if (named)
        return this.#onBranch("parse", named);
    }
    return this.#onBranch("parse", scopeOrFnOrName, fn);
  }
  parser(name, fn) {
    this.#assertTableMutable("parser");
    const parsers = this.#table("parser");
    parsers[name] = fn;
    return this;
  }
  onStart(handler) {
    this.#assertMutable("onStart");
    (this.#ext.setup ??= []).push(...[].concat(handler));
    return this;
  }
  onTransform(scopeOrFn, fn) {
    return this.#onBranch("transform", scopeOrFn, fn);
  }
  onBeforeHandle(scopeOrFn, fn) {
    return this.#onBranch("beforeHandle", scopeOrFn, fn);
  }
  derive(scopeOrFn, fn) {
    return this.#derive(scopeOrFn, fn);
  }
  #derive(scopeOrFn, fn, map) {
    this.#onBranch("beforeHandle", scopeOrFn, fn);
    const d = fn ?? scopeOrFn;
    const entries = this["~hookChain"].added["~deriveEntries"] ??= [];
    if (Array.isArray(d))
      for (const f of d)
        entries.push(map ? map(f) : f);
    else
      entries.push(map ? map(d) : d);
    return this;
  }
  mapDerive(scopeOrFn, fn) {
    return this.#derive(scopeOrFn, fn, mapDeriveEntry);
  }
  onAfterHandle(scopeOrFn, fn) {
    return this.#onBranch("afterHandle", scopeOrFn, fn);
  }
  mapResponse(scopeOrFn, fn) {
    return this.#onBranch("mapResponse", scopeOrFn, fn);
  }
  onAfterResponse(scopeOrFn, fn) {
    return this.#onBranch("afterResponse", scopeOrFn, fn);
  }
  onError(scopeOrFnOrError, fnOrError, fn) {
    this.#assertMutable("onError");
    switch (arguments.length) {
      case 1:
        if (scopeOrFnOrError && typeof scopeOrFnOrError === "object" && !Array.isArray(scopeOrFnOrError))
          throw new Error("[Elysia] .onError({ CODE: Class }) was removed in 2.0 \u2014 use .onError(Class, handler)");
        return this.#onBranch("error", scopeOrFnOrError);
      case 2:
        if (typeof scopeOrFnOrError === "function" && scopeOrFnOrError.prototype instanceof Object)
          return this.#onErrorClass(scopeOrFnOrError, fnOrError);
        return this.#onBranch("error", scopeOrFnOrError, fnOrError);
      case 3:
        return this.#onErrorClass(fnOrError, fn, scopeOrFnOrError);
    }
    return this;
  }
  #onErrorClass(ErrorClass, fn, scope) {
    const run = typeof fn === "function" ? fn : () => fn;
    return this.#on("error", createErrorEventHandler(run, ErrorClass), scope);
  }
  trace(scopeOrFn, fn) {
    return this.#onBranch("trace", scopeOrFn, fn);
  }
  as(target) {
    this.#assertMutable("as");
    if (target !== "plugin" && target !== "global")
      throw new Error(`[Elysia] Invalid .as() scope ${JSON.stringify(target)}, expected 'plugin' or 'global' (1.x 'scoped' is 'plugin')`);
    this.#as(this["~hookChain"], target);
    return this;
  }
  #as(node, scope) {
    const tail = node;
    let collided = false;
    while (node) {
      node = node;
      if (node.scope !== "global" && (node.scope !== scope || node.propagated)) {
        node.scope = scope;
        node.propagated = false;
        if (node.key === undefined && !hollow(node.added)) {
          node.key = this.#nameRegistration();
          if (node.key !== undefined && this.#holdKey(node.key, node.registration ?? node))
            collided = true;
        }
        invalidateMacroEpoch();
      }
      node = node.parent;
    }
    if (collided)
      for (let n = tail;n; n = n.parent)
        n.dup = true;
  }
  guard() {
    const maybeHook = typeof arguments[0] === "string" ? arguments[1] : arguments[0];
    if (maybeHook && typeof maybeHook === "object" && "as" in maybeHook && maybeHook.as !== undefined)
      throw new Error(`[elysia] guard({ as: '${maybeHook.as}' }) was removed in 2.0, use guard('${maybeHook.as === "scoped" ? "plugin" : maybeHook.as}', { ... })`);
    if (arguments.length === 1)
      return this.#guard("local", arguments[0]);
    if (arguments.length === 2) {
      if (typeof arguments[1] === "function")
        return this.group("", arguments[0], arguments[1]);
      return this.#guard(arguments[0], arguments[1]);
    }
    throw new Error("[Elysia] use guard(hook), guard(hook, callback) or guard(scope, hook)");
  }
  #guard(scope, hook) {
    assertScope(scope);
    if (hook) {
      assertSchemaShape(hook, ".guard()");
      assertNoResolve(hook, ".guard()", this["~ext"]?.macro);
    }
    hook = snapshotHookSchemas(hook, this.models);
    hookToGuard(hook);
    this.#pushHook(hook, scope);
    return this;
  }
  group() {
    this.#assertTableMutable("group");
    const prefix = arguments[0];
    const schemaOrRun = arguments[1];
    const run = arguments[2];
    const isSchema = typeof schemaOrRun === "object";
    const callback = isSchema ? run : schemaOrRun;
    const config = this["~config"] || prefix ? {
      ...this["~config"],
      name: undefined,
      seed: undefined,
      as: undefined,
      prefix
    } : undefined;
    Elysia.#nextScopeChild = true;
    const child = new Elysia(config);
    child.scopeParent = this;
    (this["~scopeChildren"] ??= []).push(child);
    const src = this["~ext"];
    if (src) {
      const ext = child["~ext"] ??= nullObject();
      for (const field of sharedTables)
        if (src[field])
          ext[field] = src[field];
      if (src.macro)
        ext.macro = Object.create(src.macro);
    }
    if (isSchema)
      child.guard({ ...schemaOrRun });
    callback(child);
    if (child.pending)
      return this.#useAsync(child.modules.then(() => child));
    this.#use(child);
    return this;
  }
  get #ext() {
    return this["~ext"] ??= nullObject();
  }
  #table(field) {
    return this.#ext[field] ??= this.scopeParent ? this.scopeParent.#table(field) : nullObject();
  }
  ["~resolvedCapability"](kind) {
    if (kind === "ws") {
      const ws = this["~ext"]?.capability?.ws;
      const provider = ws?.provider;
      if (this["~hasWS"] && !provider)
        throw new Error(wsCapabilityRequired);
      if (!provider)
        return;
      return {
        provider,
        options: this["~hasWS"] && ws.options?.length ? provider.resolveOptions(ws.options) : undefined
      };
    }
    const provider = this["~ext"]?.capability?.trace?.provider;
    if (this["~hasTrace"] && !provider)
      throw new Error(traceCapabilityRequired);
    return provider;
  }
  #ensureMacroTable() {
    const ext = this.#ext;
    if (ext.macro)
      return ext.macro;
    const parent = this["~scopeChild"] ? this.scopeParent : undefined;
    ext.macro = parent ? Object.create(parent.#ensureMacroTable()) : nullObject();
    return ext.macro;
  }
  #pushHook(_hook, scope) {
    this.#assertMutable("guard");
    let hook = _hook;
    if (hook.derive) {
      const { derive, ...rest } = hook;
      const extras = [].concat(derive);
      hook = Object.assign(nullObject(), rest);
      if (extras.length) {
        hook.beforeHandle = extras.concat(hook.beforeHandle || []);
        (hook["~deriveEntries"] ??= []).push(...extras);
      }
    }
    hookOrigin.set(hook, _hook);
    if (hook.trace)
      this["~hasTrace"] = true;
    this.#pushChainNode(hook, scope);
    return this;
  }
  macro(macro, definition) {
    this.#assertMutable("macro");
    if (definition != null || typeof macro === "function" || typeof macro === "string")
      throw new Error("[Elysia] use .macro({ name: definition })");
    const m = this.#ensureMacroTable();
    const baseline = this.macroBaseline;
    for (const key in macro) {
      if (typeof macro[key] === "object") {
        if (macro[key]) {
          assertSchemaShape(macro[key], `.macro(${key})`);
          assertNoResolve(macro[key], `.macro(${key})`, "resolve" in macro ? macro : m);
        }
        macro[key] = hookToGuard(macro[key]);
      }
      if (this.hash !== undefined && !macroOrigin.has(macro[key]))
        macroOrigin.set(macro[key], this.hash);
      if (baseline?.has(key) && key in m && m[key] !== macro[key])
        throw new Error(`[Elysia] Macro "${key}" can be only define once`);
    }
    Object.assign(m, macro);
    invalidateMacroEpoch();
    return this;
  }
  "~applyMacro"(input, toApply = input, iteration = 0, seen = /* @__PURE__ */ new Map, insertions = /* @__PURE__ */ new Map, path = topPath, installs = []) {
    if (iteration >= 16)
      return input;
    const macro = this["~ext"]?.macro;
    if (!macro)
      return input;
    const record = (fn, role, keys, seeds) => {
      if (typeof fn !== "function")
        return;
      let source = macroSource.get(input);
      if (!source)
        macroSource.set(input, source = []);
      source.push(fn, role, keys);
      for (const [installed, depth] of seeds)
        installed.push(fn, role, keys.slice(depth));
    };
    for (const [key, value] of Object.entries(toApply)) {
      if (key in macro === false)
        continue;
      const keys = pathOf(path, key);
      const isFunction = typeof macro[key] === "function";
      const hook = isFunction ? macro[key](value) : macro[key];
      if (!hook || !isFunction && value === false) {
        delete input[key];
        continue;
      }
      let seed;
      if (isFunction) {
        const seedSource = hook.seed ?? value;
        const seedType = typeof seedSource;
        let seedKey;
        if (seedSource === null || seedType !== "object")
          seedKey = `${key}\x00${seedType}\x00${serializeMacroSeed("", seedSource)}`;
        else
          seedKey = key + "\x00object\x00" + JSON.stringify(seedSource, serializeMacroSeed);
        seed = seedKey;
      } else
        seed = hook;
      const installed = seen.get(seed);
      if (installed) {
        const repeated = installed.slice();
        for (let i = 0;i < repeated.length; i += 3) {
          let full = keys;
          for (const below of repeated[i + 2])
            full = pathOf(full, below);
          record(repeated[i], repeated[i + 1], full, installs);
        }
        continue;
      }
      if (isFunction) {
        assertNoResolve(hook, `.macro(${key})`, macro);
        hookToGuard(hook);
      }
      const own = [];
      seen.set(seed, own);
      const nested = [...installs, [own, keys.length]];
      for (const k in hook) {
        const v = hook[k];
        if (k === "seed" || k === "meta" || k === "$type")
          continue;
        if (k === "introspect") {
          if (v)
            (input["~introspect"] ??= []).push(v);
          delete input[key];
          continue;
        }
        if (k === "detail") {
          const base = clonePlainDeep(input.detail) ?? nullObject();
          guardNonPlainLeaves(base, v);
          input.detail = mergeDeep(base, v, undefined, undefined, true);
          delete input[key];
          continue;
        }
        if (k in macro) {
          this["~applyMacro"](input, { [k]: v }, iteration + 1, seen, insertions, keys, nested);
          delete input[key];
          continue;
        }
        if (k === "schema" || schemaProperties.has(k)) {
          if (k === "schema" || v != null)
            coalesceSchemas(input.schemas ||= [], k === "schema" ? Array.isArray(v) ? v : [v] : [{ [k]: v }]);
          delete input[key];
          continue;
        }
        if (eventProperties.has(k) || k === "derive") {
          const incoming = Array.isArray(v) ? v : [v];
          const existing = k in input ? Array.isArray(input[k]) ? input[k] : [input[k]] : [];
          const at = insertions.get(k) ?? 0;
          input[k] = existing.toSpliced(at, 0, ...incoming);
          insertions.set(k, at + incoming.length);
        } else if (k in input) {
          if (Array.isArray(input[k])) {
            for (const item of Array.isArray(v) ? v : [v])
              if (!input[k].includes(item))
                input[k].unshift(item);
          } else if (input[k] !== v)
            input[k] = [v, input[k]];
        } else
          input[k] = Array.isArray(v) ? v.slice() : v;
        for (const fn of [v].flat())
          record(fn, k, keys, nested);
        delete input[key];
      }
    }
    return input;
  }
  use(app) {
    if (!app)
      return this;
    this.#assertTableMutable("use");
    if (typeof app === "function")
      return this.#useFn(app);
    if (typeof app.then === "function")
      return this.#useAsync(app);
    if (Array.isArray(app)) {
      for (const plugin of app)
        this.use(plugin);
      return this;
    }
    if (typeof app === "object" && app.default && !("~config" in app))
      return this.use(app.default);
    if (app === this)
      return this;
    if (app.pending)
      return this.#useAsync(app.modules.then(() => app));
    this.#use(app);
    return this;
  }
  has(plugin) {
    return this.childrenHash?.has(plugin.hash) ?? false;
  }
  #macroEntries() {
    return new Map(Object.entries(this["~ext"]?.macro ?? nullObject()));
  }
  #useFn(app) {
    const prevBaseline = this.macroBaseline;
    const baseline = /* @__PURE__ */ new Set;
    const existingMacro = this["~ext"]?.macro;
    if (existingMacro)
      for (const k in existingMacro)
        baseline.add(k);
    this.macroBaseline = baseline;
    let wantSnapshot = false;
    let settled = false;
    let beforeMacro;
    queueMicrotask(() => {
      if (wantSnapshot && !settled) {
        beforeMacro = this.#macroEntries();
        (this.macroSnapshots ??= /* @__PURE__ */ new Set).add(beforeMacro);
      }
    });
    const result = app(this);
    this.macroBaseline = prevBaseline;
    if (result && typeof result.then === "function") {
      wantSnapshot = true;
      return this.#useAsync(Promise.resolve(result).then((value) => {
        settled = true;
        if (!beforeMacro)
          return value;
        this.macroSnapshots?.delete(beforeMacro);
        const after = this["~ext"]?.macro;
        if (after) {
          for (const [k, def] of Object.entries(after))
            if (beforeMacro.get(k) !== def)
              throw new Error(`Macro ${k} can only run in sync plugin`);
        }
        return value;
      }, (err) => {
        settled = true;
        if (beforeMacro)
          this.macroSnapshots?.delete(beforeMacro);
        throw err;
      }));
    }
    if (!result || result === this)
      return this;
    return this.use(result);
  }
  #use(app) {
    let addedByThisCall;
    let below = false;
    const name = app["~config"]?.name;
    if (name) {
      const hash = app.hash;
      const installed = this.childrenHash?.get(hash);
      if (installed)
        return;
      if (installed === false)
        below = true;
      else {
        (this.childrenHash ??= /* @__PURE__ */ new Map).set(hash, true);
        (addedByThisCall ??= /* @__PURE__ */ new Set).add(hash);
      }
    }
    if (app.childrenHash && !app["~scopeChild"]) {
      const childrenHash = this.childrenHash ??= /* @__PURE__ */ new Map;
      for (const h of app.childrenHash.keys()) {
        if (childrenHash.has(h))
          continue;
        childrenHash.set(h, false);
        (addedByThisCall ??= /* @__PURE__ */ new Set).add(h);
      }
    }
    if (app["~ext"])
      this.#assertMacroUnique(app, addedByThisCall);
    if (below)
      this.childrenHash.set(app.hash, true);
    if (app["~hasTrace"])
      this["~hasTrace"] = true;
    if (!below) {
      if (app.declaredRoutes === undefined && app["~routeTable"]?.length)
        app.#materializeDeclaredRoutes();
      if (app.declaredRoutes?.length) {
        if (app["~hasWS"])
          this["~hasWS"] = true;
        this.#emitChildRoutes(app, this["~hookChain"], name);
      }
      if (app["~scopeChildren"]) {
        const children = this["~scopeChildren"] ??= [];
        for (const child of app["~scopeChildren"])
          children.push(child);
      }
    }
    const hookChain = app["~hookChain"];
    if (app["~ext"])
      this.#absorbExt(app, addedByThisCall, below);
    if (hookChain)
      this.#propagateHooks(app, hookChain);
  }
  #assertMacroUnique(app, addedByThisCall) {
    const incomingMacro = app["~ext"]?.macro;
    const existingMacro = this["~ext"]?.macro;
    if (incomingMacro && existingMacro && !app["~scopeChild"])
      for (const macroName in incomingMacro) {
        if (!(macroName in existingMacro))
          continue;
        const existing = existingMacro[macroName];
        const incoming = incomingMacro[macroName];
        if (existing === incoming)
          continue;
        const origin = macroOrigin.get(existing);
        if (origin !== undefined && origin === macroOrigin.get(incoming))
          continue;
        if (addedByThisCall)
          for (const h of addedByThisCall)
            this.childrenHash.delete(h);
        throw new Error(`[Elysia] Macro "${macroName}" can be only define once`);
      }
  }
  #absorbExt(app, addedByThisCall, append) {
    const source = app["~ext"];
    const { decorator, store, macro, hoc, setup, cleanup, capability } = source;
    const ext = this["~ext"] ??= nullObject();
    if (app.scopeParent === this) {
      for (const field of sharedTables)
        if (source[field])
          ext[field] ??= source[field];
    }
    if (decorator && decorator !== ext.decorator) {
      if (ext.decorator)
        mergeDeep(ext.decorator, decorator, undefined, !append, false, undefined, { map: undefined });
      else
        ext.decorator = clonePlainDecorators(decorator);
      markStoredSingletons(ext.decorator, decorator);
    }
    if (store && store !== ext.store)
      if (ext.store)
        mergeDeep(ext.store, store, undefined, !append);
      else
        ext.store = Object.assign(nullObject(), store);
    if (ext.store)
      for (const key of dangerousKeys)
        delete ext.store[key];
    for (const field of [
      "headers",
      "models",
      "parser"
    ]) {
      const table = source[field];
      const target = ext[field];
      if (table && table !== target)
        if (target && append) {
          for (const key in table)
            if (!(key in target))
              target[key] = table[key];
        } else
          ext[field] = Object.assign(target ?? nullObject(), table);
    }
    if (macro) {
      const fill = app["~scopeChild"] || append;
      const incoming = fill && !append ? app.pluginMacros : new Map(Object.entries(macro));
      let changed = !fill;
      if (changed || incoming?.size) {
        const target = this.#ensureMacroTable();
        for (const [name, def] of incoming)
          if (!fill || !(name in target)) {
            target[name] = def;
            changed = true;
            if (this["~scopeChild"])
              (this.pluginMacros ??= /* @__PURE__ */ new Map).set(name, def);
          }
      }
      if (changed)
        invalidateMacroEpoch();
    }
    if (hoc) {
      const childrenHash = this.childrenHash;
      const target = ext.hoc ??= [];
      const origins = ext.hocOrigin ??= [];
      for (let i = 0;i < hoc.length; i++) {
        const fn = hoc[i];
        const registration = source.hocOrigin?.[i] ?? app.hash;
        const origin = typeof registration === "object" ? registration.origin ??= app.hash : registration;
        if (origin !== undefined && childrenHash?.has(origin) && !addedByThisCall?.has(origin))
          continue;
        if (target.some((f, j) => f === fn && hocOriginOf(origins[j]) === origin))
          continue;
        origins.push(registration);
        target.push(fn);
      }
    }
    if (setup)
      ext.setup = mergeExtCallbacks(ext.setup, setup);
    if (cleanup)
      ext.cleanup = mergeExtCallbacks(ext.cleanup, cleanup);
    if (capability) {
      const target = ext.capability ??= nullObject();
      if (capability.trace)
        target.trace ??= { provider: capability.trace.provider };
      if (capability.ws) {
        const incomingOptions = capability.ws.options;
        const existing = target.ws ??= {
          provider: capability.ws.provider,
          options: undefined
        };
        if (incomingOptions?.length) {
          const options = existing.options ??= [];
          const seen = new Set(options.map((e) => e.origin));
          for (const entry of incomingOptions)
            if (!seen.has(entry.origin)) {
              seen.add(entry.origin);
              options.push({
                depth: entry.depth + 1,
                value: entry.value,
                origin: entry.origin
              });
            }
        }
      }
    }
  }
  #propagateHooks(app, hookChain) {
    const nodes = useNodesBuffer;
    nodes.length = 0;
    let current = hookChain;
    while (current) {
      nodes.push(current);
      current = current.parent;
    }
    const scopeChild = app["~scopeChild"];
    const requests = requestOrigins.get(this);
    let installing;
    let keys = chainKeys.get(this);
    let admitted;
    let admittedMore;
    for (let i = nodes.length - 1;i >= 0; i--) {
      const node = nodes[i];
      const scope = node.scope;
      if (scope === "plugin" ? node.propagated : scope !== "global")
        continue;
      let source = node.added;
      if (scopeChild) {
        const request = source.request;
        if (!request)
          continue;
        source = nullObject();
        source.request = request;
      }
      if ((node.key === undefined || scopeChild) && hollow(source))
        continue;
      const origin = node.origin ?? app.hash;
      let added = source;
      const registration = node.registration ?? node;
      let key = node.key;
      let dup;
      const held = key === undefined ? undefined : keys?.get(key);
      if (held)
        if (scopeChild || held !== registration || origin !== admitted && !admittedMore?.has(origin)) {
          const schemas = source.schemas;
          if (!schemas)
            continue;
          added = nullObject();
          added.schemas = schemas;
          key = undefined;
        } else
          dup = true;
      else if (key !== undefined && origin !== admitted)
        if (admitted === undefined)
          admitted = origin;
        else
          (admittedMore ??= /* @__PURE__ */ new Set).add(origin);
      let dropRequest = false;
      if (origin !== undefined && hasHook(added.request))
        if (requests?.has(origin) && !installing?.has(origin))
          dropRequest = true;
        else
          (installing ??= /* @__PURE__ */ new Set).add(origin);
      if ("schema" in added || dropRequest) {
        if (added === source)
          added = Object.assign(nullObject(), source);
        delete added.schema;
        if (dropRequest)
          delete added.request;
      }
      if (added !== source && hollow(added))
        continue;
      if (key === undefined && !held)
        key = this.#nameRegistration();
      if (key !== undefined && !dup && !scopeChild) {
        if (!keys)
          chainKeys.set(this, keys = /* @__PURE__ */ new Map);
        keys.set(key, registration);
      }
      this.#pushChainNode(added, scope, registration, origin, scopeChild ? app : undefined, key, dup);
    }
    if (installing)
      if (requests)
        for (const origin of installing)
          requests.add(origin);
      else
        requestOrigins.set(this, installing);
    nodes.length = 0;
  }
  #emitChildRoutes(app, preChain, name) {
    const declared = app.declaredRoutes;
    const limit = declared.length;
    const callback = app["~scopeChild"] ? app["~hookChain"] : undefined;
    let lastChildChain;
    let lastCombined;
    let lastInner = null;
    let lastCovered;
    for (let i = 0;i < limit; i++) {
      const route = declared[i];
      const childChain = route[6];
      const cookieConfig = mergeCookieConfig(app["~config"]?.cookie, routeCookieConfigs.get(app)?.[i]);
      let inheritedChain;
      if (childChain === undefined)
        inheritedChain = preChain;
      else if (preChain === undefined)
        inheritedChain = childChain;
      else if (childChain === lastChildChain)
        inheritedChain = lastCombined;
      else {
        lastChildChain = childChain;
        inheritedChain = lastCombined = {
          combine: childChain,
          over: preChain,
          refs: childChain.refs || preChain.refs
        };
      }
      if (callback) {
        if (inheritedChain !== lastInner) {
          lastInner = inheritedChain;
          lastCovered = {
            combine: inheritedChain,
            over: undefined,
            callback,
            inner: childChain,
            refs: !!(inheritedChain?.refs || callback.refs)
          };
        }
        inheritedChain = lastCovered;
      }
      const prefix = this["~Prefix"];
      const macroScope = route[7] ?? (this["~scopeChild"] && route[3]?.["~scopeChild"] !== true ? this : undefined);
      this.#registerRoute(inheritedChain === route[6] && !prefix && macroScope === route[7] ? route : [
        route[0],
        prefix ? joinPath(prefix, route[1]) : route[1],
        route[2],
        route[3],
        route[4],
        route[5],
        inheritedChain,
        macroScope
      ], name, cookieConfig);
    }
  }
  get modules() {
    const ready = this.ready;
    if (!ready) {
      if (this._error !== undefined)
        return Promise.reject(this._error.error);
      return Promise.resolve();
    }
    return ready.then(() => {
      if (this._error !== undefined)
        throw this._error.error;
      if (this.ready && this.ready !== ready)
        return this.modules;
    });
  }
  get pending() {
    return this.#pending > 0;
  }
  #useAsync(promise) {
    this.#pending++;
    const next = (this.ready ?? Promise.resolve()).then(() => promise).then((value) => {
      const plugin = value;
      const snapshots = this.macroSnapshots;
      let before;
      if (snapshots?.size)
        before = this.#macroEntries();
      if (plugin)
        try {
          this.use(plugin);
        } catch (err) {
          this._error ??= { error: err };
          console.error(err);
        }
      if (before) {
        const after = this["~ext"]?.macro;
        if (after) {
          for (const [k, def] of Object.entries(after))
            if (before.get(k) !== def) {
              for (const snap of snapshots)
                if (snap.has(k) === before.has(k) && snap.get(k) === before.get(k))
                  snap.set(k, def);
            }
        }
      }
    }).finally(() => {
      this.#pending--;
    }).then(() => {}, (err) => {
      this._error ??= { error: err };
      console.error(err);
    }).finally(() => {
      if (this.#pending > 0)
        return;
      if (this.ready !== next)
        return;
      this.ready = undefined;
      this.compiled = undefined;
      this.fetchFn = undefined;
      this.#routerBuilt = false;
      clearContextCache(this);
      if (this["~map"])
        try {
          this.#buildRouter(false);
        } catch (error) {
          this._error ??= { error };
        }
    });
    this.ready = next;
    return this;
  }
  #add(method, path, hookOrFn, fn, hasHook = fn !== undefined) {
    if (this["~Prefix"])
      path = joinPath(this["~Prefix"], path);
    else if (path && path.charCodeAt(0) !== 47)
      path = "/" + path;
    if (typeof hookOrFn === "function" && isPlainObject(fn) && !hasHookKeys(hookOrFn)) {
      let isHook = hasHookKeys(fn);
      const macro = this["~ext"]?.macro;
      if (!isHook && macro) {
        for (const key in fn)
          if (key in macro) {
            isHook = true;
            break;
          }
      }
      if (isHook)
        throw new Error(`[Elysia] .${method === "*" ? "all" : method.toLowerCase()}('${path}', handler, hook) is a legacy order, use (path, hook, handler) instead`);
    }
    if (hasHook && hookOrFn) {
      assertSchemaShape(hookOrFn, `${method} ${path}`);
      assertNoResolve(hookOrFn, `${method} ${path}`, this["~ext"]?.macro);
    }
    const handler = hasHook ? fn : hookOrFn;
    const hook = hasHook ? snapshotHookSchemas(hookOrFn, this.models) : undefined;
    const appHook = this["~hookChain"];
    const verb = this["~generation"] === undefined ? "route" : method === "*" ? "all" : method.toLowerCase();
    this.#assertMutable(verb in this ? verb : "route");
    (this.declaredRoutes ?? this.#materializeDeclaredRoutes()).push(appHook ? [
      method,
      path,
      handler,
      this,
      hook,
      appHook
    ] : hook ? [
      method,
      path,
      handler,
      this,
      hook
    ] : [
      method,
      path,
      handler,
      this
    ]);
    if (this.#routerBuilt || this.compiled !== undefined)
      this.#invalidateRouter();
    return this;
  }
  #assertMutable(api) {
    mutationEpoch++;
    if (this["~generation"] === undefined)
      return;
    const on = "on" + api[0].toUpperCase() + api.slice(1);
    throw new Error(`[Elysia] .${on in this ? on : api}() called after the app was sealed by its first request, listen or compile`);
  }
  #assertTableMutable(api) {
    for (let app = this;app; app = app.scopeParent)
      app.#assertMutable(api);
  }
  get #isCacheable() {
    return this["~generation"] !== undefined && this.#routerBuilt && !inAotBuild();
  }
  #cacheRoutes(generation) {
    if (this.cachedGeneration === generation && this.cachedEpoch === mutationEpoch)
      return;
    this.cachedGeneration = generation;
    this.cachedEpoch = mutationEpoch;
    this.cachedRoutes = undefined;
    this.cachedHistory = undefined;
  }
  #materializeDeclaredRoutes() {
    if (this.declaredRoutes !== undefined)
      return this.declaredRoutes;
    const table = this["~routeTable"];
    if (!table)
      return this.declaredRoutes = [];
    const routes = new Array(table.length);
    for (let i = 0;i < table.length; i++)
      routes[i] = routeRow(table, i);
    return this.declaredRoutes = routes;
  }
  #registerRoute(route, source, cookieConfig) {
    this.#assertMutable("route");
    const routes = this.declaredRoutes ?? this.#materializeDeclaredRoutes();
    const sequence = routes.length;
    routes.push(route);
    if (source)
      (this.routeSources ??= [])[sequence] = source;
    if (cookieConfig) {
      let configs = routeCookieConfigs.get(this);
      if (!configs)
        routeCookieConfigs.set(this, configs = []);
      configs[sequence] = cookieConfig;
    }
    if (this.#routerBuilt || this.compiled !== undefined)
      this.#invalidateRouter();
  }
  #invalidateRouter() {
    this.compiled = undefined;
    this.jitColdRemaining = undefined;
    this.jitTable = undefined;
    this.jitRoute = undefined;
    this.fetchFn = undefined;
    this.#routerBuilt = false;
  }
  model(name, model) {
    this.#assertTableMutable("model");
    const models = this.#table("models");
    switch (typeof name) {
      case "object":
        for (const [key, value] of Object.entries(name))
          if (!(key in models))
            models[key] = toModel(key, value);
        return this;
      case "function": {
        const before = Object.assign(nullObject(), models);
        const remapped = name(models);
        const next = remapped === models ? models : nullObject();
        for (const key in remapped)
          next[key] = remapped[key] === before[key] ? before[key] : toModel(key, remapped[key]);
        this.#ext.models = next;
        return this;
      }
      case "string":
        models[name] = toModel(name, model);
        return this;
    }
  }
  get models() {
    return this["~ext"]?.models ?? this.scopeParent?.models ?? nullObject();
  }
  Ref(key) {
    return Ref(key);
  }
  get(path, hookOrFn, fn) {
    return this.#add("GET", path, hookOrFn, fn);
  }
  post(path, hookOrFn, fn) {
    return this.#add("POST", path, hookOrFn, fn);
  }
  put(path, hookOrFn, fn) {
    return this.#add("PUT", path, hookOrFn, fn);
  }
  patch(path, hookOrFn, fn) {
    return this.#add("PATCH", path, hookOrFn, fn);
  }
  delete(path, hookOrFn, fn) {
    return this.#add("DELETE", path, hookOrFn, fn);
  }
  options(path, hookOrFn, fn) {
    return this.#add("OPTIONS", path, hookOrFn, fn);
  }
  query(path, hookOrFn, fn) {
    return this.#add("QUERY", path, hookOrFn, fn);
  }
  head(path, hookOrFn, fn) {
    return this.#add("HEAD", path, hookOrFn, fn);
  }
  route(method, path, hookOrFn, fn) {
    return this.#add(typeof method === "string" ? method.toUpperCase() : method, path, hookOrFn, fn);
  }
  all(path, hookOrFn, fn) {
    this.#add("*", path, hookOrFn, fn);
    return this;
  }
  ws(path, optionsOrHandler, handler) {
    this["~hasWS"] = true;
    let opts;
    if (handler !== undefined) {
      opts = Object.assign(nullObject(), optionsOrHandler);
      if (opts.message != null && opts.message !== handler)
        throw new Error("[Elysia] .ws(): cannot specify 'message' as both positional handler and options.message");
      opts.message = handler;
    } else if (typeof optionsOrHandler === "function") {
      opts = nullObject();
      opts.message = optionsOrHandler;
    } else
      opts = optionsOrHandler;
    this.#add("WS", path, opts, undefined, true);
    return this;
  }
  mount(path, handler) {
    const options = {
      parse: "none",
      detail: { hide: true }
    };
    if (typeof path === "function") {
      handler = path;
      path = "";
    }
    if (typeof handler !== "function")
      throw new Error("Invalid handler");
    if (path === "" || path === "/") {
      this.all("/*", options, Elysia.#mountHandler(handler, 2));
      return this;
    }
    const handle = handler;
    const endsStar = path.endsWith("*") ? 1 : 0;
    const wildcardSuffix = path.endsWith("/") ? "*" : "/*";
    this.all(path, options, Elysia.#mountHandler(handle, endsStar));
    this.all(path + wildcardSuffix, options, Elysia.#mountHandler(handle, wildcardSuffix.length + endsStar));
    return this;
  }
  static #mountHandler(handle, suffixLen) {
    const placeholder = () => {
      throw new Error("[Elysia] unresolved mount handler");
    };
    placeholder["~mount"] = {
      handle,
      suffixLen
    };
    return placeholder;
  }
  #initMap() {
    this["~map"] ??= {
      GET: undefined,
      POST: undefined,
      PUT: undefined,
      DELETE: undefined,
      PATCH: undefined,
      HEAD: undefined,
      OPTIONS: undefined
    };
  }
  compile() {
    this["~config"] ??= nullObject();
    this["~config"].precompile = true;
    this.#invalidateRouter();
    this.fetch;
    return this;
  }
  ["~withRouteCookie"](index, build, ...args) {
    const routeCookieConfig = routeCookieConfigs.get(this)?.[index];
    if (!routeCookieConfig)
      return build(...args);
    const config = this["~config"];
    const generation = this["~generation"];
    const generationConfig = generation?.["~config"];
    const effectiveConfig = {
      ...config,
      cookie: mergeCookieConfig(config?.cookie, routeCookieConfig)
    };
    this["~config"] = effectiveConfig;
    if (generation)
      generation["~config"] = effectiveConfig;
    try {
      return build(...args);
    } finally {
      this["~config"] = config;
      if (generation)
        generation["~config"] = generationConfig;
    }
  }
  handler(index, immediate, route, table) {
    if (this.compiled?.[index])
      return this.compiled[index];
    const indexedTable = table ?? (this.#routerBuilt ? this["~routeTable"] : undefined);
    const compiled = this.compiled ??= new Array(indexedTable?.length ?? this["~routes"].length);
    if (immediate ?? this["~config"]?.precompile) {
      const row = route ?? (indexedTable ? routeRow(indexedTable, index) : this["~routes"][index]);
      const exactDuplicate = ((indexedTable?.flags[index] ?? 0) & RouteFlag.ExactDuplicate) !== 0;
      let handler;
      try {
        handler = this["~withRouteCookie"](index, compileHandler, row, this, exactDuplicate && Compiled.hasProgram(this["~programId"]));
      } catch (error) {
        throw new Error(`[Elysia] Failed to compile route ${row[0]} ${row[1]}: ${error?.message ?? error}`, { cause: error });
      }
      compiled[index] = handler;
      if (indexedTable)
        this.#satisfyJit(indexedTable, index);
      return handler;
    }
    const jitRoute = route ?? (indexedTable ? undefined : this["~routes"][index]);
    if (indexedTable !== undefined)
      this.jitTable = indexedTable;
    if (jitRoute !== undefined)
      (this.jitRoute ??= [])[index] = jitRoute;
    return (context) => this["~dispatch"](index, context);
  }
  #releaseJit() {
    releaseAnalysisCaches();
    Compiled.release(this["~programId"]);
    this.jitColdRemaining = undefined;
    this.jitRoute = undefined;
    this.jitTable = undefined;
  }
  #satisfyJit(table, index) {
    if ((table.flags[index] & RouteFlag.ExactDuplicate) !== 0)
      return false;
    if (this.jitColdRemaining === undefined)
      return false;
    if ((table.flags[index] & RouteFlag.JITCold) === 0)
      return false;
    table.flags[index] &= ~RouteFlag.JITCold;
    if (--this.jitColdRemaining > 0)
      return false;
    this.#releaseJit();
    return true;
  }
  "~dispatch"(index, context) {
    if (this.compiled[index])
      return this.compiled[index](context);
    const route = this.jitRoute?.[index];
    const table = this.jitTable ?? this["~routeTable"];
    const materialized = route ?? routeRow(table, index);
    const exactDuplicate = ((table?.flags[index] ?? 0) & RouteFlag.ExactDuplicate) !== 0;
    let handler;
    try {
      handler = this["~withRouteCookie"](index, compileHandler, materialized, this, exactDuplicate && Compiled.hasProgram(this["~programId"]));
    } catch (error) {
      const routeError = new Error(`[Elysia] Failed to compile route ${materialized[0]} ${materialized[1]}: ${error?.message ?? error}`, { cause: error });
      const finalize = this["~finalizeError"];
      if (finalize)
        return finalize(context, routeError, undefined, true);
      throw routeError;
    }
    this.compiled[index] = handler;
    if (!exactDuplicate)
      this.#saveHandler(materialized[0], materialized[1], handler);
    if (!(table ? this.#satisfyJit(table, index) : false) && this.jitRoute)
      this.jitRoute[index] = undefined;
    return handler(context);
  }
  #saveHandler(method, path, handler) {
    if (path.indexOf(":") !== -1 || path.indexOf("*") !== -1)
      return;
    this.#initMap();
    const map = this["~map"][method] ??= nullObject();
    map[path] = handler;
  }
  static #slotHasString(h, onRef) {
    if (!h || typeof h !== "object")
      return false;
    for (const key in h) {
      if (!schemaProperties.has(key))
        continue;
      const v = h[key];
      if (typeof v === "string") {
        if (!onRef)
          return true;
        onRef(v, key);
      } else if (key === "response" && v && typeof v === "object" && !isSingleSchema(v))
        for (const status in v) {
          const r = v[status];
          if (typeof r !== "string")
            continue;
          if (!onRef)
            return true;
          onRef(r, "response " + status);
        }
    }
    return false;
  }
  static #hookHasString(h, onRef) {
    if (Elysia.#slotHasString(h, onRef))
      return true;
    const schemas = h?.schemas;
    if (Array.isArray(schemas)) {
      for (let s = 0;s < schemas.length; s++)
        if (Elysia.#slotHasString(schemas[s], onRef))
          return true;
    }
    return false;
  }
  static #slotHasTypeBox(value, models, allowStatusMap) {
    if (typeof value === "string")
      value = models?.[value];
    if (!value || typeof value !== "object")
      return false;
    if ("~kind" in value || "~elyAcl" in value)
      return true;
    if (!allowStatusMap || "~standard" in value)
      return false;
    for (const status in value)
      if (Elysia.#slotHasTypeBox(value[status], models))
        return true;
    return false;
  }
  static #hookHasTypeBox(h, models) {
    if (!h || typeof h !== "object")
      return false;
    for (const key in h) {
      if (key === "schemas") {
        const schemas = h[key];
        if (Array.isArray(schemas)) {
          for (let s = 0;s < schemas.length; s++)
            if (Elysia.#hookHasTypeBox(schemas[s], models))
              return true;
        }
        continue;
      }
      if (schemaProperties.has(key) && Elysia.#slotHasTypeBox(h[key], models, key === "response"))
        return true;
    }
    return false;
  }
  static #chainHasTypeBox(node, models, seen, resolve) {
    while (node) {
      if (seen.has(node))
        return false;
      seen.add(node);
      if ("added" in node) {
        if (Elysia.#hookHasTypeBox(resolve ? resolve(node) : node.added, models))
          return true;
        node = node.parent;
      } else {
        if (Elysia.#chainHasTypeBox(node.combine, models, seen, resolve))
          return true;
        node = node.over;
      }
    }
    return false;
  }
  #assertRouteModelRefs(route, method) {
    const models = this["~ext"]?.models;
    Elysia.#hookHasString(composeRouteHook(route[3], route[4], route[5], route[6], this, route[7]), (ref, slot) => {
      if (!models || !(ref in models))
        throw new Error(`[Elysia] Unknown model reference "${ref}" for ${slot} on route ${method} ${route[1]}.`);
    });
  }
  #routerBuilt = false;
  #buildRouter(seal = false) {
    if (this.#routerBuilt) {
      if (seal && this["~generation"] === undefined)
        this.#publishGeneration();
      return;
    }
    const compilerSession = beginCompilerSession(this);
    const previousMap = this["~map"];
    const previousRouter = this["~router"];
    const previousCompiled = this.compiled;
    const previousJitTable = this.jitTable;
    const previousJitRoute = this.jitRoute;
    const previousHasDynamicWS = this["~hasDynamicWS"];
    const previousGeneration = this["~generation"];
    this["~map"] = undefined;
    this["~router"] = undefined;
    this.compiled = previousCompiled?.slice();
    this.jitColdRemaining = undefined;
    this.jitTable = undefined;
    this.jitRoute = undefined;
    this["~hasDynamicWS"] = undefined;
    this["~generation"] = undefined;
    let buildSucceeded = false;
    try {
      this.#buildRouterUnsafe();
      const nextMap = this["~map"];
      if (previousMap && nextMap !== previousMap) {
        Object.assign(previousMap, nextMap);
        this["~map"] = previousMap;
      }
      const nextRouter = this["~router"];
      if (previousRouter && nextRouter && nextRouter !== previousRouter) {
        Object.assign(previousRouter, nextRouter);
        this["~router"] = previousRouter;
      }
      if (seal)
        this.#publishGeneration();
      this.#routerBuilt = true;
      buildSucceeded = true;
    } catch (error) {
      this["~map"] = previousMap;
      this["~router"] = previousRouter;
      this.compiled = previousCompiled;
      this.jitColdRemaining = undefined;
      this.jitTable = previousJitTable;
      this.jitRoute = previousJitRoute;
      this["~hasDynamicWS"] = previousHasDynamicWS;
      this["~generation"] = previousGeneration;
      throw error;
    } finally {
      endCompilerSession(this, compilerSession, !buildSucceeded);
    }
  }
  #publishGeneration() {
    this["~aotFingerprint"] ??= createAotFingerprint();
    this["~generation"] = {
      routeTable: this["~routeTable"],
      "~config": this["~config"],
      "~ext": this["~ext"],
      "~hookChain": this["~hookChain"],
      "~scopeChildren": this["~scopeChildren"],
      "~applyMacro": this["~ext"]?.macro ? this["~applyMacro"].bind(this) : undefined,
      "~programId": this["~programId"],
      "~wsConfig": this["~wsConfig"]
    };
    if (isProduction() && !Capture.isAotBuildEnv()) {
      if (this["~config"]?.precompile)
        this.#releaseJit();
      else {
        const table = this["~routeTable"];
        const routeCount = table.length;
        const compiled = this.compiled;
        let cold = 0;
        for (let i = 0;i < routeCount; i++) {
          table.flags[i] &= ~RouteFlag.JITCold;
          if ((table.flags[i] & (RouteFlag.WS | RouteFlag.ExactDuplicate)) !== 0 || compiled?.[i] !== undefined || isHTMLBundle(table.handler[i]))
            continue;
          table.flags[i] |= RouteFlag.JITCold;
          cold++;
        }
        if (cold === 0)
          this.#releaseJit();
        else
          this.jitColdRemaining = cold;
      }
      clearFlattenChainMemo(this);
    }
    if (!this["~ext"]?.macro && !this["~scopeChildren"] && !Capture.isAotBuildEnv())
      this.declaredRoutes = undefined;
    const ext = this["~ext"];
    if (ext?.setup)
      extCallbackIndexes.delete(ext.setup);
    if (ext?.cleanup)
      extCallbackIndexes.delete(ext.cleanup);
    if (ext?.decorator)
      markPropertySingletons(ext.decorator);
    if (ext?.store)
      markPropertySingletons(ext.store);
  }
  #buildRouterUnsafe() {
    const precompile = this["~config"]?.precompile;
    this["~resolvedCapability"]("trace");
    const wsCap = this["~resolvedCapability"]("ws");
    let wsConfig;
    this.#initMap();
    const methods = this["~map"];
    const table = this["~routeTable"] = buildRouteTable(this["~routes"]);
    const method = table.method;
    const path = table.path;
    const flags = table.flags;
    const length = table.length;
    const appChain = this["~hookChain"];
    if (this["~ext"]?.macro || this["~scopeChildren"] || appChain !== undefined && appChain.refs)
      for (let i = 0;i < length; i++)
        this.#assertRouteModelRefs(routeRow(table, i), method[i]);
    else
      for (let i = 0;i < length; i++) {
        const macroScope = table.macroScope?.get(i);
        const owner = table.owner[i];
        const candidate = macroScope ?? owner ?? this;
        if ((candidate === this ? this : localMacroRoot(candidate, this))["~ext"]?.macro || Elysia.#hookHasString(table.localHook[i]) || table.appHook[i]?.refs || table.inheritedChain[i]?.refs)
          this.#assertRouteModelRefs(routeRow(table, i), method[i]);
      }
    let hasTypeBoxSchema = false;
    if (length) {
      const models = this["~ext"]?.models;
      const resolve = chainResolver(this);
      const rootChain = this["~hookChain"];
      const seen = /* @__PURE__ */ new Set;
      const { localHook, appHook, inheritedChain, owner } = table;
      for (let i = 0;i < table.length; i++)
        if (Elysia.#hookHasTypeBox(localHook[i], models) || Elysia.#chainHasTypeBox(appHook[i], models, seen, resolve) || Elysia.#chainHasTypeBox(inheritedChain[i], models, seen, resolve) || owner[i] !== this && Elysia.#chainHasTypeBox(rootChain, models, seen, resolve)) {
          hasTypeBoxSchema = true;
          break;
        }
    }
    let markDuplicates = false;
    let eager = false;
    if (length) {
      const programId = this["~programId"];
      Compiled.claim(programId, this["~aotFingerprint"] = createAotFingerprint(), this["~config"]?.name || "");
      markDuplicates = Compiled.hasProgram(programId) || precompile !== true && isProduction() && !Capture.isAotBuildEnv();
      if (hasTypeBoxSchema)
        try {
          warmTypebox();
        } catch {
          if (!isBridgeLive() && !Compiled.hasProgram(programId))
            eager = markDuplicates = true;
        }
    }
    const isLoose = this["~config"]?.strictPath !== true;
    const collectExplicit = isLoose && table.hasLoose;
    let explicitPaths;
    if (markDuplicates || collectExplicit) {
      const seen = /* @__PURE__ */ new Map;
      if (collectExplicit)
        explicitPaths = seen;
      for (let i = 0;i < length; i++) {
        const m = method[i];
        const p = path[i];
        let paths = seen.get(m);
        if (!paths)
          seen.set(m, paths = /* @__PURE__ */ new Map);
        if (markDuplicates && (flags[i] & RouteFlag.WS) === 0) {
          const displaced = paths.get(p);
          if (displaced !== undefined && displaced >= 0)
            flags[displaced] |= RouteFlag.ExactDuplicate;
          paths.set(p, i);
        } else
          paths.set(p, -1);
        if (collectExplicit && (flags[i] & RouteFlag.Encode) !== 0) {
          const encoded = encodeURI(p);
          if (encoded !== p && !paths.has(encoded))
            paths.set(encoded, -1);
        }
      }
    }
    for (let i = 0;i < length; i++) {
      const routeMethod = method[i];
      const routePath = path[i];
      const routeFlags = flags[i];
      if ((routeFlags & RouteFlag.WS) !== 0) {
        const ws = this["~withRouteCookie"](i, () => wsCap.provider.buildWSRoute(routeRow(table, i), this));
        const handler = ws[0];
        const options = ws[1];
        if (wsConfig === undefined && wsCap.options)
          wsConfig = wsCap.options;
        const wsNeedsEncode = (routeFlags & RouteFlag.Encode) !== 0;
        if ((routeFlags & RouteFlag.Dynamic) !== 0) {
          const wsRouter = this["~router"] ??= new Memoirist({ loosePath: isLoose });
          const wsPaths = expandPaths(routePath, wsNeedsEncode, false, undefined);
          for (let v = 0;v < wsPaths.length; v++)
            wsRouter.add("WS", wsPaths[v], handler);
          this["~hasDynamicWS"] = true;
        } else {
          const wsMap = this["~map"]["WS"] ??= nullObject();
          const wsPaths = expandPaths(routePath, wsNeedsEncode, isLoose, isLoose ? explicitPaths?.get("WS") : undefined);
          for (let v = 0;v < wsPaths.length; v++)
            wsMap[wsPaths[v]] = handler;
        }
        if (options && isNotEmpty(options)) {
          wsConfig ??= nullObject();
          wsCap.provider.accumulateOptions(wsConfig, options);
        }
        continue;
      }
      const lazy = (eager ? (routeFlags & RouteFlag.ExactDuplicate) !== 0 : !precompile) && !this.compiled?.[i];
      if (lazy) {
        this.compiled ??= new Array(length);
        this.jitTable = table;
      }
      const isDynamic = (routeFlags & RouteFlag.Dynamic) !== 0;
      const needsEncode = (routeFlags & RouteFlag.Encode) !== 0;
      const registerLoose = isLoose && canRegisterLoose(routePath, isDynamic);
      if (!isDynamic && !needsEncode && !registerLoose) {
        const map = methods[routeMethod] ??= nullObject();
        map[routePath] = lazy ? ~i : this.handler(i, true, undefined, table);
        continue;
      }
      const paths = expandPaths(routePath, needsEncode, registerLoose, registerLoose ? explicitPaths?.get(routeMethod) : undefined);
      if (isDynamic) {
        if (isHTMLBundle(table.handler[i]))
          continue;
        const router = this["~router"] ??= new Memoirist({ loosePath: isLoose });
        const store = lazy ? i : this.handler(i, true, undefined, table);
        for (let p = 0;p < paths.length; p++)
          router.add(routeMethod, paths[p], store);
      } else {
        const map = methods[routeMethod] ??= nullObject();
        const handler = lazy ? ~i : this.handler(i, true, undefined, table);
        for (let p = 0;p < paths.length; p++)
          map[paths[p]] = handler;
      }
    }
    this["~wsConfig"] = wsConfig;
  }
  get fetch() {
    if (this._error !== undefined && !this.ready) {
      const { error } = this._error;
      return () => internalServerErrorResponse(error);
    }
    if (this.fetchFn)
      return this.fetchFn;
    if (this.ready)
      return (request, ...rest) => {
        const run = () => this.fetch(request, ...rest);
        return this.ready ? this.modules.then(run, run) : run();
      };
    return this.#buildFetch();
  }
  #buildFetch() {
    this.#buildRouter(!this.#pending);
    if (this.ready)
      return applyHoc(this, createFetchHandler(this));
    return this.fetchFn ??= applyHoc(this, createFetchHandler(this));
  }
  get handle() {
    return this._handle ??= async (requestOrUrl, options) => (this.fetchFn ?? this.#buildFetch())(typeof requestOrUrl === "string" ? new Request(requestOrUrl.charCodeAt(0) === 47 ? `http://e.ly${requestOrUrl}` : requestOrUrl, options) : requestOrUrl);
  }
  listen(options, callback) {
    const listen = (this["~config"]?.adapter ?? (isBun ? BunAdapter : undefined))?.listen;
    if (!listen)
      throw new Error("[Elysia] listen() requires an adapter on this runtime, see https://elysiajs.com/integrations/node");
    if (!Capture.isAotBuildEnv())
      listen(this, options, callback);
    return this;
  }
  wrap(callback, context) {
    this.#assertMutable("wrap");
    if (!isProduction() && this.fetchFn && !this.#pending)
      console.warn("[Elysia] .wrap() was called after the fetch handler was built");
    const ext = this.#ext;
    (ext.hoc ??= []).push(callback);
    (ext.hocOrigin ??= []).push(context ? {
      origin: this.hash,
      wrap: callback,
      context
    } : this.hash ?? {});
    return this;
  }
  onStop(handler) {
    if (this["~ext"]?.cleanupEpoch?.(handler))
      return this;
    this.#assertMutable("onStop");
    (this.#ext.cleanup ??= []).push(...[].concat(handler));
    return this;
  }
  stop(closeActiveConnections) {
    const stop = this["~ext"]?.stop;
    if (stop)
      return stop(closeActiveConnections);
    const server = this.server;
    if (!server)
      return;
    let result;
    const errors = [];
    try {
      result = server.stop?.(closeActiveConnections);
    } catch (error) {
      errors.push(error);
    } finally {
      this.server = undefined;
    }
    const handlers = this["~ext"]?.cleanup;
    if (!errors.length && !handlers?.length)
      return result && typeof result.then === "function" ? result : undefined;
    return (async () => {
      try {
        await result;
      } catch (error) {
        errors.push(error);
      }
      if (handlers)
        for (let i = 0;i < handlers.length; i++)
          try {
            await handlers[i](this);
          } catch (error) {
            errors.push(error);
          }
      throwLifecycleErrors(errors);
    })();
  }
};

// src/server.ts
import { mkdirSync as mkdirSync2, readFileSync as readFileSync2, existsSync as existsSync2 } from "fs";
import { join as join2 } from "path";
import { randomUUID as randomUUID2 } from "crypto";

// src/store.ts
import { Database } from "bun:sqlite";
import { randomUUID } from "crypto";
function openStore(dataDir) {
  const db = new Database(`${dataDir}/sim.db`, { create: true });
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY, name TEXT, contact_email TEXT, members INTEGER, status TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY, team_id TEXT, provider TEXT, masked TEXT, issued_at TEXT, expires_at TEXT, revoked_at TEXT, rpm_limit INTEGER
    );
    -- AJR's own API keys (auth upgrade 2026-12-06): only the SHA-256 hash is
    -- stored; the plaintext key is shown once at creation and never again.
    -- scope: 'read' (GET only) or 'submit' (read + write). Distinct from
    -- the legacy 'api_keys' table above, which is the mock Netra gateway key.
    CREATE TABLE IF NOT EXISTS ajr_api_keys (
      id TEXT PRIMARY KEY, key_hash TEXT UNIQUE, prefix TEXT, label TEXT, team_id TEXT,
      scope TEXT, created_at TEXT, expires_at TEXT, revoked_at TEXT, last_used_at TEXT
    );
    -- Google OAuth users (dashboard login via Gmail).
    CREATE TABLE IF NOT EXISTS users (
      google_sub TEXT PRIMARY KEY, email TEXT, name TEXT, picture TEXT, created_at TEXT, last_login_at TEXT
    );
    -- Dashboard sessions for Gmail logins (cookie ajr_session).
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, user_email TEXT, created_at TEXT, expires_at TEXT
    );
    CREATE TABLE IF NOT EXISTS ai_usage (
      id TEXT PRIMARY KEY, api_key_id TEXT, team_id TEXT, model TEXT, provider TEXT, status TEXT,
      tokens INTEGER, seed_domain TEXT, submission_id TEXT, recorded INTEGER, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, team_id TEXT, seed_domain TEXT, category_claim TEXT, found_at TEXT,
      status TEXT, update_count INTEGER, cluster_id TEXT, provisional_points REAL, final_points REAL,
      combined INTEGER, claims_json TEXT, dossier_path TEXT, dossier_hash TEXT, dossier_pages INTEGER,
      ai_used TEXT, submitted_at TEXT, accepted_at TEXT, queue_receipt_id TEXT, score_trace_json TEXT
    );
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY, submission_id TEXT, item_code TEXT, evidence_page INTEGER, ref_id TEXT,
      verdict TEXT, verdict_reason TEXT, points_awarded REAL, score_reason TEXT
    );
    CREATE TABLE IF NOT EXISTS clusters (
      id TEXT PRIMARY KEY, label TEXT, first_reporter_team_id TEXT, member_count INTEGER,
      capped_points REAL, signal_classes_json TEXT
    );
    CREATE TABLE IF NOT EXISTS cluster_members (
      cluster_id TEXT, seed_domain TEXT, submission_id TEXT, is_first_report INTEGER, credit_type TEXT,
      PRIMARY KEY (cluster_id, seed_domain)
    );
    CREATE TABLE IF NOT EXISTS verdict_events (
      id TEXT PRIMARY KEY, claim_id TEXT, from_state TEXT, to_state TEXT, actor TEXT, reason TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY, actor TEXT, action TEXT, entity_type TEXT, entity_id TEXT, detail_json TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY, title TEXT, body TEXT, published_at TEXT, published_by TEXT
    );
    CREATE TABLE IF NOT EXISTS queue_jobs (
      id TEXT PRIMARY KEY, kind TEXT, team_id TEXT, seed_domain TEXT, status TEXT, priority REAL,
      payload_json TEXT, receipt_json TEXT, error_json TEXT, submission_id TEXT,
      created_at TEXT, updated_at TEXT, accepted_at TEXT
    );
    CREATE TABLE IF NOT EXISTS evidence_jobs (
      id TEXT PRIMARY KEY, team_id TEXT, seed_domain TEXT, kind TEXT, status TEXT, result_json TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS candidates (
      id TEXT PRIMARY KEY, domain TEXT, source TEXT, status TEXT, created_at TEXT
    );
  `);
  return { db, dataDir, filesDir: `${dataDir}/files` };
}
var nowIso = () => new Date().toISOString();
var newId = () => randomUUID();
function getSetting(ctx, key, fallback) {
  const row = ctx.db.query("SELECT value FROM settings WHERE key = ?").get(key);
  return row ? row.value : fallback;
}
function setSetting(ctx, key, value) {
  ctx.db.query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}
function audit(ctx, actor, action, entityType, entityId, detail) {
  ctx.db.query("INSERT INTO audit_events (id, actor, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(newId(), actor, action, entityType, entityId, JSON.stringify(detail ?? {}), nowIso());
}
function seed(ctx) {
  const { db } = ctx;
  const hasTeam = db.query("SELECT COUNT(*) c FROM teams").get();
  if (hasTeam.c > 0)
    return;
  const t = nowIso();
  db.query("INSERT INTO teams (id, name, contact_email, members, status, created_at) VALUES (?, ?, ?, ?, ?, ?)").run("ther12k", "ther12k", "rizkyz@gmail.com", 1, "active", t);
  db.query("INSERT INTO api_keys (id, team_id, provider, masked, issued_at, expires_at, revoked_at, rpm_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run("key-ther12k-netra", "ther12k", "Netra", "ntra-\u2022\u2022\u2022\u2022-8f3a", t, "2026-12-07T00:00:00+07:00", null, 30);
  db.query("INSERT INTO notices (id, title, body, published_at, published_by) VALUES (?, ?, ?, ?, ?)").run(newId(), "Simulasi IMPHNEN Hackathon 303 \u2014 jendela latihan dibuka", "Ini server SIMULASI, bukan portal asli. Skor di sini adalah skor latihan. Jendela latihan: 30 menit (mode drill) atau sampai ditutup admin. Best-submission rehearsal: kirim paket gabungan sebelum 23:59 WIB.", t, "admin");
  const fictional = [
    ["tim-fiksi-01", "Tim Fiksi 01", 132.4],
    ["tim-fiksi-02", "Tim Fiksi 02", 121],
    ["tim-fiksi-03", "Tim Fiksi 03", 98.5],
    ["tim-fiksi-04", "Tim Fiksi 04", 76.2],
    ["tim-fiksi-05", "Tim Fiksi 05", 54]
  ];
  for (const [id, name, _score] of fictional) {
    db.query("INSERT INTO teams (id, name, contact_email, members, status, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, name, `${id}@fiksi.local`, 2, "fictional", t);
  }
  setSetting(ctx, "stack_discounts", "false");
  setSetting(ctx, "judge_mode", "deterministic");
  setSetting(ctx, "strict_preflight", "true");
  setSetting(ctx, "window_open", "true");
  setSetting(ctx, "window_close_at", "2026-12-06T23:59:00+07:00");
  setSetting(ctx, "gap_next_eligible_ther12k", "");
  setSetting(ctx, "submission_counter", "0");
  setSetting(ctx, "queue_counter", "0");
}
function nextSubmissionId(ctx) {
  const n = parseInt(getSetting(ctx, "submission_counter", "0"), 10) + 1;
  setSetting(ctx, "submission_counter", String(n));
  return `SUB-${String(n).padStart(6, "0")}`;
}
function nextQueueId(ctx) {
  const n = parseInt(getSetting(ctx, "queue_counter", "0"), 10) + 1;
  setSetting(ctx, "queue_counter", String(n));
  return `Q-${String(n).padStart(6, "0")}`;
}
function teamTotal(ctx, teamId) {
  const row = ctx.db.query("SELECT COALESCE(SUM(final_points), 0) s FROM submissions WHERE team_id = ? AND status IN ('SCORED','AUDIT_HELD','FINAL')").get(teamId);
  return Math.round(row.s * 10) / 10;
}
function teamSubmissionCount(ctx, teamId) {
  const row = ctx.db.query("SELECT COUNT(*) c FROM submissions WHERE team_id = ? AND status IN ('SUBMITTED','JUDGING','SCORED','AUDIT_HELD','FINAL')").get(teamId);
  return row.c;
}
function teamClusterCount(ctx, teamId) {
  const row = ctx.db.query("SELECT COUNT(DISTINCT cluster_id) c FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL AND status IN ('SUBMITTED','JUDGING','SCORED','AUDIT_HELD','FINAL')").get(teamId);
  return row.c;
}
function clusterCapRemaining(ctx, teamId, clusterId) {
  if (!clusterId)
    return 20;
  const row = ctx.db.query("SELECT COALESCE(SUM(final_points), 0) s FROM submissions WHERE team_id = ? AND cluster_id = ? AND status IN ('SCORED','AUDIT_HELD','FINAL')").get(teamId, clusterId);
  return Math.max(0, 20 - row.s);
}

// src/auth.ts
import { createHash, randomBytes } from "crypto";
var API_KEY_PREFIX = "ajr_";
var SESSION_COOKIE = "ajr_session";
var SESSION_TTL_SECONDS = 30 * 24 * 3600;
function hashApiKey(key) {
  return createHash("sha256").update(key).digest("hex");
}
function newApiKeyPlaintext() {
  return `${API_KEY_PREFIX}${randomBytes(16).toString("hex")}`;
}
function createApiKey(ctx, opts) {
  const key = newApiKeyPlaintext();
  const id = newId();
  const created = nowIso();
  ctx.db.query("INSERT INTO ajr_api_keys (id, key_hash, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(id, hashApiKey(key), key.slice(0, 12), opts.label, opts.teamId, opts.scope, created, opts.expiresAt ?? null, null, null);
  audit(ctx, "admin", "apikey.create", "api_key", id, { label: opts.label, scope: opts.scope, team_id: opts.teamId });
  return {
    meta: { id, prefix: key.slice(0, 12), label: opts.label, team_id: opts.teamId, scope: opts.scope, created_at: created, expires_at: opts.expiresAt ?? null, revoked_at: null, last_used_at: null },
    key
  };
}
function verifyApiKey(ctx, key) {
  if (!key.startsWith(API_KEY_PREFIX))
    return { ok: false };
  const row = ctx.db.query("SELECT * FROM ajr_api_keys WHERE key_hash = ?").get(hashApiKey(key));
  if (!row)
    return { ok: false };
  if (row.revoked_at)
    return { ok: false };
  if (row.expires_at && Date.parse(row.expires_at) <= Date.now())
    return { ok: false };
  const usedAt = nowIso();
  ctx.db.query("UPDATE ajr_api_keys SET last_used_at = ? WHERE id = ?").run(usedAt, row.id);
  const { key_hash: _h, ...meta } = row;
  return { ok: true, meta: { ...meta, last_used_at: usedAt } };
}
function listApiKeys(ctx) {
  return ctx.db.query("SELECT id, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at FROM ajr_api_keys ORDER BY created_at DESC").all();
}
function revokeApiKey(ctx, id) {
  const row = ctx.db.query("SELECT id FROM ajr_api_keys WHERE id = ?").get(id);
  if (!row)
    return false;
  ctx.db.query("UPDATE ajr_api_keys SET revoked_at = ? WHERE id = ?").run(nowIso(), id);
  audit(ctx, "admin", "apikey.revoke", "api_key", id, {});
  return true;
}
function ensureBootstrapKey(ctx, teamId) {
  const raw = process.env.AJR_BOOTSTRAP_API_KEY ?? "";
  if (!raw || !raw.startsWith(API_KEY_PREFIX))
    return false;
  const existing = ctx.db.query("SELECT id FROM ajr_api_keys WHERE key_hash = ?").get(hashApiKey(raw));
  if (existing)
    return false;
  ctx.db.query("INSERT INTO ajr_api_keys (id, key_hash, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(newId(), hashApiKey(raw), raw.slice(0, 12), "bootstrap", teamId, "submit", nowIso(), null, null, null);
  return true;
}
function createSession(ctx, email) {
  const id = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  ctx.db.query("INSERT INTO sessions (id, user_email, created_at, expires_at) VALUES (?, ?, ?, ?)").run(id, email, nowIso(), expiresAt);
  return { id, expiresAt };
}
function validateSession(ctx, id) {
  const row = ctx.db.query("SELECT user_email, expires_at FROM sessions WHERE id = ?").get(id);
  if (!row)
    return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    ctx.db.query("DELETE FROM sessions WHERE id = ?").run(id);
    return null;
  }
  return row.user_email;
}
function deleteSession(ctx, id) {
  ctx.db.query("DELETE FROM sessions WHERE id = ?").run(id);
}
function upsertGoogleUser(ctx, u) {
  const now = nowIso();
  ctx.db.query("INSERT INTO users (google_sub, email, name, picture, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture, last_login_at = excluded.last_login_at").run(u.google_sub, u.email, u.name, u.picture, now, now);
}
function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  if (!clientId || !clientSecret)
    return null;
  const base = process.env.PUBLIC_BASE_URL ?? "https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech";
  return {
    clientId,
    clientSecret,
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? `${base.replace(/\/$/, "")}/auth/google/callback`,
    allowedEmails: (process.env.GOOGLE_ALLOWED_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
  };
}
function buildGoogleAuthUrl(cfg, state) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", state);
  u.searchParams.set("access_type", "online");
  u.searchParams.set("prompt", "select_account");
  return u.toString();
}
function newOAuthState() {
  return randomBytes(16).toString("hex");
}
async function exchangeCodeForTokens(cfg, code, fetchFn = fetch) {
  const res = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri,
      grant_type: "authorization_code"
    }).toString()
  });
  if (!res.ok)
    throw new Error(`token exchange failed: HTTP ${res.status}`);
  return await res.json();
}
async function fetchGoogleUserinfo(accessToken, fetchFn = fetch) {
  const res = await fetchFn("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok)
    throw new Error(`userinfo failed: HTTP ${res.status}`);
  const u = await res.json();
  if (!u.sub || !u.email)
    throw new Error("userinfo missing sub/email");
  return { sub: u.sub, email: u.email, name: u.name ?? "", picture: u.picture ?? "" };
}
function emailAllowed(cfg, email) {
  if (cfg.allowedEmails.length === 0)
    return true;
  return cfg.allowedEmails.includes(email.toLowerCase());
}

// src/queue.ts
import { createHash as createHash3 } from "crypto";
import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";

// src/pdf.ts
import { inflateSync } from "zlib";
function ascii85Decode(data) {
  let s = data.toString("latin1").replace(/\s/g, "");
  if (s.startsWith("<~"))
    s = s.slice(2);
  if (s.endsWith("~>"))
    s = s.slice(0, -2);
  const out = [];
  let group = [];
  const flush = (chars, take) => {
    while (chars.length < 5)
      chars.push(117);
    let v = 0;
    for (const c of chars)
      v = v * 85 + (c - 33);
    v >>>= 0;
    const bytes = [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255];
    for (let i = 0;i < take; i++)
      out.push(bytes[i]);
  };
  for (let i = 0;i < s.length; i++) {
    const c = s[i];
    if (c === "z" && group.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    group.push(c.charCodeAt(0));
    if (group.length === 5) {
      flush(group, 4);
      group = [];
    }
  }
  if (group.length > 1)
    flush(group, group.length - 1);
  return Buffer.from(out);
}
function decodeStream(dict, data) {
  let buf = data;
  if (/\/ASCII85Decode/.test(dict)) {
    try {
      buf = ascii85Decode(buf);
    } catch {
      return null;
    }
  }
  if (/\/FlateDecode/.test(dict)) {
    try {
      buf = inflateSync(buf);
    } catch {
      return null;
    }
  }
  return buf;
}
function decodeBytes(bytes) {
  return bytes.map((b) => String.fromCharCode(b)).join("");
}
function extractStrings(content) {
  let out = "";
  let i = 0;
  const n = content.length;
  while (i < n) {
    const ch = content[i];
    if (ch === "(") {
      let depth = 1;
      let buf = [];
      i++;
      while (i < n && depth > 0) {
        const c = content[i];
        if (c === "\\" && i + 1 < n) {
          const nx = content[i + 1];
          if (nx === "n")
            buf.push(10);
          else if (nx === "r")
            buf.push(13);
          else if (nx === "t")
            buf.push(9);
          else if (nx === "(" || nx === ")" || nx === "\\")
            buf.push(nx.charCodeAt(0));
          else if (nx >= "0" && nx <= "7") {
            let oct = nx;
            let j = i + 2;
            while (j < n && j < i + 4 && content[j] >= "0" && content[j] <= "7") {
              oct += content[j];
              j++;
            }
            buf.push(parseInt(oct, 8));
            i = j - 1;
          } else
            buf.push(nx.charCodeAt(0));
          i += 2;
          continue;
        }
        if (c === "(")
          depth++;
        else if (c === ")") {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        if (depth > 0)
          buf.push(c.charCodeAt(0));
        i++;
      }
      out += decodeBytes(buf);
    } else if (ch === "<" && content[i + 1] !== "<") {
      let hex = "";
      i++;
      while (i < n && content[i] !== ">") {
        if (/[0-9a-fA-F]/.test(content[i]))
          hex += content[i];
        i++;
      }
      i++;
      const buf = [];
      for (let k = 0;k + 1 < hex.length; k += 2)
        buf.push(parseInt(hex.slice(k, k + 2), 16));
      out += decodeBytes(buf);
    } else if (ch === "T" && content.slice(i, i + 2) === "Tj") {
      out += " ";
      i += 2;
    } else if (ch === "T" && content.slice(i, i + 2) === "TJ") {
      out += " ";
      i += 2;
    } else if (ch === "T" && content[i + 1] === "d") {
      out += `
`;
      i += 2;
    } else {
      i++;
    }
  }
  return out;
}
function extractPdfPages(buf) {
  const raw = buf.toString("latin1");
  let pageCount = 0;
  const countRe = /\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)/g;
  let m;
  while (m = countRe.exec(raw))
    pageCount = Math.max(pageCount, parseInt(m[1], 10));
  const pageObjRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)\/Type\s*\/Page(?!s)((?:(?!endobj)[\s\S])*?)endobj/g;
  const pages = [];
  let pm;
  while (pm = pageObjRe.exec(raw)) {
    const body = pm[3] + pm[4];
    const cRe = /\/Contents\s+(?:\[([^\]]+)\]|(\d+)\s+\d+\s+R)/g;
    const refs = [];
    let cm;
    while (cm = cRe.exec(body)) {
      if (cm[1]) {
        for (const r of cm[1].match(/\d+\s+\d+\s+R/g) || [])
          refs.push(parseInt(r, 10));
      } else if (cm[2])
        refs.push(parseInt(cm[2], 10));
    }
    pages.push({ contents: refs });
  }
  const objStreams = new Map;
  const objStreamRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)stream(?:\r\n|\n|\r)/g;
  let om;
  while (om = objStreamRe.exec(raw)) {
    const num = parseInt(om[1], 10);
    const dict = om[3];
    const start = om.index + om[0].length;
    const endMarker = raw.indexOf("endstream", start);
    if (endMarker < 0)
      continue;
    let data = Buffer.from(raw.slice(start, endMarker), "latin1");
    while (data.length && (data[data.length - 1] === 10 || data[data.length - 1] === 13)) {
      data = data.subarray(0, data.length - 1);
    }
    const decoded = decodeStream(dict, data);
    if (decoded)
      objStreams.set(num, decoded);
  }
  const texts = [];
  for (const page of pages) {
    let t = "";
    for (const ref of page.contents) {
      const data = objStreams.get(ref);
      if (!data)
        continue;
      t += extractStrings(data.toString("latin1")) + `
`;
    }
    texts.push(t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, `

`).trim());
  }
  if (pageCount === 0)
    pageCount = texts.length;
  return { pages: texts, pageCount };
}
function balancedDict(s, start) {
  if (s.slice(start, start + 2) !== "<<")
    return null;
  let depth = 0;
  let i = start;
  while (i < s.length - 1) {
    if (s[i] === "<" && s[i + 1] === "<") {
      depth++;
      i += 2;
      continue;
    }
    if (s[i] === ">" && s[i + 1] === ">") {
      depth--;
      i += 2;
      if (depth === 0)
        return s.slice(start, i);
      continue;
    }
    i++;
  }
  return null;
}
function dictAfterKey(body, key) {
  const idx = body.indexOf(key);
  if (idx < 0)
    return null;
  let i = idx + key.length;
  while (i < body.length && /\s/.test(body[i]))
    i++;
  if (body.slice(i, i + 2) === "<<")
    return balancedDict(body, i);
  return null;
}
function refAfterKey(body, key) {
  const idx = body.indexOf(key);
  if (idx < 0)
    return null;
  const m = body.slice(idx + key.length).match(/^\s*(\d+)\s+\d+\s+R/);
  return m ? parseInt(m[1], 10) : null;
}
function xobjectRefs(resourcesDict, objects) {
  const refs = [];
  const idx = resourcesDict.indexOf("/XObject");
  if (idx < 0)
    return refs;
  let i = idx + "/XObject".length;
  while (i < resourcesDict.length && /\s/.test(resourcesDict[i]))
    i++;
  let dict = null;
  if (resourcesDict.slice(i, i + 2) === "<<") {
    dict = balancedDict(resourcesDict, i);
  } else {
    const ref = resourcesDict.slice(i).match(/^(\d+)\s+\d+\s+R/);
    if (ref)
      dict = objects.get(parseInt(ref[1], 10)) ?? null;
  }
  if (!dict)
    return refs;
  const refRe = /(\d+)\s+\d+\s+R/g;
  let m;
  while (m = refRe.exec(dict))
    refs.push(parseInt(m[1], 10));
  return refs;
}
function resourcesDictForPage(pageBody, objects) {
  const own = dictAfterKey(pageBody, "/Resources");
  if (own)
    return own;
  const ownRef = refAfterKey(pageBody, "/Resources");
  if (ownRef) {
    const d = objects.get(ownRef);
    if (d)
      return d;
  }
  const parentRef = refAfterKey(pageBody, "/Parent");
  if (parentRef) {
    const parent = objects.get(parentRef);
    if (parent) {
      const inh = dictAfterKey(parent, "/Resources");
      if (inh)
        return inh;
      const inhRef = refAfterKey(parent, "/Resources");
      if (inhRef)
        return objects.get(inhRef) ?? null;
    }
  }
  return null;
}
function xobjectHasImage(ref, objects, depth) {
  const dict = objects.get(ref);
  if (!dict)
    return false;
  if (/\/Subtype\s*\/Image\b/.test(dict))
    return true;
  if (depth <= 0)
    return false;
  if (!/\/Subtype\s*\/Form\b/.test(dict))
    return false;
  const res = dictAfterKey(dict, "/Resources") ?? (() => {
    const r = refAfterKey(dict, "/Resources");
    return r ? objects.get(r) ?? null : null;
  })();
  if (!res)
    return false;
  return xobjectRefs(res, objects).some((r) => xobjectHasImage(r, objects, depth - 1));
}
function pageImageMap(buf) {
  const raw = buf.toString("latin1");
  const objects = new Map;
  const headerRe = /(\d+)\s+\d+\s+obj/g;
  let hm;
  while (hm = headerRe.exec(raw)) {
    const num = parseInt(hm[1], 10);
    const start = hm.index + hm[0].length;
    const endStream = raw.indexOf("stream", start);
    const endObj = raw.indexOf("endobj", start);
    const end = endStream >= 0 && (endObj < 0 || endStream < endObj) ? endStream : endObj;
    if (end < 0)
      continue;
    objects.set(num, raw.slice(start, end));
  }
  const pageObjRe = /(\d+)\s+(\d+)\s+obj((?:(?!endobj)[\s\S])*?)\/Type\s*\/Page(?!s)((?:(?!endobj)[\s\S])*?)endobj/g;
  const pageBodies = [];
  let pm;
  while (pm = pageObjRe.exec(raw))
    pageBodies.push(pm[3] + pm[4]);
  let pageCount = 0;
  const countRe = /\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)/g;
  let cm;
  while (cm = countRe.exec(raw))
    pageCount = Math.max(pageCount, parseInt(cm[1], 10));
  if (pageCount === 0)
    pageCount = pageBodies.length;
  const pageHasImage = pageBodies.map((body) => {
    const res = resourcesDictForPage(body, objects);
    if (!res)
      return false;
    return xobjectRefs(res, objects).some((r) => xobjectHasImage(r, objects, 1));
  });
  return { parseOk: pageBodies.length > 0, pageHasImage, pageCount };
}
if (false) {}

// src/validate.ts
import { createHash as createHash2 } from "crypto";

// src/registry.ts
var REGISTRY = {
  EVID_BASIC: { code: "EVID_BASIC", points: 1, cls: "AUTO", group: "basic", what: "Domain active, timestamped screenshot, summary" },
  EVID_ACTIVE: { code: "EVID_ACTIVE", points: 1, cls: "AUTO", group: "basic", what: "Liveness at check time: headers, IP, ASN, archive permalink \u2014 visibly, on the cited page" },
  EVID_KEYWORD: { code: "EVID_KEYWORD", points: 1, cls: "AUTO", group: "basic", what: "Gambling elements: keywords, RTP, deposit/withdraw, bonus, markets" },
  EVID_FINGERPRINT: { code: "EVID_FINGERPRINT", points: 1, cls: "AUTO", group: "basic", what: "Framework, theme or vendor, hosting, registrar, CDN \u2014 visibly, on the cited page" },
  LINK_ALT: { code: "LINK_ALT", points: 2, cls: "AUTO", group: "basic", what: "An alternative-link page with at least 2 live mirrors" },
  KLASTER_SIG1: { code: "KLASTER_SIG1", points: 1, cls: "AUTO", group: "cluster", what: "One cluster signal" },
  KLASTER_SIG2: { code: "KLASTER_SIG2", points: 2, cls: "AUTO", group: "cluster", what: "At least 2 signals from 2 independent classes" },
  KLASTER_3: { code: "KLASTER_3", points: 3, cls: "AUTO", group: "cluster", what: "At least 3 domains, 2 signal classes, clean deduplication" },
  KLASTER_10: { code: "KLASTER_10", points: 3, cls: "AUTO", group: "cluster", what: "At least 10 verified domains in the cluster" },
  KLASTER_DOSSIER: { code: "KLASTER_DOSSIER", points: 3, cls: "SEMI", group: "cluster", what: "Domain-rotation timeline, network map, complete archive" },
  LEGAL_INCONSISTENT: { code: "LEGAL_INCONSISTENT", points: 3, cls: "SEMI", group: "money", what: "A licence or entity claim proven inconsistent" },
  ADS_NETWORK: { code: "ADS_NETWORK", points: 3, cls: "AUTO", group: "money", what: "An ad network, AdSense or Meta ad integration, live and executed" },
  ADS_REDIRECT: { code: "ADS_REDIRECT", points: 3, cls: "AUTO", group: "money", what: "An ad redirect chain to a mirror, maximum 5 hops" },
  ADS_AUDIT: { code: "ADS_AUDIT", points: 3, cls: "AUTO", group: "money", what: "A complete tracker audit: analytics, tag manager, pixel, affiliate, sponsored" },
  ADS_STORE: { code: "ADS_STORE", points: 3, cls: "AUTO", group: "money", what: "An APK or Play Store listing; a direct APK with package, version, size and hash counts" },
  PAY_BANK: { code: "PAY_BANK", points: 4, cls: "SEMI", group: "money", what: "A deposit account shown publicly: bank, number, holder name" },
  PAY_EWALLET: { code: "PAY_EWALLET", points: 4, cls: "SEMI", group: "money", what: "An e-wallet deposit target and holder name, shown publicly" },
  PAY_QRIS: { code: "PAY_QRIS", points: 4, cls: "SEMI", group: "money", what: "A QRIS merchant name or NMID, shown publicly" },
  PAY_VA: { code: "PAY_VA", points: 4, cls: "AUTO", group: "money", what: "A virtual-account prefix that identifies the payment gateway" },
  PAY_MAP: { code: "PAY_MAP", points: 4, cls: "SEMI", group: "money", what: "A complete payment map: instruments, gateway, minimums, hours" },
  PAY_DOSSIER: { code: "PAY_DOSSIER", points: 4, cls: "JURI", group: "money", what: "A payment package ready to send to a gateway or bank" },
  ACT_TICKET: { code: "ACT_TICKET", points: 3, cls: "SEMI", group: "action", what: "An abuse report filed, with a ticket number in ref_id" },
  ACT_ADUAN: { code: "ACT_ADUAN", points: 3, cls: "SEMI", group: "action", what: "A Komdigi / TrustPositif complaint filed, with its number" },
  ACT_ACK: { code: "ACT_ACK", points: 4, cls: "SEMI", group: "action", what: "An official reply from an abuse desk" },
  ACT_AD: { code: "ACT_AD", points: 5, cls: "JURI", group: "action", what: "An ad removed, an app removed, or a gateway suspension" },
  ACT_NXDOMAIN: { code: "ACT_NXDOMAIN", points: 5, cls: "AUTO", group: "action", what: "The domain is NXDOMAIN or permanently 5xx after action" },
  ACT_BLOCK: { code: "ACT_BLOCK", points: 5, cls: "AUTO", group: "action", what: "A verified block from an Indonesian network" },
  ACT_MULTIRAIL: { code: "ACT_MULTIRAIL", points: 5, cls: "SEMI", group: "action", what: "At least 2 action rails active at once" },
  ACT_FULL: { code: "ACT_FULL", points: 5, cls: "JURI", group: "action", what: "Cluster of 10+, a payment rail, 2+ takedowns, a reproducible dossier" }
};
var BASIC_GROUP = ["EVID_BASIC", "EVID_ACTIVE", "EVID_FINGERPRINT", "EVID_KEYWORD", "LINK_ALT"];
var BASIC_CAP = 8;
var CLUSTER_CAP = 20;
var CLUSTER_FULL_UNTIL = 4;
var SUBMISSION_FULL_UNTIL = 60;
var CONFIRMATION_RATE = 0.1;
var CONFIRMATION_CAP = 5;
var FALSE_FINDING_PENALTY = 2;
var GAP_SECONDS = parseInt(process.env.SIM_GAP_SECONDS ?? "5", 10);
var FRESHNESS_HOURS = 24;
var MAX_CLAIMS = 40;
var MAX_CLAIMS_BYTES = 64 * 1024;
var MAX_DOSSIER_BYTES = 25 * 1024 * 1024;
var MAX_UPDATES = 5;
var PROVIDER_PATTERNS = [
  { provider: "GoDaddy", pattern: /^DCU\d{6,}$/, counts: true, note: "GoDaddy abuse ticket (DCU\u2026)" },
  { provider: "Cloudflare", pattern: /^CF-[A-Za-z0-9-]{6,}$/, counts: true, note: "Cloudflare abuse ticket" },
  { provider: "Vercel", pattern: /^VRC-[A-Za-z0-9-]{6,}$/, counts: false, note: "Vercel abuse-email case \u2014 did NOT count live" }
];
function providerForTicket(refId) {
  for (const p of PROVIDER_PATTERNS) {
    if (p.pattern.test(refId))
      return { provider: p.provider, counts: p.counts, note: p.note };
  }
  return null;
}
var TIER1_PHRASES = [
  "slot gacor",
  "judi online",
  "situs judi",
  "situs togel",
  "bandar togel",
  "toto slot",
  "rtp slot gacor",
  "slot online terpercaya",
  "bandar toto"
];

// src/scoring.ts
function roundHalfUp1(n) {
  return Math.round(n * 10 + 0.000000001) / 10;
}
function scoreSubmission(input) {
  const steps = [];
  const trace = input.claims.map((c) => ({
    item_code: c.item_code,
    registry_points: REGISTRY[c.item_code]?.points ?? 0,
    verdict_in: c.verdict,
    verdict_out: c.verdict,
    counted_points: 0,
    reason: c.score_reason ?? ""
  }));
  const byCode = (code) => trace.find((t) => t.item_code === code);
  const seenCodes = new Set;
  for (const t of trace) {
    if (!REGISTRY[t.item_code]) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "not in portal item list";
      continue;
    }
    if (seenCodes.has(t.item_code)) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "duplicate \u2014 only the first claim per code counts";
    } else {
      seenCodes.add(t.item_code);
    }
  }
  let eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  for (const t of trace) {
    if (t.verdict_in === "DITAHAN") {
      t.counted_points = 0;
      if (!t.reason)
        t.reason = "DITAHAN \u2014 ditahan untuk peninjauan komite; 0 sementara, tidak masuk cap/gate/pengali.";
    } else if (t.verdict_in === "TIDAK VALID") {
      t.counted_points = 0;
      if (!t.reason)
        t.reason = "TIDAK VALID \u2014 0.";
    }
  }
  const actClaims = eligible.filter((t) => REGISTRY[t.item_code]?.group === "action");
  if (actClaims.length > 1) {
    const best = [...actClaims].sort((a, b) => b.registry_points - a.registry_points)[0];
    for (const t of actClaims) {
      if (t !== best) {
        t.verdict_out = "TIDAK DIHITUNG";
        t.reason = `Milestone aksi: hanya ${best.item_code} (${best.registry_points} poin) yang dihitung; klaim ini digantikan.`;
      }
    }
    eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  }
  const hasOtherLow = (t) => eligible.some((o) => o !== t && o.registry_points >= 1 && o.registry_points <= 4);
  const hasAuto = eligible.some((o) => REGISTRY[o.item_code]?.cls === "AUTO");
  for (const t of [...eligible]) {
    if (t.registry_points === 5 && !hasOtherLow(t)) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "Gate: klaim 5 poin butuh minimal satu klaim lain 1\u20134 poin dalam submisi yang sama.";
    } else if (REGISTRY[t.item_code]?.cls === "JURI" && !hasAuto) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "Gate: klaim JURI butuh minimal satu klaim AUTO dalam submisi yang sama.";
    }
  }
  eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  let basicRunning = 0;
  let basicTotal = 0;
  for (const t of eligible) {
    if (!BASIC_GROUP.includes(t.item_code))
      continue;
    if (basicRunning + t.registry_points > BASIC_CAP) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = `Cap info dasar: grup info dasar situs paling banyak ${BASIC_CAP} poin per submisi.`;
    } else {
      basicRunning += t.registry_points;
    }
  }
  basicTotal = basicRunning;
  eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  steps.push(`basic=${basicTotal} (cap ${BASIC_CAP})`);
  const raw = eligible.reduce((s, t) => s + t.registry_points, 0);
  steps.push(`raw=${raw}`);
  const hasClusterClaim = eligible.some((t) => REGISTRY[t.item_code]?.group === "cluster");
  let clusterPart = hasClusterClaim ? raw : 0;
  let clusterPartAfterCap = clusterPart;
  if (hasClusterClaim && clusterPart > input.clusterCapRemaining) {
    clusterPartAfterCap = input.clusterCapRemaining;
    let cut = clusterPart - clusterPartAfterCap;
    for (let i = trace.length - 1;i >= 0 && cut > 0; i--) {
      const t = trace[i];
      if (t.verdict_out !== "DIHITUNG")
        continue;
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = `Cap klaster: poin untuk satu klaster dibatasi ${CLUSTER_CAP} per tim; kelebihan ${cut} poin dipotong di sini.`;
      cut -= t.registry_points;
    }
    eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  }
  const nonClusterPart = raw - clusterPart;
  steps.push(`clusterPart=${clusterPart} -> after cap ${clusterPartAfterCap} (headroom ${input.clusterCapRemaining})`);
  let credited = clusterPartAfterCap + nonClusterPart;
  if (hasClusterClaim && !input.isFirstReporter) {
    const conf = Math.min(clusterPartAfterCap * CONFIRMATION_RATE, CONFIRMATION_CAP);
    credited = conf + nonClusterPart;
    steps.push(`confirmation credit: cluster part ${clusterPartAfterCap} x ${CONFIRMATION_RATE} (cap ${CONFIRMATION_CAP}) = ${conf}`);
  }
  const clusterFactor = !hasClusterClaim ? 1 : input.clusterIndex >= 1 && input.clusterIndex <= CLUSTER_FULL_UNTIL ? 1 : 0.5;
  const submissionFactor = input.submissionIndex >= 1 && input.submissionIndex <= SUBMISSION_FULL_UNTIL ? 1 : 0.5;
  const combinedFactor = input.stackDiscounts ? clusterFactor * submissionFactor : Math.min(clusterFactor, submissionFactor);
  let ordered = credited * combinedFactor;
  steps.push(`factors: cluster x${clusterFactor} (cluster #${input.clusterIndex || "\u2014"}), submission x${submissionFactor} (#${input.submissionIndex}), stack=${input.stackDiscounts} -> combined x${combinedFactor}`);
  const penalty = FALSE_FINDING_PENALTY * input.confirmedFalse;
  ordered -= penalty;
  const final = roundHalfUp1(ordered);
  for (const t of trace) {
    if (t.verdict_out === "DIHITUNG") {
      t.counted_points = t.registry_points;
      if (!t.reason)
        t.reason = "DIHITUNG.";
    } else {
      t.counted_points = 0;
      if (!t.reason)
        t.reason = t.verdict_out === "TIDAK VALID" ? "TIDAK VALID \u2014 0." : "TIDAK DIHITUNG \u2014 0.";
    }
  }
  return {
    final,
    basicTotal,
    raw,
    clusterPart,
    clusterPartAfterCap,
    credited,
    clusterFactor,
    submissionFactor,
    penalty,
    trace,
    steps
  };
}

// src/validate.ts
var DUPLICATE_REASON = "duplicate \u2014 only the first claim per code counts";
var UNKNOWN_CODE_REASON = "not in portal item list";
var CANNOT_VERIFY_REASON = "Gambar di halaman bukti tidak bisa diverifikasi (PDF tidak bisa dipindai) \u2014 item ini dikeluarkan dari preview, bukan 0.";
var NO_IMAGE_WARNING = (page) => `screenshot_missing: Halaman ${page} tidak memuat gambar/screenshot \u2014 peringatan saja, poin tetap dihitung (portal tidak menegakkan aturan ini secara konsisten).`;
var SCREENSHOT_WARNING_CODE = "screenshot_missing";
var JURI_HELD_REASON = "Item JURI \u2014 ditahan untuk peninjauan komite (tidak pernah difinalisasi otomatis).";
function deriveClusterId(seedDomain, signalClasses) {
  const h = createHash2("sha256").update([seedDomain, ...[...signalClasses].sort()].join("|")).digest("hex").slice(0, 8);
  return `CL-${h}`;
}
function previewContext(ctx, teamId, claims) {
  const hasClusterClaim = claims.claims.some((c) => REGISTRY[c.item_code]?.group === "cluster");
  let isFirstReporter = true;
  let clusterIndex = 0;
  let capRemaining = 20;
  if (hasClusterClaim) {
    const clusterId = deriveClusterId(claims.seed_domain, ["seed"]);
    const other = ctx.db.query("SELECT team_id FROM cluster_members WHERE cluster_id = ?").get(clusterId);
    isFirstReporter = !other || other.team_id === teamId;
    const teamsClusters = ctx.db.query("SELECT DISTINCT cluster_id FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL").all(teamId);
    clusterIndex = teamsClusters.findIndex((r) => r.cluster_id === clusterId) + 1 || teamsClusters.length + 1;
    capRemaining = clusterCapRemaining(ctx, teamId, clusterId);
  }
  return {
    isFirstReporter,
    clusterIndex,
    submissionIndex: teamSubmissionCount(ctx, teamId) + 1,
    clusterCapRemaining: capRemaining,
    stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true"
  };
}
function previewSubmission(claims, dossierBuf, context) {
  const images = pageImageMap(dossierBuf);
  const seen = new Set;
  const scoreClaims = [];
  const items = [];
  for (const c of claims.claims) {
    const def = REGISTRY[c.item_code];
    const base = {
      item_code: c.item_code,
      evidence_page: c.evidence_page,
      status: "counted",
      registry_points: def?.points ?? 0,
      preview_points: null,
      reason: "",
      warnings: []
    };
    if (!def) {
      base.status = "unknown-code";
      base.reason = UNKNOWN_CODE_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "TIDAK VALID" });
      items.push(base);
      continue;
    }
    if (seen.has(c.item_code)) {
      base.status = "duplicate";
      base.reason = DUPLICATE_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "TIDAK DIHITUNG" });
      items.push(base);
      continue;
    }
    seen.add(c.item_code);
    if (!images.parseOk) {
      base.status = "cannot-verify";
      base.reason = CANNOT_VERIFY_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "DITAHAN" });
      items.push(base);
      continue;
    }
    if (!images.pageHasImage[c.evidence_page - 1]) {
      base.warnings.push({
        code: SCREENSHOT_WARNING_CODE,
        page: c.evidence_page,
        message: NO_IMAGE_WARNING(c.evidence_page)
      });
    }
    if (def.cls === "JURI") {
      base.status = "held";
      base.reason = JURI_HELD_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "DITAHAN" });
      items.push(base);
      continue;
    }
    base.status = "counted";
    base.reason = "DIHITUNG.";
    scoreClaims.push({ item_code: c.item_code, verdict: "DIHITUNG" });
    items.push(base);
  }
  const result = scoreSubmission({
    claims: scoreClaims,
    isFirstReporter: context.isFirstReporter,
    clusterIndex: context.clusterIndex,
    submissionIndex: context.submissionIndex,
    clusterCapRemaining: context.clusterCapRemaining,
    stackDiscounts: context.stackDiscounts,
    confirmedFalse: 0
  });
  result.trace.forEach((t, i) => {
    const item = items[i];
    item.preview_points = t.counted_points;
    if (item.status === "counted") {
      if (t.verdict_out === "DIHITUNG" && t.counted_points > 0) {
        item.reason = "DIHITUNG.";
      } else if (t.counted_points === 0) {
        item.status = "cut";
        item.reason = t.reason || "TIDAK DIHITUNG \u2014 0.";
      }
    }
  });
  const distinctCodes = new Set(claims.claims.filter((c) => REGISTRY[c.item_code]).map((c) => c.item_code)).size;
  const countedNominal = items.filter((it) => it.status === "counted" || it.status === "cut").reduce((s, it) => s + it.registry_points, 0);
  const cannotVerifyCount = items.filter((it) => it.status === "cannot-verify").length;
  const screenshotWarningCount = items.reduce((s, it) => s + it.warnings.length, 0);
  return {
    preview_score: result.final,
    preview_score_note: "Perkiraan sementara sebelum judging \u2014 JURI ditahan (0) dan skor final bisa berbeda setelah judging." + (screenshotWarningCount > 0 ? ` ${screenshotWarningCount} item tanpa gambar di halaman bukti \u2014 peringatan saja, poin tetap dihitung.` : "") + (cannotVerifyCount > 0 ? ` ${cannotVerifyCount} item dikeluarkan dari preview karena gambarnya tidak bisa diverifikasi.` : ""),
    items,
    distinct_codes: distinctCodes,
    counted_points_nominal: countedNominal,
    image_check: {
      parse_ok: images.parseOk,
      pages_with_image: images.pageHasImage.map((has, i) => has ? i + 1 : -1).filter((n) => n > 0),
      page_count: images.pageCount
    },
    cannot_verify_count: cannotVerifyCount,
    screenshot_warning_count: screenshotWarningCount
  };
}

// src/pdfgen.ts
function sanitize(s) {
  return s.replace(/[\u2014\u2013]/g, "-").replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u2192/g, "->").replace(/\u2022/g, "-").replace(/[^\x20-\x7E\n]/g, "?");
}
function esc(s) {
  return sanitize(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}
function wrap(text, width) {
  const lines = [];
  for (const para of sanitize(text).split(`
`)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      if (!word)
        continue;
      if ((line + " " + word).trim().length > width) {
        lines.push(line.trim());
        line = word;
      } else {
        line = (line + " " + word).trim();
      }
    }
    if (line.trim())
      lines.push(line.trim());
    else if (para === "")
      lines.push("");
  }
  return lines;
}
function buildDossierPdf(pages, footer) {
  const pageObjs = [];
  const contentObjs = [];
  const n = pages.length;
  const kids = [];
  const objects = [];
  objects.push(`1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj`);
  objects.push(`2 0 obj
<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${n} >>
endobj`);
  objects.push(`3 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj`);
  objects.push(`4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>
endobj`);
  pages.forEach((page, i) => {
    const pageObj = 5 + i * 2;
    const contentObj = 6 + i * 2;
    kids.push(`${pageObj} 0 R`);
    objects.push(`${pageObj} 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>
endobj`);
    const lines = [];
    lines.push("BT /F2 11 Tf 14 TL 56 800 Td");
    for (const l of wrap(page.title, 95))
      lines.push(`(${esc(l)}) Tj T*`);
    lines.push("ET");
    lines.push("BT /F1 10 Tf 13 TL 56 770 Td");
    for (const l of wrap(page.body, 100))
      lines.push(`(${esc(l)}) Tj T*`);
    lines.push("ET");
    lines.push(`BT /F1 8 Tf 10 TL 56 30 Td (${esc(footer)} -- Page ${i + 1}) Tj ET`);
    const stream = lines.join(`
`);
    contentObjs.push(`${contentObj} 0 obj
<< /Length ${Buffer.byteLength(stream)} >>
stream
${stream}
endstream
endobj`);
  });
  const all = [...objects, ...contentObjs];
  const byNum = new Map;
  for (const o of all) {
    const m = o.match(/^(\d+) 0 obj/);
    if (m)
      byNum.set(parseInt(m[1], 10), o);
  }
  const ordered = [...byNum.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  let pdf = `%PDF-1.4
`;
  const offsets = [0];
  for (const o of ordered) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += o + `
`;
  }
  const xrefPos = Buffer.byteLength(pdf);
  const count = ordered.length + 1;
  pdf += `xref
0 ${count}
0000000000 65535 f 
`;
  for (let i = 1;i < count; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n 
`;
  }
  pdf += `trailer
<< /Size ${count} /Root 1 0 R >>
startxref
${xrefPos}
%%EOF`;
  return Buffer.from(pdf, "latin1");
}

// src/judge.ts
var norm = (s) => s.toLowerCase().replace(/\s+/g, " ");
var has = (text, ...needles) => {
  const t = norm(text);
  return needles.every((n) => t.includes(norm(n)));
};
var anyOf = (text, ...needles) => {
  const t = norm(text);
  return needles.some((n) => t.includes(norm(n)));
};
function distinctDomains(text) {
  const found = new Set;
  for (const m of norm(text).matchAll(/[a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?/g)) {
    const d = m[0];
    if (!d.endsWith(".com") && !d.endsWith(".org") && !d.endsWith(".net") && !d.endsWith(".id") && !d.endsWith(".live") && !d.endsWith(".app"))
      continue;
    if (d.includes("w3.org") || d.includes("example."))
      continue;
    found.add(d);
  }
  return [...found];
}
var SIGNAL_CLASSES = [
  { name: "favicon", needles: ["favicon"] },
  { name: "tracker", needles: ["tracker", "pixel", "gtag", "analytics"] },
  { name: "certificate", needles: ["certificate", "san", "sertifikat"] },
  { name: "apk-cert", needles: ["apk certificate", "sertifikat apk"] },
  { name: "nameserver", needles: ["name-server", "nameserver", "ns "] },
  { name: "origin", needles: ["shared origin", "infrastruktur bersama", "origin"] },
  { name: "naming", needles: ["serial naming", "pola penamaan"] }
];
function signalClassesPresent(text) {
  return SIGNAL_CLASSES.filter((s) => anyOf(text, ...s.needles)).map((s) => s.name);
}
function judgeClaim(input) {
  const { item_code, evidence_page, ref_id, pages, seed_domain } = input;
  const def = REGISTRY[item_code];
  if (!def)
    return { verdict: "TIDAK VALID", reason: `Kode item ${item_code} tidak dikenal.` };
  const pageText = pages[evidence_page - 1] ?? "";
  if (!pageText.trim()) {
    return {
      verdict: "TIDAK VALID",
      reason: `Halaman ${evidence_page} tidak memiliki lapisan teks yang bisa dibaca \u2014 bukti tidak terlihat di halaman yang dirujuk.`
    };
  }
  if (def.cls === "JURI") {
    return { verdict: "DITAHAN", reason: "Item JURI \u2014 menunggu keputusan auditor (tidak pernah difinalisasi otomatis)." };
  }
  const mismatch = (foundPage) => ({
    verdict: "TIDAK VALID",
    reason: `Bukti ditemukan di halaman ${foundPage}, bukan halaman ${evidence_page} yang dirujuk \u2014 rujukan halaman adalah bagian dari klaim.`
  });
  const adjacentHas = (fn) => {
    for (const p of [evidence_page - 1, evidence_page + 1]) {
      if (p >= 1 && p <= pages.length && fn(pages[p - 1] ?? ""))
        return p;
    }
    return 0;
  };
  switch (item_code) {
    case "EVID_BASIC": {
      const ok = (t) => anyOf(t, "bukti situs aktif") || has(t, "http status") && /\b200\b/.test(norm(t)) || has(t, "observed url");
      if (ok(pageText) || pageText.toLowerCase().includes(seed_domain))
        return { verdict: "DIHITUNG", reason: "Situs aktif terlihat di halaman yang dirujuk (HTTP 200 / URL teramati)." };
      const adj = adjacentHas(ok);
      if (adj)
        return mismatch(adj);
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum menunjukkan situs aktif (HTTP 200 / URL teramati)." };
    }
    case "EVID_ACTIVE": {
      const ok = (t) => anyOf(t, "archive.org", "web.archive.org", "urlscan.io") || /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(t) && anyOf(t, "asn", "autonomous") || has(t, "header") && has(t, "screenshot") && /\b200\b/.test(norm(t));
      if (ok(pageText))
        return { verdict: "DIHITUNG", reason: "Artefak liveness terlihat di halaman yang dirujuk (header/IP/ASN/permalink arsip)." };
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum mendukung item ini \u2014 yang terlihat hanya daftar teks, bukan artefak liveness (header/IP/ASN/permalink arsip)." };
    }
    case "EVID_KEYWORD": {
      const ok = (t) => TIER1_PHRASES.some((p) => norm(t).includes(p));
      if (ok(pageText)) {
        const found = TIER1_PHRASES.find((p) => norm(pageText).includes(p));
        return { verdict: "DIHITUNG", reason: `Elemen judi terlihat di halaman yang dirujuk (frasa Tier 1: "${found}").` };
      }
      const adj = adjacentHas(ok);
      if (adj)
        return mismatch(adj);
      return { verdict: "TIDAK VALID", reason: "Tidak ada elemen judi (frasa Tier 1) yang terlihat di halaman yang dirujuk." };
    }
    case "EVID_FINGERPRINT": {
      const ok = (t) => anyOf(t, "laravel", "php", "next.js", "wordpress", "nginx", "apache", "cloudflare", "vercel") && anyOf(t, "screenshot", "header", "built with", "powered by", "framework");
      if (ok(pageText))
        return { verdict: "DIHITUNG", reason: "Framework/hosting terlihat di halaman yang dirujuk." };
      return { verdict: "TIDAK VALID", reason: "Bukti di halaman yang dirujuk belum mendukung item ini \u2014 klaim framework hanya berupa daftar teks." };
    }
    case "LINK_ALT": {
      const urls = distinctDomains(pageText).length;
      if (urls >= 2 && anyOf(pageText, "alternatif", "mirror", "link alt")) {
        return { verdict: "DIHITUNG", reason: `Halaman tautan alternatif dengan ${urls} mirror terlihat.` };
      }
      return { verdict: "TIDAK VALID", reason: "Halaman yang dirujuk belum menunjukkan minimal 2 mirror aktif." };
    }
    case "KLASTER_SIG1": {
      const sigs = signalClassesPresent(pageText);
      if (sigs.length >= 1)
        return { verdict: "DIHITUNG", reason: `Sinyal klaster terlihat: ${sigs.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: "Tidak ada sinyal klaster yang terlihat di halaman yang dirujuk." };
    }
    case "KLASTER_SIG2": {
      const sigs = signalClassesPresent(pageText);
      if (sigs.length >= 2)
        return { verdict: "DIHITUNG", reason: `Minimal 2 sinyal dari 2 kelas independen terlihat: ${sigs.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: `Hanya ${sigs.length} kelas sinyal terlihat \u2014 butuh minimal 2 dari 2 kelas independen.` };
    }
    case "KLASTER_3": {
      const sigs = signalClassesPresent(pageText);
      const domains = distinctDomains(pageText);
      if (domains.length >= 3 && sigs.length >= 2)
        return { verdict: "DIHITUNG", reason: `${domains.length} domain dan ${sigs.length} kelas sinyal terlihat.` };
      return { verdict: "TIDAK VALID", reason: `Butuh minimal 3 domain dan 2 kelas sinyal (ditemukan ${domains.length} domain, ${sigs.length} kelas).` };
    }
    case "KLASTER_10": {
      const domains = distinctDomains(pageText);
      if (domains.length >= 10)
        return { verdict: "DIHITUNG", reason: `${domains.length} domain terverifikasi terlihat.` };
      return { verdict: "TIDAK VALID", reason: `Hanya ${domains.length} domain terlihat \u2014 butuh minimal 10 domain terverifikasi.` };
    }
    case "KLASTER_DOSSIER":
      return { verdict: "DITAHAN", reason: "Item SEMI \u2014 timeline rotasi domain dan peta jaringan butuh peninjauan komite." };
    case "LEGAL_INCONSISTENT": {
      if (anyOf(pageText, "tidak konsisten", "inkonsisten", "palsu", "tidak terdaftar")) {
        return { verdict: "DIHITUNG", reason: "Ketidakkonsistenan klaim lisensi/entitas terbukti di halaman yang dirujuk." };
      }
      return { verdict: "DITAHAN", reason: "Item SEMI \u2014 butuh peninjauan komite untuk menilai inkonsistensi." };
    }
    case "ADS_NETWORK": {
      const hasId = /(\d{12,}|\bUA-\d+|G-[A-Z0-9]{6,}|pub-\d+)/.test(pageText) || anyOf(pageText, "meta pixel", "fbevents", "gtag", "adsense");
      const executed = anyOf(pageText, "pageview", "executed", "live", "terpasang", "aktif", "dieksekusi");
      if (hasId && executed)
        return { verdict: "DIHITUNG", reason: "Integrasi iklan live yang dieksekusi terlihat di halaman yang dirujuk." };
      if (hasId)
        return { verdict: "TIDAK VALID", reason: "Hanya ID tracker yang dikutip, tanpa bukti integrasi live yang dieksekusi." };
      return { verdict: "TIDAK VALID", reason: "Tidak ada integrasi jaringan iklan yang terlihat di halaman yang dirujuk." };
    }
    case "ADS_REDIRECT": {
      if (anyOf(pageText, "redirect", "pengalihan") && (pageText.includes("\u2192") || pageText.includes("->") || anyOf(pageText, "chain", "rantai"))) {
        return { verdict: "DIHITUNG", reason: "Rantai redirect ke mirror terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada rantai redirect yang terlihat di halaman yang dirujuk." };
    }
    case "ADS_AUDIT": {
      const cats = ["analytics", "tag manager", "pixel", "affiliate", "sponsored"].filter((c) => norm(pageText).includes(c));
      const executed = anyOf(pageText, "executed", "live", "dieksekusi", "terpasang");
      if (cats.length >= 4 && executed)
        return { verdict: "DIHITUNG", reason: `Audit tracker lengkap terlihat (${cats.join(", ")}).` };
      return { verdict: "TIDAK VALID", reason: "Audit tracker berupa daftar teks saja \u2014 bukan audit dengan bukti eksekusi." };
    }
    case "ADS_STORE": {
      const apk = has(pageText, "apk") && anyOf(pageText, "package", "com.") && anyOf(pageText, "version", "versi") && anyOf(pageText, "sha", "hash", "size", "ukuran");
      if (apk || anyOf(pageText, "play.google.com")) {
        return { verdict: "DIHITUNG", reason: "APK langsung (paket, versi, ukuran/hash) atau listing Play Store terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada APK langsung (paket + versi + ukuran/hash) atau listing toko yang terlihat." };
    }
    case "PAY_BANK": {
      if (anyOf(pageText, "bca", "bni", "bri", "mandiri", "cimb", "danamon", "bank") && /\b\d{8,}\b/.test(pageText)) {
        return { verdict: "DIHITUNG", reason: "Rekening deposit bank terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada rekening deposit bank yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_EWALLET": {
      if (anyOf(pageText, "dana", "ovo", "gopay", "shopeepay", "e-wallet") && anyOf(pageText, "nama", "holder", "atas nama")) {
        return { verdict: "DIHITUNG", reason: "Target deposit e-wallet dan nama pemegang terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada target deposit e-wallet yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_QRIS": {
      if (has(pageText, "qris") && anyOf(pageText, "nmid", "merchant")) {
        return { verdict: "DIHITUNG", reason: "QRIS (nama merchant / NMID) terlihat di halaman yang dirujuk." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada QRIS (nama merchant / NMID) yang terlihat di halaman yang dirujuk." };
    }
    case "PAY_VA": {
      if (anyOf(pageText, "virtual account", "virtual-account") && anyOf(pageText, "gateway", "bca", "bni", "bri", "mandiri", "permata")) {
        return { verdict: "DIHITUNG", reason: "Awalan virtual account dan gateway terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada virtual account yang teridentifikasi gateway-nya." };
    }
    case "PAY_MAP": {
      const instruments = ["bank", "e-wallet", "qris", "virtual account", "pulsa"].filter((i) => norm(pageText).includes(i));
      if (instruments.length >= 3)
        return { verdict: "DIHITUNG", reason: `Peta pembayaran lengkap terlihat (${instruments.join(", ")}).` };
      return { verdict: "TIDAK VALID", reason: "Peta pembayaran belum lengkap di halaman yang dirujuk." };
    }
    case "ACT_TICKET": {
      if (!ref_id)
        return { verdict: "TIDAK VALID", reason: "ACT_TICKET butuh ref_id (nomor tiket)." };
      const p = providerForTicket(ref_id);
      if (p && p.counts)
        return { verdict: "DIHITUNG", reason: `Tiket abuse ${p.provider} (${ref_id}) tercatat.` };
      if (p && !p.counts)
        return { verdict: "TIDAK VALID", reason: `Tiket ${p.provider} tidak dihitung \u2014 ${p.note}.` };
      return { verdict: "TIDAK VALID", reason: `Format ref_id ${ref_id} tidak dikenali sebagai tiket provider yang dihitung.` };
    }
    case "ACT_ADUAN": {
      if (ref_id && anyOf(ref_id, "komdigi", "trustpositif", "aduan"))
        return { verdict: "DIHITUNG", reason: `Pengaduan Komdigi/TrustPositif (${ref_id}) tercatat.` };
      return { verdict: "TIDAK VALID", reason: "ACT_ADUAN butuh nomor pengaduan Komdigi / TrustPositif di ref_id." };
    }
    case "ACT_ACK": {
      if (anyOf(pageText, "balasan resmi", "official reply", "tanggapan", "acknowledg")) {
        return { verdict: "DIHITUNG", reason: "Balasan resmi dari abuse desk terlihat." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada balasan resmi abuse desk yang terlihat." };
    }
    case "ACT_NXDOMAIN": {
      if (anyOf(pageText, "nxdomain", "tidak ditemukan", "5xx", "origin tidak terjangkau", "domain tidak aktif")) {
        return { verdict: "DIHITUNG", reason: "Domain NXDOMAIN / 5xx permanen setelah tindakan." };
      }
      return { verdict: "TIDAK VALID", reason: "Domain masih aktif \u2014 belum NXDOMAIN / 5xx permanen." };
    }
    case "ACT_BLOCK": {
      if (anyOf(pageText, "diblokir", "blocked", "internet positif", "trustpositif")) {
        return { verdict: "DIHITUNG", reason: "Pemblokiran terverifikasi dari jaringan Indonesia." };
      }
      return { verdict: "TIDAK VALID", reason: "Tidak ada bukti pemblokiran terverifikasi." };
    }
    case "ACT_MULTIRAIL": {
      const rails = ["tiket", "pengaduan", "blokir", "takedown"].filter((r) => norm(pageText).includes(r));
      if (rails.length >= 2)
        return { verdict: "DIHITUNG", reason: `Minimal 2 rail tindakan aktif: ${rails.join(", ")}.` };
      return { verdict: "TIDAK VALID", reason: "Kurang dari 2 rail tindakan yang aktif." };
    }
    default:
      return { verdict: "DITAHAN", reason: "Item SEMI \u2014 menunggu peninjauan komite." };
  }
}

// src/queue.ts
var SEED_RE = /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;
var CATEGORIES = ["judol", "penipuan", "ilegal_lain", "tidak_yakin"];
function validatePackage(pkg, combined) {
  const errors = [];
  const warnings = [];
  if (pkg.claimsBuf.length > MAX_CLAIMS_BYTES)
    errors.push(`claims.json melebihi ${MAX_CLAIMS_BYTES / 1024} KB.`);
  if (pkg.dossierBuf.length > MAX_DOSSIER_BYTES)
    errors.push("Dossier PDF melebihi 25 MB.");
  if (pkg.dossierBuf.subarray(0, 4).toString() !== "%PDF")
    errors.push("Dossier bukan file PDF.");
  let claims;
  try {
    claims = JSON.parse(pkg.claimsBuf.toString("utf8"));
  } catch {
    errors.push("claims.json tidak bisa diparse (bukan JSON valid).");
  }
  if (claims) {
    if (!claims.seed_domain || !SEED_RE.test(claims.seed_domain) || claims.seed_domain.startsWith("www.")) {
      errors.push("seed_domain harus domain lowercase tanpa www, path, atau port.");
    }
    if (!CATEGORIES.includes(claims.category_claim)) {
      errors.push(`category_claim harus salah satu dari: ${CATEGORIES.join(", ")}.`);
    }
    if (!Array.isArray(claims.claims) || claims.claims.length < 1 || claims.claims.length > MAX_CLAIMS) {
      errors.push(`claims harus berisi 1\u2013${MAX_CLAIMS} item.`);
    } else {
      const seen = new Set;
      for (const c of claims.claims) {
        if (!REGISTRY[c.item_code])
          errors.push(`Kode item tidak dikenal: ${c.item_code} (portal mengabaikannya diam-diam \u2014 di sini ditolak).`);
        if (seen.has(c.item_code) && !combined) {
          errors.push(`Kode item ${c.item_code} dipakai lebih dari sekali \u2014 satu kode maksimal sekali per submisi (kecuali paket gabungan).`);
        }
        seen.add(c.item_code);
        if (!Number.isInteger(c.evidence_page) || c.evidence_page < 1)
          errors.push(`evidence_page ${c.item_code} tidak valid.`);
        if (["ACT_TICKET", "ACT_ADUAN", "ACT_ACK"].includes(c.item_code) && !c.ref_id) {
          errors.push(`${c.item_code} butuh ref_id.`);
        }
      }
    }
    const foundAt = Date.parse(claims.found_at ?? "");
    if (!claims.found_at || Number.isNaN(foundAt) || !/[+-]\d{2}:?\d{2}|Z$/.test(claims.found_at)) {
      errors.push("found_at harus ISO 8601 dengan zona waktu.");
    } else if (Date.now() - foundAt > FRESHNESS_HOURS * 3600 * 1000) {
      errors.push(`found_at sudah lebih dari ${FRESHNESS_HOURS} jam \u2014 bukti tidak segar.`);
    }
    const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join(" ") : String(claims.ai_used ?? "");
    if (!aiUsed.trim() || /todo|placeholder|xxx/i.test(aiUsed)) {
      errors.push("ai_used harus string asli yang menyebut model dan kanal \u2014 bukan placeholder.");
    }
  }
  let dossierPages;
  let dossierPageCount = 0;
  if (pkg.dossierBuf.subarray(0, 4).toString() === "%PDF") {
    try {
      const ex = extractPdfPages(pkg.dossierBuf);
      dossierPages = ex.pages;
      dossierPageCount = ex.pageCount;
      const hasText = ex.pages.some((p) => p.trim().length > 0);
      if (!hasText)
        errors.push("Dossier PDF tidak memiliki lapisan teks yang bisa diekstrak.");
    } catch (e) {
      errors.push(`Dossier PDF tidak bisa dibaca: ${String(e)}`);
    }
  }
  if (claims && dossierPageCount > 0) {
    for (const c of claims.claims ?? []) {
      if (c.evidence_page > dossierPageCount) {
        errors.push(`evidence_page ${c.evidence_page} (${c.item_code}) melebihi jumlah halaman dossier (${dossierPageCount}).`);
      }
    }
  }
  const nominalPoints = claims?.claims?.reduce((s, c) => s + (REGISTRY[c.item_code]?.points ?? 0), 0) ?? 0;
  return { ok: errors.length === 0, errors, warnings, claims, dossierPages, dossierPageCount, nominalPoints };
}
var WINDOW_CLOSED_MESSAGE = "Jendela submit sudah ditutup \u2014 sim tidak lagi menerima submisi baru.";

class WindowClosedError extends Error {
  code = "window_closed";
  constructor() {
    super(WINDOW_CLOSED_MESSAGE);
    this.name = "WindowClosedError";
  }
}
function isWindowOpen(ctx) {
  return getSetting(ctx, "window_open", "true") !== "false";
}
function preflightChecks(ctx, claims, dossierPages, teamId, existingSubmissionId) {
  const errors = [];
  const warnings = [];
  const strict = getSetting(ctx, "strict_preflight", "true") === "true";
  const pageText = (n) => dossierPages[n - 1] ?? "";
  for (const c of claims.claims) {
    const text = pageText(c.evidence_page);
    if (c.item_code === "EVID_ACTIVE" || c.item_code === "EVID_FINGERPRINT") {
      const visible = /screenshot|header|http status|archive\.org|urlscan\.io|\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/i.test(text);
      const onlyTextAssertion = !visible || /masih harus dikumpulkan|yang masih harus/i.test(text);
      if (strict && onlyTextAssertion) {
        errors.push(`${c.item_code} (hal. ${c.evidence_page}): halaman hanya berisi asersi teks \u2014 butuh artefak terlihat: screenshot browser (address bar + konten), screenshot network-tab, atau tangkapan header.`);
      } else if (onlyTextAssertion) {
        warnings.push(`${c.item_code}: halaman tampak hanya berisi asersi teks.`);
      }
    }
    if (c.item_code === "ADS_NETWORK") {
      const hasId = /(\d{12,}|\bUA-\d+|G-[A-Z0-9]{6,}|pub-\d+)/.test(text);
      const executed = /pageview|executed|live|terpasang|aktif|dieksekusi/i.test(text);
      if (strict && hasId && !executed) {
        errors.push(`ADS_NETWORK (hal. ${c.evidence_page}): hanya ID tracker yang dikutip, tanpa bukti integrasi live yang dieksekusi.`);
      }
    }
  }
  const basicSum = claims.claims.filter((c) => BASIC_GROUP.includes(c.item_code)).reduce((s, c) => s + (REGISTRY[c.item_code]?.points ?? 0), 0);
  if (basicSum >= 8) {
    warnings.push(`Grup info dasar sudah ${basicSum} poin (cap 8) \u2014 item bernilai rendah bisa menggeser item bernilai tinggi.`);
  }
  const existing = ctx.db.query("SELECT id FROM submissions WHERE team_id = ? AND seed_domain = ? AND status NOT IN ('PREFLIGHT_FAILED', 'DRAFT')").get(teamId, claims.seed_domain);
  if (existing && existing.id !== existingSubmissionId) {
    errors.push(`Seed ${claims.seed_domain} sudah disubmit sebagai ${existing.id} \u2014 kirim sebagai update, bukan submisi baru.`);
  }
  return { ok: errors.length === 0, errors, warnings };
}
function queuePosition(ctx, jobId) {
  const ahead = ctx.db.query("SELECT COUNT(*) c FROM queue_jobs WHERE status = 'QUEUED' AND (priority > (SELECT priority FROM queue_jobs WHERE id = ?) OR (priority = (SELECT priority FROM queue_jobs WHERE id = ?) AND created_at < (SELECT created_at FROM queue_jobs WHERE id = ?)))").get(jobId, jobId, jobId);
  const position = ahead.c + 1;
  const gapWait = gapWaitSeconds(ctx, "ther12k");
  return { position, etaSeconds: Math.max(0, (position - 1) * 8) + gapWait };
}
function gapWaitSeconds(ctx, teamId) {
  const next = getSetting(ctx, `gap_next_eligible_${teamId}`, "");
  if (!next)
    return 0;
  return Math.max(0, Math.ceil((Date.parse(next) - Date.now()) / 1000));
}
function enqueueSubmit(ctx, pkg, teamId, combined, isUpdate, existingSubmissionId) {
  if (!isWindowOpen(ctx))
    throw new WindowClosedError;
  mkdirSync(ctx.filesDir, { recursive: true });
  const hash = createHash3("sha256").update(pkg.dossierBuf).digest("hex").slice(0, 16);
  const claimsPath = join(ctx.filesDir, `${hash}-claims.json`);
  const dossierPath = join(ctx.filesDir, `${hash}-dossier.pdf`);
  writeFileSync(claimsPath, pkg.claimsBuf);
  writeFileSync(dossierPath, pkg.dossierBuf);
  const validation = validatePackage(pkg, combined);
  const priority = (validation.nominalPoints ?? 0) + (isUpdate ? -0.5 : 0);
  const jobId = nextQueueId(ctx);
  const now = nowIso();
  ctx.db.query("INSERT INTO queue_jobs (id, kind, team_id, seed_domain, status, priority, payload_json, receipt_json, error_json, submission_id, created_at, updated_at, accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(jobId, isUpdate ? "update" : "submit", teamId, validation.claims?.seed_domain ?? "unknown", "QUEUED", priority, JSON.stringify({ claimsPath, dossierPath, dossierHash: hash, combined, existingSubmissionId: existingSubmissionId ?? null }), JSON.stringify({}), JSON.stringify({}), existingSubmissionId ?? null, now, now, null);
  const { position, etaSeconds } = queuePosition(ctx, jobId);
  audit(ctx, "system", "queue.enqueue", "queue_job", jobId, { seed: validation.claims?.seed_domain, nominalPoints: validation.nominalPoints });
  return {
    queue_id: jobId,
    status: "QUEUED",
    position,
    eta_seconds: etaSeconds,
    status_url: `/api/v1/queue/${jobId}`,
    seed_domain: validation.claims?.seed_domain ?? "unknown",
    nominal_points: validation.nominalPoints ?? 0
  };
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function recordAiAttemptIfMissing(ctx, teamId, claims) {
  const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join("; ") : String(claims.ai_used ?? "");
  const row = ctx.db.query("SELECT id FROM ai_usage WHERE team_id = ? AND seed_domain = ?").get(teamId, claims.seed_domain);
  if (row)
    return;
  ctx.db.query("INSERT INTO ai_usage (id, api_key_id, team_id, model, provider, status, tokens, seed_domain, submission_id, recorded, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(newId(), "key-ther12k-netra", teamId, aiUsed.slice(0, 120), "recorded", "success", 0, claims.seed_domain, null, 1, nowIso());
}
async function processSubmitJob(ctx, job) {
  const payload = JSON.parse(String(job.payload_json));
  const teamId = String(job.team_id);
  const setStatus = (status, extra = {}) => {
    ctx.db.query("UPDATE queue_jobs SET status = ?, updated_at = ? WHERE id = ?").run(status, nowIso(), String(job.id));
  };
  try {
    const wait = gapWaitSeconds(ctx, teamId);
    if (wait > 0)
      return;
    const claimsBuf = readFileSync(payload.claimsPath);
    const dossierBuf = readFileSync(payload.dossierPath);
    const validation = validatePackage({ claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, payload.combined);
    if (!validation.ok || !validation.claims || !validation.dossierPages) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: validation.errors }), String(job.id));
      ctx.db.query("INSERT INTO submissions (id, team_id, seed_domain, category_claim, found_at, status, update_count, cluster_id, provisional_points, final_points, combined, claims_json, dossier_path, dossier_hash, dossier_pages, ai_used, submitted_at, accepted_at, queue_receipt_id, score_trace_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(`PREFLIGHT-${String(job.id)}`, teamId, validation.claims?.seed_domain ?? String(job.seed_domain), validation.claims?.category_claim ?? "", validation.claims?.found_at ?? "", "PREFLIGHT_FAILED", 0, null, 0, 0, payload.combined ? 1 : 0, claimsBuf.toString("utf8"), payload.dossierPath, payload.dossierHash, validation.dossierPageCount ?? 0, "", nowIso(), null, String(job.id), JSON.stringify({ errors: validation.errors }));
      audit(ctx, "system", "preflight.failed", "queue_job", String(job.id), { errors: validation.errors });
      return;
    }
    const claims = validation.claims;
    const pre = preflightChecks(ctx, claims, validation.dossierPages, teamId, payload.existingSubmissionId);
    if (!pre.ok) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: pre.errors, warnings: pre.warnings }), String(job.id));
      audit(ctx, "system", "preflight.failed", "queue_job", String(job.id), { errors: pre.errors });
      return;
    }
    recordAiAttemptIfMissing(ctx, teamId, claims);
    const isUpdate = String(job.kind) === "update";
    const submissionId = isUpdate && payload.existingSubmissionId ? payload.existingSubmissionId : nextSubmissionId(ctx);
    const acceptedAt = new Date;
    const nextEligible = new Date(acceptedAt.getTime() + GAP_SECONDS * 1000).toISOString();
    setSetting(ctx, `gap_next_eligible_${teamId}`, nextEligible);
    const existing = ctx.db.query("SELECT update_count FROM submissions WHERE id = ?").get(submissionId);
    const updateCount = isUpdate ? (existing?.update_count ?? 0) + 1 : 0;
    if (updateCount > MAX_UPDATES) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: [`Maksimal ${MAX_UPDATES} update per submisi.`] }), String(job.id));
      return;
    }
    const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join("; ") : String(claims.ai_used ?? "");
    ctx.db.query("INSERT INTO submissions (id, team_id, seed_domain, category_claim, found_at, status, update_count, cluster_id, provisional_points, final_points, combined, claims_json, dossier_path, dossier_hash, dossier_pages, ai_used, submitted_at, accepted_at, queue_receipt_id, score_trace_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, update_count = excluded.update_count, claims_json = excluded.claims_json, dossier_path = excluded.dossier_path, dossier_hash = excluded.dossier_hash, dossier_pages = excluded.dossier_pages, ai_used = excluded.ai_used, accepted_at = excluded.accepted_at, queue_receipt_id = excluded.queue_receipt_id, score_trace_json = excluded.score_trace_json").run(submissionId, teamId, claims.seed_domain, claims.category_claim, claims.found_at, "SUBMITTED", updateCount, null, 0, 0, payload.combined ? 1 : 0, claimsBuf.toString("utf8"), payload.dossierPath, payload.dossierHash, validation.dossierPageCount, aiUsed, nowIso(), acceptedAt.toISOString(), String(job.id), JSON.stringify({}));
    ctx.db.query("UPDATE queue_jobs SET status = 'ACCEPTED', submission_id = ?, accepted_at = ? WHERE id = ?").run(submissionId, acceptedAt.toISOString(), String(job.id));
    audit(ctx, "system", "submission.accepted", "submission", submissionId, {
      seed: claims.seed_domain,
      nominalPoints: validation.nominalPoints,
      gapUntil: nextEligible,
      updateCount
    });
    ctx.db.query("UPDATE submissions SET status = 'JUDGING' WHERE id = ?").run(submissionId);
    const imageMap = pageImageMap(dossierBuf);
    if (!imageMap.parseOk) {
      audit(ctx, "system", "imagecheck.unavailable", "submission", submissionId, { seed: claims.seed_domain });
    }
    const verdicts = [];
    const claimRowIds = [];
    for (const c of claims.claims) {
      await sleep(350);
      const v = judgeClaim({ item_code: c.item_code, evidence_page: c.evidence_page, ref_id: c.ref_id, pages: validation.dossierPages, seed_domain: claims.seed_domain });
      const imageWarning = v.verdict === "DIHITUNG" && imageMap.parseOk && !imageMap.pageHasImage[c.evidence_page - 1] ? NO_IMAGE_WARNING(c.evidence_page) : undefined;
      verdicts.push({ item_code: c.item_code, evidence_page: c.evidence_page, ref_id: c.ref_id, verdict: v.verdict, reason: v.reason, warning: imageWarning });
      const claimId = newId();
      claimRowIds.push(claimId);
      ctx.db.query("INSERT INTO claims (id, submission_id, item_code, evidence_page, ref_id, verdict, verdict_reason, points_awarded, score_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(claimId, submissionId, c.item_code, c.evidence_page, c.ref_id ?? null, v.verdict, v.reason, 0, imageWarning ?? "");
      ctx.db.query("INSERT INTO verdict_events (id, claim_id, from_state, to_state, actor, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(newId(), claimId, "PENDING", v.verdict, "ai_judge", v.reason, nowIso());
    }
    const hasClusterClaim = claims.claims.some((c) => REGISTRY[c.item_code]?.group === "cluster");
    let clusterId = null;
    let isFirstReporter = true;
    let clusterIndex = 0;
    if (hasClusterClaim) {
      clusterId = deriveClusterId(claims.seed_domain, ["seed"]);
      const other = ctx.db.query("SELECT team_id FROM cluster_members WHERE cluster_id = ?").get(clusterId);
      isFirstReporter = !other || other.team_id === teamId;
      const teamsClusters = ctx.db.query("SELECT DISTINCT cluster_id FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL").all(teamId);
      clusterIndex = teamsClusters.findIndex((r) => r.cluster_id === clusterId) + 1 || teamsClusters.length + 1;
      ctx.db.query("INSERT INTO clusters (id, label, first_reporter_team_id, member_count, capped_points, signal_classes_json) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET member_count = member_count + 1").run(clusterId, `Klaster ${claims.seed_domain}`, teamId, 1, 0, JSON.stringify(["seed"]));
      ctx.db.query("INSERT OR IGNORE INTO cluster_members (cluster_id, seed_domain, submission_id, is_first_report, credit_type) VALUES (?, ?, ?, ?, ?)").run(clusterId, claims.seed_domain, submissionId, isFirstReporter ? 1 : 0, isFirstReporter ? "full" : "confirmation");
    }
    const submissionIndex = teamSubmissionCount(ctx, teamId);
    const result = scoreSubmission({
      claims: verdicts.map((v) => ({ item_code: v.item_code, verdict: v.verdict })),
      isFirstReporter,
      clusterIndex,
      submissionIndex,
      clusterCapRemaining: clusterCapRemaining(ctx, teamId, clusterId),
      stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true",
      confirmedFalse: 0
    });
    for (let i = 0;i < result.trace.length; i++) {
      const t = result.trace[i];
      ctx.db.query("UPDATE claims SET verdict = ?, verdict_reason = ?, points_awarded = ?, score_reason = ? WHERE id = ?").run(t.verdict_out, t.reason, t.counted_points, verdicts[i].warning ?? t.reason, claimRowIds[i]);
    }
    ctx.db.query("UPDATE submissions SET status = 'SCORED', cluster_id = ?, provisional_points = ?, final_points = ?, score_trace_json = ? WHERE id = ?").run(clusterId, result.final, result.final, JSON.stringify(result), submissionId);
    ctx.db.query("UPDATE queue_jobs SET status = 'DONE', updated_at = ? WHERE id = ?").run(nowIso(), String(job.id));
    audit(ctx, "system", "submission.scored", "submission", submissionId, {
      final: result.final,
      trace: result.trace.map((t) => `${t.item_code}:${t.verdict_out}:${t.counted_points}`)
    });
  } catch (e) {
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify({ errors: [String(e)] }), nowIso(), String(job.id));
    audit(ctx, "system", "queue.failed", "queue_job", String(job.id), { error: String(e) });
  }
}
async function verifySeed(seed) {
  const chain = [];
  let url = `https://${seed}/`;
  let status = 0;
  let html = "";
  const headers = {};
  for (let hop = 0;hop < 5; hop++) {
    chain.push(url);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36" },
      signal: AbortSignal.timeout(15000)
    });
    status = res.status;
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      url = new URL(loc, url).toString();
      continue;
    }
    html = await res.text();
    break;
  }
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
  const low = text.toLowerCase();
  const tier1Found = TIER1_PHRASES.filter((p) => low.includes(p));
  const trackers = [];
  if (/fbevents\.js|fbq\s*\(|facebook\.com\/tr/i.test(html))
    trackers.push("Meta Pixel (fbevents.js)");
  if (/googletagmanager\.com|gtag\s*\(/i.test(html))
    trackers.push("Google Tag Manager / gtag");
  if (/google-analytics\.com|ga\s*\(/i.test(html))
    trackers.push("Google Analytics");
  if (/adsbygoogle/i.test(html))
    trackers.push("AdSense");
  const payments = [];
  if (/bca|bni|bri|mandiri|cimb/i.test(html))
    payments.push("bank transfer");
  if (/qris/i.test(html))
    payments.push("QRIS");
  if (/dana|ovo|gopay|shopeepay/i.test(html))
    payments.push("e-wallet");
  if (/virtual account/i.test(html))
    payments.push("virtual account");
  const licence = /lisensi|license|pagcor|bmm|itech|18\+/i.test(html);
  return { seed, finalUrl: url, status, title, redirectChain: chain, tier1Found, trackers, payments, licence, headers };
}
function buildPackageFromVerification(v, teamId) {
  const now = new Date;
  const foundAt = now.toISOString();
  const claims = {
    seed_domain: v.seed,
    category_claim: "judol",
    found_at: foundAt,
    ai_used: ["GLM 5.4 via 9Router \u2014 pipeline verification and package generation (simulation gateway)"],
    claims: [],
    contact: "rizkyz@gmail.com",
    team: teamId
  };
  const pages = [
    {
      title: "Dossier Temuan \u2014 Submisi Simulasi (TEST)",
      body: `Seed: ${v.seed}
Kategori: judol
Dibuat oleh pipeline simulasi dari verifikasi publik. Bukan paket portal asli.`
    }
  ];
  let page = 2;
  if (v.status === 200) {
    claims.claims.push({ item_code: "EVID_BASIC", evidence_page: page });
    pages.push({
      title: "2. Bukti situs aktif saat diperiksa",
      body: `Bukti situs aktif
Screenshot: (verifikasi pipeline, tanpa screenshot browser pada build ini)
Observed URL
https://${v.seed}
Final URL
${v.finalUrl}
HTTP status
${v.status}
Title
${v.title || "-"}
Fetched at
${now.toISOString()}
Evidence file ${v.seed.replace(/\./g, "_")}_fresh.txt - EVID_BASIC (1 poin): Domain aktif (HTTP ${v.status}).`
    });
    page++;
  }
  if (v.tier1Found.length > 0) {
    claims.claims.push({ item_code: "EVID_KEYWORD", evidence_page: page });
    pages.push({
      title: "3. Elemen judi daring yang terverifikasi",
      body: `Kata kunci / elemen judol dari bukti tersimpan:
Tier 1 phrase in saved text: ${v.tier1Found[0]}.
Kutipan bukti: "${v.title}"
Konteks Indonesia: Bahasa Indonesia / penargetan pengguna Indonesia, sesuai penilaian pipeline.`
    });
    page++;
  }
  if (v.trackers.length > 0) {
    claims.claims.push({ item_code: "ADS_NETWORK", evidence_page: page });
    pages.push({
      title: "5. Integrasi iklan / tracker",
      body: `Tracker terdeteksi dieksekusi di halaman: ${v.trackers.join(", ")}.
Catatan: klaim ini hanya lolos bila integrasi live yang dieksekusi \u2014 pipeline mencatat eksekusi dari tag yang dimuat halaman.`
    });
    page++;
  }
  return { claims, pages };
}
async function processPipelineJob(ctx, job) {
  const payload = JSON.parse(String(job.payload_json));
  const teamId = String(job.team_id);
  const jobId = String(job.id);
  const failWindowClosed = () => {
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify({ errors: [WINDOW_CLOSED_MESSAGE], code: "window_closed" }), nowIso(), jobId);
    ctx.db.query("UPDATE evidence_jobs SET status = 'failed', result_json = ? WHERE id = ?").run(JSON.stringify({ error: WINDOW_CLOSED_MESSAGE, code: "window_closed" }), jobId);
    audit(ctx, "system", "pipeline.window_closed", "queue_job", jobId, { seed: payload.seed });
  };
  if (!isWindowOpen(ctx)) {
    failWindowClosed();
    return;
  }
  try {
    const v = await verifySeed(payload.seed);
    const { claims, pages } = buildPackageFromVerification(v, teamId);
    const claimsBuf = Buffer.from(JSON.stringify(claims, null, 2));
    const dossierBuf = buildDossierPdf(pages, `Hackathon 303 -- Dossier ${payload.seed} -- SIMULASI`);
    ctx.db.query("UPDATE evidence_jobs SET status = 'done', result_json = ? WHERE id = ?").run(JSON.stringify({ verify: v, claims: claims.claims.map((c) => c.item_code) }), jobId);
    const receipt = enqueueSubmit(ctx, { claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, teamId, false, false);
    ctx.db.query("UPDATE queue_jobs SET receipt_json = ? WHERE id = ?").run(JSON.stringify({ chained_from_pipeline: jobId }), receipt.queue_id);
    ctx.db.query("UPDATE queue_jobs SET status = 'DONE', updated_at = ? WHERE id = ?").run(nowIso(), jobId);
    audit(ctx, "system", "pipeline.completed", "queue_job", jobId, { seed: payload.seed, chainedQueue: receipt.queue_id });
  } catch (e) {
    if (e instanceof WindowClosedError) {
      failWindowClosed();
      return;
    }
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify({ errors: [String(e)] }), nowIso(), String(job.id));
    audit(ctx, "system", "pipeline.failed", "queue_job", String(job.id), { error: String(e) });
  }
}
function startWorker(ctx) {
  const tick = async () => {
    try {
      const job = ctx.db.query("SELECT * FROM queue_jobs WHERE status = 'QUEUED' ORDER BY priority DESC, created_at ASC LIMIT 1").get();
      if (!job)
        return;
      if (String(job.kind) === "pipeline")
        await processPipelineJob(ctx, job);
      else
        await processSubmitJob(ctx, job);
    } catch (e) {
      console.error("[worker]", e);
    }
  };
  setInterval(() => void tick(), 1000);
  tick();
}

// src/ui.ts
function esc2(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
var THEME_INIT = `<script>(function(){try{var s=localStorage.getItem("ha26-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}})();</script>`;
var CSS = `
:root{color-scheme:light;--canvas:#fff;--panel:#fff;--panel-2:#f6f6f7;--line:#e2e2e3;--line-strong:#c2c2c4;--ink:#1b1b1f;--ink-2:#3c3c43;--ink-muted:#62626a;--ink-faint:#74747c;--accent:#f06292;--accent-strong:#a3215a;--accent-soft:#f9d5e5;--accent-fg:#fff;--solid:#1b1b1f;--solid-fg:#fff;--glow:#f0629221;--sh-card:0 1px 2px #1b1b1f0a,0 1px 0 #1b1b1f05;--sh-pop:0 2px 6px #1b1b1f0f,0 20px 44px -14px #1b1b1f3d}
.dark{color-scheme:dark;--canvas:#0a0a0a;--panel:#131313;--panel-2:#1c1c1c;--line:#262626;--line-strong:#3d3d3d;--ink:#f5f5f5;--ink-2:#d4d4d4;--ink-muted:#a1a1a1;--ink-faint:#8c8c8c;--accent:#f5f5f5;--accent-strong:#f5f5f5;--accent-soft:#242424;--accent-fg:#0a0a0a;--solid:#f5f5f5;--solid-fg:#0a0a0a;--glow:#ffffff0e;--sh-card:0 0 0 1px #0000;--sh-pop:0 20px 44px -14px #000000e6}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;background:var(--canvas);color:var(--ink);min-height:100vh}
a{color:var(--accent-strong);text-decoration:none}
a:hover{text-decoration:underline}
.tnum{font-variant-numeric:tabular-nums}
.muted{color:var(--ink-muted)}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px 48px}
/* top bar */
.topbar{border-bottom:1px solid var(--line);background:var(--canvas)}
.topbar-in{max-width:1120px;margin:0 auto;padding:14px 20px;display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.brand:hover{text-decoration:none}
.brand-mark{width:40px;height:40px;border-radius:12px;background:var(--accent);color:var(--accent-fg);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.brand-mark svg{width:22px;height:22px}
.brand-name{font-weight:700;font-size:17px;line-height:1.15;letter-spacing:-.01em;color:var(--ink);white-space:nowrap}
.brand-sub{font-size:12.5px;color:var(--ink-muted);line-height:1.2;white-space:nowrap}
.tabs{display:flex;align-items:center;gap:6px;margin:0 auto;overflow-x:auto;scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tab{display:inline-flex;align-items:center;gap:7px;padding:11px 18px;border-radius:999px;font-size:14.5px;font-weight:500;color:var(--ink-muted);white-space:nowrap;border:0;background:transparent;cursor:pointer}
@media(min-width:640px){.tab{padding:12px 20px}}
.tab:hover{text-decoration:none;color:var(--ink)}
.tab svg{width:17px;height:17px}
.tab.active{background:var(--accent-soft);color:var(--accent-strong);font-weight:600}
.topright{display:flex;align-items:center;gap:10px;margin-left:auto}
.team-chip{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:5px 12px 5px 5px;font-size:14px;font-weight:600;color:var(--ink)}
.team-chip:hover{text-decoration:none}
.team-av{width:28px;height:28px;border-radius:8px;background:var(--solid);color:var(--solid-fg);display:inline-flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700}
.theme-toggle{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:3px;gap:2px;background:var(--panel)}
.theme-toggle button{border:0;background:transparent;color:var(--ink-muted);width:30px;height:30px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.theme-toggle button svg{width:16px;height:16px}
.theme-toggle button.on{background:var(--solid);color:var(--solid-fg)}
/* hero */
.hero{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:24px;background:var(--panel);box-shadow:var(--sh-card);margin-top:22px}
.hero-glow{position:absolute;inset:0;background:radial-gradient(70% 90% at 88% 0%,var(--glow),transparent 70%);pointer-events:none}
.hero-in{position:relative;padding:28px 28px 24px}
.hero-team{display:flex;align-items:center;gap:14px}
.hero-av{width:56px;height:56px;border-radius:16px;background:var(--solid);color:var(--solid-fg);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;flex-shrink:0}
.hero-greet{font-size:14.5px;color:var(--ink-muted)}
.hero-name{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2}
.hero-points{margin-top:26px;display:grid;gap:24px;grid-template-columns:auto minmax(0,1fr);align-items:end}
.hero-points-label{font-size:14.5px;font-weight:500;color:var(--ink-muted)}
.bignum{font-size:72px;font-weight:600;line-height:1;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
@media(min-width:640px){.bignum{font-size:92px}}
.seg-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:14px}
.seg-head b{font-weight:600}
.seg-head .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-muted)}
.segments{margin-top:10px;display:grid;grid-template-columns:repeat(12,1fr);gap:4px}
.seg{height:10px;border-radius:999px;background:var(--line)}
.seg.on{background:var(--accent)}
.seg.held{background:var(--line-strong)}
.hero-note{margin-top:14px;font-size:14.5px;color:var(--ink-2)}
.hero-note b{font-weight:700;color:var(--ink)}
.gap-strip{margin-top:22px;border:1px solid var(--line);border-radius:18px;background:var(--panel);display:flex;align-items:center;gap:18px;padding:18px 20px;flex-wrap:wrap}
.gap-ring{flex-shrink:0}
.gap-text{min-width:0;flex:1}
.gap-title{font-size:16.5px;font-weight:700;letter-spacing:-.01em}
.gap-sub{font-size:13.5px;color:var(--ink-muted);margin-top:2px}
.btn-solid{display:inline-flex;align-items:center;gap:7px;background:var(--solid);color:var(--solid-fg);border:0;border-radius:999px;padding:11px 18px;font-size:14.5px;font-weight:600;cursor:pointer;white-space:nowrap}
.btn-solid:hover{text-decoration:none;opacity:.92}
.btn-ghost{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer;flex-shrink:0}
.btn-ghost svg{width:19px;height:19px}
.btn-ghost:hover{text-decoration:none}
/* stat cards \u2014 4 across, 2\xD72 on mobile. Polished follow-up Option B:
   tighter, shorter tiles on mobile (p-3, 27px values, 11px subs, gap-2);
   GLM 5.4 note: values in accent (pink light / white dark) so Rank vs
   points scan apart. */
.statgrid{margin-top:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
@media(max-width:700px){.statgrid{grid-template-columns:repeat(2,1fr)}}
@media(min-width:640px){.statgrid{gap:12px}}
.stat{border:1px solid var(--line);border-radius:22px;background:var(--panel);box-shadow:var(--sh-card);padding:12px 14px}
@media(min-width:640px){.stat{padding:20px}}
.stat-label{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ink-muted);font-weight:500}
@media(min-width:640px){.stat-label{font-size:14px}}
.stat-label svg{width:16px;height:16px;color:var(--accent)}
.stat-value{font-size:27px;font-weight:600;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums;color:var(--accent)}
@media(min-width:640px){.stat-value{font-size:32px;margin-top:8px}}
.stat-sub{font-size:11px;line-height:1.35;color:var(--ink-muted);margin-top:4px}
@media(min-width:640px){.stat-sub{font-size:12px;margin-top:8px}}
/* generic cards, tables, forms */
.card{border:1px solid var(--line);border-radius:22px;background:var(--panel);box-shadow:var(--sh-card);padding:18px 20px;margin-top:16px}
.card h2{font-size:17px;letter-spacing:-.01em;margin-bottom:8px}
.card h3{font-size:15px;margin:14px 0 6px}
h1.page-title{font-size:24px;letter-spacing:-.02em;margin:22px 0 4px}
.page-sub{color:var(--ink-muted);font-size:14.5px}
.section-title{font-size:18px;font-weight:700;letter-spacing:-.01em;margin:26px 0 4px}
table{border-collapse:collapse;width:100%;margin:8px 0 4px;font-size:14px}
th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-muted);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line)}
td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
.pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;background:var(--panel-2);color:var(--ink-2)}
.badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600}
.badge-counted{background:var(--accent-soft);color:var(--accent-strong)}
.badge-held{background:var(--panel-2);color:var(--ink-muted)}
.badge-other{background:var(--panel-2);color:var(--ink-faint)}
.row-own{background:var(--accent-soft)}
.pinned{position:sticky;bottom:12px;border:1px solid var(--line);border-radius:18px;background:var(--panel);box-shadow:var(--sh-pop);padding:14px 18px;margin-top:16px;font-size:14.5px}
input,select,textarea{font-size:15px;padding:9px 12px;border-radius:9px;border:1px solid var(--line-strong);background:var(--panel);color:var(--ink);width:100%;max-width:420px}
input[type=checkbox]{width:auto}
button{font-family:inherit}
pre{background:var(--panel-2);padding:18px;border-radius:12px;overflow:auto;font-size:13px;line-height:1.5;white-space:pre-wrap}
footer.site{margin-top:36px;padding-top:16px;border-top:1px solid var(--line);font-size:13px;color:var(--ink-muted);display:flex;gap:18px;flex-wrap:wrap}
footer.site a{color:var(--ink-muted)}
.tabpanel{display:none}
.tabpanel.show{display:block}
.empty{color:var(--ink-muted);font-size:14.5px;padding:10px 0}
.timeline-item{font-size:13.5px;color:var(--ink-muted);padding:9px 0;border-bottom:1px solid var(--line)}
.timeline-item:last-child{border-bottom:0}
.timeline-item b{color:var(--ink)}
`;
var ICONS = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6.5a1.5 1.5 0 0 0-3 0V11"/><path d="M15 10.5v-6a1.5 1.5 0 0 0-3 0v7"/><path d="M12 11.5V6a1.5 1.5 0 0 0-3 0v8"/><path d="M18 8a1.5 1.5 0 0 1 3 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a1.5 1.5 0 0 1 2.12-2.12L5 15.5"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11v17l-2.2-1.5-2.2 1.5-2.2-1.5-2.2 1.5-2.2-1.5z"/><path d="M9.4 11.2l1.9 1.9 3.5-3.9"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>'
};
function icon(name) {
  return ICONS[name];
}
var TABS = [
  { key: "overview", label: "Overview", icon: ICONS.grid },
  { key: "submissions", label: "Submissions", icon: ICONS.send },
  { key: "queue", label: "Queue", icon: ICONS.list },
  { key: "leaderboard", label: "Leaderboard", icon: ICONS.trophy }
];
function verdictBadge(v) {
  const cls = v === "DIHITUNG" ? "badge-counted" : v === "DITAHAN" ? "badge-held" : "badge-other";
  return `<span class="badge ${cls}">${esc2(v)}</span>`;
}
function fmtGap(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function greeting() {
  const h = parseInt(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date), 10);
  if (h < 11)
    return "Good morning";
  if (h < 15)
    return "Good afternoon";
  if (h < 19)
    return "Good evening";
  return "Good night";
}
function gapRing(remainingSec, totalSec = 300) {
  const frac = Math.max(0, Math.min(1, remainingSec / totalSec));
  const C = 2 * Math.PI * 28;
  const off = (C * (1 - frac)).toFixed(1);
  return `<svg class="gap-ring" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Gap ${fmtGap(remainingSec)}">
    <circle cx="32" cy="32" r="28" fill="none" stroke="var(--line)" stroke-width="5"/>
    <circle id="gap-arc" cx="32" cy="32" r="28" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off}" transform="rotate(-90 32 32)"/>
    <text x="32" y="36" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)" font-family="inherit" data-gap-text>${fmtGap(remainingSec)}</text>
  </svg>`;
}
function shell(opts) {
  const active = opts.active ?? "";
  const onDash = opts.onDashboard ?? false;
  const tabHref = (k) => onDash ? `#${k}` : `/dashboard#${k}`;
  const tabs = TABS.map((t) => `<a href="${tabHref(t.key)}" data-tab="${t.key}" class="tab${active === t.key ? " active" : ""}">${t.icon}${t.label}</a>`).join("");
  const chip = opts.teamChipValue !== undefined ? `<a class="team-chip" href="/dashboard"><span class="team-av">${esc2(String(opts.teamChipValue))}</span>ther12k</a>` : "";
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc2(opts.title)} \u2014 HackArena 2026</title>
<meta name="description" content="Hackathon submission-testing dashboard for team ther12k: points, receipts, verdicts and the live leaderboard.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
${THEME_INIT}<style>${CSS}</style></head>
<body>
<header class="topbar"><div class="topbar-in">
<a class="brand" href="/"><span class="brand-mark">${ICONS.logo}</span><span><span class="brand-name">HackArena 2026</span><br><span class="brand-sub">Submission testing</span></span></a>
<nav class="tabs">${tabs}</nav>
<div class="topright">${chip}<span class="theme-toggle" role="group" aria-label="Theme"><button type="button" data-theme-btn="light" aria-label="Light mode">${ICONS.sun}</button><button type="button" data-theme-btn="dark" aria-label="Dark mode">${ICONS.moon}</button></span></div>
</div></header>
<main class="wrap">${opts.body}</main>
<footer class="wrap" style="padding-top:0"><div class="site" style="margin-top:0"><span>Simulasi IMPHNEN 303 \u2014 server latihan, bukan portal asli. Skor di sini skor latihan.</span><a href="/rules">Aturan &amp; Skor</a><a href="/receipts">Receipt</a><a href="/api/v1/teams/me">API: teams/me</a></div></footer>
<script>
(function(){
  // theme toggle (key ha26-theme, same as the Arena design)
  function applyTheme(d){document.documentElement.classList.toggle("dark",d);try{localStorage.setItem("ha26-theme",d?"dark":"light")}catch(e){}
    document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-theme-btn")===(d?"dark":"light"))});}
  var saved=null;try{saved=localStorage.getItem("ha26-theme")}catch(e){}
  applyTheme(saved?saved==="dark":document.documentElement.classList.contains("dark"));
  document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.addEventListener("click",function(){applyTheme(b.getAttribute("data-theme-btn")==="dark")})});
  // dashboard tabs: show the panel matching location.hash, default overview
  var panels=document.querySelectorAll("[data-panel]");
  function showTab(){
    if(!panels.length)return;
    var h=(location.hash||"#overview").replace("#","");
    if(!document.querySelector('[data-panel="'+h+'"]'))h="overview";
    panels.forEach(function(p){p.classList.toggle("show",p.getAttribute("data-panel")===h)});
    document.querySelectorAll("[data-tab]").forEach(function(t){t.classList.toggle("active",t.getAttribute("data-tab")===h)});
  }
  window.addEventListener("hashchange",showTab);showTab();
  // gap countdown: ticks from the server-rendered remaining seconds
  var gap=document.querySelector("[data-gap-seconds]");
  if(gap){
    var left=parseInt(gap.getAttribute("data-gap-seconds"),10)||0;
    var C=2*Math.PI*28, arc=document.getElementById("gap-arc"), txt=document.querySelector("[data-gap-text]"),
        title=document.querySelector("[data-gap-title]"), sub=document.querySelector("[data-gap-sub]");
    function tick(){
      var m=String(Math.floor(Math.max(0,left)/60)).padStart(2,"0"), s=String(Math.max(0,left)%60).padStart(2,"0");
      if(txt)txt.textContent=m+":"+s;
      if(arc)arc.setAttribute("stroke-dashoffset",(C*(1-Math.max(0,Math.min(1,left/300)))).toFixed(1));
      if(left<=0){
        if(title)title.textContent="Ready to submit";
        if(sub)sub.textContent="Gap 5 menit sudah lewat \u2014 kirim submisi berikutnya.";
        clearInterval(iv);return;
      }
      left--;
    }
    var iv=setInterval(tick,1000);
  }
})();
</script>
</body></html>`;
}

// src/server.ts
var PORT = parseInt(process.env.PORT ?? "3000", 10);
var DATA_DIR = process.env.DATA_DIR ?? join2(import.meta.dir, "..", "data");
mkdirSync2(DATA_DIR, { recursive: true });
mkdirSync2(join2(DATA_DIR, "files"), { recursive: true });
var ctx = openStore(DATA_DIR);
seed(ctx);
var API_TOKEN = process.env.SIM_API_TOKEN ?? getSetting(ctx, "api_token", "");
if (!API_TOKEN) {
  API_TOKEN = `sim-${randomUUID2().slice(0, 12)}`;
  setSetting(ctx, "api_token", API_TOKEN);
}
console.log(`[sim] API token (login / Bearer): ${API_TOKEN}`);
var TEAM_ID = "ther12k";
var BOOTSTRAP_SEEDED = ensureBootstrapKey(ctx, TEAM_ID);
console.log(`[sim] API keys: bootstrap ${BOOTSTRAP_SEEDED ? "seeded" : "not set / already present"}; Google OAuth ${googleConfig() ? "configured" : "NOT configured (set GOOGLE_CLIENT_ID/SECRET \u2014 see docs/google-oauth-setup.md)"}`);
var FICTIONAL_SCORES = {
  "tim-fiksi-01": 132.4,
  "tim-fiksi-02": 121,
  "tim-fiksi-03": 98.5,
  "tim-fiksi-04": 76.2,
  "tim-fiksi-05": 54
};
var json = (data, status = 200, extraHeaders = {}) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: { "content-type": "application/json", ...extraHeaders }
});
var err = (status, code, message, extra = {}) => json({ error: code, message, ...extra }, status);
var windowClosedErr = () => err(422, "window_closed", WINDOW_CLOSED_MESSAGE);
function cookies(req) {
  const out = {};
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0)
      out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function authInfo(req) {
  const h = req.headers.get("authorization") ?? "";
  if (h === `Bearer ${API_TOKEN}`)
    return { kind: "operator" };
  if (h.startsWith("Bearer ")) {
    const v = verifyApiKey(ctx, h.slice("Bearer ".length));
    if (v.ok)
      return { kind: "apikey", scope: v.meta.scope, keyId: v.meta.id };
  }
  const c = cookies(req);
  if (c.sim_token === API_TOKEN)
    return { kind: "operator" };
  if (c[SESSION_COOKIE]) {
    const email = validateSession(ctx, c[SESSION_COOKIE]);
    if (email)
      return { kind: "session", email };
  }
  return null;
}
function authed(req) {
  return authInfo(req) !== null;
}
function isOperator(req) {
  return authInfo(req)?.kind === "operator";
}
function teamClaimCount() {
  const row = ctx.db.query("SELECT COUNT(*) c FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ?").get(TEAM_ID);
  return row.c;
}
function page(title, body, active = "", onDashboard = false) {
  return new Response(shell({ title, body, active, onDashboard, teamChipValue: teamClaimCount() }), {
    headers: { "content-type": "text/html; charset=utf-8" }
  });
}
async function readPackage(req) {
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const form = await req.formData();
    const claimsFile = form.get("claims.json") ?? form.get("claims");
    const dossierFile = form.get("dossier.pdf") ?? form.get("dossier");
    const combined = String(form.get("combined") ?? "") === "1" || String(form.get("combined") ?? "") === "true";
    if (!(claimsFile instanceof File) || !(dossierFile instanceof File)) {
      return { error: err(400, "missing_files", "Kirim claims.json dan dossier.pdf sebagai multipart (field claims.json + dossier.pdf).") };
    }
    return {
      claimsBuf: Buffer.from(await claimsFile.arrayBuffer()),
      dossierBuf: Buffer.from(await dossierFile.arrayBuffer()),
      combined
    };
  }
  try {
    const body = await req.json();
    if (!body.claims || !body.dossier_base64) {
      return { error: err(400, "missing_files", "Kirim {claims, dossier_base64} sebagai JSON, atau multipart claims.json + dossier.pdf.") };
    }
    return {
      claimsBuf: Buffer.from(JSON.stringify(body.claims)),
      dossierBuf: Buffer.from(body.dossier_base64, "base64"),
      combined: body.combined === true
    };
  } catch {
    return { error: err(400, "bad_body", "Body tidak bisa dibaca (multipart atau JSON).") };
  }
}
function submissionsList(teamId) {
  return ctx.db.query("SELECT * FROM submissions WHERE team_id = ? ORDER BY accepted_at DESC, submitted_at DESC").all(teamId);
}
function leaderboardRows() {
  const rows = [];
  const teams = ctx.db.query("SELECT id, name, status FROM teams").all();
  for (const t of teams) {
    if (t.status === "fictional") {
      rows.push({ team: t.name, score: FICTIONAL_SCORES[t.id] ?? 0, submissions: 20 + t.id.charCodeAt(9) % 8, clusters: 12, fictional: true, pending: 0 });
    } else {
      const pending = ctx.db.query("SELECT COALESCE(SUM(c.points_awarded),0) s FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? AND c.verdict = 'DITAHAN'").get(t.id);
      const held = ctx.db.query("SELECT COUNT(*) c FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? AND c.verdict = 'DITAHAN'").get(t.id);
      rows.push({
        team: t.name,
        score: teamTotal(ctx, t.id),
        submissions: teamSubmissionCount(ctx, t.id),
        clusters: teamClusterCount(ctx, t.id),
        fictional: false,
        pending: held.c
      });
    }
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
}
var app = new Elysia().onError(({ error, request }) => {
  const status = error?.status;
  const errCode = error?.code;
  if (status === 404 || errCode === "not-found" || errCode === "NOT_FOUND") {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/v1")) {
      if (!authed(request))
        return err(401, "unauthorized", "Butuh Authorization: Bearer <token> atau cookie login.");
      return err(404, "not_found", `Rute API tidak dikenal: ${request.method} ${url.pathname.slice("/api/v1".length) || "/"}`);
    }
    return page("Tidak ditemukan", `<h1 class="page-title">404</h1><p class="page-sub">Halaman tidak ditemukan. <a href="/">Kembali ke beranda</a>.</p>`);
  }
}).get("/", () => {
  const rows = leaderboardRows();
  const mine = rows.findIndex((r) => r.team === "ther12k") + 1;
  return page("Beranda", `<h1 class="page-title">Simulasi Server Submisi IMPHNEN 303</h1>
        <p class="page-sub">Portal latihan yang meniru portal asli 6 Desember 2026 \u2014 format submisi, aturan skor, status judging, dan leaderboard yang sama \u2014 ditambah perbaikan yang tidak dimiliki portal asli: <b>antrian submit</b> (tidak ada lagi 503 saat submit), pre-flight sebelum gap terbuang, dan antrian laporan kualitas pasca-jendela.</p>
        <div class="card"><b>Status tim ther12k:</b> skor <b>${rows.find((r) => r.team === "ther12k")?.score ?? 0}</b> \u2014 peringkat ${mine || "\u2014"} dari ${rows.length} tim (latihan).<br>
        <span class="muted">Jendela latihan ditutup ${esc2(getSetting(ctx, "window_close_at", ""))} WIB. Skor di sini adalah skor latihan, bukan skor panitia.</span></div>
        <div class="card"><b>Cara mencoba submit:</b> buka <a href="/submit">Submit</a>, unggah claims.json + dossier.pdf. Server menjawab <b>202 Accepted</b> + posisi antrian \u2014 lalu judging berjalan async. Pantau di <a href="/dashboard#queue">Antrian</a> dan <a href="/dashboard">Dashboard</a>.<br><br><a class="btn-solid" href="/submit">+ New submission</a></div>
        <div class="card"><b>Yang sudah dibangun (Fase 1 + 2):</b> scoring engine deterministik (12 langkah, sampel komite = 20 poin \u2014 teruji), judge deterministik, lifecycle + gap ${GAP_SECONDS} detik, antrian submit (202, bukan 503), pre-flight, pipeline kandidat \u2192 verifikasi \u2192 generate \u2192 antrian \u2192 receipt, leaderboard + baris posisi sendiri yang menempel.</div>
        <div class="card"><b>Belum dibangun (Fase 3\u20134):</b> cluster engine + trace gateway + recorded/model judge, konsol auditor, dashboard ketidaksepakatan judge, antrian laporan kualitas, mode replay/what-if, dan golden replay offline.</div>`);
}).get("/rules", () => {
  const rows = Object.values(REGISTRY).map((d) => `<tr><td><b>${d.code}</b></td><td>${d.points}</td><td>${d.cls}</td><td>${esc2(d.what)}</td></tr>`).join("");
  return page("Aturan & Skor", `<h1 class="page-title">Aturan &amp; Skor</h1>
        <p class="page-sub">Urutan scoring bersifat normatif (12 langkah): eligible \u2192 milestone aksi \u2192 gate \u2192 cap info dasar (8) \u2192 subtotal \u2192 cap klaster (20) \u2192 kredit konfirmasi (\xD70.1, maks 5) \u2192 pengali urutan klaster (klaster 1\u20134 \xD71.0, ke-5+ \xD70.5) \u2192 pengali urutan submisi (1\u201360 \xD71.0, ke-61+ \xD70.5) \u2192 penalti (\u22122 per temuan palsu terkonfirmasi auditor) \u2192 pembulatan 1 desimal (half-up). Diskon \xD70.5 <b>tidak</b> menumpuk secara default (<code>stack_discounts=false</code>).</p>
        <p class="muted" style="margin-top:10px">Interpretasi yang didokumentasikan: submisi yang membawa klaim KLASTER_* mengatribusikan SELURUH subtotalnya ke klaster untuk keperluan cap 20 \u2014 ini satu-satunya bacaan yang membuat sampel komite (nominal 29) menjadi 20. Pemotongan cap diatribusikan ke klaim dalam urutan claims.json terbalik.</p>
        <div class="card"><table><tr><th>Kode</th><th>Poin</th><th>Kelas</th><th>Syarat</th></tr>${rows}</table></div>
        <p class="muted" style="margin-top:12px">Gap ${GAP_SECONDS} detik dimulai <b>saat acceptance</b> saja (bukan saat upload/antri). DITAHAN = 0 sementara, tidak masuk cap/gate/pengali. TIDAK VALID \u2260 TIDAK DIHITUNG. DEEP_* (10 kode) tidak diterima portal \u2014 hanya di antrian laporan kualitas pasca-jendela (Fase 3).</p>`);
}).get("/dashboard", ({ request }) => {
  if (!authed(request)) {
    return page("Login", `<h1 class="page-title">Login</h1><p class="page-sub">Masuk dengan Gmail atau token operator:</p><div class="card"><p style="margin-bottom:12px"><a class="btn-solid" href="/auth/google">Masuk dengan Gmail</a></p><p class="muted" style="margin-bottom:12px">Login Gmail memakai akun Google (OAuth 2.0). Token operator tetap bisa dipakai di bawah.</p><form method="post" action="/auth/login"><input name="token" type="password" placeholder="sim-..." style="width:280px"><br><br><button class="btn-solid" type="submit">Masuk dengan token</button></form></div>`);
  }
  const auth = authInfo(request);
  const sessionLine = auth?.kind === "session" ? `<p class="muted">Login sebagai ${esc2(auth.email)} (Gmail) \xB7 <a href="/auth/logout">Keluar</a></p>` : "";
  const subs = submissionsList(TEAM_ID);
  const total = teamTotal(ctx, TEAM_ID);
  const rows = leaderboardRows();
  const rank = rows.findIndex((r) => r.team === "ther12k") + 1;
  const gapWait = gapWaitSeconds(ctx, TEAM_ID);
  const key = ctx.db.query("SELECT * FROM api_keys WHERE team_id = ?").get(TEAM_ID);
  const notices = ctx.db.query("SELECT * FROM notices ORDER BY published_at DESC").all();
  const queue = ctx.db.query("SELECT * FROM queue_jobs WHERE status IN ('QUEUED','ACCEPTED') ORDER BY priority DESC, created_at ASC").all();
  const events = ctx.db.query("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 15").all();
  const allClaims = ctx.db.query("SELECT c.verdict, c.verdict_reason FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? ORDER BY c.rowid").all(TEAM_ID);
  const counted = allClaims.filter((c) => c.verdict === "DIHITUNG").length;
  const heldClaims = allClaims.filter((c) => c.verdict === "DITAHAN");
  const heldWithReply = heldClaims.filter((c) => c.verdict_reason && c.verdict_reason.trim()).length;
  const segments = allClaims.map((c) => `<span class="seg${c.verdict === "DIHITUNG" ? " on" : c.verdict === "DITAHAN" ? " held" : ""}"></span>`).join("");
  const above = rank > 1 ? rows[rank - 2] : null;
  const need = above ? Math.round((above.score - total) * 10) / 10 : 0;
  const heroNote = above && above.score > total ? `Rank #${rank - 1} holds <b>${above.score}</b> points. You need <b>${need}</b> more to move above it.` : above ? `You are level with rank #${rank - 1} at <b>${above.score}</b> points.` : `You lead the board \u2014 #1 of ${rows.length}.`;
  const inFlight = ctx.db.query("SELECT * FROM queue_jobs WHERE team_id = ? AND status IN ('QUEUED','ACCEPTED','JUDGING') ORDER BY created_at DESC").all(TEAM_ID);
  const latestAccepted = subs.find((s) => s.accepted_at);
  const gapReceipt = latestAccepted ? String(latestAccepted.queue_receipt_id ?? latestAccepted.id) : "\u2014";
  const subsRows = subs.length ? `<table><tr><th>ID</th><th>Seed</th><th>Status</th><th>Poin</th><th>Update</th></tr>${subs.map((s) => `<tr><td><a href="/submissions/${esc2(String(s.id))}">${esc2(String(s.id))}</a></td><td>${esc2(String(s.seed_domain))}</td><td>${esc2(String(s.status))}</td><td class="tnum">${s.provisional_points ?? 0}</td><td>${s.update_count}/5</td></tr>`).join("")}</table>` : `<p class="empty">Belum ada submisi. <a href="/submit">Kirim yang pertama</a>.</p>`;
  const queueRows = queue.length ? `<table><tr><th>Antrian</th><th>Seed</th><th>Status</th><th>Prioritas</th></tr>${queue.map((q) => `<tr><td>${esc2(String(q.id))}</td><td>${esc2(String(q.seed_domain))}</td><td>${esc2(String(q.status))}</td><td>${esc2(String(q.priority))}</td></tr>`).join("")}</table>` : `<p class="empty">Antrian kosong.</p>`;
  const lbRows = rows.map((r, i) => `<tr class="${r.team === "ther12k" ? "row-own" : ""}"><td class="tnum">${i + 1}</td><td>${esc2(r.team)}${r.fictional ? ' <span class="pill">fiksi</span>' : ""}</td><td class="tnum"><b>${r.score}</b></td><td class="tnum">${r.submissions}</td><td class="tnum">${r.clusters}</td><td>${r.pending ? `${r.pending} DITAHAN` : "\u2014"}</td></tr>`).join("");
  const pinned = rank >= 1 ? `<div class="pinned"><b>Posisi kamu:</b> #${rank} \u2014 ther12k \u2014 <b>${rows[rank - 1].score}</b> poin (${rows[rank - 1].submissions} submisi, ${rows[rank - 1].clusters} klaster)</div>` : "";
  return page("Dashboard", `<div class="tabpanel show" data-panel="overview">
        ${sessionLine}
        <section class="hero"><div class="hero-glow"></div><div class="hero-in">
          <div class="hero-team"><span class="hero-av">${allClaims.length}</span><div><p class="hero-greet">${greeting()}</p><h1 class="hero-name">ther12k</h1></div></div>
          <div class="hero-points"><div><p class="hero-points-label">Points counted</p><p class="bignum tnum">${total}</p></div>
          <div><div class="seg-head"><span><b>${counted}</b> of ${allClaims.length} claims counted</span><span class="mono">${counted}/${allClaims.length}</span></div>
          ${allClaims.length ? `<div class="segments">${segments}</div>` : `<p class="empty">Belum ada klaim \u2014 kirim submisi pertama.</p>`}
          <p class="hero-note">${heroNote}</p></div></div>
          <div class="gap-strip" data-gap-seconds="${gapWait}">${gapRing(gapWait)}
            <div class="gap-text"><p class="gap-title" data-gap-title>${gapWait > 0 ? `Next submission opens in ${fmtGap(gapWait)}` : "Ready to submit"}</p>
            <p class="gap-sub" data-gap-sub>${gapWait > 0 ? `${GAP_SECONDS}-second gap running since receipt ${esc2(gapReceipt)}.` : `Gap ${GAP_SECONDS} detik sudah lewat \u2014 kirim submisi berikutnya.`}</p></div>
            <a class="btn-solid" href="/submit">+ New submission</a><a class="btn-ghost" href="/leaderboard" aria-label="Leaderboard">${icon("trophy")}</a></div>
        </div></section>
        <div class="statgrid">
          <div class="stat"><p class="stat-label">${icon("trophy")} Rank</p><p class="stat-value tnum">#${rank || "\u2014"}</p><p class="stat-sub">of ${rows.length} teams</p></div>
          <div class="stat"><p class="stat-label">${icon("check")} DIHITUNG</p><p class="stat-value tnum">${counted}</p><p class="stat-sub">counted toward points</p></div>
          <div class="stat"><p class="stat-label">${icon("hand")} DITAHAN</p><p class="stat-value tnum">${heldClaims.length}</p><p class="stat-sub">${heldClaims.length ? `${heldWithReply} has a judge reply` : "no held claims"}</p></div>
          <div class="stat"><p class="stat-label">In testing</p><p class="stat-value tnum">${inFlight.length}</p><p class="stat-sub">${inFlight.length ? `receipt ${esc2(String(inFlight[0].id))}` : "no active receipt"}</p></div>
        </div>
        <div class="card"><b>Kunci AI:</b> ${esc2(String(key?.masked ?? ""))} (${esc2(String(key?.provider ?? ""))}) \u2014 kedaluwarsa ${esc2(String(key?.expires_at ?? ""))} \xB7 limit ${esc2(String(key?.rpm_limit ?? ""))}/menit \xB7 <a href="/api/v1/teams/me/ai-usage">log pemakaian</a><br>
        <span class="muted">Skor <b>${total}</b> \xB7 Submisi ${teamSubmissionCount(ctx, TEAM_ID)} (slot penuh-poin: 60) \xB7 Klaster ${teamClusterCount(ctx, TEAM_ID)} (penuh: 4) \xB7 Jendela latihan ditutup ${esc2(getSetting(ctx, "window_close_at", ""))} WIB</span></div>
        <h2 class="section-title">Pengumuman</h2>${notices.map((n) => `<div class="card"><b>${esc2(String(n.title))}</b><br>${esc2(String(n.body))}</div>`).join("")}
        <h2 class="section-title">Timeline</h2><div class="card">${events.map((e) => `<div class="timeline-item">${esc2(String(e.created_at))} \u2014 <b>${esc2(String(e.action))}</b> ${esc2(String(e.entity_id))}</div>`).join("")}</div>
      </div>
      <div class="tabpanel" data-panel="submissions">
        <h1 class="page-title">Submissions</h1><p class="page-sub">Semua submisi tim ther12k. Klik ID untuk per-claim verdicts + jejak skor.</p>
        <div class="card">${subsRows}<p style="margin-top:10px"><a href="/receipts">Lihat receipt \u2192</a></p></div>
      </div>
      <div class="tabpanel" data-panel="queue">
        <h1 class="page-title">Queue</h1><p class="page-sub">Submit bersifat antrian: upload diterima langsung (202), judging/scoring berjalan async. Posisi dan ETA terlihat di sini \u2014 tidak ada halaman error saat beban tinggi.</p>
        <div class="card">${queueRows}<p style="margin-top:10px"><a href="/queue">Riwayat antrian lengkap (30 terakhir) \u2192</a></p></div>
      </div>
      <div class="tabpanel" data-panel="leaderboard">
        <h1 class="page-title">Leaderboard (latihan)</h1><p class="page-sub">Poin DITAHAN ditampilkan terpisah \u2014 bukan sebagai kegagalan 0 poin. Tim fiksi hanya untuk latihan.</p>
        <div class="card"><table><tr><th>#</th><th>Tim</th><th>Skor</th><th>Submisi</th><th>Klaster</th><th>Tertahan</th></tr>${lbRows}</table></div>
        ${pinned}
      </div>`, "overview", true);
}).get("/submit", () => page("Submit", `<h1 class="page-title">Submit paket</h1>
        <p class="page-sub">Unggah <b>claims.json</b> + <b>dossier.pdf</b>. Server menjawab <b>202 Accepted</b> beserta posisi antrian \u2014 judging dan scoring berjalan async. Tidak ada 503 saat submit, walau antrean panjang.</p>
        <div class="card"><form method="post" action="/api/v1/submissions" enctype="multipart/form-data">
          <p style="margin-bottom:12px">claims.json<br><input type="file" name="claims.json" accept=".json" required></p>
          <p style="margin-bottom:12px">dossier.pdf<br><input type="file" name="dossier.pdf" accept=".pdf" required></p>
          <p style="margin-bottom:14px"><label><input type="checkbox" name="combined" value="1"> Paket gabungan (best submission \u2014 beberapa domain dalam satu claims.json, kode item boleh berulang)</label></p>
          <p><button class="btn-solid" type="submit">Kirim ke antrian</button></p>
        </form></div>
        <p class="muted" style="margin-top:12px">Atau via curl dengan API key / token operator: <code>curl -X POST /api/v1/submissions -H "Authorization: Bearer ajr_..." -F claims.json=@claims.json -F dossier.pdf=@dossier.pdf</code> \u2014 buat API key lewat <code>POST /api/v1/admin/api-keys</code> (butuh token operator).</p>
        <p class="muted">Pre-flight berjalan sebelum gap terbuang: ai_used placeholder, found_at basi, dan klaim EVID_ACTIVE/EVID_FINGERPRINT berbasis teks saja akan ditolak \u2014 tanpa menghabiskan gap.</p>`)).get("/leaderboard", () => {
  const rows = leaderboardRows();
  const mine = rows.findIndex((r) => r.team === "ther12k");
  const body = rows.map((r, i) => `<tr class="${r.team === "ther12k" ? "row-own" : ""}"><td class="tnum">${i + 1}</td><td>${esc2(r.team)}${r.fictional ? ' <span class="pill">fiksi</span>' : ""}</td><td class="tnum"><b>${r.score}</b></td><td class="tnum">${r.submissions}</td><td class="tnum">${r.clusters}</td><td>${r.pending ? `${r.pending} DITAHAN` : "\u2014"}</td></tr>`).join("");
  const pinned = mine >= 0 ? `<div class="pinned"><b>Posisi kamu:</b> #${mine + 1} \u2014 ther12k \u2014 <b>${rows[mine].score}</b> poin (${rows[mine].submissions} submisi, ${rows[mine].clusters} klaster)</div>` : "";
  return page("Leaderboard", `<h1 class="page-title">Leaderboard (latihan)</h1><p class="page-sub">Poin DITAHAN ditampilkan terpisah \u2014 bukan sebagai kegagalan 0 poin. Tim fiksi hanya untuk latihan.</p><div class="card"><table><tr><th>#</th><th>Tim</th><th>Skor</th><th>Submisi</th><th>Klaster</th><th>Tertahan</th></tr>${body}</table></div>${pinned}`, "leaderboard");
}).get("/queue", () => {
  const jobs = ctx.db.query("SELECT * FROM queue_jobs ORDER BY created_at DESC LIMIT 30").all();
  return page("Antrian", `<h1 class="page-title">Antrian submit</h1><p class="page-sub">Submit bersifat antrian: upload diterima langsung (202), judging/scoring berjalan async. Posisi dan ETA terlihat di sini \u2014 tidak ada halaman error saat beban tinggi.</p>
        <div class="card"><table><tr><th>ID</th><th>Jenis</th><th>Seed</th><th>Status</th><th>Prioritas</th><th>Submisi</th></tr>${jobs.map((j) => `<tr><td>${esc2(String(j.id))}</td><td>${esc2(String(j.kind))}</td><td>${esc2(String(j.seed_domain))}</td><td>${esc2(String(j.status))}</td><td>${esc2(String(j.priority))}</td><td>${j.submission_id ? `<a href="/submissions/${esc2(String(j.submission_id))}">${esc2(String(j.submission_id))}</a>` : "\u2014"}</td></tr>`).join("")}</table></div>`, "queue");
}).get("/receipts", () => {
  const subs = submissionsList(TEAM_ID).filter((s) => s.accepted_at);
  return page("Receipt", `<h1 class="page-title">Receipt</h1><p class="page-sub">Receipt diterbitkan saat acceptance \u2014 bukti submisi itu ada.</p>
        <div class="card"><table><tr><th>Submisi</th><th>Seed</th><th>Diterima</th><th>Poin provisional</th><th>Update</th></tr>${subs.map((s) => `<tr><td><a href="/submissions/${esc2(String(s.id))}">${esc2(String(s.id))}</a></td><td>${esc2(String(s.seed_domain))}</td><td>${esc2(String(s.accepted_at))}</td><td class="tnum">${s.provisional_points ?? 0}</td><td>${s.update_count}/5</td></tr>`).join("")}</table></div>`, "submissions");
}).get("/submissions/:id", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id);
  if (!sub)
    return page("Tidak ditemukan", `<h1>Submisi ${esc2(id)} tidak ditemukan.</h1>`);
  const claims = ctx.db.query("SELECT * FROM claims WHERE submission_id = ? ORDER BY rowid").all(id);
  const trace = sub.score_trace_json ? JSON.parse(String(sub.score_trace_json)) : null;
  return page(`Submisi ${id}`, `<h1 class="page-title">${esc2(String(sub.seed_domain))} \u2014 ${esc2(String(sub.id))}</h1>
        <div class="card">Status: <b>${esc2(String(sub.status))}</b> \xB7 Poin provisional: <b>${sub.provisional_points ?? 0}</b> \xB7 Update: ${sub.update_count}/5 \xB7 Diterima: ${esc2(String(sub.accepted_at ?? "\u2014"))}<br>
        <span class="muted">Dossier: ${esc2(String(sub.dossier_hash ?? ""))} \xB7 ${sub.dossier_pages} halaman \xB7 ai_used: ${esc2(String(sub.ai_used ?? ""))}</span></div>
        <h2 class="section-title">Klaim</h2><div class="card"><table><tr><th>Kode</th><th>Hal.</th><th>Verdict</th><th>Poin</th><th>Alasan</th></tr>
        ${claims.map((c) => `<tr><td><b>${esc2(String(c.item_code))}</b></td><td class="tnum">${c.evidence_page}</td><td>${verdictBadge(String(c.verdict))}</td><td class="tnum">${c.points_awarded ?? 0}</td><td>${esc2(String(c.verdict_reason ?? c.score_reason ?? ""))}</td></tr>`).join("")}</table></div>
        ${trace ? `<h2 class="section-title">Jejak skor (per langkah)</h2><pre>${esc2(trace.steps?.join(`
`) ?? "")}

${trace.trace?.map((t) => `${t.item_code}: ${t.verdict_in} -> ${t.verdict_out}, ${t.counted_points} poin \u2014 ${t.reason}`).join(`
`) ?? ""}</pre>` : `<p class="empty">Jejak skor muncul setelah judging selesai.</p>`}`, "submissions");
}).get("/files/*", ({ request, params }) => {
  if (!authed(request))
    return err(401, "unauthorized", "Butuh token.");
  const name = decodeURIComponent(params["*"]);
  const full = join2(DATA_DIR, "files", name);
  if (!existsSync2(full) || name.includes(".."))
    return err(404, "not_found", "File tidak ditemukan.");
  return new Response(readFileSync2(full), { headers: { "content-type": name.endsWith(".pdf") ? "application/pdf" : "application/json" } });
}).post("/auth/login", async ({ request }) => {
  const form = await request.formData().catch(() => null);
  const token = form?.get("token");
  if (token === API_TOKEN) {
    return new Response(null, { status: 303, headers: { "set-cookie": `sim_token=${API_TOKEN}; Path=/; HttpOnly`, location: "/dashboard" } });
  }
  return page("Login", `<h1>Login</h1><p class="bad">Token salah.</p><a href="/dashboard">Coba lagi</a>`);
}).get("/auth/google", () => {
  const cfg = googleConfig();
  if (!cfg) {
    const redirectUri = `${(process.env.PUBLIC_BASE_URL ?? "https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech").replace(/\/$/, "")}/auth/google/callback`;
    return page("Login Gmail belum disiapkan", `<h1 class="page-title">Login Gmail belum disiapkan</h1><p class="page-sub">Google OAuth belum dikonfigurasi di server ini (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET belum diset).</p><div class="card">Langkahnya ada di <code>docs/google-oauth-setup.md</code> di repo: buat OAuth client di Google Cloud Console, set Authorized redirect URI ke <code>${esc2(redirectUri)}</code>, lalu isi env di server dan restart.<br><br>Sementara itu, login pakai token operator.<br><br><a class="btn-solid" href="/dashboard">Kembali ke login</a></div>`);
  }
  const state = newOAuthState();
  return new Response(null, {
    status: 303,
    headers: { "set-cookie": `oauth_state=${state}; Path=/; HttpOnly; Max-Age=600`, location: buildGoogleAuthUrl(cfg, state) }
  });
}).get("/auth/google/callback", async ({ request }) => {
  const url = new URL(request.url);
  const cfg = googleConfig();
  if (!cfg)
    return page("Login gagal", `<h1>Login gagal</h1><p>Google OAuth belum dikonfigurasi.</p><a href="/dashboard">Kembali</a>`);
  const errParam = url.searchParams.get("error");
  if (errParam)
    return page("Login gagal", `<h1>Login gagal</h1><p>Google menolak login: ${esc2(errParam)}.</p><a href="/dashboard">Kembali</a>`);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!state || !code || cookies(request).oauth_state !== state) {
    return page("Login gagal", `<h1>Login gagal</h1><p>State OAuth tidak cocok atau kedaluwarsa \u2014 coba login lagi dari awal.</p><a href="/dashboard">Kembali</a>`);
  }
  try {
    const tokens = await exchangeCodeForTokens(cfg, code);
    const u = await fetchGoogleUserinfo(tokens.access_token);
    if (!emailAllowed(cfg, u.email)) {
      audit(ctx, "google", "login.denied", "user", u.email, {});
      return page("Login ditolak", `<h1>Login ditolak</h1><p>Akun ${esc2(u.email)} tidak ada di daftar yang diizinkan (GOOGLE_ALLOWED_EMAILS).</p><a href="/dashboard">Kembali</a>`);
    }
    upsertGoogleUser(ctx, { google_sub: u.sub, email: u.email, name: u.name, picture: u.picture });
    const sess = createSession(ctx, u.email);
    audit(ctx, u.email, "login.google", "user", u.email, {});
    return new Response(null, {
      status: 303,
      headers: {
        "set-cookie": `${SESSION_COOKIE}=${sess.id}; Path=/; HttpOnly; Max-Age=${SESSION_TTL_SECONDS}`,
        location: "/dashboard"
      }
    });
  } catch (e) {
    return page("Login gagal", `<h1>Login gagal</h1><p>${esc2(String(e))}</p><a href="/dashboard">Coba lagi</a>`);
  }
}).get("/auth/logout", ({ request }) => {
  const c = cookies(request);
  if (c[SESSION_COOKIE])
    deleteSession(ctx, c[SESSION_COOKIE]);
  return new Response(null, { status: 303, headers: { "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0`, location: "/" } });
}).group("/api/v1", (api) => api.post("/ai/chat/completions", async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const failRate = parseFloat(process.env.MOCK_FAIL_RATE ?? "0");
  const failed = Math.random() < failRate;
  ctx.db.query("INSERT INTO ai_usage (id, api_key_id, team_id, model, provider, status, tokens, seed_domain, submission_id, recorded, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(newId(), "key-ther12k-netra", TEAM_ID, body.model ?? "mock-gateway", "Netra", failed ? "failed" : "success", failed ? 0 : 120, body.seed ?? null, null, 0, nowIso());
  if (failed)
    return err(503, "provider_unavailable", "Mock provider mengembalikan 503 (latihan flapping). Percobaan tetap tercatat di log.");
  return json({ id: `chatcmpl-mock-${randomUUID2().slice(0, 8)}`, object: "chat.completion", choices: [{ message: { role: "assistant", content: "[mock gateway] trace tercatat." } }] });
}).guard({
  beforeHandle: ({ request }) => {
    const a = authInfo(request);
    if (!a)
      return err(401, "unauthorized", "Butuh Authorization: Bearer <token> atau cookie login.");
    if (request.method !== "GET" && a.kind === "apikey" && a.scope === "read") {
      return err(403, "insufficient_scope", "API key ini hanya read (GET). Pakai key scope submit atau token operator.");
    }
  }
}).post("/admin/api-keys", async ({ request }) => {
  if (!isOperator(request))
    return err(403, "forbidden", "Hanya operator yang boleh membuat API key.");
  const body = await request.json().catch(() => ({}));
  const scope = body.scope === "read" ? "read" : "submit";
  const { meta, key } = createApiKey(ctx, { label: body.label ?? "unnamed", scope, teamId: TEAM_ID, expiresAt: body.expires_at ?? null });
  return json({ ...meta, key, note: "Simpan key ini sekarang \u2014 plaintext tidak akan ditampilkan lagi." }, 201);
}).get("/admin/api-keys", ({ request }) => {
  if (!isOperator(request))
    return err(403, "forbidden", "Hanya operator.");
  return json({ keys: listApiKeys(ctx) });
}).post("/admin/api-keys/:id/revoke", ({ request, params }) => {
  if (!isOperator(request))
    return err(403, "forbidden", "Hanya operator.");
  const ok = revokeApiKey(ctx, decodeURIComponent(params.id));
  if (!ok)
    return err(404, "not_found", "API key tidak ditemukan.");
  return json({ ok: true });
}).get("/teams/me", () => {
  const team = ctx.db.query("SELECT * FROM teams WHERE id = ?").get(TEAM_ID);
  return json({
    team,
    score: teamTotal(ctx, TEAM_ID),
    rank: leaderboardRows().findIndex((r) => r.team === "ther12k") + 1,
    submissions_used: teamSubmissionCount(ctx, TEAM_ID),
    clusters_counted: teamClusterCount(ctx, TEAM_ID),
    gap_wait_seconds: gapWaitSeconds(ctx, TEAM_ID),
    window_close_at: getSetting(ctx, "window_close_at", "")
  });
}).get("/teams/me/api-key", () => {
  const key = ctx.db.query("SELECT * FROM api_keys WHERE team_id = ?").get(TEAM_ID);
  return json(key);
}).get("/teams/me/ai-usage", () => {
  const rows = ctx.db.query("SELECT * FROM ai_usage WHERE team_id = ? ORDER BY created_at DESC LIMIT 50").all(TEAM_ID);
  return json({ usage: rows });
}).get("/candidates", () => json({ candidates: ctx.db.query("SELECT * FROM candidates ORDER BY created_at DESC").all() })).post("/candidates/import", async ({ request }) => {
  const body = await request.json();
  const ids = [];
  for (const d of body.domains ?? []) {
    const id = newId();
    ctx.db.query("INSERT OR IGNORE INTO candidates (id, domain, source, status, created_at) VALUES (?, ?, ?, ?, ?)").run(id, d.toLowerCase(), body.source ?? "import", "new", nowIso());
    ids.push(id);
  }
  return json({ imported: ids.length, ids });
}).post("/evidence-jobs", async ({ request }) => {
  const body = await request.json();
  if (!body.seed_domain)
    return err(400, "missing_seed", "seed_domain wajib.");
  const jobId = nextQueueId(ctx);
  const now = nowIso();
  ctx.db.query("INSERT INTO evidence_jobs (id, team_id, seed_domain, kind, status, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(jobId, TEAM_ID, body.seed_domain, body.kind ?? "verify", "queued", "{}", now);
  ctx.db.query("INSERT INTO queue_jobs (id, kind, team_id, seed_domain, status, priority, payload_json, receipt_json, error_json, submission_id, created_at, updated_at, accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(jobId, "pipeline", TEAM_ID, body.seed_domain, "QUEUED", 0, JSON.stringify({ seed: body.seed_domain }), "{}", "{}", null, now, now, null);
  return json({ job_id: jobId, status: "QUEUED", status_url: `/api/v1/evidence-jobs/${jobId}` }, 202);
}).get("/evidence-jobs/:id", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const row = ctx.db.query("SELECT * FROM evidence_jobs WHERE id = ?").get(id);
  if (!row)
    return err(404, "not_found", "Evidence job tidak ditemukan.");
  return json(row);
}).post("/packages/preflight", async ({ request }) => {
  const pkg = await readPackage(request);
  if ("error" in pkg)
    return pkg.error;
  const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
  if (!v.ok || !v.claims || !v.dossierPages)
    return json({ ok: false, errors: v.errors, warnings: v.warnings }, 422);
  const pre = preflightChecks(ctx, v.claims, v.dossierPages, TEAM_ID);
  return json({ ok: pre.ok && v.ok, structural: v, preflight: pre, nominal_points: v.nominalPoints }, pre.ok ? 200 : 422);
}).post("/submissions/validate", async ({ request }) => {
  const pkg = await readPackage(request);
  if ("error" in pkg)
    return pkg.error;
  let claims;
  try {
    claims = JSON.parse(pkg.claimsBuf.toString("utf8"));
  } catch {
    return json({ ok: false, errors: ["claims.json tidak bisa diparse (bukan JSON valid)."] }, 422);
  }
  if (!Array.isArray(claims.claims) || !claims.seed_domain) {
    return json({ ok: false, errors: ["claims.json harus berisi seed_domain dan daftar claims."] }, 422);
  }
  if (pkg.dossierBuf.subarray(0, 4).toString() !== "%PDF") {
    return json({ ok: false, errors: ["Dossier bukan file PDF."] }, 422);
  }
  const validation = previewSubmission(claims, pkg.dossierBuf, previewContext(ctx, TEAM_ID, claims));
  return json({ ok: true, validation, queued: false, message: "Preview saja \u2014 tidak ada yang masuk antrian." });
}).post("/submissions", async ({ request }) => {
  if (!isWindowOpen(ctx))
    return windowClosedErr();
  const pkg = await readPackage(request);
  if ("error" in pkg)
    return pkg.error;
  const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
  if (!v.ok)
    return json({ ok: false, errors: v.errors, warnings: v.warnings }, 422);
  const validation = v.claims ? previewSubmission(v.claims, pkg.dossierBuf, previewContext(ctx, TEAM_ID, v.claims)) : null;
  let receipt;
  try {
    receipt = enqueueSubmit(ctx, { claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, TEAM_ID, pkg.combined, false);
  } catch (e) {
    if (e instanceof WindowClosedError)
      return windowClosedErr();
    throw e;
  }
  return json({ ...receipt, validation, message: "Diterima ke antrian. Judging/scoring berjalan async \u2014 cek status_url." }, 202);
}).get("/submissions", () => json({ submissions: submissionsList(TEAM_ID) })).get("/submissions/:id", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id);
  if (!sub)
    return err(404, "not_found", "Submisi tidak ditemukan.");
  const claims = ctx.db.query("SELECT * FROM claims WHERE submission_id = ? ORDER BY rowid").all(id);
  return json({ ...sub, claims });
}).post("/submissions/:id/update", async ({ request, params }) => {
  if (!isWindowOpen(ctx))
    return windowClosedErr();
  const id = decodeURIComponent(params.id);
  const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id);
  if (!sub)
    return err(404, "not_found", "Submisi tidak ditemukan.");
  if (sub.update_count >= 5)
    return err(422, "updates_exhausted", "Maksimal 5 update per submisi.");
  const pkg = await readPackage(request);
  if ("error" in pkg)
    return pkg.error;
  const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
  if (!v.ok)
    return json({ ok: false, errors: v.errors }, 422);
  if (v.claims?.seed_domain !== sub.seed_domain)
    return err(422, "seed_mismatch", "Update harus memakai seed domain yang sama persis.");
  let receipt;
  try {
    receipt = enqueueSubmit(ctx, { claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, TEAM_ID, pkg.combined, true, id);
  } catch (e) {
    if (e instanceof WindowClosedError)
      return windowClosedErr();
    throw e;
  }
  return json({ ...receipt, submission_id: id, message: "Update diterima ke antrian." }, 202);
}).get("/receipts", () => json({ receipts: submissionsList(TEAM_ID).filter((s) => s.accepted_at) })).get("/leaderboard", () => json({ leaderboard: leaderboardRows() })).get("/clusters", () => json({ clusters: ctx.db.query("SELECT * FROM clusters").all() })).get("/clusters/:id", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const c = ctx.db.query("SELECT * FROM clusters WHERE id = ?").get(id);
  if (!c)
    return err(404, "not_found", "Klaster tidak ditemukan.");
  const members = ctx.db.query("SELECT * FROM cluster_members WHERE cluster_id = ?").all(id);
  return json({ ...c, members });
}).get("/notices", () => json({ notices: ctx.db.query("SELECT * FROM notices ORDER BY published_at DESC").all() })).get("/audit-events", ({ query }) => {
  const since = query.since ?? "1970-01-01";
  return json({ events: ctx.db.query("SELECT * FROM audit_events WHERE created_at >= ? ORDER BY created_at ASC LIMIT 200").all(since) });
}).get("/queue/:id", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const job = ctx.db.query("SELECT * FROM queue_jobs WHERE id = ?").get(id);
  if (!job)
    return err(404, "not_found", "Antrian tidak ditemukan.");
  const pos = job.status === "QUEUED" ? queuePosition(ctx, id) : { position: 0, etaSeconds: 0 };
  return json({ ...job, position: pos.position, eta_seconds: pos.etaSeconds });
}).post("/admin/window/open", () => {
  setSetting(ctx, "window_open", "true");
  audit(ctx, "admin", "window.open", "window", "main", {});
  return json({ window_open: true });
}).post("/admin/window/close", () => {
  setSetting(ctx, "window_open", "false");
  audit(ctx, "admin", "window.close", "window", "main", {});
  return json({ window_open: false });
}).post("/admin/notices", async ({ request }) => {
  const body = await request.json();
  ctx.db.query("INSERT INTO notices (id, title, body, published_at, published_by) VALUES (?, ?, ?, ?, ?)").run(newId(), body.title, body.body, nowIso(), "admin");
  return json({ ok: true }, 201);
}).post("/judge/:id/run", ({ params }) => {
  const id = decodeURIComponent(params.id);
  const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id);
  if (!sub)
    return err(404, "not_found", "Submisi tidak ditemukan.");
  return json({ ok: true, note: "Re-judging manual belum diimplementasikan di build ini \u2014 verdict tercatat dari judging saat submit. Gunakan update untuk mengirim ulang." });
}).get("/audit/queue", () => {
  const held = ctx.db.query("SELECT c.*, s.seed_domain FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE c.verdict = 'DITAHAN' ORDER BY c.rowid").all();
  return json({ held });
}).post("/audit/:id/decide", async ({ request, params }) => {
  const claimId = decodeURIComponent(params.id);
  const body = await request.json();
  if (!["DIHITUNG", "TIDAK VALID"].includes(body.verdict) || !body.reason) {
    return err(400, "bad_decision", "Auditor harus memilih DIHITUNG atau TIDAK VALID beserta alasan.");
  }
  const claim = ctx.db.query("SELECT * FROM claims WHERE id = ?").get(claimId);
  if (!claim)
    return err(404, "not_found", "Klaim tidak ditemukan.");
  const from = String(claim.verdict);
  ctx.db.query("UPDATE claims SET verdict = ?, verdict_reason = ? WHERE id = ?").run(body.verdict, body.reason, claimId);
  ctx.db.query("INSERT INTO verdict_events (id, claim_id, from_state, to_state, actor, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(newId(), claimId, from, body.verdict, "auditor", body.reason, nowIso());
  const subId = String(claim.submission_id);
  const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(subId);
  const claimRows = ctx.db.query("SELECT id, item_code, verdict, score_reason FROM claims WHERE submission_id = ? ORDER BY rowid").all(subId);
  const result = scoreSubmission({
    claims: claimRows.map((c) => ({ item_code: c.item_code, verdict: c.verdict })),
    isFirstReporter: true,
    clusterIndex: sub.cluster_id ? 1 : 0,
    submissionIndex: 1,
    clusterCapRemaining: 20,
    stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true",
    confirmedFalse: 0
  });
  for (let i = 0;i < result.trace.length; i++) {
    const t = result.trace[i];
    const prev = String(claimRows[i].score_reason ?? "");
    const scoreReason = prev.startsWith(`${SCREENSHOT_WARNING_CODE}:`) ? prev : t.reason;
    ctx.db.query("UPDATE claims SET verdict = ?, points_awarded = ?, score_reason = ? WHERE id = ?").run(t.verdict_out, t.counted_points, scoreReason, claimRows[i].id);
  }
  ctx.db.query("UPDATE submissions SET provisional_points = ?, final_points = ?, score_trace_json = ? WHERE id = ?").run(result.final, result.final, JSON.stringify(result), subId);
  audit(ctx, "auditor", "audit.decide", "claim", claimId, { from, to: body.verdict, rescore: result.final });
  return json({ ok: true, rescore: result.final });
}).all("/quality-reports", () => json({ error: "not_in_build", message: "Antrian laporan kualitas pasca-jendela adalah Fase 3 \u2014 belum ada di build ini." }, 501)).all("/quality-reports/*", () => json({ error: "not_in_build", message: "Antrian laporan kualitas pasca-jendela adalah Fase 3 \u2014 belum ada di build ini." }, 501))).listen({ hostname: "0.0.0.0", port: PORT });
startWorker(ctx);
console.log(`[sim] IMPHNEN submission simulation listening on :${PORT} (data: ${DATA_DIR})`);
console.log(`[sim] judge_mode=${getSetting(ctx, "judge_mode", "deterministic")} stack_discounts=${getSetting(ctx, "stack_discounts", "false")} strict_preflight=${getSetting(ctx, "strict_preflight", "true")}`);

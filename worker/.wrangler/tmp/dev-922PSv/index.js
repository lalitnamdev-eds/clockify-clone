var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};

// .wrangler/tmp/bundle-J1bpDp/strip-cf-connecting-ip-header.js
function stripCfConnectingIPHeader(input, init) {
  const request = new Request(input, init);
  request.headers.delete("CF-Connecting-IP");
  return request;
}
__name(stripCfConnectingIPHeader, "stripCfConnectingIPHeader");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    return Reflect.apply(target, thisArg, [
      stripCfConnectingIPHeader.apply(null, argArray)
    ]);
  }
});

// node_modules/unenv/dist/runtime/_internal/utils.mjs
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");

// node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
__name(PerformanceEntry, "PerformanceEntry");
var PerformanceMark = /* @__PURE__ */ __name(class PerformanceMark2 extends PerformanceEntry {
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
}, "PerformanceMark");
var PerformanceMeasure = class extends PerformanceEntry {
  entryType = "measure";
};
__name(PerformanceMeasure, "PerformanceMeasure");
var PerformanceResourceTiming = class extends PerformanceEntry {
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
__name(PerformanceResourceTiming, "PerformanceResourceTiming");
var PerformanceObserverEntryList = class {
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
__name(PerformanceObserverEntryList, "PerformanceObserverEntryList");
var Performance = class {
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
__name(Performance, "Performance");
var PerformanceObserver = class {
  __unenv__ = true;
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
__name(PerformanceObserver, "PerformanceObserver");
__publicField(PerformanceObserver, "supportedEntryTypes", []);
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();

// node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;

// node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";

// node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default = Object.assign(() => {
}, { __unenv__: true });

// node_modules/unenv/dist/runtime/node/console.mjs
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;

// node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;

// node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
globalThis.console = console_default;

// node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint") });

// node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";

// node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
import { Socket } from "node:net";
var ReadStream = class extends Socket {
  fd;
  constructor(fd) {
    super();
    this.fd = fd;
  }
  isRaw = false;
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
  isTTY = false;
};
__name(ReadStream, "ReadStream");

// node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
import { Socket as Socket2 } from "node:net";
var WriteStream = class extends Socket2 {
  fd;
  constructor(fd) {
    super();
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  columns = 80;
  rows = 24;
  isTTY = false;
};
__name(WriteStream, "WriteStream");

// node_modules/unenv/dist/runtime/node/internal/process/process.mjs
var Process = class extends EventEmitter {
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return "";
  }
  get versions() {
    return {};
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  ref() {
  }
  unref() {
  }
  umask() {
    throw createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw createNotImplementedError("process.kill");
  }
  abort() {
    throw createNotImplementedError("process.abort");
  }
  dlopen() {
    throw createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw createNotImplementedError("process.openStdin");
  }
  assert() {
    throw createNotImplementedError("process.assert");
  }
  binding() {
    throw createNotImplementedError("process.binding");
  }
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: () => 0 });
  mainModule = void 0;
  domain = void 0;
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};
__name(Process, "Process");

// node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var { exit, platform, nextTick } = getBuiltinModule(
  "node:process"
);
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  nextTick
});
var {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  finalization,
  features,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  on,
  off,
  once,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;

// node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
globalThis.process = process_default;

// node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context2, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) {
        throw new Error("next() called multiple times");
      }
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context2.req.routeIndex = i;
      } else {
        handler = i === middleware.length && next || void 0;
      }
      if (handler) {
        try {
          res = await handler(context2, () => dispatch(i + 1));
        } catch (err) {
          if (err instanceof Error && onError) {
            context2.error = err;
            res = await onError(err, context2);
            isError = true;
          } else {
            throw err;
          }
        }
      } else {
        if (context2.finalized === false && onNotFound) {
          res = await onNotFound(context2);
        }
      }
      if (res && (context2.finalized === false || isError)) {
        context2.res = res;
      }
      return context2;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = Symbol();

// node_modules/hono/dist/utils/body.js
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const headers = request instanceof HonoRequest ? request.raw.headers : request.headers;
  const contentType = headers.get("Content-Type");
  if (contentType?.startsWith("multipart/form-data") || contentType?.startsWith("application/x-www-form-urlencoded")) {
    return parseFormData(request, { all, dot });
  }
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  const formData = await request.formData();
  if (formData) {
    return convertFormDataToBodyData(formData, options);
  }
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  formData.forEach((value, key) => {
    const shouldParseAllValues = options.all || key.endsWith("[]");
    if (!shouldParseAllValues) {
      form[key] = value;
    } else {
      handleParsingAllValues(form, key, value);
    }
  });
  if (options.dot) {
    Object.entries(form).forEach(([key, value]) => {
      const shouldParseDotValues = key.includes(".");
      if (shouldParseDotValues) {
        handleParsingNestedValues(form, key, value);
        delete form[key];
      }
    });
  }
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) {
      ;
      form[key].push(value);
    } else {
      form[key] = [form[key], value];
    }
  } else {
    if (!key.endsWith("[]")) {
      form[key] = value;
    } else {
      form[key] = [value];
    }
  }
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value) => {
  let nestedForm = form;
  const keys = key.split(".");
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) {
      nestedForm[key2] = value;
    } else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");

// node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") {
    paths.shift();
  }
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return { groups, path };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) {
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") {
    return "*";
  }
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) {
        patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [cacheKey, match2[1], new RegExp(`^${match2[2]}(?=/${next})`)] : [label, match2[1], new RegExp(`^${match2[2]}$`)];
      } else {
        patternCache[cacheKey] = [label, match2[1], true];
      }
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var tryDecodeURI = /* @__PURE__ */ __name((str) => tryDecode(str, decodeURI), "tryDecodeURI");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const path = url.slice(start, queryIndex === -1 ? void 0 : queryIndex);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63) {
      break;
    }
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) {
    sub = mergePath(sub, ...rest);
  }
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) {
    return null;
  }
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) {
      basePath += "/" + segment;
    } else if (/\:/.test(segment)) {
      if (/\?/.test(segment)) {
        if (results.length === 0 && basePath === "") {
          results.push("/");
        } else {
          results.push(basePath);
        }
        const optionalSegment = segment.replace("?", "");
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else {
        basePath += "/" + segment;
      }
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (!/[%+]/.test(value)) {
    return value;
  }
  if (value.indexOf("+") !== -1) {
    value = value.replace(/\+/g, " ");
  }
  return value.indexOf("%") !== -1 ? tryDecode(value, decodeURIComponent_) : value;
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  let encoded;
  if (!multiple && key && !/[%+]/.test(key)) {
    let keyIndex2 = url.indexOf("?", 8);
    if (keyIndex2 === -1) {
      return void 0;
    }
    if (!url.startsWith(key, keyIndex2 + 1)) {
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61) {
        const valueIndex = keyIndex2 + key.length + 2;
        const endIndex = url.indexOf("&", valueIndex);
        return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
      } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) {
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) {
      return void 0;
    }
  }
  const results = {};
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) {
      valueIndex = -1;
    }
    let name = url.slice(
      keyIndex + 1,
      valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex
    );
    if (encoded) {
      name = _decodeURI(name);
    }
    keyIndex = nextKeyIndex;
    if (name === "") {
      continue;
    }
    let value;
    if (valueIndex === -1) {
      value = "";
    } else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) {
        value = _decodeURI(value);
      }
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) {
        results[name] = [];
      }
      ;
      results[name].push(value);
    } else {
      results[name] ??= value;
    }
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => tryDecode(str, decodeURIComponent_), "tryDecodeURIComponent");
var HonoRequest = /* @__PURE__ */ __name(class {
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
    this.#validatedData = {};
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex][1][key];
    const param = this.#getParamValue(paramKey);
    return param && /\%/.test(param) ? tryDecodeURIComponent(param) : param;
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex][1]);
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) {
        decoded[key] = /\%/.test(value) ? tryDecodeURIComponent(value) : value;
      }
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) {
      return this.raw.headers.get(name) ?? void 0;
    }
    const headerData = {};
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return this.bodyCache.parsedBody ??= await parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) {
      return cachedBody;
    }
    const anyCachedKey = Object.keys(bodyCache)[0];
    if (anyCachedKey) {
      return bodyCache[anyCachedKey].then((body) => {
        if (anyCachedKey === "json") {
          body = JSON.stringify(body);
        }
        return new Response(body)[key]();
      });
    }
    return bodyCache[key] = raw2[key]();
  };
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  text() {
    return this.#cachedBody("text");
  }
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  blob() {
    return this.#cachedBody("blob");
  }
  formData() {
    return this.#cachedBody("formData");
  }
  addValidatedData(target, data) {
    this.#validatedData[target] = data;
  }
  valid(target) {
    return this.#validatedData[target];
  }
  get url() {
    return this.raw.url;
  }
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
}, "HonoRequest");

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context2, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) {
      str = str.toString();
    }
    if (str instanceof Promise) {
      str = await str;
    }
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) {
    return Promise.resolve(str);
  }
  if (buffer) {
    buffer[0] += str;
  } else {
    buffer = [str];
  }
  const resStr = Promise.all(callbacks.map((c) => c({ phase, buffer, context: context2 }))).then(
    (res) => Promise.all(
      res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context2, buffer))
    ).then(() => buffer[0])
  );
  if (preserveCallbacks) {
    return raw(await resStr, callbacks);
  } else {
    return resStr;
  }
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var Context = /* @__PURE__ */ __name(class {
  #rawRequest;
  #req;
  env = {};
  #var;
  finalized = false;
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no FetchEvent");
    }
  }
  get executionCtx() {
    if (this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no ExecutionContext");
    }
  }
  get res() {
    return this.#res ||= new Response(null, {
      headers: this.#preparedHeaders ??= new Headers()
    });
  }
  set res(_res) {
    if (this.#res && _res) {
      _res = new Response(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") {
          continue;
        }
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) {
            _res.headers.append("set-cookie", cookie);
          }
        } else {
          _res.headers.set(k, v);
        }
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  setLayout = (layout) => this.#layout = layout;
  getLayout = () => this.#layout;
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  header = (name, value, options) => {
    if (this.finalized) {
      this.#res = new Response(this.#res.body, this.#res);
    }
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) {
      headers.delete(name);
    } else if (options?.append) {
      headers.append(name, value);
    } else {
      headers.set(name, value);
    }
  };
  status = (status) => {
    this.#status = status;
  };
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  get var() {
    if (!this.#var) {
      return {};
    }
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    const responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders ?? new Headers();
    if (typeof arg === "object" && "headers" in arg) {
      const argHeaders = arg.headers instanceof Headers ? arg.headers : new Headers(arg.headers);
      for (const [key, value] of argHeaders) {
        if (key.toLowerCase() === "set-cookie") {
          responseHeaders.append(key, value);
        } else {
          responseHeaders.set(key, value);
        }
      }
    }
    if (headers) {
      for (const [k, v] of Object.entries(headers)) {
        if (typeof v === "string") {
          responseHeaders.set(k, v);
        } else {
          responseHeaders.delete(k);
          for (const v2 of v) {
            responseHeaders.append(k, v2);
          }
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return new Response(data, { status, headers: responseHeaders });
  }
  newResponse = (...args) => this.#newResponse(...args);
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(
      text,
      arg,
      setDefaultContentType(TEXT_PLAIN, headers)
    );
  };
  json = (object, arg, headers) => {
    return this.#newResponse(
      JSON.stringify(object),
      arg,
      setDefaultContentType("application/json", headers)
    );
  };
  html = (html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  redirect = (location, status) => {
    const locationString = String(location);
    this.header(
      "Location",
      !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString)
    );
    return this.newResponse(null, status ?? 302);
  };
  notFound = () => {
    this.#notFoundHandler ??= () => new Response();
    return this.#notFoundHandler(this);
  };
}, "Context");

// node_modules/hono/dist/router.js
var METHOD_NAME_ALL = "ALL";
var METHOD_NAME_ALL_LOWERCASE = "all";
var METHODS = ["get", "post", "put", "delete", "options", "patch"];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = /* @__PURE__ */ __name(class extends Error {
}, "UnsupportedPathError");

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = /* @__PURE__ */ __name(class {
  get;
  post;
  put;
  delete;
  options;
  patch;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    const allMethods = [...METHODS, METHOD_NAME_ALL_LOWERCASE];
    allMethods.forEach((method) => {
      this[method] = (args1, ...args) => {
        if (typeof args1 === "string") {
          this.#path = args1;
        } else {
          this.#addRoute(method, this.#path, args1);
        }
        args.forEach((handler) => {
          this.#addRoute(method, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          handlers.map((handler) => {
            this.#addRoute(m.toUpperCase(), this.#path, handler);
          });
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") {
        this.#path = arg1;
      } else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute(METHOD_NAME_ALL, this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) {
        handler = r.handler;
      } else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler);
    });
    return this;
  }
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") {
        optionHandler = options;
      } else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) {
          replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        } else {
          replaceRequest = options.replaceRequest;
        }
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    replaceRequest ||= (() => {
      const mergedPath = mergePath(this._basePath, path);
      const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
      return (request) => {
        const url = new URL(request.url);
        url.pathname = url.pathname.slice(pathPrefixLength) || "/";
        return new Request(url, request);
      };
    })();
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
      if (res) {
        return res;
      }
      await next();
    }, "handler");
    this.#addRoute(METHOD_NAME_ALL, mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler) {
    method = method.toUpperCase();
    path = mergePath(this._basePath, path);
    const r = { basePath: this._basePath, path, method, handler };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) {
      return this.errorHandler(err, c);
    }
    throw err;
  }
  #dispatch(request, executionCtx, env2, method) {
    if (method === "HEAD") {
      return (async () => new Response(null, await this.#dispatch(request, executionCtx, env2, "GET")))();
    }
    const path = this.getPath(request, { env: env2 });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env: env2,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then(
        (resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))
      ).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context2 = await composed(c);
        if (!context2.finalized) {
          throw new Error(
            "Context is not finalized. Did you forget to return a Response object or `await next()`?"
          );
        }
        return context2.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) {
      return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    }
    input = input.toString();
    return this.fetch(
      new Request(
        /^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`,
        requestInit
      ),
      Env,
      executionCtx
    );
  };
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
}, "Hono");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name((method2, path2) => {
    const matcher = matchers[method2] || matchers[METHOD_NAME_ALL];
    const staticMatch = matcher[2][path2];
    if (staticMatch) {
      return staticMatch;
    }
    const match3 = path2.match(matcher[0]);
    if (!match3) {
      return [[], emptyParam];
    }
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }, "match2");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = ".*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = Symbol();
var regExpMetaChars = new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) {
    return b.length === 1 ? a < b ? -1 : 1 : -1;
  }
  if (b.length === 1) {
    return 1;
  }
  if (a === ONLY_WILDCARD_REG_EXP_STR || a === TAIL_WILDCARD_REG_EXP_STR) {
    return 1;
  } else if (b === ONLY_WILDCARD_REG_EXP_STR || b === TAIL_WILDCARD_REG_EXP_STR) {
    return -1;
  }
  if (a === LABEL_REG_EXP_STR) {
    return 1;
  } else if (b === LABEL_REG_EXP_STR) {
    return -1;
  }
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = /* @__PURE__ */ __name(class {
  #index;
  #varIndex;
  #children = /* @__PURE__ */ Object.create(null);
  insert(tokens, index, paramMap, context2, pathErrorCheckOnly) {
    if (tokens.length === 0) {
      if (this.#index !== void 0) {
        throw PATH_ERROR;
      }
      if (pathErrorCheckOnly) {
        return;
      }
      this.#index = index;
      return;
    }
    const [token, ...restTokens] = tokens;
    const pattern = token === "*" ? restTokens.length === 0 ? ["", "", ONLY_WILDCARD_REG_EXP_STR] : ["", "", LABEL_REG_EXP_STR] : token === "/*" ? ["", "", TAIL_WILDCARD_REG_EXP_STR] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
    let node;
    if (pattern) {
      const name = pattern[1];
      let regexpStr = pattern[2] || LABEL_REG_EXP_STR;
      if (name && pattern[2]) {
        if (regexpStr === ".*") {
          throw PATH_ERROR;
        }
        regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
        if (/\((?!\?:)/.test(regexpStr)) {
          throw PATH_ERROR;
        }
      }
      node = this.#children[regexpStr];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[regexpStr] = new Node();
        if (name !== "") {
          node.#varIndex = context2.varIndex++;
        }
      }
      if (!pathErrorCheckOnly && name !== "") {
        paramMap.push([name, node.#varIndex]);
      }
    } else {
      node = this.#children[token];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k.length > 1 && k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[token] = new Node();
      }
    }
    node.insert(restTokens, index, paramMap, context2, pathErrorCheckOnly);
  }
  buildRegExpStr() {
    const childKeys = Object.keys(this.#children).sort(compareKey);
    const strList = childKeys.map((k) => {
      const c = this.#children[k];
      return (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + c.buildRegExpStr();
    });
    if (typeof this.#index === "number") {
      strList.unshift(`#${this.#index}`);
    }
    if (strList.length === 0) {
      return "";
    }
    if (strList.length === 1) {
      return strList[0];
    }
    return "(?:" + strList.join("|") + ")";
  }
}, "Node");

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = /* @__PURE__ */ __name(class {
  #context = { varIndex: 0 };
  #root = new Node();
  insert(path, index, pathErrorCheckOnly) {
    const paramAssoc = [];
    const groups = [];
    for (let i = 0; ; ) {
      let replaced = false;
      path = path.replace(/\{[^}]+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) {
        break;
      }
    }
    const tokens = path.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) {
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
      }
    }
    this.#root.insert(tokens, index, paramAssoc, this.#context, pathErrorCheckOnly);
    return paramAssoc;
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") {
      return [/^$/, [], []];
    }
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [new RegExp(`^${regexp}`), indexReplacementMap, paramReplacementMap];
  }
}, "Trie");

// node_modules/hono/dist/router/reg-exp-router/router.js
var nullMatcher = [/^$/, [], /* @__PURE__ */ Object.create(null)];
var wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
function buildWildcardRegExp(path) {
  return wildcardRegExpCache[path] ??= new RegExp(
    path === "*" ? "" : `^${path.replace(
      /\/\*$|([.\\+*[^\]$()])/g,
      (_, metaChar) => metaChar ? `\\${metaChar}` : "(?:|/.*)"
    )}$`
  );
}
__name(buildWildcardRegExp, "buildWildcardRegExp");
function clearWildcardRegExpCache() {
  wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
}
__name(clearWildcardRegExpCache, "clearWildcardRegExpCache");
function buildMatcherFromPreprocessedRoutes(routes) {
  const trie = new Trie();
  const handlerData = [];
  if (routes.length === 0) {
    return nullMatcher;
  }
  const routesWithStaticPathFlag = routes.map(
    (route) => [!/\*|\/:/.test(route[0]), ...route]
  ).sort(
    ([isStaticA, pathA], [isStaticB, pathB]) => isStaticA ? 1 : isStaticB ? -1 : pathA.length - pathB.length
  );
  const staticMap = /* @__PURE__ */ Object.create(null);
  for (let i = 0, j = -1, len = routesWithStaticPathFlag.length; i < len; i++) {
    const [pathErrorCheckOnly, path, handlers] = routesWithStaticPathFlag[i];
    if (pathErrorCheckOnly) {
      staticMap[path] = [handlers.map(([h]) => [h, /* @__PURE__ */ Object.create(null)]), emptyParam];
    } else {
      j++;
    }
    let paramAssoc;
    try {
      paramAssoc = trie.insert(path, j, pathErrorCheckOnly);
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
    if (pathErrorCheckOnly) {
      continue;
    }
    handlerData[j] = handlers.map(([h, paramCount]) => {
      const paramIndexMap = /* @__PURE__ */ Object.create(null);
      paramCount -= 1;
      for (; paramCount >= 0; paramCount--) {
        const [key, value] = paramAssoc[paramCount];
        paramIndexMap[key] = value;
      }
      return [h, paramIndexMap];
    });
  }
  const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
  for (let i = 0, len = handlerData.length; i < len; i++) {
    for (let j = 0, len2 = handlerData[i].length; j < len2; j++) {
      const map = handlerData[i][j]?.[1];
      if (!map) {
        continue;
      }
      const keys = Object.keys(map);
      for (let k = 0, len3 = keys.length; k < len3; k++) {
        map[keys[k]] = paramReplacementMap[map[keys[k]]];
      }
    }
  }
  const handlerMap = [];
  for (const i in indexReplacementMap) {
    handlerMap[i] = handlerData[indexReplacementMap[i]];
  }
  return [regexp, handlerMap, staticMap];
}
__name(buildMatcherFromPreprocessedRoutes, "buildMatcherFromPreprocessedRoutes");
function findMiddleware(middleware, path) {
  if (!middleware) {
    return void 0;
  }
  for (const k of Object.keys(middleware).sort((a, b) => b.length - a.length)) {
    if (buildWildcardRegExp(k).test(path)) {
      return [...middleware[k]];
    }
  }
  return void 0;
}
__name(findMiddleware, "findMiddleware");
var RegExpRouter = /* @__PURE__ */ __name(class {
  name = "RegExpRouter";
  #middleware;
  #routes;
  constructor() {
    this.#middleware = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
    this.#routes = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
  }
  add(method, path, handler) {
    const middleware = this.#middleware;
    const routes = this.#routes;
    if (!middleware || !routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    if (!middleware[method]) {
      ;
      [middleware, routes].forEach((handlerMap) => {
        handlerMap[method] = /* @__PURE__ */ Object.create(null);
        Object.keys(handlerMap[METHOD_NAME_ALL]).forEach((p) => {
          handlerMap[method][p] = [...handlerMap[METHOD_NAME_ALL][p]];
        });
      });
    }
    if (path === "/*") {
      path = "*";
    }
    const paramCount = (path.match(/\/:/g) || []).length;
    if (/\*$/.test(path)) {
      const re = buildWildcardRegExp(path);
      if (method === METHOD_NAME_ALL) {
        Object.keys(middleware).forEach((m) => {
          middleware[m][path] ||= findMiddleware(middleware[m], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
        });
      } else {
        middleware[method][path] ||= findMiddleware(middleware[method], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
      }
      Object.keys(middleware).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(middleware[m]).forEach((p) => {
            re.test(p) && middleware[m][p].push([handler, paramCount]);
          });
        }
      });
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(routes[m]).forEach(
            (p) => re.test(p) && routes[m][p].push([handler, paramCount])
          );
        }
      });
      return;
    }
    const paths = checkOptionalParameter(path) || [path];
    for (let i = 0, len = paths.length; i < len; i++) {
      const path2 = paths[i];
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          routes[m][path2] ||= [
            ...findMiddleware(middleware[m], path2) || findMiddleware(middleware[METHOD_NAME_ALL], path2) || []
          ];
          routes[m][path2].push([handler, paramCount - len + i + 1]);
        }
      });
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = /* @__PURE__ */ Object.create(null);
    Object.keys(this.#routes).concat(Object.keys(this.#middleware)).forEach((method) => {
      matchers[method] ||= this.#buildMatcher(method);
    });
    this.#middleware = this.#routes = void 0;
    clearWildcardRegExpCache();
    return matchers;
  }
  #buildMatcher(method) {
    const routes = [];
    let hasOwnRoute = method === METHOD_NAME_ALL;
    [this.#middleware, this.#routes].forEach((r) => {
      const ownRoute = r[method] ? Object.keys(r[method]).map((path) => [path, r[method][path]]) : [];
      if (ownRoute.length !== 0) {
        hasOwnRoute ||= true;
        routes.push(...ownRoute);
      } else if (method !== METHOD_NAME_ALL) {
        routes.push(
          ...Object.keys(r[METHOD_NAME_ALL]).map((path) => [path, r[METHOD_NAME_ALL][path]])
        );
      }
    });
    if (!hasOwnRoute) {
      return null;
    } else {
      return buildMatcherFromPreprocessedRoutes(routes);
    }
  }
}, "RegExpRouter");

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = /* @__PURE__ */ __name(class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    this.#routes.push([method, path, handler]);
  }
  match(method, path) {
    if (!this.#routes) {
      throw new Error("Fatal error");
    }
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) {
          router.add(...routes[i2]);
        }
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) {
          continue;
        }
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) {
      throw new Error("Fatal error");
    }
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) {
      throw new Error("No active router has been determined yet.");
    }
    return this.#routers[0];
  }
}, "SmartRouter");

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = /* @__PURE__ */ Object.create(null);
var Node2 = /* @__PURE__ */ __name(class {
  #methods;
  #children;
  #patterns;
  #order = 0;
  #params = emptyParams;
  constructor(method, handler, children) {
    this.#children = children || /* @__PURE__ */ Object.create(null);
    this.#methods = [];
    if (method && handler) {
      const m = /* @__PURE__ */ Object.create(null);
      m[method] = { handler, possibleKeys: [], score: 0 };
      this.#methods = [m];
    }
    this.#patterns = [];
  }
  insert(method, path, handler) {
    this.#order = ++this.#order;
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = [];
    for (let i = 0, len = parts.length; i < len; i++) {
      const p = parts[i];
      const nextP = parts[i + 1];
      const pattern = getPattern(p, nextP);
      const key = Array.isArray(pattern) ? pattern[0] : p;
      if (key in curNode.#children) {
        curNode = curNode.#children[key];
        if (pattern) {
          possibleKeys.push(pattern[1]);
        }
        continue;
      }
      curNode.#children[key] = new Node2();
      if (pattern) {
        curNode.#patterns.push(pattern);
        possibleKeys.push(pattern[1]);
      }
      curNode = curNode.#children[key];
    }
    curNode.#methods.push({
      [method]: {
        handler,
        possibleKeys: possibleKeys.filter((v, i, a) => a.indexOf(v) === i),
        score: this.#order
      }
    });
    return curNode;
  }
  #getHandlerSets(node, method, nodeParams, params) {
    const handlerSets = [];
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m[METHOD_NAME_ALL];
      const processedSet = {};
      if (handlerSet !== void 0) {
        handlerSet.params = /* @__PURE__ */ Object.create(null);
        handlerSets.push(handlerSet);
        if (nodeParams !== emptyParams || params && params !== emptyParams) {
          for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
            const key = handlerSet.possibleKeys[i2];
            const processed = processedSet[handlerSet.score];
            handlerSet.params[key] = params?.[key] && !processed ? params[key] : nodeParams[key] ?? params?.[key];
            processedSet[handlerSet.score] = true;
          }
        }
      }
    }
    return handlerSets;
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    const curNode = this;
    let curNodes = [curNode];
    const parts = splitPath(path);
    const curNodesQueue = [];
    for (let i = 0, len = parts.length; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) {
              handlerSets.push(
                ...this.#getHandlerSets(nextNode.#children["*"], method, node.#params)
              );
            }
            handlerSets.push(...this.#getHandlerSets(nextNode, method, node.#params));
          } else {
            tempNodes.push(nextNode);
          }
        }
        for (let k = 0, len3 = node.#patterns.length; k < len3; k++) {
          const pattern = node.#patterns[k];
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (pattern === "*") {
            const astNode = node.#children["*"];
            if (astNode) {
              handlerSets.push(...this.#getHandlerSets(astNode, method, node.#params));
              astNode.#params = params;
              tempNodes.push(astNode);
            }
            continue;
          }
          const [key, name, matcher] = pattern;
          if (!part && !(matcher instanceof RegExp)) {
            continue;
          }
          const child = node.#children[key];
          const restPathString = parts.slice(i).join("/");
          if (matcher instanceof RegExp) {
            const m = matcher.exec(restPathString);
            if (m) {
              params[name] = m[0];
              handlerSets.push(...this.#getHandlerSets(child, method, node.#params, params));
              if (Object.keys(child.#children).length) {
                child.#params = params;
                const componentCount = m[0].match(/\//)?.length ?? 0;
                const targetCurNodes = curNodesQueue[componentCount] ||= [];
                targetCurNodes.push(child);
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            params[name] = part;
            if (isLast) {
              handlerSets.push(...this.#getHandlerSets(child, method, params, node.#params));
              if (child.#children["*"]) {
                handlerSets.push(
                  ...this.#getHandlerSets(child.#children["*"], method, params, node.#params)
                );
              }
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      curNodes = tempNodes.concat(curNodesQueue.shift() ?? []);
    }
    if (handlerSets.length > 1) {
      handlerSets.sort((a, b) => {
        return a.score - b.score;
      });
    }
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
}, "Node");

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = /* @__PURE__ */ __name(class {
  name = "TrieRouter";
  #node;
  constructor() {
    this.#node = new Node2();
  }
  add(method, path, handler) {
    const results = checkOptionalParameter(path);
    if (results) {
      for (let i = 0, len = results.length; i < len; i++) {
        this.#node.insert(method, results[i], handler);
      }
      return;
    }
    this.#node.insert(method, path, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
}, "TrieRouter");

// node_modules/hono/dist/hono.js
var Hono2 = /* @__PURE__ */ __name(class extends Hono {
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({
      routers: [new RegExpRouter(), new TrieRouter()]
    });
  }
}, "Hono");

// node_modules/hono/dist/middleware/cors/index.js
var cors = /* @__PURE__ */ __name((options) => {
  const defaults = {
    origin: "*",
    allowMethods: ["GET", "HEAD", "PUT", "POST", "DELETE", "PATCH"],
    allowHeaders: [],
    exposeHeaders: []
  };
  const opts = {
    ...defaults,
    ...options
  };
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") {
        return () => optsOrigin;
      } else {
        return (origin) => optsOrigin === origin ? origin : null;
      }
    } else if (typeof optsOrigin === "function") {
      return optsOrigin;
    } else {
      return (origin) => optsOrigin.includes(origin) ? origin : null;
    }
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") {
      return optsAllowMethods;
    } else if (Array.isArray(optsAllowMethods)) {
      return () => optsAllowMethods;
    } else {
      return () => [];
    }
  })(opts.allowMethods);
  return /* @__PURE__ */ __name(async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    __name(set, "set");
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) {
      set("Access-Control-Allow-Origin", allowOrigin);
    }
    if (opts.credentials) {
      set("Access-Control-Allow-Credentials", "true");
    }
    if (opts.exposeHeaders?.length) {
      set("Access-Control-Expose-Headers", opts.exposeHeaders.join(","));
    }
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") {
        set("Vary", "Origin");
      }
      if (opts.maxAge != null) {
        set("Access-Control-Max-Age", opts.maxAge.toString());
      }
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods.length) {
        set("Access-Control-Allow-Methods", allowMethods.join(","));
      }
      let headers = opts.allowHeaders;
      if (!headers?.length) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) {
          headers = requestHeaders.split(/\s*,\s*/);
        }
      }
      if (headers?.length) {
        set("Access-Control-Allow-Headers", headers.join(","));
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") {
      c.header("Vary", "Origin", { append: true });
    }
  }, "cors2");
}, "cors");

// src/middleware/auth.ts
async function withAuth(c, next) {
  c.set("user", { id: "anonymous" });
  await next();
}
__name(withAuth, "withAuth");

// src/handlers/timer.ts
var timerRouter = new Hono2();
timerRouter.use("*", withAuth);
timerRouter.get("/:workspaceId/timer/current", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, nowIso).run();
  const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;
  const { results } = await c.env.DB.prepare(
    `SELECT id, start_time as startTime, description, project_id as projectId, ${tagSubquery}, is_billable as isBillable, COALESCE(break_duration, 0) as breakDuration
       FROM time_entries te
       WHERE workspace_id = ? AND user_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`
  ).bind(workspaceId, user?.id ?? null).all();
  const activeRaw = results && results.length > 0 ? results[0] : null;
  const active = activeRaw ? {
    ...activeRaw,
    tags: activeRaw.tags ? activeRaw.tags.split(";;").map((t) => {
      const [id, name] = t.split("||");
      return { id, name };
    }) : []
  } : null;
  return c.json({
    workspaceId,
    userId: user?.id ?? null,
    status: active ? "active" : "stopped",
    activeEntry: active
  });
});
timerRouter.post("/:workspaceId/timer/start", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const description = body?.description ?? "";
  const projectId = body?.projectId ?? null;
  const taskId = body?.taskId ?? null;
  const tags = Array.isArray(body?.tags) ? body.tags : [];
  const isBillable = body?.isBillable ?? true;
  let now = (/* @__PURE__ */ new Date()).toISOString();
  if (body?.startedAt) {
    const clientDate = new Date(body.startedAt);
    if (Number.isFinite(clientDate.getTime())) {
      now = clientDate.toISOString();
    }
  }
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  await c.env.DB.prepare(
    `UPDATE time_entries
      SET end_time = ?,
          duration = CAST((strftime('%s', ?) - strftime('%s', start_time)) AS INTEGER) - COALESCE(break_duration, 0),
          duration_seconds = CAST((strftime('%s', ?) - strftime('%s', start_time)) AS INTEGER) - COALESCE(break_duration, 0),
          status = 'stopped',
          updated_at = ?
      WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).bind(now, now, now, now, workspaceId, user?.id ?? null).run();
  await c.env.DB.prepare(
    `INSERT INTO time_entries (id, workspace_id, user_id, project_id, task_id, description, is_billable, start_time, status, source, duration_seconds, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 'timer', 0, ?, ?)`
  ).bind(id, workspaceId, user?.id ?? null, projectId, taskId, description, isBillable ? 1 : 0, now, now, now).run();
  if (tags.length > 0) {
    for (const tagId of tags) {
      await c.env.DB.prepare(
        "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
      ).bind(id, tagId).run();
    }
  }
  return c.json({ id, workspaceId, userId: user?.id ?? null, status: "active", startedAt: now, projectId, description, tags, isBillable });
});
timerRouter.post("/:workspaceId/timer/pause", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const active = await c.env.DB.prepare(
    `SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`
  ).bind(workspaceId, user?.id ?? null).first();
  if (!active)
    return c.json({ error: "No active timer" }, 400);
  const pid2 = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO time_entry_pauses (id, time_entry_id, start_time, created_at) VALUES (?, ?, ?, ?)`
  ).bind(pid2, active.id, nowIso, nowIso).run();
  await c.env.DB.prepare(
    `UPDATE time_entries SET status = 'paused', updated_at = ? WHERE id = ?`
  ).bind(nowIso, active.id).run();
  return c.json({ workspaceId, status: "paused", id: active.id, pausedAt: nowIso });
});
timerRouter.post("/:workspaceId/timer/resume", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const now = /* @__PURE__ */ new Date();
  const nowIso = now.toISOString();
  const paused = await c.env.DB.prepare(
    `SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'paused'
       ORDER BY created_at DESC LIMIT 1`
  ).bind(workspaceId, user?.id ?? null).first();
  if (!paused)
    return c.json({ error: "No paused timer" }, 400);
  const seg = await c.env.DB.prepare(
    `SELECT id, start_time as startTime FROM time_entry_pauses WHERE time_entry_id = ? AND end_time IS NULL
       ORDER BY start_time DESC LIMIT 1`
  ).bind(paused.id).first();
  if (seg) {
    const start = new Date(seg.startTime).getTime();
    const dur = Math.max(0, Math.floor((now.getTime() - start) / 1e3));
    await c.env.DB.prepare(
      `UPDATE time_entry_pauses SET end_time = ? WHERE id = ?`
    ).bind(nowIso, seg.id).run();
    await c.env.DB.prepare(
      `UPDATE time_entries SET break_duration = COALESCE(break_duration,0) + ?, updated_at = ? WHERE id = ?`
    ).bind(dur, nowIso, paused.id).run();
  }
  await c.env.DB.prepare(
    `UPDATE time_entries SET status = 'active', updated_at = ? WHERE id = ?`
  ).bind(nowIso, paused.id).run();
  return c.json({ workspaceId, status: "active", id: paused.id, resumedAt: nowIso });
});
timerRouter.post("/:workspaceId/timer/stop", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  let now = /* @__PURE__ */ new Date();
  if (body?.endedAt) {
    const clientDate = new Date(body.endedAt);
    if (Number.isFinite(clientDate.getTime())) {
      now = clientDate;
    }
  }
  const nowIso = now.toISOString();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, nowIso).run();
  const settings = await c.env.DB.prepare(
    `SELECT require_project as requireProject, require_tag as requireTag, require_description as requireDescription
     FROM workspace_settings WHERE workspace_id = ?`
  ).bind(workspaceId).first();
  const { results } = await c.env.DB.prepare(
    `SELECT id, start_time as startTime, project_id as projectId, description, tags, COALESCE(break_duration,0) as breakDuration
     FROM time_entries
     WHERE workspace_id = ? AND user_id = ? AND status = 'active'
     ORDER BY created_at DESC LIMIT 1`
  ).bind(workspaceId, user?.id ?? null).all();
  if (!results || results.length === 0) {
    return c.json({ workspaceId, userId: user?.id ?? null, status: "stopped", updated: false });
  }
  const entry = results[0];
  if (settings) {
    if (settings.requireProject && !entry.projectId) {
      return c.json({ error: "Project is required" }, 400);
    }
    if (settings.requireDescription && (!entry.description || entry.description.trim().length === 0)) {
      return c.json({ error: "Description is required" }, 400);
    }
    if (settings.requireTag) {
      const tagCount = await c.env.DB.prepare(
        "SELECT COUNT(*) as count FROM time_entry_tags WHERE time_entry_id = ?"
      ).bind(entry.id).first();
      if (!tagCount || tagCount.count === 0) {
        return c.json({ error: "At least one tag is required" }, 400);
      }
    }
  }
  const start = new Date(entry.startTime).getTime();
  const breakDur = entry.breakDuration ? Number(entry.breakDuration) : 0;
  const duration = Math.max(0, Math.floor((now.getTime() - start) / 1e3) - (isNaN(breakDur) ? 0 : breakDur));
  await c.env.DB.prepare(
    `UPDATE time_entries
      SET end_time = ?, duration = ?, duration_seconds = ?, status = 'stopped', updated_at = ?
       WHERE id = ?`
  ).bind(nowIso, duration, duration, nowIso, entry.id).run();
  return c.json({
    workspaceId,
    userId: user?.id ?? null,
    status: "stopped",
    id: entry.id,
    endedAt: nowIso,
    duration,
    updated: true
  });
});
timerRouter.post("/:workspaceId/timer/update", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const entryId = body?.timeEntryId;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!entryId) {
    return c.json({ error: "timeEntryId is required" }, 400);
  }
  const current = await c.env.DB.prepare(
    `SELECT id, start_time as startTime, end_time as endTime
     FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id = ?`
  ).bind(entryId, workspaceId, user?.id ?? null).first();
  if (!current) {
    return c.json({ error: "Not found" }, 404);
  }
  const updates = [];
  const values = [];
  const map = {
    description: "description",
    projectId: "project_id",
    taskId: "task_id",
    isBillable: "is_billable"
  };
  for (const [k, col] of Object.entries(map)) {
    if (body[k] !== void 0) {
      updates.push(`${col} = ?`);
      values.push(body[k]);
    }
  }
  if (body.tags !== void 0) {
    const tagIds = Array.isArray(body.tags) ? body.tags : [];
    await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(entryId).run();
    for (const tid of tagIds) {
      await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)").bind(entryId, tid).run();
    }
  }
  if (body?.newStartTime) {
    const newStart = new Date(body.newStartTime);
    if (!Number.isFinite(newStart.getTime())) {
      return c.json({ error: "Invalid newStartTime" }, 400);
    }
    updates.push("start_time = ?");
    values.push(newStart.toISOString());
    if (current.endTime) {
      const dur = Math.max(0, Math.floor((new Date(current.endTime).getTime() - newStart.getTime()) / 1e3));
      updates.push("duration = ?", "duration_seconds = ?");
      values.push(dur, dur);
    }
  }
  updates.push("updated_at = ?");
  values.push(nowIso);
  values.push(entryId);
  await c.env.DB.prepare(
    `UPDATE time_entries SET ${updates.join(", ")} WHERE id = ?`
  ).bind(...values).run();
  return c.json({ updated: true, id: entryId, updatedAt: nowIso });
});

// src/handlers/projects.ts
var projectsRouter = new Hono2();
projectsRouter.use("*", withAuth);
projectsRouter.get("/:workspaceId/projects", async (c) => {
  const { workspaceId } = c.req.param();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const url = new URL(c.req.url);
  const includeArchived = url.searchParams.get("archived") === "1";
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.workspace_id as workspaceId, p.name, p.color, p.created_at as createdAt,
            p.client_id as clientId, c.name as clientName, p.hourly_rate as hourlyRate, p.archived as archived, p.default_billable as defaultBillable
       FROM projects p
       LEFT JOIN clients c ON c.id = p.client_id
       WHERE p.workspace_id = ? AND (? OR p.archived = 0)
       ORDER BY p.created_at DESC`
  ).bind(workspaceId, includeArchived ? 1 : 0).all();
  return c.json({ projects: results ?? [] });
});
projectsRouter.post("/:workspaceId/projects", async (c) => {
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const id = crypto.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const name = body?.name ?? "New Project";
  const color = body?.color ?? "#3B82F6";
  const hourlyRate = body?.hourlyRate ?? null;
  const defaultBillable = body?.defaultBillable ?? true;
  let clientId = body?.clientId ?? null;
  const clientName = body?.clientName ?? null;
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  if (!clientId && clientName) {
    clientId = crypto.randomUUID();
    await c.env.DB.prepare(
      "INSERT INTO clients (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
    ).bind(clientId, workspaceId, clientName, now).run();
  }
  await c.env.DB.prepare(
    "INSERT INTO projects (id, workspace_id, name, color, client_id, hourly_rate, default_billable, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(id, workspaceId, name, color, clientId, hourlyRate, defaultBillable ? 1 : 0, now).run();
  return c.json({ id, workspaceId, name, color, clientId, clientName, hourlyRate, defaultBillable, createdAt: now });
});
projectsRouter.put("/:workspaceId/projects/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const updates = [];
  const values = [];
  const map = {
    name: "name",
    color: "color",
    clientId: "client_id",
    hourlyRate: "hourly_rate",
    archived: "archived",
    defaultBillable: "default_billable"
  };
  for (const [k, col] of Object.entries(map)) {
    if (body[k] !== void 0) {
      updates.push(`${col} = ?`);
      values.push(body[k]);
    }
  }
  if (updates.length === 0)
    return c.json({ updated: false }, 400);
  values.push(id, workspaceId);
  await c.env.DB.prepare(
    `UPDATE projects SET ${updates.join(", ")} WHERE id = ? AND workspace_id = ?`
  ).bind(...values).run();
  return c.json({ updated: true, id });
});
projectsRouter.delete("/:workspaceId/projects/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  await c.env.DB.prepare(
    `DELETE FROM tasks WHERE workspace_id = ? AND project_id = ?`
  ).bind(workspaceId, id).run();
  await c.env.DB.prepare(
    `UPDATE time_entries SET project_id = NULL WHERE workspace_id = ? AND project_id = ?`
  ).bind(workspaceId, id).run();
  await c.env.DB.prepare(
    "DELETE FROM projects WHERE id = ? AND workspace_id = ?"
  ).bind(id, workspaceId).run();
  return c.json({ deleted: true, id });
});

// src/handlers/timeEntries.ts
var timeEntriesRouter = new Hono2();
timeEntriesRouter.use("*", withAuth);
async function getEntryTags(db, entryId) {
  const { results } = await db.prepare(
    "SELECT t.id, t.name FROM tags t JOIN time_entry_tags tet ON tet.tag_id = t.id WHERE tet.time_entry_id = ?"
  ).bind(entryId).all();
  return results ?? [];
}
__name(getEntryTags, "getEntryTags");
timeEntriesRouter.get("/:workspaceId/calendar", async (c) => {
  const { workspaceId } = c.req.param();
  const url = new URL(c.req.url);
  const startParam = url.searchParams.get("start");
  const endParam = url.searchParams.get("end");
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (!startParam || !endParam) {
    return c.json({ error: "start and end query parameters are required (YYYY-MM-DD)" }, 400);
  }
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  const startIso = (/* @__PURE__ */ new Date(startParam + "T00:00:00.000Z")).toISOString();
  const endIso = (/* @__PURE__ */ new Date(endParam + "T23:59:59.999Z")).toISOString();
  const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;
  const stmt = c.env.DB.prepare(
    `SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            p.color as projectColor,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE te.workspace_id = ? AND te.start_time >= ? AND te.start_time <= ?
         ORDER BY te.start_time ASC`
  ).bind(workspaceId, startIso, endIso);
  const { results } = await stmt.all();
  const processed = (results ?? []).map((r) => ({
    ...r,
    tags: r.tags ? r.tags.split(";;").map((t) => {
      const [id, name] = t.split("||");
      return { id, name };
    }) : []
  }));
  return c.json({ timeEntries: processed });
});
timeEntriesRouter.get("/:workspaceId/time-entries", async (c) => {
  const { workspaceId } = c.req.param();
  const url = new URL(c.req.url);
  const mode = url.searchParams.get("mode");
  const date = url.searchParams.get("date");
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;
  let stmt;
  if (mode === "tracker" && date) {
    const start = (/* @__PURE__ */ new Date(date + "T00:00:00.000Z")).toISOString();
    const end = (/* @__PURE__ */ new Date(date + "T23:59:59.999Z")).toISOString();
    stmt = c.env.DB.prepare(
      `SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            te.duration_seconds as durationSeconds,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE te.workspace_id = ? AND te.start_time >= ? AND te.start_time <= ?
         ORDER BY te.start_time ASC`
    ).bind(workspaceId, start, end);
  } else {
    const start = url.searchParams.get("start") ? (/* @__PURE__ */ new Date(url.searchParams.get("start") + "T00:00:00.000Z")).toISOString() : null;
    const end = url.searchParams.get("end") ? (/* @__PURE__ */ new Date(url.searchParams.get("end") + "T23:59:59.999Z")).toISOString() : null;
    const projectId = url.searchParams.get("projectId");
    const clientId = url.searchParams.get("clientId");
    const tag = url.searchParams.get("tag");
    let where = "te.workspace_id = ?";
    const binds = [workspaceId];
    if (start) {
      where += " AND te.start_time >= ?";
      binds.push(start);
    }
    if (end) {
      where += " AND te.start_time <= ?";
      binds.push(end);
    }
    if (projectId) {
      where += " AND te.project_id = ?";
      binds.push(projectId);
    }
    if (clientId) {
      where += " AND p.client_id = ?";
      binds.push(clientId);
    }
    if (tag) {
      where += " AND EXISTS (SELECT 1 FROM time_entry_tags tet JOIN tags t ON tet.tag_id = t.id WHERE tet.time_entry_id = te.id AND t.name = ?)";
      binds.push(tag);
    }
    stmt = c.env.DB.prepare(
      `SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE ${where}
         ORDER BY te.start_time DESC`
    ).bind(...binds);
  }
  const { results } = await stmt.all();
  const processed = (results ?? []).map((r) => ({
    ...r,
    tags: r.tags ? r.tags.split(";;").map((t) => {
      const [id, name] = t.split("||");
      return { id, name };
    }) : []
  }));
  return c.json({ timeEntries: processed });
});
timeEntriesRouter.post("/:workspaceId/time-entries", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const id = crypto.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const startTime = body?.startTime ?? now;
  const endTime = body?.endTime ?? now;
  const description = body?.description ?? "";
  const projectId = body?.projectId ?? null;
  const rawTags = Array.isArray(body?.tags) ? body.tags : [];
  const tags = rawTags.map((t) => typeof t === "object" && t !== null ? t.id : t);
  const isBillable = body?.isBillable ?? true;
  let duration = null;
  if (startTime && endTime) {
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);
    if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())) {
      return c.json({ error: "Invalid startTime or endTime" }, 400);
    }
    if (endDate.getTime() <= startDate.getTime()) {
      return c.json({ error: "endTime must be after startTime" }, 400);
    }
    duration = Math.floor((endDate.getTime() - startDate.getTime()) / 1e3);
  }
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  await c.env.DB.prepare(
    `INSERT INTO time_entries
         (id, workspace_id, user_id, project_id, description, is_billable, start_time, end_time, duration, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', ?, ?)`
  ).bind(
    id,
    workspaceId,
    user?.id ?? null,
    projectId,
    description,
    isBillable ? 1 : 0,
    startTime,
    endTime,
    duration,
    now,
    now
  ).run();
  if (tags.length > 0) {
    for (const tagId of tags) {
      await c.env.DB.prepare(
        "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
      ).bind(id, tagId).run();
    }
  }
  return c.json({
    id,
    workspaceId,
    userId: user?.id ?? null,
    projectId,
    description,
    tags: await getEntryTags(c.env.DB, id),
    isBillable,
    startTime,
    endTime,
    duration,
    status: "stopped",
    source: "manual",
    createdAt: now,
    updatedAt: now
  });
});
timeEntriesRouter.get("/:workspaceId/time-entries/recent", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const url = new URL(c.req.url);
  const limit = Math.min(50, parseInt(url.searchParams.get("limit") || "20", 10) || 20);
  const { results } = await c.env.DB.prepare(
    `SELECT description, project_id as projectId, tags
       FROM time_entries
       WHERE workspace_id = ? AND user_id = ?
       ORDER BY created_at DESC
       LIMIT 200`
  ).bind(workspaceId, user?.id ?? null).all();
  const seen = /* @__PURE__ */ new Set();
  const unique = [];
  for (const r of results || []) {
    const key = JSON.stringify([r.description || "", r.projectId || "", r.tags || ""]);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(r);
      if (unique.length >= limit)
        break;
    }
  }
  return c.json({ suggestions: unique });
});
async function duplicateTimeEntry(c, workspaceId, id, user) {
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const src = await c.env.DB.prepare(
    `SELECT id,
				workspace_id as workspaceId,
				user_id as userId,
				project_id as projectId,
				description,
				tags,
				is_billable as isBillable,
				start_time as startTime,
				end_time as endTime,
				duration_seconds as durationSeconds,
				duration,
				status,
				source,
				created_at as createdAt,
				updated_at as updatedAt
		 FROM time_entries
		 WHERE id = ? AND workspace_id = ? AND user_id IS ?`
  ).bind(id, workspaceId, user?.id ?? null).first();
  if (!src) {
    return { status: 404, body: { error: "Not found" } };
  }
  const entry = src;
  if (!entry.startTime || !entry.endTime) {
    return { status: 400, body: { error: "Cannot duplicate running/invalid entry" } };
  }
  const duration = entry.durationSeconds ?? entry.duration ?? Math.max(
    0,
    Math.floor(
      (new Date(entry.endTime).getTime() - new Date(entry.startTime).getTime()) / 1e3
    )
  );
  const entryTags = await getEntryTags(c.env.DB, id);
  const newId = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO time_entries
		 (id, workspace_id, user_id, project_id, description, is_billable,
		  start_time, end_time, duration, duration_seconds, status, source,
		  created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    newId,
    workspaceId,
    entry.userId,
    entry.projectId,
    entry.description || "",
    entry.isBillable ? 1 : 0,
    entry.startTime,
    entry.endTime,
    duration,
    duration,
    entry.status || "stopped",
    entry.source || "manual",
    nowIso,
    nowIso
  ).run();
  for (const t of entryTags) {
    await c.env.DB.prepare(
      "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
    ).bind(newId, t.id).run();
  }
  return {
    status: 200,
    body: {
      id: newId,
      workspaceId,
      userId: entry.userId,
      projectId: entry.projectId,
      description: entry.description || "",
      tags: entryTags,
      isBillable: !!entry.isBillable,
      startTime: entry.startTime,
      endTime: entry.endTime,
      duration,
      status: entry.status || "stopped",
      source: entry.source || "manual",
      createdAt: nowIso,
      updatedAt: nowIso
    }
  };
}
__name(duplicateTimeEntry, "duplicateTimeEntry");
timeEntriesRouter.post("/:workspaceId/time-entries/:id/copy", async (c) => {
  const user = c.get("user");
  const { workspaceId, id } = c.req.param();
  const result = await duplicateTimeEntry(c, workspaceId, id, user);
  return c.json(result.body, { status: result.status });
});
timeEntriesRouter.post("/:workspaceId/time-entries/:id/duplicate", async (c) => {
  const user = c.get("user");
  const { workspaceId, id } = c.req.param();
  const result = await duplicateTimeEntry(c, workspaceId, id, user);
  return c.json(result.body, { status: result.status });
});
timeEntriesRouter.post("/:workspaceId/time-entries/:id/continue", async (c) => {
  const user = c.get("user");
  const { workspaceId, id } = c.req.param();
  const now = /* @__PURE__ */ new Date();
  const nowIso = now.toISOString();
  const active = await c.env.DB.prepare(
    `SELECT id, start_time as startTime, COALESCE(break_duration,0) as breakDuration
     FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'
     ORDER BY created_at DESC LIMIT 1`
  ).bind(workspaceId, user?.id ?? null).first();
  if (active) {
    const started = new Date(active.startTime).getTime();
    let dur = Math.max(0, Math.floor((now.getTime() - started) / 1e3) - (active.breakDuration || 0));
    await c.env.DB.prepare(
      `UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, status = 'stopped', updated_at = ?
       WHERE id = ?`
    ).bind(nowIso, dur, dur, nowIso, active.id).run();
  }
  const entry = await c.env.DB.prepare(
    `SELECT id, project_id as projectId, description, tags, is_billable as isBillable
     FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id = ?`
  ).bind(id, workspaceId, user?.id ?? null).first();
  if (!entry)
    return c.json({ error: "Not found" }, 404);
  const newId = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO time_entries
       (id, workspace_id, user_id, project_id, description, is_billable, start_time, status, source, duration_seconds, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'timer', 0, ?, ?)`
  ).bind(
    newId,
    workspaceId,
    user?.id ?? null,
    entry.projectId,
    entry.description || "",
    entry.isBillable ?? 1 ? 1 : 0,
    nowIso,
    nowIso,
    nowIso
  ).run();
  const srcTags = await getEntryTags(c.env.DB, id);
  for (const t of srcTags) {
    await c.env.DB.prepare(
      "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
    ).bind(newId, t.id).run();
  }
  return c.json({ id: newId, status: "active", startedAt: nowIso, continuedFrom: id, tags: srcTags });
});
timeEntriesRouter.post("/:workspaceId/time-entries/:id/split", async (c) => {
  const user = c.get("user");
  const { workspaceId, id } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const at = body?.splitAt ?? body?.at;
  if (!at)
    return c.json({ error: "split time 'splitAt' is required" }, 400);
  const src = await c.env.DB.prepare(
    `SELECT *
       FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id IS ?`
  ).bind(id, workspaceId, user?.id ?? null).first();
  if (!src)
    return c.json({ error: "Not found" }, 404);
  if (!src.start_time || !src.end_time)
    return c.json({ error: "Cannot split running/invalid entry" }, 400);
  let splitIso;
  if (at.includes(":") && at.length <= 5) {
    const day = src.start_time.slice(0, 10);
    splitIso = (/* @__PURE__ */ new Date(`${day}T${at}:00.000Z`)).toISOString();
  } else {
    const d = new Date(at);
    if (!Number.isFinite(d.getTime()))
      return c.json({ error: "Invalid 'at' format" }, 400);
    splitIso = d.toISOString();
  }
  const splitTs = new Date(splitIso).getTime();
  const startTs = new Date(src.start_time).getTime();
  const endTs = new Date(src.end_time).getTime();
  if (!(splitTs > startTs && splitTs < endTs))
    return c.json({ error: "Split must be between start and end" }, 400);
  const firstDur = Math.floor((splitTs - startTs) / 1e3);
  const secondDur = Math.floor((endTs - splitTs) / 1e3);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const originalEnd = src.end_time;
  const originalDuration = src.duration;
  const originalDurationSeconds = src.duration_seconds ?? src.duration ?? null;
  const db = c.env.DB;
  try {
    await db.prepare(
      `UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, updated_at = ? WHERE id = ?`
    ).bind(splitIso, firstDur, firstDur, nowIso, id).run();
    const newId = crypto.randomUUID();
    await db.prepare(
      `INSERT INTO time_entries
       (id, workspace_id, user_id, project_id, description, is_billable, start_time, end_time, duration, duration_seconds, status, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', 'manual', ?, ?)`
    ).bind(
      newId,
      workspaceId,
      src.user_id,
      src.project_id,
      src.description || "",
      src.is_billable ? 1 : 0,
      splitIso,
      src.end_time,
      secondDur,
      secondDur,
      nowIso,
      nowIso
    ).run();
    const srcTags = await getEntryTags(db, id);
    for (const t of srcTags) {
      await db.prepare(
        "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
      ).bind(newId, t.id).run();
    }
    return c.json(
      {
        first: {
          id,
          workspaceId,
          userId: src.user_id,
          projectId: src.project_id,
          description: src.description || "",
          tags: srcTags,
          isBillable: !!src.is_billable,
          startTime: src.start_time,
          endTime: splitIso,
          duration: firstDur,
          status: src.status || "stopped",
          source: src.source || "manual",
          createdAt: src.created_at,
          updatedAt: nowIso
        },
        second: {
          id: newId,
          workspaceId,
          userId: src.user_id,
          projectId: src.project_id,
          description: src.description || "",
          tags: srcTags,
          isBillable: !!src.is_billable,
          startTime: splitIso,
          endTime: src.end_time,
          duration: secondDur,
          status: "stopped",
          source: "manual",
          createdAt: nowIso,
          updatedAt: nowIso
        }
      },
      { status: 200 }
    );
  } catch (err) {
    try {
      await db.prepare(
        `UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, updated_at = ? WHERE id = ?`
      ).bind(originalEnd, originalDuration, originalDurationSeconds, nowIso, id).run();
    } catch {
    }
    console.error(err);
    return c.json({ error: "Failed to split entry" }, 500);
  }
});
timeEntriesRouter.post("/:workspaceId/time-entries/manual", async (c) => {
  const user = c.get("user");
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const now = /* @__PURE__ */ new Date();
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now.toISOString()).run();
  const description = body?.description ?? "";
  const projectId = body?.projectId ?? null;
  const taskId = body?.taskId ?? null;
  const rawTags = Array.isArray(body?.tags) ? body.tags : [];
  const tags = rawTags.map((t) => typeof t === "object" && t !== null ? t.id : t);
  const isBillable = body?.isBillable ?? true;
  const dateStr = body?.date;
  const startTimeStr = body?.startTime;
  const endTimeStr = body?.endTime;
  const durationString = body?.durationString;
  let startIso = null;
  let endIso = null;
  let durationSeconds = null;
  function parseDuration(d) {
    const s = d.trim();
    if (!s)
      return null;
    if (s.endsWith("h")) {
      const h = parseFloat(s.slice(0, -1));
      return Number.isFinite(h) ? Math.round(h * 3600) : null;
    }
    if (s.includes(":")) {
      const parts = s.split(":");
      const hh = parseInt(parts[0] || "0", 10) || 0;
      const mm = parseInt(parts[1] || "0", 10) || 0;
      const ss = parseInt(parts[2] || "0", 10) || 0;
      return hh * 3600 + mm * 60 + ss;
    }
    const dec = parseFloat(s);
    if (Number.isFinite(dec)) {
      return Math.round(dec * 3600);
    }
    return null;
  }
  __name(parseDuration, "parseDuration");
  const toIso = /* @__PURE__ */ __name((datePart, timePart) => {
    if (timePart && timePart.includes("T") && timePart.endsWith("Z"))
      return timePart;
    if (datePart && timePart)
      return (/* @__PURE__ */ new Date(`${datePart}T${timePart}:00.000Z`)).toISOString();
    return null;
  }, "toIso");
  if (startTimeStr && endTimeStr) {
    startIso = toIso(dateStr, startTimeStr);
    endIso = toIso(dateStr, endTimeStr);
  } else if (dateStr && durationString) {
    const dur = parseDuration(durationString);
    if (dur == null) {
      return c.json({ error: "Invalid durationString" }, 400);
    }
    durationSeconds = dur;
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    if (dateStr === today) {
      const end = /* @__PURE__ */ new Date();
      endIso = end.toISOString();
      startIso = new Date(end.getTime() - dur * 1e3).toISOString();
    } else {
      const end = /* @__PURE__ */ new Date(`${dateStr}T23:59:59.000Z`);
      endIso = end.toISOString();
      startIso = new Date(end.getTime() - dur * 1e3).toISOString();
    }
  } else {
    return c.json({ error: "Provide date with startTime/endTime or durationString" }, 400);
  }
  if (!startIso || !endIso || new Date(endIso).getTime() <= new Date(startIso).getTime()) {
    return c.json({ error: "Invalid start/end time" }, 400);
  }
  if (durationSeconds == null) {
    durationSeconds = Math.max(0, Math.floor((new Date(endIso).getTime() - new Date(startIso).getTime()) / 1e3));
  }
  const active = await c.env.DB.prepare(
    `SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).bind(workspaceId, user?.id ?? null).first();
  if (active) {
    return c.json({ error: "Stop active timer before creating manual entry" }, 400);
  }
  try {
    const ts = now.toISOString();
    await c.env.DB.prepare(
      `INSERT INTO time_entries
           (id, workspace_id, user_id, project_id, task_id, description, is_billable, start_time, end_time, duration, duration_seconds, status, source, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', 'manual', ?, ?)`
    ).bind(
      id,
      workspaceId,
      user?.id ?? null,
      projectId,
      taskId,
      description,
      isBillable ? 1 : 0,
      startIso,
      endIso,
      durationSeconds,
      durationSeconds,
      ts,
      ts
    ).run();
    if (tags.length > 0) {
      for (const tagId of tags) {
        await c.env.DB.prepare(
          "INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
        ).bind(id, tagId).run();
      }
    }
    return c.json({
      id,
      workspaceId,
      userId: user?.id ?? null,
      projectId,
      description,
      isBillable,
      startTime: startIso,
      endTime: endIso,
      duration: durationSeconds,
      status: "stopped",
      source: "manual",
      createdAt: ts,
      updatedAt: ts,
      tags: await getEntryTags(c.env.DB, id)
    });
  } catch (err) {
    console.error("Manual Entry Error:", err);
    return c.json({ error: "Failed to create manual entry", details: err.message }, 500);
  }
});
timeEntriesRouter.put("/:workspaceId/time-entries/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const fields = [];
  const values = [];
  const allowed = {
    description: "description",
    projectId: "project_id",
    status: "status",
    duration: "duration"
  };
  for (const [k, v] of Object.entries(allowed)) {
    if (Object.prototype.hasOwnProperty.call(body, k) && body[k] !== void 0) {
      fields.push(`${v} = ?`);
      values.push(body[k]);
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, "tags") && body.tags !== void 0) {
    const rawTags = Array.isArray(body.tags) ? body.tags : [];
    const tagIds = rawTags.map((t) => typeof t === "object" && t !== null ? t.id : t);
    await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(id).run();
    for (const tid of tagIds) {
      await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)").bind(id, tid).run();
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, "isBillable") && body.isBillable !== void 0) {
    fields.push("is_billable = ?");
    values.push(body.isBillable ? 1 : 0);
  }
  const hasStart = body.startTime !== void 0;
  const hasEnd = body.endTime !== void 0;
  if (hasStart || hasEnd) {
    const current = await c.env.DB.prepare(
      `SELECT start_time as startTime, end_time as endTime
       FROM time_entries WHERE id = ? AND workspace_id = ?`
    ).bind(id, workspaceId).first();
    if (!current) {
      return c.json({ error: "Not found" }, 404);
    }
    const startDate = hasStart ? new Date(body.startTime) : new Date(current.startTime);
    const endDate = hasEnd ? body.endTime ? new Date(body.endTime) : null : current.endTime ? new Date(current.endTime) : null;
    if (!Number.isFinite(startDate.getTime())) {
      return c.json({ error: "Invalid startTime" }, 400);
    }
    if (endDate && !Number.isFinite(endDate.getTime())) {
      return c.json({ error: "Invalid endTime" }, 400);
    }
    if (endDate) {
      if (endDate.getTime() <= startDate.getTime()) {
        return c.json({ error: "endTime must be after startTime" }, 400);
      }
    }
    fields.push("start_time = ?");
    values.push(startDate.toISOString());
    if (endDate) {
      fields.push("end_time = ?");
      values.push(endDate.toISOString());
      const dur = Math.floor((endDate.getTime() - startDate.getTime()) / 1e3);
      fields.push("duration = ?", "duration_seconds = ?");
      values.push(dur, dur);
    }
  }
  fields.push("updated_at = ?");
  values.push(now);
  values.push(id, workspaceId);
  if (fields.length === 1 && !Object.prototype.hasOwnProperty.call(body, "tags")) {
    return c.json({ updated: false }, 400);
  }
  if (fields.length > 2) {
    await c.env.DB.prepare(
      `UPDATE time_entries SET ${fields.join(", ")} WHERE id = ? AND workspace_id = ?`
    ).bind(...values).run();
  }
  return c.json({ updated: true, id, workspaceId, updatedAt: now, tags: await getEntryTags(c.env.DB, id) });
});
timeEntriesRouter.patch("/:workspaceId/time-entries/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const fields = [];
  const values = [];
  const allowed = {
    description: "description",
    projectId: "project_id",
    status: "status",
    isBillable: "is_billable"
  };
  for (const k in body) {
    if (allowed[k]) {
      fields.push(`${allowed[k]} = ?`);
      values.push(k === "isBillable" ? body[k] ? 1 : 0 : body[k]);
    }
  }
  if (body.tags !== void 0) {
    const rawTags = Array.isArray(body.tags) ? body.tags : [];
    const tagIds = rawTags.map((t) => typeof t === "object" && t !== null ? t.id : t);
    await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(id).run();
    for (const tid of tagIds) {
      await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)").bind(id, tid).run();
    }
  }
  if (fields.length > 0) {
    fields.push("updated_at = ?");
    values.push(now);
    values.push(id, workspaceId);
    await c.env.DB.prepare(
      `UPDATE time_entries SET ${fields.join(", ")} WHERE id = ? AND workspace_id = ?`
    ).bind(...values).run();
  }
  return c.json({ updated: true, id, workspaceId, updatedAt: now, tags: await getEntryTags(c.env.DB, id) });
});
timeEntriesRouter.delete("/:workspaceId/time-entries/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  await c.env.DB.prepare(
    `DELETE FROM time_entry_pauses WHERE time_entry_id = ?`
  ).bind(id).run();
  await c.env.DB.prepare(
    `DELETE FROM time_entries WHERE id = ? AND workspace_id = ?`
  ).bind(id, workspaceId).run();
  return c.json({ deleted: true, id, workspaceId });
});

// src/handlers/clients.ts
var clientsRouter = new Hono2();
clientsRouter.use("*", withAuth);
clientsRouter.get("/:workspaceId/clients", async (c) => {
  const { workspaceId } = c.req.param();
  const url = new URL(c.req.url);
  const includeArchived = url.searchParams.get("archived") === "1";
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, created_at as createdAt, archived
       FROM clients WHERE workspace_id = ? AND (? OR archived = 0)
       ORDER BY name ASC`
  ).bind(workspaceId, includeArchived ? 1 : 0).all();
  return c.json({ clients: results ?? [] });
});
clientsRouter.post("/:workspaceId/clients", async (c) => {
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const name = body?.name;
  if (!name || name.trim().length === 0) {
    return c.json({ error: "name is required" }, 400);
  }
  const id = crypto.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(workspaceId, workspaceId, now).run();
  await c.env.DB.prepare(
    "INSERT INTO clients (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
  ).bind(id, workspaceId, name, now).run();
  return c.json({ id, name, createdAt: now });
});
clientsRouter.put("/:workspaceId/clients/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const name = body?.name;
  if (!name || name.trim().length === 0) {
    return c.json({ error: "name is required" }, 400);
  }
  await c.env.DB.prepare(
    "UPDATE clients SET name = ? WHERE id = ? AND workspace_id = ?"
  ).bind(name.trim(), id, workspaceId).run();
  return c.json({ id, name });
});
clientsRouter.delete("/:workspaceId/clients/:id", async (c) => {
  const { workspaceId, id } = c.req.param();
  await c.env.DB.prepare(
    "DELETE FROM clients WHERE id = ? AND workspace_id = ?"
  ).bind(id, workspaceId).run();
  return c.json({ deleted: true, id });
});

// src/handlers/tasks.ts
var tasksRouter = new Hono2();
tasksRouter.use("*", withAuth);
tasksRouter.get("/:workspaceId/projects/:projectId/tasks", async (c) => {
  const { workspaceId, projectId } = c.req.param();
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, status, created_at as createdAt
       FROM tasks WHERE workspace_id = ? AND project_id = ? ORDER BY created_at DESC`
  ).bind(workspaceId, projectId).all();
  return c.json({ tasks: results ?? [] });
});
tasksRouter.post("/:workspaceId/projects/:projectId/tasks", async (c) => {
  const { workspaceId, projectId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const name = body?.name ?? "New Task";
  const id = crypto.randomUUID();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    `INSERT INTO tasks (id, workspace_id, project_id, name, status, created_at)
       VALUES (?, ?, ?, ?, 'active', ?)`
  ).bind(id, workspaceId, projectId, name, now).run();
  return c.json({ id, projectId, name, status: "active", createdAt: now });
});

// src/handlers/tags.ts
var tagsRouter = new Hono2();
tagsRouter.use("*", withAuth);
tagsRouter.get("/:workspaceId/tags", async (c) => {
  const { workspaceId } = c.req.param();
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, created_at as createdAt 
		 FROM tags 
		 WHERE workspace_id = ? 
		 ORDER BY LOWER(name) ASC`
  ).bind(workspaceId).all();
  return c.json({ tags: results ?? [] });
});
tagsRouter.post("/:workspaceId/tags", async (c) => {
  const { workspaceId } = c.req.param();
  const body = await c.req.json();
  const name = (body.name || "").trim();
  if (!name) {
    return c.json({ error: "Tag name is required" }, 400);
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const existing = await c.env.DB.prepare(
    "SELECT id, name, created_at as createdAt FROM tags WHERE workspace_id = ? AND LOWER(name) = LOWER(?)"
  ).bind(workspaceId, name).first();
  if (existing) {
    return c.json(existing);
  }
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT INTO tags (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
  ).bind(id, workspaceId, name, now).run();
  return c.json({ id, name, createdAt: now }, 201);
});
tagsRouter.delete("/:workspaceId/tags/:tagId", async (c) => {
  const { workspaceId, tagId } = c.req.param();
  await c.env.DB.prepare(
    "DELETE FROM tags WHERE id = ? AND workspace_id = ?"
  ).bind(tagId, workspaceId).run();
  return c.json({ success: true });
});

// src/handlers/settings.ts
var settingsRouter = new Hono2();
settingsRouter.use("*", withAuth);
settingsRouter.get("/:workspaceId/settings", async (c) => {
  const { workspaceId } = c.req.param();
  const row = await c.env.DB.prepare(
    `SELECT require_project as requireProject, require_tag as requireTag, require_description as requireDescription
     FROM workspace_settings WHERE workspace_id = ?`
  ).bind(workspaceId).first();
  return c.json(row || { requireProject: 0, requireTag: 0, requireDescription: 0 });
});
settingsRouter.post("/:workspaceId/settings", async (c) => {
  const { workspaceId } = c.req.param();
  const body = await c.req.json().catch(() => ({}));
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const flags = {
    requireProject: body?.requireProject ? 1 : 0,
    requireTag: body?.requireTag ? 1 : 0,
    requireDescription: body?.requireDescription ? 1 : 0
  };
  await c.env.DB.prepare(
    `INSERT INTO workspace_settings (workspace_id, require_project, require_tag, require_description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(workspace_id) DO UPDATE SET
         require_project = excluded.require_project,
         require_tag = excluded.require_tag,
         require_description = excluded.require_description,
         updated_at = excluded.updated_at`
  ).bind(workspaceId, flags.requireProject, flags.requireTag, flags.requireDescription, now, now).run();
  return c.json({ ok: true, updatedAt: now, ...flags });
});

// src/handlers/userSettings.ts
var userSettingsRouter = new Hono2();
userSettingsRouter.use("*", withAuth);
userSettingsRouter.get("/settings/user", async (c) => {
  const user = c.get("user");
  if (!user?.id)
    return c.json({ timeFormat: "hms", rounding: null });
  const row = await c.env.DB.prepare("SELECT time_format as timeFormat, rounding FROM user_settings WHERE user_id = ?").bind(user.id).first();
  return c.json(row || { timeFormat: "hms", rounding: null });
});
userSettingsRouter.post("/settings/user", async (c) => {
  const user = c.get("user");
  if (!user?.id)
    return c.json({ error: "unauthorized" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const tf = body?.timeFormat || "hms";
  const rounding = body?.rounding ?? null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await c.env.DB.prepare(
    `INSERT INTO user_settings (user_id, time_format, rounding, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         time_format = excluded.time_format,
         rounding = excluded.rounding,
         updated_at = excluded.updated_at`
  ).bind(user.id, tf, rounding, now, now).run();
  return c.json({ ok: true, timeFormat: tf, rounding, updatedAt: now });
});

// src/durable-objects/Timer.ts
var Timer = class {
  state;
  env;
  clients;
  constructor(state, env2) {
    this.state = state;
    this.env = env2;
    this.clients = /* @__PURE__ */ new Set();
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    this.clients.add(server);
    server.addEventListener("message", (event) => {
      for (const ws of this.clients) {
        try {
          ws.send(event.data);
        } catch {
        }
      }
    });
    const cleanup = /* @__PURE__ */ __name(() => {
      this.clients.delete(server);
      try {
        server.close();
      } catch {
      }
    }, "cleanup");
    server.addEventListener("close", cleanup);
    server.addEventListener("error", cleanup);
    return new Response(null, { status: 101, webSocket: client });
  }
};
__name(Timer, "Timer");

// src/index.ts
var app = new Hono2();
app.use("*", cors({ origin: "*", allowHeaders: ["*"], allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"] }));
app.route("/api/workspaces", timerRouter);
app.route("/api/workspaces", projectsRouter);
app.route("/api/workspaces", timeEntriesRouter);
app.route("/api/workspaces", clientsRouter);
app.route("/api/workspaces", tasksRouter);
app.route("/api/workspaces", tagsRouter);
app.route("/api/workspaces", settingsRouter);
app.route("/api", userSettingsRouter);
app.get("/ws", async (c) => {
  const url = new URL(c.req.url);
  const workspaceId = url.searchParams.get("workspaceId");
  if (!workspaceId) {
    return c.json({ error: "workspaceId is required" }, 400);
  }
  const id = c.env.TIMER.idFromName(workspaceId);
  const stub = c.env.TIMER.get(id);
  return await stub.fetch(c.req.raw);
});
var src_default = app;

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError(e);
    return Response.json(error3, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-J1bpDp/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env2, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-J1bpDp/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
__name(__Facade_ScheduledController__, "__Facade_ScheduledController__");
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Timer,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map

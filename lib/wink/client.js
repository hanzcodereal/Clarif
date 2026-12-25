import crypto from "node:crypto";

var SECRETS = {
  "6184556760494309377": "aTq3qEh_1ILmsPIt",
  "6363893335161044992": "Emgp*Euwy+$f8#bT"
};

var SIG_VERSION = "1.2";

function secretFor(clientId) {
  return Object.prototype.hasOwnProperty.call(SECRETS, String(clientId)) ? SECRETS[String(clientId)] : "";
}

function md5NibbleSwapHex(buf) {
  const d = crypto.createHash("md5").update(buf).digest();
  let out = "";
  for (const b of d) {
    out += (b & 15).toString(16) + (b >> 4).toString(16);
  }
  return out;
}

function pathOf(urlPath) {
  let p = urlPath || "";
  if (p.startsWith("/v")) {
    const i = p.indexOf("/", 2);
    p = i !== -1 ? p.slice(i + 1) : p;
  } else if (p.startsWith("/")) {
    p = p.slice(1);
  }
  return p;
}

function sign(path8, values, clientId, tsMs) {
  const ts = tsMs == null ? Date.now() : tsMs;
  const parts = [Buffer.from(path8, "utf8")];
  for (const v of values.map(String).slice().sort()) {
    parts.push(Buffer.from(v, "utf8"));
  }
  parts.push(Buffer.from(secretFor(clientId), "utf8"));
  parts.push(Buffer.from(String(ts), "ascii"));
  const sig = md5NibbleSwapHex(Buffer.concat(parts));
  return { sig, sigTime: String(ts), sigVersion: SIG_VERSION };
}

function signedParams(urlPath, params, clientId, opts = {}) {
  const values = params.map(([, v]) => String(v));
  if (opts.token) values.unshift(opts.token);
  const { sig, sigTime, sigVersion } = sign(pathOf(urlPath), values, clientId, opts.tsMs);
  return params.concat([["sig", sig], ["sigTime", sigTime], ["sigVersion", sigVersion]]);
}

var DEFAULT_BASE = "https://vesdk.meitu.com";

var SIGN_ID = "6363893335161044992";

var WEB_CLIENT_ID = "1189857476";

var UA = "okhttp/4.12.0";

function randomGid() {
  return String(Math.floor(1e9 + Math.random() * 9e9));
}

var COMMON = [
  ["version", "3.22.5"],
  ["vesdk_version", "7.11.4"],
  ["client_language", "zh_CN"],
  ["client_os", "14"],
  ["client_model", "Pixel 6"],
  ["client_network", "wifi"],
  ["client_channel_id", "official"],
  ["invoke_from", "1"]
];

var VesdkClient = class {
  constructor(opts = {}) {
    this.base = opts.base || DEFAULT_BASE;
    this.clientId = opts.clientId || WEB_CLIENT_ID;
    this.signId = opts.signId || SIGN_ID;
    this.token = opts.token || null;
    this.gid = opts.gid ? String(opts.gid) : randomGid();
    this.timeout = opts.timeout || 3e4;
  }
  setGid(gid) {
    this.gid = String(gid);
    return this;
  }
  _common(extra) {
    const m = new Map();
    m.set("client_id", this.clientId);
    for (const [k, v] of COMMON) m.set(k, v);
    if (this.gid) m.set("gid", this.gid);
    m.set("client_timestamp", String(Date.now()));
    for (const [k, v] of extra || []) m.set(k, v);
    return [...m.entries()];
  }
  async _request(method, path8, params) {
    const signed = signedParams(
      "/" + path8.replace(/^\//, ""),
      params,
      this.signId,
      this.token ? { token: this.token } : {}
    );
    const qs = new URLSearchParams(signed).toString();
    const headers = {
      "User-Agent": UA,
      "MT-User-Agent": `mtxx-3.22.5-Pixel 6-android-14 VESDK/7.11.4 ${UA}`,
      "Accept": "application/json"
    };
    if (this.token) headers["Access-Token"] = this.token;
    let url = `${this.base}/${path8.replace(/^\//, "")}`;
    let init = { method, headers };
    if (method === "GET") {
      url += "?" + qs;
    } else {
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      init.body = qs;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeout);
    init.signal = ctrl.signal;
    try {
      const res = await fetch(url, init);
      const text = await res.text();
      return { status: res.status, body: text };
    } finally {
      clearTimeout(timer);
    }
  }
  get(path8, params) {
    return this._request("GET", path8, this._common(params));
  }
  post(path8, params) {
    return this._request("POST", path8, this._common(params));
  }
  query(msgId, invokeFrom = 1) {
    return this.get("/meitu_ai/query", [["msg_id", msgId], ["invoke_from", String(invokeFrom)]]);
  }
  delivery(fields) {
    return this.post("/meitu_ai/delivery", Object.entries(fields).filter(([, v]) => v != null));
  }
};

export { VesdkClient, sign, randomGid };

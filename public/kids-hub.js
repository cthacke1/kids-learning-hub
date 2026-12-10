/* Playroom drop-in client. See INTEGRATION.md.
   Classic script (not type="module", not async). Put it first in <head>. */
(function () {
  if (window.KidsHub) return;

  var script = document.currentScript;
  var hub = "";
  try {
    hub = script && script.src ? new URL(script.src).origin : "";
  } catch (error) {
    hub = "";
  }

  var TOKEN_KEY = "playroom-token";
  var params = new URLSearchParams(window.location.search);
  var code = params.get("hub_code");
  if (code && window.history && window.history.replaceState) {
    params.delete("hub_code");
    var query = params.toString();
    var next = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
    window.history.replaceState(null, "", next);
  }

  var memoryToken = null;

  function storageGet() {
    try {
      return window.sessionStorage.getItem(TOKEN_KEY);
    } catch (error) {
      return memoryToken;
    }
  }

  function storageSet(value) {
    memoryToken = value;
    try {
      window.sessionStorage.setItem(TOKEN_KEY, value);
    } catch (error) {
      /* private mode can block storage; the in-memory copy still works */
    }
  }

  function storageClear() {
    memoryToken = null;
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      /* ignore */
    }
  }

  var pending = null;

  function ensure() {
    if (!pending) {
      pending = (async function () {
        var existing = storageGet();
        if (existing) return existing;
        if (!code || !hub) return null;
        var res;
        try {
          res = await fetch(hub + "/api/game/exchange", {
            method: "POST",
            credentials: "omit",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: code }),
          });
        } catch (error) {
          return null;
        }
        if (!res.ok) return null;
        var data = await res.json();
        if (!data || typeof data.token !== "string") return null;
        storageSet(data.token);
        return data.token;
      })();
    }
    return pending;
  }

  async function call(method, path, body) {
    var token = await ensure();
    if (!token) return null;
    var res = await fetch(hub + path, {
      method: method,
      credentials: "omit",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) {
      storageClear();
      pending = Promise.resolve(null);
      var expired = new Error("Playroom session expired. Open this game from Playroom again.");
      expired.code = "expired";
      throw expired;
    }
    if (!res.ok) {
      throw new Error("Playroom could not save or load progress (" + res.status + ").");
    }
    return res.json();
  }

  var BACK_URL = "https://playroom-kids.netlify.app/";
  var BACK_ID = "playroom-back";
  var backPosition = "top-left";
  var backHidden = false;
  var backReady = false;
  var backMounting = false;

  var BACK_STYLE = [
    ":host{position:fixed;z-index:2147483000;left:max(12px, env(safe-area-inset-left, 0px));top:max(12px, env(safe-area-inset-top, 0px));bottom:auto;width:max-content;max-width:calc(100vw - 24px);margin:0;padding:0;border:0;background:transparent;}",
    ":host([data-position=\"bottom-left\"]){top:auto;bottom:max(12px, env(safe-area-inset-bottom, 0px));}",
    "a{display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;min-width:44px;min-height:44px;padding:10px 14px;border-radius:999px;background:#241c16;color:#fffdf8;border:3px solid #fffdf8;box-shadow:0 4px 0 #000;font:800 18px/1.2 Nunito,\"Avenir Next\",\"Segoe UI\",sans-serif;text-decoration:none;}",
    "a:focus{outline:3px solid #e25b32;outline-offset:3px;}",
  ].join("");

  function backChoice(raw) {
    return String(raw || "").trim().toLowerCase();
  }

  function readBackAttr() {
    var raw = "";
    try {
      raw = script && typeof script.getAttribute === "function" ? script.getAttribute("data-playroom-back") : "";
    } catch (error) {
      raw = "";
    }
    var value = backChoice(raw);
    if (value === "hidden" || value === "off" || value === "none" || value === "false") backHidden = true;
    else if (value === "top-left" || value === "bottom-left") backPosition = value;
  }

  function findBack() {
    try {
      if (!document || typeof document.getElementById !== "function") return null;
      return document.getElementById(BACK_ID);
    } catch (error) {
      return null;
    }
  }

  function removeBack() {
    var node = findBack();
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function placeBack(host) {
    var bottom = backPosition === "bottom-left";
    host.setAttribute("data-position", backPosition);
    host.style.setProperty("position", "fixed", "important");
    host.style.setProperty("z-index", "2147483000", "important");
    host.style.setProperty("left", "max(12px, env(safe-area-inset-left, 0px))", "important");
    host.style.setProperty("width", "max-content", "important");
    host.style.setProperty("max-width", "calc(100vw - 24px)", "important");
    host.style.setProperty("margin", "0", "important");
    host.style.setProperty("padding", "0", "important");
    host.style.setProperty("top", bottom ? "auto" : "max(12px, env(safe-area-inset-top, 0px))", "important");
    host.style.setProperty("bottom", bottom ? "max(12px, env(safe-area-inset-bottom, 0px))" : "auto", "important");
  }

  function renderBack() {
    if (backHidden || !backReady) {
      if (backHidden) removeBack();
      return null;
    }
    var existing = findBack();
    if (existing) {
      placeBack(existing);
      return existing;
    }
    if (backMounting) return null;
    if (!document || typeof document.createElement !== "function") return null;
    var parent = document.body || document.documentElement;
    if (!parent || typeof parent.appendChild !== "function") return null;
    backMounting = true;
    try {
      existing = findBack();
      if (existing) {
        placeBack(existing);
        return existing;
      }
      var host = document.createElement("div");
      host.id = BACK_ID;
      host.className = "playroom-back";
      placeBack(host);
      var link = document.createElement("a");
      link.href = BACK_URL;
      link.setAttribute("aria-label", "Back to Playroom");
      link.tabIndex = 0;
      link.textContent = "\u{1F3E0} Back to Playroom";
      var shadow = null;
      try {
        shadow = host.attachShadow({ mode: "open" });
      } catch (error) {
        shadow = null;
      }
      if (shadow) {
        var style = document.createElement("style");
        style.textContent = BACK_STYLE;
        shadow.appendChild(style);
        shadow.appendChild(link);
      } else {
        link.setAttribute(
          "style",
          "display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;min-width:44px;min-height:44px;padding:10px 14px;border-radius:999px;background:#241c16;color:#fffdf8;border:3px solid #fffdf8;font:800 18px/1.2 Nunito,sans-serif;text-decoration:none;",
        );
        host.appendChild(link);
      }
      parent.appendChild(host);
      return host;
    } finally {
      backMounting = false;
    }
  }

  function showBack(options) {
    if (options && typeof options === "object") {
      if (options.hidden === true || options.position === "hidden" || options.position === "off") {
        backHidden = true;
        removeBack();
        return null;
      }
      var position = backChoice(options.position);
      if (position === "top-left" || position === "bottom-left") {
        backPosition = position;
        backHidden = false;
      } else if (options.hidden === false) {
        backHidden = false;
      }
    }
    if (!backReady || backHidden) return findBack();
    return renderBack();
  }

  function bootBack() {
    ensure().then(function (token) {
      backReady = !!token;
      if (backReady) renderBack();
      else removeBack();
    }).catch(function () {
      backReady = false;
      removeBack();
    });
  }

  function whenDomReady(fn) {
    try {
      if (!document || typeof document.addEventListener !== "function" || typeof document.createElement !== "function") return;
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
      else fn();
    } catch (error) {
      /* a page without a DOM, or a test sandbox, skips the button */
    }
  }

  readBackAttr();

  window.KidsHub = {
    active: function () {
      return ensure().then(function (token) {
        return !!token;
      });
    },
    session: function () {
      return call("GET", "/api/game/session");
    },
    load: function () {
      return call("GET", "/api/game/progress");
    },
    save: function (progress) {
      return call("PUT", "/api/game/progress", progress);
    },
    backButton: function (options) {
      return showBack(options);
    },
  };

  if (code) ensure();
  whenDomReady(bootBack);
})();

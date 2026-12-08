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
  };

  if (code) ensure();
})();

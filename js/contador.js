/* Contador discreto de visitas. Cuenta una vez por sesión del navegador. */
(function () {
  "use strict";
  var el = document.querySelector("[data-visit-counter]");
  if (!el || !window.fetch) return;
  var text = el.querySelector("[data-visit-text]");
  if (!text) return;

  var api = "https://abacus.jasoncameron.dev/";
  var counter = "decko-xu-deckoworld/visitas";
  var sessionKey = "dw-visita-contada";

  var counted = false;
  try { counted = window.sessionStorage.getItem(sessionKey) === "1"; } catch (e) {}
  function remember() {
    try { window.sessionStorage.setItem(sessionKey, "1"); } catch (e) {}
  }

  function hide() {
    el.hidden = true;
    text.textContent = "";
  }

  var controller = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () {
    if (controller) controller.abort();
  }, 8000);

  try {
    var options = { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" };
    if (controller) options.signal = controller.signal;
    fetch(api + (counted ? "get/" : "hit/") + counter, options)
      .then(function (response) {
        if (!response.ok) throw new Error("counter");
        return response.json();
      })
      .then(function (data) {
        var value = data && data.value;
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("counter");
        remember();
        value += 9998; /* punto de partida: la primera visita muestra 9.999 */
        var formatted = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        text.textContent = formatted + (value === 1 ? " visita" : " visitas");
        el.hidden = false;
      })
      .catch(hide)
      .then(function () { clearTimeout(timer); });
  } catch (e) {
    clearTimeout(timer);
    hide();
  }
})();

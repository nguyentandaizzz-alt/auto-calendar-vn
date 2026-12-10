// ===============================
// Auto Calendar VN v2 - Web App
// Chạy trên GitHub Pages; khi mở trong Illustrator (qua vỏ CEP) sẽ gọi JSX để vẽ lịch.
// Developed by Đại Nguyễn - QuickForm Suite
// ===============================
(function () {
  var APP_VERSION = "2.0.0";
  var WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  var ART_W = 800, ART_H = 500, TZ = 7;

  var $ = function (id) { return document.getElementById(id); };
  var yearEl = $("year"), monthEl = $("month"), fullEl = $("fullYear"),
      lunarEl = $("lunar"), gridEl = $("grid"), btn = $("createBtn"),
      statusEl = $("status"), badge = $("modeBadge");

  var cs = null;
  try {
    if (window.__adobe_cep__ && typeof CSInterface !== "undefined") cs = new CSInterface();
  } catch (e) { cs = null; }

  var jsxLoaded = false;
  var now = new Date();
  var pvYear = now.getFullYear(), pvMonth = now.getMonth() + 1;

  // ---------- Khởi tạo form ----------
  yearEl.value = pvYear;
  for (var i = 1; i <= 12; i++) {
    var o = document.createElement("option");
    o.value = i; o.textContent = "Tháng " + i;
    monthEl.appendChild(o);
  }
  monthEl.value = pvMonth;
  $("appVer").textContent = "v" + APP_VERSION;

  function syncState() {
    monthEl.disabled = fullEl.checked;
    document.body.classList.toggle("no-lunar", !lunarEl.checked);
  }

  function setStatus(msg, cls) {
    statusEl.textContent = msg || "";
    statusEl.className = "status" + (cls ? " " + cls : "");
  }

  // ---------- Xem trước ----------
  function renderPreview() {
    var m = Lunar.buildMonth(pvYear, pvMonth, TZ);
    $("pvTitle").textContent = "Tháng " + pvMonth + " / " + pvYear;
    var g = $("pvGrid");
    var html = "";
    for (var i = 0; i < 7; i++) html += '<div class="wd' + (i === 0 ? " sun" : "") + '">' + WEEKDAYS[i] + "</div>";
    for (var b = 0; b < m.firstWeekday; b++) html += '<div class="cell"></div>';
    var isCur = (pvYear === now.getFullYear() && pvMonth === now.getMonth() + 1);
    for (var k = 0; k < m.days.length; k++) {
      var d = m.days[k];
      var col = (m.firstWeekday + k) % 7;
      var cls = "cell day" + (col === 0 ? " sun" : "") + (isCur && d.d === now.getDate() ? " today" : "");
      html += '<div class="' + cls + '"><span class="s">' + d.d + '</span><span class="l' +
        (d.ld === 1 ? " first" : "") + '">' + d.lunar + "</span></div>";
    }
    g.innerHTML = html;
  }

  function shiftPreview(delta) {
    pvMonth += delta;
    if (pvMonth < 1) { pvMonth = 12; pvYear--; }
    if (pvMonth > 12) { pvMonth = 1; pvYear++; }
    yearEl.value = pvYear;
    monthEl.value = pvMonth;
    renderPreview();
  }

  function onFormChange() {
    var y = parseInt(yearEl.value, 10);
    if (!isNaN(y) && y >= 1900 && y <= 2199) pvYear = y;
    pvMonth = parseInt(monthEl.value, 10) || 1;
    syncState();
    renderPreview();
  }

  // ---------- Giao tiếp Illustrator ----------
  // Đổi ký tự ngoài ASCII thành \uXXXX để ExtendScript đọc đúng tiếng Việt
  function toJsxLiteral(obj) {
    return JSON.stringify(obj).replace(/[\u007f-￿]/g, function (c) {
      return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
    });
  }

  function evalJsx(script) {
    return new Promise(function (resolve) { cs.evalScript(script, resolve); });
  }

  function ensureJsx() {
    if (jsxLoaded) return Promise.resolve();
    return fetch("jsx/calendar.jsx?v=" + APP_VERSION + "-" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("Không tải được calendar.jsx (" + r.status + ")");
        return r.text();
      })
      .then(function (src) { return evalJsx(src); })
      .then(function (res) {
        if (res !== "ACV_READY") throw new Error("Nạp JSX lỗi: " + res);
        jsxLoaded = true;
      });
  }

  function buildConfig() {
    var year = parseInt(yearEl.value, 10);
    if (isNaN(year) || year < 1900 || year > 2199) throw new Error("Năm không hợp lệ (1900–2199).");
    var list = [];
    if (fullEl.checked) { for (var m = 1; m <= 12; m++) list.push(m); }
    else list.push(parseInt(monthEl.value, 10));
    return {
      artW: ART_W, artH: ART_H,
      includeLunar: lunarEl.checked,
      drawGrid: gridEl.checked,
      weekdays: WEEKDAYS,
      months: list.map(function (mm) {
        var data = Lunar.buildMonth(year, mm, TZ);
        data.title = "Tháng " + mm + " / " + year;
        return data;
      })
    };
  }

  function createCalendar() {
    if (!cs) {
      setStatus("Đang ở chế độ xem trước. Mở panel trong Illustrator để tạo lịch.", "err");
      return;
    }
    var cfg;
    try { cfg = buildConfig(); } catch (e) { setStatus(e.message, "err"); return; }

    btn.disabled = true;
    setStatus("Đang tạo lịch…");
    ensureJsx()
      .then(function () { return evalJsx("ACV_create(" + toJsxLiteral(cfg) + ")"); })
      .then(function (res) {
        res = String(res || "");
        if (res.indexOf("OK|") === 0) {
          var n = res.split("|")[1];
          setStatus("Đã tạo lịch " + n + " tháng, năm " + cfg.months[0].year + ".", "ok");
        } else {
          setStatus(res.replace(/^ERR\|/, "Lỗi: ") || "Illustrator không phản hồi.", "err");
        }
      })
      .catch(function (e) { setStatus(e.message || String(e), "err"); })
      .then(function () { btn.disabled = false; });
  }

  // ---------- Chế độ ----------
  if (cs) {
    badge.textContent = "● Đã kết nối Illustrator";
    badge.className = "badge ok";
  } else {
    badge.textContent = "Chế độ xem trước trên trình duyệt — mở trong Illustrator để tạo lịch";
    badge.className = "badge warn";
  }

  yearEl.addEventListener("change", onFormChange);
  monthEl.addEventListener("change", onFormChange);
  fullEl.addEventListener("change", syncState);
  lunarEl.addEventListener("change", syncState);
  $("prevM").addEventListener("click", function () { shiftPreview(-1); });
  $("nextM").addEventListener("click", function () { shiftPreview(1); });
  btn.addEventListener("click", createCalendar);

  syncState();
  renderPreview();
})();

// ===============================
// Auto Calendar VN v2 - Web App (QuickForm Suite)
// Chạy trên GitHub Pages; mở trong Illustrator qua vỏ CEP thì vẽ được lịch.
// Developed by Đại Nguyễn
// ===============================
(function () {
  var APP_VERSION = "2.3.0";
  var STORE_KEY = "acv2.settings";
  var L = window.CalLayout;

  var DEFAULTS = {
    type: "month", year: new Date().getFullYear(), from: 1, to: 12, yearCols: "3",
    weekStart: "1", wdStyle: "short",
    paper: "a4l", customW: 300, customH: 200, margin: 12, colorMode: "cmyk", abCols: "3",
    lunar: true, lunarSub: true, canChi: true, hlRam: true, tietKhi: false, adjacent: true,
    holidays: "name", grid: "lines",
    theme: "classic", colors: null, scale: 100,
    fTitle: "Arial-BoldMT", fNum: "Arial-BoldMT", fSmall: "ArialMT"
  };
  var COLOR_KEYS = [
    ["title", "Tiêu đề"], ["text", "Ngày thường"], ["sun", "CN & lễ"], ["lunar", "Âm lịch"],
    ["grid", "Đường kẻ"], ["cell", "Nền ô"], ["hl", "Mùng 1/Rằm"], ["paper", "Nền giấy"]
  ];

  var $ = function (id) { return document.getElementById(id); };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------- Trạng thái ----------
  var S = clone(DEFAULTS);
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (saved) for (var k in saved) if (k in DEFAULTS) S[k] = saved[k];
  } catch (e) {}
  if (!S.colors) S.colors = clone(L.THEMES[S.theme] || L.THEMES.classic);

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {}
  }

  var cs = null;
  try { if (window.__adobe_cep__ && typeof CSInterface !== "undefined") cs = new CSInterface(); } catch (e) { cs = null; }

  // ---------- Dựng control ----------
  function fillMonths(sel) {
    for (var i = 1; i <= 12; i++) {
      var o = document.createElement("option");
      o.value = i; o.textContent = "Tháng " + i;
      sel.appendChild(o);
    }
  }
  fillMonths($("from")); fillMonths($("to"));
  Object.keys(L.PAPERS).forEach(function (key) {
    var p = L.PAPERS[key], o = document.createElement("option");
    o.value = key; o.textContent = p.n + (key === "v1" ? "" : " — " + Math.round(p.w) + "×" + Math.round(p.h) + " mm");
    $("paper").appendChild(o);
  });
  var oc = document.createElement("option"); oc.value = "custom"; oc.textContent = "Tùy chỉnh…";
  $("paper").appendChild(oc);

  // Chủ đề màu
  Object.keys(L.THEMES).forEach(function (key) {
    var t = L.THEMES[key], b = document.createElement("button");
    b.className = "theme"; b.dataset.theme = key;
    b.innerHTML = "<i><b style='background:" + t.title + "'></b><b style='background:" + t.sun + "'></b><b style='background:" + t.lunar + "'></b></i>" + t.n;
    b.onclick = function () { S.theme = key; S.colors = clone(t); syncUI(); update(); };
    $("themes").appendChild(b);
  });
  COLOR_KEYS.forEach(function (ck) {
    var w = document.createElement("label"); w.className = "cpick";
    w.innerHTML = "<input type='color' data-color='" + ck[0] + "'/>" + ck[1];
    $("colors").appendChild(w);
  });

  // ---------- Đồng bộ UI <-> trạng thái ----------
  var INPUTS = ["year", "from", "to", "wdStyle", "paper", "customW", "customH", "margin", "abCols", "scale", "fTitle", "fNum", "fSmall"];
  var CHECKS = ["lunar", "lunarSub", "canChi", "hlRam", "tietKhi", "adjacent"];

  function syncUI() {
    INPUTS.forEach(function (id) { $(id).value = S[id]; });
    CHECKS.forEach(function (id) { $(id).checked = !!S[id]; });
    Array.prototype.forEach.call(document.querySelectorAll(".seg"), function (seg) {
      var v = String(S[seg.dataset.name]);
      Array.prototype.forEach.call(seg.children, function (b) { b.classList.toggle("on", b.dataset.v === v); });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".theme"), function (b) {
      b.classList.toggle("on", b.dataset.theme === S.theme);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-color]"), function (inp) {
      inp.value = S.colors[inp.dataset.color].toLowerCase();
    });
    $("marginVal").textContent = S.margin + " mm";
    $("scaleVal").textContent = S.scale + "%";
    $("customRow").style.display = S.paper === "custom" ? "" : "none";
    $("rangeRow").style.display = S.type === "year" ? "none" : "";
    $("yearColsRow").style.display = S.type === "year" ? "" : "none";
    var dis = !S.lunar;
    ["lunarSub", "hlRam"].forEach(function (id) { $(id).closest(".sw").style.opacity = dis ? 0.45 : 1; });
    var y = parseInt(S.year, 10);
    $("canChiYear").textContent = (y >= 1900 && y <= 2199) ? Lunar.yearCanChi(y) : "—";
  }

  INPUTS.forEach(function (id) {
    $(id).addEventListener("input", function () {
      var el = $(id);
      S[id] = el.type === "number" || el.type === "range" ? Number(el.value) : el.value;
      if (id === "from" && Number(S.from) > Number(S.to)) S.to = S.from;
      if (id === "to" && Number(S.to) < Number(S.from)) S.from = S.to;
      syncUI(); update();
    });
  });
  CHECKS.forEach(function (id) {
    $(id).addEventListener("change", function () { S[id] = $(id).checked; syncUI(); update(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".seg"), function (seg) {
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      S[seg.dataset.name] = b.dataset.v; pvIndex = 0; syncUI(); update();
    });
  });
  $("colors").addEventListener("input", function (e) {
    var key = e.target.dataset.color; if (!key) return;
    S.colors[key] = e.target.value.toUpperCase(); S.theme = "custom"; syncUI(); update();
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-step]"), function (b) {
    b.onclick = function () { S.year = Number(S.year) + Number(b.dataset.step); syncUI(); update(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
    t.onclick = function () {
      Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (x) { x.classList.toggle("active", x === t); });
      Array.prototype.forEach.call(document.querySelectorAll(".pane"), function (p) { p.classList.toggle("active", p.id === t.dataset.tab); });
    };
  });
  $("reset").onclick = function () {
    var y = S.year; S = clone(DEFAULTS); S.year = y; S.colors = clone(L.THEMES.classic);
    syncUI(); update();
  };

  // ---------- Tùy chọn cho bộ bố cục ----------
  function options() {
    var y = parseInt(S.year, 10);
    if (isNaN(y) || y < 1900 || y > 2199) throw new Error("Năm phải trong khoảng 1900–2199.");
    if (S.paper === "custom" && (!(S.customW >= 50) || !(S.customH >= 50))) throw new Error("Khổ tùy chỉnh tối thiểu 50 mm.");
    return {
      year: y, type: S.type, from: Number(S.from), to: Number(S.to), yearCols: Number(S.yearCols),
      weekStart: Number(S.weekStart), wdStyle: S.wdStyle,
      paper: S.paper, customW: Number(S.customW), customH: Number(S.customH), margin: Number(S.margin),
      lunar: S.lunar, lunarSub: S.lunarSub, canChi: S.canChi, hlRam: S.hlRam, tietKhi: S.tietKhi,
      adjacent: S.adjacent, holidays: S.holidays, grid: S.grid,
      colors: S.colors, scale: Number(S.scale) / 100
    };
  }

  // ---------- Xem trước SVG ----------
  var pvIndex = 0, pages = [];

  function cssFont(ps) {
    var fam = String(ps || "").split("-")[0].replace(/(PSMT|MT|PS)$/, "").replace(/([a-z])([A-Z])/g, "$1 $2");
    var bold = /Bold|Black|Heavy|Semibold|SemiBold|Extra/i.test(ps);
    return { fam: "'" + fam + "', Inter, Arial, sans-serif", w: bold ? 700 : 400 };
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  function pageSVG(pg) {
    var fonts = { title: cssFont(S.fTitle), num: cssFont(S.fNum), small: cssFont(S.fSmall) };
    var out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + pg.w.toFixed(1) + " " + pg.h.toFixed(1) +
      '" width="' + pg.w.toFixed(0) + '" height="' + pg.h.toFixed(0) + '">'];
    var order = { bg: 0, photo: 1, grid: 2, cal: 3 };
    var items = pg.items.slice().sort(function (a, b) { return order[a.L] - order[b.L]; });
    items.forEach(function (it) {
      if (it.k === "t") {
        var f = fonts[it.f];
        out.push('<text x="' + it.x.toFixed(2) + '" y="' + it.y.toFixed(2) + '" font-size="' + it.z.toFixed(2) +
          '" font-family="' + f.fam.replace(/"/g, "") + '" font-weight="' + f.w + '" fill="' + it.c +
          '" text-anchor="' + (it.a === "r" ? "end" : it.a === "c" ? "middle" : "start") + '">' + esc(it.s) + "</text>");
      } else if (it.k === "r") {
        out.push('<rect x="' + it.x.toFixed(2) + '" y="' + it.y.toFixed(2) + '" width="' + it.w.toFixed(2) + '" height="' + it.h.toFixed(2) +
          '" rx="' + it.r.toFixed(2) + '" fill="' + (it.fill || "none") + '" stroke="' + (it.st || "none") + '" stroke-width="' + it.sw + '"/>');
      } else if (it.k === "l") {
        out.push('<line x1="' + it.x1.toFixed(2) + '" y1="' + it.y1.toFixed(2) + '" x2="' + it.x2.toFixed(2) + '" y2="' + it.y2.toFixed(2) +
          '" stroke="' + it.c + '" stroke-width="' + it.sw + '"/>');
      }
    });
    out.push("</svg>");
    return out.join("");
  }

  var timer = null;
  function update() {
    save();
    clearTimeout(timer);
    timer = setTimeout(render, 60);
  }

  function render() {
    try { pages = L.buildPages(options()); }
    catch (e) { $("pvBox").innerHTML = ""; $("pvInfo").textContent = e.message; pages = []; return; }
    if (pvIndex >= pages.length) pvIndex = pages.length - 1;
    if (pvIndex < 0) pvIndex = 0;
    var pg = pages[pvIndex];
    $("pvBox").innerHTML = pageSVG(pg);
    $("pvName").textContent = pg.name + "  (" + (pvIndex + 1) + "/" + pages.length + ")";
    $("pvPrev").disabled = pvIndex === 0;
    $("pvNext").disabled = pvIndex === pages.length - 1;
    var mm = (pg.w / L.MM).toFixed(0) + "×" + (pg.h / L.MM).toFixed(0) + " mm";
    $("pvInfo").textContent = pages.length + " artboard · " + mm + " · " + (S.colorMode === "cmyk" ? "CMYK" : "RGB");
  }

  $("pvPrev").onclick = function () { pvIndex--; render(); };
  $("pvNext").onclick = function () { pvIndex++; render(); };

  // ---------- Illustrator ----------
  function setStatus(msg, cls) { $("status").textContent = msg || ""; $("status").className = "status" + (cls ? " " + cls : ""); }
  function progress(p) {
    $("progress").classList.toggle("show", p != null);
    $("progress").firstChild.style.width = ((p || 0) * 100).toFixed(0) + "%";
  }
  // Ký tự ngoài ASCII -> \uXXXX để ExtendScript đọc đúng tiếng Việt
  function lit(obj) {
    return JSON.stringify(obj).replace(/[\u007f-￿]/g, function (c) {
      return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
    });
  }
  function evalJsx(script) { return new Promise(function (res) { cs.evalScript(script, res); }); }
  function check(res) {
    res = String(res == null ? "" : res);
    if (res === "OK" || res === "ACV_READY") return res;
    throw new Error(res.indexOf("ERR|") === 0 ? "Lỗi Illustrator: " + res.slice(4) : "Illustrator không phản hồi (" + res + ")");
  }

  var jsxLoaded = false;
  function ensureJsx() {
    if (jsxLoaded) return Promise.resolve();
    // XMLHttpRequest thay cho fetch để chạy được trên CEP đời cũ (Ai CC 2017+)
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open("GET", "jsx/calendar.jsx?v=" + APP_VERSION + "-" + Date.now(), true);
      x.onload = function () {
        if (x.status >= 200 && x.status < 300) resolve(x.responseText);
        else reject(new Error("Không tải được calendar.jsx (" + x.status + ")"));
      };
      x.onerror = function () { reject(new Error("Không tải được calendar.jsx (mất mạng?)")); };
      x.send();
    }).then(evalJsx).then(check).then(function () { jsxLoaded = true; });
  }

  function round(pg) {
    // làm tròn số để gói dữ liệu nhỏ hơn
    return JSON.parse(JSON.stringify(pg, function (k, v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; }));
  }

  function create() {
    if (!cs) { setStatus("Đang xem trên trình duyệt. Mở panel trong Illustrator để tạo lịch.", "err"); return; }
    var list;
    try { list = L.buildPages(options()); } catch (e) { setStatus(e.message, "err"); return; }
    $("createBtn").disabled = true;
    setStatus("Đang chuẩn bị…"); progress(0);
    var cfg = {
      w: list[0].w, h: list[0].h, cmyk: S.colorMode === "cmyk", abCols: Number(S.abCols), gap: 40,
      fonts: { title: S.fTitle, num: S.fNum, small: S.fSmall },
      layerNames: { bg: "Nền", photo: "Ảnh", grid: "Lưới", cal: "Lịch" }
    };
    var chain = ensureJsx().then(function () { return evalJsx("ACV_begin(" + lit(cfg) + ")"); }).then(check);
    list.forEach(function (pg, i) {
      chain = chain.then(function () {
        setStatus("Đang vẽ " + pg.name + "…");
        return evalJsx("ACV_page(" + i + "," + lit(round(pg)) + ")");
      }).then(check).then(function () { progress((i + 1) / list.length); });
    });
    chain.then(function () { return evalJsx("ACV_end()"); }).then(check)
      .then(function () { setStatus("Xong! Đã tạo " + list.length + " artboard.", "ok"); })
      .catch(function (e) { setStatus(e.message || String(e), "err"); })
      .then(function () { $("createBtn").disabled = false; setTimeout(function () { progress(null); }, 800); });
  }
  $("createBtn").onclick = create;

  $("loadFonts").onclick = function () {
    if (!cs) { setStatus("Cần mở trong Illustrator để lấy danh sách font.", "err"); return; }
    setStatus("Đang đọc font…");
    ensureJsx().then(function () { return evalJsx("ACV_fonts()"); }).then(function (res) {
      var names = String(res || "").split("\n").filter(Boolean);
      $("fontList").innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
      setStatus("Đã nạp " + names.length + " font. Gõ vào ô font để chọn.", "ok");
    }).catch(function (e) { setStatus(e.message, "err"); });
  };

  // ---------- Khởi động ----------
  $("appVer").textContent = "v" + APP_VERSION;
  var conn = $("conn");
  if (cs) { conn.className = "conn ok"; conn.title = "Đã kết nối Illustrator"; }
  else {
    conn.title = "Chế độ xem trước trên trình duyệt";
    $("createBtn").textContent = "Mở trong Illustrator để tạo lịch";
  }
  syncUI();
  render();

  // ---------- Intro logo (mỗi lần mở panel) ----------
  (function intro() {
    var el = $("intro");
    if (!el) return;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      el.className = "intro out";
      document.body.className = "ready";
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 500);
      // gỡ class animation để sticky/transform trở lại bình thường
      setTimeout(function () { document.body.className = ""; }, 1300);
    }
    el.addEventListener("click", finish);
    setTimeout(finish, 1750);
  })();
})();

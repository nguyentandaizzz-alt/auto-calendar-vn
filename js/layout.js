/*
 * Auto Calendar VN v2 - Bộ tính bố cục.
 * Từ tùy chọn -> danh sách trang, mỗi trang là danh sách hình (chữ, khung, đường).
 * Xem trước (SVG) và Illustrator (JSX) vẽ cùng một dữ liệu này nên giống hệt nhau.
 * Đơn vị: point (pt), gốc tọa độ góc trên-trái trang, trục y đi xuống.
 * Chữ: y là đường chân chữ (baseline); a = "l" | "c" | "r" là căn lề tại x.
 */
(function (global) {
  var MM = 72 / 25.4;

  var WD = {
    short: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
    full: ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"],
    en: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
  };

  var PAPERS = {
    a4l: { n: "A4 ngang", w: 297, h: 210 },
    a4p: { n: "A4 dọc", w: 210, h: 297 },
    a3l: { n: "A3 ngang", w: 420, h: 297 },
    a3p: { n: "A3 dọc", w: 297, h: 420 },
    a5l: { n: "A5 ngang", w: 210, h: 148 },
    desk: { n: "Lịch bàn 20×15 cm", w: 200, h: 150 },
    sq: { n: "Vuông 20×20 cm", w: 200, h: 200 },
    wall: { n: "Lịch treo 30×42 cm", w: 300, h: 420 },
    v1: { n: "Như bản v1 (800×500 pt)", w: 800 / MM, h: 500 / MM }
  };

  var THEMES = {
    classic: { n: "Cổ điển", title: "#1F5FBF", text: "#1F5FBF", sun: "#E0303A", lunar: "#A8553A", grid: "#C9CED6", cell: "#F3F5F8", hl: "#FFE9E2", paper: "#FFFFFF" },
    tet: { n: "Đỏ Tết", title: "#C8102E", text: "#3A2A1F", sun: "#C8102E", lunar: "#B8860B", grid: "#E8C9A0", cell: "#FFF7EA", hl: "#FFE2D6", paper: "#FFFDF8" },
    qf: { n: "QuickForm", title: "#16945F", text: "#1E1E1E", sun: "#E5484D", lunar: "#16945F", grid: "#CFE9DD", cell: "#F0FAF5", hl: "#D6F5E7", paper: "#FFFFFF" },
    mono: { n: "Đen trắng", title: "#111111", text: "#111111", sun: "#111111", lunar: "#777777", grid: "#BBBBBB", cell: "#F2F2F2", hl: "#E2E2E2", paper: "#FFFFFF" },
    pastel: { n: "Pastel", title: "#6B5BD2", text: "#4A4A68", sun: "#E76F8A", lunar: "#8C8CB0", grid: "#DCD8F2", cell: "#F7F5FF", hl: "#FDE6EC", paper: "#FFFFFF" }
  };

  function mix(hex, toHex, t) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(toHex.slice(1), 16);
    function ch(v, s) { return (v >> s) & 255; }
    var r = Math.round(ch(a, 16) + (ch(b, 16) - ch(a, 16)) * t);
    var g = Math.round(ch(a, 8) + (ch(b, 8) - ch(a, 8)) * t);
    var bl = Math.round(ch(a, 0) + (ch(b, 0) - ch(a, 0)) * t);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1).toUpperCase();
  }

  function fit(str, width, size) {
    var max = Math.max(2, Math.floor(width / (size * 0.52)));
    return str.length > max ? str.slice(0, max - 1) + "…" : str;
  }

  function Builder(o) {
    this.o = o;
    this.items = [];
  }
  Builder.prototype.text = function (s, x, y, z, f, c, a, layer) {
    if (z < 2) return;
    this.items.push({ k: "t", s: String(s), x: x, y: y, z: z, f: f, c: c, a: a || "l", L: layer || "cal" });
  };
  Builder.prototype.rect = function (x, y, w, h, fill, stroke, sw, r, layer) {
    this.items.push({ k: "r", x: x, y: y, w: w, h: h, fill: fill || null, st: stroke || null, sw: sw || 0, r: r || 0, L: layer || "grid" });
  };
  Builder.prototype.line = function (x1, y1, x2, y2, c, sw) {
    this.items.push({ k: "l", x1: x1, y1: y1, x2: x2, y2: y2, c: c, sw: sw, L: "grid" });
  };

  /** Vẽ 1 khối tháng vào vùng (x, y, w, h). mini = khối nhỏ trong lịch năm */
  function monthBlock(B, x, y, w, h, year, month, mini) {
    var o = B.o, C = o.colors, sc = o.scale;
    var wdNames = WD[o.wdStyle] || WD.short;
    var firstWd = new Date(year, month - 1, 1).getDay();
    var dim = new Date(year, month, 0).getDate();
    var lead = (firstWd - o.weekStart + 7) % 7;
    var rows = mini ? 6 : Math.ceil((lead + dim) / 7);

    // ---- Tiêu đề ----
    var hh = h * (mini ? 0.14 : 0.17);
    if (mini) {
      B.text("Tháng " + month, x + w / 2, y + hh * 0.72, hh * 0.55 * sc, "title", C.title, "c");
    } else {
      var tz = hh * 0.5 * sc;
      B.text("Tháng " + month, x, y + hh * 0.55, tz, "title", C.title, "l");
      B.text(String(year), x + w, y + hh * 0.5, hh * 0.36 * sc, "title", C.title, "r");
      var mid = Lunar.dayInfo(15, month, year);
      if (o.canChi) B.text(Lunar.yearCanChi(mid.ly), x + w, y + hh * 0.82, hh * 0.19 * sc, "small", C.lunar, "r");
      if (o.lunar && o.lunarSub) {
        var a = Lunar.dayInfo(1, month, year), b = Lunar.dayInfo(dim, month, year);
        var sub = "Âm lịch: " + a.ld + "/" + a.lm + (a.leap ? "N" : "") + " – " + b.ld + "/" + b.lm + (b.leap ? "N" : "");
        if (o.canChi) sub += " · Tháng " + Lunar.LUNAR_MONTH_NAME[b.lm] + " " + Lunar.monthCanChi(b.lm, b.ly);
        B.text(sub, x, y + hh * 0.86, hh * 0.17 * sc, "small", C.lunar, "l");
      }
    }

    // ---- Hàng thứ ----
    var wh = h * (mini ? 0.09 : 0.075);
    var cw = w / 7;
    var wy = y + hh;
    var wz = Math.min(wh * 0.5, cw * (o.wdStyle === "full" ? 0.15 : 0.32)) * sc;
    for (var i = 0; i < 7; i++) {
      var wdi = (i + o.weekStart) % 7;
      B.text(wdNames[wdi], x + cw * i + cw / 2, wy + wh * 0.68, wz, "title", wdi === 0 ? C.sun : C.text, "c");
    }
    if (o.grid === "lines") B.line(x, wy + wh, x + w, wy + wh, C.text, mini ? 0.5 : 0.8);

    // ---- Ô ngày ----
    var gy = wy + wh, gh = h - hh - wh, ch = gh / rows;
    var base = Math.min(ch, cw * 1.1);
    var hasLunar = o.lunar;
    var showEvent = !mini && base * 0.12 * sc >= 3.2;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < 7; c++) {
        var dayN = r * 7 + c - lead + 1;
        var adj = dayN < 1 || dayN > dim;
        if (adj && !o.adjacent) continue;
        var dt = new Date(year, month - 1, dayN);
        var info = Lunar.dayInfo(dt.getDate(), dt.getMonth() + 1, dt.getFullYear());
        var cx = x + c * cw, cy = gy + r * ch;
        var red = info.wd === 0 || (o.holidays !== "none" && info.off);
        var numC = red ? C.sun : C.text;
        var lunC = info.ld === 1 ? C.sun : C.lunar;
        if (adj) { numC = mix(numC, C.paper, 0.68); lunC = mix(lunC, C.paper, 0.68); }

        var pad = Math.min(cw, ch) * 0.06;
        var special = hasLunar && o.hlRam && !adj && (info.ld === 1 || info.ld === 15);
        if (o.grid === "boxes") {
          B.rect(cx + pad, cy + pad, cw - pad * 2, ch - pad * 2, special ? C.hl : (adj ? mix(C.cell, C.paper, 0.6) : C.cell), null, 0, pad * 1.4);
        } else if (special) {
          B.rect(cx + pad, cy + pad, cw - pad * 2, ch - pad * 2, C.hl, null, 0, pad * 1.4);
        }

        var nz = base * (mini ? 0.42 : 0.4) * sc;
        var numY = cy + ch * (hasLunar ? (showEvent ? 0.48 : 0.55) : 0.64);
        B.text(info.d, cx + cw / 2, numY, nz, "num", numC, "c");
        if (hasLunar) {
          B.text(info.lunar, cx + cw / 2, cy + ch * (showEvent ? 0.71 : 0.84), base * (mini ? 0.22 : 0.17) * sc,
            info.ld === 1 ? "num" : "small", lunC, "c");
        }
        if (showEvent && !adj) {
          var ev = null, evC = C.lunar;
          if (o.holidays === "name" && info.hol) { ev = info.hol.s; evC = C.sun; }
          else if (o.tietKhi && info.tk) ev = info.tk;
          if (ev) {
            var ez = base * 0.115 * sc;
            B.text(fit(ev, cw * 0.95, ez), cx + cw / 2, cy + ch * 0.92, ez, "small", evC, "c");
          }
        }
      }
    }

    if (o.grid === "lines") {
      var sw = mini ? 0.3 : 0.5;
      for (var rr = 1; rr <= rows; rr++) B.line(x, gy + rr * ch, x + w, gy + rr * ch, C.grid, sw);
      for (var cc = 1; cc < 7; cc++) B.line(x + cc * cw, gy, x + cc * cw, gy + gh, C.grid, sw);
    }
  }

  function paperSize(o) {
    var p = o.paper === "custom" ? { w: o.customW, h: o.customH } : (PAPERS[o.paper] || PAPERS.a4l);
    return { w: p.w * MM, h: p.h * MM };
  }

  /** Trả về danh sách trang { name, w, h, items } */
  function buildPages(o) {
    var P = paperSize(o), m = o.margin * MM;
    var pages = [];
    var cx = m, cy = m, cwid = P.w - 2 * m, chei = P.h - 2 * m;

    function newPage(name) {
      var B = new Builder(o);
      B.rect(0, 0, P.w, P.h, o.colors.paper, null, 0, 0, "bg");
      return { name: name, w: P.w, h: P.h, B: B };
    }

    if (o.type === "year") {
      var pg = newPage("Năm " + o.year);
      var B = pg.B;
      var hh = chei * 0.11;
      B.text(String(o.year), cx, cy + hh * 0.78, hh * 0.85 * o.scale, "title", o.colors.title, "l");
      if (o.canChi) B.text("Năm " + Lunar.yearCanChi(o.year), cx + cwid, cy + hh * 0.72, hh * 0.32 * o.scale, "title", o.colors.lunar, "r");
      var cols = o.yearCols, rowsN = Math.ceil(12 / cols);
      var gap = Math.min(cwid, chei) * 0.035;
      var top = cy + hh + gap;
      var bw = (cwid - gap * (cols - 1)) / cols;
      var bh = (chei - hh - gap - gap * (rowsN - 1)) / rowsN;
      for (var i = 0; i < 12; i++) {
        var col = i % cols, row = Math.floor(i / cols);
        monthBlock(B, cx + col * (bw + gap), top + row * (bh + gap), bw, bh, o.year, i + 1, true);
      }
      pages.push(pg);
    } else {
      for (var mth = o.from; mth <= o.to; mth++) {
        var p = newPage("Tháng " + mth + " / " + o.year);
        if (o.type === "photo") {
          var ph = chei * 0.52;
          p.B.rect(cx, cy, cwid, ph, mix(o.colors.cell, "#000000", 0.04), null, 0, 0, "photo");
          p.B.text("ẢNH THÁNG " + mth, cx + cwid / 2, cy + ph / 2, Math.min(cwid, ph) * 0.06, "title", mix(o.colors.grid, "#000000", 0.25), "c", "photo");
          var gapP = chei * 0.04;
          monthBlock(p.B, cx, cy + ph + gapP, cwid, chei - ph - gapP, o.year, mth, false);
        } else {
          monthBlock(p.B, cx, cy, cwid, chei, o.year, mth, false);
        }
        pages.push(p);
      }
    }
    return pages.map(function (pg) { return { name: pg.name, w: pg.w, h: pg.h, items: pg.B.items }; });
  }

  global.CalLayout = { buildPages: buildPages, PAPERS: PAPERS, THEMES: THEMES, WD: WD, MM: MM };
})(window);

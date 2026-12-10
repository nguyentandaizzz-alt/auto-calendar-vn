/*
 * Auto Calendar VN v2 - phan ve trong Illustrator.
 * Web (GitHub Pages) tai file nay ve roi nap vao Illustrator qua evalScript.
 * Bo cuc da duoc web tinh san (js/layout.js); file nay chi ve cac hinh co ban:
 *   t = chu (point text, y la baseline), r = khung chu nhat, l = duong ke.
 * Chi dung ky tu ASCII trong file nay (chu Viet truyen vao duoi dang \uXXXX).
 */

var ACV = ACV || {};

function ACV_color(hex) {
    var n = parseInt(String(hex).replace("#", ""), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (ACV.cmyk) {
        var rr = r / 255, gg = g / 255, bb = b / 255;
        var k = 1 - Math.max(rr, gg, bb);
        var c = new CMYKColor();
        if (k >= 0.999) { c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 100; return c; }
        c.cyan = Math.round((1 - rr - k) / (1 - k) * 100);
        c.magenta = Math.round((1 - gg - k) / (1 - k) * 100);
        c.yellow = Math.round((1 - bb - k) / (1 - k) * 100);
        c.black = Math.round(k * 100);
        return c;
    }
    var col = new RGBColor();
    col.red = r; col.green = g; col.blue = b;
    return col;
}

function ACV_font(name) {
    if (!ACV.fontCache) ACV.fontCache = {};
    if (ACV.fontCache[name] !== undefined) return ACV.fontCache[name];
    var f = null;
    try { f = app.textFonts.getByName(name); } catch (e) { f = null; }
    ACV.fontCache[name] = f;
    return f;
}

function ACV_layer(name) {
    var doc = ACV.doc, lyr;
    try { lyr = doc.layers.getByName(name); }
    catch (e) { lyr = doc.layers.add(); lyr.name = name; }
    return lyr;
}

/** cfg: { cmyk, abCols, gap, fonts:{title,num,small}, layerNames:{bg,photo,grid,cal} } */
function ACV_begin(cfg) {
    try {
        ACV = { cfg: cfg, cmyk: !!cfg.cmyk, fontCache: {}, groups: {} };
        ACV.doc = app.documents.add(cfg.cmyk ? DocumentColorSpace.CMYK : DocumentColorSpace.RGB, cfg.w, cfg.h);
        var ln = cfg.layerNames;
        ACV.doc.layers[0].name = ln.bg;
        ACV_layer(ln.photo);
        ACV_layer(ln.grid);
        ACV_layer(ln.cal);
        return "OK";
    } catch (e) {
        return "ERR|" + e + " (line " + (e.line || "?") + ")";
    }
}

function ACV_page(i, page) {
    try {
        var cfg = ACV.cfg, doc = ACV.doc;
        var cols = cfg.abCols || 3, gap = cfg.gap || 50;
        var row = Math.floor(i / cols), col = i % cols;
        var left = col * (page.w + gap);
        var top = -row * (page.h + gap);
        var rect = [left, top, left + page.w, top - page.h];
        var ab;
        if (i === 0) { ab = doc.artboards[0]; ab.artboardRect = rect; }
        else { ab = doc.artboards.add(rect); }
        ab.name = page.name;

        var ln = cfg.layerNames;
        var layerOf = { bg: ln.bg, photo: ln.photo, grid: ln.grid, cal: ln.cal };
        var groups = {};
        function grp(key) {
            if (!groups[key]) {
                groups[key] = ACV_layer(layerOf[key]).groupItems.add();
                groups[key].name = page.name;
            }
            return groups[key];
        }

        var items = page.items;
        for (var k = 0; k < items.length; k++) {
            var it = items[k];
            if (it.k === "t") {
                var tf = grp(it.L).textFrames.pointText([left + it.x, top - it.y]);
                tf.contents = it.s;
                var tr = tf.textRange;
                tr.characterAttributes.size = it.z;
                var f = ACV_font(cfg.fonts[it.f]);
                if (f) tr.characterAttributes.textFont = f;
                tr.characterAttributes.fillColor = ACV_color(it.c);
                tr.paragraphAttributes.justification =
                    it.a === "r" ? Justification.RIGHT : (it.a === "c" ? Justification.CENTER : Justification.LEFT);
            } else if (it.k === "r") {
                if (it.L === "bg" && String(it.fill).toUpperCase() === "#FFFFFF") continue;
                var g = grp(it.L), p;
                if (it.r > 0) p = g.pathItems.roundedRectangle(top - it.y, left + it.x, it.w, it.h, it.r, it.r);
                else p = g.pathItems.rectangle(top - it.y, left + it.x, it.w, it.h);
                if (it.fill) { p.filled = true; p.fillColor = ACV_color(it.fill); } else p.filled = false;
                if (it.st) { p.stroked = true; p.strokeColor = ACV_color(it.st); p.strokeWidth = it.sw; } else p.stroked = false;
            } else if (it.k === "l") {
                var line = grp("grid").pathItems.add();
                line.setEntirePath([[left + it.x1, top - it.y1], [left + it.x2, top - it.y2]]);
                line.filled = false;
                line.stroked = true;
                line.strokeWidth = it.sw;
                line.strokeColor = ACV_color(it.c);
            }
        }
        return "OK";
    } catch (e) {
        return "ERR|" + e + " (line " + (e.line || "?") + ")";
    }
}

function ACV_end() {
    try {
        var doc = ACV.doc;
        doc.artboards.setActiveArtboardIndex(0);
        for (var i = doc.layers.length - 1; i >= 0; i--) {
            var l = doc.layers[i];
            if (l.pageItems.length === 0 && doc.layers.length > 1) l.remove();
        }
        try { app.executeMenuCommand("fitall"); } catch (e) {}
        return "OK";
    } catch (e) {
        return "ERR|" + e;
    }
}

/** Danh sach ten font (PostScript) da cai, cach nhau boi \n */
function ACV_fonts() {
    var out = [], tf = app.textFonts;
    for (var i = 0; i < tf.length; i++) out.push(tf[i].name);
    return out.join("\n");
}

"ACV_READY";

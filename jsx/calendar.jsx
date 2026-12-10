/*
 * Auto Calendar VN v2 - phần vẽ trong Illustrator.
 * File này được web (GitHub Pages) tải về rồi gửi vào Illustrator qua evalScript,
 * nên sửa file này trên GitHub là mọi máy được cập nhật, không cần cài lại.
 * Dữ liệu lịch (dương + âm) đã được tính sẵn ở phía web và truyền vào ACV_create(cfg).
 * Chỉ dùng ký tự ASCII trong file này (chữ Việt truyền vào từ web dưới dạng \uXXXX).
 */

function ACV_cmyk(c, m, y, k) {
    var col = new CMYKColor();
    col.cyan = c; col.magenta = m; col.yellow = y; col.black = k;
    return col;
}

function ACV_font(tr, name) {
    try { tr.characterAttributes.textFont = app.textFonts.getByName(name); } catch (e) {}
}

function ACV_text(layer, str, x, y, size, fontName, justify, color) {
    var tf = layer.textFrames.add();
    tf.contents = str;
    tf.position = [x, y];
    var tr = tf.textRange;
    try {
        tr.characterAttributes.size = size;
        tr.paragraphAttributes.justification = justify;
    } catch (e) {}
    ACV_font(tr, fontName);
    tr.characterAttributes.fillColor = color;
    return tf;
}

function ACV_getLayer(doc, name) {
    var lyr;
    try { lyr = doc.layers.getByName(name); }
    catch (e) { lyr = doc.layers.add(); lyr.name = name; }
    lyr.locked = false;
    lyr.visible = true;
    return lyr;
}

function ACV_drawMonth(doc, rect, m, cfg) {
    var artW = cfg.artW;
    var artLeft = rect[0], artTop = rect[1];
    var calLayer = ACV_getLayer(doc, "Calendar");

    // 1. Tieu de thang / nam
    ACV_text(calLayer, m.title, artLeft + 15, artTop - 30, 20, "Arial-BoldMT",
        Justification.LEFT, ACV_cmyk(90, 60, 0, 0));

    // 2. Hang thu
    var calLeft = artLeft + 40;
    var gridWidth = artW - 80;
    var headerY = artTop - 80;
    var colWidth = gridWidth / 7;
    var rowHeight = 50;
    var colorCN = ACV_cmyk(0, 60, 20, 50);
    var colorWeek = ACV_cmyk(0, 0, 0, 70);
    for (var i = 0; i < 7; i++) {
        var cellRight = calLeft + (i + 1) * colWidth;
        ACV_text(calLayer, cfg.weekdays[i], cellRight - 5, headerY, 15, "Arial-BoldMT",
            Justification.RIGHT, i === 0 ? colorCN : colorWeek);
    }

    // 3. O ngay
    var firstRowTop = headerY - 25;
    var cSolarWeek = ACV_cmyk(90, 60, 0, 0);
    var cSolarSun = ACV_cmyk(0, 90, 60, 0);
    var cLunar = ACV_cmyk(20, 80, 50, 0);
    var cLunarFirst = ACV_cmyk(0, 90, 60, 0);

    var row = 0, col = m.firstWeekday;
    for (var k = 0; k < m.days.length; k++) {
        var day = m.days[k];
        var cellRightD = calLeft + (col + 1) * colWidth;
        var cellTopD = firstRowTop - row * rowHeight;
        var sx = cellRightD - 5, sy = cellTopD - 5;

        ACV_text(calLayer, String(day.d), sx, sy, 12, "Arial-BoldMT",
            Justification.RIGHT, col === 0 ? cSolarSun : cSolarWeek);

        if (cfg.includeLunar) {
            ACV_text(calLayer, day.lunar, sx + 5, sy - 10, 5, "ArialMT",
                Justification.RIGHT, day.ld === 1 ? cLunarFirst : cLunar);
        }

        col++;
        if (col > 6) { col = 0; row++; }
    }

    // 4. Luoi
    if (cfg.drawGrid) {
        try {
            var gridLayer = ACV_getLayer(doc, "Calendar Grid");
            var totalRows = (col === 0) ? row : row + 1;
            var r, line;
            for (r = 0; r <= totalRows; r++) {
                var yLine = firstRowTop - r * rowHeight;
                line = gridLayer.pathItems.add();
                line.setEntirePath([[calLeft, yLine], [calLeft + gridWidth, yLine]]);
                line.stroked = true; line.strokeWidth = 0.25; line.filled = false;
            }
            for (var c = 0; c <= 7; c++) {
                var xLine = calLeft + c * colWidth;
                line = gridLayer.pathItems.add();
                line.setEntirePath([[xLine, firstRowTop], [xLine, firstRowTop - totalRows * rowHeight]]);
                line.stroked = true; line.strokeWidth = 0.25; line.filled = false;
            }
        } catch (e) {}
    }
}

function ACV_create(cfg) {
    try {
        var artW = cfg.artW, artH = cfg.artH;
        var doc = app.documents.add(DocumentColorSpace.CMYK, artW, artH);
        var cols = 3, gapX = 50, gapY = 50;

        for (var i = 0; i < cfg.months.length; i++) {
            var row = Math.floor(i / cols), col = i % cols;
            var left = col * (artW + gapX);
            var top = artH - row * (artH + gapY);
            var rect = [left, top, left + artW, top - artH];
            var ab;
            if (i === 0) { ab = doc.artboards[0]; ab.artboardRect = rect; }
            else { ab = doc.artboards.add(rect); }
            ab.name = cfg.months[i].title;
            ACV_drawMonth(doc, rect, cfg.months[i], cfg);
        }
        return "OK|" + cfg.months.length;
    } catch (e) {
        return "ERR|" + e + " (line " + (e.line || "?") + ")";
    }
}

"ACV_READY";

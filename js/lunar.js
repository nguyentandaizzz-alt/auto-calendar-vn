/*
 * Thuật toán lịch âm Việt Nam - Hồ Ngọc Đức (2003-2006)
 * Astronomical algorithms from "Astronomical Algorithms" by Jean Meeus, 1998.
 * Giữ nguyên logic từ bản v1 (lichNTD FN.jsx).
 */
(function (global) {
  var PI = Math.PI;
  function INT(d) { return Math.floor(d); }

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12);
    var y = yy + 4800 - a;
    var m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) {
      jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    }
    return jd;
  }

  function NewMoon(k) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    var deltat;
    if (T < -11) {
      deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
      deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    return Jd1 + C1 - deltat;
  }

  function SunLongitude(jdn) {
    var T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
    var M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    L = L - PI * 2 * INT(L / (PI * 2));
    return L;
  }

  function getNewMoonDay(k, tz) { return INT(NewMoon(k) + 0.5 + tz / 24.0); }

  function getLunarMonth11(yy, tz) {
    var off = jdFromDate(31, 12, yy) - 2415021;
    var k = INT(off / 29.530588853);
    var nm = getNewMoonDay(k, tz);
    var sunLong = INT(SunLongitude(nm - 0.5 - tz / 24.0) / PI * 6);
    if (sunLong >= 9) nm = getNewMoonDay(k - 1, tz);
    return nm;
  }

  function getLeapMonthOffset(a11, tz) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    var last = 0, i = 1;
    var arc = INT(SunLongitude(getNewMoonDay(k + i, tz) - 0.5 - tz / 24.0) / PI * 6);
    do {
      last = arc;
      i++;
      arc = INT(SunLongitude(getNewMoonDay(k + i, tz) - 0.5 - tz / 24.0) / PI * 6);
    } while (arc != last && i < 14);
    return i - 1;
  }

  /** Trả về [ngàyÂm, thángÂm, nămÂm, nhuận(0/1), jd] */
  function convertSolar2Lunar(dd, mm, yy, tz) {
    var dayNumber = jdFromDate(dd, mm, yy);
    var k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1, tz);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
    var a11 = getLunarMonth11(yy, tz);
    var b11 = a11;
    var lunarYear;
    if (a11 >= monthStart) {
      lunarYear = yy;
      a11 = getLunarMonth11(yy - 1, tz);
    } else {
      lunarYear = yy + 1;
      b11 = getLunarMonth11(yy + 1, tz);
    }
    var lunarDay = dayNumber - monthStart + 1;
    var diff = INT((monthStart - a11) / 29);
    var lunarLeap = 0;
    var lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapMonthDiff = getLeapMonthOffset(a11, tz);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff == leapMonthDiff) lunarLeap = 1;
      }
    }
    if (lunarMonth > 12) lunarMonth = lunarMonth - 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return [lunarDay, lunarMonth, lunarYear, lunarLeap, dayNumber];
  }

  // ---------------- Can Chi, tiết khí, ngày lễ ----------------
  var CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
  var CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  var TIET_KHI = ["Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng",
    "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ",
    "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết",
    "Đông chí", "Tiểu hàn", "Đại hàn", "Lập xuân", "Vũ thủy", "Kinh trập"];
  var LUNAR_MONTH_NAME = ["", "Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Một", "Chạp"];

  // off: ngày nghỉ lễ chính thức (tô màu như Chủ nhật)
  var SOLAR_HOLIDAYS = {
    "1/1": { n: "Tết Dương lịch", s: "Tết DL", off: true },
    "3/2": { n: "Thành lập Đảng", s: "TL Đảng" },
    "14/2": { n: "Lễ Tình nhân", s: "Valentine" },
    "8/3": { n: "Quốc tế Phụ nữ", s: "QT Phụ nữ" },
    "30/4": { n: "Giải phóng miền Nam", s: "Giải phóng", off: true },
    "1/5": { n: "Quốc tế Lao động", s: "QT Lao động", off: true },
    "19/5": { n: "Sinh nhật Bác Hồ", s: "SN Bác Hồ" },
    "1/6": { n: "Quốc tế Thiếu nhi", s: "QT Thiếu nhi" },
    "27/7": { n: "Thương binh Liệt sĩ", s: "TB Liệt sĩ" },
    "2/9": { n: "Quốc khánh", s: "Quốc khánh", off: true },
    "20/10": { n: "Phụ nữ Việt Nam", s: "PN Việt Nam" },
    "20/11": { n: "Nhà giáo Việt Nam", s: "Nhà giáo VN" },
    "22/12": { n: "Quân đội Nhân dân", s: "QĐND" },
    "24/12": { n: "Giáng sinh", s: "Noel" }
  };
  var LUNAR_HOLIDAYS = {
    "1/1": { n: "Tết Nguyên Đán", s: "Tết", off: true },
    "2/1": { n: "Tết Nguyên Đán", s: "Tết", off: true },
    "3/1": { n: "Tết Nguyên Đán", s: "Tết", off: true },
    "15/1": { n: "Rằm tháng Giêng", s: "Rằm Giêng" },
    "10/3": { n: "Giỗ Tổ Hùng Vương", s: "Giỗ Tổ", off: true },
    "15/4": { n: "Lễ Phật Đản", s: "Phật Đản" },
    "5/5": { n: "Tết Đoan Ngọ", s: "Đoan Ngọ" },
    "15/7": { n: "Vu Lan", s: "Vu Lan" },
    "15/8": { n: "Tết Trung Thu", s: "Trung Thu" },
    "23/12": { n: "Ông Công Ông Táo", s: "Ông Táo" }
  };

  function sunTermIndex(jd, tz) {
    return INT(SunLongitude(jd - 0.5 - tz / 24.0) / PI * 12);
  }

  function yearCanChi(y) { return CAN[(y + 6) % 10] + " " + CHI[(y + 8) % 12]; }
  function dayCanChi(jd) { return CAN[(jd + 9) % 10] + " " + CHI[(jd + 1) % 12]; }
  function monthCanChi(lm, ly) { return CAN[(ly * 12 + lm + 3) % 10] + " " + CHI[(lm + 1) % 12]; }

  /** Thông tin đầy đủ của 1 ngày dương lịch */
  function dayInfo(d, m, y, tz) {
    tz = tz == null ? 7 : tz;
    var l = convertSolar2Lunar(d, m, y, tz);
    var jd = l[4];
    var info = {
      d: d, m: m, y: y, jd: jd,
      wd: (jd + 1) % 7, // 0 = Chủ nhật
      ld: l[0], lm: l[1], ly: l[2], leap: l[3],
      hol: null, tk: null
    };
    info.lunar = l[0] === 1 ? (l[0] + "/" + l[1] + (l[3] ? "N" : "")) : String(l[0]);
    var sh = SOLAR_HOLIDAYS[d + "/" + m];
    var lh = l[3] ? null : LUNAR_HOLIDAYS[l[0] + "/" + l[1]];
    if (!lh && l[1] === 12 && !l[3]) {
      // Giao thừa: ngày cuối tháng Chạp (hôm sau là mùng 1 Tết)
      var nx = new Date(y, m - 1, d + 1);
      var nl = convertSolar2Lunar(nx.getDate(), nx.getMonth() + 1, nx.getFullYear(), tz);
      if (nl[0] === 1 && nl[1] === 1) lh = { n: "Giao thừa", s: "Giao thừa" };
    }
    info.hol = lh || sh || null;
    info.off = !!((sh && sh.off) || (lh && lh.off));
    var t0 = sunTermIndex(jd, tz), t1 = sunTermIndex(jd + 1, tz);
    if (t0 !== t1) info.tk = TIET_KHI[t1];
    return info;
  }

  global.Lunar = {
    convertSolar2Lunar: convertSolar2Lunar,
    dayInfo: dayInfo,
    yearCanChi: yearCanChi,
    dayCanChi: dayCanChi,
    monthCanChi: monthCanChi,
    LUNAR_MONTH_NAME: LUNAR_MONTH_NAME
  };
})(window);

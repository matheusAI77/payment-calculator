/* Cálculo de Pagamento - geradores de PDF (invoice, timesheet, refund of expenses).
 * Layouts medidos dos modelos em pontos (pt), origem no canto superior esquerdo.
 * Só desenha: todos os valores (itens, totais, textos) vêm prontos do app. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(root);
  else root.PaymentDocs = factory(root);
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";

  function JsPDF() {
    if (root && root.jspdf && root.jspdf.jsPDF) return root.jspdf.jsPDF;
    return require("jspdf").jsPDF; // Node (testes)
  }

  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SYMBOL = { EUR: "€", GBP: "£", USD: "$", BRL: "R$" };

  var NAVY = [0, 0, 128];
  var BLACK = [0, 0, 0];
  var GRID = [128, 128, 128];

  // ---- formatação (estilo europeu, igual aos modelos: 9.300,00) ----
  function fmtNum(n, decimals) {
    var neg = n < 0;
    var fixed = Math.abs(n).toFixed(decimals);
    var parts = fixed.split(".");
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + int + (decimals ? "," + parts[1] : "");
  }
  function fmtAmount(n) { return fmtNum(n, 2); }
  // rate unitário: inteiro sem casas (620), fracionado com 2 (168,45)
  function fmtRate(n) { return Math.round(n * 100) % 100 === 0 ? fmtNum(n, 0) : fmtNum(n, 2); }
  function withSymbol(n, code) { return fmtAmount(n) + " " + (SYMBOL[code] || code); }

  function ordinal(d) {
    var t = d % 100;
    if (t >= 11 && t <= 13) return d + "th";
    return d + ({ 1: "st", 2: "nd", 3: "rd" }[d % 10] || "th");
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  // "October 1st to 17th 2026"
  function invoicePeriod(year, month, d1, d2) {
    return MONTHS_EN[month] + " " + ordinal(d1) + (d1 === d2 ? "" : " to " + ordinal(d2)) + " " + year;
  }
  // "16th to 17th of October"
  function refundPeriod(month, d1, d2) {
    return ordinal(d1) + (d1 === d2 ? "" : " to " + ordinal(d2)) + " of " + MONTHS_EN[month];
  }

  // ---- primitivas ----
  function font(doc, style, size) { doc.setFont("helvetica", style || "normal"); doc.setFontSize(size); }
  function text(doc, s, x, y, style, size, align) {
    font(doc, style, size);
    doc.setTextColor(0, 0, 0);
    doc.text(String(s), x, y, align ? { align: align } : undefined);
  }
  function hline(doc, x1, x2, y, w, color) {
    doc.setDrawColor(color[0], color[1], color[2]); doc.setLineWidth(w); doc.line(x1, y, x2, y);
  }
  function vline(doc, x, y1, y2, w, color) {
    doc.setDrawColor(color[0], color[1], color[2]); doc.setLineWidth(w); doc.line(x, y1, x, y2);
  }
  function fill(doc, x, y, w, h, color) {
    doc.setFillColor(color[0], color[1], color[2]); doc.rect(x, y, w, h, "F");
  }
  function box(doc, x, y, w, h, lw, color) {
    doc.setDrawColor(color[0], color[1], color[2]); doc.setLineWidth(lw); doc.rect(x, y, w, h, "S");
  }
  // imagem encaixada (sem distorcer) numa caixa; alinhamento horizontal "left" | "center"
  function image(doc, dataUrl, x, y, w, h, align, valign) {
    if (!dataUrl) return;
    var fmt = /^data:image\/png/i.test(dataUrl) ? "PNG" : "JPEG";
    var p = doc.getImageProperties(dataUrl);
    var s = Math.min(w / p.width, h / p.height);
    var iw = p.width * s, ih = p.height * s;
    var ix = align === "center" ? x + (w - iw) / 2 : x;
    var iy = valign === "bottom" ? y + h - ih : y + (h - ih) / 2;
    doc.addImage(dataUrl, fmt, ix, iy, iw, ih);
  }
  // texto com trechos em negrito na mesma linha: [["normal","The undersigned "],["bold","Name"]]
  function runs(doc, parts, x, y, size) {
    parts.forEach(function (p) {
      text(doc, p[1], x, y, p[0], size);
      // Helvetica não é embutida: cada leitor usa uma fonte substituta com larguras
      // até ~1% maiores; a folga evita o trecho seguinte colar no anterior
      x += doc.getTextWidth(p[1]) * 1.004;
    });
  }

  // =================================================================
  // INVOICE (A4 retrato) - modelo "Invoice EUR"
  // =================================================================
  function invoice(d) {
    var doc = new (JsPDF())({ unit: "pt", format: "a4", orientation: "portrait" });
    var me = d.me || {};
    var L = 50.36, R = 513.11, CX = (L + R) / 2;
    var C1 = 137.66, C3 = 383.71, C4 = 440.88; // divisões das colunas

    // cabeçalho fora da moldura
    var hdr = [["SURNAME Name", me.invoiceName], ["Address", me.address1], ["Address", me.address2], ["Address", me.address3]];
    hdr.forEach(function (r, i) {
      var y = 63.1 + i * 12.1;
      text(doc, r[0], 51.3, y, "normal", 9.5);
      if (r[1]) text(doc, r[1], 138.6, y, "normal", 9.5);
    });

    // faixa do título
    fill(doc, L, 139.28, R - L, 55.58, [192, 192, 192]);
    text(doc, me.invoiceName || "", CX, 163.85, "bold", 15.2, "center");
    text(doc, "SERVICE INVOICE", CX, 180.85, "bold", 15.2, "center");

    // dados pessoais e bancários
    var rows = [
      [["Passport number: " + (me.passport || "")]],
      [["LTD CODE"], [me.ltdCode]],
      [["Account details", "bolditalic"]],
      [["Account name: " + (me.accountName || "")]],
      [["Bank name:"], [me.bankName]],
      [["Bank address:"], [me.bankAddress]],
      [["IBAN (USD):"], [me.ibanUsd]],
      [["IBAN (EUR):"], [me.ibanEur]],
      [["SWIFT:"], [me.swift]]
    ];
    rows.forEach(function (r, i) {
      var y = 204.0 + i * 12.1;
      text(doc, r[0][0], 51.3, y, r[0][1] || "normal", 9.5);
      if (r[1] && r[1][0]) text(doc, r[1][0], 138.6, y, "normal", 9.5);
    });
    [194.83, 206.92, 219.02, 231.11, 243.20, 255.29, 267.38, 279.47, 291.56, 303.65].forEach(function (y) {
      hline(doc, 49.52, 513.94, y, 0.713, NAVY);
    });

    // cliente (To:)
    text(doc, "To:", 384.7, 325.7, "normal", 9.5);
    var to = String(d.clientTo || "").split(/\r?\n/);
    to.forEach(function (line, i) { text(doc, line, 384.7, 335.3 + i * 8.7, "normal", 7.6); });

    text(doc, "Date:", 51.3, 430.3, "bold", 9.5);
    if (d.date) text(doc, d.date, 80.5, 430.3, "bold", 9.5);

    // invoice # / período / moeda
    fill(doc, L, 445.27, R - L, 12.12, [255, 255, 153]);
    [445.27, 457.36, 469.46].forEach(function (y) { hline(doc, 49.52, 513.94, y, 0.713, BLACK); });
    vline(doc, C1, 445.27, 469.46, 0.713, BLACK);
    vline(doc, C4, 445.27, 469.46, 0.713, BLACK);
    text(doc, "INVOICE #", (L + C1) / 2, 454.5, "bold", 9.5, "center");
    text(doc, "INVOICE PERIOD", (C1 + C4) / 2, 454.5, "bold", 9.5, "center");
    text(doc, "CURRENCY", (C4 + R) / 2, 454.5, "bold", 9.5, "center");
    text(doc, d.invoiceNo || "", (L + C1) / 2, 466.5, "bold", 9.5, "center");
    text(doc, d.period || "", (C1 + C4) / 2, 466.5, "normal", 9.5, "center");
    text(doc, d.currency || "", (C4 + R) / 2, 466.5, "normal", 9.5, "center");

    text(doc, "Project, vessel & location: " + (d.projectLine || ""), 51.3, 490.9, "bold", 9.5);

    // itens
    fill(doc, L, 505.73, R - L, 12.12, [255, 255, 153]);
    [505.73, 517.82, 529.91, 542.00, 554.09, 566.19, 578.28, 590.37].forEach(function (y) {
      hline(doc, 49.52, 513.94, y, 0.713, BLACK);
    });
    vline(doc, C1, 505.73, 578.28, 0.713, BLACK);
    vline(doc, C3, 505.73, 578.28, 0.713, BLACK);
    vline(doc, C4, 505.73, 590.37, 0.713, BLACK);
    text(doc, "QTY (days)", (L + C1) / 2, 514.5, "bold", 7.6, "center");
    text(doc, "DESCRIPTION", (C1 + C3) / 2, 514.5, "bold", 7.6, "center");
    text(doc, "UNIT RATE", (C3 + C4) / 2, 515.1, "bold", 9.5, "center");
    text(doc, "TOTAL", (C4 + R) / 2, 514.5, "bold", 7.6, "center");

    var items = (d.items || []).slice(0, 5);
    for (var i = 0; i < 5; i++) {
      var y = 527.0 + i * 12.1, it = items[i];
      if (it) {
        text(doc, String(it.qty), (L + C1) / 2, y, "normal", 9.5, "center");
        text(doc, it.desc, 138.6, y, "normal", 9.5);
        text(doc, fmtRate(it.unit), (C3 + C4) / 2, y, "normal", 9.5, "center");
      }
      text(doc, withSymbol(it ? it.total : 0, d.currency), 512.2, y, "normal", 9.5, "right");
    }
    text(doc, "TOTAL AMOUNT DUE (" + (d.currency || "") + ")", 439.9, 587.5, "bold", 9.5, "right");
    text(doc, fmtAmount(d.total || 0), (C4 + R) / 2, 587.8, "bold", 9.5, "center");

    hline(doc, 49.52, 513.94, 602.59, 0.475, NAVY);
    hline(doc, 49.52, 513.94, 603.78, 0.475, NAVY);

    // moldura
    hline(doc, 49.52, 513.94, 139.28, 1.663, NAVY);
    hline(doc, 49.52, 513.94, 316.47, 1.663, NAVY);
    hline(doc, 49.52, 513.94, 409.00, 1.663, NAVY);
    hline(doc, 49.52, 513.94, 692.16, 1.663, NAVY);
    vline(doc, L, 138.44, 692.99, 1.663, NAVY);
    vline(doc, R, 138.44, 692.99, 1.663, NAVY);
    return doc;
  }

  // =================================================================
  // TIMESHEET (A4 paisagem) - modelo "ROV Monthly timesheet"
  // =================================================================
  function timesheet(d) {
    var doc = new (JsPDF())({ unit: "pt", format: "a4", orientation: "landscape" });
    var me = d.me || {};
    var X = [50.35, 66.44, 181.68, 231.25, 267.79, 304.33, 340.87, 440.62];
    var TOP = 104.32, HEAD = 14.94, ROW = 10.564, N = 31;
    var LAST = 14.4; // a última linha do modelo é mais alta
    var bodyTop = TOP + HEAD, bodyBottom = bodyTop + (N - 1) * ROW + LAST;
    var THICK = 1.453, THIN = 0.623;
    function cx(c) { return (X[c] + X[c + 1]) / 2; }

    image(doc, d.logo, 87.07, 53.95, 83.45, 28.94, "left");
    text(doc, "ROV Monthly timesheet", 182.5, 68.2, "bold", 11.6);

    // Month / Name / Position
    box(doc, X[4] - 0.73, 74.2, X[7] - X[4] + 0.73, 26.0, THICK, BLACK);
    hline(doc, X[4], X[7], 86.4, THICK, BLACK);
    text(doc, "Month: " + (d.monthName || ""), 268.6, 82.7, "normal", 6.6);
    text(doc, "Position: " + (me.position || ""), 268.6, 95.2, "normal", 6.6);
    box(doc, X[0], 86.4, X[2] - X[0], 13.8, THICK, BLACK);
    text(doc, "Name: " + (me.fullName || ""), 51.2, 95.0, "normal", 6.6);

    // cabeçalho da tabela
    fill(doc, X[0], TOP, X[7] - X[0], HEAD, [217, 217, 217]);
    ["Day", "Vessel/Place", "Project code", "travel", "work", "overtime", "Notes"].forEach(function (h, c) {
      text(doc, h, cx(c), 113.4, "bold", 5.0, "center");
    });

    var rows = d.rows || [];
    for (var r = 0; r < N; r++) {
      var y = bodyTop + r * ROW + 7.6 + (r === N - 1 ? 1.9 : 0), row = rows[r];
      if (r > 0) hline(doc, X[0], X[7], bodyTop + r * ROW, THIN, BLACK);
      if (!row) continue;
      text(doc, pad2(row.day), cx(0), y, "normal", 6.6, "center");
      if (row.vessel) text(doc, row.vessel, 67.3, y, "normal", 6.6);
      if (row.project) text(doc, row.project, cx(2), y, "normal", 6.6, "center");
      if (row.travel) text(doc, String(row.travel), cx(3), y, "normal", 6.6, "center");
      if (row.work) text(doc, String(row.work), cx(4), y, "normal", 6.6, "center");
      if (row.overtime) text(doc, String(row.overtime), cx(5), y, "normal", 6.6, "center");
      if (row.notes) text(doc, row.notes, cx(6), y, "normal", 6.6, "center");
    }
    for (var c = 1; c < 7; c++) vline(doc, X[c], TOP, bodyBottom, THIN, BLACK);
    box(doc, X[0], TOP, X[7] - X[0], HEAD, THICK, BLACK);
    box(doc, X[0], TOP, X[7] - X[0], bodyBottom - TOP, THICK, BLACK);

    // totais
    var tTop = bodyBottom + 1, tH = 17.8;
    text(doc, "Total", 182.5, tTop + 11.0, "normal", 6.6);
    var tot = d.totals || {};
    [[3, tot.travel], [4, tot.work], [5, tot.overtime]].forEach(function (t) {
      box(doc, X[t[0]], tTop, X[t[0] + 1] - X[t[0]], tH, THICK, BLACK);
      text(doc, String(t[1] || 0), cx(t[0]), tTop + 11.0, "normal", 6.6, "center");
    });

    // assinaturas
    var sTop = 495.3, sH = 39.7;
    [[64.8, X[3]], [X[5] - 0.5, X[7]]].forEach(function (b, i) {
      box(doc, b[0], sTop, b[1] - b[0], sH, THICK, BLACK);
      hline(doc, b[0], b[1], sTop + 29.6, THICK, BLACK);
      text(doc, (i ? "Supervisor" : "Operator") + " Signature:", b[0] + 2.4, sTop + 7.4, "normal", 6.6);
      text(doc, "Date: " + (i ? "" : d.date || ""), b[0] + 2.4, sTop + 37.0, "normal", 6.6);
    });
    image(doc, me.signature, 64.8 + 4, sTop + 10.5, 95, 18, "left", "bottom");
    return doc;
  }

  // =================================================================
  // REFUND OF EXPENSES (A4 retrato, 2 páginas)
  // =================================================================
  function refund(d) {
    var doc = new (JsPDF())({ unit: "pt", format: "a4", orientation: "portrait" });
    var me = d.me || {};
    var X = [50.37, 98.50, 339.17, 387.30, 435.43, 531.69];
    var CX = (X[0] + X[5]) / 2;
    var TOP = 284.17, ROW = 15.0, N = 26, lw = 0.25;
    function cx(c) { return (X[c] + X[c + 1]) / 2; }

    image(doc, d.logo, 205.82, 54.45, 212.32, 79.77, "center");
    text(doc, "REFUND OF EXPENSES", CX, 159.7, "bold", 16, "center");
    text(doc, "Month of " + (d.monthName || ""), CX, 189.5, "normal", 11, "center");
    runs(doc, [["normal", "The undersigned "], ["bold", me.fullName || ""]], 51.4, 229.7, 11);
    runs(doc, [["normal", "declares to have incurred the following expenses during the period of "], ["bold", d.period || ""]], 51.4, 242.0, 11);
    runs(doc, [["normal", "worked at "], ["bold", d.vessel || ""]], 51.4, 254.3, 11);

    fill(doc, X[0], TOP, X[5] - X[0], ROW, [217, 217, 217]);
    ["Date", "Description", "Project", "Currency", "Amount"].forEach(function (h, c) {
      text(doc, h, cx(c), 294.4, "normal", 8, "center");
    });
    var bottom = TOP + ROW * (N + 1);
    for (var r = 0; r <= N + 1; r++) hline(doc, X[0], X[5], TOP + r * ROW, lw, GRID);
    [0, 1, 2].forEach(function (c) { vline(doc, X[c], TOP, bottom, lw, GRID); });
    [3, 4, 5].forEach(function (c) { vline(doc, X[c], TOP, bottom + ROW, lw, GRID); });
    hline(doc, X[3], X[5], bottom + ROW, lw, GRID);

    (d.rows || []).slice(0, N).forEach(function (row, i) {
      var y = TOP + ROW * (i + 1) + 11.0;
      text(doc, row.date, 55.0, y, "normal", 10);
      var desc = row.desc || "";
      font(doc, "normal", 10);
      while (desc.length > 1 && doc.getTextWidth(desc) > X[2] - X[1] - 3) desc = desc.slice(0, -2) + "…";
      text(doc, desc, 99.5, y, "normal", 10);
      text(doc, row.project || "", cx(2), y, "normal", 10, "center");
      text(doc, row.currency || "", cx(3), y, "normal", 10, "center");
      text(doc, fmtAmount(row.amount), cx(4), y, "normal", 10, "center");
    });
    text(doc, "Total expenses to be refunded:", 386.1, bottom + 11.5, "bold", 11, "right");
    text(doc, fmtAmount(d.total || 0), 530.7, bottom + 11.5, "bold", 11, "right");

    // página 2: aprovação / assinatura
    doc.addPage("a4", "portrait");
    var LG = [166, 166, 166];
    hline(doc, X[0], X[0] + 192.53, 53.97, 0.75, LG);
    hline(doc, X[2], X[2] + 192.53, 53.97, 0.75, LG);
    text(doc, "Client's approval", X[0] + 96.27, 66.3, "normal", 8, "center");
    text(doc, "Operator", X[2] + 96.27, 66.3, "normal", 8, "center");
    image(doc, me.signature, 357.8, 30, 126, 24, "left", "bottom");
    return doc;
  }

  return {
    invoice: invoice,
    timesheet: timesheet,
    refund: refund,
    fmtAmount: fmtAmount,
    fmtRate: fmtRate,
    ordinal: ordinal,
    invoicePeriod: invoicePeriod,
    refundPeriod: refundPeriod,
    MONTHS_EN: MONTHS_EN,
    MONTHS_SHORT: MONTHS_SHORT
  };
});

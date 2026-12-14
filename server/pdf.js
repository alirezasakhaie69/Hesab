const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

function fontPath() {
  const candidates = [
    path.join(__dirname, "..", "fonts", "Vazirmatn-Regular.ttf"),
    "/app/fonts/Vazirmatn-Regular.ttf",
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function drawLine(doc, line, left, right, rtl) {
  const y = doc.y;
  if (!rtl) {
    doc.text(line, left, y, { width: right - left, align: "left" });
    return;
  }
  const parts = String(line).split(/(\d[\d,./]*)/g).filter((part) => part !== "");
  let x = right;
  for (const part of parts) {
    const numeric = /^\d/.test(part);
    const features = numeric ? [] : ["rtla"];
    const w = doc.widthOfString(part, { features });
    x -= w;
    doc.text(part, x, y, { lineBreak: false, features, width: w + 2 });
  }
  doc.y = y;
  doc.moveDown();
}

function buildStatementPdf({ title, lines, headers, rows, rtl }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 36 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const font = fontPath();
    if (font) doc.font(font);
    else doc.font("Helvetica");

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const width = right - left;

    doc.fontSize(16);
    drawLine(doc, title, left, right, rtl);
    doc.moveDown(0.4);
    doc.fontSize(11);
    for (const line of lines) drawLine(doc, line, left, right, rtl);
    doc.moveDown(0.7);

    const weights = [0.5, 1.5, 1, 1.1, 1.1, 1.6, 1.1];
    const sum = weights.reduce((a, b) => a + b, 0);
    const cols = headers.map((label, i) => ({ label, w: (width * weights[i]) / sum }));
    const rowH = 22;

    function drawRow(cells, y, header) {
      let x = rtl ? right : left;
      doc.fontSize(header ? 9 : 8);
      cells.forEach((cell, i) => {
        const w = cols[i].w;
        if (rtl) x -= w;
        doc.save();
        doc.rect(x, y, w, rowH).fillAndStroke(header ? "#1b2433" : "#ffffff", "#9aa4b2");
        doc.fillColor(header ? "#ffffff" : "#111111");
        doc.text(String(cell ?? ""), x + 3, y + 6, {
          width: w - 6,
          height: rowH - 8,
          align: rtl ? "right" : "left",
          features: rtl ? ["rtla"] : [],
          lineBreak: false,
        });
        doc.restore();
        if (!rtl) x += w;
      });
      return y + rowH;
    }

    let y = doc.y;
    const keys = ["n", "item", "amount", "debtor", "creditor", "description", "date"];
    y = drawRow(headers, y, true);
    for (const row of rows) {
      if (y > doc.page.height - doc.page.margins.bottom - rowH) {
        doc.addPage();
        y = doc.page.margins.top;
        y = drawRow(headers, y, true);
      }
      y = drawRow(keys.map((k) => row[k]), y, false);
    }
    doc.y = y + 8;
    doc.end();
  });
}

module.exports = { buildStatementPdf };

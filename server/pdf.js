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

function buildStatementPdf({ title, lines, rows, footerLines }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const font = fontPath();
    if (font) doc.font(font);
    else doc.font("Helvetica");

    doc.fontSize(16).text(title, { align: "right" });
    doc.moveDown(0.5);
    doc.fontSize(11);
    for (const line of lines) {
      doc.text(line, { align: "right" });
    }
    doc.moveDown(0.6);

    const headers = ["#", "Item", "Amount", "Debtor", "Creditor", "Description", "Date"];
    doc.fontSize(9).text(headers.join("  |  "), { align: "left" });
    doc.moveDown(0.3);
    rows.forEach((r, i) => {
      const amt = Number(r.amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
      const text = [i + 1, r.item_name, amt, r.debtor_name, r.creditor_name, r.description || "-", r.date].join("  |  ");
      doc.text(text, { align: "left" });
    });
    doc.moveDown(0.8);
    doc.fontSize(12);
    for (const line of footerLines) doc.text(line, { align: "right" });
    doc.end();
  });
}

module.exports = { buildStatementPdf };

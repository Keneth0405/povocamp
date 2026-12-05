import { consent, rules, sections } from './form.js';

export function makePdf(data, checks, strokes, requestId) {
  return new Promise((resolve, reject) => {
    const pdf = new globalThis.PDFDocument({ size: 'LETTER', margin: 44, info: { Title: 'Inscripción · Christmas Camp POVOA 2026' } });
    const chunks = [];
    pdf.on('data', chunk => chunks.push(chunk));
    pdf.on('error', reject);
    pdf.on('end', () => resolve(new Blob(chunks, { type: 'application/pdf' })));

    const navy = '#042556';
    const width = pdf.page.width - 88;
    function ensureSpace(height) {
      if (pdf.y + height > pdf.page.height - 44) pdf.addPage();
    }
    function heading(label) {
      ensureSpace(65);
      pdf.moveDown(0.65).fillColor(navy).font('Helvetica-Bold').fontSize(13).text(label, 44);
      pdf.moveDown(0.35);
    }
    function line(label, value = '') {
      const text = value ? `${label}: ${value}` : label;
      pdf.font('Helvetica').fontSize(10);
      ensureSpace(pdf.heightOfString(text, { width, lineGap: 2 }) + 7);
      pdf.fillColor('#172e47').font('Helvetica').fontSize(10).text(text, 44, undefined, { width, lineGap: 2 });
      pdf.moveDown(0.25);
    }

    pdf.rect(0, 0, pdf.page.width, 115).fill('#0a2444');
    pdf.rect(0, 115, pdf.page.width, 5).fill('#f3cc0e');
    pdf.fillColor('white').font('Helvetica-Bold').fontSize(25).text('Christmas Camp POVOA 2026', 44, 35);
    pdf.fillColor('#f3cc0e').fontSize(12).text('FORMULARIO DE INSCRIPCIÓN', 44, 72);
    pdf.y = 140;
    line('Folio', requestId);
    for (const group of sections) {
      if (!group.fields.some(f => data[f.key])) continue;
      heading(group.title);
      for (const f of group.fields) {
        if (f.depends && !data[f.key]) continue;
        line(f.label, data[f.key] || 'Sin indicar');
      }
    }
    heading('Reglamento');
    rules.forEach((rule, i) => line(`${i + 1}. ${rule}`));
    heading('Autorizaciones');
    for (const [key, label] of Object.entries(consent)) line(label, checks[key] ? 'Sí' : 'No');
    ensureSpace(160);
    heading('Firma del responsable');
    line('Nombre', data.responsable);
    line('Fecha de emisión', new Intl.DateTimeFormat('es-HN', { timeZone: 'America/Tegucigalpa' }).format(new Date()));
    const startY = pdf.y + 3;
    const signWidth = 255;
    const signHeight = 92;
    pdf.save();
    pdf.roundedRect(44, startY, signWidth, signHeight, 7).fillAndStroke('#f5f8fc', '#dbe4ef');
    pdf.lineWidth(1.4).lineCap('round').lineJoin('round').strokeColor(navy);
    for (const path of strokes.filter(path => path.length > 1)) {
      path.forEach(([x, y], i) => {
        if (i) pdf.lineTo(49 + x * (signWidth - 10), startY + 5 + y * (signHeight - 10));
        else pdf.moveTo(49 + x * (signWidth - 10), startY + 5 + y * (signHeight - 10));
      });
      pdf.stroke();
    }
    pdf.restore();
    pdf.end();
  });
}

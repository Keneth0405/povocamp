const RECIPIENT = 'growthmarketinghn@gmail.com';
const SHEET_NAME = 'Inscripciones';
const HEADERS = ["Nombre completo del jugador","Edad del jugador","Fecha de nacimiento","Número de identidad del jugador","Ciudad de origen","Colonia o barrio","Municipio","Departamento","Categoría","Posición del jugador","Talla de uniforme","Nombre completo del responsable","Edad del responsable","Número de identidad del responsable","Parentesco con el participante","Correo electrónico","Teléfono principal","Teléfono alternativo para emergencias","Recogida principal · Nombre completo","Recogida principal · Número de identidad","Recogida principal · Teléfono","Recogida principal · Parentesco","Recogida adicional · Nombre completo","Recogida adicional · Número de identidad","Recogida adicional · Teléfono","Recogida adicional · Parentesco","¿Tiene algún padecimiento o condición médica?","Describe el padecimiento","¿Tiene alguna alergia?","Indica a qué es alérgico y qué cuidado requiere","¿Toma algún medicamento actualmente?","Indica nombre, dosis e instrucciones","Cuidados o recomendaciones especiales","Autorizo la participación del menor, confirmo que los datos son correctos y acepto el reglamento.","En caso de emergencia, autorizo al equipo a contactarme y, si no logra localizarme, a solicitar atención médica para el participante.","Autorizo el uso de los datos de inscripción, incluidos los de salud, para gestionar el campamento y atender emergencias. El equipo organizador recibe y conserva el registro y el PDF firmado.","Autorizo el uso de fotos y videos del participante en comunicaciones del campamento (opcional)."];

// Ejecuta una vez desde el editor abierto en Extensiones de Google Sheets.
function vincularHoja() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!sheet) throw new Error('Abre Apps Script desde Extensiones en tu Google Sheet.');
  MailApp.getRemainingDailyQuota();
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', sheet.getId());
  console.info('La hoja quedó vinculada.');
}

function doPost(event) {
  const input = event && event.parameter || {};
  const vercelOrigin = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.vercel\.app$/i;
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  if (!vercelOrigin.test(input.origin) || !uuid.test(input.nonce)) return HtmlService.createHtmlOutput('Abre el formulario desde su enlace en Vercel.');
  const messages = {
    NO_SHEET: 'Falta vincular la hoja. En Apps Script, ejecuta vincularHoja una vez.',
    INVALID: 'Apps Script recibió datos incompletos o incorrectos.',
    CONFLICT: 'Este folio ya existe con otros datos. Reintenta con los datos y la firma originales.',
    SHEET: 'No se pudo guardar la fila. Revisa el acceso a la hoja en Apps Script.',
    MAIL: 'La fila puede aparecer como Pendiente. Revisa los permisos de correo en Apps Script.',
    QUOTA: 'La cuenta de Google agotó su cuota de correo.',
    BUSY: 'Google está procesando otro envío. Intenta de nuevo con los mismos datos.',
    SERVICE: 'Apps Script no pudo completar la inscripción. Revisa Ejecuciones.',
  };
  const outcome = procesarRegistro(input);
  const response = { channel: 'povoa-inscripcion', nonce: input.nonce, ok: outcome.ok === true, message: messages[outcome.code] };
  const script = '<script>window.top.postMessage(' + JSON.stringify(response) + ',' + JSON.stringify(input.origin) + ');</script>';
  return HtmlService.createHtmlOutput(script).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function procesarRegistro(input) {
  let lock;
  let stage = 'SERVICE';
  try {
    const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!spreadsheetId) return { ok: false, code: 'NO_SHEET' };
    if (typeof input.payload !== 'string' || input.payload.length > 240000) return { ok: false, code: 'INVALID' };
    const body = JSON.parse(input.payload);
    if (!body || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.requestId)
      || !/^[0-9a-f]{64}$/.test(body.hash)
      || typeof body.pdf !== 'string' || !/^JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(body.pdf)
      || !Array.isArray(body.answers) || body.answers.length !== HEADERS.length
      || !body.answers.every(value => typeof value === 'string' && value.length <= 600)) {
      return { ok: false, code: 'INVALID' };
    }

    stage = 'SHEET';
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    stage = 'SERVICE';
    lock = LockService.getScriptLock();
    if (!lock.tryLock(12000)) return { ok: false, code: 'BUSY' };

    stage = 'SHEET';
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      const headings = ['Folio', 'Fecha de recepción', 'Estado del PDF', 'Huella del envío', ...HEADERS];
      const extraColumns = headings.length - sheet.getMaxColumns();
      if (extraColumns > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), extraColumns);
      sheet.appendRow(headings);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headings.length).setFontWeight('bold')
        .setBackground('#042556').setFontColor('#ffffff').setWrap(true);
      sheet.setRowHeight(1, 45);
    }

    const lastRow = sheet.getLastRow();
    const match = lastRow > 1
      ? sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(body.requestId).matchEntireCell(true).findNext()
      : null;
    let row = match ? match.getRow() : lastRow + 1;
    if (match) {
      const [status, hash] = sheet.getRange(row, 3, 1, 2).getValues()[0];
      if (hash !== body.hash) return { ok: false, code: 'CONFLICT' };
      if (status === 'Enviado') return { ok: true };
    } else {
      const now = Utilities.formatDate(new Date(), 'America/Tegucigalpa', 'yyyy-MM-dd HH:mm:ss');
      const record = [body.requestId, now, 'Pendiente', body.hash, ...body.answers.map(literalCell)];
      sheet.getRange(row, 1, 1, record.length).setNumberFormat('@').setValues([record]);
      SpreadsheetApp.flush();
    }
    stage = 'MAIL';
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, code: 'QUOTA' };

    const pdf = Utilities.newBlob(Utilities.base64Decode(body.pdf), 'application/pdf',
      'Inscripcion-POVOA-' + body.requestId + '.pdf');
    MailApp.sendEmail({
      to: RECIPIENT,
      subject: 'Christmas Camp POVOA | Nueva inscripción',
      body: 'Inscripción recibida. Folio: ' + body.requestId + '. El formulario firmado va adjunto.',
      attachments: [pdf],
    });
    stage = 'SHEET';
    sheet.getRange(row, 3).setValue('Enviado');
    SpreadsheetApp.flush();
    return { ok: true };
  } catch (error) {
    console.error('POVOA: fallo en etapa ' + stage);
    return { ok: false, code: stage };
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function literalCell(value) {
  return /^[=+@\-]/.test(value) ? "'" + value : value;
}


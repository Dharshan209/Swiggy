/**
 * Tortu survey -> Google Sheet webhook.
 * Sheet tab "Responses". Columns: A timestamp, B response id, C Q1, D Q2, E Q3, F Q3 other, G Q4,
 * H-K formulas (NEVER written here), L device id.
 *
 * Script Property required: SHARED_SECRET (same value as the Edge Function's SHEET_SHARED_SECRET).
 * Deploy: Web app, Execute as Me, access Anyone.
 */
var SHEET_NAME = 'Responses';

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse(e.postData.contents);

    // Apps Script cannot read request headers, so the secret travels in the body.
    var secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET');
    if (!secret || data.secret !== secret) return jsonOut({ ok: false, error: 'unauthorized' });
    if (!data.id) return jsonOut({ ok: false, error: 'missing id' });

    lock.waitLock(20000);

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return jsonOut({ ok: false, error: 'sheet "' + SHEET_NAME + '" not found' });

    // Idempotency: Response ID already in column B -> do nothing.
    var maxRows = sheet.getMaxRows();
    if (maxRows >= 2) {
      var ids = sheet.getRange(2, 2, maxRows - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(data.id)) return jsonOut({ ok: true, duplicate: true });
      }
    }

    // Next row = (non-empty cells in A2:A) + 2. The sheet's "last row" helper is deliberately not
    // used: the ARRAYFORMULAs in H-K would make it point to the bottom of the sheet.
    var count = 0;
    if (maxRows >= 2) {
      var col = sheet.getRange(2, 1, maxRows - 1, 1).getValues();
      for (var j = 0; j < col.length; j++) {
        if (col[j][0] !== '' && col[j][0] !== null) count++;
      }
    }
    var row = count + 2;
    if (row > maxRows) sheet.insertRowsAfter(maxRows, row - maxRows);

    // Column A must be a real Date so date-based counts work.
    var when = new Date(data.created_at);
    sheet.getRange(row, 1, 1, 7).setValues([[
      when, data.id, data.q1, data.q2, data.q3, data.q3_other || '', data.q4,
    ]]);
    sheet.getRange(row, 12).setValue(data.device_id || '');
    sheet.getRange(row, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss'); // display only; the value stays a Date

    SpreadsheetApp.flush();
    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

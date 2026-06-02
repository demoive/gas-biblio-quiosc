/**
 * Returns the raw HTML content of a project file, for use in HtmlService templates.
 * Usage in a template: <?!= include('WebAppCSS'); ?>
 * @param {string} filename  Project filename without extension (e.g. 'WebAppCSS').
 * @returns {string} Raw HTML content.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Returns the named sheet. Creates it if it doesn't exist.
 * When headers are supplied, the first row is always frozen and bolded —
 * whether the sheet is new or already exists.
 * @param {string}   sheetName
 * @param {string[]} [headers]  Written as the first frozen+bold row when the sheet is new.
 * @returns {Sheet}
 */
function getOrCreateSheet_(sheetName, headers) {
  const ss    = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let   sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (headers && headers.length) {
      sheet.appendRow(headers);
    }
  }
  if (headers && headers.length) {
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  // Force all data cells to plain text so numeric-looking strings (IDs, timestamps)
  // are never auto-coerced by USER_ENTERED writes.
  const numCols = headers ? headers.length : sheet.getLastColumn();
  if (numCols > 0) {
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, numCols).setNumberFormat('@');
  }
  return sheet;
}

/**
 * Creates a new student row with a Unix-ms-epoch ID and returns that ID.
 * @param {string} nom
 * @param {string} cognom
 * @param {string} nivell  Must match a KIOSK_GRADES[].id value (e.g. '4t', 'i3')
 * @param {string} classe  Must match a KIOSK_CLASS_LINES value (e.g. 'A', 'B')
 * @param {string} emojiPin  3-emoji sequence, e.g. '🐱🌈🦊'
 * @returns {string} The new ID_ESTUDIANT
 */
function createStudent_(nom, cognom, nivell, classe, emojiPin) {
  const id    = String(Date.now());
  const sheet = getOrCreateSheet_(CONFIG.SHEET_STUDENTS, CONFIG.COLS_STUDENTS);
  sheet.appendRow([id, nom, cognom, nivell, classe, emojiPin, false]);
  return id;
}

/**
 * Returns all data rows of a named sheet as an array of objects keyed by the header row.
 * Auto-creates the sheet (with headers) if it doesn't exist; returns [] if it is empty.
 * @param {string}   sheetName
 * @param {string[]} [headers]  Forwarded to getOrCreateSheet_ when the sheet is new.
 * @returns {Object[]}
 */
function getSheetData_(sheetName, headers) {
  const sheet  = getOrCreateSheet_(sheetName, headers);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];          // empty sheet or header-only
  const [hdrs, ...rows] = values;
  return rows.map(row => Object.fromEntries(hdrs.map((h, i) => [h, row[i]])));
}

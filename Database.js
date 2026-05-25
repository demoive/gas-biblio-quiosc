// https://developers.google.com/apps-script/reference/spreadsheet


// ── Utilities ─────────────────────────────────────────────────────────────────

/**
 * Returns all rows of a named sheet as an array of objects keyed by header row.
 * Uses openById (not getActiveSpreadsheet) so it works in doGet context.
 * @param {string} sheetName
 * @returns {Object[]}
 */
function getSheetData_(sheetName) {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(sheetName);
  if (!sheet) throw new Error(`Full no trobat: ${sheetName}`);
  const [headers, ...rows] = sheet.getDataRange().getValues();
  return rows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
}

function getTransactionsSheet_() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEET_TRANSACTIONS);
}


// ── Students ──────────────────────────────────────────────────────────────────

/**
 * Returns all active students (BAIXA !== true).
 * @returns {Object[]}
 */
function getAllStudents_() {
  return getSheetData_(CONFIG.SHEET_STUDENTS).filter(s => s['BAIXA'] !== true);
}

/**
 * Searches active students by NOM, COGNOM, or full name prefix (case-insensitive).
 * Returns lightweight objects — EMOJI_PIN is never included.
 * @param {string} query
 * @returns {{ id: string, nom: string, cognom: string, nivell: string, classe: string }[]}
 */
function searchStudents_(query) {
  const q = query.trim().toLowerCase();
  return getAllStudents_()
    .filter(s =>
      s['NOM'].toLowerCase().startsWith(q) ||
      s['COGNOM'].toLowerCase().startsWith(q) ||
      `${s['NOM']} ${s['COGNOM']}`.toLowerCase().startsWith(q)
    )
    .slice(0, 10)
    .map(s => ({
      id:     s['ID_ESTUDIANT'],
      nom:    s['NOM'],
      cognom: s['COGNOM'],
      nivell: s['NIVELL'],
      classe: s['CLASSE'],
    }));
}

/**
 * Validates an emoji PIN for a student. Returns a safe student object or null.
 * @param {string} studentId
 * @param {string} pin  Concatenated emoji string, e.g. "🐱🌈🦊"
 * @returns {{ id, nom, cognom, nivell, classe }|null}
 */
function validateStudentPin_(studentId, pin) {
  const student = getAllStudents_().find(s => s['ID_ESTUDIANT'] === studentId);
  if (!student) return null;
  if (String(student['EMOJI_PIN']) !== String(pin)) return null;
  return {
    id:     student['ID_ESTUDIANT'],
    nom:    student['NOM'],
    cognom: student['COGNOM'],
    nivell: student['NIVELL'],
    classe: student['CLASSE'],
  };
}


// ── Transactions ──────────────────────────────────────────────────────────────

/**
 * Returns the most recent transaction row for a book, or null.
 * "Most recent" = highest row index (append-only log, so last row wins).
 * @param {string} bookId
 * @returns {Object|null}
 */
function getLastTransaction_(bookId) {
  const rows = getSheetData_(CONFIG.SHEET_TRANSACTIONS)
    .filter(t => t['ID_LLIBRE'] === bookId);
  return rows.length ? rows[rows.length - 1] : null;
}

/**
 * Returns availability status for a book.
 * A book is checked out when its last transaction row has DATA_RETORN empty.
 * @param {string} bookId
 * @returns {{ disponible: boolean, estudiant?: string, data?: string }}
 */
function getBookStatus_(bookId) {
  const last = getLastTransaction_(bookId);
  if (!last || last['DATA_RETORN'] !== '') {
    return { disponible: true };
  }
  return {
    disponible: false,
    estudiant:  last['ID_ESTUDIANT'],
    data:       Utilities.formatDate(new Date(last['DATA_PRESTEC']), 'Europe/Madrid', 'dd/MM/yyyy'),
  };
}

/**
 * Appends a new checkout row. DATA_RETORN is left empty.
 * @param {string} bookId
 * @param {string} studentId
 */
function writeCheckout_(bookId, studentId) {
  const sheet = getTransactionsSheet_();
  const nextRow = sheet.getLastRow() + 1;
  sheet.appendRow([`T-${nextRow}`, bookId, studentId, new Date(), '', '', '']);
}

/**
 * Finds the open loan row for a book (DATA_RETORN empty) and fills it with the return date.
 * Scans from the last row upward so it finds the most recent open loan first.
 * @param {string} bookId
 * @returns {boolean} false if no open loan was found
 */
function updateTransactionReturn_(bookId) {
  const sheet = getTransactionsSheet_();
  const data = sheet.getDataRange().getValues();
  // Column indices (0-based): 0=ID_TRANSACCIO, 1=ID_LLIBRE, 2=ID_ESTUDIANT,
  //                           3=DATA_PRESTEC, 4=DATA_RETORN, 5=VALORACIÓ, 6=RESSENYA
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === bookId && data[i][4] === '') {
      sheet.getRange(i + 1, 5).setValue(new Date()); // column 5 = DATA_RETORN
      return true;
    }
  }
  return false;
}

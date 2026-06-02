
// ── Students ──────────────────────────────────────────────────────────────────

/**
 * @returns {Object[]}
 */
function getAllStudents_() {
  return getSheetData_(CONFIG.SHEET_STUDENTS, CONFIG.COLS_STUDENTS);
}

/**
 * Validates an emoji PIN for a student. Returns a safe student object or null.
 * @param {string} studentId
 * @param {string} pin  Concatenated emoji string, e.g. "🐱🌈🦊"
 * @returns {{ id, nom, cognom, nivell, classe }|null}
 */
function validateStudentPin_(studentId, pin) {
  const student = getAllStudents_().find(s => String(s['ID_ESTUDIANT']) === String(studentId));
  if (!student) return null;
  const stored = String(student['EMOJI_PIN'] || '').trim();
  if (stored !== '' && stored !== String(pin)) return null;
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
 * Returns active (unreturned) checkouts for a student as an array.
 * @param {string} studentId
 * @returns {{ checkoutId, bookId, checkoutDate }[]}
 */
function getStudentCheckouts_(studentId) {
  return getSheetData_(CONFIG.SHEET_TRANSACTIONS, CONFIG.COLS_TRANSACTIONS)
    .filter(t => String(t['ID_ESTUDIANT']) === String(studentId) && t['DATA_RETORN'] === '')
    .map(t => {
      const raw  = t['DATA_PRESTEC'];
      const date = raw instanceof Date ? raw : new Date(String(raw));
      return {
        checkoutId:   String(t['ID_TRANSACCIO']),
        bookId:       String(t['ID_LLIBRE']),
        checkoutDate: date.toISOString(),
      };
    });
}

/**
 * Returns the most recent transaction row for a book, or null.
 * "Most recent" = highest row index (append-only log, so last row wins).
 * @param {string} bookId
 * @returns {Object|null}
 */
function getLastTransaction_(bookId) {
  const rows = getSheetData_(CONFIG.SHEET_TRANSACTIONS, CONFIG.COLS_TRANSACTIONS)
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


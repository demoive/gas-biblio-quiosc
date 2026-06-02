// Kiosk API — called by the React web app via google.script.run.
// All functions return JSON strings so the client can parse them uniformly.
// Auth (emoji PIN) is validated inside authenticateStudent; checkoutBook
// trusts that the client has already authenticated (kiosk-only surface).


/**
 * Returns all books from the "CATALEG" sheet.
 * No availability data — clients fetch that lazily via getBookStatus().
 * @returns {string} JSON { books, timestamp }
 */
function getCatalog() {
  try {
    const books = getSheetData_(CONFIG.SHEET_CATALOG)   // headers come from XLS — no auto-create headers
      .filter(r => String(r['NUMERO'] || '') !== '')
      .map(r => ({
        id:           String(r['NUMERO']),
        title:        String(r['TITOL']  || ''),
        author:       String(r['AUTOR']  || ''),
        readingLevel: String(r['NIVELL'] || ''),
        coverUrl:     r['URL'] ? CONFIG.EPERGAM_STATIC_BASE + String(r['URL']) : '',
        synopsis:     String(r['RESUM'] || ''),
      }));

    return JSON.stringify({ books, timestamp: new Date().toISOString() });
  } catch (e) {
    Logger.log('getCatalog error: ' + e.message);
    return JSON.stringify({ error: e.message, books: [] });
  }
}


/**
 * Returns all active students without PINs. Called in parallel with getCatalog().
 * @returns {string} JSON { students, timestamp }
 */
function getStudents() {
  try {
    const students = getAllStudents_().map(s => ({
      id:       String(s['ID_ESTUDIANT']),
      fullName: (String(s['NOM'] || '') + ' ' + String(s['COGNOM'] || '')).trim(),
      grade:    String(s['NIVELL'] || ''),
      class:    String(s['CLASSE'] || ''),
      hasPin: !!(s['EMOJI_PIN'] && String(s['EMOJI_PIN']).trim()),
    }));

    return JSON.stringify({ students, timestamp: new Date().toISOString() });
  } catch (e) {
    Logger.log('getStudents error: ' + e.message);
    return JSON.stringify({ error: e.message, students: [] });
  }
}


/**
 * Returns live availability for a single book.
 * @param {string} bookId
 * @returns {string} JSON { success, disponible, estudiant?, data? }
 */
function getBookStatus(bookId) {
  try {
    return JSON.stringify({ success: true, ...getBookStatus_(bookId) });
  } catch (e) {
    Logger.log('getBookStatus error: ' + e.message);
    return JSON.stringify({ success: false, error: e.message });
  }
}


/**
 * Private helper — returns active (unreturned) checkouts for a student as an array.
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
 * Logs in a student who has no emoji PIN. Verifies server-side that the student
 * truly has no PIN before returning their record and active checkouts.
 * @param {string} studentId
 * @returns {string} JSON { success, student?, checkouts? }
 */
function loginStudent(studentId) {
  try {
    const row = getAllStudents_().find(s => String(s['ID_ESTUDIANT']) === String(studentId));
    if (!row) return JSON.stringify({ success: false, error: 'Student not found' });
    if (String(row['EMOJI_PIN'] || '').trim() !== '') {
      return JSON.stringify({ success: false, error: 'PIN required' });
    }
    return JSON.stringify({
      success: true,
      student: {
        id:       String(row['ID_ESTUDIANT']),
        fullName: (String(row['NOM'] || '') + ' ' + String(row['COGNOM'] || '')).trim(),
        grade:    String(row['NIVELL'] || ''),
        class:    String(row['CLASSE'] || ''),
      },
      checkouts: getStudentCheckouts_(studentId),
    });
  } catch (e) {
    Logger.log('loginStudent error: ' + e.message);
    return JSON.stringify({ success: false, error: e.message });
  }
}


/**
 * Validates studentId + 3-emoji PIN. Returns student record and active checkouts.
 * @param {string} studentId
 * @param {string} emojiPassword  Concatenated emoji string, e.g. "🐱🌈🦊"
 * @returns {string} JSON { success, student?, checkouts? }
 */
function authenticateStudent(studentId, emojiPassword) {
  try {
    const student = validateStudentPin_(studentId, emojiPassword);
    if (!student) {
      return JSON.stringify({ success: false, error: 'Invalid ID or password' });
    }

    return JSON.stringify({
      success: true,
      student: {
        id:       student.id,
        fullName: (student.nom + ' ' + student.cognom).trim(),
        grade:    student.nivell,
        class:    student.classe || '',
      },
      checkouts: getStudentCheckouts_(studentId),
    });
  } catch (e) {
    Logger.log('authenticateStudent error: ' + e.message);
    return JSON.stringify({ success: false, error: e.message });
  }
}


/**
 * Checks availability then writes a transaction row.
 * Called after authenticateStudent has already validated the PIN.
 * @param {string} studentId
 * @param {string} bookId
 * @returns {string} JSON { success, checkoutId? }
 */
function checkoutBook(studentId, bookId) {
  try {
    const status = getBookStatus_(bookId);
    if (!status.disponible) {
      return JSON.stringify({ success: false, error: 'book.notAvailable' });
    }

    const sheet       = getOrCreateSheet_(CONFIG.SHEET_TRANSACTIONS, CONFIG.COLS_TRANSACTIONS);
    const checkoutId  = String(Date.now());
    const now         = new Date().toISOString();
    sheet.appendRow([checkoutId, bookId, studentId, now, '', '', '']);

    return JSON.stringify({ success: true, checkoutId });
  } catch (e) {
    Logger.log('checkoutBook error: ' + e.message);
    return JSON.stringify({ success: false, error: e.message });
  }
}


/**
 * Stamps DATA_RETORN on the open transaction row matching checkoutId.
 * @param {string} checkoutId
 * @returns {string} JSON { success }
 */
function checkinBook(checkoutId) {
  try {
    const sheet = getOrCreateSheet_(CONFIG.SHEET_TRANSACTIONS, CONFIG.COLS_TRANSACTIONS);
    const data  = sheet.getDataRange().getValues();
    // Row 0 = headers; col 0 = ID_TRANSACCIO; col 4 = DATA_RETORN
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(checkoutId) && data[i][4] === '') {
        sheet.getRange(i + 1, 5).setValue(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'));
        return JSON.stringify({ success: true });
      }
    }
    return JSON.stringify({ success: false, error: 'user.checkoutError' });
  } catch (e) {
    Logger.log('checkinBook error: ' + e.message);
    return JSON.stringify({ success: false, error: e.message });
  }
}

// https://developers.google.com/apps-script/guides/web
//
// All functions return { success: boolean, message?: string, data?: any }.
// PIN is a 3-emoji concatenated string, e.g. "🐱🌈🦊".


/**
 * Returns the full catalog from the Drive XLS for IndexedDB seeding.
 */
function apiGetCatalog() {
  try {
    const data = readCatalogFromDrive_();
    return { success: true, data };
  } catch (e) {
    Logger.log('apiGetCatalog error: ' + e);
    return { success: false, message: 'Error carregant el catàleg.' };
  }
}

/**
 * Typeahead search for students. EMOJI_PIN is never included in the response.
 * @param {string} query
 */
function apiSearchStudents(query) {
  try {
    const data = searchStudents_(query);
    return { success: true, data };
  } catch (e) {
    Logger.log('apiSearchStudents error: ' + e);
    return { success: false, message: 'Error cercant estudiants.' };
  }
}

/**
 * Returns current checkout status for a book.
 * @param {string} bookId
 */
function apiGetBookStatus(bookId) {
  if (!bookId) return { success: false, message: 'Falta ID del llibre.' };
  try {
    return { success: true, data: getBookStatus_(bookId) };
  } catch (e) {
    Logger.log('apiGetBookStatus error: ' + e);
    return { success: false, message: "Error consultant l'estat del llibre." };
  }
}

/**
 * Validates emoji PIN and checks out a book.
 * @param {string} bookId
 * @param {string} studentId
 * @param {string} pin  3-emoji string
 */
function apiCheckoutBook(bookId, studentId, pin) {
  if (!bookId || !studentId || !pin) {
    return { success: false, message: 'Falten paràmetres.' };
  }

  const student = validateStudentPin_(studentId, pin);
  if (!student) return { success: false, message: 'PIN incorrecte.' };

  const status = getBookStatus_(bookId);
  if (!status.disponible) {
    return { success: false, message: `El llibre ja està prestat des del ${status.data}.` };
  }

  try {
    writeCheckout_(bookId, studentId);
    return { success: true, message: `Llibre prestat a ${student.nom} ${student.cognom}. Bona lectura!` };
  } catch (e) {
    Logger.log('apiCheckoutBook write error: ' + e);
    return { success: false, message: 'Error desant la transacció.' };
  }
}

/**
 * Validates emoji PIN and records a return.
 * Requires the returning student to be the same as the borrower.
 * Librarian can force-return by editing DATA_RETORN directly in the sheet.
 * @param {string} bookId
 * @param {string} studentId
 * @param {string} pin  3-emoji string
 */
function apiReturnBook(bookId, studentId, pin) {
  if (!bookId || !studentId || !pin) {
    return { success: false, message: 'Falten paràmetres.' };
  }

  const student = validateStudentPin_(studentId, pin);
  if (!student) return { success: false, message: 'PIN incorrecte.' };

  const status = getBookStatus_(bookId);
  if (status.disponible) {
    return { success: false, message: 'El llibre no estava prestat.' };
  }
  if (status.estudiant !== studentId) {
    return { success: false, message: 'Aquest llibre no el tens tu. Parla amb la bibliotecària.' };
  }

  try {
    updateTransactionReturn_(bookId);
    return { success: true, message: `Llibre retornat. Gràcies, ${student.nom}!` };
  } catch (e) {
    Logger.log('apiReturnBook error: ' + e);
    return { success: false, message: 'Error desant la devolució.' };
  }
}

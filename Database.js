

function getSheetData_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const [headers, ...rows] = sheet.getDataRange().getValues();
  return rows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
}


function getBookData_(bookId) {
  return getSheetData_(SHEET_BOOKS)
    .find(b => b["NUMERO"] === bookId)
  ;
}


function getBookLastCheckoutData_(bookId) {
  return getSheetData_(SHEET_TRANSACTIONS)
    .sort((a, b) => b["PRESTAR"] - a["PRESTAR"])
    .find(checkout => checkout["NUMERO"] === bookId)
  ;
}



function writeTransaction(bookId, userId, action) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_TRANSACTIONS);
  const nextRow = sheet.getLastRow() + 1;

  const date = new Date();
  const transactionId = `T${String(nextRow).padStart(3, '0')}`;
  // const newToken = `${Utilities.getUuid()}-${Date.now()}`;
  sheet.appendRow([transactionId, bookId, userId, action, date]);
}


// function updateBookStatus(bookId, status) {
//   const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_BOOKS);
//   const data = sheet.getDataRange().getValues();
//   for (let i = 1; i < data.length; i++) {
//     if (data[i][0] === bookId) {
//       sheet.getRange(i + 1, 4).setValue(status);
//       return true;
//     }
//   }
//   return false;
// }






function getUsers() {
  return getSheetData_(SHEET_USERS);
}

function getBooks() {
  return getSheetData_(SHEET_BOOKS);
}
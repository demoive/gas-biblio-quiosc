const SHEET_BOOKS = "catàleg";
const SHEET_USERS = "estudiants";
const SHEET_TRANSACTIONS = "checkouts";





function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Library App")
    .addItem("Open Checkout UI", "showLibraryUI")
    .addToUi();
}

function showLibraryUI() {
  const html = HtmlService.createHtmlOutputFromFile("LibraryUI")
    .setTitle("Library Checkout");
  SpreadsheetApp.getUi().showSidebar(html); // or .showModalDialog(html, "Library Checkout")
}








// Utility to get the sheet data as an array of objects
function getSheetData(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const [headers, ...rows] = sheet.getDataRange().getValues();
  return rows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
}


function getBookData_(bookId) {
  return getSheetData(SHEET_BOOKS)
    .find(b => b["NUMERO"] === bookId)
  ;
}


function getBookLastCheckoutData_(bookId) {
  return getSheetData(SHEET_TRANSACTIONS)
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


// API: Checkout book
function checkoutBook(bookId, userId) {
  if (!getBookData_(bookId)) {
    return { success: false, message: "Book not in catalog" };
  }

  const bookIsCheckedOutData = getBookLastCheckoutData_(bookId);
  if (bookIsCheckedOutData && bookIsCheckedOutData["RETORNAT"] === "") {
    return { success: false, message: `Book is checked out by ${bookIsCheckedOutData["ESTUDIANT"]}` };
  }

  writeTransaction(bookId, userId, "Checkout");
  return { success: true, message: `Book successfully checked out to ${userId}` };
}


// API: Return book
function returnBook(bookId, userId) {
  if (!getBookData_(bookId)) {
    return { success: false, message: "Book not in catalog" };
  }

  const bookIsCheckedOutData = getBookLastCheckoutData_(bookId);
  if (!bookIsCheckedOutData || bookIsCheckedOutData["RETORNAT"] !== "") {
    return { success: false, message: `Book not currently checked out ${bookIsCheckedOutData["ESTUDIANT"]}` };
  }

  writeTransaction(bookId, userId, "Return");
  return { success: true, message: "Book returned" };
}





function getUsers() {
  return getSheetData(SHEET_USERS);
}

function getBooks() {
  return getSheetData(SHEET_BOOKS);
}



// Web app interface (to expose functions via HTTP)
function doGet(e) {
  const action = e.parameter.action;
  const bookId = e.parameter.bookId;
  const userId = e.parameter.userId;

  if (!action || !bookId || !userId) {
    return ContentService.createTextOutput("Missing parameters");
  }

  let result;
  if (action === "checkout") {
    result = checkoutBook(bookId, userId);
  } else if (action === "return") {
    result = returnBook(bookId, userId);
  } else {
    result = { success: false, message: "Invalid action" };
  }

  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

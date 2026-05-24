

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

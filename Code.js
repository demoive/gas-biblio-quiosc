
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



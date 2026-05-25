
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Biblioteca')
    .addItem('Obrir panell de gestió', 'showLibraryUI')
    .addSeparator()
    .addItem('Sincronitzar catàleg (ePergam → Drive)', 'syncCatalogManual')
    .addSeparator()
    .addItem('Configuració...', 'setupConfiguration')
    .addToUi();
}

function showLibraryUI() {
  const html = HtmlService.createHtmlOutputFromFile('LibraryUI')
    .setTitle('Gestió Biblioteca');
  SpreadsheetApp.getUi().showSidebar(html);
}

// Public wrapper so it can be called from the menu
function syncCatalogManual() {
  fetchAndSaveEpergamXls_();
  SpreadsheetApp.getUi().alert('Catàleg sincronitzat a Drive correctament.');
}

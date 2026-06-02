
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Biblioteca')
    .addItem('Sincronitzar catàleg (ePergam → Sheets)', 'syncCatalogManual')
    .addSeparator()
    .addItem('Configuració...', 'setupConfiguration')
    .addToUi();
}


function syncCatalogManual() {
  fetchAndImportCatalog_();
  SpreadsheetApp.getUi().alert('Catàleg sincronitzat correctament.');
}


/**
 * Fetches the ePergam XLS and imports all rows into the permanent "CATALEG" sheet.
 */
function fetchAndImportCatalog_() {
  const catalogData = fetchFileData_(CONFIG.EPERGAM_EXPORT_URL);
  if (!catalogData) return;

  Logger.log(`Catalog fetched: ${catalogData.bytes} bytes (modified ${catalogData.modified})`);

  importXlsToCatalogSheet_(catalogData.rawBytes);
}

/**
 * Converts the XLS bytes to a Google Sheet via Drive API v3, reads all rows,
 * writes them to the permanent "CATALEG" sheet, then deletes the temp file.
 * @param {number[]} rawBytes  Signed byte array from blob.getBytes()
 */
function importXlsToCatalogSheet_(rawBytes) {
  // GAS getBytes() returns signed Java bytes (-128..127); convert to unsigned (0..255).
  const unsigned = rawBytes.map(b => b & 0xFF);
  const blob = Utilities.newBlob(unsigned, 'application/vnd.ms-excel', 'catalog.xls');

  Logger.log('Uploading XLS to Drive for conversion…');
  // Drive API v3: specifying Sheets mimeType auto-converts XLS → Google Sheet
  const file = Drive.Files.create(
    { name: '_temp_catalog_import', mimeType: 'application/vnd.google-apps.spreadsheet' },
    blob
  );

  try {
    const data = SpreadsheetApp.openById(file.id)
                   .getSheets()[0]
                   .getDataRange()
                   .getValues();
    Logger.log(`Parsed ${data.length} rows, ${(data[0] || []).length} cols`);

    const sheet = getOrCreateSheet_(CONFIG.SHEET_CATALOG);
    sheet.clearContents();
    if (data.length) {
      const numCols = data[0].length;
      sheet.getRange(1, 1, data.length, numCols).setValues(data);
      if (data.length > 1) {
        sheet.getRange(2, 1, data.length - 1, numCols).setNumberFormat('@');
      }
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, numCols).setFontWeight('bold');
    }
    Logger.log(`Catalog imported: ${data.length - 1} rows`);
  } finally {
    Drive.Files.remove(file.id);   // always clean up temp file, even on error
    Logger.log('Temp file deleted');
  }
}


/**
 * Fetches a URL and returns raw bytes + metadata. Returns null on non-200 responses.
 * @param {string} url
 * @returns {{ rawBytes: number[], bytes: number, modified: string, mime: string }|null}
 */
function fetchFileData_(url) {
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const resCode = res.getResponseCode();

  if (resCode !== 200) {
    Logger.log(`Catalog fetch failed (${resCode})`);
    return null;
  }

  const headers  = res.getHeaders();
  const rawBytes = res.getBlob().getBytes();   // single call — reused for both size and parsing
  return {
    bytes:    rawBytes.length,
    rawBytes,
    modified: headers['last-modified'] ?? headers['Last-Modified'],
    mime:     headers['content-type']  ?? headers['Content-Type'],
  };
}

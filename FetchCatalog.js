// Generalitat home:  http://xtec.gencat.cat/ca/projectes/biblioteca/epergam/entorn-biblioteca
// ePergam (Joan Maragall) search: https://aplicacions.ensenyament.gencat.cat/epergam/web/biblioteca.jsp?codi=08038260
// ePergam (Joan Maragall) title: https://aplicacions.ensenyament.gencat.cat/epergam/web/fitxa.jsp?id=2755757
// ePergam (Joan Maragall) download (authenticate): https://aplicacions.ensenyament.gencat.cat/epergam/utils/exportCataleg.jsp --> 
// ePergam (Joan Maragall) download (XLS): https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/08038260/export/cataleg.xls

/**
 * Fetches the ePergam XLS and saves it to the configured Drive file.
 */
function fetchAndSaveEpergamXls_() {
  const catalogData = fetchFileData_(CONFIG.EPERGAM_EXPORT_URL);
  if (!catalogData) return;

  const dateStr = Utilities.formatDate(new Date(), 'Europe/Madrid', "yyyy-MM-dd'T'HH:mm:ss");

  // https://developers.google.com/drive/api/reference/rest/v3/files/update
  Drive.Files.update(
    { name: `cataleg_${dateStr}` },
    CONFIG.GOOGLE_DRIVE_FILE_ID,
    catalogData.blob
  );

  Logger.log(`Catàleg desat a Drive: ${catalogData.bytes} bytes (modificat ${catalogData.modified})`);
}

/**
 * Fetches the XLS file from Drive, converts it to Sheets server-side,
 * reads the rows, and returns an array of book objects with only the
 * columns defined in CONFIG.CATALOG_COLUMNS_XLS.
 *
 * Drive API trick: creating a file with mimeType=Sheets triggers server-side
 * XLS→Sheets conversion, avoiding the need for any client-side XLS parser.
 * The temporary Sheets file is always deleted in the finally block.
 *
 * @returns {{ numero: string, titol: string, autor: string, nivell: string, estat: string }[]}
 */
function readCatalogFromDrive_() {
  // Download the raw XLS blob from Drive
  const xlsBlob = DriveApp.getFileById(CONFIG.GOOGLE_DRIVE_FILE_ID).getBlob();

  // Convert XLS → temporary Sheets file via Drive API
  const tempFile = Drive.Files.create(
    {
      name:     'cataleg_import_temp',
      mimeType: 'application/vnd.google-apps.spreadsheet',
    },
    xlsBlob,
    { convert: true }
  );
  const tempId = tempFile.id;

  try {
    const tempSheet = SpreadsheetApp.openById(tempId).getSheets()[0];
    const [headers, ...rows] = tempSheet.getDataRange().getValues();

    const colIndices = CONFIG.CATALOG_COLUMNS_XLS.map(col => {
      const idx = headers.indexOf(col);
      if (idx === -1) throw new Error(`Columna no trobada al XLS d'ePergam: ${col}`);
      return idx;
    });

    const keys = ['numero', 'titol', 'autor', 'nivell', 'estat'];

    return rows
      .filter(row => row[colIndices[0]] !== '')  // skip rows with blank NUMERO
      .map(row => Object.fromEntries(keys.map((k, i) => [k, row[colIndices[i]]])));

  } finally {
    Drive.Files.remove(tempId);
  }
}


/**
 * Fetches a URL and returns blob + metadata. Returns null on non-200 responses.
 * @param {string} url
 * @returns {{ blob, bytes, modified, mime }|null}
 */
function fetchFileData_(url) {
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const resCode = res.getResponseCode();

  if (resCode !== 200) {
    Logger.log(`Catalog fetch failed (${resCode})`);
    return null;
  }

  const headers = res.getHeaders();
  return {
    bytes:    headers['Content-Length'],
    modified: headers['Last-Modified'],
    mime:     headers['Content-Type'],   // was reading Last-Modified twice in the PoC
    blob:     res.getBlob(),
  };
}

// https://www.googleapis.com/auth/script.external_request
// https://www.googleapis.com/auth/drive.file

// Generalitat home:  http://xtec.gencat.cat/ca/projectes/biblioteca/epergam/entorn-biblioteca
// ePergam (Joan Maragall) search: https://aplicacions.ensenyament.gencat.cat/epergam/web/biblioteca.jsp?codi=08038260
// ePergam (Joan Maragall) title: https://aplicacions.ensenyament.gencat.cat/epergam/web/fitxa.jsp?id=2755757
// ePergam (Joan Maragall) download (authenticate): https://aplicacions.ensenyament.gencat.cat/epergam/utils/exportCataleg.jsp --> 
// ePergam (Joan Maragall) download (XLS): https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/08038260/export/cataleg.xls


/**
 * Updates the local copy of the library catalog from the central ePergam database.
 * 
 * Read more: https://developers.google.com/apps-script/understanding_events
 */
function triggerOnCronUpdateCatalog() {
  //var driveFile = Drive.Files.get(CONFIG.GOOGLE_DRIVE_FILE_ID);
  const catalogData = fetchFileData_(CONFIG.EPERGAM_EXPORT_URL);

  var modifiedDateFileName = Utilities.formatDate(
    new Date(catalogData.modified),
    "GMT",
    "yyyy-MM-dd'T'HH:mm:ss'Z'"
  );

  // https://developers.google.com/drive/api/reference/rest/v3/files/update
  Drive.Files.update({
      name: `catalog_${modifiedDateFileName}`,
      mimeType: catalogData.mime,
    },
    CONFIG.GOOGLE_DRIVE_FILE_ID,
    catalogData.blob
  );
}


/**
 * Fetches the latest catalog from the central ePergam database.
 */
function fetchFileData_(url) {
  var res = UrlFetchApp.fetch(url);

  const resCode = res.getResponseCode();
  const resFileSize = res.getHeaders()["Content-Length"];
  const resFileModified = res.getHeaders()["Last-Modified"];
  const resFileContentType = res.getHeaders()["Last-Modified"];

  if (resCode !== 200) {
    Logger.log(`Catalog fetch failed (${resCode})`);

    return;
  }
  Logger.log(`Catalog fetched: ${resFileSize} bytes (modified ${resFileModified})`);

  // // Heads up email when download size is approaching quota limits.
  // // https://developers.google.com/apps-script/guides/services/quotas#current_limitations
  // if (resFileSize >= (CONFIG.GOOGLE_QUOTA_DOWNLOAD_SIZE * 0.8) ) {
  //   // https://www.googleapis.com/auth/script.send_mail
  //   MailApp.sendEmail2({
  //     to: "",
  //     subject: "",
  //     body: ""
  //   });
  // }

  return {
    bytes: resFileSize,
    modified: resFileModified,
    mime: resFileContentType,
    blob: res.getBlob(), // res.getAs("application/vnd.ms-excel");
  };
}

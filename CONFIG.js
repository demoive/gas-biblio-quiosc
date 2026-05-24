const CONFIG = {

  SHEET_BOOKS: "catàleg",
  SHEET_USERS: "estudiants",
  SHEET_TRANSACTIONS: "checkouts",

  GOOGLE_QUOTA_DOWNLOAD_SIZE: 50 * (1024 * 1024), // MB


  ///////////////////////////////////////////////////////////////////
  // ScriptProperties
  ///////////////////////////////////////////////////////////////////

  ...{

    EPERGAM_SCHOOL_ID,
    GOOGLE_DRIVE_FILE_ID,

  } = PropertiesService.getScriptProperties().getProperties(),

  EPERGAM_EXPORT_URL: `https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/${this.EPERGAM_SCHOOL_ID}/export/cataleg.xls`,

};
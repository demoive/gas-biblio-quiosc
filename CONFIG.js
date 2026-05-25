// https://developers.google.com/apps-script/guides/properties

const CONFIG = {

  // ── Sheet names ───────────────────────────────────────────────────
  SHEET_STUDENTS:     "estudiants",
  SHEET_TRANSACTIONS: "transaccions",

  // ── Catalog XLS columns to expose (Drive file is the source of truth, no sheet)
  CATALOG_COLUMNS_XLS: ["NUMERO", "TITOL", "AUTOR", "NIVELL", "ESTAT"],

  // ── Kiosk / UX ────────────────────────────────────────────────────
  PIN_EMOJI_COUNT: 3,
  STUDENT_SEARCH_MIN_CHARS: 2,

  // ── Drive / quota ─────────────────────────────────────────────────
  GOOGLE_QUOTA_DOWNLOAD_SIZE: 50 * 1024 * 1024,

  // ── Script Properties (required; throw on missing) ────────────────
  get EPERGAM_SCHOOL_ID() {
    const v = PropertiesService.getScriptProperties().getProperty('EPERGAM_SCHOOL_ID');
    if (!v) throw new Error('EPERGAM_SCHOOL_ID not set in Script Properties');
    return v;
  },

  get GOOGLE_DRIVE_FILE_ID() {
    const v = PropertiesService.getScriptProperties().getProperty('GOOGLE_DRIVE_FILE_ID');
    if (!v) throw new Error('GOOGLE_DRIVE_FILE_ID not set in Script Properties');
    return v;
  },

  get SPREADSHEET_ID() {
    const v = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!v) throw new Error('SPREADSHEET_ID not set in Script Properties');
    return v;
  },

  // ── Derived ───────────────────────────────────────────────────────
  get EPERGAM_EXPORT_URL() {
    return `https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/${this.EPERGAM_SCHOOL_ID}/export/cataleg.xls`;
  },

};


// ── One-time setup ────────────────────────────────────────────────────────────

/**
 * SETUP FUNCTION - Run once to configure Script Properties.
 */
function setupConfiguration() {
  const ui = SpreadsheetApp.getUi();

  if (ui.Button.CANCEL === ui.alert(
    'Configuració de la Biblioteca',
    'Es demanarà cada propietat. "No" conserva el valor actual.',
    ui.ButtonSet.OK_CANCEL
  )) return;

  ['EPERGAM_SCHOOL_ID', 'GOOGLE_DRIVE_FILE_ID', 'SPREADSHEET_ID'].forEach(key => {
    const current = PropertiesService.getScriptProperties().getProperty(key);
    const res = ui.prompt('Script Property', `${key} = ${current || '(buit)'}`, ui.ButtonSet.YES_NO);
    if (res.getSelectedButton() !== ui.Button.YES) return;
    const val = res.getResponseText();
    if (val === '') {
      PropertiesService.getScriptProperties().deleteProperty(key);
    } else {
      PropertiesService.getScriptProperties().setProperty(key, val);
    }
  });

  ui.alert('Configuració desada.', '', ui.ButtonSet.OK);
}

function resetTriggers() {
  deleteTriggers_();
  ScriptApp.newTrigger('triggerOnCronUpdateCatalog')
    .timeBased()
    .everyDays(1)
    .atHour(3)
    .inTimezone('Europe/Madrid')
    .create();
}

function deleteTriggers_() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
}

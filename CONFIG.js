
const CONFIG = {

  /////////////////////////////////////////////////////////////////////
  // Sheet names
  /////////////////////////////////////////////////////////////////////

  SHEET_STUDENTS:     "ESTUDIANTS",
  SHEET_TRANSACTIONS: "TRANSACCIONS",
  SHEET_CATALOG:      "CATALEG",        // imported from ePergam XLS via menu

  // Column headers — single source of truth used to auto-create sheets on first run
  COLS_STUDENTS:     ['ID_ESTUDIANT', 'NOM', 'COGNOM', 'NIVELL', 'CLASSE', 'EMOJI_PIN'],
  COLS_TRANSACTIONS: ['ID_TRANSACCIO', 'ID_LLIBRE', 'ID_ESTUDIANT', 'DATA_PRESTEC', 'DATA_RETORN', 'VALORACIÓ', 'RESSENYA'],


  /////////////////////////////////////////////////////////////////////
  // Kiosk WebApp
  /////////////////////////////////////////////////////////////////////

  KIOSK_LIBRARIAN_NAME: 'Cristina',

  KIOSK_LOCALES: ['ca', 'es', 'en'],  // ordered; first = default

  KIOSK_AUTO_LOGOUT_SECONDS: 60,

  KIOSK_CATALOG_TTL_MS: 24 * 60 * 60 * 1000,  // 24h — catalog updates once daily

  PIN_EMOJI_COUNT:  3,
  KIOSK_EMOJI_COLS: 6,
  KIOSK_EMOJI_ROWS: 3,

  // Grade levels — drive the 3-step footer login flow.
  // grade.id must match the value stored in the NIVELL column of ESTUDIANTS.
  // grade.label is the short display string; grade.name is the full Catalan name.
  KIOSK_GRADES: [
    { id: 'i3',  label: 'i3',  name: 'Infantil 3' },
    { id: 'i4',  label: 'i4',  name: 'Infantil 4' },
    { id: 'i5',  label: 'i5',  name: 'Infantil 5' },
    { id: '1er', label: '1er', name: 'Primer'      },
    { id: '2on', label: '2on', name: 'Segon'       },
    { id: '3er', label: '3er', name: 'Tercer'      },
    { id: '4t',  label: '4t',  name: 'Quart'       },
    { id: '5è',  label: '5è',  name: 'Cinquè'     },
    { id: '6è',  label: '6è',  name: 'Sisè'       },
  ],

  // Class lines — values must match CLASSE column in ESTUDIANTS.
  // All grades share the same lines; add 'C' here if a third line is ever created.
  KIOSK_CLASS_LINES: ['A', 'B'],


  /////////////////////////////////////////////////////////////////////
  // Script Properties (required; throw on missing)
  /////////////////////////////////////////////////////////////////////

  get SPREADSHEET_ID() {
    const v = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!v) throw new Error('SPREADSHEET_ID not set — run setupConfiguration() first');
    return v;
  },

  get EPERGAM_SCHOOL_ID() {
    const v = PropertiesService.getScriptProperties().getProperty('EPERGAM_SCHOOL_ID');
    if (!v) throw new Error('EPERGAM_SCHOOL_ID not set in Script Properties');
    return v;
  },


  /////////////////////////////////////////////////////////////////////
  // Derived values
  /////////////////////////////////////////////////////////////////////

  // Generalitat home:  http://xtec.gencat.cat/ca/projectes/biblioteca/epergam/entorn-biblioteca
  // ePergam search: https://aplicacions.ensenyament.gencat.cat/epergam/web/biblioteca.jsp?codi={EPERGAM_SCHOOL_ID}
  // ePergam title: https://aplicacions.ensenyament.gencat.cat/epergam/web/fitxa.jsp?id={CATALOG_ID}
  // ePergam download (XLS): https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/{EPERGAM_SCHOOL_ID}/export/cataleg.xls
  // ePergam cover image: EPERGAM_STATIC_BASE + CATALEG.URL  (e.g. /epergam_documentacio/08038260/cataleg/imatges/7562.jpg)
  EPERGAM_STATIC_BASE: 'https://aplicacions.gestioeducativa.gencat.cat',

  get EPERGAM_EXPORT_URL() {
    return `https://aplicacions.ensenyament.gencat.cat/epergam_documentacio/${this.EPERGAM_SCHOOL_ID}/export/cataleg.xls`;
  },

};


/**
 * SETUP FUNCTION - Run once to seed Script Properties via UI prompts.
 * Iterates over each required property; "Yes" sets/clears it, "No" keeps the current value.
 */
function setupConfiguration() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (ui.Button.CANCEL === ui.alert(
    'Configuració de la Biblioteca',
    'Es demanarà cada propietat. "No" conserva el valor actual.',
    ui.ButtonSet.OK_CANCEL
  )) return;

  // Auto-capture the bound spreadsheet ID (no prompt needed)
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());

  ['EPERGAM_SCHOOL_ID'].forEach(key => {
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

/**
 * Web app entry point. Renders the kiosk SPA shell.
 * Deployed as ANYONE / USER_DEPLOYING — see appsscript.json.
 * @returns {HtmlOutput}
 */
function doGet() {
  return HtmlService
    .createTemplateFromFile('WebAppIndex')
    .evaluate()
    .setTitle('Biblio Quiosc')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
  ;
}

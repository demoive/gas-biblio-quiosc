// https://developers.google.com/apps-script/guides/triggers/events
//
// Trigger handlers are registered by resetTriggers() in CONFIG.js.
// Check and manage triggers at:
// https://script.google.com/home/projects/<scriptId>/triggers


/**
 * Invoked daily at 03:00 Europe/Madrid by a time-based trigger.
 * Fetches the latest ePergam catalog XLS and saves it to Drive.
 */
function triggerOnCronUpdateCatalog() {
  fetchAndSaveEpergamXls_();
}

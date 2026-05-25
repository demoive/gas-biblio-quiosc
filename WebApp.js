// https://developers.google.com/apps-script/guides/web
//
// IMPORTANT: e.pathInfo routing always requires login even on ANYONE_ANONYMOUS deployments.
// Use ?action=<name> query parameters for routing instead.
// See: https://groups.google.com/g/google-apps-script-community/c/iA-WRn7awFo

// Default request for editor-side testing
const testReq = { parameter: {
  action: '',
  q: '',
  bookId: '',
  studentId: '',
  pin: '',
}};

function doGet(e = testReq) {
  const action = e?.parameter?.action;

  // No action → serve the kiosk SPA
  if (!action) {
    return HtmlService
      .createTemplateFromFile('WebAppMain')
      .evaluate()
      .setTitle('Biblioteca')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  // Minimum length guard for student search
  if (action === 'students') {
    const q = (e?.parameter?.q || '').trim();
    if (q.length < CONFIG.STUDENT_SEARCH_MIN_CHARS) {
      return jsonOut_({ success: true, data: [] });
    }
  }

  // JSON API routing table
  const routes = {
    catalog:  () => apiGetCatalog(),
    students: () => apiSearchStudents(e?.parameter?.q || ''),
    status:   () => apiGetBookStatus(e?.parameter?.bookId || ''),
    checkout: () => apiCheckoutBook(
                      e?.parameter?.bookId   || '',
                      e?.parameter?.studentId || '',
                      e?.parameter?.pin       || ''
                    ),
    return:   () => apiReturnBook(
                      e?.parameter?.bookId   || '',
                      e?.parameter?.studentId || '',
                      e?.parameter?.pin       || ''
                    ),
  };

  if (!Object.hasOwn(routes, action)) {
    return jsonOut_({ success: false, message: `Acció desconeguda: ${action}` });
  }

  return jsonOut_(routes[action]());
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

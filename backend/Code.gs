/****************************************************************
 * Pasta Ama — KOL / Creator Application · Google Sheets backend
 *
 * WHAT THIS DOES
 *   Receives KOL application submissions from the website and
 *   appends each one as a new row in a Google Sheet tab "Applications".
 *
 * HOW TO INSTALL  (full step-by-step is in INTEGRATION.md)
 *   1. Create a new Google Sheet.
 *   2. Extensions ▸ Apps Script. Delete the sample code, paste THIS file.
 *   3. Run the function `setup` once (authorize when prompted) to
 *      create the "Applications" tab with headers.
 *   4. Deploy ▸ New deployment ▸ type "Web app".
 *        - Execute as: Me
 *        - Who has access: Anyone
 *      Copy the Web app URL.
 *   5. Paste that URL into assets/app.js -> APPS_SCRIPT_URL.
 ****************************************************************/

// Column order for the Applications tab. Keep in sync with form field names.
var COLUMNS = [
  "submittedAt", "language",
  "fullName", "nickname", "phone", "email", "lineId",
  "mainPlatform",
  "igLink", "igFollowers", "tiktokLink", "tiktokFollowers",
  "ytLink", "ytSubs", "fbLink", "fbFollowers", "avgViews",
  "contentType", "contentTypeOther", "portfolioLink", "portfolioNote",
  "audienceGender", "audienceAge", "audienceLocation",
  "preferredBranch", "area", "availability",
  "compensationType", "rate", "whyCollab",
  "agreeReview", "agreeContact"
];

var TAB = "Applications";

// The Google Sheet that receives submissions:
// https://docs.google.com/spreadsheets/d/1Onj4zVflU_ItRMXvy40_wUyoa7cmmtCe4ipF0tv_UgY/edit
// Bound by ID so the script always writes to THIS sheet, even if deployed
// as a standalone project. (If you paste this script INSIDE the sheet via
// Extensions ▸ Apps Script, it still works.)
var SHEET_ID = "1Onj4zVflU_ItRMXvy40_wUyoa7cmmtCe4ipF0tv_UgY";

/** Opens the target spreadsheet (by ID, with active-sheet fallback). */
function getSpreadsheet() {
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  return SpreadsheetApp.getActiveSpreadsheet();
}

/** Run this ONCE from the editor to create the tab + header row. */
function setup() {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(TAB) || ss.insertSheet(TAB);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS);
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  // Remove the default empty "Sheet1" if present and unused.
  var def = ss.getSheetByName("Sheet1");
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
}

/** Receives POST from the website. */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(TAB);
    if (!sheet) { setup(); sheet = ss.getSheetByName(TAB); }

    var row = COLUMNS.map(function (key) {
      if (key === "submittedAt") {
        return Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss");
      }
      return data[key] !== undefined ? data[key] : "";
    });
    sheet.appendRow(row);

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

/** Simple GET so you can confirm the deployment is live in a browser. */
function doGet() {
  return json({ ok: true, service: "Pasta Ama KOL Application", time: new Date().toISOString() });
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

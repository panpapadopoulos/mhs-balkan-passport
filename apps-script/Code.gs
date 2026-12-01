/**
 * Balkan Passport Challenge — scoring backend (Google Apps Script).
 *
 * Lives inside a PRIVATE Google Sheet owned by a sponsor. The sheet itself is
 * the admin interface: only people the owner shares it with can see answers,
 * photos or scores. Google sign-in is the access control.
 *
 * Every student has their own passport (one phone = one passport). Students
 * join a GROUP by typing the same group name. Each student's answer to each
 * challenge is its own row, so sponsors can score individually.
 *
 * GROUP SCORE (leaderboard) = for each challenge, the BEST awarded points
 * among the group's members, added up (max 90). Change groupScore_() if you
 * prefer an average.
 *
 * The web app URL is public (students' phones call it), so this script:
 *   - accepts only well-formed submissions for the nine official challenges,
 *   - never returns answers, photos or student names to the public,
 *   - publishes only group names + approved points, and only when the
 *     sponsors set LEADERBOARD_VISIBLE to TRUE.
 *
 * Group codes are a mix-up guard, not authentication. See README.
 */

var CHALLENGES = { 1: 'greek', 2: 'greek', 3: 'serbian', 4: 'serbian', 6: 'christmas', 7: 'christmas', 8: 'culture', 9: 'culture', 10: 'culture' };
var MAX_POINTS = 10;
var MAX_ANSWER = 600;
var MAX_PHOTO_BASE64 = 1400000; // ~1 MB JPEG

var SHEETS = { settings: 'Settings', teams: 'Groups', subs: 'Submissions', board: 'Leaderboard' };

var TEAM_HEADERS = ['Group ID', 'Group name', 'Group code', 'Students (first names)', 'Registered at', 'Devices'];
var SUB_HEADERS = [
  'Key', 'Group ID', 'Group', 'Student', 'Challenge', 'Category', 'Answer 1', 'Answer 2', 'Answer 3',
  'Photo', 'Received at', 'Updates', 'Answer hash', 'Status', 'Awarded points', 'Sponsor notes', 'Device',
];
var COL = { key: 1, teamId: 2, group: 3, student: 4, challenge: 5, category: 6, a1: 7, a2: 8, a3: 9, photo: 10, received: 11, updates: 12, hash: 13, status: 14, awarded: 15, notes: 16, device: 17 };

/* ---------------- Setup & sponsor menu ---------------- */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Balkan Passport')
    .addItem('Set up sheets', 'setupSheets')
    .addItem('Refresh leaderboard tab', 'refreshLeaderboardSheet')
    .addSeparator()
    .addItem('Show leaderboard to students', 'showLeaderboard')
    .addItem('Hide leaderboard from students', 'hideLeaderboard')
    .addItem('Open submissions', 'openSubmissions')
    .addItem('Close submissions', 'closeSubmissions')
    .addSeparator()
    .addItem('Export submissions (CSV to Drive)', 'exportCsv')
    .addToUi();
}

function setupSheets() {
  var ss = SpreadsheetApp.getActive();
  var settings = ensureSheet_(ss, SHEETS.settings, ['Setting', 'Value', 'What it does']);
  if (settings.getLastRow() < 2) {
    settings.getRange(2, 1, 4, 3).setValues([
      ['SUBMISSIONS_OPEN', true, 'FALSE stops new answers (students see "submissions closed").'],
      ['LEADERBOARD_VISIBLE', false, 'TRUE shows group names + approved points on the Results tab.'],
      ['REQUIRE_TEAM_CODE', false, 'TRUE: students must enter a group code listed on the Groups tab.'],
      ['PHOTO_FOLDER_ID', '', 'Filled automatically: private Drive folder for group photos.'],
    ]);
  }
  ensureSheet_(ss, SHEETS.teams, TEAM_HEADERS).setFrozenRows(1);
  var subs = ensureSheet_(ss, SHEETS.subs, SUB_HEADERS);
  subs.setFrozenRows(1);
  subs.hideColumns(COL.key);
  subs.hideColumns(COL.hash);
  subs.hideColumns(COL.device);
  var statusRule = SpreadsheetApp.newDataValidation().requireValueInList(['Pending', 'Reviewed', 'Needs re-review'], true).build();
  subs.getRange(2, COL.status, 2000, 1).setDataValidation(statusRule);
  var pointsRule = SpreadsheetApp.newDataValidation().requireNumberBetween(0, MAX_POINTS).setAllowInvalid(false)
    .setHelpText('Award 0–10 points. Partial credit is fine.').build();
  subs.getRange(2, COL.awarded, 2000, 1).setDataValidation(pointsRule);
  subs.getRange(1, COL.awarded, 1, 2).setBackground('#fff2cc');
  ensureSheet_(ss, SHEETS.board, ['Rank', 'Group', 'Approved points', 'Challenges submitted', 'Students']);
  photoFolder_();
  SpreadsheetApp.getUi().alert('Sheets are ready. Next: Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).');
}

/** Typing points marks a row Reviewed. Simple trigger; runs as the editor. */
function onEdit(e) {
  var sh = e.range.getSheet();
  if (sh.getName() !== SHEETS.subs || e.range.getRow() < 2) return;
  if (e.range.getColumn() === COL.awarded && e.range.getNumRows() === 1) {
    var v = e.range.getValue();
    sh.getRange(e.range.getRow(), COL.status).setValue(v === '' ? 'Pending' : 'Reviewed');
  }
}

function showLeaderboard() { setSetting_('LEADERBOARD_VISIBLE', true); }
function hideLeaderboard() { setSetting_('LEADERBOARD_VISIBLE', false); }
function openSubmissions() { setSetting_('SUBMISSIONS_OPEN', true); }
function closeSubmissions() { setSetting_('SUBMISSIONS_OPEN', false); }

function refreshLeaderboardSheet() {
  var rows = leaderboardRows_();
  var sh = ensureSheet_(SpreadsheetApp.getActive(), SHEETS.board, ['Rank', 'Group', 'Approved points', 'Challenges submitted', 'Students']);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
  if (rows.length) {
    sh.getRange(2, 1, rows.length, 5).setValues(rows.map(function (r, i) { return [i + 1, r.name, r.approvedPoints, r.completed, r.students]; }));
  }
}

function exportCsv() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.subs);
  var values = sh.getDataRange().getDisplayValues();
  var csv = values.map(function (row) {
    return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\n');
  var name = 'balkan-passport-submissions-' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd-HHmm') + '.csv';
  var file = DriveApp.createFile(name, csv, MimeType.CSV); // private to you, in My Drive
  SpreadsheetApp.getUi().alert('Saved to your Drive: ' + file.getName());
}

/* ---------------- Web app ---------------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'leaderboard') return json_(leaderboard_());
    if (p.action === 'team') return json_(teamStatus_(p.teamId, p.code, p.deviceId));
    if (p.action === 'status') return json_({ ok: true, submissionsOpen: setting_('SUBMISSIONS_OPEN') !== false, leaderboardVisible: setting_('LEADERBOARD_VISIBLE') === true });
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String((err && err.message) || err) });
  }
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'invalid', message: 'Body must be JSON.' });
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false, error: 'busy' });
  try {
    if (body.action === 'register') return json_(register_(body));
    if (body.action === 'submit') return json_(submit_(body));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Actions ---------------- */

function register_(b) {
  var name = clean_(b.teamName, 32);
  var code = clean_(b.code, 12).toUpperCase();
  var student = firstName_(b.student);
  if (name.length < 2) return { ok: false, error: 'invalid', message: 'Group name too short.' };
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.teams);
  var data = sh.getDataRange().getValues();
  var requireCode = setting_('REQUIRE_TEAM_CODE') === true;

  // 1) A sponsor-assigned code identifies the group.
  if (code) {
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][2]).toUpperCase() === code) {
        var row = i + 1;
        if (!data[i][1]) sh.getRange(row, 2).setValue(name);
        if (!data[i][0]) sh.getRange(row, 1).setValue(slug_(name) + '-' + code.toLowerCase());
        if (!data[i][4]) sh.getRange(row, 5).setValue(new Date());
        addToList_(sh, row, 4, data[i][3], student, ', ');
        addToList_(sh, row, 6, data[i][5], clean_(b.deviceId, 40), ',');
        return { ok: true, teamId: String(sh.getRange(row, 1).getValue()), teamName: String(sh.getRange(row, 2).getValue()) };
      }
    }
    if (requireCode) return { ok: false, error: 'bad_code' };
  } else if (requireCode) {
    return { ok: false, error: 'code_required' };
  }

  // 2) No code: the group name is the identity (same name = same group).
  var teamId = slug_(name);
  for (var j = 1; j < data.length; j++) {
    if (String(data[j][0]) === teamId) {
      addToList_(sh, j + 1, 4, data[j][3], student, ', ');
      addToList_(sh, j + 1, 6, data[j][5], clean_(b.deviceId, 40), ',');
      return { ok: true, teamId: teamId, teamName: String(data[j][1]) };
    }
  }
  sh.appendRow([teamId, name, code, student, new Date(), clean_(b.deviceId, 40)]);
  return { ok: true, teamId: teamId, teamName: name };
}

function submit_(b) {
  if (setting_('SUBMISSIONS_OPEN') === false) return { ok: false, error: 'closed' };
  var n = Number(b.challenge);
  if (!CHALLENGES[n]) return { ok: false, error: 'invalid', message: 'Unknown challenge.' };
  var team = findTeam_(b.teamId);
  if (!team) return { ok: false, error: 'unknown_team' };
  if (team.code && String(team.code).toUpperCase() !== clean_(b.code, 12).toUpperCase()) return { ok: false, error: 'bad_code' };
  var device = clean_(b.deviceId, 40);
  if (!device) return { ok: false, error: 'invalid', message: 'Missing device id.' };

  var answers = b.answers || {};
  var vals = Object.keys(answers).sort().map(function (k) { return clean_(answers[k], MAX_ANSWER); });
  if (n !== 7 && !vals.some(function (v) { return v.length > 0; })) return { ok: false, error: 'invalid' };

  if (n === 7) {
    if (!b.photo || !b.photo.data) return { ok: false, error: 'invalid', message: 'Photo missing.' };
    if (String(b.photo.data).length > MAX_PHOTO_BASE64) return { ok: false, error: 'too_large' };
    if (!/^image\/(jpeg|png|webp)$/.test(b.photo.mime)) return { ok: false, error: 'invalid', message: 'Unsupported image type.' };
  }

  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.subs);
  // One row per passport (device) per challenge.
  var key = team.id + '#' + device + '#' + n;
  var hash = clean_(b.hash, 16);
  var keys = sh.getLastRow() > 1 ? sh.getRange(2, COL.key, sh.getLastRow() - 1, 1).getValues() : [];
  var rowIdx = -1;
  for (var i = 0; i < keys.length; i++) if (keys[i][0] === key) { rowIdx = i + 2; break; }

  // Duplicate prevention: identical resends are no-ops.
  if (rowIdx > 0 && sh.getRange(rowIdx, COL.hash).getValue() === hash) {
    return { ok: true, result: 'duplicate', receivedAt: new Date(sh.getRange(rowIdx, COL.received).getValue()).toISOString() };
  }

  var photoUrl = '';
  if (n === 7) {
    var blob = Utilities.newBlob(Utilities.base64Decode(b.photo.data), b.photo.mime, team.id + '-' + firstName_(b.student) + '-challenge7-' + Date.now() + '.jpg');
    photoUrl = photoFolder_().createFile(blob).getUrl(); // inherits the private folder's sharing
  }

  var now = new Date();
  var a = vals.concat(['', '', '']).slice(0, 3);
  var student = firstName_(b.student);
  if (rowIdx > 0) {
    var prevStatus = sh.getRange(rowIdx, COL.status).getValue();
    sh.getRange(rowIdx, COL.a1, 1, 3).setValues([a]);
    if (photoUrl) sh.getRange(rowIdx, COL.photo).setValue(photoUrl);
    sh.getRange(rowIdx, COL.received).setValue(now);
    sh.getRange(rowIdx, COL.updates).setValue(Number(sh.getRange(rowIdx, COL.updates).getValue() || 0) + 1);
    sh.getRange(rowIdx, COL.hash).setValue(hash);
    sh.getRange(rowIdx, COL.status).setValue(prevStatus === 'Reviewed' ? 'Needs re-review' : 'Pending');
    return { ok: true, result: 'updated', receivedAt: now.toISOString() };
  }
  sh.appendRow([key, team.id, team.name, student, n, CHALLENGES[n], a[0], a[1], a[2], photoUrl, now, 0, hash, 'Pending', '', '', device]);
  return { ok: true, result: 'received', receivedAt: now.toISOString() };
}

/** Review status of ONE passport's own submissions. */
function teamStatus_(teamId, code, deviceId) {
  var team = findTeam_(teamId);
  if (!team) return { ok: false, error: 'unknown_team' };
  if (team.code && String(team.code).toUpperCase() !== String(code || '').toUpperCase()) return { ok: false, error: 'bad_code' };
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.subs);
  var out = {};
  if (sh.getLastRow() > 1 && deviceId) {
    var data = sh.getRange(2, 1, sh.getLastRow() - 1, SUB_HEADERS.length).getValues();
    data.forEach(function (r) {
      if (r[COL.teamId - 1] !== team.id || r[COL.device - 1] !== deviceId) return;
      var pts = r[COL.awarded - 1];
      var status = r[COL.status - 1] === 'Needs re-review' ? 'rereview' : r[COL.status - 1] === 'Reviewed' ? 'reviewed' : 'pending';
      out[r[COL.challenge - 1]] = { awarded: pts === '' ? null : Math.max(0, Math.min(MAX_POINTS, Number(pts))), status: status };
    });
  }
  return { ok: true, review: out };
}

function leaderboard_() {
  if (setting_('LEADERBOARD_VISIBLE') !== true) return { ok: true, visible: false, updatedAt: new Date().toISOString(), teams: [] };
  var rows = leaderboardRows_().map(function (r) { return { name: r.name, approvedPoints: r.approvedPoints, completed: r.completed }; });
  return { ok: true, visible: true, updatedAt: new Date().toISOString(), teams: rows };
}

/**
 * Group names and approved points only. Never answers, student names or photos.
 * Group score = sum over challenges of the best awarded points in the group.
 */
function leaderboardRows_() {
  var teams = SpreadsheetApp.getActive().getSheetByName(SHEETS.teams).getDataRange().getValues().slice(1);
  var subs = SpreadsheetApp.getActive().getSheetByName(SHEETS.subs);
  var data = subs.getLastRow() > 1 ? subs.getRange(2, 1, subs.getLastRow() - 1, SUB_HEADERS.length).getValues() : [];
  var byId = {};
  teams.forEach(function (t) {
    if (t[0]) byId[t[0]] = { name: String(t[1] || t[0]), best: {}, submitted: {}, devices: {} };
  });
  data.forEach(function (r) {
    var t = byId[r[COL.teamId - 1]];
    if (!t) return;
    var n = r[COL.challenge - 1];
    t.submitted[n] = true;
    t.devices[r[COL.device - 1]] = true;
    var pts = r[COL.awarded - 1];
    if (pts !== '' && !isNaN(Number(pts))) {
      var p = Math.max(0, Math.min(MAX_POINTS, Number(pts)));
      t.best[n] = Math.max(t.best[n] || 0, p);
    }
  });
  return Object.keys(byId).map(function (k) {
    var t = byId[k];
    return { name: t.name, approvedPoints: groupScore_(t.best), completed: Object.keys(t.submitted).length, students: Object.keys(t.devices).length };
  }).sort(function (a, b) { return b.approvedPoints - a.approvedPoints || b.completed - a.completed; });
}

function groupScore_(bestByChallenge) {
  return Object.keys(bestByChallenge).reduce(function (s, k) { return s + bestByChallenge[k]; }, 0);
}

/* ---------------- Helpers ---------------- */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max)
    // Stop answers being interpreted as spreadsheet formulas.
    .replace(/^[=+\-@]/, "'$&");
}

function firstName_(v) {
  return clean_(v, 20).split(' ')[0];
}

function slug_(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9Ͱ-ϿЀ-ӿ]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'group';
}

function findTeam_(teamId) {
  if (!teamId) return null;
  var data = SpreadsheetApp.getActive().getSheetByName(SHEETS.teams).getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(teamId)) return { id: String(data[i][0]), name: String(data[i][1]), code: String(data[i][2] || '') };
  }
  return null;
}

function addToList_(sh, row, col, existing, value, sep) {
  if (!value) return;
  var list = String(existing || '').split(sep.trim()).map(function (s) { return s.trim(); }).filter(String);
  if (list.indexOf(value) === -1 && list.length < 40) {
    list.push(value);
    sh.getRange(row, col).setValue(list.join(sep));
  }
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  return sh;
}

function setting_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.settings);
  if (!sh) return null;
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === name) return data[i][1];
  return null;
}

function setSetting_(name, value) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.settings);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === name) return sh.getRange(i + 1, 2).setValue(value);
  sh.appendRow([name, value, '']);
}

function photoFolder_() {
  var id = setting_('PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* recreate below */ }
  }
  var folder = DriveApp.createFolder('Balkan Passport 2026 — group photos (private)');
  setSetting_('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

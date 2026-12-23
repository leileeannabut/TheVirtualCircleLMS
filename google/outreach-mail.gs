/**
 * The Virtual Circle: sends the law firm emails from a SEPARATE Gmail, and tells the site which firms wrote back.
 * Do not put this in the LMS Gmail: if a firm marks an email as spam, trainee emails would suffer.
 *
 * Set up once, signed in to the new outreach Gmail (and only to it):
 *   1. script.google.com > New project. Paste this whole file in place of what is there. Save.
 *   2. Project Settings (the gear) > Script properties > Add script property:
 *        Property: SECRET    Value: a new long random password (at least 16 characters; not the one the LMS Gmail uses).
 *   3. Run "checkSetUp" once and allow everything it asks: to send email, and to look for replies. It emails you a test.
 *   4. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone. Deploy. Copy the URL (it ends in /exec).
 *   5. In Cloudflare (the thevirtualcirclelms Worker > Settings > Variables and Secrets) add, as Secrets:
 *        OUTREACH_SCRIPT_URL     the /exec URL
 *        OUTREACH_SCRIPT_SECRET  the same password as SECRET
 *   6. In the LMS: Growth > Law firms > Send me a test.
 */

var MAX_PER_REQUEST = 20;

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return answer_({ error: 'The request was not JSON.' }); }
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
  if (secret.length < 16) return answer_({ error: 'The script has no SECRET of at least 16 characters (Project Settings > Script properties).' });
  if (!body || typeof body.secret !== 'string' || !same_(body.secret, secret)) return answer_({ error: 'Wrong password (GMAIL_SCRIPT_SECRET must match the script\'s SECRET).' });

  if (Array.isArray(body.check)) return answer_(check_(body.check.slice(0, 40)));

  var messages = Array.isArray(body.messages) ? body.messages.slice(0, MAX_PER_REQUEST) : [];
  var reserve = Math.max(0, Math.floor(Number(body.reserve) || 0));
  var name = String(body.name || 'The Virtual Circle').slice(0, 80);
  var replyTo = String(body.replyTo || '').trim();
  var results = [], full = false;

  for (var i = 0; i < messages.length; i++) {
    var m = messages[i] || {};
    if (full || MailApp.getRemainingDailyQuota() <= reserve) { full = true; results.push({ unsent: true }); continue; }
    var to = String(m.to || '').trim();
    if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(to)) { results.push({ refused: true, error: 'Not an email address' }); continue; }
    var options = { to: to, subject: String(m.subject || '').slice(0, 250), body: String(m.text || ''), name: name };
    if (m.html) options.htmlBody = String(m.html);
    if (replyTo) options.replyTo = replyTo;
    try {
      MailApp.sendEmail(options);
      results.push({ ok: true });
    } catch (err) {
      var msg = String(err && err.message || err);
      if (/too many times|limit|quota/i.test(msg)) { full = true; results.push({ unsent: true }); }
      else if (/invalid email|recipient/i.test(msg)) results.push({ refused: true, error: msg.slice(0, 200) });
      else { full = true; results.push({ unsent: true, error: msg.slice(0, 200) }); }   // (something else is wrong: stop here, the site tries again later)
    }
  }
  return answer_({ results: results });
}

// Opening the /exec URL in a browser shows whether the script may send email. If it may not, the page has an Allow button:
// press it signed in to the Gmail that made this script, tick every box, press Continue, then open the page again.
function doGet() {
  var info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL), url = info.getAuthorizationUrl();
  var needed = String(info.getAuthorizationStatus()) === 'REQUIRED' && url;
  return HtmlService.createHtmlOutput('<div style="font:18px/1.5 Arial,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#0f1b4d">' + (needed
    ? '<h2>One step left: allow this script to send email</h2><p>Use the Gmail that made this script. Tick <b>every</b> box Google shows, then press Continue.</p>'
      + '<p><a target="_blank" style="display:inline-block;background:#5b3fc4;color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold" href="' + url + '">Allow</a></p><p>Then open this page again. It should say Ready.</p>'
    : '<h2>Ready: this script can send email</h2><p>The Virtual Circle site sends its emails from here. You can close this page.</p>') + '</div>').setTitle('The Virtual Circle mail sender');
}

// Run once from the editor: asks for permission to send email, checks SECRET, and emails you a test.
function checkSetUp() {
  GmailApp.search('in:inbox', 0, 1);   // (asks for permission to look for replies)
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
  if (secret.length < 16) throw new Error('Add a script property SECRET of at least 16 characters first (Project Settings > Script properties).');
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);   // asks again when a box was left unticked the first time
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail({ to: me, subject: 'The Virtual Circle mail sender works', body: 'This script can send email. Emails left today: ' + MailApp.getRemainingDailyQuota() + '.', name: 'The Virtual Circle' });
  Logger.log('Test email sent to ' + me + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

// A message from the address, or from anyone else in a thread with it (firms often answer from another person's address).
function wroteBack_(a, me) {
  var threads = GmailApp.search('in:anywhere newer_than:60d {from:"' + a + '" to:"' + a + '"}', 0, 5);
  for (var i = 0; i < threads.length; i++) {
    var ms = threads[i].getMessages();
    for (var j = 0; j < ms.length; j++) if (String(ms[j].getFrom()).toLowerCase().indexOf(me) < 0) return true;
  }
  return false;
}

// Which of these addresses wrote to this mailbox in the last 60 days, and which bounced? Only the addresses are answered, never the mail.
function check_(list) {
  var replied = [], bounced = [], me = Session.getEffectiveUser().getEmail().toLowerCase();
  try {
    for (var i = 0; i < list.length; i++) {
      var a = String(list[i] || '').trim().toLowerCase();
      if (!/^[^\s@,;<>"'(){}]+@[^\s@,;<>"'(){}]+\.[a-z]{2,}$/.test(a)) continue;
      if (GmailApp.search('in:anywhere newer_than:60d from:(mailer-daemon OR postmaster) "' + a + '"', 0, 1).length) bounced.push(a);
      else if (wroteBack_(a, me)) replied.push(a);
    }
  } catch (err) { return { error: 'Replies could not be read: run checkSetUp in the script and allow it (' + String(err && err.message || err).slice(0, 120) + ')' }; }
  return { replied: replied, bounced: bounced };
}

function answer_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// compares two strings in the same time whatever they hold
function same_(a, b) {
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

# AHU Books

A small, private bookkeeping app for one company, run from the owner's iPhone and iPad.

- Plain HTML, CSS and JavaScript. No build step. Hosted on GitHub Pages.
- **No data lives in this repository.** The books stay in the owner's Google Sheet and Drive. The app talks to them through a Google Apps Script web app (`apps-script/ahu-books.gs`) that checks a secret code on every request. The script address and the code are stored only on each device.
- The Apps Script only adds rows and files. It never edits or deletes rows, and never moves or deletes Drive files.
- `Try with sample data` (or Settings > Show sample data) runs the whole app on made-up numbers, with nothing sent anywhere.

Screens: Inbox (confirm receipts and bank notices), Ledger, Owed to you, Monthly close, Tax year (with fixed assets and export).

Tests: `test/frame.html?w=390&h=844` shows the app at iPhone size, `?w=1024&h=768` at iPad size.

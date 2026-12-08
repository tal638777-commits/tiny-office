const { google } = require('googleapis');
const readline = require('readline');
require('dotenv').config();

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'urn:ietf:wg:oauth:2.0:oob'
);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
  prompt: 'consent'
});

console.log('Authorize this app by visiting the URL shown above.');

rl.question('Enter the code from that page here: ', (code) => {
  rl.close();
  oauth2Client.getToken(code, (err, token) => {
    if (err) return console.error('Error retrieving access token');
    oauth2Client.setCredentials(token);
    if (token.refresh_token) {
      console.log('Refresh token obtained. Save it securely in your .env or in-app Settings as GOOGLE_REFRESH_TOKEN.');
    } else {
      console.log('No refresh token returned. Try again with prompt=consent.');
    }
  });
});

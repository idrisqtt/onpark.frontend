#!/usr/bin/env node
/**
 * Set Telegram bot menu button to open the Web App.
 * Usage: BOT_TOKEN=your_token WEB_APP_URL=https://onpark.me node scripts/set-telegram-menu-button.js
 */
const BOT_TOKEN = process.env.BOT_TOKEN;
const WEB_APP_URL = process.env.WEB_APP_URL || "https://onpark.me";

if (!BOT_TOKEN) {
  console.error("Set BOT_TOKEN environment variable.");
  process.exit(1);
}

const url = `https://api.telegram.org/bot${BOT_TOKEN}/setChatMenuButton`;
const body = JSON.stringify({
  menu_button: {
    type: "web_app",
    text: "Open App",
    web_app: { url: WEB_APP_URL },
  },
});

fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body,
})
  .then((r) => r.json())
  .then((data) => {
    if (data.ok) {
      console.log("Menu button set. Open the bot in Telegram and tap the menu button to launch the app.");
    } else {
      console.error("Error:", data.description || data);
      process.exit(1);
    }
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

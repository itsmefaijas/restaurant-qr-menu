# Restaurant QR Menu

A free QR code menu maker for restaurants and cafés. The owner types the menu, prints the QR code and puts it on the tables. Customers scan it, browse the menu in English or Arabic, and can send their order to the restaurant's WhatsApp.

There's no sign-up, no server and no monthly fee. The whole menu is packed into the QR code's link, so the page works on any free static host such as GitHub Pages.

| Builder | Customer menu | Arabic, dark mode | Order |
| --- | --- | --- | --- |
| ![Builder](docs/screens/builder.png) | ![Menu](docs/screens/menu-phone.png) | ![Arabic menu](docs/screens/menu-arabic-dark.png) | ![Order sheet](docs/screens/order-arabic-dark.png) |

## What it does

**For the owner**
- Three starter menus (karak café, Kerala restaurant, grill and shawarma) to edit, or start from empty.
- Categories and items with an English and Arabic name, price, description, labels (vegetarian, spicy, new, popular) and a sold-out switch. Items and categories can be moved up and down.
- Prices in OMR, AED, SAR, BHD, QAR, KWD, INR or USD, worked out in whole baisa, fils or cents, so totals never pick up rounding errors.
- Live phone preview next to the form on larger screens.
- QR code as a PNG download or a printable A6 table card, plus the plain link to share on social media.
- Saves automatically in the browser, with backup download and load.
- Delete buttons and "Start over" need a press-and-hold, so nothing is lost by a stray tap.

**For the customer**
- Category tabs that follow the page as you scroll, and a search box.
- English and Arabic, with right-to-left layout for Arabic. The page picks the phone's language first.
- With a WhatsApp number set: add items, see the total, add a table number and a note, then send the order on WhatsApp. WhatsApp opens with the order typed in, and the customer presses send.
- Without a WhatsApp number it's a view-only menu.
- Light and dark mode follow the phone setting. Animations turn off when the phone asks for reduced motion.

## How the link works

The menu is turned into JSON, compressed with the browser's built-in `CompressionStream`, and put after `#m=` in the link. Everything after `#` stays on the phone and is never sent to the web server. When the owner changes the menu, they make a new QR code and print it again.

A QR code holds about 2,300 characters. A typical menu of 20 to 30 items with short descriptions is well inside that. The builder warns when a menu is getting long, and stops with a clear message if it won't fit.

## Run locally

The page uses JavaScript modules, so serve the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Tests

```bash
npm test
```

This needs Node.js 20 or later. The tests cover price parsing, money formatting, cleaning untrusted menu data, validation messages, order totals and the WhatsApp message, and the link round trip for all three starter menus (English and Arabic).

## Publish on GitHub Pages

In the repository settings, open **Pages**, choose **Deploy from a branch**, and pick `main` and `/ (root)`. All paths are relative. Make the QR codes from the published address, not from `localhost`, because the link points to wherever the builder is open.

## Security and privacy

- Menu text from a link or a backup file is cleaned before use: unknown fields are dropped, lengths and item counts are capped, and prices must be plain numbers. Text is always placed with `textContent`, never as HTML.
- No analytics, no cookies, and no data is sent anywhere. Fonts load from Google Fonts. The only outside link the customer can open is WhatsApp, and only when they press the button.
- The owner's menu is kept in this browser's `localStorage`. Use the backup file to move it to another device.

## Files

- `index.html`: page structure for the builder and the customer menu
- `css/styles.css`: Bold Gradient theme, light and dark
- `js/model.js`: menu data, validation, money and order maths
- `js/codec.js`: packs the menu into the link and back
- `js/viewer.js`: customer menu
- `js/editor.js`: owner's builder, QR code, print and backup
- `js/ui.js`: shared helpers and the micro-interactions (gliding tab pill, hold to confirm, button to progress, skeleton handoff)
- `vendor/qrcode.mjs`: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT license, see `vendor/LICENSE-qrcode-generator.txt`

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

## Author and license

Built by [Faijas Thacharakkal](https://itsmefaijas.com/) · Co-founder at [AutoTechServe](https://autotechserve.com/). MIT licensed.

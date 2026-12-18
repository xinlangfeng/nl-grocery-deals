# Marktmand

[Browse Dutch in-store offers](https://xinlangfeng.github.io/nl-grocery-deals/) in Chinese, Dutch or English. Switch weeks to see published previews and continuing promotions. Nettorama is supplementary by default.

GitHub Pages serves the static files in `docs/` on main. To preview locally, run `python3 -m http.server --directory docs`. Before publishing, run `python3 validate.py` and `node --check docs/app.js` and test both weeks in a browser. Data updates are prepared separately on Mondays and Wednesdays.

## Data

- In docs/data.json, weeks contains two consecutive Monday dates for the Netherlands. updated records the verification date. preview describes coverage of the second week. Each translation array is ordered Chinese, Dutch, English.
- Rows are keyed by offer ID. Each row has inclusive start and end dates, a supermarket URL, a filename under docs/img, translated name and terms, and pack, old, unit and price. Prices are strings in euros with decimal points. Use a translation array for any non-neutral pack, old or unit text.
- Shop IDs 0–5 stand for Jumbo, Lidl, ALDI, AH, Amazing Oriental and Nettorama. Category IDs 0–5 cover plain chilled milk, plain chilled yoghurt, bread, fresh meat, vegetables and fruit. Card IDs 0–3 mean none, Jumbo Extra’s, Lidl Plus and AH Bonuskaart.
- In groups, kind 0 indicates comparable offers, 1 indicates alternatives and 2 disables ranking. Use kg, L, pc or loaf as the common unit. An item has the form [offer ID, quantity, optional total price, optional translated name, optional pack]. Quantity is the amount purchased for the entire offer. Use zero with an explicit unit price for variable weights and null for an unranked item. Check that the validity periods intersect.
- Give new images unique filenames. Check dates, terms, image and link targets against the source before publishing. Retailers retain rights to their product materials.

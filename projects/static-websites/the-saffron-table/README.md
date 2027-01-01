# The Saffron Table

A fictional Indian restaurant demonstration for the YASH SINGH TECH portfolio. All menu prices, offers, chef details and guest reviews are invented for this demonstration.

## Run locally

Serve the portfolio root with `python -m http.server 8000` and visit `http://localhost:8000/projects/static-websites/the-saffron-table/`. The site also works on GitHub Pages without a build step.

For automated browser checks, open `tests/browser.html` within the project and select **Run checks**. The checks cover four viewport widths, image loading, internal links, menu filters, gallery, reservation validation and the generated WhatsApp URL.

## Edit

- `index.html` contains page sections and metadata.
- `styles.css` contains responsive styles and locally hosted font declarations.
- `app.js` contains menu data, filters, gallery and enquiry behavior. Set `restaurantConfig.whatsappNumber` to an authorized number with country code and digits only. The empty default opens the WhatsApp recipient chooser.
- `assets/` contains optimized photographs, fonts and the original SVG mark.

Reservations prepare a WhatsApp message. No booking is stored or confirmed. The location link points to the Hazratganj area, and social links share the page. Replace demonstration contact information only with permission.

## Asset credits

Photographs are from Unsplash, used under the [Unsplash License](https://unsplash.com/license). Source image IDs are listed below. Images were resized and converted to WebP.

| Asset | Unsplash image ID |
| --- | --- |
| masala | 1585937421612-70a008356fbe |
| hero | 1567188040759-fb8a883dc6d8 |
| samosa | 1601050690597-df0568f70950 |
| tandoor | 1603894584373-5ac82b2ae398 |
| rice | 1589302168068-964664d93dc0 |
| table | 1552566626-52f8b828add9 |
| interior | 1517248135467-4c7edcad34c4 |
| feast | 1606491956689-2ea866880c84 |
| dessert | 1488477181946-6428a0291777 |

Source URL format is `https://images.unsplash.com/photo-IMAGE_ID`. Playfair Display and DM Sans are distributed under the SIL Open Font License. Their license files are included in `assets/`.

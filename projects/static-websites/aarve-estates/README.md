# AARVÉ Estates

A fictional luxury real estate discovery website for the YASH SINGH TECH portfolio. Listings, prices, descriptions and reviews are demonstration data. Architectural photographs are illustrative and do not represent available properties.

## Run locally

From the portfolio root run `python -m http.server 8000`, then open `http://localhost:8000/projects/static-websites/aarve-estates/`. No build step or backend is required.

## Project structure

- `index.html` contains the page structure and metadata.
- `styles.css` contains responsive styles and local font declarations.
- `app.js` contains fictional listings, filtering, detail and gallery views, and enquiry handling.
- `assets/` contains optimized photos, fonts, licenses and the original SVG mark.
- `tests/browser.html` runs browser checks at four viewport widths.

Set `config.whatsappNumber` in `app.js` to an authorized international number using digits only. The empty default opens the WhatsApp recipient chooser. The form prepares an enquiry and does not store or send data automatically. Rental prices and budget comparisons use monthly amounts.

## Asset credits

Photos are from [Unsplash](https://unsplash.com/license) under the Unsplash License. Image IDs below can be appended to `https://images.unsplash.com/photo-` to locate the source images.

| Asset | Image ID |
| --- | --- |
| house | 1600585154340-be6161a56a0c |
| home | 1600607688969-a5bfcd646154 |
| villa | 1600596542815-ffad4c1539a9 |
| pool | 1613490493576-7fde63acd811 |
| interior | 1600607687939-ce8a6c25118c |
| living | 1600210492486-724fe5c67fb0 |
| building | 1600607687644-c7171b42498f |
| kitchen | 1600566753086-00f18fb6b3ea |
| room | 1600607687920-4e2a09cf159d |
| modern | 1600585154526-990dced4db0d |
| office | 1497366754035-f200968a6e72 |
| land | 1500382017468-9049fed747ef |

DM Serif Display and DM Sans are distributed under the SIL Open Font License. License files are included in `assets/`.

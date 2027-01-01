# EDUVERSE Academy

A fictional coaching institute demonstration for the YASH SINGH TECH portfolio. Courses, batches, qualifications, achievements and reviews are illustrative. Portraits are representative photographs and do not identify real faculty.

## Run locally

From the portfolio root run `python -m http.server 8000`, then open `http://localhost:8000/projects/static-websites/eduverse-academy/`. No build step, backend or paid service is required.

## Structure

- `index.html` and `styles.css` contain the responsive page and styles.
- `app.js` contains course discovery, batch filtering, dialogs, resources and enquiry validation.
- `config.js` contains the WhatsApp recipient and demonstration contact information.
- `assets/` contains locally hosted photographs, fonts and the original SVG mark.
- `resources/` contains three original downloadable PDFs and their standard-library Python generator. Run `python resources/generate.py` from the project directory to regenerate them.
- `tests/browser.html` runs interactive browser checks at 320, 375, 768, 1024 and 1440 pixels.

Set `whatsappNumber` in `config.js` to an authorized recipient in country-code-plus-digits format without a plus sign. The placeholder opens WhatsApp's recipient chooser. Enquiries are prepared locally and require the visitor to choose whether to send them. No registration or message is stored by the site. Replace the example email and location only with authorized contact information.

## Asset credits

Photographs are from [Unsplash](https://unsplash.com/license) under the Unsplash License. Source image IDs can be appended to `https://images.unsplash.com/photo-`.

| Asset | Image ID |
| --- | --- |
| hero | 1522202176988-66273c2fd55f |
| classroom | 1524178232363-1fb2b075b655 |
| learning | 1509062522246-3755977927d7 |
| study | 1516321318423-f06f85e504b3 |
| lab | 1532094349884-543bc11b234d |
| math | 1509228468518-180dd4864904 |
| coding | 1498050108023-c5249f4df085 |
| group | 1543269865-cbf427effbad |
| faculty-1 | 1534528741775-53994a69daeb |
| faculty-2 | 1500648767791-00dcc994a43e |
| faculty-3 | 1531123897727-8f129e1688ce |

Plus Jakarta Sans and Inter are distributed under the SIL Open Font License. License files are included in `assets/`.

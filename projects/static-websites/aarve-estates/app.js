// Add an authorized WhatsApp number in international digits to preselect a recipient.
const config = { whatsappNumber: "" };
const properties = [
  { id: 1, name: "Gomti River House", location: "Gomti Nagar", type: "Independent Houses", purpose: "Buy", price: 18500000, beds: 4, baths: 4, area: 4200, photos: ["house", "home", "interior"], amenities: ["Private garden", "Covered parking", "Home office"], description: "A contemporary family residence with open living spaces, generous glazing and a landscaped garden." },
  { id: 2, name: "Golfside Courtyard Villa", location: "Sushant Golf City", type: "Villas", purpose: "Buy", price: 32000000, beds: 5, baths: 5, area: 6100, photos: ["villa", "pool", "living"], amenities: ["Private pool", "Terrace", "Covered parking"], description: "A light-filled villa concept with a poolside terrace and spacious rooms for gathering." },
  { id: 3, name: "Hazratganj Atelier Residence", location: "Hazratganj", type: "Luxury Apartments", purpose: "Rent", price: 68000, beds: 3, baths: 3, area: 2250, photos: ["interior", "living", "building"], amenities: ["Furnished interiors", "Lift access", "Reserved parking"], description: "An elegant apartment concept with an open-plan lounge, warm finishes and a quiet primary suite." },
  { id: 4, name: "Indira Garden Residence", location: "Indira Nagar", type: "Independent Houses", purpose: "Buy", price: 12400000, beds: 3, baths: 3, area: 2900, photos: ["kitchen", "room", "building"], amenities: ["Family lounge", "Private terrace", "Parking"], description: "A practical family home concept with generous shared rooms and a bright kitchen." },
  { id: 5, name: "Aliganj Parkside Suite", location: "Aliganj", type: "Luxury Apartments", purpose: "Rent", price: 42000, beds: 2, baths: 2, area: 1550, photos: ["living", "building", "room"], amenities: ["Furnished interiors", "Balcony", "Lift access"], description: "A compact, softly finished apartment concept with flexible living and dining areas." },
  { id: 6, name: "Shaheed Path Business House", location: "Shaheed Path", type: "Commercial Properties", purpose: "Buy", price: 24600000, beds: 0, baths: 3, area: 3700, photos: ["modern", "office", "room"], amenities: ["Open workspace", "Meeting rooms", "Parking"], description: "A modern commercial space concept with flexible work areas and a distinct architectural frontage." },
  { id: 7, name: "Gomti Workspace Studio", location: "Gomti Nagar", type: "Commercial Properties", purpose: "Rent", price: 85000, beds: 0, baths: 2, area: 2100, photos: ["office", "modern", "interior"], amenities: ["Meeting room", "Reception", "Lift access"], description: "A flexible office concept with a reception area and glazed meeting rooms." },
  { id: 8, name: "Golf Garden Villa", location: "Sushant Golf City", type: "Villas", purpose: "Buy", price: 27500000, beds: 4, baths: 4, area: 5200, photos: ["pool", "villa", "room"], amenities: ["Pool terrace", "Landscaped garden", "Parking"], description: "A contemporary villa concept centred on a sunlit pool and generous outdoor spaces." },
  { id: 9, name: "Shaheed Path Green Plot", location: "Shaheed Path", type: "Plots", purpose: "Buy", price: 7200000, beds: 0, baths: 0, area: 2400, photos: ["land"], amenities: ["Open land", "Road access"], description: "An illustrative open plot concept for comparing land area and location preferences." }
];
const categoryImages = {
  "Luxury Apartments": "interior",
  "Independent Houses": "house",
  "Villas": "villa",
  "Commercial Properties": "office",
  "Plots": "land"
};
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const money = value => "₹" + value.toLocaleString("en-IN");
const priceLabel = p => money(p.price) + (p.purpose === "Rent" ? " / month" : "");
const search = document.querySelector("#property-search");
const grid = document.querySelector("#property-grid");
const status = document.querySelector("#results-status");
const reset = document.querySelector("#reset-search");
const more = document.querySelector("#more-properties");
let filters = { location: "", type: "", purpose: "", min: "", max: "" };
let expanded = false;
const locations = ["Gomti Nagar", "Hazratganj", "Indira Nagar", "Sushant Golf City", "Aliganj", "Shaheed Path"];
const budgets = [15000, 25000, 40000, 60000, 100000, 2500000, 5000000, 7500000, 10000000, 15000000, 20000000, 30000000, 50000000];
locations.forEach(value => search.elements.location.add(new Option(value, value)));
Object.keys(categoryImages).forEach(value => search.elements.type.add(new Option(value, value)));
for (const value of budgets) {
  const label = value >= 10000000 ? `₹${value / 10000000} crore` : value >= 100000 ? `₹${value / 100000} lakh` : money(value);
  for (const key of ["min", "max"]) search.elements[key].add(new Option(label, value));
}
function specs(p) {
  return `<div class="specs">
    ${p.beds ? `<span>${icon("bed")} ${p.beds} beds</span>` : ""}
    ${p.baths ? `<span>${icon("bath")} ${p.baths} baths</span>` : ""}
    <span>${icon("area")} ${p.area.toLocaleString("en-IN")} sq ft</span></div>`;
}
function card(p) {
  return `<article class="property-card">
    <div class="card-photo"><img src="assets/${p.photos[0]}.webp" alt="Illustrative architecture for ${p.name}" loading="lazy">
      <span class="badge">Featured</span><span class="badge purpose">For ${p.purpose}</span></div>
    <div class="card-body"><p class="location">${icon("pin")} ${p.location} · ${p.type}</p>
      <h3>${p.name}</h3><p class="price">${priceLabel(p)}</p>${specs(p)}
      <button type="button" class="detail-button" data-details="${p.id}">View Details ${icon("arrow")}</button>
    </div></article>`;
}
function hasFilters() { return Object.values(filters).some(Boolean); }
function render() {
  const matches = properties.filter(p =>
    (!filters.location || p.location === filters.location) &&
    (!filters.type || p.type === filters.type) &&
    (!filters.purpose || p.purpose === filters.purpose) &&
    (!filters.min || p.price >= Number(filters.min)) &&
    (!filters.max || p.price <= Number(filters.max)));
  const showAll = expanded || hasFilters();
  grid.innerHTML = matches.length ? (showAll ? matches : matches.slice(0, 3)).map(card).join("") :
    '<p>No demonstration properties match these filters. Try a different location or budget.</p>';
  status.textContent = hasFilters() ? `${matches.length} matching demonstration ${matches.length === 1 ? "property" : "properties"}. Rent prices are monthly.` : "";
  more.hidden = showAll || matches.length <= 3;
  reset.hidden = !hasFilters();
  document.querySelectorAll("[data-purpose]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.purpose === filters.purpose)));
}
function syncForm() {
  for (const key of Object.keys(filters)) search.elements[key].value = filters[key];
}
function clearFilters() {
  filters = { location: "", type: "", purpose: "", min: "", max: "" };
  expanded = false;
  syncForm();
  document.querySelector("#search-error").textContent = "";
  render();
}
search.addEventListener("submit", e => {
  e.preventDefault();
  const values = Object.fromEntries(new FormData(search));
  const error = document.querySelector("#search-error");
  if (values.min && values.max && Number(values.min) > Number(values.max)) {
    error.textContent = "Maximum budget must be at least the minimum budget.";
    return;
  }
  error.textContent = "";
  filters = values;
  expanded = true;
  render();
  document.querySelector("#properties").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#purpose-filter").addEventListener("click", e => {
  const button = e.target.closest("[data-purpose]");
  if (!button) return;
  filters.purpose = button.dataset.purpose;
  expanded = true;
  syncForm();
  render();
});
more.addEventListener("click", () => { expanded = true; render(); });
reset.addEventListener("click", clearFilters);
document.querySelector("#category-grid").innerHTML = Object.entries(categoryImages).map(([type, image]) =>
  `<button type="button" class="category" data-type="${type}"><img src="assets/${image}.webp" alt="" loading="lazy"><span>${type}</span></button>`).join("");
document.querySelector("#category-grid").addEventListener("click", e => {
  const button = e.target.closest("[data-type]");
  if (!button) return;
  clearFilters();
  filters.type = button.dataset.type;
  syncForm();
  expanded = true;
  render();
  document.querySelector("#properties").scrollIntoView({ behavior: "smooth" });
});

const detailDialog = document.querySelector("#details");
const photoDialog = document.querySelector("#lightbox");
let activePhotos = [];
let photoIndex = 0;
function openDetails(id) {
  const p = properties.find(item => item.id === id);
  if (!p) return;
  activePhotos = p.photos;
  const photos = p.photos.map((file, i) => `<button type="button" data-photo="${i}" aria-label="View photo ${i + 1}"><img src="assets/${file}.webp" alt="Illustrative property view ${i + 1}"></button>`).join("");
  document.querySelector("#detail-content").innerHTML = `
    <div class="detail-photos">${photos}</div>
    <div class="detail-body"><p class="location">${icon("pin")} ${p.location} · ${p.type} · For ${p.purpose}</p>
      <h2>${p.name}</h2><p class="price">${priceLabel(p)}</p>${specs(p)}
      <p>${p.description}</p><h3>Features & amenities</h3>
      <ul class="amenities">${p.amenities.map(a => `<li>${a}</li>`).join("")}</ul>
      <p>Fictional listing. Photographs are illustrative.</p>
      <button type="button" class="button green" data-enquire="${p.id}">Enquire about this property ↗</button>
    </div>`;
  detailDialog.showModal();
}
grid.addEventListener("click", e => {
  const button = e.target.closest("[data-details]");
  if (button) openDetails(Number(button.dataset.details));
});
function showPhoto(index) {
  photoIndex = (index + activePhotos.length) % activePhotos.length;
  const image = document.querySelector("#lightbox-image");
  image.src = `assets/${activePhotos[photoIndex]}.webp`;
  image.alt = `Illustrative property view ${photoIndex + 1}`;
  document.querySelector("#photo-count").textContent = `${photoIndex + 1} / ${activePhotos.length}`;
}
const contactForm = document.querySelector("#contact-form");
function prepareInterest(interest, message) {
  contactForm.elements.interest.value = interest;
  contactForm.elements.message.value = message;
}
document.querySelector("#detail-content").addEventListener("click", e => {
  const photo = e.target.closest("[data-photo]");
  if (photo) { showPhoto(Number(photo.dataset.photo)); photoDialog.showModal(); return; }
  const enquiry = e.target.closest("[data-enquire]");
  if (enquiry) {
    const p = properties.find(item => item.id === Number(enquiry.dataset.enquire));
    prepareInterest(p.purpose === "Rent" ? "Rental assistance" : "Buying assistance", `I would like to enquire about the demo listing ${p.name} in ${p.location}.`);
    detailDialog.close();
    location.hash = "contact";
  }
});
document.querySelector("#photo-prev").addEventListener("click", () => showPhoto(photoIndex - 1));
document.querySelector("#photo-next").addEventListener("click", () => showPhoto(photoIndex + 1));
photoDialog.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") showPhoto(photoIndex - 1);
  if (e.key === "ArrowRight") showPhoto(photoIndex + 1);
});
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => document.getElementById(b.dataset.close).close()));
[detailDialog, photoDialog].forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
document.querySelectorAll("[data-service]").forEach(a => a.addEventListener("click", () => prepareInterest(a.dataset.service, "")));
contactForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!contactForm.reportValidity()) return;
  const data = new FormData(contactForm);
  const message = `Hello AARVÉ Estates, I would like to enquire.\nName: ${data.get("name")}\nEmail: ${data.get("email")}\nPhone: ${data.get("phone")}\nInterest: ${data.get("interest")}\nMessage: ${data.get("message")}`;
  const url = `https://wa.me/${config.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
  const notice = document.querySelector("#contact-status");
  notice.replaceChildren("Enquiry prepared. Choose a recipient in WhatsApp if none is configured. ");
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Open WhatsApp ↗";
  link.className = "text-link";
  notice.append(link);
  window.open(url, "_blank", "noopener,noreferrer");
});

const slides = [
  ["house", "Contemporary villa illuminated at dusk"],
  ["villa", "Modern white villa beside a pool"],
  ["pool", "Contemporary home and reflecting pool"]
];
let slide = 0;
function changeSlide(delta) {
  slide = (slide + delta + slides.length) % slides.length;
  const image = document.querySelector("#hero-image");
  image.src = `assets/${slides[slide][0]}.webp`;
  image.alt = slides[slide][1];
  document.querySelector("#slide-count").textContent = `0${slide + 1} / 0${slides.length}`;
}
document.querySelector("#slide-prev").addEventListener("click", () => changeSlide(-1));
document.querySelector("#slide-next").addEventListener("click", () => changeSlide(1));
const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#nav");
function closeNav() { toggle.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); }
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
});
nav.addEventListener("click", e => { if (e.target.closest("a")) closeNav(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { closeNav(); toggle.focus(); } });
matchMedia("(min-width: 901px)").addEventListener("change", closeNav);
const backTop = document.querySelector(".back-top");
window.addEventListener("scroll", () => { backTop.hidden = window.scrollY < 650; }, { passive: true });
const pageUrl = location.href.split("#")[0];
document.querySelector("#share-whatsapp").href = `https://wa.me/?text=${encodeURIComponent("Explore AARVÉ Estates: " + pageUrl)}`;
document.querySelector("#share-linkedin").href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`;
render();

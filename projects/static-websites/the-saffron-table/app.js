// Set this to a WhatsApp number in international digits, including the country code.
// An empty value opens WhatsApp's recipient chooser for the fictional demo.
const restaurantConfig = { whatsappNumber: "" };

const dishes = [
  { name: "Paneer Tikka", price: 340, type: "Vegetarian", image: "hero", description: "Charred paneer, peppers and fragrant spices." },
  { name: "Awadhi Samosa", price: 180, type: "Vegetarian", image: "samosa", description: "Crisp pastry with spiced potato and chutney." },
  { name: "Butter Chicken", price: 490, type: "Non-vegetarian", image: "tandoor", description: "Tender chicken in a rich tomato and butter gravy." },
  { name: "Chicken Biryani", price: 460, type: "Non-vegetarian", image: "rice", description: "Layered basmati rice, chicken and aromatic saffron." }
];

const menu = {
  Starters: [
    ["Paneer Tikka", 340, "Charcoal-roasted paneer and peppers", true],
    ["Awadhi Samosa", 180, "Spiced potato pastry with chutneys", true],
    ["Chicken Tikka", 390, "Yoghurt-marinated chicken from the tandoor", false]
  ],
  "Main Course": [
    ["Butter Chicken", 490, "Tomato, butter and warming spices", false],
    ["Dal Makhani", 320, "Slow-cooked black lentils and cream", true],
    ["Kadai Paneer", 370, "Paneer, peppers and roasted spices", true]
  ],
  "Indian Breads": [
    ["Butter Naan", 90, "Soft tandoor bread brushed with butter", true],
    ["Garlic Naan", 110, "Naan with garlic and coriander", true],
    ["Tandoori Roti", 65, "Whole-wheat flatbread", true]
  ],
  "Rice & Biryani": [
    ["Chicken Biryani", 460, "Saffron-scented basmati and chicken", false],
    ["Vegetable Pulao", 280, "Basmati with seasonal vegetables", true],
    ["Steamed Basmati", 180, "Fragrant long-grain rice", true]
  ],
  Desserts: [
    ["Gulab Jamun", 170, "Milk dumplings in cardamom syrup", true],
    ["Kesar Kulfi", 210, "Frozen milk dessert with saffron", true],
    ["Seasonal Fruit Cream", 190, "Fresh fruit and lightly whipped cream", true]
  ],
  Beverages: [
    ["Mango Lassi", 180, "Chilled mango and yoghurt", true],
    ["Masala Chai", 90, "Black tea simmered with milk and spices", true],
    ["Nimbu Pani", 110, "Fresh lemon and mint", true]
  ]
};

const gallery = [
  ["masala", "A spread of Indian curries"],
  ["table", "A warmly lit dining room"],
  ["hero", "Charred paneer and vegetables"],
  ["rice", "Fragrant biryani with herbs"],
  ["samosa", "Samosas served with green chutney"],
  ["interior", "An intimate dining space"],
  ["feast", "A generous Indian meal"],
  ["dessert", "Fruit and cream desserts"]
];

const dishGrid = document.querySelector("#dish-grid");
function renderDishes(filter = "All") {
  dishGrid.innerHTML = dishes.filter(d => filter === "All" || d.type === filter).map(d => `
    <article class="dish-card">
      <img src="assets/${d.image}.webp" alt="${d.name}" loading="lazy">
      <div class="dish-body">
        <div class="dish-title"><h3>${d.name}</h3><span class="price">₹${d.price}</span></div>
        <p>${d.description}</p>
        <span class="diet ${d.type === "Non-vegetarian" ? "nonveg" : ""}"><i class="diet-mark" aria-hidden="true"></i>${d.type}</span>
      </div>
    </article>`).join("");
}
renderDishes();
document.querySelectorAll("#dish-filter button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#dish-filter button").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    renderDishes(button.dataset.filter);
  });
});

const tabs = document.querySelector("#menu-tabs");
const panel = document.querySelector("#menu-panel");
const categories = Object.keys(menu);
tabs.innerHTML = categories.map((name, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="menu-panel" data-index="${i}">${name}</button>`).join("");
function selectTab(index, focus = false) {
  const buttons = [...tabs.querySelectorAll("button")];
  buttons.forEach((b, i) => {
    b.setAttribute("aria-selected", String(i === index));
    b.tabIndex = i === index ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", `tab-${index}`);
  panel.innerHTML = `<div class="menu-list">${menu[categories[index]].map(([name, price, description, veg]) => `
    <article class="menu-item"><div><h3>${name}</h3><p>${description}</p>
    <span class="diet ${veg ? "" : "nonveg"}"><i class="diet-mark" aria-hidden="true"></i>${veg ? "Vegetarian" : "Non-vegetarian"}</span></div>
    <span class="price">₹${price}</span></article>`).join("")}</div>`;
  if (focus) buttons[index].focus();
}
tabs.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (button) selectTab(Number(button.dataset.index));
});
tabs.addEventListener("keydown", e => {
  const current = Number(e.target.dataset.index);
  const next = { ArrowRight: (current + 1) % categories.length, ArrowLeft: (current + categories.length - 1) % categories.length, Home: 0, End: categories.length - 1 }[e.key];
  if (next !== undefined) { e.preventDefault(); selectTab(next, true); }
});
selectTab(0);

const galleryGrid = document.querySelector("#gallery-grid");
const lightbox = document.querySelector("#lightbox");
let activeImage = 0;
galleryGrid.innerHTML = gallery.map(([file, caption], i) => `<button type="button" data-image="${i}" aria-label="View ${caption}"><img src="assets/${file}.webp" alt="${caption}" loading="lazy"></button>`).join("");
function showImage(index) {
  activeImage = (index + gallery.length) % gallery.length;
  const [file, caption] = gallery[activeImage];
  const image = document.querySelector("#lightbox-image");
  image.src = `assets/${file}.webp`;
  image.alt = caption;
  document.querySelector("#lightbox-caption").textContent = `${caption} · ${activeImage + 1} / ${gallery.length}`;
}
galleryGrid.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  showImage(Number(button.dataset.image));
  lightbox.showModal();
});
document.querySelector("#close-lightbox").addEventListener("click", () => lightbox.close());
document.querySelector("#prev-image").addEventListener("click", () => showImage(activeImage - 1));
document.querySelector("#next-image").addEventListener("click", () => showImage(activeImage + 1));
lightbox.addEventListener("click", e => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") showImage(activeImage - 1);
  if (e.key === "ArrowRight") showImage(activeImage + 1);
});

const toggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
function closeNavigation() {
  toggle.setAttribute("aria-expanded", "false");
  navigation.classList.remove("open");
}
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  toggle.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("open", open);
});
navigation.addEventListener("click", e => { if (e.target.closest("a")) closeNavigation(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { closeNavigation(); toggle.focus(); }
});
window.matchMedia("(min-width: 901px)").addEventListener("change", closeNavigation);

const reservation = document.querySelector("#reservation");
const date = reservation.elements.date;
const today = new Date();
date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
reservation.addEventListener("submit", e => {
  e.preventDefault();
  if (!reservation.reportValidity()) return;
  const data = new FormData(reservation);
  const message = `Hello, I would like to enquire about a table at The Saffron Table.\nName: ${data.get("name")}\nPhone: ${data.get("phone")}\nDate: ${data.get("date")}\nTime: ${data.get("time")}\nGuests: ${data.get("guests")}`;
  const number = restaurantConfig.whatsappNumber.replace(/\D/g, "");
  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  document.querySelector("#form-status").textContent = "Your enquiry is ready in WhatsApp. Choose a recipient if none is configured. No booking has been made.";
});
document.querySelector("#share").href = `https://wa.me/?text=${encodeURIComponent("Explore The Saffron Table: " + location.href.split("#")[0])}`;
document.querySelector("#social-share").href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href.split("#")[0])}`;
const backTop = document.querySelector(".back-top");
window.addEventListener("scroll", () => { backTop.hidden = window.scrollY < 650; }, { passive: true });

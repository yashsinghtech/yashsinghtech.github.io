const courses = [
  { id:"foundation", name:"Class 9 & 10 Foundation", category:"Foundation", level:"Class 9–10", weeks:16, art:"book", color:["#e6dcff","#6446d8"], description:"Build core mathematics and science concepts through guided practice." },
  { id:"science", name:"Class 11 & 12 Science", category:"Foundation", level:"Class 11–12", weeks:24, art:"atom", color:["#d6f4ed","#087a70"], description:"Explore physics, chemistry and biology with structured revision." },
  { id:"jee", name:"JEE Foundation", category:"Entrance", level:"Class 9–10", weeks:16, art:"graph", color:["#ffe9c5","#945500"], description:"Develop problem-solving habits for future engineering entrance study." },
  { id:"neet", name:"NEET Foundation", category:"Entrance", level:"Class 11–12", weeks:24, art:"cell", color:["#ffe0ed","#a33866"], description:"Strengthen biology and chemistry concepts with topic-based practice." },
  { id:"competitive", name:"Competitive Exam Preparation", category:"Competitive", level:"Graduates", weeks:12, art:"target", color:["#e0e8ff","#3458b2"], description:"Practise quantitative reasoning, language and general aptitude." },
  { id:"computer", name:"Computer Courses", category:"Technology", level:"All learners", weeks:8, art:"code", color:["#d6f4ed","#087a70"], description:"Learn computer fundamentals, file management and introductory coding." },
  { id:"english", name:"Spoken English", category:"Communication", level:"All learners", weeks:8, art:"chat", color:["#ffe9c5","#945500"], description:"Build confidence in everyday conversation and presentation skills." },
  { id:"digital", name:"Digital Skills", category:"Technology", level:"All learners", weeks:12, art:"grid", color:["#e6dcff","#6446d8"], description:"Practise using digital documents, spreadsheets and online tools." }
];
const faculty = [
  { name:"Ananya Rao", subject:"Mathematics", qualification:"M.Sc. Mathematics", image:"faculty-1", bio:"A fictional mentor focused on visual explanations and step-by-step problem solving." },
  { name:"Kabir Mehta", subject:"Physics", qualification:"M.Sc. Physics", image:"faculty-2", bio:"A fictional mentor who uses everyday examples to connect motion and energy concepts." },
  { name:"Maya Sen", subject:"Chemistry", qualification:"M.Sc. Chemistry", image:"faculty-3", bio:"A fictional mentor interested in clear diagrams, revision notes and guided practice." }
];
const batches = [
  ["foundation","Foundation A","Mon, Wed, Fri","4:00–5:30 pm","Classroom"],
  ["science","Science Evening","Tue, Thu, Sat","5:00–6:30 pm","Hybrid"],
  ["jee","JEE Weekend","Sat, Sun","10:00 am–12:00 pm","Classroom"],
  ["neet","NEET Morning","Mon, Wed, Fri","8:00–9:30 am","Online"],
  ["competitive","Aptitude A","Tue, Thu, Sat","6:00–7:30 pm","Online"],
  ["computer","Computer Basics","Mon, Wed","3:00–4:30 pm","Classroom"],
  ["english","Conversation A","Tue, Thu","4:00–5:00 pm","Hybrid"],
  ["digital","Digital Studio","Sat, Sun","2:00–3:30 pm","Online"]
].map(([course, name, days, time, mode]) => ({ course, name, days, time, mode }));
const resources = [
  { subject:"Mathematics", title:"Algebra practice worksheet", kind:"Practice questions", file:"mathematics-worksheet.pdf", sample:"Solve 3x + 7 = 22. Explain each step." },
  { subject:"Physics", title:"Motion study notes", kind:"Study notes", file:"physics-notes.pdf", sample:"Velocity describes displacement per unit time, including direction." },
  { subject:"Chemistry", title:"Atomic structure revision", kind:"Revision sheet", file:"chemistry-revision.pdf", sample:"The atomic number equals the number of protons in a nucleus." }
];
const courseImages = {
  foundation:"math", science:"learning", jee:"math", neet:"lab",
  competitive:"study", computer:"coding", english:"group", digital:"coding"
};
const art = {
  book:'<path d="M10 18q20-6 38 8 18-14 38-8v48q-20-6-38 8-18-14-38-8zM48 26v48M18 30q12-2 22 5m-22 8q12-2 22 5m16-13q12-7 22-5m-22 18q12-7 22-5"/>',
  atom:'<ellipse cx="48" cy="45" rx="39" ry="14"/><ellipse cx="48" cy="45" rx="39" ry="14" transform="rotate(60 48 45)"/><ellipse cx="48" cy="45" rx="39" ry="14" transform="rotate(120 48 45)"/><circle cx="48" cy="45" r="5" fill="currentColor"/>',
  graph:'<path d="M12 74h72M18 80V12M24 62q23-5 48-42M66 20h9v9M30 74v-5m16 5v-5m16 5v-5"/>',
  cell:'<path d="M17 25q18-17 40-8t24 27q4 21-19 32t-42-3Q3 56 17 25z"/><circle cx="45" cy="44" r="12"/><path d="M22 55q8-10 15 0m18 8q9-11 15-5M56 24l9 7"/>',
  target:'<circle cx="43" cy="49" r="30"/><circle cx="43" cy="49" r="18"/><circle cx="43" cy="49" r="5"/><path d="m44 48 31-31m-1 1 1-9 8-3-1 10 8 1-8 7z"/>',
  code:'<rect x="8" y="15" width="80" height="58" rx="7"/><path d="M8 28h80M18 21h2m6 0h2m6 0h2m-12 25 9-8m-9 8 9 8m34-16 9 8-9 8m-8-19-8 23"/>',
  chat:'<path d="M10 18h52a7 7 0 0 1 7 7v25a7 7 0 0 1-7 7H34L20 68V57h-3a7 7 0 0 1-7-7zM69 34h10a7 7 0 0 1 7 7v23a7 7 0 0 1-7 7h-5v10L60 71H43m-20-36h31m-31 10h22"/>',
  grid:'<rect x="10" y="13" width="34" height="28" rx="5"/><rect x="53" y="13" width="33" height="28" rx="5"/><rect x="10" y="50" width="34" height="28" rx="5"/><rect x="53" y="50" width="33" height="28" rx="5"/><path d="m19 28 5-6 8 10m30-8h15m-15 7h10M19 62h16m-16 7h10m30-4 5 5 12-13"/>'
};
const $ = selector => document.querySelector(selector);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const courseById = id => courses.find(c => c.id === id);
const addOptions = (select, values) => values.forEach(value => select.add(new Option(value, value)));
addOptions($("#category-filter"), [...new Set(courses.map(c => c.category))]);
addOptions($("#level-filter"), [...new Set(courses.map(c => c.level))]);
[...new Set(courses.map(c => c.weeks))].sort((a,b) => a-b).forEach(n => $("#duration-filter").add(new Option(`${n} weeks`, n)));
const courseGrid = $("#course-grid");
function renderCourses() {
  const query = $("#course-search").value.trim().toLowerCase();
  const category = $("#category-filter").value;
  const level = $("#level-filter").value;
  const duration = $("#duration-filter").value;
  const matches = courses.filter(c => c.name.toLowerCase().includes(query) &&
    (!category || c.category === category) && (!level || c.level === level) && (!duration || c.weeks === Number(duration)));
  $("#course-count").textContent = `${matches.length} matching ${matches.length === 1 ? "course" : "courses"}`;
  courseGrid.innerHTML = matches.length ? matches.map(c => `<article class="course-card">
    <div class="course-art" style="--art-bg:${c.color[0]};--art-ink:${c.color[1]}" aria-hidden="true">
      <span class="art-number">${String(courses.indexOf(c)+1).padStart(2,"0")}</span><svg viewBox="0 0 96 90">${art[c.art]}</svg></div>
    <div class="card-body"><span class="tag">${c.category}</span><h3>${c.name}</h3><p>${c.description}</p>
      <div class="course-meta"><span>${c.weeks} weeks</span><span>·</span><span>${c.level}</span></div>
      <div class="course-actions"><button class="small-button" type="button" data-course="${c.id}">Course details →</button>
      <button class="small-button" type="button" data-enquire="${c.id}">Enquire now</button></div></div></article>`).join("") :
    '<p class="empty">No courses match these filters. Clear the filters or try another search.</p>';
}
$("#course-filters").addEventListener("input", renderCourses);
$("#course-filters").addEventListener("change", renderCourses);
$("#course-filters").addEventListener("submit", e => { e.preventDefault(); renderCourses(); });
$("#course-filters").addEventListener("reset", () => { queueMicrotask(renderCourses); });
$("#faculty-grid").innerHTML = faculty.map((f,i) => `<article class="faculty-card">
  <img src="assets/${f.image}.webp" alt="Illustrative portrait for fictional mentor ${f.name}" loading="lazy">
  <div class="card-body"><span class="tag">Fictional profile</span><h3>${f.name}</h3>
  <p>${f.subject} · ${f.qualification} (demo)</p><p>${f.bio}</p>
  <button type="button" class="small-button" data-faculty="${i}">View profile →</button></div></article>`).join("");
const batchCourse = $("#batch-course");
courses.forEach(c => {
  batchCourse.add(new Option(c.name, c.id));
  $("#admission-form").elements.course.add(new Option(c.name, c.id));
});
function renderBatches() {
  const matches = batches.filter(b => (!batchCourse.value || b.course === batchCourse.value) && (!$("#batch-mode").value || b.mode === $("#batch-mode").value));
  $("#batch-count").textContent = `${matches.length} sample ${matches.length === 1 ? "batch" : "batches"}`;
  $("#batch-grid").innerHTML = matches.length ? matches.map(b => `<article class="batch-card">
    <span class="tag">${b.mode}</span><h3>${b.name}</h3><p>${courseById(b.course).name}</p>
    <dl><dt>Days</dt><dd>${b.days}</dd><dt>Time</dt><dd>${b.time}</dd><dt>Status</dt><dd>Sample batch</dd></dl>
    <button class="small-button" type="button" data-batch="${b.course}">Enquire for batch →</button></article>`).join("") :
    '<p class="empty">No sample batches match this combination.</p>';
}
batchCourse.addEventListener("change", renderBatches);
$("#batch-mode").addEventListener("change", renderBatches);
const admission = $("#admission-form");
function updateBatch() {
  const select = admission.elements.batch;
  select.replaceChildren(new Option("Select a batch", ""));
  batches.filter(b => b.course === admission.elements.course.value).forEach(b => select.add(new Option(`${b.name} · ${b.mode}`, b.name)));
}
admission.elements.course.addEventListener("change", updateBatch);
function enquire(id) {
  admission.elements.course.value = id;
  updateBatch();
  if (admission.elements.batch.options.length === 2) admission.elements.batch.selectedIndex = 1;
  location.hash = "admissions";
  admission.elements.student.focus({ preventScroll:true });
}
const dialog = $("#detail-dialog");
let dialogTrigger;
function showCourse(id, trigger) {
  const c = courseById(id);
  if (!c) return;
  dialogTrigger = trigger;
  $("#dialog-content").innerHTML = `<img src="assets/${courseImages[c.id]}.webp" alt="Illustrative learning material">
    <span class="tag">${c.category}</span><h2>${c.name}</h2>
    <p>${c.description}</p><p><strong>Duration</strong> · ${c.weeks} weeks</p>
    <p><strong>Eligibility</strong> · ${c.level}</p><p>Sample learning pathway with guided lessons and practice.</p>
    <button type="button" class="button primary" data-dialog-enquire="${c.id}">Enquire about course</button>`;
  dialog.showModal();
}
function showFaculty(index, trigger) {
  const f = faculty[index];
  if (!f) return;
  dialogTrigger = trigger;
  $("#dialog-content").innerHTML = `<img src="assets/${f.image}.webp" alt="Illustrative mentor portrait">
    <span class="tag">Fictional profile</span><h2>${f.name}</h2>
    <p><strong>Subject</strong> · ${f.subject}</p><p><strong>Sample qualification</strong> · ${f.qualification}</p><p>${f.bio}</p>`;
  dialog.showModal();
}
$("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => { if (dialogTrigger?.isConnected) dialogTrigger.focus(); });
document.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  if (button.dataset.course) showCourse(button.dataset.course, button);
  if (button.dataset.faculty !== undefined) showFaculty(Number(button.dataset.faculty), button);
  if (button.dataset.enquire) enquire(button.dataset.enquire);
  if (button.dataset.dialogEnquire) { const id = button.dataset.dialogEnquire; dialogTrigger = null; dialog.close(); enquire(id); }
  if (button.dataset.batch) enquire(button.dataset.batch);
});
function renderResources() {
  const subject = $("#resource-filter").value;
  $("#resource-grid").innerHTML = resources.filter(r => !subject || r.subject === subject).map(r => `
    <article class="resource-card"><span class="highlight-icon violet">${icon("book")}</span>
    <span class="tag">${r.subject}</span><h3>${r.title}</h3><p>${r.kind} · ${r.sample}</p>
    <a href="resources/${r.file}" download>${icon("download")} Download PDF</a></article>`).join("");
}
$("#resource-filter").addEventListener("change", renderResources);
document.querySelectorAll(".lesson").forEach(input => input.addEventListener("change", () => {
  const count = document.querySelectorAll(".lesson:checked").length;
  $("#progress").value = count;
  $("#progress-label").textContent = `${count} of 3 complete`;
}));

function showErrors(form, errors) {
  form.querySelectorAll(".field-error").forEach(e => e.remove());
  form.querySelectorAll("[aria-invalid]").forEach(e => { e.removeAttribute("aria-invalid"); e.removeAttribute("aria-describedby"); });
  Object.entries(errors).forEach(([name, message]) => {
    const field = form.elements[name];
    const error = document.createElement("span");
    error.className = "field-error";
    error.id = `${form.id}-${name}-error`;
    error.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", error.id);
    field.closest("label").append(error);
  });
  const first = Object.keys(errors)[0];
  if (first) form.elements[first].focus();
}
function whatsappUrl(message) {
  const configured = window.eduverseConfig.whatsappNumber;
  const number = /^\d{8,15}$/.test(configured) ? configured : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
function presentEnquiry(target, message) {
  const box = $(target);
  box.replaceChildren("Enquiry prepared. Review it in WhatsApp before sending. ");
  const link = document.createElement("a");
  link.href = whatsappUrl(message);
  link.target = "_blank";
  link.rel = "noopener";
  link.className = "text-link";
  link.textContent = "Continue to WhatsApp ↗";
  box.append(link);
}
admission.addEventListener("submit", e => {
  e.preventDefault();
  $("#admission-status").replaceChildren();
  const data = Object.fromEntries(new FormData(admission));
  const errors = {};
  for (const key of ["student","guardian","qualification","course","batch"]) if (!String(data[key] || "").trim()) errors[key] = "Please complete this field.";
  let mobile = String(data.mobile || "").replace(/[\s()-]/g, "").replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(mobile)) errors.mobile = "Enter a valid 10-digit Indian mobile number.";
  if (data.email && !admission.elements.email.validity.valid) errors.email = "Enter a valid email address.";
  if (!data.consent) errors.consent = "Consent is required before preparing an enquiry.";
  showErrors(admission, errors);
  if (Object.keys(errors).length) return;
  const message = `EDUVERSE Academy admission enquiry\nStudent: ${data.student}\nGuardian: ${data.guardian}\nMobile: +91 ${mobile}\nEmail: ${data.email || "Not provided"}\nQualification: ${data.qualification}\nCourse: ${courseById(data.course).name}\nBatch: ${data.batch}\nMessage: ${data.message || "Not provided"}`;
  presentEnquiry("#admission-status", message);
});
const general = $("#general-form");
general.addEventListener("submit", e => {
  e.preventDefault();
  $("#general-status").replaceChildren();
  const data = Object.fromEntries(new FormData(general));
  const errors = {};
  for (const key of ["name","email","message"]) if (!String(data[key] || "").trim()) errors[key] = "Please complete this field.";
  if (data.email && !general.elements.email.validity.valid) errors.email = "Enter a valid email address.";
  showErrors(general, errors);
  if (!Object.keys(errors).length) presentEnquiry("#general-status", `EDUVERSE Academy enquiry\nName: ${data.name}\nEmail: ${data.email}\nMessage: ${data.message}`);
});
$("#dismiss-announcement").addEventListener("click", () => { $("#announcement").hidden = true; });
const toggle = $(".nav-toggle"), nav = $("#nav");
function closeNav() { toggle.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); }
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  toggle.setAttribute("aria-expanded", String(open)); nav.classList.toggle("open", open);
});
nav.addEventListener("click", e => { if (e.target.closest("a")) closeNav(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { closeNav(); toggle.focus(); } });
matchMedia("(min-width: 1000px)").addEventListener("change", closeNav);
window.addEventListener("scroll", () => { $(".back-top").hidden = window.scrollY < 650; }, { passive:true });
$("#contact-address").textContent = "Address: " + window.eduverseConfig.address + " · Demo location";
$("#contact-hours").textContent = "Hours: " + window.eduverseConfig.hours + " · Sample";
$("#contact-email").textContent = "Email placeholder: " + window.eduverseConfig.email;
$("#contact-phone").textContent = /^\d{8,15}$/.test(window.eduverseConfig.whatsappNumber)
  ? "WhatsApp: +" + window.eduverseConfig.whatsappNumber
  : "Phone and WhatsApp recipient: configurable placeholder";
const pageUrl = location.href.split("#")[0];
$("#share").href = "https://wa.me/?text=" + encodeURIComponent("Explore EDUVERSE Academy: " + pageUrl);
$("#share-linkedin").href = "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(pageUrl);
renderCourses(); renderBatches(); renderResources();

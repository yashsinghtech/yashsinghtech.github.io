const output = document.querySelector("#results");
const run = document.querySelector("#run");
run.addEventListener("click", async () => {
  run.disabled = true;
  output.textContent = "";
  const report = text => { output.textContent += text + "\n"; };
  try {
    const base = new URL("../", location.href).href;
    const response = await fetch(new URL("index.html", base));
    if (!response.ok) throw new Error("Unable to load page");
    const html = await response.text();
    const capture = '<script>window.testErrors=[];window.addEventListener("error",e=>window.testErrors.push(e.message||"Resource failed"),true);window.addEventListener("unhandledrejection",e=>window.testErrors.push(String(e.reason)));const oldError=console.error;console.error=(...a)=>{window.testErrors.push(a.join(" "));oldError.apply(console,a)};<\/script>';
    const source = html.replace("<head>", `<head><base href="${base}">${capture}`);
    for (const width of [320, 375, 768, 1024, 1440]) {
      const frame = document.createElement("iframe");
      frame.title = `Temporary ${width}px test`;
      frame.style.cssText = `position:absolute;left:-20000px;top:0;width:${width}px;height:900px;border:0`;
      const loaded = new Promise(resolve => { frame.onload = resolve; });
      frame.srcdoc = source;
      document.body.append(frame);
      await loaded;
      const doc = frame.contentDocument, win = frame.contentWindow;
      const $ = selector => doc.querySelector(selector);
      const failures = [];
      const check = (condition, label) => { if (!condition) failures.push(label); };
      check(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, "horizontal overflow");
      check([...doc.querySelectorAll('a[href^="#"]')].every(a => doc.getElementById(a.hash.slice(1))), "internal links");
      check(doc.querySelectorAll(".course-card").length === 8, "initial courses");
      const search = $("#course-search"), category = $("#category-filter"), level = $("#level-filter"), duration = $("#duration-filter");
      search.value = "JEE"; search.dispatchEvent(new win.Event("input", { bubbles:true }));
      check(doc.querySelectorAll(".course-card").length === 1 && $("#course-count").textContent.startsWith("1 "), "course search");
      $("#course-filters").reset(); await Promise.resolve();
      category.value = "Technology"; category.dispatchEvent(new win.Event("change", { bubbles:true }));
      check(doc.querySelectorAll(".course-card").length === 2, "category filter");
      category.value = ""; level.value = "Class 11–12"; level.dispatchEvent(new win.Event("change", { bubbles:true }));
      check(doc.querySelectorAll(".course-card").length === 2, "level filter");
      level.value = ""; duration.value = "8"; duration.dispatchEvent(new win.Event("change", { bubbles:true }));
      check(doc.querySelectorAll(".course-card").length === 2, "duration filter");
      search.value = "no matching course"; search.dispatchEvent(new win.Event("input", { bubbles:true }));
      check(!!$(".empty"), "empty state");
      $("#course-filters").reset(); await Promise.resolve();
      $("[data-course]").click();
      check($("#detail-dialog").open && $("#dialog-content h2").textContent.includes("Foundation"), "course detail");
      $("#close-dialog").click();
      $("[data-faculty]").click();
      check($("#detail-dialog").open && $("#dialog-content").textContent.includes("Sample qualification"), "faculty detail");
      $("#close-dialog").click();
      $("#batch-mode").value = "Online"; $("#batch-mode").dispatchEvent(new win.Event("change"));
      check(doc.querySelectorAll(".batch-card").length === 3, "batch mode filter");
      $("#batch-course").value = "neet"; $("#batch-course").dispatchEvent(new win.Event("change"));
      check(doc.querySelectorAll(".batch-card").length === 1, "batch course filter");
      $("[data-batch]").click();
      const form = $("#admission-form");
      check(form.elements.course.value === "neet" && !!form.elements.batch.value, "batch enquiry selection");
      form.requestSubmit();
      check(!!$(".field-error") && !$("#admission-status a"), "required validation");
      form.elements.student.value = "Sample Student";
      form.elements.guardian.value = "Sample Guardian";
      form.elements.mobile.value = "123";
      form.elements.email.value = "invalid";
      form.elements.qualification.value = "Class 11";
      form.elements.consent.checked = true;
      form.requestSubmit();
      check(form.elements.mobile.getAttribute("aria-invalid") === "true" && form.elements.email.getAttribute("aria-invalid") === "true", "mobile and email validation");
      form.elements.mobile.value = "+91 9876543210"; form.elements.email.value = "sample@example.com";
      form.requestSubmit();
      const link = $("#admission-status a");
      check(!!link && link.href.startsWith("https://wa.me/") && decodeURIComponent(link.href).includes("NEET Foundation") && decodeURIComponent(link.href).includes("Sample Student"), "WhatsApp message");
      const general = $("#general-form");
      general.elements.name.value = "Sample"; general.elements.email.value = "sample@example.com"; general.elements.message.value = "Question";
      general.requestSubmit();
      check(!!$("#general-status a"), "general enquiry");
      const faq = doc.querySelectorAll(".faq details"); faq[0].open = true; faq[1].open = true;
      check(faq[0].open && faq[1].open, "FAQ accordion");
      $(".lesson").click(); check($("#progress").value === 1, "progress tracker");
      $("#resource-filter").value = "Physics"; $("#resource-filter").dispatchEvent(new win.Event("change"));
      check(doc.querySelectorAll(".resource-card").length === 1, "resource filter");
      const pdfs = await Promise.all(["mathematics-worksheet.pdf","physics-notes.pdf","chemistry-revision.pdf"].map(async file => {
        const result = await fetch(new URL("resources/" + file, base));
        return result.ok && (await result.text()).startsWith("%PDF-");
      }));
      check(pdfs.every(Boolean), "PDF downloads");
      const images = await Promise.all([...doc.images].filter(i => i.getAttribute("src")).map(i => new Promise(resolve => {
        const img = new Image(); img.onload = () => resolve(true); img.onerror = () => resolve(false); img.src = i.src;
      })));
      check(images.every(Boolean), "images");
      if (width < 1000) {
        $(".nav-toggle").click(); check($("#nav").classList.contains("open"), "mobile menu");
        doc.dispatchEvent(new win.KeyboardEvent("keydown", { key:"Escape", bubbles:true }));
        check(!$("#nav").classList.contains("open") && doc.activeElement === $(".nav-toggle"), "keyboard navigation");
      }
      $("#dismiss-announcement").click(); check($("#announcement").hidden, "announcement dismissal");
      check(win.testErrors.length === 0, "console errors " + win.testErrors.join(", "));
      report(`${width}px: ${failures.length ? "FAIL — " + failures.join("; ") : "PASS"}`);
      frame.remove();
    }
  } catch (error) { report("Check failed: " + error.message); }
  finally { run.disabled = false; }
});

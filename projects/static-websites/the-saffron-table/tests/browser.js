const output = document.querySelector("#results");
const run = document.querySelector("#run");
run.addEventListener("click", async () => {
  run.disabled = true;
  output.textContent = "";
  const report = message => { output.textContent += message + "\n"; };
  try {
    const base = new URL("../", location.href).href;
    const response = await fetch(new URL("index.html", base));
    if (!response.ok) throw new Error("Could not load index.html");
    const html = await response.text();
    const capture = '<script>window.testErrors=[];window.addEventListener("error",e=>window.testErrors.push(e.message||"Resource failed"),true);window.addEventListener("unhandledrejection",e=>window.testErrors.push(String(e.reason)));window.open=(url)=>{window.testOpenedUrl=url;return null};<\/script>';
    const source = html.replace("<head>", `<head><base href="${base}">${capture}`);
    for (const width of [320, 768, 1024, 1440]) {
      const frame = document.createElement("iframe");
      frame.title = `Temporary ${width}px test frame`;
      frame.style.cssText = `position:absolute;left:-20000px;top:0;width:${width}px;height:900px;border:0`;
      const loaded = new Promise(resolve => { frame.onload = resolve; });
      frame.srcdoc = source;
      document.body.append(frame);
      await loaded;
      const doc = frame.contentDocument;
      const win = frame.contentWindow;
      const failures = [];
      const check = (condition, label) => { if (!condition) failures.push(label); };
      check(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, "horizontal overflow");
      check([...doc.querySelectorAll('a[href^="#"]')].every(a => doc.getElementById(a.hash.slice(1))), "internal links");
      const imageUrls = [...new Set([...doc.images].filter(img => img.getAttribute("src")).map(img => img.src))];
      const loadedImages = await Promise.all(imageUrls.map(url => new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = url;
      })));
      check(loadedImages.every(Boolean), "image loading " + imageUrls.filter((_, i) => !loadedImages[i]).join(", "));
      doc.querySelector('[data-filter="Vegetarian"]').click();
      check(doc.querySelectorAll(".dish-card").length === 2 && !doc.querySelector(".dish-card .nonveg"), "dish filtering");
      doc.querySelector("#tab-1").click();
      check(doc.querySelector("#menu-panel").textContent.includes("Dal Makhani"), "menu tabs");
      doc.querySelector("#gallery-grid button").click();
      check(doc.querySelector("#lightbox").open, "lightbox opening");
      doc.querySelector("#next-image").click();
      check(doc.querySelector("#lightbox-caption").textContent.includes("2 /"), "lightbox next");
      doc.querySelector("#close-lightbox").click();
      const form = doc.querySelector("#reservation");
      check(!form.checkValidity(), "required field validation");
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      form.elements.name.value = "Demo Guest";
      form.elements.phone.value = "9876543210";
      form.elements.date.value = tomorrow.toISOString().slice(0, 10);
      form.elements.time.value = "7:00 pm";
      form.elements.guests.value = "2";
      check(form.checkValidity(), "valid reservation fields");
      form.requestSubmit();
      check(win.testOpenedUrl?.startsWith("https://wa.me/") && decodeURIComponent(win.testOpenedUrl).includes("Demo Guest"), "WhatsApp enquiry URL");
      if (width < 901) {
        doc.querySelector(".menu-toggle").click();
        check(doc.querySelector("#navigation").classList.contains("open"), "mobile navigation");
      }
      check(win.testErrors.length === 0, `console errors: ${win.testErrors.join(", ")}`);
      report(`${width}px: ${failures.length ? "FAIL — " + failures.join("; ") : "PASS"}`);
      frame.remove();
    }
  } catch (error) {
    report("Check failed: " + error.message);
  } finally {
    run.disabled = false;
  }
});

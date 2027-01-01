const output = document.querySelector("#results");
const run = document.querySelector("#run");
run.addEventListener("click", async () => {
  run.disabled = true;
  output.textContent = "";
  const report = text => { output.textContent += text + "\n"; };
  try {
    const base = new URL("../", location.href).href;
    const response = await fetch(new URL("index.html", base));
    if (!response.ok) throw new Error("Could not load page");
    const html = await response.text();
    const capture = '<script>window.testErrors=[];window.addEventListener("error",e=>window.testErrors.push(e.message||"Resource failed"),true);window.addEventListener("unhandledrejection",e=>window.testErrors.push(String(e.reason)));const originalError=console.error;console.error=(...args)=>{window.testErrors.push(args.join(" "));originalError.apply(console,args)};window.open=url=>{window.testOpenedUrl=url;return null};<\/script>';
    const source = html.replace("<head>", `<head><base href="${base}">${capture}`);
    for (const width of [320, 768, 1024, 1440]) {
      const frame = document.createElement("iframe");
      frame.title = `Temporary ${width}px test`;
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
      check(doc.querySelectorAll(".property-card").length === 3, "initial listings");
      doc.querySelector("#more-properties").click();
      check(doc.querySelectorAll(".property-card").length === 9, "all listings");
      const urls = new Set([...doc.images].filter(i => i.getAttribute("src")).map(i => i.src));
      doc.querySelector("[data-details]").click();
      check(doc.querySelector("#details").open, "property details");
      [...doc.querySelectorAll("#detail-content img")].forEach(i => urls.add(i.src));
      doc.querySelector("[data-photo]").click();
      check(doc.querySelector("#lightbox").open, "lightbox");
      doc.querySelector("#photo-next").click();
      check(doc.querySelector("#photo-count").textContent.startsWith("2 /"), "gallery next");
      doc.querySelector('[data-close="lightbox"]').click();
      doc.querySelector('[data-close="details"]').click();
      const form = doc.querySelector("#property-search");
      form.elements.min.value = "100000";
      form.elements.max.value = "25000";
      form.requestSubmit();
      check(doc.querySelector("#search-error").textContent.length > 0, "budget validation");
      form.elements.min.value = "60000";
      form.elements.max.value = "100000";
      form.elements.purpose.value = "Rent";
      form.requestSubmit();
      check(doc.querySelectorAll(".property-card").length === 2, "budget and rent filtering");
      doc.querySelector("#reset-search").click();
      doc.querySelector('[data-type="Villas"]').click();
      check(doc.querySelectorAll(".property-card").length === 2, "category filtering");
      doc.querySelector("#slide-next").click();
      check(doc.querySelector("#slide-count").textContent === "02 / 03", "hero carousel");
      const contact = doc.querySelector("#contact-form");
      check(!contact.checkValidity(), "required contact fields");
      contact.elements.name.value = "Demo Guest";
      contact.elements.email.value = "guest@example.com";
      contact.elements.phone.value = "9876543210";
      contact.elements.interest.value = "Buying assistance";
      contact.elements.message.value = "Demo enquiry";
      contact.requestSubmit();
      check(win.testOpenedUrl?.startsWith("https://wa.me/") && decodeURIComponent(win.testOpenedUrl).includes("Demo Guest"), "WhatsApp URL");
      if (width < 901) {
        doc.querySelector(".nav-toggle").click();
        check(doc.querySelector("#nav").classList.contains("open"), "mobile navigation");
      }
      const images = await Promise.all([...urls].map(url => new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = url;
      })));
      check(images.every(Boolean), "images");
      check(win.testErrors.length === 0, "console errors " + win.testErrors.join(", "));
      report(`${width}px: ${failures.length ? "FAIL — " + failures.join("; ") : "PASS"}`);
      frame.remove();
    }
  } catch (error) {
    report("Check failed: " + error.message);
  } finally {
    run.disabled = false;
  }
});

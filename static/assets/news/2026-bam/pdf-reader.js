(function () {
  "use strict";

  const root = document.querySelector("[data-pdf-reader]");
  if (!root) return;

  const canvas = root.querySelector("[data-pdf-canvas]");
  const viewport = root.querySelector(".post-pdf-reader__viewport");
  const status = root.querySelector("[data-pdf-status]");
  const previous = root.querySelector("[data-page-previous]");
  const next = root.querySelector("[data-page-next]");
  const pageInput = root.querySelector("[data-page-number]");
  const pageCount = root.querySelector("[data-page-count]");
  const zoomLabel = root.querySelector("[data-zoom-label]");
  const context = canvas.getContext("2d", { alpha: false });

  let pdf = null;
  let pageNumber = 1;
  let zoom = 1;
  let renderTask = null;
  let renderSequence = 0;
  let lastWidth = 0;

  function setStatus(message, isError) {
    status.textContent = message || "";
    status.hidden = !message;
    status.classList.toggle("is-error", Boolean(isError));
  }

  function updateControls() {
    previous.disabled = pageNumber <= 1;
    next.disabled = !pdf || pageNumber >= pdf.numPages;
    pageInput.value = pageNumber;
    pageInput.max = pdf ? pdf.numPages : 1;
    pageCount.textContent = pdf ? pdf.numPages : "…";
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  }

  async function renderPage() {
    if (!pdf) return;
    const sequence = ++renderSequence;
    if (renderTask) renderTask.cancel();

    const page = await pdf.getPage(pageNumber);
    if (sequence !== renderSequence) return;

    const baseViewport = page.getViewport({ scale: 1 });
    const fittedScale = viewport.clientWidth / baseViewport.width;
    const scale = fittedScale * zoom;
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    const renderViewport = page.getViewport({ scale: scale * outputScale });

    canvas.width = Math.floor(renderViewport.width);
    canvas.height = Math.floor(renderViewport.height);
    canvas.style.width = `${Math.floor(baseViewport.width * scale)}px`;
    canvas.style.height = `${Math.floor(baseViewport.height * scale)}px`;
    canvas.setAttribute("aria-label", `BAM 2026 programme page ${pageNumber} of ${pdf.numPages}`);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    renderTask = page.render({ canvasContext: context, viewport: renderViewport });
    try {
      await renderTask.promise;
    } catch (error) {
      if (error && error.name !== "RenderingCancelledException") {
        setStatus("This page could not be displayed. Please open or download the PDF instead.", true);
      }
    } finally {
      renderTask = null;
    }
  }

  function goToPage(value) {
    if (!pdf) return;
    const target = Math.min(pdf.numPages, Math.max(1, Number(value) || 1));
    pageNumber = target;
    updateControls();
    renderPage();
  }

  function setZoom(value) {
    zoom = Math.min(2, Math.max(0.5, value));
    updateControls();
    renderPage();
  }

  previous.addEventListener("click", () => goToPage(pageNumber - 1));
  next.addEventListener("click", () => goToPage(pageNumber + 1));
  pageInput.addEventListener("change", (event) => goToPage(event.target.value));
  root.querySelector("[data-zoom-out]").addEventListener("click", () => setZoom(zoom - 0.25));
  root.querySelector("[data-zoom-in]").addEventListener("click", () => setZoom(zoom + 0.25));
  root.querySelector("[data-fit-width]").addEventListener("click", () => setZoom(1));

  const resize = () => {
    if (!pdf || Math.abs(viewport.clientWidth - lastWidth) < 8) return;
    lastWidth = viewport.clientWidth;
    renderPage();
  };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener("resize", resize);

  if (!window.pdfjsLib) {
    setStatus("The embedded PDF reader could not be loaded. Please open or download the PDF instead.", true);
    return;
  }

  window.pdfjsLib.GlobalWorkerOptions.workerSrc = root.dataset.worker;
  updateControls();
  window.pdfjsLib.getDocument({ url: root.dataset.pdf }).promise
    .then((document_) => {
      pdf = document_;
      lastWidth = viewport.clientWidth;
      setStatus("");
      updateControls();
      return renderPage();
    })
    .catch(() => setStatus("The embedded PDF could not be loaded. Please open or download it instead.", true));
})();

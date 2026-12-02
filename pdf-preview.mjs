const pdfRoot = new URL('./pdfjs/', import.meta.url);
const maxCanvasPixels = 3_000_000;
const maxCanvasSide = 4096;

export async function showPDFPreview(contents, output, signal) {
  const {getDocument, GlobalWorkerOptions} = await import('./pdfjs/pdf.min.mjs');
  if (signal.aborted) return;
  const data = new Uint8Array(await contents.arrayBuffer());
  if (signal.aborted) return;
  GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', pdfRoot).href;
  const loading = getDocument({
    data,
    cMapUrl: new URL('cmaps/', pdfRoot).href,
    cMapPacked: true,
    iccUrl: new URL('iccs/', pdfRoot).href,
    standardFontDataUrl: new URL('standard_fonts/', pdfRoot).href,
    wasmUrl: new URL('wasm/', pdfRoot).href,
    canvasMaxAreaInBytes: 32 * 1024 * 1024
  });
  let stopPages;
  const dispose = () => {
    stopPages?.();
    loading.destroy().catch(() => {});
  };
  signal.addEventListener('abort', dispose, {once: true});
  try {
    const documentPDF = await loading.promise;
    const firstPage = await documentPDF.getPage(1);
    if (signal.aborted) return;
    stopPages = mountPages(output, documentPDF, firstPage.getViewport({scale: 1}), signal);
  } catch (error) {
    if (signal.aborted) return;
    signal.removeEventListener('abort', dispose);
    dispose();
    throw error;
  }
}

function mountPages(output, documentPDF, firstPage, signal) {
  const info = document.createElement('p');
  info.className = 'material-pdf-count';
  info.textContent = `全${documentPDF.numPages}ページ`;
  const scroll = document.createElement('div');
  scroll.className = 'material-pdf-scroll';
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'PDFのページ');
  const pages = document.createElement('div');
  pages.className = 'material-pdf-pages';
  scroll.append(pages);
  const slots = new Map();
  for (let number = 1; number <= documentPDF.numPages; number++) {
    const frame = document.createElement('div');
    frame.className = 'material-pdf-page';
    frame.style.aspectRatio = `${firstPage.width} / ${firstPage.height}`;
    slots.set(frame, {number, frame, width: 0, task: null});
    pages.append(frame);
  }
  output.replaceChildren(info, scroll);

  const nearby = new Set();
  let working = false;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const page = slots.get(entry.target);
      if (entry.isIntersecting) nearby.add(page);
      else {
        nearby.delete(page);
        clearPage(page);
      }
    }
    schedule();
  }, {root: scroll, rootMargin: '280px 0px'});
  for (const frame of slots.keys()) observer.observe(frame);
  const resize = new ResizeObserver(schedule);
  resize.observe(pages);
  return () => {
    observer.disconnect();
    resize.disconnect();
    nearby.clear();
    for (const slot of slots.values()) clearPage(slot);
  };

  function schedule() {
    const width = pages.clientWidth;
    if (signal.aborted || working || !width) return;
    const slot = [...nearby].find(page => page.width !== width);
    if (!slot) return;
    working = true;
    slot.width = width;
    renderPage(slot, width).finally(() => {
      working = false;
      schedule();
    });
  }

  async function renderPage(slot, width) {
    let page;
    let canvas;
    try {
      page = await documentPDF.getPage(slot.number);
      if (signal.aborted || !nearby.has(slot)) return;
      const natural = page.getViewport({scale: 1});
      const viewport = page.getViewport({scale: width / natural.width});
      const scale = Math.min(globalThis.devicePixelRatio || 1, 2,
        Math.sqrt(maxCanvasPixels / (viewport.width * viewport.height)),
        maxCanvasSide / Math.max(viewport.width, viewport.height));
      canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `PDF ${slot.number}ページ目`);
      canvas.width = Math.max(1, Math.floor(viewport.width * scale));
      canvas.height = Math.max(1, Math.floor(viewport.height * scale));
      slot.frame.style.aspectRatio = `${natural.width} / ${natural.height}`;
      slot.task = page.render({canvas, viewport, transform: [scale, 0, 0, scale, 0, 0]});
      await slot.task.promise;
      if (signal.aborted || !nearby.has(slot)) return;
      removePageContents(slot.frame);
      slot.frame.append(canvas);
    } catch (error) {
      if (!signal.aborted && nearby.has(slot) && error.name !== 'RenderingCancelledException') {
        removePageContents(slot.frame);
        slot.frame.textContent = `${slot.number}ページ目を表示できませんでした。`;
      }
    } finally {
      slot.task = null;
      if (canvas && canvas.parentElement !== slot.frame) canvas.width = canvas.height = 0;
      page?.cleanup();
    }
  }
}

function removePageContents(frame) {
  const canvas = frame.querySelector('canvas');
  if (canvas) canvas.width = canvas.height = 0;
  frame.replaceChildren();
}

function clearPage(slot) {
  slot.task?.cancel();
  slot.width = 0;
  removePageContents(slot.frame);
}

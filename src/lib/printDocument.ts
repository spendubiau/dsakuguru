export interface PrintDocumentOptions {
  /** Scoped CSS applied inside #pak-guru-print-sheet */
  styles: string;
  /** Escaped HTML body content to print */
  bodyHtml: string;
  /** Document title shown as browser print job title */
  documentTitle?: string;
  /**
   * Automatic fallback invoked if the browser or embedded iframe sandbox
   * blocks `window.print()` (i.e. `beforeprint` never fires).
   */
  onFallbackPdf: () => Promise<{ fileName: string }>;
}

export interface PrintDocumentResult {
  mode: 'native' | 'pdf-fallback';
  fileName?: string;
}

const PRINT_SHEET_ID = 'pak-guru-print-sheet';
const PRINT_STYLE_ID = 'pak-guru-print-style';
const PRINTING_BODY_CLASS = 'pak-guru-printing';

/**
 * Reliably prints an A4 document from the main window using `#pak-guru-print-sheet`
 * + `@media print` CSS. If `window.print()` is blocked by an iframe sandbox or
 * restricted browser (detected via `beforeprint` event + synchronous timing),
 * seamlessly falls back to generating and downloading a print-ready A4 PDF.
 */
export async function printOrFallbackPdf(
  options: PrintDocumentOptions
): Promise<PrintDocumentResult> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    const { fileName } = await options.onFallbackPdf();
    return { mode: 'pdf-fallback', fileName };
  }

  // Remove any leftover print nodes
  const existingSheet = document.getElementById(PRINT_SHEET_ID);
  if (existingSheet) existingSheet.remove();
  const existingStyle = document.getElementById(PRINT_STYLE_ID);
  if (existingStyle) existingStyle.remove();

  const styleEl = document.createElement('style');
  styleEl.id = PRINT_STYLE_ID;
  styleEl.textContent = options.styles;
  document.head.appendChild(styleEl);

  const sheetEl = document.createElement('div');
  sheetEl.id = PRINT_SHEET_ID;
  sheetEl.innerHTML = options.bodyHtml;
  document.body.appendChild(sheetEl);

  const prevTitle = document.title;
  if (options.documentTitle) {
    document.title = options.documentTitle;
  }

  document.body.classList.add(PRINTING_BODY_CLASS);

  let beforePrintFired = false;
  let cleanedUp = false;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    window.removeEventListener('beforeprint', handleBeforePrint);
    window.removeEventListener('afterprint', handleAfterPrint);
    document.body.classList.remove(PRINTING_BODY_CLASS);
    document.title = prevTitle;
    sheetEl.remove();
    styleEl.remove();
  };

  const handleBeforePrint = () => {
    beforePrintFired = true;
  };

  const handleAfterPrint = () => {
    cleanup();
  };

  window.addEventListener('beforeprint', handleBeforePrint);
  window.addEventListener('afterprint', handleAfterPrint);

  // Give browser one frame to paint the print stylesheet
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => window.setTimeout(resolve, 60));
  });

  const startedAt = Date.now();
  let printThrew = false;

  try {
    window.print();
  } catch {
    printThrew = true;
  }

  const syncElapsed = Date.now() - startedAt;

  // On desktop browsers where native print opens synchronously, syncElapsed is usually > 200ms
  // or `beforeprint` fires immediately. Wait briefly for async mobile/WebKit beforeprint events.
  if (!printThrew && !beforePrintFired && syncElapsed < 250) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 420));
  }

  const nativeDialogOpened = !printThrew && (beforePrintFired || syncElapsed >= 250);

  if (nativeDialogOpened) {
    // Safety cleanup in case `afterprint` doesn't fire on some mobile browsers
    window.setTimeout(cleanup, 3000);
    return { mode: 'native' };
  }

  // `window.print()` was silently ignored or blocked (common inside sandboxed iframes).
  cleanup();
  const { fileName } = await options.onFallbackPdf();
  return { mode: 'pdf-fallback', fileName };
}

(() => {
  "use strict";

  const textInputTypes = new Set([
    "email", "number", "password", "search", "tel", "text", "url",
  ]);

  function isVisibleTextControl(element) {
    if (!(element instanceof HTMLElement) || !element.isConnected) return false;

    const isTextControl = element instanceof HTMLTextAreaElement ||
      (element instanceof HTMLInputElement && textInputTypes.has(element.type));
    if (!isTextControl || element.readOnly || element.matches(":disabled")) return false;

    // Custom editors may focus a hidden or offscreen input as a clipboard proxy.
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
      return false;
    }

    for (const rect of element.getClientRects()) {
      if (rect.width > 1 && rect.height > 1 && rect.right > 0 && rect.bottom > 0 &&
          rect.left < window.innerWidth && rect.top < window.innerHeight) {
        return true;
      }
    }
    return false;
  }

  function preserveNativePaste(event) {
    // At document_start, this capture listener runs before page handlers.
    // Leave the default action intact so Chromium still inserts the text.
    if (event.isTrusted && event.composedPath().some(isVisibleTextControl)) {
      event.stopImmediatePropagation();
    }
  }

  function isPasteShortcut(event) {
    if (event.isComposing || event.altKey) return false;

    const key = event.key.toLowerCase();
    if (key === "v") return event.ctrlKey !== event.metaKey;
    return key === "insert" && event.shiftKey && !event.ctrlKey && !event.metaKey;
  }

  window.addEventListener("keydown", (event) => {
    if (isPasteShortcut(event)) preserveNativePaste(event);
  }, true);
  window.addEventListener("paste", preserveNativePaste, true);
  window.addEventListener("beforeinput", (event) => {
    if (event.inputType === "insertFromPaste") preserveNativePaste(event);
  }, true);
})();

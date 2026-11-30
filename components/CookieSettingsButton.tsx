"use client";

export default function TlacitkoNastaveniCookies() {
  return (
    <button
      type="button"
      className="cookie-settings-button"
      aria-haspopup="dialog"
      aria-controls="ms-rent-cookie-panel"
      onClick={() => window.dispatchEvent(new Event("ms-rent-open-cookie-settings"))}
    >
      Nastavení cookies
    </button>
  );
}

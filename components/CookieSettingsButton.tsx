"use client";

export default function TlacitkoNastaveniCookies() {
  return (
    <button
      type="button"
      className="cookie-settings-button"
      onClick={() => window.dispatchEvent(new Event("ms-rent-open-cookie-settings"))}
    >
      Nastavení cookies
    </button>
  );
}

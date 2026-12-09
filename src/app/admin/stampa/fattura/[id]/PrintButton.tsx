"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-a-gold">
      Stampa / salva PDF
    </button>
  );
}

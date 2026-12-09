// Messaggio pubblico sulla disponibilità di un articolo per le date scelte.
export function AvailabilityNote({ liberi, richiesti }: { liberi: number; richiesti: number }) {
  if (liberi >= richiesti)
    return <span className="inline-flex rounded-[2px] bg-[#E3EDDF] px-2.5 py-1 text-[13px] font-semibold text-[#2F5D2A]">Disponibile nelle date scelte</span>;
  if (liberi > 0)
    return (
      <span className="inline-flex rounded-[2px] bg-[#F6EBC7] px-2.5 py-1 text-[13px] font-semibold text-[#6B5210]">
        Disponibilità limitata: {liberi} {liberi === 1 ? "pezzo libero" : "pezzi liberi"}
      </span>
    );
  return (
    <span className="inline-flex rounded-[2px] bg-[#F5DCD8] px-2.5 py-1 text-[13px] font-semibold text-[#8A2A1E]">
      Non disponibile nelle date scelte: ti proporremo un&apos;alternativa
    </span>
  );
}

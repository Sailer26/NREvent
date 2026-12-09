// Esito delle Server Actions dell'admin, mostrato come avviso.
export type ActionResult<T = undefined> = { ok: boolean; message: string; data?: T };

export const ok = <T,>(message: string, data?: T): ActionResult<T> => ({ ok: true, message, data });
export const fail = <T = never,>(message: string, data?: T): ActionResult<T> => ({ ok: false, message, data });

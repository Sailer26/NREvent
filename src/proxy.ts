import { NextResponse, type NextRequest } from "next/server";

// Controllo ottimistico: senza cookie di sessione l'admin rimanda al login.
// La verifica vera (sessione valida nel DB) la fanno pagine e Server Actions con requireUser().
export function proxy(request: NextRequest) {
  if (!request.cookies.has("nr_admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)"],
};

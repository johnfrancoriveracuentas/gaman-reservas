import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { checkPassword, isAdmin, startSession } from "@/lib/auth";
import { site } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ingreso al panel",
  robots: { index: false, follow: false },
};

async function login(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) redirect("/admin/login?error=1");
  await startSession();
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  const devHint = process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD;
  const missingPassword = process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD;

  return (
    <main className="login">
      <div className="login__box">
        <div className="quote__head">
          <span className="wordmark">
            <span className="wordmark__mark" aria-hidden="true" />
            {site.name}
          </span>
          <span className="quote__step">Panel</span>
        </div>
        <form action={login}>
          <label className="field">
            <span>Clave de administración</span>
            <input type="password" name="password" autoComplete="current-password" autoFocus />
          </label>
          {error ? (
            <div className="quote__error" role="alert">
              Clave incorrecta.
            </div>
          ) : null}
          <button type="submit" className="btn btn--ink btn--block mt-md">
            Entrar
          </button>
          {devHint ? <p className="note">Clave de desarrollo: admin</p> : null}
          {missingPassword ? (
            <p className="note">
              Falta configurar ADMIN_PASSWORD en el servidor para habilitar el panel.
            </p>
          ) : null}
        </form>
      </div>
    </main>
  );
}

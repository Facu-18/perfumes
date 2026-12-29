"use client";

import { useState } from "react";
import { createClient } from "../../utils/supabase/client";

export function Logout() {
  return <button className="admin-link" onClick={async () => {
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) return window.alert("No se pudo cerrar la sesión.");
    window.location.replace("/admin");
  }}>Cerrar sesión</button>;
}

export function Access({ status }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    setBusy(true);
    const fields = new FormData(event.currentTarget);
    const result = await createClient().auth.signInWithPassword({
      email: fields.get("email").trim(), password: fields.get("password")
    });
    if (!result.error) return window.location.replace("/admin");
    setError("No se pudo iniciar sesión. Revisá el correo y la contraseña.");
    setBusy(false);
  }
  return <main className="admin-shell" style={{ maxWidth: 520 }}>
    <p className="eyebrow">Administración</p>
    <h1>Perfumes</h1>
    {status === "login" ? <form className="price-table" style={{ marginBlock: 32 }} onSubmit={login}>
      <label className="search"><span>Correo</span><input name="email" type="email" autoComplete="username" required /></label>
      <label className="search"><span>Contraseña</span><input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert">{error}</p>}
      <button className="save-button" disabled={busy}>{busy ? "Ingresando…" : "Ingresar"}</button>
    </form> : <>
      <p>{status === "denied" ? "Esta cuenta no tiene permiso para administrar perfumes." : "Revisá la configuración de Supabase y la migración inicial."}</p>
      {status !== "missing" && <Logout />}
    </>}
    <a className="admin-link" href="/">Ver catálogo</a>
  </main>;
}

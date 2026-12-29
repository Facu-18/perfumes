"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Logout } from "./access";
import { copyPhoto, uploadPhoto } from "./photos";

const blank = { name: "", line: "", image: "", price: "", available: true };
const labels = { name: "Nombre", line: "Línea", price: "Precio en pesos" };

export default function AdminPanel({ initialPerfumes }) {
  const router = useRouter();
  const dialog = useRef(null);
  const [items, setItems] = useState(initialPerfumes);
  const [prices, setPrices] = useState({});
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState(blank);
  const [failure, setFailure] = useState("");

  const filtered = items.filter(item =>
    [item.name, item.line].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const changed = items.filter(item => prices[item.id] !== undefined);
  const locked = saving;
  const localPhotos = items.filter(item => item.image.startsWith("/images/"));
  const [photo, setPhoto] = useState(null);
  const picker = useRef(null);

  function edit(item) {
    setPhoto(null);
    picker.current.value = "";
    setDraft({ ...item, price: prices[item.id] ?? item.price });
    setMessage("");
    setFailure("");
    dialog.current.showModal();
  }

  async function save(method, item) {
    if (method !== "DELETE" && item.price === "") throw new Error("Completá todos los precios.");
    const response = await fetch("/api/perfumes", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...item, image: item.image.startsWith("/images/") ? undefined : item.image, price: Number(item.price) })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok || !result?.perfume) {
      throw new Error(result?.error || "No se pudo confirmar el cambio. Recargá el panel.");
    }
    setItems(current => {
      if (method === "POST") return [...current, result.perfume];
      if (method === "DELETE") return current.filter(row => row.id !== item.id);
      return current.map(row => row.id === item.id ? result.perfume : row);
    });
    setPrices(current => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  }

  async function submit(method, rows, importing = false) {
    if (method === "DELETE" && !window.confirm("¿Eliminar " + draft.name + " del catálogo? Esta acción es permanente.")) return;
    setSaving(true);
    setMessage("");
    setFailure("");
    let count = 0;
    try {
      for (const row of rows) {
        let item = row;
        if (importing) {
          setMessage("Subiendo foto " + (count + 1) + " de " + rows.length);
          item = await copyPhoto(row);
        } else if (dialog.current.open && photo && method !== "DELETE") {
          item = { ...row, image: await uploadPhoto(photo) };
        }
        await save(method, item);
        count++;
      }
      dialog.current.close();
      if (method === "POST") setQuery("");
      setMessage(method === "DELETE" ? "Perfume eliminado." : "Cambios guardados.");
    } catch (error) {
      setMessage("");
      setFailure((count ? "Se guardaron " + count + " cambios. " : "") + error.message);
    } finally {
      if (count) router.refresh();
      setSaving(false);
    }
  }

  return (
    <main className="admin-shell">
      <section className="admin-hero">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Perfumes</h1>
          <p className="hero__text">{items.length} productos · {items.filter(row => row.available).length} disponibles</p>
        </div>
        <a className="admin-link" href="/">Ver catálogo</a>
      </section>
      {localPhotos.length > 0 && <button className="save-button" disabled={locked || changed.length > 0}
        onClick={() => submit("PATCH", localPhotos, true)}>Subir fotos locales a Supabase ({localPhotos.length})</button>}
      <section className="admin-tools">
        <label className="search">
          <span>Buscar producto</span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nombre o línea" />
        </label>
        <Logout />
        <button className="save-button" disabled={locked} onClick={() => edit(blank)}>+ Agregar perfume</button>
        {changed.length > 0 && <button className="save-button" disabled={locked}
          onClick={() => submit("PATCH", changed.map(item => ({ ...item, price: prices[item.id] })))}>
          {saving ? "Guardando…" : "Guardar precios (" + changed.length + ")"}
        </button>}
        {failure && <p className="admin-message" role="alert">{failure}</p>}
        {message && <p className="admin-message" role="status">{message}</p>}
      </section>
      <section className="price-table" aria-label="Productos">
        {!filtered.length && <p>No hay perfumes para mostrar.</p>}
        {filtered.map(item => (
          <article className="price-row" key={item.id}>
            <img src={item.image} alt="" loading="lazy" />
            <div>
              <strong>{item.name}</strong>
              <span>{item.line}{!item.available && " · Agotado"}</span>
            </div>
            <label>
              <span>Precio en pesos</span>
              <input type="number" min="0" step="1" disabled={locked} value={prices[item.id] ?? item.price}
                onChange={event => {
                  const next = { ...prices, [item.id]: event.target.value };
                  if (event.target.value === String(item.price)) delete next[item.id];
                  setPrices(next);
                  setMessage("");
                }} />
            </label>
            <button className="save-button" disabled={locked} onClick={() => edit(item)}>Editar</button>
          </article>
        ))}
      </section>
      <dialog ref={dialog} className="product-editor" aria-labelledby="editor-title"
        onCancel={event => saving && event.preventDefault()} onClose={() => setFailure("")}>
        <form onSubmit={event => {
          event.preventDefault();
          submit(draft.id ? "PATCH" : "POST", [draft]);
        }}>
          <h2 id="editor-title">{draft.id ? "Editar perfume" : "Nuevo perfume"}</h2>
          {Object.entries(labels).map(([field, label]) => (
            <label className="search" key={field}>
              <span>{label}</span>
              <input required type={field === "price" ? "number" : "text"} min="0" max="2147483647"
                maxLength={150} disabled={saving}
                value={draft[field]} onChange={event => setDraft({ ...draft, [field]: event.target.value })} />
            </label>
          ))}
          <label className="search">
            <span>{draft.id ? "Cambiar foto (opcional)" : "Foto obligatoria"} · Máx. 5 MB</span>
            <input ref={picker} required={!draft.id} type="file" accept="image/jpeg,image/png,image/webp" disabled={saving}
              onChange={event => setPhoto(event.target.files[0] ?? null)} />
          </label>
          <label><input type="checkbox" checked={draft.available} disabled={saving}
            onChange={event => setDraft({ ...draft, available: event.target.checked })} /> Disponible</label>

          {failure && <p role="alert">{failure}</p>}
          <footer>
            {draft.id && <button type="button" disabled={saving} onClick={() => submit("DELETE", [draft])}>Eliminar</button>}
            <button type="button" disabled={saving} onClick={() => dialog.current.close()}>Cancelar</button>
            <button className="save-button" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
          </footer>
        </form>
      </dialog>
    </main>
  );
}

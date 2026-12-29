import { adminAccess, mutatePerfume, readPerfumes } from "../../../lib/perfumes";

const error = (message, status) => Response.json({ error: message }, { status });

export async function GET() {
  try {
    return Response.json({ perfumes: await readPerfumes() });
  } catch {
    return error("No se pudo cargar el catálogo.", 503);
  }
}

function validImage(value) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "") + "/storage/v1/object/public/perfumes/";
  return typeof value === "string" && value.startsWith(base) &&
    /^[a-f0-9-]{36}\.(jpeg|png|webp)$/.test(value.slice(base.length));
}

function validFields({ name, line, price, available }) {
  return [name, line].every(value =>
    typeof value === "string" && value.trim() && value.length <= 150
  ) && Number.isInteger(price) && price >= 0 && price <= 2147483647 &&
    typeof available === "boolean";
}

async function change(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return error("Se requiere JSON.", 415);
  }
  if (await adminAccess() !== "admin") return error("Ingresá con una cuenta administradora.", 403);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return error("Solicitud inválida.", 400);
  const { method } = request;
  const { id, version, name, line, price, image, available } = body;
  if (method !== "POST" && ![id, version].every(n => Number.isInteger(n) && n > 0 && n <= 2147483647)) {
    return error("Identificador o versión inválidos.", 400);
  }
  let fields;
  if (method !== "DELETE") {
    if (!validFields(body)) return error("Revisá el nombre, la línea y el precio.", 400);
    if ((method === "POST" || image !== undefined) && !validImage(image)) {
      return error("Seleccioná una foto de tu dispositivo.", 400);
    }
    fields = { name: name.trim(), line: line.trim(), price, available };
    if (image !== undefined) fields.image = image;
  }
  try {
    const perfume = await mutatePerfume(method, { id, version }, fields);
    if (!perfume) return error("El producto cambió o se eliminó. Recargá el panel.", 409);
    return Response.json({ perfume }, { status: method === "POST" ? 201 : 200 });
  } catch {
    return error("No se pudo confirmar el cambio. Recargá el panel antes de reintentar.", 503);
  }
}

export { change as POST, change as PATCH, change as DELETE };

import { readFile } from "node:fs/promises";
import { createClient } from "../utils/supabase/server";

const columns = "position,id,name,line,price,image,available,version";
export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export async function adminAccess() {
  if (!configured) return "missing";
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.sub) return "login";
  const result = await db.from("perfume_admins").select("user_id").eq("user_id", data.claims.sub).maybeSingle();
  if (result.error) return "setup";
  return result.data ? "admin" : "denied";
}

async function preview() {
  const items = JSON.parse(await readFile("data/perfumes.json", "utf8"));
  return items.map(({ variant, ...item }) => ({ ...item, available: true, version: 1 }));
}

export async function readPerfumes(allowPreview = true) {
  if (!configured && allowPreview) return preview();
  const db = await createClient();
  const items = [];
  while (true) {
    const { data, error } = await db.from("perfumes")
      .select(columns)
      .gt("position", items.at(-1)?.position ?? 0).order("position").limit(500);
    if (error?.code === "PGRST205" && allowPreview) return preview();
    if (error) throw error;
    items.push(...data);
    if (data.length < 500) return items;
  }
}

export async function mutatePerfume(method, { id, version }, fields) {
  const db = await createClient();
  const table = db.from("perfumes");
  let query;
  if (method === "POST") query = table.insert(fields);
  else {
    query = method === "DELETE" ? table.delete() : table.update({ ...fields, version: version + 1 });
    query = query.eq("id", id).eq("version", version);
  }
  const { data, error } = await query.select(columns).maybeSingle();
  if (error) throw error;
  return data;
}

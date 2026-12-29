import AdminPanel from "./panel";
import { Access } from "./access";
import { adminAccess, readPerfumes } from "../../lib/perfumes";

export const metadata = { title: "Administrar perfumes", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await adminAccess();
  if (access !== "admin") return <Access status={access} />;
  return <AdminPanel initialPerfumes={await readPerfumes(false)} />;
}

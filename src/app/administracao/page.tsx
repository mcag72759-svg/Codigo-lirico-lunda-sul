import { redirect } from "next/navigation";

export const metadata = {
  title: "Administração — Código Lírico",
  robots: { index: false, follow: false },
};

export default function AdministrationPortalPage() {
  redirect("/admin/publicar");
}

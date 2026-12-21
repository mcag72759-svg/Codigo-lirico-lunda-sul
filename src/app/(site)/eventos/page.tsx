import { redirect } from "next/navigation";

export const metadata = {
  title: "Eventos",
  description: "Consulta eventos e actividades culturais da comunidade criativa.",
};

export default function EventosPage(): never {
  redirect("/oportunidades?tipo=evento");
}

import { redirect } from "next/navigation";

export default function EventosPage(): never {
  redirect("/oportunidades?tipo=evento");
}

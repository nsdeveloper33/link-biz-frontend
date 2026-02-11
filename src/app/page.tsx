import { redirect } from "next/navigation";

export default function Home() {
  // Root path just sends users to login; dashboard will redirect if already authed.
  redirect("/login");
}


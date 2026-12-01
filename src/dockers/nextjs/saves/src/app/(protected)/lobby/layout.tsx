import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function LobbyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const accessToken = (await cookies()).get("accessToken")?.value;
  if (!accessToken) {
    redirect("/auth/signin?callbackUrl=%2Flobby");
  }

  return children;
}

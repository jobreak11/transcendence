import { cookies } from "next/headers";
import React from "react";
import { redirect } from "next/navigation";
import NotificationPopup from "../notificationPopup";
import GlobalChat from "./globalChat";
import { MainSocketProvider } from "./_context/useMainSocket";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  // proxy.ts (Step 6) already verified/refreshed this token and injected it into request.cookies!
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken) {
    redirect("/auth/signin");
  }

  return (
    <MainSocketProvider accessToken={accessToken}>
      <NotificationPopup />
      <GlobalChat />
      <main>{children}</main>
    </MainSocketProvider>
  );
}

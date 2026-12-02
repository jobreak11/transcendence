"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export default function GlobalChat() {
  const t = useTranslations("lobby");
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  if (pathname === "/game") return null;

  return (
    <aside
      aria-label={t("globalChatTitle")}
      className={`fixed bottom-4 left-4 z-40 flex w-[40vw] flex-col overflow-hidden rounded-lg border border-[#7E090B] bg-[#B23441] font-sans text-white shadow-2xl transition-[height] ${
        isOpen ? "h-[50vh]" : "h-[4vh]"
      }`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="global-chat-panel"
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-12 w-full items-center justify-between border-b-[1.5px] border-[#1D1D1D] bg-[#7E090B] px-4 text-left text-sm font-semibold hover:bg-[#B23441] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD700]"
      >
        <span>{t("globalChatTitle")}</span>
        <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
      </button>
      <div
        id="global-chat-panel"
        aria-hidden={!isOpen}
        hidden={!isOpen}
        className="flex-1 bg-[#1D1D1D]"
      >
        {t("globalChatPlaceholder")}
      </div>
    </aside>
  );
}

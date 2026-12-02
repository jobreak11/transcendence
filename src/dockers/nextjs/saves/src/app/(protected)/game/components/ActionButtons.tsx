import { useState } from "react";
import { useTranslations } from "next-intl";

type PokerAction = "FOLD" | "CHECK" | "CALL" | "RAISE";

interface ActionButtonsProps {
  disabled: boolean;
  callAmount: number;
  stack: number;
  onAction: (action: PokerAction, amount?: number) => void;
}

export default function ActionButtons({
  disabled,
  callAmount,
  stack,
  onAction,
}: ActionButtonsProps) {
  const t = useTranslations("game");
  const [showRaiseOptions, setShowRaiseOptions] = useState(false);
  const [raiseAmount, setRaiseAmount] = useState(() =>
    String(Math.min(100, Math.max(stack, 1))),
  );
  const parsedRaiseAmount = Number(raiseAmount);
  const isRaiseAmountValid =
    Number.isSafeInteger(parsedRaiseAmount)
    && parsedRaiseAmount >= 1
    && parsedRaiseAmount <= stack;
  const selectedRaiseAmount = Math.min(
    Math.max(Number.isFinite(parsedRaiseAmount) ? parsedRaiseAmount : 1, 1),
    Math.max(stack, 1),
  );

  const submitRaise = () => {
    if (!isRaiseAmountValid) return;
    onAction("RAISE", parsedRaiseAmount);
    setShowRaiseOptions(false);
  };

  const submitAllIn = () => {
    if (stack < 1) return;
    if (callAmount >= stack) {
      onAction("CALL");
    } else {
      onAction("RAISE", stack);
    }
    setShowRaiseOptions(false);
  };

  return (
    <div className="fixed bottom-[3vh] right-[3vw] z-70 flex flex-col items-end gap-[1.5vh]">
      {showRaiseOptions && (
        <div className="flex w-[min(90vw,25rem)] flex-col gap-3 rounded-xl border border-blue-300/30 bg-neutral-950 p-4 shadow-xl">
          <div className="flex flex-col gap-2 text-sm text-white">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="raise-amount">{t("additionalChips")}</label>
              <input
                id="raise-amount"
                type="number"
                min={1}
                max={stack}
                step={1}
                value={raiseAmount}
                onChange={(event) => setRaiseAmount(event.target.value)}
                disabled={disabled || stack < 1}
                className="w-24 rounded border border-white/30 bg-neutral-900 px-2 py-1 text-right font-bold tabular-nums text-white disabled:opacity-50"
              />
            </div>
            <input
              type="range"
              min={1}
              max={Math.max(stack, 1)}
              step={1}
              value={selectedRaiseAmount}
              onChange={(event) => setRaiseAmount(event.target.value)}
              disabled={disabled || stack < 1}
              aria-label={t("additionalChips")}
              className="w-full accent-amber-400 disabled:opacity-50"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={submitRaise}
              disabled={disabled || !isRaiseAmountValid}
              className="flex-1 rounded bg-amber-500 py-2 font-extrabold uppercase text-neutral-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("confirmRaise")}
            </button>
            <button
              type="button"
              onClick={submitAllIn}
              disabled={disabled || stack < 1}
              className="flex-1 rounded border border-red-400 bg-red-700 py-2 font-extrabold uppercase text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("allIn")}
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-[1vw]">
        <button
          type="button"
          onClick={() => onAction("FOLD")}
          disabled={disabled}
          className="px-[2.2vw] py-[1.2vh] text-[1.2vw] bg-red-500 font-bold uppercase text-white transition-all hover:bg-red-300 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("fold")}
        </button>

        <button
          type="button"
          onClick={() => onAction(callAmount > 0 ? "CALL" : "CHECK")}
          disabled={disabled}
          className="px-[2.2vw] py-[1.2vh] text-[1.2vw] bg-green-700 font-bold uppercase text-white transition-all hover:bg-green-400 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {callAmount > 0
            ? `${t("call")} ${callAmount}`
            : t("check")}
        </button>

        <button
          type="button"
          onClick={() => setShowRaiseOptions((visible) => !visible)}
          disabled={disabled}
          className="px-[2.2vw] py-[1.2vh] text-[1.2vw] bg-blue-600 font-bold uppercase text-white transition-all hover:bg-sky-400 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {showRaiseOptions ? t("cancelRaise") : t("raise")}
        </button>
      </div>
      {!disabled && <p className="text-xs text-white/70">{t("yourTurn")}</p>}
    </div>
  );
}

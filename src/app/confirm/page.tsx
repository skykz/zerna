"use client";
import { useState, useEffect, useRef } from "react";
import {
  ScanLine,
  Check,
  CreditCard,
  Gift,
  Smartphone,
  CircleX,
} from "lucide-react";
import { Scanner } from "./scanner";
import { Logo } from "../controls";
import {
  methods,
  money,
  requestBill,
  type Bill,
  type Provider,
} from "../../payments";

export default function Confirm() {
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [bill, setBill] = useState<Bill>();
  const [provider, setProvider] = useState<Provider>("Kaspi");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const initialized = useRef(false);

  async function send(action: string, digits: string) {
    setBusy(true);
    setError("");
    try {
      const result = await requestBill({
        action,
        code: digits,
        id: bill?.id,
        provider: bill?.amount ? provider : undefined,
      });
      setBill(result);
    } catch (e) {
      setError(
        e instanceof Error &&
          !(e instanceof TypeError) &&
          !(e instanceof SyntaxError)
          ? e.message
          : "Нет связи с кассой. Повторите попытку.",
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const digits = location.hash.slice(1);
    if (/^\d{6}$/.test(digits)) {
      setCode(digits);
      void send("lookup", digits);
    }
  }, []);

  useEffect(() => {
    const reload = () => location.reload();
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, []);

  const approved = bill?.state === "approved";
  return (
    <main className="center">
      <section className="panel text-center">
        <Logo />
        {scanning ? (
          <Scanner
            onClose={(digits, message) => {
              setScanning(false);
              setError(message ?? "");
              if (digits) {
                setCode(digits);
                void send("lookup", digits);
              }
            }}
          />
        ) : !bill ? (
          <form
            className="mt-7"
            onSubmit={(e) => {
              e.preventDefault();
              void send("lookup", code);
            }}
          >
            <h1>Подтверждение покупки</h1>
            <button
              className="primary mt-6"
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                setScanning(true);
              }}
            >
              <ScanLine size={23} /> Сканировать QR-код
            </button>
            <div className="flex items-center gap-3 mt-5 text-sm text-stone-600">
              <span className="h-px flex-1 bg-stone-200" />
              или введите 6 цифр
              <span className="h-px flex-1 bg-stone-200" />
            </div>
            <input
              className="name text-center tracking-[.26em]"
              aria-label="Код покупки"
              placeholder="000000"
              inputMode="numeric"
              autoComplete="off"
              value={code}
              disabled={busy}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
            <button
              className={
                code.length === 6 ? "primary" : "secondary w-full min-h-14"
              }
              disabled={code.length !== 6 || busy}
            >
              {busy ? "Ищем заказ…" : "Открыть заказ"}
            </button>
          </form>
        ) : bill.state === "waiting" ? (
          <>
            <h1 className="mt-7">Ваш заказ</h1>
            <div className="tile my-5">
              <p>
                Чашек: {bill.count} · В подарок: {bill.gifts}
              </p>
              <p className="text-3xl mt-2 font-extrabold">
                {money(bill.amount)}
              </p>
            </div>
            {bill.amount > 0 ? (
              <>
                <p className="text-sm mb-3 font-semibold">
                  Тестовая оплата · Без списания денег
                </p>
                <div className="grid grid-cols-2 gap-2 mb-5">
                  {methods.map((m, i) => (
                    <button
                      disabled={busy}
                      key={m}
                      className="secondary method"
                      aria-pressed={provider === m}
                      onClick={() => setProvider(m)}
                    >
                      {i ? <CreditCard size={20} /> : <Smartphone size={20} />}
                      {m}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="sub mb-4">Оплата не нужна</p>
            )}
            <button
              className="primary"
              disabled={busy}
              onClick={() => send("pay", code)}
            >
              {busy ? (
                "Проверяем…"
              ) : bill.amount ? (
                "Подтвердить покупку"
              ) : (
                <>
                  <Gift size={20} />
                  Подтвердить подарок
                </>
              )}
            </button>
            {!!bill.amount && (
              <button
                className="w-full mt-2 text-sm text-stone-600"
                disabled={busy}
                onClick={() => send("decline", code)}
              >
                Имитировать отказ банка
              </button>
            )}
          </>
        ) : (
          <>
            {approved ? (
              <Check className="mx-auto mt-6 text-emerald-700" size={48} />
            ) : (
              <CircleX className="mx-auto mt-6 text-orange-700" size={44} />
            )}
            <h1 className="mt-3">
              {approved
                ? "Заказ подтверждён"
                : bill.state === "declined"
                  ? "Оплата отклонена"
                  : bill.state === "expired"
                    ? "Код истёк"
                    : "Заказ отменён"}
            </h1>
            <p className="sub">
              {approved
                ? bill.amount
                  ? `${bill.provider} · ${money(bill.amount)} · Тестовая оплата`
                  : "Подарок · 0 ₸"
                : "Попросите новый код у бариста."}
            </p>
            {!!bill.amount && <p className="sub">Деньги не списаны</p>}
          </>
        )}
        {error && (
          <p className="error mt-4" role="alert">
            {error}
          </p>
        )}
        {bill && (
          <a className="guest-link" href="/confirm">
            Ввести другой код
          </a>
        )}
      </section>
    </main>
  );
}

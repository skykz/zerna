"use client";
import { useState, useEffect, useRef } from "react";
import {
  ScanLine,
  ChevronLeft,
  ChevronRight,
  Check,
  CreditCard,
  Gift,
  Smartphone,
  CircleX,
} from "lucide-react";
import { Scanner } from "./scanner";
import { Header, Cup } from "../controls";
import {
  methods,
  money,
  requestBill,
  type Bill,
  type Provider,
} from "../../payments";

export default function Confirm() {
  const [guestOnly, setGuestOnly] = useState(false);
  const [manual, setManual] = useState(false);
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
    setGuestOnly(location.port === "3151" && location.protocol === "http:");
    const digits = location.hash.slice(1);
    if (/^\d{6}$/.test(digits)) {
      setManual(true);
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
  const home = !bill && !manual && !scanning;
  function scan() {
    setError("");
    setScanning(true);
  }

  return (
    <>
      <Header guest>{guestOnly ? <span>Гостю</span> : undefined}</Header>
      <main className={home ? "hero" : "center"}>
        {home ? (
          <section className="hero-inner">
            <h1>Подтвердите покупку</h1>
            <p className="lead">Каждый шестой кофе в подарок.</p>
            <div className="actions">
              <button className="primary" onClick={scan}>
                <ScanLine size={21} />
                Сканировать QR-код
              </button>
              <button
                className="outline-action"
                onClick={() => {
                  setManual(true);
                  setError("");
                }}
              >
                Ввести код
              </button>
            </div>
            <Cup />
          </section>
        ) : (
          <section className="panel">
            {scanning ? (
              <Scanner
                onClose={(digits, message) => {
                  setScanning(false);
                  setManual(true);
                  setError(message ?? "");
                  if (digits) {
                    setCode(digits);
                    void send("lookup", digits);
                  }
                }}
              />
            ) : !bill ? (
              <form
                className="manual"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy && code.length === 6) void send("lookup", code);
                }}
              >
                <button
                  type="button"
                  className="back"
                  disabled={busy}
                  onClick={() => {
                    setManual(false);
                    setError("");
                    setCode("");
                    history.replaceState(history.state, "", location.pathname);
                  }}
                >
                  <ChevronLeft />
                  Назад
                </button>
                <h1>Код покупки</h1>
                <p className="sub">Введите 6 цифр с экрана бариста.</p>
                <input
                  className="name code-entry"
                  aria-label="Код покупки"
                  placeholder="000000"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus={!busy && !error}
                  value={code}
                  disabled={busy}
                  onChange={(e) => {
                    setError("");
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                />
                {error && (
                  <p className="error mb-4" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="primary"
                  disabled={busy || code.length !== 6}
                >
                  {busy ? "Ищем заказ…" : "Открыть заказ"}
                </button>
                <button
                  type="button"
                  className="guest-link"
                  disabled={busy}
                  onClick={scan}
                >
                  <ScanLine size={19} />
                  Сканировать QR-код
                </button>
              </form>
            ) : bill.state === "waiting" ? (
              <>
                <h1>Ваш заказ</h1>
                <div className="receipt">
                  <div>
                    <span>Всего чашек</span>
                    <b>{bill.count}</b>
                  </div>
                  <div>
                    <span>В подарок</span>
                    <b>{bill.gifts}</b>
                  </div>
                  <div className="total">
                    <span>К оплате</span>
                    <b>{money(bill.amount)}</b>
                  </div>
                </div>
                {bill.amount > 0 ? (
                  <fieldset disabled={busy}>
                    <legend>Способ оплаты</legend>
                    <div className="methods">
                      {methods.map((method, i) => (
                        <button
                          key={method}
                          className="method"
                          aria-pressed={provider === method}
                          onClick={() => setProvider(method)}
                        >
                          {i ? <CreditCard /> : <Smartphone />}
                          {method}
                        </button>
                      ))}
                    </div>
                    <p className="note">Тестовая оплата · Без списания денег</p>
                  </fieldset>
                ) : (
                  <p className="note">Оплата не нужна</p>
                )}
                {error && (
                  <p className="error mb-3" role="alert">
                    {error}
                  </p>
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
                    className="demo"
                    disabled={busy}
                    onClick={() => send("decline", code)}
                  >
                    Имитировать отказ банка
                  </button>
                )}
              </>
            ) : (
              <>
                <div className={approved ? "result success" : "result failure"}>
                  {approved ? <Check /> : <CircleX />}
                </div>
                <h1>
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
            {bill && (
              <button
                className="guest-link"
                disabled={busy}
                onClick={() => {
                  history.replaceState(history.state, "", location.pathname);
                  setCode("");
                  setBill(undefined);
                  setError("");
                  setManual(true);
                  setProvider("Kaspi");
                }}
              >
                Ввести другой код
                <ChevronRight size={17} />
              </button>
            )}
          </section>
        )}
      </main>
    </>
  );
}

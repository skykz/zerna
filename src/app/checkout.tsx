import { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Gift, Clock3, CircleX } from "lucide-react";
import { money, requestBill, type Bill } from "../payments";

export function Checkout({
  ticket,
  origin,
  back,
  complete,
}: {
  ticket: Pick<Bill, "code" | "id">;
  origin: string;
  back: () => void;
  complete: (bill: Bill) => void;
}) {
  const [bill, setBill] = useState<Bill>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const attempted = useRef(false);
  const [missing, setMissing] = useState(false);
  const done = bill && bill.state !== "waiting";

  useEffect(() => {
    if (done || busy || missing) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await requestBill({ ...ticket, action: "status" });
        if (stopped) return;
        setBill(result);
        setError("");
        setNow(Date.now());
      } catch (e) {
        if (stopped) return;
        if (
          e instanceof Error &&
          !(e instanceof TypeError) &&
          !(e instanceof SyntaxError)
        ) {
          setMissing(true);
          setError(e.message);
          return;
        }
        setError("Нет связи с кассой. Повторяем проверку…");
      }
      timer = setTimeout(poll, 1200);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [ticket, done, busy, missing]);

  useEffect(() => {
    if (bill?.state === "approved" && !bill.gifts && !attempted.current) {
      attempted.current = true;
      complete(bill);
    }
  }, [bill, complete]);

  async function cancel() {
    setBusy(true);
    try {
      const result = await requestBill({ ...ticket, action: "cancel" });
      if (result.state === "cancelled") back();
      else setBill(result);
      setError("");
    } catch {
      setError("Не удалось отменить. Проверьте связь и повторите.");
    } finally {
      setBusy(false);
    }
  }

  const url = origin + "/confirm";
  const seconds = bill
    ? Math.max(0, Math.ceil((bill.expires - now) / 1000))
    : 0;
  return (
    <>
      {error && (
        <p role="alert" className="error mb-3">
          {error}
        </p>
      )}
      {missing ? (
        <button className="secondary w-full" onClick={back}>
          Вернуться к заказу
        </button>
      ) : !bill ? (
        <p role="status">Проверяем заказ…</p>
      ) : bill.state === "waiting" ? (
        <>
          <h1>Подтверждение гостя</h1>
          <p className="sub">
            Чашек: {bill.count} · В подарок: {bill.gifts}
          </p>
          <p className="amount">
            {bill.amount
              ? `Тестовая оплата · ${money(bill.amount)}`
              : "Без оплаты"}
          </p>
          <div className="qr-area">
            <QRCodeSVG
              value={url + "#" + ticket.code}
              title="QR-код покупки"
              size={240}
              level="M"
              marginSize={4}
              fgColor="#101013"
              className="qr-image"
            />
            <div>
              <p>Сканируйте QR или введите код на странице</p>
              <a
                className="qr-link"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
              >
                {url.replace(/^https?:\/\//, "")}
              </a>
              <div className="digits" aria-label="Код покупки">
                {ticket.code}
              </div>
              <p className="timer" role="status">
                <Clock3 size={16} /> Ждём подтверждения ·{" "}
                {Math.floor(seconds / 60)}:
                {String(seconds % 60).padStart(2, "0")}
              </p>
            </div>
          </div>
          <button
            className="guest-link cancel"
            disabled={busy}
            onClick={cancel}
          >
            Отменить заказ
          </button>
        </>
      ) : bill.state === "approved" ? (
        <>
          <div className="result success">
            <Check />
          </div>
          <h1>Гость подтвердил заказ</h1>
          <p className="sub mb-5">
            {bill.amount
              ? `${bill.provider} · ${money(bill.amount)} · Тестовая оплата`
              : "Без оплаты"}
          </p>
          <button className="primary" onClick={() => complete(bill)}>
            {bill.gifts ? (
              <>
                <Gift />
                Выдать бесплатный кофе{bill.gifts > 1 && " × " + bill.gifts}
              </>
            ) : (
              "Сохранить заказ"
            )}
          </button>
        </>
      ) : (
        <>
          <div className="result failure">
            <CircleX />
          </div>
          <h1>
            {bill.state === "declined"
              ? "Оплата отклонена"
              : bill.state === "expired"
                ? "Код истёк"
                : "Заказ отменён"}
          </h1>
          <p className="sub mb-6">Визит и бонусы не учтены.</p>
          <button className="primary" onClick={back}>
            Вернуться к заказу
          </button>
        </>
      )}
    </>
  );
}

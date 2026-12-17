"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChartNoAxesColumn,
  Check,
  Coffee,
  Gift,
  LogOut,
  Minus,
  Plus,
  Users,
  Footprints,
} from "lucide-react";
import { logout } from "./actions";
import { Logo, Pad } from "./controls";
import {
  digits,
  formatPhone,
  order,
  readGuests,
  type Guests,
  type Guest,
} from "../loyalty";

const storageKey = "zerna.guests.v1";
type Screen = "phone" | "register" | "order" | "done" | "stats";

function Stats({ guests }: { guests: Guests }) {
  const all = Object.values(guests);
  const total = (key: "cups" | "gifts" | "visits") =>
    all.reduce((sum, g) => sum + g[key], 0);
  const items = [
    { icon: Users, label: "Гостей", count: all.length },
    { icon: Footprints, label: "Визитов", count: total("visits") },
    {
      icon: Coffee,
      label: "Оплачено чашек",
      count: total("cups") - total("gifts"),
    },
    { icon: Gift, label: "Выдано в подарок", count: total("gifts") },
  ];
  return (
    <>
      <h1>Статистика</h1>
      <p className="sub">За всё время в этом браузере</p>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {items.map(({ icon: Icon, label, count }) => (
          <div className="tile" key={label}>
            <dt>
              <Icon className="mb-3" />
              {label}
            </dt>
            <dd className="text-3xl font-extrabold">{count}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Stamps({ guest }: { guest: Guest }) {
  const progress = guest.cups % 6;
  return (
    <div className="tile my-5">
      <div
        className="flex items-center justify-between gap-1"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={
              "stamp " + (i < progress ? "earned" : i === 5 ? "gift" : "")
            }
          >
            {i === 5 ? <Gift /> : <Coffee />}
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm font-bold">
        {progress === 5
          ? "Следующий кофе бесплатно"
          : `До подарка ещё ${5 - progress} ${progress === 0 ? "чашек" : progress === 4 ? "чашка" : "чашки"}`}
      </p>
    </div>
  );
}

export default function Counter() {
  const [screen, setScreen] = useState<Screen>("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [count, setCount] = useState(1);
  const [guests, setGuests] = useState<Guests>({});
  const [error, setError] = useState("");
  const [savedGifts, setSavedGifts] = useState(0);
  const phoneInput = useRef<HTMLInputElement>(null);
  const guest = guests[phone];
  const next = guest && order(guest, count);
  const gifts = guest ? next.gifts - guest.gifts : 0;

  function go(target: Screen) {
    setScreen(target);
    setError("");
    setCount(1);
    if (target === "phone" || target === "stats") {
      setPhone("");
      setName("");
    }
  }

  useEffect(() => {
    if (screen === "phone") phoneInput.current?.focus();
  }, [screen]);

  function load() {
    try {
      const data = readGuests(localStorage.getItem(storageKey));
      setGuests(data);
      return data;
    } catch {
      setError(
        "Не удалось прочитать данные. Проверьте доступ к хранилищу браузера и повторите попытку.",
      );
    }
  }

  function save(value: Guest, target: Screen) {
    const data = load();
    if (!data) return;
    if (JSON.stringify(data[phone]) !== JSON.stringify(guest)) {
      go("phone");
      setError("Карточка изменилась. Найдите гостя ещё раз.");
      return;
    }
    const updated = { ...data, [phone]: value };
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      setError(
        "Не удалось сохранить. Проверьте свободное место и доступ к хранилищу браузера.",
      );
      return;
    }
    setGuests(updated);
    setSavedGifts(gifts);
    go(target);
  }

  function changePhone(raw: string) {
    setError("");
    setPhone(digits(raw));
  }

  return (
    <div className="workspace">
      <header className="flex items-center justify-between">
        <Logo />
        <nav className="flex items-center gap-2">
          <button
            className="secondary"
            onClick={() => {
              if (screen === "stats") go("phone");
              else if (load()) go("stats");
            }}
          >
            {screen === "stats" ? (
              <>
                <Coffee size={20} />
                Касса
              </>
            ) : (
              <>
                <ChartNoAxesColumn size={20} />
                Статистика
              </>
            )}
          </button>
          <form action={logout}>
            <button className="secondary" aria-label="Выйти" title="Выйти">
              <LogOut size={20} />
            </button>
          </form>
        </nav>
      </header>

      <main className="center">
        <section
          className={
            "panel text-center " + (screen === "phone" ? "search" : "wide")
          }
        >
          {error && (
            <p role="alert" className="error mb-4">
              {error}
            </p>
          )}
          {screen === "phone" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (phone.length !== 10) return;
                const data = load();
                if (data) go(data[phone] ? "order" : "register");
              }}
            >
              <h1>Телефон гостя</h1>
              <label className="phone">
                +7
                <input
                  type="tel"
                  aria-label="Телефон гостя"
                  inputMode="none"
                  autoComplete="off"
                  ref={phoneInput}
                  value={formatPhone(phone)}
                  placeholder="(000) 000-00-00"
                  onKeyDown={(e) => {
                    if (
                      e.key === "Backspace" &&
                      e.currentTarget.selectionStart ===
                        e.currentTarget.value.length &&
                      e.currentTarget.selectionStart ===
                        e.currentTarget.selectionEnd
                    ) {
                      e.preventDefault();
                      changePhone(phone.slice(0, -1));
                    }
                  }}
                  onChange={(e) => changePhone(e.target.value)}
                />
              </label>
              <Pad
                label="Найти гостя"
                ready={phone.length === 10}
                onPress={(n) => {
                  if (!n || phone.length < 10)
                    changePhone(n ? phone + n : phone.slice(0, -1));
                  phoneInput.current?.focus();
                }}
              />
            </form>
          )}
          {screen === "stats" && <Stats guests={guests} />}
          {(screen === "register" || screen === "order") && (
            <button onClick={() => go("phone")} className="back">
              <ArrowLeft size={18} />
              Назад
            </button>
          )}
          {screen === "register" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim())
                  save(
                    { name: name.trim(), visits: 0, cups: 0, gifts: 0 },
                    "order",
                  );
              }}
            >
              <h1>Новый гость</h1>
              <p className="sub">+7 {formatPhone(phone)}</p>
              <input
                className="name"
                aria-label="Имя гостя"
                placeholder="Имя гостя"
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="primary" disabled={!name.trim()}>
                Создать карточку
              </button>
            </form>
          )}
          {guest && (screen === "order" || screen === "done") && (
            <>
              {screen === "done" && (
                <div
                  role="status"
                  className="mb-4 flex items-center justify-center gap-2 font-bold text-emerald-800"
                >
                  <Check />
                  Заказ учтён{savedGifts > 0 && " · В подарок: " + savedGifts}
                </div>
              )}
              <h1 className="wrap-anywhere">{guest.name}</h1>
              <p className="sub">
                +7 {formatPhone(phone)} · Визитов: {guest.visits}
              </p>
              <Stamps guest={guest} />
              {screen === "done" ? (
                <button className="primary" onClick={() => go("phone")}>
                  Следующий гость
                </button>
              ) : (
                <>
                  <p className="font-medium">Всего чашек в заказе</p>
                  <div className="my-3 flex items-center justify-center gap-4">
                    <button
                      className="secondary step"
                      disabled={count <= 1}
                      onClick={() => setCount(count - 1)}
                      aria-label="Уменьшить"
                    >
                      <Minus />
                    </button>
                    <output className="min-w-14 text-3xl font-bold">
                      {count}
                    </output>
                    <button
                      className="secondary step"
                      onClick={() => setCount(count + 1)}
                      aria-label="Увеличить"
                    >
                      <Plus />
                    </button>
                  </div>
                  <p className="sub mb-5">
                    К оплате: {count - gifts} · В подарок: {gifts}
                  </p>
                  <button
                    className="primary checkout"
                    onClick={() => save(next, "done")}
                  >
                    {gifts ? (
                      <>
                        <Gift size={21} />
                        Выдать бесплатный кофе{gifts > 1 && " × " + gifts}
                      </>
                    ) : (
                      "Подтвердить заказ"
                    )}
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

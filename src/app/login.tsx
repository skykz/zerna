"use client";
import { useRef, useState, useTransition } from "react";
import { login } from "./actions";
import { ChevronRight } from "lucide-react";
import { Header, Cup, Pad } from "./controls";

export default function Login() {
  const input = useRef<HTMLInputElement>(null);
  const [length, setLength] = useState(0);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function change(value: string) {
    const el = input.current!;
    el.value = value.replace(/\D/g, "").slice(0, 4);
    setLength(el.value.length);
    setError("");
  }

  return (
    <>
      <Header />
      <main className="center split">
        <Cup />
        <form
          className="panel login text-center"
          onSubmit={(event) => {
            event.preventDefault();
            if (pending || length !== 4) return;
            const data = new FormData(event.currentTarget);
            change("");
            start(async () => {
              try {
                setError((await login(data)) || "");
              } catch {
                setError("Нет связи. Повторите вход.");
              }
            });
          }}
        >
          <h1 className="pin-title">
            {pending ? "Проверяем…" : "Введите PIN-код"}
          </h1>
          <label className="dots">
            <input
              autoFocus
              name="pin"
              type="password"
              inputMode="none"
              autoComplete="off"
              aria-label="PIN-код"
              disabled={pending}
              ref={input}
              onChange={(e) => change(e.target.value)}
            />
            {[0, 1, 2, 3].map((i) => (
              <span className={i < length ? "filled" : ""} key={i} />
            ))}
          </label>
          {error && (
            <p className="error mb-4" role="alert">
              {error}
            </p>
          )}
          <Pad
            ready={length === 4}
            disabled={pending}
            label="Войти"
            onPress={(n) => {
              const el = input.current!;
              change(n ? el.value + n : el.value.slice(0, -1));
              el.focus();
            }}
          />
          <a className="guest-link" href="/confirm">
            Подтвердить покупку <ChevronRight size={17} />
          </a>
        </form>
      </main>
    </>
  );
}

import { ArrowRight, Delete } from "lucide-react";

export function Logo() {
  return (
    <div className="logo flex items-center justify-center">
      <span className="sr-only">Зёрна</span>
      <svg
        viewBox="0 0 185 56"
        aria-hidden="true"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Кофейное зерно с ростком */}
        <g stroke="#35251c" strokeWidth="2.6">
          <path fill="#6ca952" d="M32 14Q32 2 48 3Q46 17 32 14Z" />
          <path fill="#a5cb61" d="M32 14Q22 15 19 5Q31 3 32 14Z" />
          <path
            fill="#b86537"
            d="M44 16C54 25 47 44 33 51C20 58 5 51 4 38C2 20 29 3 44 16Z"
          />
          <path
            fill="#e79b55"
            d="M39 13C29 11 20 18 20 28S19 46 11 50C25 61 47 46 48 29Q49 17 39 13Z"
          />
        </g>
        <path stroke="#ffe2a4" strokeWidth="3.3" d="M10 31Q12 25 17 22" />
        <g transform="rotate(-9 32 32)">
          <g fill="#35251c">
            <ellipse cx="26" cy="29" rx="2.3" ry="3.4" />
            <ellipse cx="40" cy="29" rx="2.3" ry="3.4" />
            <path
              d="M28 35Q33 36 38 35C37 44 29 44 28 35Z"
              stroke="#35251c"
              strokeWidth="2.2"
            />
          </g>
          <path fill="#ff9381" d="M30 39Q33 36 36 39Q33 43 30 39Z" />
          <path stroke="#e96645" strokeWidth="3.6" d="M23 35h2m16 0h2" />
        </g>
        {/* Округлое начертание «Зёрна» */}
        <g stroke="currentColor" strokeWidth="6">
          <path d="M60 18C65 12 78 13 78 20Q78 27 68 27C84 26 82 42 69 42Q62 42 59 38" />
          <path
            transform="translate(3 0)"
            d="M100 39C95 43 85 42 85 32C85 20 102 19 102 30.5H86"
          />
          <path
            transform="translate(5 0)"
            d="M109 24V49M109 33C109 21 126 20 126 32C126 44 109 45 109 33Z"
          />
          <path
            transform="translate(7 0)"
            d="M133 24V41M134 32H147M148 24V41"
          />
          <path
            transform="translate(9 0)"
            d="M171 24V41M171 32C171 20 155 20 155 33C155 45 171 44 171 32Z"
          />
        </g>
        <g fill="currentColor" transform="translate(3 0)">
          <circle cx="89" cy="15" r="3.3" />
          <circle cx="98" cy="14" r="3.3" />
        </g>
      </svg>
    </div>
  );
}

export function Pad({
  onPress,
  disabled,
  ready,
  label,
}: {
  onPress: (value: string) => void;
  disabled?: boolean;
  ready: boolean;
  label: string;
}) {
  return (
    <fieldset disabled={disabled} className="grid grid-cols-3 gap-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0"].map((n) => (
        <button
          type="button"
          key={n}
          aria-label={n || "Стереть цифру"}
          className={n ? "key" : "erase"}
          onClick={() => onPress(n)}
        >
          {n || <Delete size={26} strokeWidth={1.8} />}
        </button>
      ))}
      <button
        type="submit"
        disabled={!ready}
        className="primary"
        aria-label={label}
      >
        <ArrowRight size={29} />
      </button>
    </fieldset>
  );
}

export function Header({
  children,
  guest = false,
}: {
  children?: React.ReactNode;
  guest?: boolean;
}) {
  return (
    <header className="topbar">
      <div className="bar-content">
        <Logo />
        <nav aria-label="Разделы">
          {children ?? (
            <>
              {guest ? (
                <span aria-current="page">Гостю</span>
              ) : (
                <a href="/confirm">Гостю</a>
              )}
              {guest ? (
                <a href="/">Бариста</a>
              ) : (
                <span aria-current="page">Бариста</span>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Cup() {
  return (
    <div className="cup" aria-hidden="true">
      <img
        src="/zerna-cup.webp"
        width="1536"
        height="1024"
        alt=""
        fetchPriority="high"
      />
    </div>
  );
}

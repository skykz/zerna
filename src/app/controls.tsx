import { ArrowRight, Delete } from "lucide-react";

export function Logo() {
  return (
    <div className="logo flex items-center justify-center gap-2">
      <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
        <g transform="rotate(39 22 22)" fill="currentColor">
          <path d="M21 2C1 2 1 39 21 42C10 28 31 16 21 2" />
          <path d="M24 2C43 6 42 40 24 42C14 29 36 17 24 2" />
        </g>
      </svg>
      Зёрна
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

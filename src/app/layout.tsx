import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata = {
  title: "Зёрна · Программа лояльности",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <div aria-hidden="true" className="garden">
          <i />
          <i />
        </div>
        {children}
      </body>
    </html>
  );
}

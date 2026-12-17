import { signedIn } from "./session";
import Login from "./login";
import Counter from "./counter";

export default async function Page() {
  return (await signedIn()) ? (
    <Counter
      origin={process.env.VERCEL ? "" : (process.env.GUEST_ORIGIN ?? "")}
    />
  ) : (
    <Login />
  );
}

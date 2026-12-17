import { signedIn } from "./session";
import Login from "./login";
import Counter from "./counter";

export default async function Page() {
  return (await signedIn()) ? <Counter /> : <Login />;
}

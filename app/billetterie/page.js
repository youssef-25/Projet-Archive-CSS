import Billetterie from "../../components/sections/Billetterie";
import { getFootball } from "../../lib/football";

export const metadata = { title: "Billetterie · Mémoire du CSS" };

// Page régénérée au plus toutes les 5 minutes ; les données de l'API ont leur propre cache (voir lib/football.js).
export const revalidate = 300;

export default async function Page() {
  const foot = await getFootball();
  return <Billetterie foot={foot} />;
}

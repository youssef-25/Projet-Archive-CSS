import FicheProduit from "../../../components/sections/FicheProduit";

export const metadata = { title: "Fiche produit · Boutique rétro · Mémoire du CSS" };

export default function Page({ params }) {
  return <FicheProduit id={params.id} />;
}

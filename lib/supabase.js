import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Si les clés ne sont pas renseignées, le site s'affiche quand même
// mais les formulaires expliquent qu'il faut configurer Supabase.
export const supabase = url && key ? createClient(url, key) : null;

// Envoie une ligne dans une table. Retourne null si tout va bien, sinon un code d'erreur ("noDb" ou "send").
export async function sendRow(table, row) {
  if (!supabase) return "noDb";
  const { error } = await supabase.from(table).insert(row);
  if (error) return "send";
  return null;
}

// Lit les compteurs du pilote (nombres uniquement, jamais les emails).
export async function getCounts() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_counts");
  if (error) return null;
  return data;
}
// Lit le catalogue de la boutique. Retourne un tableau de produits, ou null
// si la base n'est pas joignable : la page affiche alors un message, jamais
// un catalogue vide qui laisserait croire qu'il n'y a rien à vendre.
export async function getProduits() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("produits")
    .select("id, nom, categorie, description, prix, stock, legende_associee, image_url, edition_limitee")
    .order("prix", { ascending: false });
  if (error) return null;
  return data;
}

// Lit un seul produit. Retourne le produit, "absent" s'il n'existe pas, ou null si la base est injoignable.
export async function getProduit(id) {
  if (!supabase) return null;
  // Un id qui n'a pas la forme d'un uuid ne peut pas exister : inutile d'interroger la base.
  if (!/^[0-9a-f-]{36}$/i.test(id)) return "absent";
  const { data, error } = await supabase
    .from("produits")
    .select("id, nom, categorie, description, prix, stock, legende_associee, image_url, edition_limitee")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return data || "absent";
}

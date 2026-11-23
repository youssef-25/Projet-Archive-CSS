"use client";

// Retour d'un formulaire : confirmation ou erreur, annoncé aux lecteurs d'écran.
export default function Msg({ m }) {
  return <div className={"msg " + (m?.ok ? "ok" : "err")} role="status">{m?.text || ""}</div>;
}

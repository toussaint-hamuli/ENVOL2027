import { Link } from "wouter";
import { EagleMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <EagleMark className="mx-auto h-16 w-16" />
      <h1 className="mt-6 text-3xl font-bold text-nuit">Page introuvable</h1>
      <p className="mt-2 text-muted-foreground">Cette page n'existe pas ou a été déplacée.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-orange px-6 font-semibold text-white" data-testid="link-home-404">Retour à l'accueil</Link>
    </section>
  );
}

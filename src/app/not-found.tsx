import { ButtonLink } from "@/components/shared/button-link";
import { Logo } from "@/components/shared/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <Logo className="mx-auto mb-10" />
        <p className="text-8xl font-bold text-brand-ink">404</p>
        <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <ButtonLink href="/" className="mt-8">
          Back home
        </ButtonLink>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const destinations = {
  "privacy-policy": { title: "Privacy Policy", message: "The privacy policy is currently unavailable." },
  "terms-of-service": { title: "Terms of Service", message: "The terms of service are currently unavailable." },
  support: { title: "Contact Support", message: "A support contact is currently unavailable." },
};

type Destination = keyof typeof destinations;
type PageProps = { params: Promise<{ destination: string }> };

function getDestination(destination: string) {
  if (!Object.hasOwn(destinations, destination)) notFound();
  return destinations[destination as Destination];
}

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(destinations).map((destination) => ({ destination }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { title } = getDestination((await params).destination);
  return { title: `${title} · Make My Marriage`, robots: { index: false } };
}

export default async function PublicEntryPage({ params }: PageProps) {
  const { title, message } = getDestination((await params).destination);

  return (
    <main className="page-shell page-narrow page-section flex min-h-dvh items-center">
      <div className="w-full rounded-3xl border border-border bg-bg-surface p-6 sm:p-9">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-text-secondary">{message}</p>
        <Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          Back to Make My Marriage
        </Link>
      </div>
    </main>
  );
}

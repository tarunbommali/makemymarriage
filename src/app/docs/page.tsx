import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownToLine, ArrowLeft, ArrowRight } from "lucide-react";
import { documents } from "@/server/documentation";

export const metadata: Metadata = {
  title: "Documentation | Make My Marriage",
  description: "Make My Marriage project status, setup, and V1 product specifications.",
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function DocumentationPage() {
  return (
    <>
      <header className="border-b border-border">
        <div className="page-shell page-reading page-header-space">
          <Link href="/" className={`inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>
            <ArrowLeft size={16} aria-hidden="true" /> Make My Marriage
          </Link>
        </div>
      </header>
      <main className="page-shell page-reading page-section page-stack">
        <div>
          <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Documentation</h1>
          <p className="mt-3 max-w-2xl leading-7 text-text-secondary">
            Check project progress, set up Make My Marriage locally, and explore the V1 specifications.
          </p>
        </div>

        <section aria-labelledby="start-title" className="rounded-2xl border border-border bg-bg-muted p-5 sm:p-7">
          <h2 id="start-title" className="font-serif text-2xl font-semibold">Run it locally</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            With Node.js 24 or newer, run the following commands from the repository root.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-border bg-bg-canvas p-4 text-sm leading-6"><code>{"npm ci\nnpm run dev"}</code></pre>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            In PowerShell, use <code>npm.cmd</code> if script execution is blocked. Open <code>http://localhost:3000</code> for the preview. Configure <code>MONGODB_URI</code> in <code>.env.local</code> to enable the readiness check.
          </p>
          <a href="/docs/CONFIGURATION.md" className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>
            Read the setup guide <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>

        <section aria-labelledby="files-title">
          <h2 id="files-title" className="font-serif text-3xl font-semibold">Project files</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {documents.map(({ file, title, description }) => (
              <li key={file} className="flex flex-col rounded-2xl border border-border bg-bg-surface p-5">
                <h3 className="font-serif text-xl font-semibold">{title}</h3>
                <p className="mt-2 mb-3 flex-1 text-sm leading-6 text-text-secondary">{description}</p>
                <div className="flex flex-wrap gap-x-5">
                  <a href={`/docs/${file}`} aria-label={`View ${title} Markdown`} className={`inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>
                    View Markdown
                  </a>
                  <a href={`/docs/${file}`} download={file} aria-label={`Download ${title}`} className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-primary hover:underline ${focus}`}>
                    <ArrowDownToLine size={15} aria-hidden="true" /> Download
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

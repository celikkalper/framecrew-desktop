import { guide } from '../../shared/guide';
import { strings, type Lang } from '../../shared/strings';

/** Names of buttons and texts for the chat stand out. */
const Step = ({ text }: { text: string }) => <>{text.split('**').map((part, index) => (index % 2 ? <strong key={index} className="font-semibold text-foreground">{part}</strong> : part))}</>;

export function GuideSection({ lang }: { lang: Lang }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">{strings[lang].guide}</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">{strings[lang].guideHint}</p>
      <div className="mt-3 grid gap-2">
        {guide.map(({ id, title, steps }) => (
          <details key={id} name="guide" className="group rounded-md border bg-cell">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-md px-3 py-1.5 text-[13px] font-semibold hover:bg-accent">
              {title[lang]}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 flex-none group-open:rotate-180" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </summary>
            <ol className="grid list-decimal gap-1.5 px-3 pt-1 pb-3 pl-8 text-[13px] text-muted-foreground">{steps[lang].map((step) => <li key={step}><Step text={step} /></li>)}</ol>
          </details>
        ))}
      </div>
    </section>
  );
}

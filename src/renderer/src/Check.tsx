export const Check = ({ title, hint, checked, disabled, onChange }: { title: string; hint: string; checked: boolean; disabled?: boolean; onChange(on: boolean): void }) => (
  <label className="flex items-start gap-2.5 text-[13px]">
    <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-pass" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    <span><span className="font-medium">{title}</span><br /><span className="text-muted-foreground">{hint}</span></span>
  </label>
);

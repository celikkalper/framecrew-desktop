/** A number on the corner of a button, like on a shopping cart. The same mark as in `src/preload/officeBar.ts`. */
export const Badge = ({ count, label }: { count: number; label: string }) => (count
  ? <span role="img" aria-label={label} title={label} className="absolute -top-2 -right-2 h-4.5 min-w-4.5 rounded-full bg-[#d92d20] px-1.5 text-center text-[11px] leading-4.5 font-bold text-white">{count}</span>
  : null);

import type { Icon } from "@tabler/icons-react";
import { ICON_PROPS } from "@/app/ui/icons";

type Option<T extends string | number> = { value: T; label: string; help?: string; icon?: Icon };

const VARIANTS = {
  // One joined bar of short values.
  segments: {
    group: "auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-mist p-1",
    option:
      "min-h-12 items-center justify-center rounded-xl font-display text-xl font-bold has-checked:bg-ink has-checked:text-card",
  },
  // A grid of tiles with the icon above the label.
  tiles: {
    group: "grid-cols-3 gap-2",
    option:
      "min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-mist bg-card px-1.5 py-3 text-center text-label font-semibold has-checked:border-ink has-checked:bg-volt",
  },
  // Full-width buttons with helper text under the label.
  rows: {
    group: "gap-2",
    option:
      "min-h-14 items-center justify-between gap-3 rounded-2xl border border-mist bg-card px-4 py-3 font-semibold has-checked:border-ink has-checked:bg-volt",
  },
};

// Radio group in one of three looks. Pure CSS, no client state.
export default function OptionGroup<T extends string | number>({
  name,
  legend,
  legendIcon: LegendIcon,
  options,
  defaultValue,
  variant,
}: {
  name: string;
  legend: string;
  legendIcon?: Icon;
  options: Option<T>[];
  defaultValue: T;
  variant: keyof typeof VARIANTS;
}) {
  const styles = VARIANTS[variant];

  return (
    <fieldset>
      <legend className="mb-2 flex items-center gap-1.5 text-label font-semibold">
        {LegendIcon && <LegendIcon {...ICON_PROPS} />}
        {legend}
      </legend>
      <div className={`grid ${styles.group}`}>
        {options.map(({ value, label, help, icon: OptionIcon }) => (
          <label
            key={value}
            className={`group relative flex cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${styles.option}`}
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              className="sr-only"
            />
            {OptionIcon && (
              <OptionIcon
                {...ICON_PROPS}
                className={`shrink-0 group-has-checked:text-moss ${variant === "rows" ? "order-last" : ""}`}
              />
            )}
            <span>
              {label}
              {help && (
                <span className="block text-label font-normal text-slate group-has-checked:text-ink">
                  {help}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

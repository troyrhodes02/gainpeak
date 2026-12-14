"use client";

import { useId } from "react";
import { Search, X } from "lucide-react";

/**
 * The Friends and Find people search field (design §6.6, §6.7;
 * `p3s-friends-*`, `p3s-states-*` frame 6): 44 tall, the map's search icon,
 * a visually hidden label, and a 44 px Clear once something is typed.
 */
export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  describedBy,
  autoCapitalize,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  describedBy?: string;
  autoCapitalize?: "none";
}) {
  const id = useId();
  return (
    <div role="search" className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden
        strokeWidth={2}
        className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-text-secondary"
      />
      <input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        autoComplete="off"
        autoCapitalize={autoCapitalize}
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={describedBy}
        className="h-11 w-full appearance-none rounded-control bg-card pr-11 pl-10 text-base text-foreground ring-1 ring-edge-strong ring-inset placeholder:text-text-secondary [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-full text-text-secondary hover:text-foreground"
        >
          <X aria-hidden strokeWidth={2} className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

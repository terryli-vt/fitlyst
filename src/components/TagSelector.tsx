interface TagSelectorProps {
  title: string;
  options: readonly { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  titleClassName?: string;
}

const DEFAULT_TITLE_CLASS =
  "text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2";

export default function TagSelector({
  title,
  options,
  selected,
  onToggle,
  titleClassName = DEFAULT_TITLE_CLASS,
}: TagSelectorProps) {
  return (
    <div>
      <p className={titleClassName}>{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                active
                  ? "bg-teal-600 text-white border-teal-600"
                  : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-teal-400 dark:hover:border-teal-500"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

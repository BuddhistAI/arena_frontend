import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { OpenRouterModel } from "../types/arenaModel";
import { matchesModelSearch, providerBadgeClass } from "../utils/openRouterModels";

interface ModelComboboxProps {
  id: string;
  models: OpenRouterModel[];
  // The chosen model's id, or "" for none.
  value: string;
  onChange: (modelId: string) => void;
  placeholder?: string;
}

// Picks one model from a long list by typing: the list filters by name, id
// or provider as you type. Arrow keys move, Enter chooses, Escape closes.
const ModelCombobox = ({ id, models, value, onChange, placeholder }: ModelComboboxProps) => {
  const { t } = useTranslation();
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = models.find((model) => model.id === value);
  const shown = useMemo(
    () => models.filter((model) => matchesModelSearch(model, query)),
    [models, query]
  );

  // Keep the highlighted option in view while arrowing through the list.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  const openList = () => {
    if (open) return;
    setQuery("");
    // Start on the chosen model, so reopening shows where you were.
    setActive(Math.max(0, models.findIndex((model) => model.id === value)));
    setOpen(true);
  };

  const choose = (model: OpenRouterModel) => {
    onChange(model.id);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.min(i + 1, shown.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        // Never submit the surrounding form from here.
        event.preventDefault();
        if (open && shown[active]) choose(shown[active]);
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
    }
  };

  const optionId = (index: number) => `${listId}-option-${index}`;

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
      <input
        id={id}
        ref={inputRef}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && shown[active] ? optionId(active) : undefined}
        value={open ? query : selected?.name ?? value}
        placeholder={
          open && selected ? selected.name : placeholder ?? t("arenaAdmin.tryPrompt.searchModel")
        }
        onFocus={openList}
        onClick={openList}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="w-full pl-9 pr-16 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {selected && !open && (
          <span className={`${providerBadgeClass(selected.provider)} hidden sm:inline-block`}>
            {selected.provider}
          </span>
        )}
        {value && (
          <button
            type="button"
            // Keep focus in the input so the list does not flicker shut.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange("");
              setQuery("");
              inputRef.current?.focus();
            }}
            className="p-1 rounded text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 dark:hover:text-neutral-200 dark:hover:bg-neutral-600"
            aria-label={t("arenaAdmin.tryPrompt.clearModel")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <ChevronDown
          className={`pointer-events-none w-4 h-4 text-neutral-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </div>

      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          aria-label={t("arenaAdmin.tryPrompt.model")}
          className="absolute z-20 mt-1 w-full max-h-72 overflow-y-auto rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-lg py-1"
        >
          {shown.length === 0 ? (
            <li className="px-3 py-2 text-sm text-neutral-500 dark:text-neutral-400">
              {t("arenaModelPool.noMatches")}
            </li>
          ) : (
            shown.map((model, index) => {
              const isChosen = model.id === value;
              return (
                <li
                  key={model.id}
                  id={optionId(index)}
                  data-index={index}
                  role="option"
                  aria-selected={isChosen}
                  // Choose on mousedown, before the input's blur closes the list.
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(model);
                  }}
                  onMouseMove={() => setActive(index)}
                  className={`flex items-center gap-2 px-3 py-2 cursor-pointer ${
                    index === active ? "bg-blue-50 dark:bg-blue-900/30" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                        {model.name}
                      </span>
                      <span className={providerBadgeClass(model.provider)}>{model.provider}</span>
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono truncate">
                      {model.id}
                    </div>
                  </div>
                  {isChosen && <Check className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};

export default ModelCombobox;

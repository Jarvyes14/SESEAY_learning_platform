import { Search, X } from "lucide-react";

export default function FilterBar({
  searchValue,
  onSearchChange,
  searchLabel = "Buscar",
  searchPlaceholder = "Buscar...",
  filterValue = "",
  onFilterChange,
  filterLabel = "Filtrar por",
  allLabel = "Todas las opciones",
  filterOptions = [],
  onClear,
  className = ""
}) {
  const hasActiveFilters = Boolean(searchValue.trim() || filterValue);
  const groups = [...new Set(filterOptions.map((option) => option.group).filter(Boolean))];
  const ungroupedOptions = filterOptions.filter((option) => !option.group);

  return (
    <div className={`mt-4 flex flex-col gap-3 sm:flex-row sm:items-end ${className}`}>
      <label className="min-w-0 flex-1">
        <span className="mb-2 block text-sm font-semibold">{searchLabel}</span>
        <span className="relative block">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            className="input-field pl-9"
            type="search"
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </span>
      </label>

      {onFilterChange && <label className="sm:w-64">
        <span className="mb-2 block text-sm font-semibold">{filterLabel}</span>
        <select className="input-field" value={filterValue} onChange={(event) => onFilterChange(event.target.value)}>
          <option value="">{allLabel}</option>
          {ungroupedOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {filterOptions.filter((option) => option.group === group).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </optgroup>
          ))}
        </select>
      </label>}

      {onClear && hasActiveFilters && <button type="button" className="btn-secondary sm:mb-0.5" onClick={onClear}>
        <X size={16} /> Limpiar
      </button>}
    </div>
  );
}

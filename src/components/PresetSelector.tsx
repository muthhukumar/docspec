import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getCategories, PRESETS } from '../config/presets';
import type { PresetCategory } from '../types/spec';

interface PresetSelectorProps {
  activePresetId: string;
  onSelect: (id: string) => void;
}

export function PresetSelector({ activePresetId, onSelect }: PresetSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | PresetCategory>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => getCategories(), []);
  const showSearch = PRESETS.length >= 6;

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRESETS.filter((preset) => {
      if (activeCategory !== 'All' && preset.category !== activeCategory) return false;
      if (!q) return true;
      const haystack = [
        preset.name,
        preset.subtitle,
        preset.description,
        preset.category,
        ...(preset.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, query]);

  return (
    <section aria-labelledby="presets-heading">
      <div className="section-label">
        <h2 id="presets-heading" className="section-title">
          1. Choose a specification
        </h2>
        <div className="selector-controls">
          {showSearch && (
            <label className="preset-search">
              <Search size={13} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search presets..."
                aria-label="Search presets"
              />
            </label>
          )}
          <div className="filter-tabs" role="tablist" aria-label="Filter presets">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-tab${cat === activeCategory ? ' active' : ''}`}
                role="tab"
                aria-selected={cat === activeCategory}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="preset-grid" role="list">
        {filteredPresets.map((preset) => {
          const isSelected = preset.id === activePresetId;
          const badgeText = preset.verified ? 'Verified' : preset.category;
          const badgeClass = preset.verified ? 'preset-badge' : 'preset-badge category';
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-card${isSelected ? ' selected' : ''}`}
              role="listitem"
              aria-pressed={isSelected}
              onClick={() => onSelect(preset.id)}
            >
              <div className="preset-card-top">
                <span className="preset-name">{preset.name}</span>
                <span className={badgeClass}>{badgeText}</span>
              </div>
              <div className="preset-meta">{preset.subtitle}</div>
              <div className="preset-desc">{preset.description}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

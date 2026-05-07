/**
 * DataStructureSelector.tsx — Top-bar switcher between all supported DS modules.
 *
 * Renders as a horizontal tab row inside the app header.
 * Each tab shows an icon + label; the active one is visually highlighted.
 * Switching resets the active trace (handled in App.tsx via onActiveStructureChange).
 */

import { DataStructureType, DATA_STRUCTURE_LABELS, DATA_STRUCTURE_ICONS, DATA_STRUCTURE_DESCRIPTIONS, DS_ORDER } from '../types/dataStructure';

interface DataStructureSelectorProps {
  active:    DataStructureType;
  onChange:  (ds: DataStructureType) => void;
}

export default function DataStructureSelector({ active, onChange }: DataStructureSelectorProps) {
  return (
    <nav className="ds-selector" aria-label="Data structure selector">
      {DS_ORDER.map((ds) => {
        const isActive = ds === active;
        return (
          <button
            key={ds}
            className={`ds-selector__btn${isActive ? ' ds-selector__btn--active' : ''}`}
            onClick={() => onChange(ds)}
            title={DATA_STRUCTURE_DESCRIPTIONS[ds]}
            aria-pressed={isActive}
          >
            <span className="ds-selector__icon" aria-hidden="true">
              {DATA_STRUCTURE_ICONS[ds]}
            </span>
            <span className="ds-selector__label">
              {DATA_STRUCTURE_LABELS[ds]}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

import React from 'react';

interface Props {
  /** Current quality selection */
  quality: 'high' | 'low';
  /** Callback when user changes quality */
  onQualityChange: (q: 'high' | 'low') => void;
}

/** Simple toggle between alta y baja calidad de render */
export const QualityToggle: React.FC<Props> = ({ quality, onQualityChange }) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onQualityChange(e.target.value as 'high' | 'low');
  };

  return (
    <div className="flex items-center gap-2">
      <label className="font-medium">Calidad</label>
      <select value={quality} onChange={handleChange} className="border rounded p-1">
        <option value="high">Alta (detallada)</option>
        <option value="low">Baja (más rápido)</option>
      </select>
    </div>
  );
};

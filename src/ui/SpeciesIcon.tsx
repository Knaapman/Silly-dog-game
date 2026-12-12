import { COAT_COUNT } from '../game/coats';
import { SPECIES, type Species } from '../game/config';

const names: Record<Species, string> = {
  dog: 'Hond',
  goat: 'Geit',
  pig: 'Varken',
  sheep: 'Schaap',
  unisheep: 'Eenhoornschaap',
  cat: 'Kat',
  duck: 'Eend',
  cow: 'Koe',
  unicorn: 'Eenhoorn'
};

/** Baked from the same head meshes as the live preview by scripts/portraits.mjs. */
export function SpeciesIcon({ species, coat = 0 }: { species: Species; coat?: number }) {
  const column = SPECIES.indexOf(species);
  return (
    <span
      className="pet-icon"
      role="img"
      aria-label={names[species]}
      data-icon={species}
      data-coat={coat}
      style={{
        backgroundSize: `${SPECIES.length * 100}% ${COAT_COUNT * 100}%`,
        backgroundPosition: `${(column * 100) / (SPECIES.length - 1)}% ${(coat * 100) / (COAT_COUNT - 1)}%`
      }}
    />
  );
}

// Wording shared by the sheet on screen and the Markdown download.

export const signed = (number) => (number < 0 ? `−${-number}` : `+${number}`);
export const isSet = (value) => value && value !== 'None';

// The range has a column of its own, so it isn't repeated here.
export const weaponProperties = (weapon) => weapon.Properties
  .filter((property) => !property.startsWith('Range '))
  .map((property) => (property.startsWith('Thrown ') ? 'Thrown' : property))
  .join(', ');

// What is needed to cast a spell at the table. A focus or pouch covers any material without a price.
export function spellDetails(spells, spell) {
  // Any ritual says so, even if it has to be known or prepared first.
  const ritual = spell.ritual && spells['Ritual Casting'];
  const duration = spell.duration[0].toLowerCase() + spell.duration.slice(1);
  const material = /\bgp\b|worth|consume/.test(spell.material ?? '') ? ` (${spell.material})` : '';
  return [
    ['Cast', ritual ? `${spell.casting_time} or ritual` : spell.casting_time],
    ['Range', spell.range],
    ['Lasts', spell.concentration ? `Concentration, ${duration}` : spell.duration],
    ['Needs', spell.components.join(', ') + material],
  ];
}

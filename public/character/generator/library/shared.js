// Parts that several races have in common.
import { languages } from './choices.js';

const darkvision = {
  name: 'Darkvision',
  description: "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey.",
};

// Extra languages to choose. Any the character already knows are left out when choosing.
const anyLanguage = (number = 1) => ({ number, languages: languages.filter((language) => language !== 'Common') });

export { darkvision, anyLanguage };

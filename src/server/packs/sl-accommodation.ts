import type { Pack } from './types.ts';

/** A marker for an explicit no-food setup, not a food safety plan or a legal determination. */
export const slAccommodationPack: Pack = {
  key: 'sl_accommodation', version: '2026.12.1',
  label: 'Nastanitev brez lastne ponudbe živil',
  description: 'Brez samodejnih živilskih predlog; obveznosti nastanitve in vloge izvajalcev preveri posebej.',
  equipmentSuggestions: [], templates: [], conceptStarter: [],
  furtherReading: [
    { title: 'SPOT: kamp', url: 'https://spot.gov.si/sl/dejavnosti-in-poklici/dejavnosti/kamp' },
    { title: 'SPOT: počitniška stanovanja', url: 'https://spot.gov.si/sl/dejavnosti-in-poklici/dejavnosti/pocitniska-stanovanja-in-naselja' },
    { title: 'UVHVVR: registracija živilskega obrata', url: 'https://www.gov.si/zbirke/storitve/registracija-zivilskega-obrata/' },
  ],
};

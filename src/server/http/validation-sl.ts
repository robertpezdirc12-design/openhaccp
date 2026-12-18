/** Translate Zod's default messages without changing custom messages or global Zod locale state. */
export function validationMessageSl(keyword: string, message: string, params: Record<string, unknown>): string {
  const types: Record<string, string> = { string: 'besedilo', number: 'število', int: 'celo število', boolean: 'logična vrednost', array: 'seznam', object: 'objekt', undefined: 'manjkajoča vrednost', null: 'prazna vrednost' };
  if (keyword === 'invalid_type') {
    const match = /^Invalid input: expected (\w+), received (\w+)$/.exec(message);
    if (match) return `Neveljaven vnos: pričakovano ${types[match[1]!] ?? match[1]}, prejeto ${types[match[2]!] ?? match[2]}.`;
  }
  if (keyword === 'too_small' || keyword === 'too_big') {
    const tooSmall = keyword === 'too_small';
    if (message.startsWith(tooSmall ? 'Too small: expected ' : 'Too big: expected ')) {
      const limit = params[tooSmall ? 'minimum' : 'maximum'];
      if (typeof limit === 'number' || typeof limit === 'bigint') {
        const relation = tooSmall ? (params.inclusive ? 'najmanj' : 'več kot') : (params.inclusive ? 'največ' : 'manj kot');
        const units: Record<string, string> = { string: 'znakov', array: 'elementov', set: 'elementov', file: 'bajtov' };
        const unit = units[String(params.origin)];
        return unit ? `Število ${unit} mora biti ${relation} ${limit}.` : `Vrednost mora biti ${relation} ${limit}.`;
      }
    }
  }
  if (keyword === 'invalid_value' && (message.startsWith('Invalid option: expected one of ') || message.startsWith('Invalid input: expected ')) && Array.isArray(params.values)) {
    return `Izberi dovoljeno vrednost: ${params.values.map((v: unknown) => JSON.stringify(v)).join(', ')}.`;
  }
  if (keyword === 'invalid_format' && /^Invalid (email address|URL|UUID|ISO date|ISO datetime|ISO time)$/.test(message)) {
    const formats: Record<string, string> = { email: 'e-poštni naslov', url: 'URL', uuid: 'UUID', date: 'datum', datetime: 'datum in čas', time: 'čas' };
    const format = formats[String(params.format)];
    if (format) return `Neveljaven ${format}.`;
  }
  if (keyword === 'invalid_format' && message.startsWith('Invalid ')) return 'Vnos ni v pričakovani obliki.';
  if (keyword === 'not_multiple_of' && message.startsWith('Invalid number: must be a multiple of ') && (typeof params.divisor === 'number' || typeof params.divisor === 'bigint')) return `Število mora biti večkratnik ${params.divisor}.`;
  if (keyword === 'unrecognized_keys' && /^Unrecognized keys?: /.test(message) && Array.isArray(params.keys)) return `Neprepoznani ključi: ${params.keys.join(', ')}.`;
  if (keyword === 'invalid_union' && message === 'Invalid input: more than one option matched') return 'Vnos ustreza več kot eni možnosti.';
  if (keyword === 'invalid_union' && (message === 'Invalid input' || message.startsWith('Invalid discriminator value.'))) return 'Vnos se ne ujema z dovoljeno možnostjo.';
  if (keyword === 'invalid_key' && message.startsWith('Invalid key in ')) return 'Neveljaven ključ.';
  if (keyword === 'invalid_element' && message.startsWith('Invalid value in ')) return 'Neveljavna vrednost.';
  return message;
}

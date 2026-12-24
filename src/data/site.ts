import films from './films.json';

export const url = (path: string) => (import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '')) || '/';

export type Film = (typeof films)[number] & { file?: string };
export { films };

export const kinds = [
  { name: 'Cinematography', id: 'cinematography', a: 'Cinema', b: 'tography', film: 'sports', line: 'Brand films, documentaries, sport and events.' },
  { name: 'Video editing', id: 'video-editing', a: 'Video', b: 'editing', film: 'lavish', line: 'Ads and short films, from raw footage to final sound.' },
  { name: 'Faceless video', id: 'faceless-video', a: 'Faceless', b: 'video', film: 'phones', line: 'Channels that explain things without a face on camera.' },
  { name: 'Social media', id: 'social-media', a: 'Social', b: 'media', film: 'firstyear', line: 'Vertical video people watch to the end.' },
];
export const kindId = (name: string) => kinds.find((k) => k.name === name)!.id;

export const links = {
  email: 'sid.doshi.flame@gmail.com',
  youtube: 'https://www.youtube.com/@siddoshi7',
  knockon: 'https://www.youtube.com/@KnockOn__7',
  instagram: 'https://www.instagram.com/the.sid.doshi',
  linkedin: 'https://www.linkedin.com/in/sidstealth',
  github: 'https://github.com/sid7oshi',
  pastiche: 'https://github.com/sid7oshi/pastiche-studio',
};

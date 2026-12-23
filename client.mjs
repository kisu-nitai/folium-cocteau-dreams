// Cocteau Dreams — a Folia lyric style (Folium 1 mod, client entry only).
// Light particles leave long-exposure trails; 3D lyric letters condense out of those trails
// and ride a slow fluid flow. See README.md.
import { mountCocteau } from './lib/mount.mjs';
import { SETTINGS } from './lib/settings.mjs';

const MOD_ID = 'cocteau-dreams';
const BRAND = 'Cocteau Dreams';

export function createShared() {
  const listeners = new Set();
  const shared = {
    coverUrl: null,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setCover(url) { shared.coverUrl = url || null; listeners.forEach((f) => f()); },
  };
  return shared;
}

export default function activate(folium) {
  const shared = createShared();

  folium.registries.visualizers.register({
    id: 'lyric',
    label: { en: BRAND, es: BRAND },
    order: 440,
    mount: (container, ctx) => mountCocteau(folium, container, ctx, shared),
    settings: SETTINGS,
    // we paint our own (cover) background; subtitles and translations stay with the host
    hostLayers: { background: false, subtitles: true },
  });

  // Optional: a high-resolution cover supplied by the owner (used instead of the song's cover).
  folium.registries.commands.register({
    id: 'pick-cover',
    label: { en: `${BRAND}: choose a high-resolution cover…`, es: `${BRAND}: elegir portada en alta resolución…` },
    description: { en: 'Pick an image to use instead of the song cover (its colours always apply; turn on Show cover to see it).', es: 'Elegí una imagen en lugar de la portada (sus colores se aplican siempre; activá Mostrar portada para verla).' },
    run: async () => {
      const f = await folium.ui.pickFile({ accept: 'image', persist: true });
      if (!f) return { message: 'Cancelled' };
      if (f.grantId) await folium.storage.set('coverGrant', f.grantId);
      shared.setCover(f.url);
      return { message: `Cover set: ${f.name}` };
    },
  });
  folium.registries.commands.register({
    id: 'clear-cover',
    label: { en: `${BRAND}: use the song cover again`, es: `${BRAND}: volver a la portada de la canción` },
    description: { en: 'Go back to the song cover (visible with Show cover on).', es: 'Vuelve a la portada de la canción (visible con Mostrar portada activado).' },
    run: async () => {
      await folium.storage.delete('coverGrant');
      shared.setCover(null);
      return { message: 'Using the song cover' };
    },
  });

  if (folium.env && folium.env.context === 'main') {
    (async () => {
      try {
        const gid = await folium.storage.get('coverGrant');
        if (gid) {
          const f = await folium.ui.restoreFile(gid);
          if (f) shared.setCover(f.url);
        }
      } catch (e) {
        folium.log?.warn?.(`${MOD_ID}: could not restore the chosen cover: ${e && e.message}`);
      }
    })();
  }
}

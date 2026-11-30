import { NUDGE_TYPE } from '@seamflow/schemas';
import { notifications } from './i18n/locales/notifications';

// The settings screen builds these keys at run time
// (`notifications.type_<type>_label`), so the i18n guard cannot see them. A
// missing one renders as the raw key on a tailor's phone — this catches it.
describe('reminder labels', () => {
  const keys = Object.values(NUDGE_TYPE).map((t) => `type_${t.replace(/\./g, '_')}_label`);
  for (const [lang, dict] of Object.entries(notifications)) {
    it(`every reminder has a settings label in ${lang}`, () => {
      const missing = keys.filter((k) => !(k in (dict as Record<string, string>)));
      expect(missing).toEqual([]);
    });
  }
});

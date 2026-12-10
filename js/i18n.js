/* ==========================================================================
   i18n.js – tiny translation layer.
   English is complete. Bengali (bn) is registered for the interface chrome
   (navigation, buttons) to show how a second language plugs in:
       VD.i18n.register('bn', { 'nav.laws': '…' });
       VD.i18n.setLocale('bn');          // or open index.html?lang=bn
   Lesson text lives in js/*.js pages and can be moved into dictionaries the
   same way (call VD.i18n.t('key') instead of writing the string inline).
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});

  const dict = {
    en: {
      'app.title': 'Venn Diagram Lab',
      'app.subtitle': 'Interactive set theory',
      'nav.overview': 'Overview',
      'nav.intro': 'Introduction',
      'nav.types': 'Diagram Types',
      'nav.components': 'Diagram Components',
      'nav.operations': 'Set Operations',
      'nav.laws': 'Set Laws',
      'nav.proofs': 'Formula Proofs',
      'nav.cardinality': 'Cardinality',
      'nav.playground': 'Playground',
      'nav.applications': 'Real-Life Applications',
      'nav.quiz': 'Practice & Quiz',
      'ui.search': 'Search topics…',
      'ui.noResults': 'No topics found',
      'ui.progress': 'Progress',
      'ui.bookmarks': 'Bookmarked formulas',
      'ui.noBookmarks': 'Tap ☆ on a formula to save it here.',
      'ui.prev': 'Previous',
      'ui.next': 'Next',
      'ui.complete': 'Mark as completed',
      'ui.completed': 'Completed ✓',
      'ui.onThisPage': 'On this page',
      'ui.theme': 'Toggle light / dark theme',
      'ui.resetProgress': 'Reset progress'
    },
    bn: {
      'app.subtitle': 'ইন্টারঅ্যাকটিভ সেট তত্ত্ব',
      'nav.overview': 'ওভারভিউ',
      'nav.intro': 'ভূমিকা',
      'nav.types': 'চিত্রের ধরন',
      'nav.components': 'চিত্রের অংশসমূহ',
      'nav.operations': 'সেট ক্রিয়া',
      'nav.laws': 'সেটের সূত্র',
      'nav.proofs': 'সূত্রের প্রমাণ',
      'nav.cardinality': 'উপাদান সংখ্যা',
      'nav.playground': 'প্লেগ্রাউন্ড',
      'nav.applications': 'বাস্তব জীবনের প্রয়োগ',
      'nav.quiz': 'অনুশীলন ও কুইজ',
      'ui.search': 'বিষয় খুঁজুন…',
      'ui.progress': 'অগ্রগতি',
      'ui.prev': 'আগের',
      'ui.next': 'পরের',
      'ui.complete': 'সম্পন্ন হিসেবে চিহ্নিত করুন',
      'ui.completed': 'সম্পন্ন ✓'
    }
  };

  const i18n = {
    locale: 'en',
    register(locale, entries) { dict[locale] = Object.assign(dict[locale] || {}, entries); },
    setLocale(l) { if (dict[l]) i18n.locale = l; },
    t(key) {
      const d = dict[i18n.locale] || {};
      return d[key] != null ? d[key] : (dict.en[key] != null ? dict.en[key] : key);
    },
    locales: () => Object.keys(dict)
  };
  VD.i18n = i18n;
})();

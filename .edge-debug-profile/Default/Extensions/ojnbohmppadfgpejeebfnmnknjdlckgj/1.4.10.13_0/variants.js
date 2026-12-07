/**
 * @typedef {Object} PageVariant
 * @property {string} Name Stable identifier, also used for the body class.
 * @property {string} Match CSS selector that must match the document.
 * @property {Object} Config Overlay merged over the remote config, see applyPageVariantOverlay().
 * @property {Object} Runtime Parameters handed to the variant module.
 * @property {string} Stylesheet Packaged CSS file URL, injected only on match.
 * @property {string} Module Packaged ES module URL, imported only on match.
 * @property {boolean} [Failed] Set when the variant matched but its remote entry is incomplete.
 */

// Code for alternative ChatGPT shells - Match, Config and Runtime come from the remote PageVariants entry
const BundledPageVariantFiles = {
  'unauth-mweb': {
    Stylesheet: new URL('./variants/unauth-mweb.css', import.meta.url).href,
    Module: new URL('./variants/unauth-mweb.js', import.meta.url).href,
  },
};

/** @param {unknown} value */
const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * First remote PageVariants entry with bundled code that matches the document
 *
 * @param {Object} config Remote config
 * @returns {PageVariant|null} the variant, Failed when its entry is incomplete
 */
const resolvePageVariant = (config) => {
  const entries = Array.isArray(config?.PageVariants)
    ? config.PageVariants
    : [];

  for (const entry of entries) {
    // Own keys only - an inherited name like "constructor" has no bundled files
    const files = Object.hasOwn(BundledPageVariantFiles, entry?.Name ?? '')
      ? BundledPageVariantFiles[entry.Name]
      : null;

    if (!files || !entry.Match) {
      continue;
    }

    try {
      if (!document.querySelector(entry.Match)) {
        continue;
      }
    } catch (error) {
      console.error('resolvePageVariant: invalid Match', entry.Name, error);
      continue;
    }

    // Code and stylesheet paths always stay bundled
    const variant = { ...entry, ...files };

    // The variant module validates Runtime itself
    if (!variant.Config?.SelectorsAppend?.PromptTextarea) {
      console.error(`resolvePageVariant: ${entry.Name} entry incomplete`);
      return { ...variant, Failed: true };
    }

    return variant;
  }

  return null;
};

/**
 * Apply a variant's Config in place - SelectorsAppend/LayoutChangesAppend append, the rest is deep-merged
 *
 * @param {Object} config
 * @param {PageVariant} variant
 */
const applyPageVariantOverlay = (config, variant) => {
  const { SelectorsAppend, LayoutChangesAppend, ...rest } = variant.Config;

  deepMerge(config, structuredClone(rest));

  config.Selectors = config.Selectors || {};

  Object.entries(SelectorsAppend || {}).forEach(([key, fragment]) => {
    config.Selectors[key] = config.Selectors[key]
      ? `${config.Selectors[key]}, ${fragment}`
      : fragment;
  });

  config.LayoutChanges = config.LayoutChanges || {};

  Object.entries(LayoutChangesAppend || {}).forEach(([type, entries]) => {
    if (Array.isArray(entries)) {
      config.LayoutChanges[type] = [
        ...(config.LayoutChanges[type] || []),
        ...entries,
      ];
    }
  });
};

// Plain objects merge recursively, arrays and scalars replace
/** @param {Object} target @param {Object} source */
const deepMerge = (target, source) => {
  Object.entries(source || {}).forEach(([key, value]) => {
    if (isPlainObject(value) && isPlainObject(target[key])) {
      deepMerge(target[key], value);
      return;
    }

    target[key] = value;
  });
};

/** @param {PageVariant} variant */
const pageVariantBodyClass = (variant) => `AIPRM__variant-${variant.Name}`;

export { applyPageVariantOverlay, pageVariantBodyClass, resolvePageVariant };

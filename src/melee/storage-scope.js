// Pages serves /previews/<branch>/ and the released game on one origin.
// Keep shipped keys verbatim. Never copy a live save into a preview, even on
// first visit. A recovered tab must use the same scope as its durable save.
export function previewStoragePrefix(pathname = '') {
  const branch = pathname.match(/(?:^|\/)previews\/([^/]+)(?:\/|$)/)?.[1];
  return branch ? 'preview:' + branch + ':' : '';
}

export const storagePrefix = previewStoragePrefix(globalThis.location?.pathname);

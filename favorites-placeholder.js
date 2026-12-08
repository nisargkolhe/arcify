/**
 * Visibility of the "Drag to add Favorites" hint at the top of the sidebar.
 *
 * The drag-and-drop code toggles the hint's inline display as favorites come
 * and go, so the user's choice is kept on the parent as a class instead.
 * CSS hides the hint while that class is present, whatever the inline style.
 */
export const FAVORITES_PLACEHOLDER_SETTING = 'showFavoritesPlaceholder';
export const HIDE_PLACEHOLDER_CLASS = 'hide-placeholder';

export function applyFavoritesPlaceholderSetting(container, show) {
    container.classList.toggle(HIDE_PLACEHOLDER_CLASS, !show);
}

/**
 * Calls onChange with the new value whenever the setting changes in sync storage.
 * The sidebar's close button writes it too, so open pages must follow along.
 */
export function watchFavoritesPlaceholderSetting(onChange, chromeApi = globalThis.chrome) {
    chromeApi.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'sync' || !(FAVORITES_PLACEHOLDER_SETTING in changes)) return;
        // A removed key falls back to the default (shown).
        onChange(changes[FAVORITES_PLACEHOLDER_SETTING].newValue ?? true);
    });
}

export async function initFavoritesPlaceholder({ container, closeButton, chromeApi = globalThis.chrome }) {
    if (!container) return;

    const stored = await chromeApi.storage.sync.get({ [FAVORITES_PLACEHOLDER_SETTING]: true });
    applyFavoritesPlaceholderSetting(container, stored[FAVORITES_PLACEHOLDER_SETTING]);

    watchFavoritesPlaceholderSetting(show => applyFavoritesPlaceholderSetting(container, show), chromeApi);

    closeButton?.addEventListener('click', () =>
        chromeApi.storage.sync.set({ [FAVORITES_PLACEHOLDER_SETTING]: false }));
}

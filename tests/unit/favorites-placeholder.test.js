import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initFavoritesPlaceholder, watchFavoritesPlaceholderSetting, HIDE_PLACEHOLDER_CLASS } from '../../favorites-placeholder.js';

function fakeContainer() {
    const classes = new Set();
    return {
        classList: {
            toggle: (name, force) => (force ? classes.add(name) : classes.delete(name)),
            contains: name => classes.has(name)
        }
    };
}

function fakeCloseButton() {
    const handlers = {};
    return {
        addEventListener: (type, handler) => { handlers[type] = handler; },
        click: () => handlers.click?.()
    };
}

function fakeChrome(stored = {}) {
    const listeners = [];
    const calls = { get: [], set: [] };
    return {
        calls,
        emit: (changes, area) => listeners.forEach(listener => listener(changes, area)),
        storage: {
            sync: {
                get: async defaults => { calls.get.push(defaults); return { ...defaults, ...stored }; },
                set: async values => { calls.set.push(values); }
            },
            onChanged: { addListener: listener => listeners.push(listener) }
        }
    };
}

test('shows the hint when nothing is stored', async () => {
    const container = fakeContainer();
    const chromeApi = fakeChrome();
    await initFavoritesPlaceholder({ container, closeButton: fakeCloseButton(), chromeApi });
    assert.equal(container.classList.contains(HIDE_PLACEHOLDER_CLASS), false);
    assert.deepEqual(chromeApi.calls.get[0], { showFavoritesPlaceholder: true });
});

test('hides the hint when the setting is off', async () => {
    const container = fakeContainer();
    await initFavoritesPlaceholder({ container, closeButton: fakeCloseButton(), chromeApi: fakeChrome({ showFavoritesPlaceholder: false }) });
    assert.equal(container.classList.contains('hide-placeholder'), true);
});

test('the close button saves the setting as off', async () => {
    const closeButton = fakeCloseButton();
    const chromeApi = fakeChrome();
    await initFavoritesPlaceholder({ container: fakeContainer(), closeButton, chromeApi });
    await closeButton.click();
    assert.deepEqual(chromeApi.calls.set, [{ showFavoritesPlaceholder: false }]);
});

test('reacts to the setting changing in sync storage', async () => {
    const container = fakeContainer();
    const chromeApi = fakeChrome();
    await initFavoritesPlaceholder({ container, closeButton: fakeCloseButton(), chromeApi });
    chromeApi.emit({ showFavoritesPlaceholder: { newValue: false } }, 'sync');
    assert.equal(container.classList.contains(HIDE_PLACEHOLDER_CLASS), true);
    chromeApi.emit({ showFavoritesPlaceholder: { newValue: true } }, 'sync');
    assert.equal(container.classList.contains(HIDE_PLACEHOLDER_CLASS), false);
});

test('ignores unrelated changes and other storage areas', async () => {
    const container = fakeContainer();
    const chromeApi = fakeChrome();
    await initFavoritesPlaceholder({ container, closeButton: fakeCloseButton(), chromeApi });
    chromeApi.emit({ invertTabOrder: { newValue: false } }, 'sync');
    assert.equal(container.classList.contains(HIDE_PLACEHOLDER_CLASS), false);
    chromeApi.emit({ showFavoritesPlaceholder: { newValue: false } }, 'local');
    assert.equal(container.classList.contains(HIDE_PLACEHOLDER_CLASS), false);
});

test('watchFavoritesPlaceholderSetting reports sync changes to the setting', () => {
    const chromeApi = fakeChrome();
    const seen = [];
    watchFavoritesPlaceholderSetting(value => seen.push(value), chromeApi);
    chromeApi.emit({ showFavoritesPlaceholder: { newValue: false } }, 'sync');
    chromeApi.emit({ invertTabOrder: { newValue: false } }, 'sync');
    chromeApi.emit({ showFavoritesPlaceholder: { newValue: false } }, 'local');
    chromeApi.emit({ showFavoritesPlaceholder: {} }, 'sync');
    assert.deepEqual(seen, [false, true]);
});

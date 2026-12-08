import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});

// jsdom does not implement element scrolling; the app scrolls the workspace to the top on navigation.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollTo = () => undefined;
}

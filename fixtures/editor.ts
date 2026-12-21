import { test as base, expect } from '@playwright/test';
import { EditorPage } from '../pages/editor.page';

type Fixtures = {
  editorPage: EditorPage;
};

export const test = base.extend<Fixtures>({
  editorPage: async ({ page }, use) => {
    await use(new EditorPage(page));
  },
});

export { expect };

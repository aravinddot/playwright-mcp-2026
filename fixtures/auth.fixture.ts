import { test as base, Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { ClaimsPage } from '../pages/claims.page';
import { LoginPage } from '../pages/login.page';

// Load .env from project root into process.env (no dotenv package needed)
(function loadDotEnv() {
  try {
    const lines = readFileSync(resolve(__dirname, '../.env'), 'utf-8').split('\n');
    for (const line of lines) {
      const m = line.match(/^\s*([^#=\s][^=]*)=(.*)$/);
      if (m) process.env[m[1].trim()] ??= m[2].trim();
    }
  } catch { /* .env is optional */ }
})();

const USERNAME = process.env.CMS_USERNAME ?? '';
const PASSWORD = process.env.CMS_PASSWORD ?? '';

type AuthFixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.login(USERNAME, PASSWORD);

    const claimsPage = new ClaimsPage(page);
    await claimsPage.waitForPageLoad();

    await use(page);
  },
});

export { expect } from '@playwright/test';

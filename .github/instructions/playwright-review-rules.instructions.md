---
applyTo: "**/*.spec.ts,**/pages/*.ts,**/*.page.ts,**/fixtures/*.ts,**/*.fixture.ts,playwright.config.ts"
---

# Playwright Code Review Rules

This file defines all rules enforced by the `playwright-code-reviewer` agent.
Each rule has a unique ID, category, severity, rationale, and a bad/good code example.

---

## Category: Flaky Test Patterns (FL)

### FL-01 — No Hard Waits
**Severity:** High
**Rule:** Never use `page.waitForTimeout()` or `setTimeout`. They make tests slow and fragile.

```typescript
// ❌ Bad
await page.waitForTimeout(3000);

// ✅ Good — wait for a condition
await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();
await page.waitForURL('**/dashboard');
```

### FL-02 — No Non-Retrying Assertions
**Severity:** High
**Rule:** Never use `expect(await locator.isVisible()).toBe(true)`. The `await` resolves once and does not retry. Use web-first assertions instead.

```typescript
// ❌ Bad — resolves once, no retry
expect(await page.locator('.spinner').isVisible()).toBe(false);

// ✅ Good — retries until condition met or timeout
await expect(page.locator('.spinner')).toBeHidden();
```

### FL-03 — No Race Conditions on Navigation
**Severity:** High
**Rule:** After an action that triggers navigation, always await `page.waitForURL()` or an assertion on the new page before interacting.

```typescript
// ❌ Bad
await page.getByRole('button', { name: 'Login' }).click();
await page.getByRole('heading', { name: 'Dashboard' }).click(); // may not be ready

// ✅ Good
await page.getByRole('button', { name: 'Login' }).click();
await page.waitForURL('**/dashboard');
await page.getByRole('heading', { name: 'Dashboard' }).click();
```

### FL-04 — Avoid Positional / Index-Based Locators
**Severity:** Medium
**Rule:** Using `.nth(0)` or `.first()` is fragile when the DOM order changes. Prefer unique semantic locators.

```typescript
// ❌ Bad
await page.locator('button').nth(2).click();

// ✅ Good
await page.getByRole('button', { name: 'Add Role' }).click();
```

### FL-05 — No Implicit Awaits Missing
**Severity:** High
**Rule:** Every Playwright action and assertion must be `await`ed. Missing `await` causes silent failures.

```typescript
// ❌ Bad
page.goto('/login');          // not awaited
expect(locator).toBeVisible(); // not awaited

// ✅ Good
await page.goto('/login');
await expect(locator).toBeVisible();
```

---

## Category: Locator Quality (LO)

### LO-01 — Prefer User-Facing Locators
**Severity:** High
**Rule:** Use Playwright's semantic locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`, `getByTestId`) over CSS classes, XPath, or implementation-specific attributes.

```typescript
// ❌ Bad
page.locator('.rz-input-left');
page.locator('//div[@class="form-group"]//input');

// ✅ Good
page.getByRole('textbox', { name: 'Username' });
page.getByLabel('Email address');
page.getByTestId('submit-btn');
```

### LO-02 — No Auto-Generated or Volatile IDs
**Severity:** Medium
**Rule:** Avoid selectors that include auto-generated IDs (e.g., `#input-123`) or dynamic class names that change across builds.

```typescript
// ❌ Bad
page.locator('#ember-123');
page.locator('.css-1x4zbq');

// ✅ Good
page.getByRole('textbox', { name: 'Search' });
```

### LO-03 — Scope Locators Within Context
**Severity:** Medium
**Rule:** When working inside a dialog or section, scope locators to that container to avoid ambiguity.

```typescript
// ❌ Bad — may match any Save button on the page
await page.getByRole('button', { name: 'Save' }).click();

// ✅ Good — scoped to dialog
const dialog = page.getByRole('dialog', { name: 'Add Role' });
await dialog.getByRole('button', { name: 'Save' }).click();
```

### LO-04 — Avoid Chained Locators That Pierce Shadow DOM Unexpectedly
**Severity:** Low
**Rule:** Do not chain `locator` calls with CSS `>>>` unless the component genuinely uses shadow DOM. Document it with a comment when shadow DOM piercing is intentional.

---

## Category: Assertions (AS)

### AS-01 — Use Specific Assertions
**Severity:** Medium
**Rule:** Use the most specific assertion available. Avoid `toContainText` when the full text is known; use `toHaveText`.

```typescript
// ❌ Less specific
await expect(heading).toContainText('Roles');

// ✅ More specific
await expect(heading).toHaveText('Roles');
```

### AS-02 — Always Assert After Critical Actions
**Severity:** High
**Rule:** Every significant action (form submit, navigation, dialog open) must be followed by an assertion confirming the expected outcome.

```typescript
// ❌ Bad — no verification
await rolesPage.openAddRoleDialog();

// ✅ Good
await rolesPage.openAddRoleDialog();
await expect(page.getByRole('dialog', { name: 'Add Role' })).toBeVisible();
```

### AS-03 — Set Explicit Timeouts for Slow Operations
**Severity:** Medium
**Rule:** When an operation is known to be slow (e.g., page load after login), pass an explicit `timeout` to the assertion rather than relying on the global default.

```typescript
// ❌ Bad — relies on default 30 s
await expect(dashboardHeading).toBeVisible();

// ✅ Good — communicates intent
await expect(dashboardHeading).toBeVisible({ timeout: 15_000 });
```

### AS-04 — No Hard-Coded Count Assertions Without Context
**Severity:** Low
**Rule:** Avoid `expect(items).toHaveCount(5)` without a comment explaining where the number 5 comes from. Use data-driven setup or explain the constant.

---

## Category: Test Structure (TS)

### TS-01 — Follow Arrange-Act-Assert (AAA)
**Severity:** Medium
**Rule:** Each test should have a clear Arrange (set up data/state), Act (perform action), Assert (verify result) structure. Add blank lines between sections for large tests.

```typescript
// ✅ Good
test('should display profile icon after login', async ({ authenticatedPage }) => {
  // Arrange
  const claimsPage = new ClaimsPage(authenticatedPage);

  // Act — (login handled by fixture)

  // Assert
  await expect(claimsPage.profileIcon).toBeVisible();
});
```

### TS-02 — One Logical Concept Per Test
**Severity:** Medium
**Rule:** A test should verify one behaviour. Split tests that assert multiple independent facts.

```typescript
// ❌ Bad — two unrelated concerns
test('should show dialog and save successfully', async ({ page }) => { ... });

// ✅ Good — separate tests
test('should show add role dialog', async ({ page }) => { ... });
test('should save new role successfully', async ({ page }) => { ... });
```

### TS-03 — No Conditional Logic in Tests
**Severity:** High
**Rule:** Tests must not contain `if/else` or `try/catch` that hide failures. Conditional logic makes tests unpredictable.

```typescript
// ❌ Bad
if (await page.locator('.modal').isVisible()) {
  await page.getByRole('button', { name: 'Close' }).click();
}

// ✅ Good — ensure deterministic state in beforeEach/fixture
```

### TS-04 — Use describe Blocks to Group Related Tests
**Severity:** Low
**Rule:** Wrap related tests in `test.describe()` with a meaningful name that describes the feature or user flow being tested.

### TS-05 — Tests Must Be Independent
**Severity:** High
**Rule:** No test should depend on the side effects of another test. Use `beforeEach` or fixtures to establish required state.

---

## Category: Fixtures (FX)

### FX-01 — Extract Repeated Setup Into Fixtures
**Severity:** Medium
**Rule:** If the same setup code (login, navigation, data creation) appears in more than one test, extract it into a fixture.

```typescript
// ❌ Bad — repeated in every test
test('...', async ({ page }) => {
  await page.goto('/login');
  await page.fill('#username', '...');
  // ...
});

// ✅ Good — fixture handles setup
test('...', async ({ authenticatedPage }) => { ... });
```

### FX-02 — Fixtures Must Clean Up After Themselves
**Severity:** Medium
**Rule:** Any fixture that creates state (cookies, storage, DB records) must tear it down after `use()`.

```typescript
// ✅ Good
export const test = base.extend<Fixtures>({
  myFixture: async ({ page }, use) => {
    await setup();
    await use(page);
    await teardown(); // always runs
  },
});
```

### FX-03 — Do Not Read .env Directly in Test Files
**Severity:** Medium
**Rule:** Credentials and secrets must be loaded once in a fixture or `playwright.config.ts`, not with `process.env` spread across individual spec files.

### FX-04 — Scope Fixtures Appropriately
**Severity:** Low
**Rule:** Use `scope: 'worker'` for expensive shared setup (browser auth state) and the default `scope: 'test'` for per-test isolation.

---

## Category: Page Object Model (PO)

### PO-01 — Page Objects Must Not Contain Assertions
**Severity:** Medium
**Rule:** Keep assertions in test files. Page objects should expose actions and locators only. Exceptions: internal assertions in multi-step helpers that verify a precondition (e.g., `await expect(this.dialog).toBeVisible()` inside `openDialog()`).

### PO-02 — Expose Locators as Readonly Properties
**Severity:** Low
**Rule:** Locators used in assertions should be exposed as `readonly` properties, not duplicated inline in tests.

```typescript
// ❌ Bad — selector duplicated in tests
await expect(page.locator('img.rz-gravatar')).toBeVisible();

// ✅ Good — defined once in page object
class ClaimsPage {
  readonly profileIcon = this.page.locator('img.rz-gravatar');
}
```

### PO-03 — Page Object Constructor Must Accept Page Only
**Severity:** Low
**Rule:** Page object constructors should accept only `page: Page` (and optionally `request`). Do not pass fixtures, config objects, or test state into page objects.

### PO-04 — Multi-Step Actions Must Return Void or a Meaningful Value
**Severity:** Low
**Rule:** Helper methods should either return `void` (fire and forget, assertion included) or a locator/data value. Do not mix side effects with return values.

---

## Category: Naming Conventions (NM)

### NM-01 — Test File Naming
**Severity:** Low
**Rule:** Test files must be named `<feature>.spec.ts`. Do not use `.test.ts` or bare `.ts` for spec files.

### NM-02 — Page Object File Naming
**Severity:** Low
**Rule:** Page object files must follow the pattern `<feature>.page.ts` and live in a `pages/` folder at the project root.

### NM-03 — Fixture File Naming
**Severity:** Low
**Rule:** Fixture files must follow `<scope>.fixture.ts` and live in a `fixtures/` folder at the project root.

### NM-04 — Test Titles Must Describe Behaviour
**Severity:** Low
**Rule:** Test titles must start with a verb describing user action or expected outcome (e.g., "should display", "allows user to", "verifies that"). Avoid vague titles like "test 1" or "check modal".

### NM-05 — Locator Variable Names Must Be Descriptive
**Severity:** Low
**Rule:** Locator variables must be named for what they represent, not how they are selected.

```typescript
// ❌ Bad
const el = page.locator('button');
const input1 = page.getByRole('textbox');

// ✅ Good
const submitButton = page.getByRole('button', { name: 'Submit' });
const usernameInput = page.getByRole('textbox', { name: 'Username' });
```

---

## Category: Configuration (CF)

### CF-01 — Enable Retries for CI
**Severity:** Medium
**Rule:** `playwright.config.ts` must set `retries: process.env.CI ? 2 : 0` to handle transient failures in CI without masking local bugs.

### CF-02 — Use baseURL
**Severity:** Medium
**Rule:** Do not hard-code URLs in page objects or tests. Set `baseURL` in `playwright.config.ts` and use relative paths in `page.goto()`.

```typescript
// playwright.config.ts
use: { baseURL: 'https://testcms.example.com' }

// page object
await this.page.goto('/Login'); // ✅
await this.page.goto('https://testcms.example.com/Login'); // ❌
```

### CF-03 — Enable Trace for Debugging
**Severity:** Low
**Rule:** Set `trace: 'on-first-retry'` (minimum) in the shared `use` config so that test traces are available for failed CI runs.

### CF-04 — Parallelism Settings
**Severity:** Low
**Rule:** Set `workers: process.env.CI ? 1 : undefined` to avoid resource contention in CI while allowing full parallelism locally.

### CF-05 — Set a Global Timeout
**Severity:** Medium
**Rule:** Always set `timeout` in `playwright.config.ts`. Relying on the default (30 s) can mask slow tests. Choose a value appropriate to your app's performance.

---

## Category: Parallel Execution Safety (PE)

### PE-01 — No Shared Mutable State Between Tests
**Severity:** High
**Rule:** Do not use module-level variables that are written during tests. Each test must be fully self-contained.

### PE-02 — Use storageState for Authentication
**Severity:** Medium
**Rule:** For tests that require authentication, use `storageState` saved by a global setup script instead of logging in inside each test fixture. This avoids redundant logins and reduces flakiness under parallel execution.

### PE-03 — Avoid File System Side Effects Without Unique Paths
**Severity:** Medium
**Rule:** If tests write to the file system (downloads, screenshots), use unique paths (e.g., include `test.info().title` in the path) to prevent parallel tests from overwriting each other.

---

## Rule Index

| ID    | Category               | Severity | Summary                                      |
|-------|------------------------|----------|----------------------------------------------|
| FL-01 | Flaky Patterns         | High     | No hard waits (`waitForTimeout`)             |
| FL-02 | Flaky Patterns         | High     | Use web-first assertions                     |
| FL-03 | Flaky Patterns         | High     | Await navigation after actions               |
| FL-04 | Flaky Patterns         | Medium   | Avoid positional/index locators              |
| FL-05 | Flaky Patterns         | High     | All actions/assertions must be awaited       |
| LO-01 | Locator Quality        | High     | Prefer semantic locators                     |
| LO-02 | Locator Quality        | Medium   | No volatile/auto-generated IDs               |
| LO-03 | Locator Quality        | Medium   | Scope locators within context                |
| LO-04 | Locator Quality        | Low      | Shadow DOM piercing must be documented       |
| AS-01 | Assertions             | Medium   | Use specific assertion methods               |
| AS-02 | Assertions             | High     | Assert after every critical action           |
| AS-03 | Assertions             | Medium   | Set explicit timeouts for slow operations    |
| AS-04 | Assertions             | Low      | Document magic numbers in count assertions   |
| TS-01 | Test Structure         | Medium   | Follow AAA pattern                           |
| TS-02 | Test Structure         | Medium   | One concept per test                         |
| TS-03 | Test Structure         | High     | No conditional logic in tests                |
| TS-04 | Test Structure         | Low      | Use describe blocks for grouping             |
| TS-05 | Test Structure         | High     | Tests must be independent                   |
| FX-01 | Fixtures               | Medium   | Extract repeated setup into fixtures         |
| FX-02 | Fixtures               | Medium   | Fixtures must clean up after use             |
| FX-03 | Fixtures               | Medium   | Load secrets in fixture/config only          |
| FX-04 | Fixtures               | Low      | Scope fixtures appropriately                 |
| PO-01 | Page Object Model      | Medium   | No assertions in page objects                |
| PO-02 | Page Object Model      | Low      | Expose locators as readonly properties       |
| PO-03 | Page Object Model      | Low      | Constructor accepts Page only                |
| PO-04 | Page Object Model      | Low      | Methods return void or meaningful value      |
| NM-01 | Naming Conventions     | Low      | Spec files: `<feature>.spec.ts`             |
| NM-02 | Naming Conventions     | Low      | Page objects: `<feature>.page.ts`           |
| NM-03 | Naming Conventions     | Low      | Fixtures: `<scope>.fixture.ts`              |
| NM-04 | Naming Conventions     | Low      | Test titles must describe behaviour          |
| NM-05 | Naming Conventions     | Low      | Locator variables must be descriptive        |
| CF-01 | Configuration          | Medium   | Retries enabled for CI                       |
| CF-02 | Configuration          | Medium   | Use baseURL, no hard-coded URLs              |
| CF-03 | Configuration          | Low      | Enable trace for debugging                   |
| CF-04 | Configuration          | Low      | Parallelism settings for CI/local           |
| CF-05 | Configuration          | Medium   | Set a global timeout                         |
| PE-01 | Parallel Safety        | High     | No shared mutable state between tests        |
| PE-02 | Parallel Safety        | Medium   | Use storageState for auth                    |
| PE-03 | Parallel Safety        | Medium   | Unique file paths for file system side effects |

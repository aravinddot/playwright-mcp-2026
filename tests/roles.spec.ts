import { expect, test } from '../fixtures/auth.fixture';
import { ClaimsPage } from '../pages/claims.page';
import { RolesPage } from '../pages/roles.page';

test.describe('Roles Management', () => {
  test('Verify user can be able to see Name input box, save and cancel button in roles page', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    await rolesPage.navigateToRoles();
    await rolesPage.openAddRoleDialog();

    await expect(rolesPage.nameInput).toBeVisible();
    await expect(rolesPage.saveButton).toBeVisible();
    await expect(rolesPage.cancelButton).toBeVisible();
  });

  test('Verify the user can be able to login and verify the profile icon', async ({ authenticatedPage }) => {
    const claimsPage = new ClaimsPage(authenticatedPage);

    await expect(claimsPage.profileIcon).toBeVisible();
  });
});

import { Page, expect } from '@playwright/test';

export class RolesPage {
  private readonly administratorMenu;
  private readonly rolesLink;
  private readonly rolesHeading;
  private readonly addButton;
  readonly dialog;
  readonly nameInput;
  readonly saveButton;
  readonly cancelButton;

  constructor(private readonly page: Page) {
    this.administratorMenu = page.getByText('Administrator', { exact: true });
    this.rolesLink = page.getByRole('link', { name: 'Roles' });
    this.rolesHeading = page.getByRole('heading', { name: 'Roles', level: 1 });
    this.addButton = page.getByRole('button', { name: /Add/ });
    this.dialog = page.getByRole('dialog', { name: 'Add Application Role' });
    this.nameInput = this.dialog.getByRole('textbox');
    this.saveButton = this.dialog.getByRole('button', { name: /Save/i });
    this.cancelButton = this.dialog.getByRole('button', { name: 'Cancel' });
  }

  async navigateToRoles(): Promise<void> {
    await this.administratorMenu.click();
    await this.rolesLink.click();
    await expect(this.rolesHeading).toBeVisible();
  }

  async openAddRoleDialog(): Promise<void> {
    await this.addButton.click();
    await expect(this.dialog).toBeVisible();
  }
}

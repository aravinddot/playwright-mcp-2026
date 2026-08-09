import { Page, expect } from '@playwright/test';

export class ClaimsPage {
  readonly profileIcon;
  private readonly newClaimButton;

  constructor(private readonly page: Page) {
    this.newClaimButton = page.getByRole('button', { name: /New Claim/ }).first();
    this.profileIcon = page.locator('img.rz-gravatar');
  }

  async waitForPageLoad(): Promise<void> {
    await expect(this.newClaimButton).toBeVisible({ timeout: 15000 });
  }
}

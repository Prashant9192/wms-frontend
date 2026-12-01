import { expect, test, type Page } from '@playwright/test';

const ADMIN_USER = process.env.EVAL_ADMIN_USERNAME || 'demo_admin';
const ADMIN_PASS = process.env.EVAL_ADMIN_PASSWORD || 'DemoAdmin!2345';
const AUDITOR_USER = process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor';
const AUDITOR_PASS = process.env.EVAL_AUDITOR_PASSWORD || 'DemoAuditor!2345';
const TECH_USER = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician';
const TECH_PASS = process.env.EVAL_TECHNICIAN_PASSWORD || 'DemoTech!2345';

async function loginAs(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByTestId('current-username')).toHaveText(username);
}

test.describe('WMS End-to-End Suite', () => {
  test('enforces role-based login, navigation, and route restrictions', async ({ page }) => {
    // Auditor: read-only, no Load/Unload, no User Management
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);
    await expect(page.getByTestId('current-user-role')).toHaveText('AUDITOR');
    await expect(page.getByRole('button', { name: 'Load Pallet' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Auditor Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'User Management' })).toHaveCount(0);

    // Clicking an occupied cell shows details without Unload button
    const occupiedCell = page.locator('[data-status="OCCUPIED"]').first();
    await occupiedCell.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unload Pallet' })).toHaveCount(0);
    await page.getByLabel('Close pallet details').click();

    // Direct navigation to /users redirects back to /
    await page.goto('/users');
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Technician: can operate, cannot access /auditor or /users
    await loginAs(page, TECH_USER, TECH_PASS);
    await expect(page.getByTestId('current-user-role')).toHaveText('TECHNICIAN');
    await expect(page.getByRole('button', { name: 'Load Pallet', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Auditor Dashboard' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'User Management' })).toHaveCount(0);

    await page.goto('/auditor');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/users');
    await expect(page).toHaveURL(/\/$/);
  });

  test('loads pallet, syncs across second active session within 5s, and unloads pallet', async ({
    browser,
  }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await loginAs(techPage, TECH_USER, TECH_PASS);
      await loginAs(auditorPage, AUDITOR_USER, AUDITOR_PASS);

      // Pick the first currently free storage cell (A2-E5)
      const freeCell = techPage.locator('[data-status="FREE"]').first();
      const targetCode = (await freeCell.getAttribute('data-testid'))!.replace('cell-', '');
      expect(targetCode).not.toBe('A1');

      const suffix = Date.now().toString().slice(-6);
      const palletNumber = `PLT-E2E-${suffix}`;
      const barcode = `BC-E2E-${suffix}`;

      await techPage.getByRole('button', { name: 'Load Pallet', exact: true }).click();
      await techPage.getByLabel('Pallet Number').fill(palletNumber);
      await techPage.getByLabel('Barcode').fill(barcode);
      await techPage.getByLabel('Item / Product Name').fill('E2E Test Actuator');
      await techPage.getByLabel('Quantity').fill('15');
      await techPage.getByLabel('Destination Storage Location').selectOption(targetCode);
      await techPage.getByRole('button', { name: 'Confirm Load' }).click();

      // Verify immediate update on technician map
      await expect(techPage.getByTestId(`cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'OCCUPIED'
      );
      await expect(techPage.getByTestId(`cell-${targetCode}`)).toContainText(palletNumber);

      // Verify second active session updates within 5 seconds via polling
      await expect(auditorPage.getByTestId(`cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'OCCUPIED',
        { timeout: 5000 }
      );
      await expect(auditorPage.getByTestId(`cell-${targetCode}`)).toContainText(palletNumber, {
        timeout: 5000,
      });

      // Unload the pallet as technician
      await techPage.getByTestId(`cell-${targetCode}`).click();
      await techPage.getByRole('button', { name: 'Unload Pallet' }).click();
      await techPage.getByRole('button', { name: 'Confirm Unload via A1' }).click();

      await expect(techPage.getByTestId(`cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'FREE'
      );
      await expect(auditorPage.getByTestId(`cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'FREE',
        { timeout: 5000 }
      );
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });

  test('renders shuttle status and auditor 7-day dashboard', async ({ page }) => {
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);

    // Shuttle Status
    await page.getByRole('link', { name: 'Shuttle Status' }).click();
    await expect(page.getByTestId('shuttle-identifier')).toBeVisible();
    await expect(page.getByTestId('shuttle-status-badge')).toBeVisible();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');

    // Auditor Dashboard
    await page.getByRole('link', { name: 'Auditor Dashboard' }).click();
    await expect(page.getByTestId('auditor-occupied')).toContainText('/ 24');
    await expect(page.getByTestId('auditor-free')).toContainText('/ 24');
    await expect(page.getByTestId('auditor-rate')).toContainText('%');
    await expect(page.getByTestId('occupancy-chart')).toBeVisible();
    await expect(page.getByText('Currently Stored Pallets')).toBeVisible();
    await expect(page.getByText('Recent Stock Movements')).toBeVisible();
  });

  test('allows admin to create a user, update role, and delete the test user', async ({
    page,
  }) => {
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await page.getByRole('link', { name: 'User Management' }).click();

    const testUsername = `e2e_user_${Date.now().toString().slice(-5)}`;
    await page.getByLabel('Username').fill(testUsername);
    await page.getByLabel('Password (min 6 chars)').fill('TempPass123!');
    await page.getByLabel('Role', { exact: true }).selectOption('TECHNICIAN');
    await page.getByRole('button', { name: 'Create User' }).click();

    const row = page.getByTestId(`user-row-${testUsername}`);
    await expect(row).toBeVisible();

    // Update role to AUDITOR
    await row.getByLabel(`Role for ${testUsername}`).selectOption('AUDITOR');
    await expect(page.getByRole('status')).toContainText(`Updated role for "${testUsername}" to AUDITOR`);

    // Clean up test user
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
  });
});

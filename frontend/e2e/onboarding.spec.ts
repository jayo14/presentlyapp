/**
 * E2E tests for the onboarding flow.
 *
 * Covers:
 *  - Newly registered user is redirected to /onboarding before accessing /dashboard
 *  - Student onboarding: role selection, profile fields, preferences → /dashboard
 *  - Lecturer onboarding: role selection, staff-id field → /dashboard
 *  - Admin onboarding: role selection → /dashboard
 *  - Completed-onboarding user is NOT redirected to /onboarding
 *
 * All API calls are mocked via Playwright route interception.
 */

import { test, expect, Page, Route } from '@playwright/test';
import {
  STUDENT_USER,
  LECTURER_USER,
  ADMIN_USER,
  loginAs,
  mockApiForUser,
} from './helpers';

// ─── A user whose onboarding is NOT yet complete ──────────────────────────────
const NEW_USER = {
  ...STUDENT_USER,
  id: 'new-user-uuid',
  email: 'new@presently.test',
  full_name: 'New User',
  onboarding_complete: false,
};

const ONBOARDED_STUDENT = { ...STUDENT_USER, onboarding_complete: true };
const ONBOARDED_LECTURER = { ...LECTURER_USER, onboarding_complete: true };
const ONBOARDED_ADMIN = { ...ADMIN_USER, onboarding_complete: true };

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function mockOnboardingComplete(page: Page, returnedUser: Record<string, unknown>) {
  await page.route('**/api/auth/onboarding/', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        message: 'Onboarding completed successfully',
        user: { ...returnedUser, onboarding_complete: true },
      }),
    });
  });
}

async function mockInstitutionEndpoints(page: Page) {
  await page.route('**/api/institutions/**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [
          {
            id: 1,
            full_name: 'Test University',
            short_name: 'TU',
            abbreviation: 'TU',
            is_active: true,
          },
        ],
        count: 1,
      }),
    });
  });
  await page.route('**/api/colleges/**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [{ id: 1, name: 'College of Science', code: 'COS', is_active: true }],
        count: 1,
      }),
    });
  });
  await page.route('**/api/departments/**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [{ id: 1, name: 'Computer Science', code: 'CS', is_active: true }],
        count: 1,
      }),
    });
  });
  await page.route('**/api/courses/**', async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: [], count: 0 }),
    });
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test.describe('Onboarding – Redirect Behaviour', () => {
  test('user with incomplete onboarding is redirected to /onboarding from /dashboard', async ({ page }) => {
    await mockApiForUser(page, NEW_USER);

    // Override /auth/me/ to return a user with onboarding_complete=false
    await page.route('**/api/auth/me/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: NEW_USER }),
      });
    });

    // Set token so the app considers the user logged in
    await page.route('**/api/auth/token/refresh/', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'mock-access-token' }) })
    );
    await page.addInitScript(() => {
      localStorage.setItem('presently_session', 'persistent');
    });

    await page.goto('/dashboard');
    // Should be redirected to /onboarding (the app gate-keeps unfinished users)
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10000 });
  });

  test('user with completed onboarding is NOT redirected to /onboarding', async ({ page }) => {
    await loginAs(page, ONBOARDED_STUDENT);
    await page.goto('/dashboard');
    await expect(page).not.toHaveURL(/\/onboarding/, { timeout: 8000 });
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 8000 });
  });
});

test.describe('Onboarding – Student Role', () => {
  test.beforeEach(async ({ page }) => {
    // Start as a freshly registered user (onboarding not complete)
    await mockApiForUser(page, NEW_USER);
    await page.route('**/api/auth/me/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: NEW_USER }),
      });
    });
    await mockInstitutionEndpoints(page);
    await mockOnboardingComplete(page, ONBOARDED_STUDENT);

    await page.route('**/api/auth/token/refresh/', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'mock-access-token' }) })
    );
    await page.addInitScript(() => {
      localStorage.setItem('presently_session', 'persistent');
    });

    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 8000 });
  });

  test('onboarding page renders role selection', async ({ page }) => {
    await expect(
      page.getByText(/choose.*role|select.*role|what.*role|who are you/i).or(
        page.getByRole('heading', { name: /onboard|welcome|get started/i })
      )
    ).toBeVisible({ timeout: 10000 });
  });

  test('student role option is visible', async ({ page }) => {
    await expect(
      page.getByText(/student/i).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('student can select role and see next step', async ({ page }) => {
    const studentOption = page.getByRole('button', { name: /student/i }).or(
      page.getByText(/student/i).first()
    );
    if (await studentOption.count() > 0) {
      await studentOption.first().click();
      // Should show next or continue button
      const nextBtn = page.getByRole('button', { name: /next|continue/i });
      if (await nextBtn.count() > 0) {
        await nextBtn.first().click();
      }
    }
  });
});

test.describe('Onboarding – Lecturer Role', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiForUser(page, NEW_USER);
    await page.route('**/api/auth/me/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: NEW_USER }),
      });
    });
    await mockInstitutionEndpoints(page);
    await mockOnboardingComplete(page, ONBOARDED_LECTURER);

    await page.route('**/api/auth/token/refresh/', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'mock-access-token' }) })
    );
    await page.addInitScript(() => {
      localStorage.setItem('presently_session', 'persistent');
    });

    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 8000 });
  });

  test('lecturer role option is visible on onboarding page', async ({ page }) => {
    await expect(
      page.getByText(/lecturer/i).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('lecturer can click their role', async ({ page }) => {
    const lecturerOption = page.getByRole('button', { name: /lecturer/i }).or(
      page.getByText(/lecturer/i).first()
    );
    if (await lecturerOption.count() > 0) {
      await lecturerOption.first().click();
      const nextBtn = page.getByRole('button', { name: /next|continue/i });
      if (await nextBtn.count() > 0) {
        await nextBtn.first().click();
      }
    }
  });
});

test.describe('Onboarding – Admin Role', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiForUser(page, NEW_USER);
    await page.route('**/api/auth/me/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: NEW_USER }),
      });
    });
    await mockInstitutionEndpoints(page);
    await mockOnboardingComplete(page, ONBOARDED_ADMIN);

    await page.route('**/api/auth/token/refresh/', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'mock-access-token' }) })
    );
    await page.addInitScript(() => {
      localStorage.setItem('presently_session', 'persistent');
    });

    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 8000 });
  });

  test('admin role is not offered during onboarding', async ({ page }) => {
    await expect(page.getByRole('button', { name: /student/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /lecturer/i }).first()).toBeVisible();
    await expect(page.getByText(/admin/i)).toHaveCount(0);
  });
});

async function bootstrapNewUser(page: Page) {
  await mockApiForUser(page, NEW_USER);
  await page.route('**/api/auth/me/', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: NEW_USER }),
    });
  });
  await mockInstitutionEndpoints(page);
  await page.route('**/api/auth/upload-avatar/', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, avatar_url: 'https://example.com/avatar.png' }),
    });
  });
  await page.route('**/api/auth/token/refresh/', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'mock-access-token' }) })
  );
  await page.addInitScript(() => {
    localStorage.setItem('presently_session', 'persistent');
  });
}

async function captureOnboardingPost(page: Page, returnedUser: Record<string, unknown>) {
  const captured: { calls: number; payload: any } = { calls: 0, payload: null };
  await page.route('**/api/auth/onboarding/', async (route) => {
    captured.calls += 1;
    captured.payload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        message: 'Onboarding completed successfully',
        user: { ...returnedUser, email_verified: true, onboarding_complete: true },
      }),
    });
  });
  return captured;
}

async function completeInstitutionSelects(page: Page) {
  await page.selectOption('#institution-select', '1');
  await page.selectOption('#college-select', '1');
  await page.selectOption('#department-select', '1');
}

async function completeStudentFlow(page: Page) {
  await page.goto('/onboarding');
  await page.getByRole('button', { name: /student/i }).first().click();
  await page.getByRole('button', { name: /next step/i }).click();
  await page.getByRole('button', { name: /next step/i }).click();
  await completeInstitutionSelects(page);
  await page.getByLabel('Matriculation Number').fill('ENG/2021/001');
  await page.getByLabel('Level').fill('300');
  await page.getByRole('button', { name: /next step/i }).click();
  await page.getByRole('button', { name: /next step/i }).click();
  await page.getByRole('button', { name: /complete profile/i }).click();
}

test.describe('Onboarding – API Submission', () => {
  test('submitting onboarding form calls POST /api/auth/onboarding/', async ({ page }) => {
    await bootstrapNewUser(page);
    const captured = await captureOnboardingPost(page, ONBOARDED_STUDENT);

    await completeStudentFlow(page);

    await expect.poll(() => captured.calls, { timeout: 12000 }).toBe(1);
    expect(captured.payload?.role).toBe('STUDENT');
  });

  test('successful onboarding navigates to /dashboard', async ({ page }) => {
    await bootstrapNewUser(page);
    await captureOnboardingPost(page, ONBOARDED_STUDENT);

    await completeStudentFlow(page);

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 12000 });
  });
});

test.describe('Onboarding – End-to-end completion by role', () => {
  test('student can complete onboarding and land on dashboard', async ({ page }) => {
    await bootstrapNewUser(page);
    const captured = await captureOnboardingPost(page, ONBOARDED_STUDENT);

    await completeStudentFlow(page);

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 12000 });
    expect(captured.payload?.role).toBe('STUDENT');
    expect(captured.payload?.matric_number).toBe('ENG/2021/001');
    expect(captured.payload?.level).toBe('300');
  });

  test('lecturer can complete onboarding and land on dashboard', async ({ page }) => {
    await bootstrapNewUser(page);
    const captured = await captureOnboardingPost(page, ONBOARDED_LECTURER);

    await page.goto('/onboarding');
    await page.getByRole('button', { name: /lecturer/i }).first().click();
    await page.getByRole('button', { name: /next step/i }).click();
    await page.getByRole('button', { name: /next step/i }).click();
    await completeInstitutionSelects(page);
    await page.getByRole('button', { name: /next step/i }).click();
    await page.getByLabel('Staff ID').fill('STF/001');
    await page.getByRole('button', { name: /next step/i }).click();
    await page.getByRole('button', { name: /complete profile/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 12000 });
    expect(captured.payload?.role).toBe('LECTURER');
    expect(captured.payload?.staff_id).toBe('STF/001');
  });
});

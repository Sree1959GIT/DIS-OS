import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { nativeZoomWindow } from './native-zoom';

test('explicit BA preview approval, saved exact inputs and Viewer history remain offline', async ({
  page,
  request,
}, info) => {
  const headers = { Authorization: 'Bearer demo-steward' };
  const title = `Fictional Groq workshop ${info.project.name} ${Date.now()}`;
  const response = await request.post('/api/cases', {
    headers,
    data: {
      title,
      question: 'Keep in-house control or use vendor capacity?',
      options: ['In-house', 'Vendor'],
      constraints: [
        'In-house control matters',
        'Vendor reduces staffing needs — assumption only',
      ],
    },
  });
  expect(response.status()).toBe(201);
  const value = await response.json();
  expect(
    (
      await request.post(`/api/cases/${value.id}/claims`, {
        headers,
        data: {
          kind: 'assumption',
          text: 'Vendor capacity is available in this fictional scenario',
          evidence: [],
        },
      })
    ).status(),
  ).toBe(201);
  await page.goto(`/?view=cases&case=${value.id}`);
  await page.getByLabel('Local demo session').selectOption('steward');
  await page
    .getByText('Optional Business Analyst (Groq)', { exact: true })
    .click();
  const panel = page.getByRole('region', { name: 'Opt-in Business Analyst' });
  await expect(
    panel.getByText('OFFLINE MOCK — no provider calls', { exact: true }),
  ).toBeVisible();
  await panel
    .getByRole('button', { name: 'Preview exact Business Analyst inputs' })
    .click();
  await expect(
    panel.getByRole('heading', { name: 'Review before approving' }),
  ).toBeVisible();
  await expect(
    panel.getByText(/Vendor capacity is available.* v1/),
  ).toBeVisible();
  const form = panel.getByRole('form', { name: 'Approve Groq request' });
  await form.getByRole('checkbox').nth(0).check();
  await form.getByRole('checkbox').nth(1).check();
  await form
    .getByLabel('Approval reason')
    .fill('Fictional comparison, explicit offline acceptance');
  await form
    .getByRole('button', { name: 'Approve and request Groq comparison' })
    .focus();
  await page.keyboard.press('Enter');
  const saved = panel.getByText(/OFFLINE MOCK — completed/);
  await expect(saved).toBeVisible();
  await saved.click();
  await expect(
    panel.getByText('What is the total cost and how will it be evidenced?', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    panel.getByText(
      'Potential advantages to investigate: In-house control matters',
      { exact: true },
    ),
  ).toBeVisible();
  const history = await request.get(`/api/cases/${value.id}/business-analyst`, {
    headers,
  });
  const record = (await history.json()).records[0];
  expect(record.inputs.case.version).toBe(1);
  expect(record.verification).toBe('passed');
  expect(record.factual_support_eligible).toBe(false);
  expect(
    (
      await request.put(`/api/cases/${value.id}`, {
        headers,
        data: {
          title,
          question: 'New fictional question after review',
          options: ['Revised option', 'Vendor'],
          constraints: [],
          expected_version: 1,
          reason: 'Test exact historical snapshot',
        },
      })
    ).status(),
  ).toBe(200);
  await page.reload();
  await page
    .getByText('Optional Business Analyst (Groq)', { exact: true })
    .click();
  await panel.getByText(/OFFLINE MOCK — completed/).click();
  await expect(
    panel.getByRole('heading', {
      name: 'Historical question: Keep in-house control or use vendor capacity?',
    }),
  ).toBeVisible();
  await expect(
    panel.getByRole('heading', { name: 'In-house', exact: true }),
  ).toBeVisible();
  await panel.screenshot({
    path: info.outputPath('groq-offline-result-wide.png'),
  });
  await page.getByLabel('Local demo session').selectOption('viewer');
  await page
    .getByText('Optional Business Analyst (Groq)', { exact: true })
    .click();
  await expect(
    panel.getByRole('button', {
      name: 'Preview exact Business Analyst inputs',
    }),
  ).toHaveCount(0);
  await panel.getByText(/OFFLINE MOCK — completed/).click();
  await expect(panel.getByText(/Reference verification: passed/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .include('[aria-label="Opt-in Business Analyst"]')
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.screenshot({
    path: info.outputPath('groq-offline-workflow.png'),
    fullPage: true,
  });
});

test('BA exact preview remains keyboard usable at native 200 percent without dispatch', async ({
  request,
}, info) => {
  const response = await request.post('/api/cases', {
    headers: { Authorization: 'Bearer demo-steward' },
    data: {
      title: 'Fictional native zoom review',
      question: 'Which workshop option?',
      options: ['In-house', 'Vendor'],
      constraints: ['Capacity is unknown'],
    },
  });
  expect(response.status()).toBe(201);
  const value = await response.json();
  const { context, page, factor } = await nativeZoomWindow(
    `${info.project.use.baseURL}/?view=cases&case=${value.id}`,
  );
  try {
    await page.getByLabel('Local demo session').selectOption('steward');
    await page
      .getByText('Optional Business Analyst (Groq)', { exact: true })
      .focus();
    await page.keyboard.press('Enter');
    const panel = page.getByRole('region', { name: 'Opt-in Business Analyst' });
    const preview = panel.getByRole('button', {
      name: 'Preview exact Business Analyst inputs',
    });
    await expect(preview).toBeEnabled();
    await preview.focus();
    await page.keyboard.press('Enter');
    await expect(
      panel.getByRole('heading', { name: 'Review before approving' }),
    ).toBeVisible();
    expect(factor).toBe(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await panel.screenshot({
      path: info.outputPath('groq-native-200-preview.png'),
    });
  } finally {
    await context.close();
  }
});

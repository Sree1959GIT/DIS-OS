import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { nativeZoomWindow } from './native-zoom';

async function simple(page: Page) {
  await page.goto('/?view=conversation');
  await page
    .getByRole('button', { name: 'Try a simple fictional decision' })
    .click();
  await page.getByRole('button', { name: 'Small and reversible' }).click();
  await page
    .getByLabel('Your reply')
    .fill('Reduce fictional team interruptions');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await page
    .getByRole('button', { name: 'Yes, that captures my decision' })
    .click();
}
async function workspace(page: Page) {
  await page
    .getByRole('button', {
      name: 'Review and save the proposal in a workspace',
    })
    .click();
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await expect(
    page.getByRole('form', { name: 'Save proposed team' }),
  ).toBeVisible();
}
test('anonymous clarification, first saved artifact, exact approval, revision and reopening without execution', async ({
  page,
}) => {
  let creates = 0,
    starts = 0;
  page.on('request', (r) => {
    if (r.method() !== 'POST') return;
    if (r.url().endsWith('/api/cases')) creates++;
    if (r.url().endsWith('/runs')) starts++;
  });
  await page.goto('/?view=conversation');
  await page.getByLabel('Your reply').fill('Help me');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(page.getByText(/Let’s make that concrete/)).toBeVisible();
  await simple(page);
  await expect(page.getByText(/Provisional offline suggestion/)).toContainText(
    'One-to-one advisor',
  );
  await workspace(page);
  await expect(
    page.getByLabel('Question for One-to-one advisor (offline)'),
  ).toBeVisible();
  const save = page.getByRole('form', { name: 'Save proposed team' });
  await save
    .getByLabel('Why save or revise this proposed team?')
    .fill('Save fictional clarification only');
  await save
    .getByRole('button', { name: 'Save proposed team', exact: true })
    .click();
  const approval = page.getByRole('form', {
    name: 'Approve exact proposed team',
  });
  await approval.getByRole('checkbox').check();
  await approval
    .getByLabel('Planning approval reason')
    .fill('Reviewed exact planning scope');
  await approval.getByRole('button').click();
  await expect(
    page.getByText(/Planning approval recorded for this exact saved scope/),
  ).toBeVisible();
  const id = new URL(page.url()).searchParams.get('plan');
  expect(id).toBeTruthy();
  await page
    .getByRole('button', { name: 'Inspect original proposal v1' })
    .click();
  await expect(
    page.getByRole('article', { name: 'Historical planning version' }),
  ).toContainText('v1');
  await page
    .getByLabel('Question for One-to-one advisor (offline)')
    .fill('Which unknown would make this clarification useful?');
  await expect(
    page.getByText(/current draft has changes and is unapproved/),
  ).toBeVisible();
  await expect(approval).toHaveCount(0);
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await save
    .getByLabel('Why save or revise this proposed team?')
    .fill('Revise assigned question explicitly');
  await save
    .getByRole('button', { name: 'Save revised proposed team' })
    .click();
  await expect(approval).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('simple-plan.png'),
    fullPage: true,
  });
  await page.reload();
  await simpleEntryAccess(page);
  await expect(page.getByText(/Saved plan v3/)).toBeVisible();
  await expect(
    page.getByLabel('Question for One-to-one advisor (offline)'),
  ).toHaveValue('Which unknown would make this clarification useful?');
  expect(creates).toBe(0);
  expect(starts).toBe(0);
  await page.getByLabel('Fictional workspace role').selectOption('viewer');
  await expect(page.getByText(/Saved plan v3/)).toBeVisible();
  await expect(
    page.getByRole('form', { name: 'Save proposed team' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('form', { name: 'Approve exact proposed team' }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Inspect original proposal v1' })
    .click();
  await expect(
    page.getByRole('article', { name: 'Historical planning version' }),
  ).toBeVisible();
});
async function simpleEntryAccess(page: Page) {
  await page
    .getByRole('button', { name: 'Try a simple fictional decision' })
    .click();
  await page.getByRole('button', { name: 'Small and reversible' }).click();
  await page.getByRole('button', { name: 'Leave unknown' }).click();
  await page
    .getByRole('button', { name: 'Yes, that captures my decision' })
    .click();
  await page
    .getByRole('button', {
      name: 'Review and save the proposal in a workspace',
    })
    .click();
}
test('complex intent adapts questions, role preferences, exact question editing and mandatory safeguards', async ({
  page,
}) => {
  await page.goto('/?view=conversation');
  await page
    .getByRole('button', { name: 'Try a complex fictional decision' })
    .click();
  await page
    .getByRole('button', { name: 'Costs, people or lasting risks' })
    .click();
  await page
    .getByLabel('Your reply')
    .fill('Explore demand without risking the existing team');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(page.getByText(/You mentioned a team, budget/)).toBeVisible();
  await page.getByLabel('Your reply').fill('Protect capacity; budget unknown');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await page.getByRole('button', { name: 'Leave unknown' }).click();
  await page
    .getByRole('button', { name: 'Yes, that captures my decision' })
    .click();
  await workspace(page);
  await page.getByRole('button', { name: 'More perspectives' }).click();
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await expect(page.locator('.conversation-perspective')).toHaveCount(6);
  const before = await page.locator('.conversation-perspective').count();
  await page.getByRole('button', { name: 'Fewer perspectives' }).click();
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await expect
    .poll(() => page.locator('.conversation-perspective').count())
    .toBeLessThan(before);
  await page
    .getByText('Choose particular perspectives', { exact: true })
    .click();
  await expect(
    page.getByRole('checkbox', { name: /Verifier · mandatory/ }),
  ).toBeDisabled();
  await page
    .getByRole('checkbox', { name: 'Adversarial Reviewer', exact: true })
    .check();
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await expect(
    page.getByLabel('Question for Adversarial Reviewer'),
  ).toBeVisible();
  await page
    .getByLabel('Question for Business Analyst')
    .fill('Which assumptions about fictional demand should be checked first?');
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await page
    .getByLabel('Why save or revise this proposed team?')
    .fill('Review fictional multi-perspective plan');
  await page
    .getByRole('button', { name: 'Save proposed team', exact: true })
    .click();
  await page.screenshot({
    path: test.info().outputPath('complex-plan.png'),
    fullPage: true,
  });
  await expect(page.getByText(/No specialist has executed/)).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath('conversation-320.png'),
    fullPage: true,
  });
});
test('keyboard, native zoom and actual voice feature assessment without audio capture', async ({
  page,
}) => {
  await page.goto('/?view=conversation');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to advisor conversation' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const voice = await page.evaluate(() => {
    type RecognitionAPI = {
      prototype?: object;
      available?: unknown;
      install?: unknown;
    };
    const host = window as unknown as {
      SpeechRecognition?: RecognitionAPI;
      webkitSpeechRecognition?: RecognitionAPI;
    };
    const recognition = host.SpeechRecognition ?? host.webkitSpeechRecognition;
    return {
      secureContext: isSecureContext,
      mediaDevices: !!navigator.mediaDevices,
      mediaRecorder: 'MediaRecorder' in window,
      speechRecognition: !!recognition,
      processLocallyProperty:
        !!recognition?.prototype && 'processLocally' in recognition.prototype,
      availabilityAPI: typeof recognition?.available === 'function',
      installAPI: typeof recognition?.install === 'function',
      captureRequested: false,
      transcriptionOrModelDownloadAttempted: false,
    };
  });
  await test.info().attach('voice-capabilities.json', {
    body: JSON.stringify(voice),
    contentType: 'application/json',
  });
  await expect(page.getByText(/Voice is not configured/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: /microphone|record audio/i }),
  ).toHaveCount(0);
  const zoom = await nativeZoomWindow(
    new URL('/?view=conversation', page.url()).href,
  );
  try {
    await expect(zoom.page.getByLabel('Your reply')).toBeVisible();
    await zoom.page
      .getByLabel('Your reply')
      .fill('Which fictional scheduling change should we explore?');
    await zoom.page.getByRole('button', { name: 'Send reply' }).click();
    await expect(
      zoom.page.getByRole('button', { name: 'Small and reversible' }),
    ).toBeVisible();
    expect(
      await zoom.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await zoom.page.screenshot({
      path: test.info().outputPath('conversation-native-200.png'),
      fullPage: true,
    });
  } finally {
    await zoom.context.close();
  }
});

test('late authorized preview cannot restore protected proposal after role invalidation; legitimate recovery works', async ({
  page,
}) => {
  await simple(page);
  await page
    .getByRole('button', {
      name: 'Review and save the proposal in a workspace',
    })
    .click();
  let release!: () => void;
  let received!: () => void;
  const held = new Promise<void>((r) => {
    release = r;
  });
  const ready = new Promise<void>((r) => {
    received = r;
  });
  await page.route('**/api/advisor/preview', async (route) => {
    const response = await route.fetch();
    received();
    await held;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await ready;
  await page.getByLabel('Fictional workspace role').selectOption('viewer');
  release();
  await expect(
    page.getByLabel('Question for One-to-one advisor (offline)'),
  ).toHaveCount(0);
  await expect(
    page.getByRole('form', { name: 'Save proposed team' }),
  ).toHaveCount(0);
  await page.unroute('**/api/advisor/preview');
  await page.getByLabel('Fictional workspace role').selectOption('analyst');
  await page.getByRole('button', { name: 'Update team proposal' }).click();
  await expect(
    page.getByRole('form', { name: 'Save proposed team' }),
  ).toBeVisible();
});

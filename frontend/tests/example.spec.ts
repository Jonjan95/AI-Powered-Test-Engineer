import { expect, test } from '@playwright/test'

test('shows the projects and user stories workflow', async ({ page }) => {
  const generatedTestCase = {
    id: '33333333-3333-3333-3333-333333333333',
    userStoryId: '22222222-2222-2222-2222-222222222222',
    title: 'Successful sign in',
    preconditions: 'The customer has an account.',
    testSteps: 'Open sign in and submit valid credentials.',
    expectedResult: 'The customer account opens.',
    testType: 'FUNCTIONAL',
    createdAt: '2026-06-25T10:06:00Z',
  }
  const generatedPlaywrightTest = {
    id: '44444444-4444-4444-4444-444444444444',
    userStoryId: '22222222-2222-2222-2222-222222222222',
    fileName: 'customer-signs-in.spec.ts',
    scriptContent: `import { test, expect } from '@playwright/test'

test('customer signs in', async ({ page }) => {
  await page.goto('/sign-in')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})`,
    createdAt: '2026-06-25T10:10:00Z',
  }
  let storedTestCases: typeof generatedTestCase[] = []
  let storedPlaywrightTests: typeof generatedPlaywrightTest[] = []

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          ;(window as typeof window & { copiedPlaywrightCode?: string }).copiedPlaywrightCode = text
        },
      },
    })
  })

  await page.route('**/api/projects', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        json: [
          {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Customer portal',
            description: 'Tests for the customer-facing portal',
            createdAt: '2026-06-25T10:00:00Z',
            updatedAt: '2026-06-25T10:00:00Z',
          },
        ],
      })
      return
    }

    await route.fallback()
  })

  await page.route('**/api/projects/11111111-1111-1111-1111-111111111111', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Customer portal',
        description: 'Tests for the customer-facing portal',
        createdAt: '2026-06-25T10:00:00Z',
        updatedAt: '2026-06-25T10:00:00Z',
      },
    })
  })

  await page.route('**/api/projects/*/user-stories', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        json: [
          {
            id: '22222222-2222-2222-2222-222222222222',
            projectId: '11111111-1111-1111-1111-111111111111',
            title: 'Customer signs in',
            description: 'As a customer, I want to sign in to my account.',
            acceptanceCriteria: 'Valid credentials open the account dashboard.',
            createdAt: '2026-06-25T10:05:00Z',
          },
        ],
      })
      return
    }

    await route.fallback()
  })

  await page.route('**/api/user-stories/22222222-2222-2222-2222-222222222222', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '22222222-2222-2222-2222-222222222222',
        projectId: '11111111-1111-1111-1111-111111111111',
        title: 'Customer signs in',
        description: 'As a customer, I want to sign in to my account.',
        acceptanceCriteria: 'Valid credentials open the account dashboard.',
        createdAt: '2026-06-25T10:05:00Z',
      },
    })
  })

  await page.route('**/api/user-stories/*/test-cases/generate', async (route) => {
    if (route.request().method() === 'POST') {
      storedTestCases = [generatedTestCase]
      await route.fulfill({
        contentType: 'application/json',
        status: 201,
        json: storedTestCases,
      })
      return
    }

    await route.fallback()
  })

  await page.route('**/api/user-stories/*/test-cases', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        json: storedTestCases,
      })
      return
    }

    await route.fallback()
  })

  await page.route('**/api/user-stories/*/playwright-tests/generate', async (route) => {
    if (route.request().method() === 'POST') {
      storedPlaywrightTests = [generatedPlaywrightTest]
      await route.fulfill({
        contentType: 'application/json',
        status: 201,
        json: generatedPlaywrightTest,
      })
      return
    }

    await route.fallback()
  })

  await page.route('**/api/user-stories/*/playwright-tests', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        json: storedPlaywrightTests,
      })
      return
    }

    await route.fallback()
  })

  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'New project' })).toBeVisible()
  await page.getByRole('link', { name: /Customer portal/ }).click()
  await expect(page).toHaveURL(/\/projects\/11111111-1111-1111-1111-111111111111$/)
  await expect(page.getByRole('heading', { name: 'Customer portal' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Add a user story' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'User stories', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /^Customer signs in\b/ }).click()
  await expect(page).toHaveURL(
    /\/projects\/11111111-1111-1111-1111-111111111111\/user-stories\/22222222-2222-2222-2222-222222222222$/,
  )
  await expect(page.getByRole('heading', { name: 'Customer signs in' })).toBeVisible()
  await expect(page.getByText('As a customer, I want to sign in to my account.')).toBeVisible()
  await expect(page.getByText('Valid credentials open the account dashboard.')).toBeVisible()

  const generatePlaywrightTestsButton = page.getByRole('button', {
    name: 'Generate Playwright tests',
  })
  await expect(generatePlaywrightTestsButton).toBeDisabled()
  await expect(
    page.getByText('Generate test cases first before generating Playwright tests.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Generate test cases' }).click()
  await expect(generatePlaywrightTestsButton).toBeEnabled()
  await expect(page.getByRole('heading', { name: generatedTestCase.title })).toBeVisible()
  await expect(page.getByText(generatedTestCase.preconditions)).toBeVisible()
  await expect(page.getByText(generatedTestCase.testSteps)).toBeVisible()
  await expect(page.getByText(generatedTestCase.expectedResult)).toBeVisible()

  await generatePlaywrightTestsButton.click()

  await expect(
    page.getByRole('heading', { name: 'customer-signs-in.spec.ts', exact: true }),
  ).toBeVisible()
  await expect(page.locator('pre')).toContainText("import { test, expect } from '@playwright/test'")

  await page.getByRole('button', { name: 'Copy code' }).click()
  await expect(
    page.getByText('Copied customer-signs-in.spec.ts to the clipboard.'),
  ).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as typeof window & { copiedPlaywrightCode?: string }).copiedPlaywrightCode,
      ),
    )
    .toBe(generatedPlaywrightTest.scriptContent)

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download .spec.ts' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe(generatedPlaywrightTest.fileName)
})

test('shows a readable backend error without exposing raw JSON', async ({ page }) => {
  await page.route('**/api/projects', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      status: 500,
      body: JSON.stringify({ status: 500, errors: [{ code: 'database_unavailable' }] }),
    })
  })

  await page.goto('/')

  await expect(page.getByText('Could not load projects. Please try again.')).toBeVisible()
  await expect(page.getByText(/database_unavailable/)).toHaveCount(0)
})

test('creates a project and a user story in the routed workspace', async ({ page }) => {
  const project = {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Customer portal',
    description: 'Tests for customers',
    createdAt: '2026-06-25T10:00:00Z',
    updatedAt: '2026-06-25T10:00:00Z',
  }
  const story = {
    id: '22222222-2222-2222-2222-222222222222',
    projectId: project.id,
    title: 'Customer signs in',
    description: 'A customer can access the account.',
    acceptanceCriteria: null,
    createdAt: '2026-06-25T10:05:00Z',
  }

  await page.route('**/api/projects', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ contentType: 'application/json', status: 201, json: project })
      return
    }
    await route.fulfill({ contentType: 'application/json', json: [] })
  })
  await page.route(`**/api/projects/${project.id}`, async (route) => {
    await route.fulfill({ contentType: 'application/json', json: project })
  })
  await page.route('**/api/projects/*/user-stories', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ contentType: 'application/json', status: 201, json: story })
      return
    }
    await route.fulfill({ contentType: 'application/json', json: [] })
  })
  await page.route('**/api/user-stories/*/test-cases', async (route) => {
    await route.fulfill({ contentType: 'application/json', json: [] })
  })
  await page.route('**/api/user-stories/*/playwright-tests', async (route) => {
    await route.fulfill({ contentType: 'application/json', json: [] })
  })

  await page.goto('/')
  await page.getByLabel('Name', { exact: true }).fill(project.name)
  await page.getByLabel('Description', { exact: true }).fill(project.description)
  await page.getByRole('button', { name: 'Create project' }).click()
  await page.getByRole('link', { name: /Customer portal/ }).click()

  await page.getByLabel('Title', { exact: true }).fill(story.title)
  await page.getByLabel('Description', { exact: true }).fill(story.description)
  await page.getByRole('button', { name: 'Create user story' }).click()

  await expect(page.getByRole('link', { name: /^Customer signs in\b/ })).toBeVisible()
})

test('shows validation messages before submitting invalid forms', async ({ page }) => {
  let projectPostRequests = 0
  let userStoryPostRequests = 0

  await page.route('**/api/projects', async (route) => {
    if (route.request().method() === 'POST') {
      projectPostRequests += 1
      await route.fulfill({ status: 400 })
      return
    }

    await route.fulfill({
      contentType: 'application/json',
      json: [
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Customer portal',
          description: null,
          createdAt: '2026-06-25T10:00:00Z',
          updatedAt: '2026-06-25T10:00:00Z',
        },
      ],
    })
  })

  await page.route('**/api/projects/*/user-stories', async (route) => {
    if (route.request().method() === 'POST') {
      userStoryPostRequests += 1
      await route.fulfill({ status: 400 })
      return
    }

    await route.fulfill({ contentType: 'application/json', json: [] })
  })

  await page.route('**/api/projects/11111111-1111-1111-1111-111111111111', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Customer portal',
        description: null,
        createdAt: '2026-06-25T10:00:00Z',
        updatedAt: '2026-06-25T10:00:00Z',
      },
    })
  })

  await page.goto('/')

  await page.getByLabel('Name', { exact: true }).fill('   ')
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByText('Project name is required.')).toBeVisible()
  expect(projectPostRequests).toBe(0)

  await page.getByRole('link', { name: /Customer portal/ }).click()
  await page.getByLabel('Title', { exact: true }).fill('   ')
  await page.getByLabel('Description', { exact: true }).fill('   ')
  await page.getByRole('button', { name: 'Create user story' }).click()
  await expect(page.getByText('User story title is required.')).toBeVisible()
  await expect(page.getByText('User story description is required.')).toBeVisible()
  expect(userStoryPostRequests).toBe(0)
})

test('shows a clear message when the backend cannot be reached', async ({ page }) => {
  await page.route('**/api/projects', async (route) => route.abort('connectionrefused'))

  await page.goto('/')

  await expect(
    page.getByText('Could not connect to the server. Check your connection and try again.'),
  ).toBeVisible()
})

test('shows a clear error when a project detail route cannot be loaded', async ({ page }) => {
  await page.route('**/api/projects/99999999-9999-9999-9999-999999999999', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      status: 404,
      json: {
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        message: 'Project not found: 99999999-9999-9999-9999-999999999999',
      },
    })
  })

  await page.goto('/projects/99999999-9999-9999-9999-999999999999')

  await expect(page.getByRole('heading', { name: 'Project workspace unavailable' })).toBeVisible()
  await expect(
    page.getByText('Project not found: 99999999-9999-9999-9999-999999999999'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Return to projects' })).toBeVisible()
})

test('shows a clear error when a user story detail route cannot be loaded', async ({ page }) => {
  await page.route('**/api/projects/11111111-1111-1111-1111-111111111111', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Customer portal',
        description: null,
        createdAt: '2026-06-25T10:00:00Z',
        updatedAt: '2026-06-25T10:00:00Z',
      },
    })
  })
  await page.route('**/api/user-stories/99999999-9999-9999-9999-999999999999', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      status: 404,
      json: {
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
        message: 'User story not found: 99999999-9999-9999-9999-999999999999',
      },
    })
  })

  await page.goto(
    '/projects/11111111-1111-1111-1111-111111111111/user-stories/99999999-9999-9999-9999-999999999999',
  )

  await expect(page.getByRole('heading', { name: 'User story unavailable' })).toBeVisible()
  await expect(
    page.getByText('User story not found: 99999999-9999-9999-9999-999999999999'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Return to project' })).toBeVisible()
})

test('shows the backend AI generation detail as readable text', async ({ page }) => {
  await page.route('**/api/projects', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: [
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Customer portal',
          description: null,
          createdAt: '2026-06-25T10:00:00Z',
          updatedAt: '2026-06-25T10:00:00Z',
        },
      ],
    })
  })
  await page.route('**/api/projects/11111111-1111-1111-1111-111111111111', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Customer portal',
        description: null,
        createdAt: '2026-06-25T10:00:00Z',
        updatedAt: '2026-06-25T10:00:00Z',
      },
    })
  })
  await page.route('**/api/projects/*/user-stories', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: [
        {
          id: '22222222-2222-2222-2222-222222222222',
          projectId: '11111111-1111-1111-1111-111111111111',
          title: 'Customer signs in',
          description: null,
          acceptanceCriteria: null,
          createdAt: '2026-06-25T10:05:00Z',
        },
      ],
    })
  })
  await page.route('**/api/user-stories/22222222-2222-2222-2222-222222222222', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      json: {
        id: '22222222-2222-2222-2222-222222222222',
        projectId: '11111111-1111-1111-1111-111111111111',
        title: 'Customer signs in',
        description: null,
        acceptanceCriteria: null,
        createdAt: '2026-06-25T10:05:00Z',
      },
    })
  })
  await page.route('**/api/user-stories/*/test-cases', async (route) => {
    await route.fulfill({ contentType: 'application/json', json: [] })
  })
  await page.route('**/api/user-stories/*/playwright-tests', async (route) => {
    await route.fulfill({ contentType: 'application/json', json: [] })
  })
  await page.route('**/api/user-stories/*/test-cases/generate', async (route) => {
    await route.fulfill({
      contentType: 'application/problem+json',
      status: 502,
      body: JSON.stringify({
        title: 'AI generation failed',
        detail: 'The AI service is temporarily unavailable. Please try again.',
        status: 502,
      }),
    })
  })

  await page.goto('/')
  await page.getByRole('link', { name: /Customer portal/ }).click()
  await page.getByRole('link', { name: /^Customer signs in\b/ }).click()
  await page.getByRole('button', { name: 'Generate test cases' }).click()

  await expect(
    page.getByText('The AI service is temporarily unavailable. Please try again.'),
  ).toBeVisible()
  await expect(page.getByText(/"title":"AI generation failed"/)).toHaveCount(0)
})

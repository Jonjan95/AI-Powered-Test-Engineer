import type {
  CreateProjectRequest,
  CreateUserStoryRequest,
  PlaywrightTest,
  Project,
  TestCase,
  UserStory,
} from '../types/api'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080'

const NETWORK_ERROR_MESSAGE =
  'Could not connect to the server. Check your connection and try again.'

class ApiRequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiRequestError'
  }
}

function getStringProperty(value: unknown, property: string): string | null {
  if (!value || typeof value !== 'object') return null

  const candidate = (value as Record<string, unknown>)[property]
  return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null
}

function parseResponseError(responseBody: string): string | null {
  if (!responseBody.trim()) return null

  try {
    const error = JSON.parse(responseBody) as unknown

    // Supports Spring Problem Details and common API error response shapes.
    return getStringProperty(error, 'detail') ?? getStringProperty(error, 'message')
  } catch {
    const plainText = responseBody.trim()
    const looksLikeMarkup = /<[^>]+>/.test(plainText)
    return !looksLikeMarkup && plainText.length <= 500 ? plainText : null
  }
}

export function getErrorMessage(error: unknown, fallbackMessage: string): string {
  return error instanceof ApiRequestError ? error.message : fallbackMessage
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  fallbackMessage = 'The request could not be completed. Please try again.',
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    throw new ApiRequestError(NETWORK_ERROR_MESSAGE)
  }

  if (!response.ok) {
    const responseBody = await response.text()
    throw new ApiRequestError(parseResponseError(responseBody) ?? fallbackMessage)
  }

  return response.json() as Promise<T>
}

export function getProjects(): Promise<Project[]> {
  return request<Project[]>('/api/projects', {}, 'Could not load projects. Please try again.')
}

export function getProject(projectId: string): Promise<Project> {
  return request<Project>(
    `/api/projects/${projectId}`,
    {},
    'Could not load the project. Please try again.',
  )
}

export function createProject(project: CreateProjectRequest): Promise<Project> {
  return request<Project>(
    '/api/projects',
    {
      method: 'POST',
      body: JSON.stringify(project),
    },
    'Could not create the project. Please try again.',
  )
}

export function getUserStories(projectId: string): Promise<UserStory[]> {
  return request<UserStory[]>(
    `/api/projects/${projectId}/user-stories`,
    {},
    'Could not load user stories. Please try again.',
  )
}

export function getUserStory(userStoryId: string): Promise<UserStory> {
  return request<UserStory>(
    `/api/user-stories/${userStoryId}`,
    {},
    'Could not load the user story. Please try again.',
  )
}

export function createUserStory(
  projectId: string,
  userStory: CreateUserStoryRequest,
): Promise<UserStory> {
  return request<UserStory>(
    `/api/projects/${projectId}/user-stories`,
    {
      method: 'POST',
      body: JSON.stringify(userStory),
    },
    'Could not create the user story. Please try again.',
  )
}

export function getTestCases(userStoryId: string): Promise<TestCase[]> {
  return request<TestCase[]>(
    `/api/user-stories/${userStoryId}/test-cases`,
    {},
    'Could not load test cases. Please try again.',
  )
}

export function generateTestCases(userStoryId: string): Promise<TestCase[]> {
  return request<TestCase[]>(
    `/api/user-stories/${userStoryId}/test-cases/generate`,
    { method: 'POST' },
    'AI could not generate test cases. Please try again.',
  )
}

export function getPlaywrightTests(userStoryId: string): Promise<PlaywrightTest[]> {
  return request<PlaywrightTest[]>(
    `/api/user-stories/${userStoryId}/playwright-tests`,
    {},
    'Could not load Playwright tests. Please try again.',
  )
}

export function generatePlaywrightTest(userStoryId: string): Promise<PlaywrightTest> {
  return request<PlaywrightTest>(
    `/api/user-stories/${userStoryId}/playwright-tests/generate`,
    { method: 'POST' },
    'AI could not generate a Playwright test. Please try again.',
  )
}

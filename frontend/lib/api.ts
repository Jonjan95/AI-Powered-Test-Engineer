import type {
  CreateProjectRequest,
  CreateUserStoryRequest,
  PlaywrightTest,
  Project,
  TestCase,
  UserStory,
} from '../types/api'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const responseBody = await response.text()
    let message = responseBody

    try {
      const error = JSON.parse(responseBody) as { detail?: unknown; message?: unknown }
      if (typeof error.detail === 'string') message = error.detail
      else if (typeof error.message === 'string') message = error.message
    } catch {
      // Non-JSON error responses are displayed as plain text.
    }

    throw new Error(message || `${response.status} ${response.statusText}`)
  }

  return response.json() as Promise<T>
}

export function getProjects(): Promise<Project[]> {
  return request<Project[]>('/api/projects')
}

export function createProject(project: CreateProjectRequest): Promise<Project> {
  return request<Project>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  })
}

export function getUserStories(projectId: string): Promise<UserStory[]> {
  return request<UserStory[]>(`/api/projects/${projectId}/user-stories`)
}

export function createUserStory(
  projectId: string,
  userStory: CreateUserStoryRequest,
): Promise<UserStory> {
  return request<UserStory>(`/api/projects/${projectId}/user-stories`, {
    method: 'POST',
    body: JSON.stringify(userStory),
  })
}

export function getTestCases(userStoryId: string): Promise<TestCase[]> {
  return request<TestCase[]>(`/api/user-stories/${userStoryId}/test-cases`)
}

export function generateTestCases(userStoryId: string): Promise<TestCase[]> {
  return request<TestCase[]>(`/api/user-stories/${userStoryId}/test-cases/generate`, {
    method: 'POST',
  })
}

export function getPlaywrightTests(userStoryId: string): Promise<PlaywrightTest[]> {
  return request<PlaywrightTest[]>(`/api/user-stories/${userStoryId}/playwright-tests`)
}

export function generatePlaywrightTest(userStoryId: string): Promise<PlaywrightTest> {
  return request<PlaywrightTest>(`/api/user-stories/${userStoryId}/playwright-tests/generate`, {
    method: 'POST',
  })
}

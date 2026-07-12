export type Project = {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export type CreateProjectRequest = {
  name: string
  description?: string
}

export type UserStory = {
  id: string
  projectId: string
  title: string
  description: string | null
  acceptanceCriteria: string | null
  createdAt: string
}

export type CreateUserStoryRequest = {
  title: string
  description?: string
  acceptanceCriteria?: string
}

export type TestCase = {
  id: string
  userStoryId: string
  title: string
  preconditions: string
  testSteps: string
  expectedResult: string
  testType: string
  createdAt: string
}

export type PlaywrightTest = {
  id: string
  userStoryId: string
  fileName: string
  scriptContent: string
  createdAt: string
}

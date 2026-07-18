import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  createProject,
  createUserStory,
  generatePlaywrightTest,
  generateTestCases,
  getErrorMessage,
  getPlaywrightTests,
  getProjects,
  getTestCases,
  getUserStories,
} from '../lib/api'
import type { PlaywrightTest, Project, TestCase, UserStory } from '../types/api'

type ProjectValidationErrors = {
  name?: string
}

type StoryValidationErrors = {
  title?: string
  description?: string
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [userStories, setUserStories] = useState<UserStory[]>([])
  const [selectedUserStoryId, setSelectedUserStoryId] = useState<string | null>(null)
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<string | null>(null)
  const [playwrightTests, setPlaywrightTests] = useState<PlaywrightTest[]>([])
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [isLoadingStories, setIsLoadingStories] = useState(false)
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [isCreatingStory, setIsCreatingStory] = useState(false)
  const [isLoadingTestCases, setIsLoadingTestCases] = useState(false)
  const [isGeneratingTestCases, setIsGeneratingTestCases] = useState(false)
  const [isLoadingPlaywrightTests, setIsLoadingPlaywrightTests] = useState(false)
  const [isGeneratingPlaywrightTest, setIsGeneratingPlaywrightTest] = useState(false)
  const [projectError, setProjectError] = useState<string | null>(null)
  const [projectValidationErrors, setProjectValidationErrors] =
    useState<ProjectValidationErrors>({})
  const [storyError, setStoryError] = useState<string | null>(null)
  const [testCaseError, setTestCaseError] = useState<string | null>(null)
  const [playwrightTestError, setPlaywrightTestError] = useState<string | null>(null)
  const [projectName, setProjectName] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [storyValidationErrors, setStoryValidationErrors] = useState<StoryValidationErrors>({})
  const [storyTitle, setStoryTitle] = useState('')
  const [storyDescription, setStoryDescription] = useState('')
  const [storyAcceptanceCriteria, setStoryAcceptanceCriteria] = useState('')
  const selectedUserStoryIdRef = useRef(selectedUserStoryId)
  selectedUserStoryIdRef.current = selectedUserStoryId

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  )

  const selectedUserStory = useMemo(
    () => userStories.find((userStory) => userStory.id === selectedUserStoryId) ?? null,
    [userStories, selectedUserStoryId],
  )

  const selectedTestCase = useMemo(
    () => testCases.find((testCase) => testCase.id === selectedTestCaseId) ?? testCases[0] ?? null,
    [testCases, selectedTestCaseId],
  )

  useEffect(() => {
    async function loadProjects() {
      try {
        setIsLoadingProjects(true)
        setProjectError(null)
        const nextProjects = await getProjects()
        setProjects(nextProjects)
        setSelectedProjectId((currentProjectId) => currentProjectId ?? nextProjects[0]?.id ?? null)
      } catch (error) {
        setProjectError(getErrorMessage(error, 'Could not load projects. Please try again.'))
      } finally {
        setIsLoadingProjects(false)
      }
    }

    loadProjects()
  }, [])

  useEffect(() => {
    async function loadUserStories(projectId: string) {
      try {
        setIsLoadingStories(true)
        setStoryError(null)
        const nextUserStories = await getUserStories(projectId)
        setUserStories(nextUserStories)
        setSelectedUserStoryId(nextUserStories[0]?.id ?? null)
      } catch (error) {
        setStoryError(getErrorMessage(error, 'Could not load user stories. Please try again.'))
      } finally {
        setIsLoadingStories(false)
      }
    }

    if (selectedProjectId) {
      loadUserStories(selectedProjectId)
    } else {
      setUserStories([])
      setSelectedUserStoryId(null)
    }
  }, [selectedProjectId])

  useEffect(() => {
    let shouldIgnoreResponse = false

    setSelectedTestCaseId(null)

    async function loadTestCases(userStoryId: string) {
      try {
        setIsLoadingTestCases(true)
        setTestCaseError(null)
        setTestCases([])
        const nextTestCases = await getTestCases(userStoryId)
        if (!shouldIgnoreResponse) setTestCases(nextTestCases)
      } catch (error) {
        if (!shouldIgnoreResponse) {
          setTestCases([])
          setTestCaseError(getErrorMessage(error, 'Could not load test cases. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoadingTestCases(false)
      }
    }

    if (selectedUserStoryId) {
      loadTestCases(selectedUserStoryId)
    } else {
      setTestCases([])
      setTestCaseError(null)
    }

    return () => {
      shouldIgnoreResponse = true
    }
  }, [selectedUserStoryId])

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadPlaywrightTests(userStoryId: string) {
      try {
        setIsLoadingPlaywrightTests(true)
        setPlaywrightTestError(null)
        setPlaywrightTests([])
        const nextPlaywrightTests = await getPlaywrightTests(userStoryId)
        if (!shouldIgnoreResponse) setPlaywrightTests(nextPlaywrightTests)
      } catch (error) {
        if (!shouldIgnoreResponse) {
          setPlaywrightTests([])
          setPlaywrightTestError(
            getErrorMessage(error, 'Could not load Playwright tests. Please try again.'),
          )
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoadingPlaywrightTests(false)
      }
    }

    if (selectedUserStoryId) {
      loadPlaywrightTests(selectedUserStoryId)
    } else {
      setPlaywrightTests([])
      setPlaywrightTestError(null)
    }

    return () => {
      shouldIgnoreResponse = true
    }
  }, [selectedUserStoryId])

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProjectError(null)

    const name = projectName.trim()
    const validationErrors: ProjectValidationErrors = {}
    if (!name) {
      validationErrors.name = 'Project name is required.'
    } else if (name.length > 255) {
      validationErrors.name = 'Project name must be 255 characters or fewer.'
    }
    setProjectValidationErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    try {
      setIsCreatingProject(true)
      const createdProject = await createProject({
        name,
        description: projectDescription.trim() || undefined,
      })
      setProjects((currentProjects) => [createdProject, ...currentProjects])
      setSelectedProjectId(createdProject.id)
      setProjectName('')
      setProjectDescription('')
      setProjectValidationErrors({})
    } catch (error) {
      setProjectError(getErrorMessage(error, 'Could not create the project. Please try again.'))
    } finally {
      setIsCreatingProject(false)
    }
  }

  async function handleCreateStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStoryError(null)

    const title = storyTitle.trim()
    const description = storyDescription.trim()
    const validationErrors: StoryValidationErrors = {}
    if (!title) {
      validationErrors.title = 'User story title is required.'
    } else if (title.length > 255) {
      validationErrors.title = 'User story title must be 255 characters or fewer.'
    }
    if (!description) {
      validationErrors.description = 'User story description is required.'
    }
    setStoryValidationErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0 || !selectedProjectId) return

    try {
      setIsCreatingStory(true)
      const createdStory = await createUserStory(selectedProjectId, {
        title,
        description,
        acceptanceCriteria: storyAcceptanceCriteria.trim() || undefined,
      })
      setUserStories((currentUserStories) => [createdStory, ...currentUserStories])
      setSelectedUserStoryId(createdStory.id)
      setStoryTitle('')
      setStoryDescription('')
      setStoryAcceptanceCriteria('')
      setStoryValidationErrors({})
    } catch (error) {
      setStoryError(getErrorMessage(error, 'Could not create the user story. Please try again.'))
    } finally {
      setIsCreatingStory(false)
    }
  }

  async function handleGenerateTestCases() {
    if (!selectedUserStoryId) return
    const userStoryId = selectedUserStoryId

    try {
      setIsGeneratingTestCases(true)
      setTestCaseError(null)
      await generateTestCases(userStoryId)
      const refreshedTestCases = await getTestCases(userStoryId)
      if (selectedUserStoryIdRef.current === userStoryId) {
        setTestCases(refreshedTestCases)
        setSelectedTestCaseId(null)
      }
    } catch (error) {
      if (selectedUserStoryIdRef.current === userStoryId) {
        setTestCaseError(
          getErrorMessage(error, 'AI could not generate test cases. Please try again.'),
        )
      }
    } finally {
      setIsGeneratingTestCases(false)
    }
  }

  async function handleGeneratePlaywrightTest() {
    if (!selectedUserStoryId || testCases.length === 0) return
    const userStoryId = selectedUserStoryId

    try {
      setIsGeneratingPlaywrightTest(true)
      setPlaywrightTestError(null)
      await generatePlaywrightTest(userStoryId)
      const refreshedPlaywrightTests = await getPlaywrightTests(userStoryId)
      if (selectedUserStoryIdRef.current === userStoryId) {
        setPlaywrightTests(refreshedPlaywrightTests)
      }
    } catch (error) {
      if (selectedUserStoryIdRef.current === userStoryId) {
        setPlaywrightTestError(
          getErrorMessage(error, 'AI could not generate a Playwright test. Please try again.'),
        )
      }
    } finally {
      setIsGeneratingPlaywrightTest(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-6 py-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
              AI-Powered Test Engineer
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Test design workspace
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Organize requirements, generate test coverage, and review automation in one workflow.
            </p>
          </div>
          <nav aria-label="Workspace sections" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
            <a className="rounded-md px-3 py-2 text-slate-700 hover:bg-white hover:text-slate-950" href="#projects">
              Projects
            </a>
            <a className="rounded-md px-3 py-2 text-slate-700 hover:bg-white hover:text-slate-950" href="#workspace">
              Workspace
            </a>
          </nav>
        </div>
        </header>

      <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="grid items-start gap-8 xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="space-y-5 xl:sticky xl:top-6" id="projects">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Portfolio</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Projects</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Create a project or choose one to continue.</p>
            </div>

            <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" noValidate onSubmit={handleCreateProject}>
              <h3 className="font-semibold text-slate-950">New project</h3>
              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Name</span>
                  <input
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    maxLength={255}
                    aria-describedby={projectValidationErrors.name ? 'project-name-error' : undefined}
                    aria-invalid={Boolean(projectValidationErrors.name)}
                    onChange={(event) => {
                      setProjectName(event.target.value)
                      setProjectValidationErrors({})
                    }}
                    placeholder="Customer portal"
                    required
                    value={projectName}
                  />
                  {projectValidationErrors.name ? (
                    <span className="mt-1 block text-sm text-red-700" id="project-name-error" role="alert">
                      {projectValidationErrors.name}
                    </span>
                  ) : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Description</span>
                  <textarea
                    className="mt-1 min-h-[84px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    onChange={(event) => setProjectDescription(event.target.value)}
                    placeholder="Tests for the customer-facing portal"
                    value={projectDescription}
                  />
                </label>
                <button
                  className="w-full rounded-md bg-gray-950 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
                  disabled={isCreatingProject}
                  type="submit"
                >
                  {isCreatingProject ? 'Creating...' : 'Create project'}
                </button>
              </div>
            </form>

            <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <h3 className="px-2 text-sm font-semibold text-slate-700">All projects</h3>
                {isLoadingProjects ? <span className="text-sm text-gray-500">Loading...</span> : null}
              </div>

              {projectError ? (
                <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {projectError}
                </p>
              ) : null}

              <div className="mt-4 space-y-2">
                {!isLoadingProjects && projects.length === 0 ? (
                  <p className="text-sm text-gray-500">No projects yet.</p>
                ) : null}

                {projects.map((project) => (
                  <button
                    className={`w-full rounded-md border px-3 py-3 text-left transition ${
                      project.id === selectedProjectId
                        ? 'border-blue-600 bg-blue-50 shadow-sm ring-1 ring-blue-600/10'
                        : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
                    }`}
                    key={project.id}
                    onClick={() => setSelectedProjectId(project.id)}
                    type="button"
                  >
                    <span className="block text-sm font-semibold text-gray-950">{project.name}</span>
                    <span className="mt-1 block text-sm text-gray-500">
                      {project.description || 'No description'}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </aside>

          <section className="min-w-0 space-y-6" id="workspace">
            {selectedProject ? (
              <div className="space-y-8">
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-sm sm:px-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                    <span>Projects</span><span aria-hidden="true">/</span><span className="text-blue-700">Selected project</span>
                  </div>
                  <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{selectedProject.name}</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                    {selectedProject.description || 'No description has been added for this project.'}
                  </p>
                </div>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                  <div className="border-b border-slate-200 pb-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Requirements</p>
                    <h3 className="mt-1 text-xl font-semibold text-slate-950">User stories</h3>
                    <p className="mt-1 text-sm text-slate-600">Add requirements and select the story you want to develop into tests.</p>
                  </div>

                <form className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5" noValidate onSubmit={handleCreateStory}>
                  <h4 className="font-semibold text-slate-950">Add a user story</h4>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <label className="block md:col-span-2">
                      <span className="text-sm font-medium text-gray-700">Title</span>
                      <input
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        maxLength={255}
                        aria-describedby={storyValidationErrors.title ? 'story-title-error' : undefined}
                        aria-invalid={Boolean(storyValidationErrors.title)}
                        onChange={(event) => {
                          setStoryTitle(event.target.value)
                          setStoryValidationErrors((current) => ({ ...current, title: undefined }))
                        }}
                        placeholder="Customer signs in"
                        required
                        value={storyTitle}
                      />
                      {storyValidationErrors.title ? (
                        <span className="mt-1 block text-sm text-red-700" id="story-title-error" role="alert">
                          {storyValidationErrors.title}
                        </span>
                      ) : null}
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Description</span>
                      <textarea
                        className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        aria-describedby={storyValidationErrors.description ? 'story-description-error' : undefined}
                        aria-invalid={Boolean(storyValidationErrors.description)}
                        onChange={(event) => {
                          setStoryDescription(event.target.value)
                          setStoryValidationErrors((current) => ({ ...current, description: undefined }))
                        }}
                        placeholder="As a customer, I want to sign in to my account."
                        required
                        value={storyDescription}
                      />
                      {storyValidationErrors.description ? (
                        <span className="mt-1 block text-sm text-red-700" id="story-description-error" role="alert">
                          {storyValidationErrors.description}
                        </span>
                      ) : null}
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Acceptance criteria (optional)</span>
                      <textarea
                        className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        onChange={(event) => setStoryAcceptanceCriteria(event.target.value)}
                        placeholder="Valid credentials open the account dashboard."
                        value={storyAcceptanceCriteria}
                      />
                    </label>
                  </div>
                  <button
                    className="mt-4 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-blue-300"
                    disabled={isCreatingStory}
                    type="submit"
                  >
                    {isCreatingStory ? 'Creating...' : 'Create user story'}
                  </button>
                </form>

                <section className="mt-8">
                  <div className="flex items-center justify-between gap-4">
                    <h4 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-600">Stories in this project</h4>
                    {isLoadingStories ? <span className="text-sm text-gray-500">Loading...</span> : null}
                  </div>

                  {storyError ? (
                    <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {storyError}
                    </p>
                  ) : null}

                  <div className="mt-4 space-y-3">
                    {!isLoadingStories && userStories.length === 0 ? (
                      <p className="rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
                        No user stories yet.
                      </p>
                    ) : null}

                    {userStories.map((userStory) => (
                      <button
                        className={`w-full rounded-lg border p-4 text-left transition ${
                          userStory.id === selectedUserStoryId
                            ? 'border-blue-600 bg-blue-50 shadow-sm ring-1 ring-blue-600/10'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                        key={userStory.id}
                        onClick={() => setSelectedUserStoryId(userStory.id)}
                        type="button"
                      >
                        <h4 className="font-semibold text-gray-950">{userStory.title}</h4>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          {userStory.description || 'No description'}
                        </p>
                        <div className="mt-4 rounded-md bg-gray-50 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Acceptance criteria
                          </p>
                          <p className="mt-1 text-sm leading-6 text-gray-700">
                            {userStory.acceptanceCriteria || 'No acceptance criteria'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
                </section>

                {selectedUserStory ? (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/60 px-6 py-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Active user story</p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-950">{selectedUserStory.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{selectedUserStory.description || 'No description provided.'}</p>
                  </div>
                ) : null}

                {selectedUserStory ? (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" id="test-cases">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Step 1 / Test design</p>
                        <h3 className="mt-1 text-xl font-semibold text-slate-950">Test cases</h3>
                        <p className="mt-1 text-sm text-slate-600">Review functional, negative, and edge-case coverage for this story.</p>
                      </div>
                      <button
                        className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-blue-300"
                        disabled={isGeneratingTestCases || isLoadingTestCases}
                        onClick={handleGenerateTestCases}
                        type="button"
                      >
                        {isGeneratingTestCases ? 'Generating...' : 'Generate test cases'}
                      </button>
                    </div>

                    {testCaseError ? (
                      <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        {testCaseError}
                      </p>
                    ) : null}

                    {isLoadingTestCases ? <p className="mt-4 text-sm text-gray-500">Loading test cases...</p> : null}

                    {!isLoadingTestCases && !testCaseError && testCases.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700">
                          1
                        </div>
                        <h4 className="mt-4 font-semibold text-slate-950">No test cases generated yet</h4>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                          Generate a test-case batch to review the story&apos;s preconditions, steps, and expected outcomes here.
                        </p>
                      </div>
                    ) : null}

                    {selectedTestCase ? (
                      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
                        <div>
                          <div className="flex items-center justify-between gap-3">
                            <h4 className="text-sm font-semibold text-slate-950">Generated cases</h4>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {testCases.length} {testCases.length === 1 ? 'case' : 'cases'}
                            </span>
                          </div>
                          <div aria-label="Generated test cases" className="mt-3 space-y-2">
                            {testCases.map((testCase, index) => {
                              const isSelected = testCase.id === selectedTestCase.id
                              return (
                                <button
                                  aria-pressed={isSelected}
                                  className={`w-full rounded-xl border p-3 text-left transition ${
                                    isSelected
                                      ? 'border-blue-600 bg-blue-50 shadow-sm ring-1 ring-blue-600/10'
                                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                                  }`}
                                  key={testCase.id}
                                  onClick={() => setSelectedTestCaseId(testCase.id)}
                                  type="button"
                                >
                                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                                    Case {index + 1}
                                  </span>
                                  <span className="mt-1 block text-sm font-semibold leading-5 text-slate-950">
                                    {testCase.title}
                                  </span>
                                  {testCase.testType ? (
                                    <span className="mt-2 inline-flex rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                                      {testCase.testType}
                                    </span>
                                  ) : null}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                          <header className="border-b border-slate-200 bg-slate-50 px-5 py-5 sm:px-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Test case detail</p>
                                <h4 className="mt-2 text-xl font-semibold leading-7 text-slate-950">{selectedTestCase.title}</h4>
                              </div>
                              {selectedTestCase.testType ? (
                                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                                  {selectedTestCase.testType}
                                </span>
                              ) : null}
                            </div>
                          </header>

                          <dl className="divide-y divide-slate-200">
                            <div className="px-5 py-5 sm:px-6">
                              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Preconditions</dt>
                              <dd className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                                {selectedTestCase.preconditions || 'No preconditions specified.'}
                              </dd>
                            </div>
                            <div className="px-5 py-5 sm:px-6">
                              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Test steps</dt>
                              <dd className="mt-4">
                                {selectedTestCase.testSteps ? (
                                  <ol className="space-y-3">
                                    {selectedTestCase.testSteps.split(/\r?\n/).filter(Boolean).map((step, index) => (
                                      <li className="flex gap-3 text-sm leading-6 text-slate-700" key={`${index}-${step}`}>
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                                          {index + 1}
                                        </span>
                                        <span className="pt-px">{step.replace(/^\d+[.)]\s*/, '')}</span>
                                      </li>
                                    ))}
                                  </ol>
                                ) : (
                                  <p className="text-sm text-slate-600">No test steps specified.</p>
                                )}
                              </dd>
                            </div>
                            <div className="bg-emerald-50/70 px-5 py-5 sm:px-6">
                              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">Expected result</dt>
                              <dd className="mt-3 whitespace-pre-wrap text-sm font-medium leading-7 text-emerald-950">
                                {selectedTestCase.expectedResult || 'No expected result specified.'}
                              </dd>
                            </div>
                          </dl>
                        </article>
                      </div>
                    ) : null}
                  </section>
                ) : null}

                {selectedUserStory ? (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" id="playwright-tests">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Step 2 / Automation</p>
                        <h3 className="mt-1 text-xl font-semibold text-slate-950">Playwright tests</h3>
                        <p className="mt-1 text-sm text-slate-600">Generate and review TypeScript automation from the test cases above.</p>
                      </div>
                      <button
                        className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-blue-300"
                        disabled={
                          isGeneratingPlaywrightTest ||
                          isLoadingPlaywrightTests ||
                          isLoadingTestCases ||
                          testCases.length === 0
                        }
                        onClick={handleGeneratePlaywrightTest}
                        type="button"
                      >
                        {isGeneratingPlaywrightTest ? 'Generating...' : 'Generate Playwright tests'}
                      </button>
                    </div>

                    {!isLoadingTestCases && testCases.length === 0 ? (
                      <p className="mt-3 text-sm text-gray-500">
                        Generate test cases first before generating Playwright tests.
                      </p>
                    ) : null}

                    {playwrightTestError ? (
                      <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                        {playwrightTestError}
                      </p>
                    ) : null}

                    {isLoadingPlaywrightTests ? (
                      <p className="mt-4 text-sm text-gray-500">Loading Playwright tests...</p>
                    ) : null}

                    {!isLoadingPlaywrightTests && !playwrightTestError && playwrightTests.length === 0 ? (
                      <p className="mt-4 rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                        No generated Playwright tests yet.
                      </p>
                    ) : null}

                    <div className="mt-4 space-y-4">
                      {playwrightTests.map((playwrightTest) => (
                        <article className="overflow-hidden rounded-xl border border-slate-200" key={playwrightTest.id}>
                          <h4 className="border-b border-gray-200 bg-gray-50 px-4 py-3 font-mono text-sm font-semibold text-gray-800">
                            {playwrightTest.fileName}
                          </h4>
                          <pre className="overflow-x-auto bg-gray-950 p-4 text-sm leading-6 text-gray-100">
                            <code>{playwrightTest.scriptContent}</code>
                          </pre>
                        </article>
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            ) : (
              <div className="flex min-h-[420px] items-center justify-center rounded-lg border border-dashed border-gray-300 px-6 text-center">
                <div>
                  <h2 className="text-xl font-semibold text-gray-950">Select a project</h2>
                  <p className="mt-2 text-sm text-gray-500">
                    Create or choose a project to view and add user stories.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

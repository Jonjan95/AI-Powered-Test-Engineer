import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  createUserStory,
  generatePlaywrightTest,
  generateTestCases,
  getErrorMessage,
  getPlaywrightTests,
  getTestCases,
  getUserStories,
} from '../lib/api'
import type { PlaywrightTest, Project, TestCase, UserStory } from '../types/api'

type Props = {
  project: Project
}

type StoryValidationErrors = {
  title?: string
  description?: string
}

export default function ProjectWorkspace({ project }: Props) {
  const [userStories, setUserStories] = useState<UserStory[]>([])
  const [selectedUserStoryId, setSelectedUserStoryId] = useState<string | null>(null)
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<string | null>(null)
  const [playwrightTests, setPlaywrightTests] = useState<PlaywrightTest[]>([])
  const [isLoadingStories, setIsLoadingStories] = useState(true)
  const [isCreatingStory, setIsCreatingStory] = useState(false)
  const [isLoadingTestCases, setIsLoadingTestCases] = useState(false)
  const [isGeneratingTestCases, setIsGeneratingTestCases] = useState(false)
  const [isLoadingPlaywrightTests, setIsLoadingPlaywrightTests] = useState(false)
  const [isGeneratingPlaywrightTest, setIsGeneratingPlaywrightTest] = useState(false)
  const [storyError, setStoryError] = useState<string | null>(null)
  const [testCaseError, setTestCaseError] = useState<string | null>(null)
  const [playwrightTestError, setPlaywrightTestError] = useState<string | null>(null)
  const [storyValidationErrors, setStoryValidationErrors] = useState<StoryValidationErrors>({})
  const [storyTitle, setStoryTitle] = useState('')
  const [storyDescription, setStoryDescription] = useState('')
  const [storyAcceptanceCriteria, setStoryAcceptanceCriteria] = useState('')
  const selectedUserStoryIdRef = useRef(selectedUserStoryId)
  selectedUserStoryIdRef.current = selectedUserStoryId

  const selectedUserStory = useMemo(
    () => userStories.find((story) => story.id === selectedUserStoryId) ?? null,
    [selectedUserStoryId, userStories],
  )
  const selectedTestCase = useMemo(
    () => testCases.find((testCase) => testCase.id === selectedTestCaseId) ?? testCases[0] ?? null,
    [selectedTestCaseId, testCases],
  )

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadStories() {
      try {
        setIsLoadingStories(true)
        setStoryError(null)
        const loadedStories = await getUserStories(project.id)
        if (!shouldIgnoreResponse) {
          setUserStories(loadedStories)
          setSelectedUserStoryId(loadedStories[0]?.id ?? null)
        }
      } catch (error) {
        if (!shouldIgnoreResponse) {
          setStoryError(getErrorMessage(error, 'Could not load user stories. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoadingStories(false)
      }
    }

    loadStories()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [project.id])

  useEffect(() => {
    let shouldIgnoreResponse = false
    if (!selectedUserStoryId) {
      setTestCases([])
      setSelectedTestCaseId(null)
      setTestCaseError(null)
      return
    }
    const userStoryId = selectedUserStoryId

    async function loadStoredTestCases() {
      try {
        setIsLoadingTestCases(true)
        setTestCaseError(null)
        const loadedTestCases = await getTestCases(userStoryId)
        if (!shouldIgnoreResponse) {
          setTestCases(loadedTestCases)
          setSelectedTestCaseId(loadedTestCases[0]?.id ?? null)
        }
      } catch (error) {
        if (!shouldIgnoreResponse) {
          setTestCaseError(getErrorMessage(error, 'Could not load test cases. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoadingTestCases(false)
      }
    }

    loadStoredTestCases()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [selectedUserStoryId])

  useEffect(() => {
    let shouldIgnoreResponse = false
    if (!selectedUserStoryId) {
      setPlaywrightTests([])
      setPlaywrightTestError(null)
      return
    }
    const userStoryId = selectedUserStoryId

    async function loadStoredPlaywrightTests() {
      try {
        setIsLoadingPlaywrightTests(true)
        setPlaywrightTestError(null)
        const loadedTests = await getPlaywrightTests(userStoryId)
        if (!shouldIgnoreResponse) setPlaywrightTests(loadedTests)
      } catch (error) {
        if (!shouldIgnoreResponse) {
          setPlaywrightTestError(
            getErrorMessage(error, 'Could not load Playwright tests. Please try again.'),
          )
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoadingPlaywrightTests(false)
      }
    }

    loadStoredPlaywrightTests()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [selectedUserStoryId])

  async function handleCreateStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStoryError(null)
    const title = storyTitle.trim()
    const description = storyDescription.trim()
    const validationErrors: StoryValidationErrors = {}
    if (!title) validationErrors.title = 'User story title is required.'
    else if (title.length > 255) {
      validationErrors.title = 'User story title must be 255 characters or fewer.'
    }
    if (!description) validationErrors.description = 'User story description is required.'
    setStoryValidationErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    try {
      setIsCreatingStory(true)
      const createdStory = await createUserStory(project.id, {
        title,
        description,
        acceptanceCriteria: storyAcceptanceCriteria.trim() || undefined,
      })
      setUserStories((currentStories) => [createdStory, ...currentStories])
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
        setSelectedTestCaseId(refreshedTestCases[0]?.id ?? null)
      }
    } catch (error) {
      if (selectedUserStoryIdRef.current === userStoryId) {
        setTestCaseError(getErrorMessage(error, 'AI could not generate test cases. Please try again.'))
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
      const refreshedTests = await getPlaywrightTests(userStoryId)
      if (selectedUserStoryIdRef.current === userStoryId) setPlaywrightTests(refreshedTests)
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
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Project workspace</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{project.name}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {project.description || 'No description has been added for this project.'}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-slate-200 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Requirements</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">User stories</h2>
        </div>

        <form className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5" noValidate onSubmit={handleCreateStory}>
          <h3 className="font-semibold text-slate-950">Add a user story</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className="text-sm font-medium text-gray-700">Title</span>
              <input
                aria-describedby={storyValidationErrors.title ? 'story-title-error' : undefined}
                aria-invalid={Boolean(storyValidationErrors.title)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                maxLength={255}
                onChange={(event) => {
                  setStoryTitle(event.target.value)
                  setStoryValidationErrors((current) => ({ ...current, title: undefined }))
                }}
                placeholder="Customer signs in"
                required
                value={storyTitle}
              />
              {storyValidationErrors.title ? <span className="mt-1 block text-sm text-red-700" id="story-title-error" role="alert">{storyValidationErrors.title}</span> : null}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Description</span>
              <textarea
                aria-describedby={storyValidationErrors.description ? 'story-description-error' : undefined}
                aria-invalid={Boolean(storyValidationErrors.description)}
                className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                onChange={(event) => {
                  setStoryDescription(event.target.value)
                  setStoryValidationErrors((current) => ({ ...current, description: undefined }))
                }}
                required
                value={storyDescription}
              />
              {storyValidationErrors.description ? <span className="mt-1 block text-sm text-red-700" id="story-description-error" role="alert">{storyValidationErrors.description}</span> : null}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Acceptance criteria (optional)</span>
              <textarea className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" onChange={(event) => setStoryAcceptanceCriteria(event.target.value)} value={storyAcceptanceCriteria} />
            </label>
          </div>
          <button className="mt-4 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:bg-blue-300" disabled={isCreatingStory} type="submit">
            {isCreatingStory ? 'Creating...' : 'Create user story'}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-600">Stories in this project</h3>
          {isLoadingStories ? <span className="text-sm text-gray-500">Loading...</span> : null}
        </div>
        {storyError ? <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{storyError}</p> : null}
        {!isLoadingStories && !storyError && userStories.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">No user stories yet.</p> : null}
        <div className="mt-4 space-y-3">
          {userStories.map((story) => (
            <button className={`w-full rounded-lg border p-4 text-left transition ${story.id === selectedUserStoryId ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`} key={story.id} onClick={() => setSelectedUserStoryId(story.id)} type="button">
              <span className="block font-semibold text-gray-950">{story.title}</span>
              <span className="mt-2 block text-sm leading-6 text-gray-600">{story.description}</span>
              <span className="mt-3 block text-xs font-semibold uppercase tracking-wide text-gray-500">Acceptance criteria</span>
              <span className="mt-1 block text-sm text-gray-700">{story.acceptanceCriteria || 'No acceptance criteria'}</span>
            </button>
          ))}
        </div>
      </section>

      {selectedUserStory ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Test design</p><h2 className="mt-1 text-xl font-semibold text-slate-950">Test cases</h2><p className="mt-1 text-sm text-slate-600">{selectedUserStory.title}</p></div>
            <button className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:bg-blue-300" disabled={isGeneratingTestCases || isLoadingTestCases} onClick={handleGenerateTestCases} type="button">{isGeneratingTestCases ? 'Generating...' : 'Generate test cases'}</button>
          </div>
          {testCaseError ? <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{testCaseError}</p> : null}
          {isLoadingTestCases ? <p className="mt-4 text-sm text-gray-500">Loading test cases...</p> : null}
          {!isLoadingTestCases && !testCaseError && testCases.length === 0 ? <p className="mt-6 rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">No test cases generated yet.</p> : null}
          {selectedTestCase ? (
            <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <div aria-label="Generated test cases" className="space-y-2">
                {testCases.map((testCase) => <button aria-pressed={testCase.id === selectedTestCase.id} className={`w-full rounded-lg border p-3 text-left ${testCase.id === selectedTestCase.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200'}`} key={testCase.id} onClick={() => setSelectedTestCaseId(testCase.id)} type="button"><span className="font-semibold text-slate-950">{testCase.title}</span><span className="mt-1 block text-xs text-slate-500">{testCase.testType}</span></button>)}
              </div>
              <article className="rounded-xl border border-slate-200 p-5">
                <h3 className="text-xl font-semibold text-slate-950">{selectedTestCase.title}</h3>
                <h4 className="mt-5 text-xs font-semibold uppercase text-slate-500">Preconditions</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedTestCase.preconditions}</p>
                <h4 className="mt-5 text-xs font-semibold uppercase text-slate-500">Test steps</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedTestCase.testSteps}</p>
                <h4 className="mt-5 text-xs font-semibold uppercase text-emerald-700">Expected result</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-950">{selectedTestCase.expectedResult}</p>
              </article>
            </div>
          ) : null}
        </section>
      ) : null}

      {selectedUserStory ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Automation</p><h2 className="mt-1 text-xl font-semibold text-slate-950">Playwright tests</h2></div>
            <button className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:bg-blue-300" disabled={isGeneratingPlaywrightTest || isLoadingPlaywrightTests || isLoadingTestCases || testCases.length === 0} onClick={handleGeneratePlaywrightTest} type="button">{isGeneratingPlaywrightTest ? 'Generating...' : 'Generate Playwright tests'}</button>
          </div>
          {!isLoadingTestCases && testCases.length === 0 ? <p className="mt-3 text-sm text-gray-500">Generate test cases first before generating Playwright tests.</p> : null}
          {playwrightTestError ? <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{playwrightTestError}</p> : null}
          {isLoadingPlaywrightTests ? <p className="mt-4 text-sm text-gray-500">Loading Playwright tests...</p> : null}
          {!isLoadingPlaywrightTests && !playwrightTestError && playwrightTests.length === 0 ? <p className="mt-4 rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">No generated Playwright tests yet.</p> : null}
          <div className="mt-4 space-y-4">{playwrightTests.map((test) => <article className="overflow-hidden rounded-xl border border-slate-200" key={test.id}><h3 className="border-b border-gray-200 bg-gray-50 px-4 py-3 font-mono text-sm font-semibold">{test.fileName}</h3><pre className="overflow-x-auto bg-gray-950 p-4 text-sm leading-6 text-gray-100"><code>{test.scriptContent}</code></pre></article>)}</div>
        </section>
      ) : null}
    </div>
  )
}

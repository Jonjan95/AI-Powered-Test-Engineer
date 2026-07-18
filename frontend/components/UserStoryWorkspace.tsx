import { useEffect, useMemo, useRef, useState } from 'react'
import {
  generatePlaywrightTest,
  generateTestCases,
  getErrorMessage,
  getPlaywrightTests,
  getTestCases,
} from '../lib/api'
import type { PlaywrightTest, TestCase, UserStory } from '../types/api'

type Props = {
  userStory: UserStory
}

export default function UserStoryWorkspace({ userStory }: Props) {
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [selectedTestCaseId, setSelectedTestCaseId] = useState<string | null>(null)
  const [playwrightTests, setPlaywrightTests] = useState<PlaywrightTest[]>([])
  const [isLoadingTestCases, setIsLoadingTestCases] = useState(true)
  const [isGeneratingTestCases, setIsGeneratingTestCases] = useState(false)
  const [isLoadingPlaywrightTests, setIsLoadingPlaywrightTests] = useState(true)
  const [isGeneratingPlaywrightTest, setIsGeneratingPlaywrightTest] = useState(false)
  const [testCaseError, setTestCaseError] = useState<string | null>(null)
  const [playwrightTestError, setPlaywrightTestError] = useState<string | null>(null)
  const [copyStatus, setCopyStatus] = useState<{
    testId: string
    message: string
    isError: boolean
  } | null>(null)
  const userStoryIdRef = useRef(userStory.id)
  userStoryIdRef.current = userStory.id

  const selectedTestCase = useMemo(
    () => testCases.find((testCase) => testCase.id === selectedTestCaseId) ?? testCases[0] ?? null,
    [selectedTestCaseId, testCases],
  )

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadTestCases() {
      try {
        setIsLoadingTestCases(true)
        setTestCaseError(null)
        const loadedTestCases = await getTestCases(userStory.id)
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

    loadTestCases()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [userStory.id])

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadPlaywrightTests() {
      try {
        setIsLoadingPlaywrightTests(true)
        setPlaywrightTestError(null)
        const loadedTests = await getPlaywrightTests(userStory.id)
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

    loadPlaywrightTests()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [userStory.id])

  async function handleGenerateTestCases() {
    const userStoryId = userStory.id
    try {
      setIsGeneratingTestCases(true)
      setTestCaseError(null)
      await generateTestCases(userStoryId)
      const refreshedTestCases = await getTestCases(userStoryId)
      if (userStoryIdRef.current === userStoryId) {
        setTestCases(refreshedTestCases)
        setSelectedTestCaseId(refreshedTestCases[0]?.id ?? null)
      }
    } catch (error) {
      if (userStoryIdRef.current === userStoryId) {
        setTestCaseError(getErrorMessage(error, 'AI could not generate test cases. Please try again.'))
      }
    } finally {
      setIsGeneratingTestCases(false)
    }
  }

  async function handleGeneratePlaywrightTest() {
    if (testCases.length === 0) return
    const userStoryId = userStory.id
    try {
      setIsGeneratingPlaywrightTest(true)
      setPlaywrightTestError(null)
      setCopyStatus(null)
      await generatePlaywrightTest(userStoryId)
      const refreshedTests = await getPlaywrightTests(userStoryId)
      if (userStoryIdRef.current === userStoryId) setPlaywrightTests(refreshedTests)
    } catch (error) {
      if (userStoryIdRef.current === userStoryId) {
        setPlaywrightTestError(
          getErrorMessage(error, 'AI could not generate a Playwright test. Please try again.'),
        )
      }
    } finally {
      setIsGeneratingPlaywrightTest(false)
    }
  }

  async function handleCopyPlaywrightTest(test: PlaywrightTest) {
    try {
      await navigator.clipboard.writeText(test.scriptContent)
      setCopyStatus({
        testId: test.id,
        message: `Copied ${test.fileName} to the clipboard.`,
        isError: false,
      })
    } catch {
      setCopyStatus({
        testId: test.id,
        message: 'Could not copy the code. Check clipboard permissions and try again.',
        isError: true,
      })
    }
  }

  function handleDownloadPlaywrightTest(test: PlaywrightTest) {
    const blob = new Blob([test.scriptContent], { type: 'text/typescript;charset=utf-8' })
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = test.fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(downloadUrl)
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
          User story detail
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          {userStory.title}
        </h1>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Description
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {userStory.description || 'No description provided.'}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
              Acceptance criteria
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-blue-950">
              {userStory.acceptanceCriteria || 'No acceptance criteria provided.'}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
              Test design
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Test cases</h2>
          </div>
          <button
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:bg-blue-300"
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
          <p className="mt-6 rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
            No test cases generated yet.
          </p>
        ) : null}

        {selectedTestCase ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <div aria-label="Generated test cases" className="space-y-2">
              {testCases.map((testCase) => (
                <button
                  aria-pressed={testCase.id === selectedTestCase.id}
                  className={`w-full rounded-lg border p-3 text-left ${
                    testCase.id === selectedTestCase.id
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200'
                  }`}
                  key={testCase.id}
                  onClick={() => setSelectedTestCaseId(testCase.id)}
                  type="button"
                >
                  <span className="font-semibold text-slate-950">{testCase.title}</span>
                  <span className="mt-1 block text-xs text-slate-500">{testCase.testType}</span>
                </button>
              ))}
            </div>
            <article className="rounded-xl border border-slate-200 p-5">
              <h3 className="text-xl font-semibold text-slate-950">{selectedTestCase.title}</h3>
              <h4 className="mt-5 text-xs font-semibold uppercase text-slate-500">Preconditions</h4>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {selectedTestCase.preconditions || 'No preconditions specified.'}
              </p>
              <h4 className="mt-5 text-xs font-semibold uppercase text-slate-500">Test steps</h4>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {selectedTestCase.testSteps || 'No test steps specified.'}
              </p>
              <h4 className="mt-5 text-xs font-semibold uppercase text-emerald-700">
                Expected result
              </h4>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-950">
                {selectedTestCase.expectedResult || 'No expected result specified.'}
              </p>
            </article>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
              Automation
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Playwright tests</h2>
          </div>
          <button
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:bg-blue-300"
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
          {playwrightTests.map((test) => (
            <article className="overflow-hidden rounded-xl border border-slate-200" key={test.id}>
              <header className="flex flex-col gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-mono text-sm font-semibold">{test.fileName}</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-700"
                    onClick={() => handleCopyPlaywrightTest(test)}
                    type="button"
                  >
                    Copy code
                  </button>
                  <button
                    className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700"
                    onClick={() => handleDownloadPlaywrightTest(test)}
                    type="button"
                  >
                    Download .spec.ts
                  </button>
                </div>
              </header>
              {copyStatus?.testId === test.id ? (
                <p
                  className={`border-b px-4 py-2 text-sm ${
                    copyStatus.isError
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                  role={copyStatus.isError ? 'alert' : 'status'}
                >
                  {copyStatus.message}
                </p>
              ) : null}
              <pre className="overflow-x-auto bg-gray-950 p-4 text-sm leading-6 text-gray-100">
                <code>{test.scriptContent}</code>
              </pre>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

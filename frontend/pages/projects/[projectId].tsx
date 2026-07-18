import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import ProjectWorkspace from '../../components/ProjectWorkspace'
import { getErrorMessage, getProject } from '../../lib/api'
import type { Project } from '../../types/api'

export default function ProjectDetailPage() {
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const projectId = typeof router.query.projectId === 'string' ? router.query.projectId : null

  useEffect(() => {
    if (!router.isReady || !projectId) return
    let shouldIgnoreResponse = false

    async function loadProject() {
      try {
        setIsLoading(true)
        setError(null)
        const loadedProject = await getProject(projectId as string)
        if (!shouldIgnoreResponse) setProject(loadedProject)
      } catch (requestError) {
        if (!shouldIgnoreResponse) {
          setProject(null)
          setError(getErrorMessage(requestError, 'Could not load the project. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoading(false)
      }
    }

    loadProject()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [projectId, router.isReady])

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 lg:px-8">
          <Link className="w-fit text-sm font-semibold text-blue-700 hover:text-blue-600" href="/">
            ← Back to projects
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
              AI-Powered Test Engineer
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Project requirements, generated test cases, and Playwright automation.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-8">
        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <p className="text-sm text-slate-600">Loading project workspace...</p>
          </div>
        ) : null}

        {!isLoading && error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
            <h1 className="text-xl font-semibold text-red-950">Project workspace unavailable</h1>
            <p className="mt-2 text-sm text-red-800">{error}</p>
            <Link className="mt-5 inline-block text-sm font-semibold text-blue-700" href="/">
              Return to projects
            </Link>
          </div>
        ) : null}

        {!isLoading && project ? <ProjectWorkspace key={project.id} project={project} /> : null}
      </div>
    </main>
  )
}

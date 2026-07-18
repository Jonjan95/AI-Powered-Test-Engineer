import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import UserStoryWorkspace from '../../../../components/UserStoryWorkspace'
import { getErrorMessage, getProject, getUserStory } from '../../../../lib/api'
import type { Project, UserStory } from '../../../../types/api'

export default function UserStoryDetailPage() {
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)
  const [userStory, setUserStory] = useState<UserStory | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const projectId = typeof router.query.projectId === 'string' ? router.query.projectId : null
  const userStoryId =
    typeof router.query.userStoryId === 'string' ? router.query.userStoryId : null

  useEffect(() => {
    if (!router.isReady || !projectId || !userStoryId) return
    let shouldIgnoreResponse = false
    const requestedProjectId = projectId
    const requestedUserStoryId = userStoryId

    async function loadWorkspace() {
      try {
        setIsLoading(true)
        setError(null)
        const [loadedProject, loadedUserStory] = await Promise.all([
          getProject(requestedProjectId),
          getUserStory(requestedUserStoryId),
        ])
        if (loadedUserStory.projectId !== requestedProjectId) {
          throw new Error('The user story does not belong to this project.')
        }
        if (!shouldIgnoreResponse) {
          setProject(loadedProject)
          setUserStory(loadedUserStory)
        }
      } catch (requestError) {
        if (!shouldIgnoreResponse) {
          setProject(null)
          setUserStory(null)
          setError(getErrorMessage(requestError, 'Could not load the user story. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoading(false)
      }
    }

    loadWorkspace()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [projectId, router.isReady, userStoryId])

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
            <Link className="font-semibold text-blue-700 hover:text-blue-600" href="/">
              Projects
            </Link>
            <span aria-hidden="true" className="text-slate-400">/</span>
            {projectId ? (
              <Link
                className="font-semibold text-blue-700 hover:text-blue-600"
                href={`/projects/${projectId}`}
              >
                {project?.name || 'Project'}
              </Link>
            ) : null}
            <span aria-hidden="true" className="text-slate-400">/</span>
            <span className="text-slate-600">User story</span>
          </nav>
          <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
            AI-Powered Test Engineer
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-8">
        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <p className="text-sm text-slate-600">Loading user story workspace...</p>
          </div>
        ) : null}

        {!isLoading && error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
            <h1 className="text-xl font-semibold text-red-950">User story unavailable</h1>
            <p className="mt-2 text-sm text-red-800">{error}</p>
            <Link
              className="mt-5 inline-block text-sm font-semibold text-blue-700"
              href={projectId ? `/projects/${projectId}` : '/'}
            >
              Return to project
            </Link>
          </div>
        ) : null}

        {!isLoading && userStory ? (
          <UserStoryWorkspace key={userStory.id} userStory={userStory} />
        ) : null}
      </div>
    </main>
  )
}

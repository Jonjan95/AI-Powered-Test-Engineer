import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { createProject, getErrorMessage, getProjects } from '../lib/api'
import type { Project } from '../types/api'

type ProjectValidationErrors = {
  name?: string
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<ProjectValidationErrors>({})
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadProjects() {
      try {
        setIsLoading(true)
        setError(null)
        const loadedProjects = await getProjects()
        if (!shouldIgnoreResponse) setProjects(loadedProjects)
      } catch (requestError) {
        if (!shouldIgnoreResponse) {
          setError(getErrorMessage(requestError, 'Could not load projects. Please try again.'))
        }
      } finally {
        if (!shouldIgnoreResponse) setIsLoading(false)
      }
    }

    loadProjects()
    return () => {
      shouldIgnoreResponse = true
    }
  }, [])

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    const nextValidationErrors: ProjectValidationErrors = {}
    if (!trimmedName) {
      nextValidationErrors.name = 'Project name is required.'
    } else if (trimmedName.length > 255) {
      nextValidationErrors.name = 'Project name must be 255 characters or fewer.'
    }
    setValidationErrors(nextValidationErrors)
    if (Object.keys(nextValidationErrors).length > 0) return

    try {
      setIsCreating(true)
      const createdProject = await createProject({
        name: trimmedName,
        description: description.trim() || undefined,
      })
      setProjects((currentProjects) => [createdProject, ...currentProjects])
      setName('')
      setDescription('')
      setValidationErrors({})
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the project. Please try again.'))
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
            AI-Powered Test Engineer
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Projects
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Create a project or open its workspace to manage requirements and generated tests.
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:px-8">
        <form
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          noValidate
          onSubmit={handleCreateProject}
        >
          <h2 className="font-semibold text-slate-950">New project</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Name</span>
              <input
                aria-describedby={validationErrors.name ? 'project-name-error' : undefined}
                aria-invalid={Boolean(validationErrors.name)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                maxLength={255}
                onChange={(event) => {
                  setName(event.target.value)
                  setValidationErrors({})
                }}
                placeholder="Customer portal"
                required
                value={name}
              />
              {validationErrors.name ? (
                <span className="mt-1 block text-sm text-red-700" id="project-name-error" role="alert">
                  {validationErrors.name}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Description</span>
              <textarea
                className="mt-1 min-h-[84px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tests for the customer-facing portal"
                value={description}
              />
            </label>
            <button
              className="w-full rounded-md bg-gray-950 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
              disabled={isCreating}
              type="submit"
            >
              {isCreating ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Portfolio
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">All projects</h2>
            </div>
            {isLoading ? <span className="text-sm text-gray-500">Loading...</span> : null}
          </div>

          {error ? (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          {!isLoading && !error && projects.length === 0 ? (
            <p className="mt-6 rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
              No projects yet. Create one to begin.
            </p>
          ) : null}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {projects.map((project) => (
              <Link
                className="rounded-lg border border-slate-200 p-4 transition hover:border-blue-500 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                href={`/projects/${project.id}`}
                key={project.id}
              >
                <span className="block font-semibold text-gray-950">{project.name}</span>
                <span className="mt-2 block text-sm leading-6 text-gray-600">
                  {project.description || 'No description'}
                </span>
                <span className="mt-4 block text-sm font-semibold text-blue-700">Open workspace →</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

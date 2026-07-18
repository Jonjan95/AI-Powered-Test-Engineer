import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { createUserStory, getErrorMessage, getUserStories } from '../lib/api'
import type { Project, UserStory } from '../types/api'

type Props = {
  project: Project
}

type StoryValidationErrors = {
  title?: string
  description?: string
}

export default function ProjectWorkspace({ project }: Props) {
  const [userStories, setUserStories] = useState<UserStory[]>([])
  const [isLoadingStories, setIsLoadingStories] = useState(true)
  const [isCreatingStory, setIsCreatingStory] = useState(false)
  const [storyError, setStoryError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<StoryValidationErrors>({})
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('')

  useEffect(() => {
    let shouldIgnoreResponse = false

    async function loadStories() {
      try {
        setIsLoadingStories(true)
        setStoryError(null)
        const loadedStories = await getUserStories(project.id)
        if (!shouldIgnoreResponse) setUserStories(loadedStories)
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

  async function handleCreateStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStoryError(null)
    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const nextValidationErrors: StoryValidationErrors = {}
    if (!trimmedTitle) nextValidationErrors.title = 'User story title is required.'
    else if (trimmedTitle.length > 255) {
      nextValidationErrors.title = 'User story title must be 255 characters or fewer.'
    }
    if (!trimmedDescription) {
      nextValidationErrors.description = 'User story description is required.'
    }
    setValidationErrors(nextValidationErrors)
    if (Object.keys(nextValidationErrors).length > 0) return

    try {
      setIsCreatingStory(true)
      const createdStory = await createUserStory(project.id, {
        title: trimmedTitle,
        description: trimmedDescription,
        acceptanceCriteria: acceptanceCriteria.trim() || undefined,
      })
      setUserStories((currentStories) => [createdStory, ...currentStories])
      setTitle('')
      setDescription('')
      setAcceptanceCriteria('')
      setValidationErrors({})
    } catch (error) {
      setStoryError(getErrorMessage(error, 'Could not create the user story. Please try again.'))
    } finally {
      setIsCreatingStory(false)
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-6 shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
          Project workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{project.name}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {project.description || 'No description has been added for this project.'}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-slate-200 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
            Requirements
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">User stories</h2>
          <p className="mt-1 text-sm text-slate-600">
            Create requirements or open a story to review its generated assets.
          </p>
        </div>

        <form
          className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5"
          noValidate
          onSubmit={handleCreateStory}
        >
          <h3 className="font-semibold text-slate-950">Add a user story</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className="text-sm font-medium text-gray-700">Title</span>
              <input
                aria-describedby={validationErrors.title ? 'story-title-error' : undefined}
                aria-invalid={Boolean(validationErrors.title)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                maxLength={255}
                onChange={(event) => {
                  setTitle(event.target.value)
                  setValidationErrors((current) => ({ ...current, title: undefined }))
                }}
                placeholder="Customer signs in"
                required
                value={title}
              />
              {validationErrors.title ? (
                <span className="mt-1 block text-sm text-red-700" id="story-title-error" role="alert">
                  {validationErrors.title}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Description</span>
              <textarea
                aria-describedby={validationErrors.description ? 'story-description-error' : undefined}
                aria-invalid={Boolean(validationErrors.description)}
                className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                onChange={(event) => {
                  setDescription(event.target.value)
                  setValidationErrors((current) => ({ ...current, description: undefined }))
                }}
                placeholder="As a customer, I want to sign in to my account."
                required
                value={description}
              />
              {validationErrors.description ? (
                <span className="mt-1 block text-sm text-red-700" id="story-description-error" role="alert">
                  {validationErrors.description}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Acceptance criteria (optional)</span>
              <textarea
                className="mt-1 min-h-[108px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                onChange={(event) => setAcceptanceCriteria(event.target.value)}
                placeholder="Valid credentials open the account dashboard."
                value={acceptanceCriteria}
              />
            </label>
          </div>
          <button
            className="mt-4 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:bg-blue-300"
            disabled={isCreatingStory}
            type="submit"
          >
            {isCreatingStory ? 'Creating...' : 'Create user story'}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-600">
            Stories in this project
          </h3>
          {isLoadingStories ? <span className="text-sm text-gray-500">Loading...</span> : null}
        </div>
        {storyError ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {storyError}
          </p>
        ) : null}
        {!isLoadingStories && !storyError && userStories.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
            No user stories yet.
          </p>
        ) : null}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {userStories.map((story) => (
            <Link
              className="rounded-lg border border-slate-200 p-4 transition hover:border-blue-500 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              href={`/projects/${project.id}/user-stories/${story.id}`}
              key={story.id}
            >
              <span className="block font-semibold text-gray-950">{story.title}</span>
              <span className="mt-2 block text-sm leading-6 text-gray-600">{story.description}</span>
              <span className="mt-4 block text-sm font-semibold text-blue-700">Open story →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

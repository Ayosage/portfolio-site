import { vi } from 'vitest'
vi.mock('../../content/projects/stagepass.mdx', () => ({ default: () => null }))
vi.mock('../../content/projects/meridian.mdx', () => ({ default: () => null }))
vi.mock('../../content/projects/steward.mdx', () => ({ default: () => null }))
vi.mock('../../content/projects/wordy.mdx', () => ({ default: () => null }))
vi.mock('../../content/projects/cellarkeep.mdx', () => ({ default: () => null }))

import { metadata as contactMeta } from '@/app/contact/page'
import { generateMetadata, generateStaticParams } from '@/app/projects/[slug]/page'

test('contact page has its own title', () => {
  expect(String(contactMeta.title)).toMatch(/contact/i)
})

test('case study title names the project', async () => {
  const meta = await generateMetadata({
    params: Promise.resolve({ slug: 'stagepass' }),
  })
  expect(String(meta.title)).toMatch(/StagePass/)
})

test('all five case studies are statically generated', () => {
  expect(generateStaticParams().map((p) => p.slug)).toEqual(['meridian', 'steward', 'wordy', 'cellarkeep', 'stagepass'])
})

test('meridian case study title names the project', async () => {
  const meta = await generateMetadata({ params: Promise.resolve({ slug: 'meridian' }) })
  expect(String(meta.title)).toMatch(/Meridian/)
})

test('contact carries its own canonical path', () => {
  expect(contactMeta.alternates?.canonical).toBe('/contact')
})

test('case study canonical and share url point at the case study, not the home page', async () => {
  const meta = await generateMetadata({ params: Promise.resolve({ slug: 'meridian' }) })
  expect(meta.alternates?.canonical).toBe('/projects/meridian')
  expect(meta.openGraph).toMatchObject({ url: '/projects/meridian', title: 'Meridian' })
})

import { useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState } from '../../../components/ui'
import { Breadcrumbs, BrowseStepper, SelectionCard, SelectionSkeleton } from '../../../components/catalog'
import { PageTransition } from '../../../components/motion'
import { useApi, useDocumentTitle } from '../../../hooks'
import { catalogService } from '../../../services/shopService'
import { lastBrowse, paths } from '../../../routes/paths'
import { useI18n } from '../../../i18n'

const unslug = (s) => (s || '').split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ')
const items = (t, n) => (n === 0 ? t('common.comingSoon') : t('common.items', { count: n }))

function BrowseShell({ step, title, crumbs, back, children }) {
  const { t } = useI18n()
  useDocumentTitle(title)
  const { language, grade, subject } = useParams()
  const links = [paths.browse(), paths.browse(language), paths.browse(language, grade), paths.browse(language, grade, subject)]
  return (
    <PageTransition className="container-page py-8">
      <Breadcrumbs items={[{ label: t('common.home'), to: '/' }, { label: t('common.browse'), to: '/browse' }, ...crumbs]} />
      <BrowseStepper current={step} links={links} />
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold sm:text-[34px]">{title}</h1>
        {back && <Link to={back} className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" />{t('common.back')}</Link>}
      </div>
      {children}
    </PageTransition>
  )
}

export function LanguageSelectPage() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useApi(() => catalogService.languages(), [])
  const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
  return (
    <BrowseShell step={0} title={t('browse.chooseMedium')} crumbs={[]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={3} className={grid} />
        : (
          <div className={grid}>
            {data.map((l, i) => (
              <SelectionCard key={l.slug} index={i} to={paths.browse(l.slug)} title={l.name} subtitle={l.nativeName}
                meta={l.description} image={l.imageUrl} icon={l.name[0]} />
            ))}
          </div>
        )}
    </BrowseShell>
  )
}

export function GradeSelectPage() {
  const { t } = useI18n()
  const { language } = useParams()
  const langs = useApi(() => catalogService.languages(), [])
  const { data, loading, error, reload } = useApi(() => catalogService.grades(language), [language])
  const langName = langs.data?.find((l) => l.slug === language)?.name || unslug(language)
  const grid = 'grid grid-cols-3 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6'
  return (
    <BrowseShell step={1} title={t('browse.chooseGrade')} back={paths.browse()} crumbs={[{ label: langName }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={12} className={grid} />
        : data.length === 0 ? <EmptyState title={t('browse.noGradesTitle')} message={t('browse.noGradesText')} />
        : (
          <div className={grid}>
            {data.map((g, i) => (
              <SelectionCard key={g.slug} index={i} to={paths.browse(language, g.slug)} title={g.name}
                icon={g.name.replace(/\D/g, '') || g.name.slice(0, 2)} />
            ))}
          </div>
        )}
    </BrowseShell>
  )
}

export function SubjectSelectPage() {
  const { t } = useI18n()
  const { language, grade } = useParams()
  const { data, loading, error, reload } = useApi(() => catalogService.subjects(language, grade), [language, grade])
  const langs = useApi(() => catalogService.languages(), [])
  const langName = langs.data?.find((l) => l.slug === language)?.name || unslug(language)
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4'
  return (
    <BrowseShell step={2} title={t('browse.chooseSubject')} back={paths.browse(language)}
      crumbs={[{ label: langName, to: paths.browse(language) }, { label: unslug(grade) }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={8} className={grid} />
        : data.length === 0 ? <EmptyState title={t('browse.noSubjectsTitle')} message={t('browse.noSubjectsText')} />
        : (
          <div className={grid}>
            {data.map((s, i) => (
              <SelectionCard key={s.slug} index={i} to={paths.browse(language, grade, s.slug)} title={s.name} subtitle={s.localName}
                image={s.imageUrl} icon={s.name[0]} meta={items(t, s.productCount)} />
            ))}
          </div>
        )}
    </BrowseShell>
  )
}

export function TermSelectPage() {
  const { t } = useI18n()
  const { language, grade, subject } = useParams()
  const { data, loading, error, reload } = useApi(() => catalogService.terms(language, grade, subject), [language, grade, subject])
  const langs = useApi(() => catalogService.languages(), [])
  const langName = langs.data?.find((l) => l.slug === language)?.name || unslug(language)
  const subjectName = unslug(subject)
  if (data) lastBrowse.set({ language, grade, subject, label: `${langName} · ${unslug(grade)} · ${subjectName}` })
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4'
  return (
    <BrowseShell step={3} title={t('browse.chooseTerm')} back={paths.browse(language, grade)}
      crumbs={[{ label: langName, to: paths.browse(language) }, { label: unslug(grade), to: paths.browse(language, grade) }, { label: subjectName }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={4} className={grid} />
        : (
          <div className={grid}>
            {data.terms.map((term, i) => (
              <SelectionCard key={term.slug} index={i} to={paths.browse(language, grade, subject, term.slug)} title={term.name}
                icon={i + 1} meta={items(t, term.productCount)} />
            ))}
            {data.generalCount > 0 && (
              <SelectionCard index={data.terms.length} to={paths.browse(language, grade, subject, 'general')} title={t('browse.allTerms')}
                icon="★" meta={items(t, data.generalCount)} />
            )}
          </div>
        )}
    </BrowseShell>
  )
}

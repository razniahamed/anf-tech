import { useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, PageHeaderBand } from '../../../components/ui'
import { Breadcrumbs, BrowseStepper, SelectionCard, SelectionSkeleton, mediumAccent } from '../../../components/catalog'
import { PageTransition } from '../../../components/motion'
import { useApi, useDocumentTitle } from '../../../hooks'
import { catalogService } from '../../../services/shopService'
import { lastBrowse, paths } from '../../../routes/paths'
import { useI18n } from '../../../i18n'

const unslug = (s) => (s || '').split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ')
const items = (t, n) => (n === 0 ? t('common.comingSoon') : t('common.items', { count: n }))

function BrowseShell({ step, title, text, crumbs, back, children }) {
  const { t } = useI18n()
  useDocumentTitle(title)
  const { language, grade, subject } = useParams()
  const links = [paths.browse(), paths.browse(language), paths.browse(language, grade), paths.browse(language, grade, subject)]
  return (
    <>
      <PageHeaderBand>
        <Breadcrumbs items={[{ label: t('common.home'), to: '/' }, { label: t('common.browse'), to: '/browse' }, ...crumbs]} />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t('browse.stepOf', { n: step + 1, step: t(['browse.stepMedium', 'browse.stepGrade', 'browse.stepSubject', 'browse.stepTerm'][step]) })}</p>
            <h1 className="mt-2 text-[30px] font-extrabold tracking-tight sm:text-[40px]">{title}</h1>
            {text && <p className="mt-2 max-w-xl text-[15px] text-body">{text}</p>}
          </div>
          {back && (
            <Link to={back} className="group flex h-10 items-center gap-1.5 rounded-full bg-surface px-4 text-sm font-semibold text-ink shadow-card ring-1 ring-line transition hover:ring-brand-200">
              <ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />{t('common.back')}
            </Link>
          )}
        </div>
      </PageHeaderBand>
      <PageTransition className="container-page pt-8">
        <BrowseStepper current={step} links={links} />
        {children}
      </PageTransition>
    </>
  )
}

export function LanguageSelectPage() {
  const { t } = useI18n()
  const { data, loading, error, reload } = useApi(() => catalogService.languages(), [])
  const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'
  return (
    <BrowseShell step={0} title={t('browse.chooseMedium')} text={t('browse.mediumText')} crumbs={[]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={3} className={grid} itemClassName="h-52" />
        : (
          <div className={grid}>
            {data.map((l, i) => (
              <SelectionCard key={l.slug} variant="medium" index={i} to={paths.browse(l.slug)} title={l.name} subtitle={l.nativeName}
                meta={l.description} image={l.imageUrl} icon={l.name[0]} watermark={(l.nativeName || l.name).split(' ')[0]} accent={mediumAccent(l.slug)} />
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
  const grid = 'grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-7'
  return (
    <BrowseShell step={1} title={t('browse.chooseGrade')} text={t('browse.gradeText')} back={paths.browse()} crumbs={[{ label: langName }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={13} className={grid} itemClassName="aspect-square" />
        : data.length === 0 ? <EmptyState title={t('browse.noGradesTitle')} message={t('browse.noGradesText')} />
        : (
          <div className={grid}>
            {data.map((g, i) => (
              <SelectionCard key={g.slug} variant="grade" index={i} to={paths.browse(language, g.slug)} title={g.name}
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
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5'
  return (
    <BrowseShell step={2} title={t('browse.chooseSubject')} text={t('browse.subjectText')} back={paths.browse(language)}
      crumbs={[{ label: langName, to: paths.browse(language) }, { label: unslug(grade) }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={8} className={grid} itemClassName="h-48" />
        : data.length === 0 ? <EmptyState title={t('browse.noSubjectsTitle')} message={t('browse.noSubjectsText')} />
        : (
          <div className={grid}>
            {data.map((s, i) => (
              <SelectionCard key={s.slug} variant="subject" toneKey={s.name} index={i} to={paths.browse(language, grade, s.slug)} title={s.name} subtitle={s.localName}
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
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6'
  return (
    <BrowseShell step={3} title={t('browse.chooseTerm')} text={t('browse.termText')} back={paths.browse(language, grade)}
      crumbs={[{ label: langName, to: paths.browse(language) }, { label: unslug(grade), to: paths.browse(language, grade) }, { label: subjectName }]}>
      {error ? <ErrorState error={error} onRetry={reload} />
        : loading ? <SelectionSkeleton count={4} className={grid} itemClassName="h-44" />
        : (
          <div className={grid}>
            {data.terms.map((term, i) => (
              <SelectionCard key={term.slug} variant="term" index={i} to={paths.browse(language, grade, subject, term.slug)} title={term.name}
                icon={i + 1} meta={items(t, term.productCount)} />
            ))}
            {data.generalCount > 0 && (
              <SelectionCard variant="term" index={data.terms.length} to={paths.browse(language, grade, subject, 'general')} title={t('browse.allTerms')}
                icon="★" meta={items(t, data.generalCount)} />
            )}
          </div>
        )}
    </BrowseShell>
  )
}

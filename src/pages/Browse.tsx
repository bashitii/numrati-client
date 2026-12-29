import { ArrowUpDown, Bell, LayoutGrid, RotateCcw, Search as SearchIcon, SearchX } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FeaturedCard, GridCard, RecentRow } from '../components/PlateCards'
import { FeaturedLoading, PlateGridLoading, RecentLoading } from '../components/Loading'
import { BackButton, Button, Container, cx, LanguageToggle, SectionHead, Skeleton } from '../components/ui'
import { errorText, useAsync } from '../lib/hooks'
import { formatPlateCode, PLATE_CODE_PATTERN } from '../lib/plate'
import { estimatePrice, getPlates, searchPlates } from '../services/api'
import { ApiError } from '../services/http'
import { useAuth } from '../store/auth'
import type { Plate, PlateQuery, SortKey } from '../types'
import { ErrorState } from './ErrorPage'

export function Home() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { stats } = useAuth()
  // The big plate at the top does two jobs: estimate a price, or search for a number
  const [mode, setMode] = useState<'price' | 'search'>('price')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string>()
  const { data, loading, error, retry } = useAsync(() => getPlates(), [])
  const isPrice = mode === 'price'

  const changeMode = (next: 'price' | 'search') => {
    setMode(next)
    setFormError(undefined)
    if (next === 'price') setCode(formatPlateCode(code))
  }

  const changeCode = (value: string) => {
    setFormError(undefined)
    setCode(isPrice ? formatPlateCode(value) : value.replace(/[^\d-]/g, '').slice(0, 8))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isPrice) return navigate(`/search?q=${encodeURIComponent(code)}`)
    if (!PLATE_CODE_PATTERN.test(code)) return setFormError(t('listing.numberError'))
    setBusy(true)
    try {
      navigate('/estimate/result', { state: await estimatePrice(code) })
    } catch (err) {
      setFormError(err instanceof ApiError && err.status === 503 ? t('estimate.unavailable') : errorText(err))
      setBusy(false)
    }
  }

  const featured = data?.find((p) => p.premium) ?? data?.[0]
  const available = data?.filter((p) => p.id !== featured?.id && !p.sold) ?? []
  const trending = [...available].sort((a, b) => b.views - a.views).slice(0, 4)
  const recent = available.filter((p) => !trending.includes(p)).slice(0, 4)

  return (
    <main>
      <div className="dark-top bg-night pt-4 pb-10 text-white lg:pt-12 lg:pb-16">
        <Container className="flex flex-col items-center text-center">
          <div className="mb-5 flex w-full justify-end gap-2 lg:hidden">
            <LanguageToggle />
            <Link to="/notifications" aria-label={t('nav.notifications')} className="press group relative grid size-10 place-items-center rounded-[12px] bg-white/10 text-white">
              <Bell size={18} fill="currentColor" aria-hidden />
              {Boolean(stats?.unreadNotifications) && <span className="absolute end-2 top-2 size-2 animate-pulse rounded-full bg-danger ring-2 ring-night" />}
            </Link>
          </div>

          <h1 className="text-[28px] leading-snug font-extrabold lg:text-[44px]">{t(isPrice ? 'home.priceTitle' : 'home.searchTitle')}</h1>

          <div className="mt-5 flex gap-1 rounded-[14px] bg-white/12 p-1">
            {(['price', 'search'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => changeMode(m)}
                className={cx('press min-h-[44px] rounded-[11px] px-5 text-[14px] font-bold lg:px-6', mode === m ? 'bg-white text-ink' : 'text-white hover:bg-white/10')}
              >
                {t(m === 'price' ? 'home.tabPrice' : 'home.tabSearch')}
              </button>
            ))}
          </div>

          <form onSubmit={submit} noValidate className="mt-6 flex w-full max-w-[680px] flex-col items-center">
            {/* The input looks like a real plate */}
            <label
              dir="ltr"
              className="flex w-full cursor-text items-center gap-3 rounded-[18px] border-[5px] border-gold bg-white px-4 py-3 text-ink transition focus-within:shadow-[0_0_0_6px_rgb(200_169_107/0.35)] lg:gap-5 lg:rounded-[22px] lg:border-[7px] lg:px-7 lg:py-4"
            >
              <span aria-hidden className="shrink-0 text-center leading-tight font-bold">
                <span className="block text-[16px] lg:text-[25px]">الأردن</span>
                <span className="block text-[11px] lg:text-[17px]">JORDAN</span>
              </span>
              <input
                value={code}
                onChange={(e) => changeCode(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                maxLength={8}
                placeholder={isPrice ? '22-1234' : '777'}
                aria-label={t('listing.number')}
                className="w-full min-w-0 flex-1 bg-transparent text-center text-[36px] leading-tight font-extrabold outline-none placeholder:text-[#8a8a8a] lg:text-[66px]"
              />
            </label>
            {formError && (
              <p role="alert" className="mt-3 text-[13px] font-semibold text-[#ff9a9a]">
                {formError}
              </p>
            )}
            <button disabled={busy} className="press mt-6 inline-flex min-h-[54px] items-center gap-2 rounded-[16px] bg-gold px-11 text-[17px] font-extrabold text-ink hover:bg-gold-light disabled:opacity-60">
              {busy ? t('common.loading') : t(isPrice ? 'home.priceCta' : 'nav.search')}
            </button>
          </form>
          <p className="mt-5 text-[13px] text-white/75">{t(isPrice ? 'home.priceHint' : 'home.searchHint')}</p>
        </Container>
      </div>

      <Container className="space-y-9 pt-8 pb-10 lg:pt-11">
        {error ? (
          <ErrorState onRetry={retry} />
        ) : loading && !data ? (
          <>
            <section>
              <SectionHead title={t('home.featured')} />
              <FeaturedLoading />
            </section>
            <section>
              <SectionHead title={t('home.trending')} />
              <PlateGridLoading count={4} page="home" className="lg:grid-cols-4 lg:gap-5" />
            </section>
            <section>
              <SectionHead title={t('home.recent')} />
              <RecentLoading />
            </section>
          </>
        ) : (
          <>
            {featured && (
              <section>
                <SectionHead title={t('home.featured')} />
                <FeaturedCard plate={featured} />
              </section>
            )}
            {trending.length > 0 && (
              <section>
                <SectionHead title={t('home.trending')} />
                <div className="stagger grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
                  {trending.map((p) => (
                    <GridCard key={p.id} plate={p} />
                  ))}
                </div>
              </section>
            )}
            {recent.length > 0 && (
              <section>
                <SectionHead title={t('home.recent')} />
                <div className="stagger grid gap-3 lg:grid-cols-2 lg:gap-x-5">
                  {recent.map((p) => (
                    <RecentRow key={p.id} plate={p} />
                  ))}
                </div>
              </section>
            )}
            <div className="text-center">
              <Link to="/search" className="press inline-flex min-h-[52px] items-center rounded-[14px] border-[1.5px] border-ink bg-white px-11 text-[16px] font-bold hover:border-gold hover:bg-gold-tint">
                {t('home.showAll')}
              </Link>
            </div>
          </>
        )}

        <section className="grid gap-4 lg:grid-cols-2 lg:gap-5">
          <div className="rounded-[20px] bg-gold-tint p-6 lg:p-7">
            <h2 className="text-[19px] font-extrabold">{t('home.safeTitle')}</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-charcoal">{t('home.safeText')}</p>
            <details className="mt-2 text-[14px]">
              <summary className="cursor-pointer py-2.5 font-bold text-[#765b26]">{t('home.safeHow')}</summary>
              <ol className="list-decimal space-y-1.5 ps-5 leading-relaxed text-charcoal">
                <li>{t('home.safe1')}</li>
                <li>{t('home.safe2')}</li>
                <li>{t('home.safe3')}</li>
              </ol>
            </details>
          </div>
          <div className="rounded-[20px] bg-night p-6 text-white lg:p-7">
            <h2 className="text-[19px] font-extrabold">{t('home.askTitle')}</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-white/80">{t('home.askText')}</p>
            <Link to="/assistant" className="mt-2 inline-block py-2.5 text-[14px] font-bold text-gold-light hover:underline">
              {t('home.askCta')}
            </Link>
          </div>
        </section>
      </Container>
    </main>
  )
}

const sorts: SortKey[] = ['latest', 'priceHigh', 'priceLow']
const filters = [
  { key: 'all', label: 'category.all' },
  { key: 'dvld', label: 'ownership.filterDvld' },
  { key: 'owned', label: 'ownership.filterOwned' },
  { key: 'under', label: 'search.under' },
  { key: 'short', label: 'search.short' },
] as const

export function Search() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const [filter, setFilter] = useState<(typeof filters)[number]['key']>('all')
  const [sort, setSort] = useState<SortKey>('latest')

  const query: PlateQuery = {
    q,
    sort,
    maxPrice: filter === 'under' ? 4999 : undefined,
    maxDigits: filter === 'short' ? 3 : undefined,
    ownership: filter === 'dvld' || filter === 'owned' ? filter : undefined,
  }
  const { data, loading, error, retry } = useAsync(() => searchPlates(query), [q, sort, filter])

  // "Show more" adds the next 20 plates. Pages loaded for an older search are ignored.
  const searchKey = `${q}|${sort}|${filter}`
  const [more, setMore] = useState<{ key: string; items: Plate[]; page: number; hasMore: boolean }>()
  const [loadingMore, setLoadingMore] = useState(false)
  const extra = more?.key === searchKey ? more : undefined
  const items = [...(data?.items ?? []), ...(extra?.items ?? [])]
  const hasMore = extra ? extra.hasMore : Boolean(data?.hasMore)

  const showMore = async () => {
    setLoadingMore(true)
    try {
      const page = (extra?.page ?? 1) + 1
      const next = await searchPlates(query, page)
      setMore({ key: searchKey, items: [...(extra?.items ?? []), ...next.items], page, hasMore: next.hasMore })
    } catch {
      // the button stays, so the user can simply try again
    } finally {
      setLoadingMore(false)
    }
  }

  const reset = () => {
    setInput('')
    setFilter('all')
    setParams({})
  }

  return (
    <main>
      <div className="bg-white">
        <Container className="flex h-[80px] items-center gap-2 !px-3 lg:!px-5">
          <BackButton />
          <form
            className="flex-1"
            onSubmit={(e) => {
              e.preventDefault()
              setParams(input ? { q: input } : {})
            }}
          >
            <div className="flex h-[46px] items-center gap-2 rounded-[14px] border border-line bg-offwhite px-3.5 transition-all duration-300 focus-within:border-gold focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgb(200_169_107/0.15)]">
              <SearchIcon size={18} className="text-muted" aria-hidden />
              <input
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('home.searchPh')}
                aria-label={t('home.searchPh')}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted"
              />
            </div>
          </form>
        </Container>
      </div>

      <Container className="pt-5 pb-10">
        {data && data.items.length === 0 && !loading ? (
          <div className="animate-rise mx-auto flex max-w-[350px] flex-col items-center py-12 text-center">
            <div className="animate-pop relative grid size-[160px] place-items-center rounded-full border-2 border-line/70 bg-[#f4f2ec]">
              <span className="animate-pulse-ring absolute inset-3 rounded-full border border-gold/30" />
              <span className="animate-float grid size-[100px] place-items-center rounded-full bg-[#efeae0] text-[#a8884a]">
                <SearchX size={48} strokeWidth={1.6} aria-hidden />
              </span>
            </div>
            <h1 className="mt-6 text-[26px] font-bold">{t('search.none')}</h1>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{t('search.noneBody')}</p>
            <Button className="mt-8" onClick={reset}>
              <RotateCcw size={18} aria-hidden /> {t('search.modify')}
            </Button>
            <Button variant="secondary" className="mt-3 !font-medium" onClick={reset}>
              <LayoutGrid size={18} aria-hidden /> {t('search.browseAll')}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              {loading ? <Skeleton className="h-[30px] w-[150px] lg:h-9" /> : <h1 className="text-[20px] font-extrabold lg:text-[24px]">{t('search.results', { count: data?.total ?? 0 })}</h1>}
              <button
                onClick={() => setSort(sorts[(sorts.indexOf(sort) + 1) % sorts.length])}
                className="press inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-line bg-white px-4 text-[13px] font-semibold hover:border-gold lg:order-3"
              >
                <ArrowUpDown key={sort} size={15} className="animate-pop" aria-hidden /> {t(`search.${sort === 'latest' ? 'sort' : sort}`)}
              </button>
              <div className="no-scrollbar -mx-5 flex w-[calc(100%+2.5rem)] gap-2 overflow-x-auto px-5 py-1 lg:order-2 lg:mx-0 lg:ms-auto lg:w-auto lg:px-0">
                {filters.map((f) => (
                  <button
                    key={f.key}
                    aria-pressed={filter === f.key}
                    onClick={() => setFilter(f.key)}
                    className={cx(
                      'press min-h-[44px] shrink-0 rounded-[12px] border px-4 text-[13px] font-semibold whitespace-nowrap',
                      filter === f.key ? 'border-ink bg-ink text-white' : 'border-line bg-white text-charcoal hover:border-gold',
                    )}
                  >
                    {t(f.label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4">
              {error ? (
                <ErrorState onRetry={retry} />
              ) : loading ? (
                <PlateGridLoading count={8} page="search" className="md:grid-cols-3 lg:grid-cols-4 lg:gap-[18px]" />
              ) : (
                <>
                  <div key={searchKey} className="stagger grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4 lg:gap-[18px]">
                    {items.map((p) => (
                      <GridCard key={p.id} plate={p} withButton />
                    ))}
                  </div>
                  {hasMore && (
                    <div className="mt-5 flex flex-col items-center gap-1.5">
                      <Button variant="secondary" onClick={showMore} disabled={loadingMore} className="max-w-[280px]">
                        {loadingMore ? t('common.loading') : t('search.showMore')}
                      </Button>
                      <p className="text-[11px] text-muted">{t('search.shown', { shown: items.length, total: data?.total ?? 0 })}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </Container>
    </main>
  )
}

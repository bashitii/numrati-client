import {
  Activity,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Check,
  ListOrdered,
  Loader2,
  Minimize2,
  Repeat,
  Scale,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { GoldPlate, PlateTile } from '../components/Plate'
import { Views } from '../components/PlateCards'
import { SimilarLoading } from '../components/Loading'
import { BackButton, Badge, Button, Card, Container, cx, Field, PageHeader, Price, Skeleton } from '../components/ui'
import { errorText, formatNumber, useAsync } from '../lib/hooks'
import { detectTraits, estimatePrice, getPlates, saveEstimate } from '../services/api'
import { ApiError } from '../services/http'
import { formatPlateCode, PLATE_CODE_PATTERN, plateLink } from '../lib/plate'
import { useAuth } from '../store/auth'
import { FormError } from './Auth'
import type { EstimateResult } from '../types'

const traitList: { key: 'sequential' | 'repeated' | 'short'; icon: LucideIcon }[] = [
  { key: 'sequential', icon: ListOrdered },
  { key: 'repeated', icon: Repeat },
  { key: 'short', icon: Minimize2 },
]

export function EstimateInputPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const valid = PLATE_CODE_PATTERN.test(code)
  const traits = detectTraits(code)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    setBusy(true)
    setError(undefined)
    try {
      const result = await estimatePrice(code)
      navigate('/estimate/result', { state: result })
    } catch (err) {
      setError(err instanceof ApiError && err.status === 503 ? t('estimate.unavailable') : errorText(err))
      setBusy(false)
    }
  }

  return (
    <main className="pb-10">
      <div className="dark-top bg-gradient-to-b from-night to-[#2a1f0a] pt-4 pb-16">
        <Container className="relative text-center">
          <div className="absolute start-1 top-1 lg:hidden">
            <BackButton light />
          </div>
          <span className="animate-pop inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/15 px-3.5 py-1.5 text-[11px] font-semibold text-gold">
            <Sparkles size={13} className="animate-pulse" aria-hidden /> {t('estimate.badge')}
          </span>
          <h1 className="mt-3 text-[28px] font-extrabold text-white lg:text-[38px]">{t('estimate.title')}</h1>
          <p className="mx-auto mt-3 max-w-[300px] text-[12px] text-white/60 lg:max-w-none lg:text-[14px]">{t('estimate.sub')}</p>
        </Container>
      </div>
      <Container narrow className="-mt-8">
        <Card className="animate-rise p-5 shadow-l3 sm:p-6">
          <h2 className="text-[18px] font-bold">{t('estimate.form')}</h2>
          <p className="text-[11px] text-muted">{t('estimate.formSub')}</p>
          <form onSubmit={submit} className="mt-4 space-y-3.5" noValidate>
            <Field
              label={t('listing.number')}
              big
              dir="ltr"
              inputMode="numeric"
              placeholder="10-232"
              value={code}
              maxLength={8}
              onChange={(e) => setCode(formatPlateCode(e.target.value))}
              error={touched && !valid ? t('listing.numberError') : undefined}
            />
            {/* Filled in from the plate number. The user can see it but not change it. */}
            <div>
              <p className="text-[13px] font-bold">{t('estimate.traits')}</p>
              <p className="text-[11px] text-muted">{t('estimate.traitsAuto')}</p>
              <ul className="mt-2 grid grid-cols-2 gap-2">
                {traitList.map(({ key, icon: Icon }) => (
                  <li
                    key={key}
                    className={cx(
                      'flex items-center gap-2 rounded-[14px] border px-3 py-2.5 text-[13px]',
                      traits[key] ? 'border-gold bg-gold-tint font-semibold text-ink' : 'border-line bg-offwhite text-muted',
                    )}
                  >
                    <span className={cx('grid size-7 shrink-0 place-items-center rounded-[9px]', traits[key] ? 'bg-gold text-ink' : 'bg-white text-muted')}>
                      {traits[key] ? <Check size={15} strokeWidth={3} aria-hidden /> : <Icon size={15} aria-hidden />}
                    </span>
                    {t(`estimate.${key}`)}
                    <span className="sr-only">{t(traits[key] ? 'estimate.traitYes' : 'estimate.traitNo')}</span>
                  </li>
                ))}
              </ul>
            </div>
            <FormError message={error} />
            <Button type="submit" disabled={busy} className="!mt-6">
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Calculator size={18} aria-hidden />}
              {busy ? t('common.loading') : t('estimate.submit')}
            </Button>
          </form>
        </Card>
      </Container>
    </main>
  )
}

// The price model explains its price in short English phrases. Show them in the user's language.
const REASON_KEYS: Record<string, string> = {
  'all digits the same': 'allSame',
  'repeated block': 'repeatedBlock',
  'made of pairs': 'pairs',
  'reads the same both ways': 'palindrome',
  sequence: 'sequence',
  'round number': 'round',
  'looks like a birth year': 'birthYear',
  'only one digit different': 'oneDifferent',
  'ends with a repeated pair': 'tailPair',
  'code appears in the number': 'codeInNumber',
}

function reasonText(reason: string, t: TFunction) {
  const digits = reason.match(/^(\d+) digits$/)
  if (digits) return t('estimate.r.digits', { count: digits[1] })
  const different = reason.match(/^(\d+) different digits$/)
  // "1 different digit" always comes with "all digits the same", so it is not shown twice
  if (different) return different[1] === '1' ? null : t('estimate.r.different', { count: different[1] })
  if (/^tier /.test(reason)) return null // internal to the model, not useful to the user
  return REASON_KEYS[reason] ? t(`estimate.r.${REASON_KEYS[reason]}`) : reason
}

export function EstimateResultPage() {
  const { t } = useTranslation()
  const { state } = useLocation() as { state: EstimateResult | null }
  const navigate = useNavigate()
  const { user } = useAuth()
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string>()
  if (!state) return <Navigate to="/estimate" replace />

  const save = async () => {
    if (!user) return navigate('/login', { state: { from: '/estimate' } })
    setSaved(true)
    try {
      await saveEstimate(state.input.code)
    } catch (err) {
      setSaved(false)
      setSaveError(err instanceof ApiError && err.status === 503 ? t('estimate.unavailable') : errorText(err))
    }
  }

  return (
    <main className="pb-10">
      <div className="dark-top bg-gradient-to-b from-night to-[#2a1f0a] pb-8">
        <Container narrow className="!px-3">
          <div className="grid h-[76px] grid-cols-[40px_1fr_40px] items-center">
            <BackButton light fallback="/estimate" />
            <h1 className="text-center text-[17px] font-bold text-white">{t('estimate.result')}</h1>
          </div>
          <div className="animate-rise mx-auto w-[200px]">
            <GoldPlate code={state.input.code} label={t(`category.${state.input.category}`)} />
          </div>
          <div className="mx-auto mt-4 max-w-[270px] rounded-[20px] border border-white/15 bg-white/8 px-4 py-3 text-center">
            <p className="text-[12px] text-muted">{t('estimate.estimated')}</p>
            <p dir="ltr" className="text-[25px] font-extrabold text-gold">
              {formatNumber(state.low)} – {formatNumber(state.high)} JD
            </p>
            <p className="text-[12px] text-white">
              {t('estimate.suggested', { price: '' })}
              <Price value={state.suggested} />
            </p>
          </div>
        </Container>
      </div>
      <Container narrow className="space-y-4 pt-5">
        {state.confidenceLevel && (
          // Real values from the price model (no invented percentages)
          <Card className="p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[16px] font-bold">
                <span className="grid size-8 place-items-center rounded-[10px] bg-success/12 text-success">
                  <Activity size={17} aria-hidden />
                </span>
                {t('estimate.priceLevel')}
              </h2>
              <Badge tone={state.confidenceLevel === 'low' ? 'red' : 'green'} className="!py-1.5">
                <Target size={12} aria-hidden /> {t(`estimate.conf.${state.confidenceLevel}`)}
              </Badge>
            </div>
            {state.priceLevel != null && (
              <>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-offwhite">
                  <div
                    style={{ width: `${state.priceLevel}%` }}
                    className="animate-grow h-full origin-left rounded-full bg-gradient-to-r from-success to-gold rtl:origin-right rtl:bg-gradient-to-l"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-muted">{t('estimate.priceLevelText', { value: state.priceLevel })}</p>
              </>
            )}
            <p className="mt-2 text-[12px] text-muted">{t('estimate.basedOn', { count: state.similarCount ?? 0 })}</p>
          </Card>
        )}
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-bold">
            <span className="grid size-8 place-items-center rounded-[10px] bg-gold-tint text-[#8a6d33]">
              <Zap size={17} aria-hidden />
            </span>
            {t('estimate.factors')}
          </h2>
          <ul className="stagger flex flex-wrap gap-2">
            {(state.reasons ?? [])
              .map((r) => reasonText(r, t))
              .filter((r): r is string => Boolean(r))
              .map((r) => (
                <li key={r} className="rounded-full bg-gold-tint px-3 py-1.5 text-[13px] font-semibold text-[#6f5523]">
                  {r}
                </li>
              ))}
          </ul>
        </Card>
        <Button to="/estimate/similar" linkState={state} className="!mt-5">
          <Scale size={18} aria-hidden /> {t('estimate.seeSimilar')}
        </Button>
        <FormError message={saveError} />
        <Button variant="secondary" onClick={save} disabled={saved}>
          {saved ? <BookmarkCheck key="saved" size={18} className="animate-pop text-success" aria-hidden /> : <Bookmark size={18} aria-hidden />}
          {saved ? t('estimate.saved') : t('estimate.save')}
        </Button>
        <p className="text-center text-[11px] text-muted">{t('estimate.disclaimerModel')}</p>
      </Container>
    </main>
  )
}

export function SimilarPlates() {
  const { t } = useTranslation()
  const { state } = useLocation() as { state: EstimateResult | null }
  const { data, loading } = useAsync(() => getPlates({ sort: 'priceLow', category: state?.input.category }), [])
  if (!state) return <Navigate to="/estimate" replace />

  const reference = { code: state.input.code, price: state.suggested, category: state.input.category }
  const list = [...(data ?? [])]
    .filter((p) => !p.premium)
    .sort((a, b) => Math.abs(a.price - reference.price) - Math.abs(b.price - reference.price))
    .slice(0, 4)
    .sort((a, b) => a.price - b.price)

  return (
    <main className="pb-10">
      <PageHeader title={t('estimate.similar')} back="/estimate" />
      <Container className="max-w-[820px] pt-3">
        <div className="rounded-[16px] border border-gold/40 bg-[#1a1408] px-4 py-3">
          <p className="text-[11px] text-white/60">{t('estimate.yourRef')}</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[15px] font-bold text-gold">
              <span dir="ltr">{reference.code.replace('-', ' - ')}</span> • {t('estimate.estimateShort', { price: '' })}
              <Price value={reference.price} />
            </p>
            <span className="text-[11px] text-gold/70">{t(`category.${reference.category}`)}</span>
          </div>
        </div>
        {state.similarPlates?.length ? (
          // Real plates with the same pattern that the price model learned from
          <>
            <h2 className="mt-4 mb-3 text-[14px] font-bold">{t('estimate.marketRefs', { count: state.similarCount ?? state.similarPlates.length })}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {state.similarPlates.map((p) => (
                <Card key={p.code} className="flex items-center justify-between p-3">
                  <span dir="ltr" className="font-bold">{p.code.replace('-', ' - ')}</span>
                  <Price value={p.price} className="font-bold" />
                </Card>
              ))}
            </div>
          </>
        ) : null}
        {loading ? <Skeleton className="mt-4 mb-3 h-[21px] w-40" /> : <h2 className="mt-4 mb-3 text-[14px] font-bold">{t('estimate.found', { count: list.length })}</h2>}
        {loading ? (
          <SimilarLoading />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {list.map((p) => {
              const diff = p.price - reference.price
              const amount = `${formatNumber(Math.abs(diff))} JD`
              return (
                <Card key={p.id} className={cx('relative flex items-center gap-3.5 p-3.5', p.sold && 'bg-[#efefef] shadow-none')}>
                  <div className="relative shrink-0">
                    <PlateTile code={p.code} className="h-[84px] w-[100px] !p-2" />
                    {p.sold && <span className="absolute inset-x-0 -top-1 rounded-[10px] bg-muted py-1 text-center text-[10px] font-bold text-white">{t('estimate.sold')}</span>}
                  </div>
                  <div className={cx('min-w-0 flex-1', p.sold && 'opacity-55')}>
                    <Price value={p.price} className="text-[19px] font-bold" />
                    <div>
                      <Badge tone={diff < 0 ? 'green' : 'red'}>
                        {diff < 0 ? <TrendingDown size={11} aria-hidden /> : <TrendingUp size={11} aria-hidden />}
                        {t(diff < 0 ? 'estimate.cheaper' : 'estimate.pricier', { value: amount })}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted">{t(`category.${p.category}`)}</p>
                    <Views count={p.views} />
                  </div>
                  {!p.sold && (
                    <Link to={plateLink(p)} className="press group inline-flex items-center gap-1 rounded-[10px] bg-gold px-3.5 py-2.5 text-[12px] font-bold hover:bg-gold-light">
                      {t('common.view')}
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
                    </Link>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </Container>
    </main>
  )
}

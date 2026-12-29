import { Ban, FileUp, Flag, IdCard, Lock, Tag } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { adminButton, adminInput, AdminPage, InfoRows, PickButton, Pill, toneClass } from '../components/AdminLayout'
import type { PillTone } from '../components/AdminLayout'
import { ActivityLoading, DvldRowsLoading, ReportsLoading, ReviewLoading } from '../components/Loading'
import { LogoMark } from '../components/Logo'
import { Plate } from '../components/Plate'
import { Avatar, Button, Card, ConfirmDialog, cx, Field, LanguageToggle, Price, Skeleton } from '../components/ui'
import { errorText, formatNumber, useAsync, useTimeAgo } from '../lib/hooks'
import { admin } from '../services/api'
import { useAuth } from '../store/auth'
import type { AdminActivity, AdminListing, DvldPlate, Report, ReportStatus } from '../types'
import { FormError } from './Auth'
import { ErrorState } from './ErrorPage'

export function AdminLogin() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, login, logout } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!email || !password) return
    setBusy(true)
    setError(undefined)
    try {
      const signedIn = await login(email.trim(), password)
      if (signedIn.role !== 'admin') {
        await logout()
        setError(t('more.notAdmin'))
        setBusy(false)
        return
      }
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-night px-5 py-12">
      <LanguageToggle className="absolute end-4 top-4" />
      <LogoMark className="h-14" />
      <h1 className="mt-4 text-[17px] text-[#cfcfcf]">{t('admin.panel')}</h1>
      <Card className="mt-6 w-full max-w-[410px] p-6 lg:p-7">
        {user?.role === 'admin' ? (
          <div className="space-y-4 text-center">
            <p className="text-[14px] text-[#5f5f5f]">{t('more.welcomeAdmin', { name: user.fullName })}</p>
            <Button to="/admin/dashboard">{t('common.open')}</Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <Field label={t('auth.email')} type="email" dir="ltr" placeholder="admin@numrati.jo" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={touched && !email ? t('auth.required') : undefined} />
            <Field label={t('auth.password')} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={touched && !password ? t('auth.required') : undefined} />
            <FormError message={error} />
            <Button type="submit" disabled={busy}>
              {busy ? t('common.loading') : t('admin.secureLogin')}
            </Button>
          </form>
        )}
        <p className="mt-4 text-center text-[13px] text-[#5f5f5f]">{t('admin.notice')}</p>
      </Card>
    </main>
  )
}

export function AdminDashboard() {
  const { t } = useTranslation()
  const timeAgo = useTimeAgo()
  const { data, error, retry } = useAsync(admin.dashboard, [])

  if (error) return <ErrorState onRetry={retry} />

  const todo: { icon: LucideIcon; tone: PillTone; title: string; count: number; hint: string; to: string }[] = [
    { icon: IdCard, tone: 'blue', title: t('admin.todoUsers'), count: data?.pendingVerifications ?? 0, hint: t('admin.waiting'), to: '/admin/users' },
    { icon: Tag, tone: 'yellow', title: t('admin.todoListings'), count: data?.pendingListings ?? 0, hint: t('admin.waiting'), to: '/admin/listings' },
    { icon: Flag, tone: 'red', title: t('admin.todoReports'), count: data?.openReports ?? 0, hint: data ? t('admin.newReports', { count: data.newReports }) : t('admin.waiting'), to: '/admin/reports' },
    { icon: Lock, tone: 'green', title: t('admin.todoPayments'), count: data?.pendingPayments ?? 0, hint: t('admin.waiting'), to: '/admin/escrow' },
  ]
  const waiting = <Skeleton className="h-4 w-14" />
  const describe = (a: AdminActivity) => t(`more.activity.${a.action}`, { target: a.details?.code ?? a.details?.name ?? a.targetId, defaultValue: a.action.replaceAll('_', ' ') })

  return (
    <AdminPage title={t('admin.today')}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[18px]">
        {todo.map((item) => (
          <Card key={item.to} className="flex flex-col p-4 lg:p-[22px]">
            <div className="flex items-center justify-between">
              <span className={cx('grid size-[46px] place-items-center rounded-[14px]', toneClass(item.tone))}>
                <item.icon size={21} aria-hidden />
              </span>
              {data ? <span className="text-[32px] leading-none font-extrabold">{formatNumber(item.count)}</span> : <Skeleton className="h-8 w-10" />}
            </div>
            <h2 className="mt-3.5 text-[16px] font-extrabold">{item.title}</h2>
            <p className="mt-1 mb-4 text-[13px] text-[#5f5f5f]">{item.hint}</p>
            <Link to={item.to} aria-label={`${t('common.review')}: ${item.title}`} className={cx(adminButton.black, 'mt-auto')}>
              {t('common.review')}
            </Link>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.7fr_1fr] lg:items-start">
        <Card className="p-5 lg:p-6">
          <h2 className="mb-2 text-[18px] font-extrabold">{t('admin.recent')}</h2>
          {!data && <ActivityLoading />}
          {data && data.recentActivity.length === 0 && <p className="py-3 text-[14px] text-[#5f5f5f]">{t('admin.noActivity')}</p>}
          <dl>
            {data?.recentActivity.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-4 border-t border-[#ececec] py-3 text-[14px] first:border-0">
                <dt className="min-w-0 break-words">{describe(a)}</dt>
                <dd className="text-[13px] whitespace-nowrap text-[#5f5f5f]">{timeAgo(a.createdAt)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-5 lg:p-6">
          <h2 className="mb-2 text-[18px] font-extrabold">{t('admin.platform')}</h2>
          <InfoRows
            rows={[
              { label: t('admin.users'), value: data ? formatNumber(data.users) : waiting },
              { label: t('admin.dvldPlates'), value: data ? formatNumber(data.dvldListings) : waiting },
              { label: t('admin.ownedPlates'), value: data ? formatNumber(data.activeListings - data.dvldListings) : waiting },
            ]}
          />
        </Card>
      </div>
    </AdminPage>
  )
}

/** Shown when nothing is waiting for review */
function EmptyQueue() {
  const { t } = useTranslation()
  return <Card className="p-12 text-center text-[16px] font-bold">{t('admin.allDone')}</Card>
}

function DocPhoto({ url, label }: { url: string | null; label: string }) {
  const { t } = useTranslation()
  const [broken, setBroken] = useState(false)
  return (
    <figure className="text-center">
      {url && !broken ? (
        <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[14px] bg-[#ececec]">
          <img src={url} alt={label} onError={() => setBroken(true)} className="h-[110px] w-full object-cover lg:h-[150px]" />
        </a>
      ) : (
        <div className="grid h-[110px] place-content-center justify-items-center gap-1.5 rounded-[14px] bg-[#ececec] px-1 text-[#666] lg:h-[150px]">
          <IdCard size={36} strokeWidth={1.6} aria-hidden />
          <span className="text-[12px]">{t('more.photoMissing')}</span>
        </div>
      )}
      <figcaption className="mt-2 text-[13px] text-[#5f5f5f]">{label}</figcaption>
    </figure>
  )
}

export function AdminUsers() {
  const { t } = useTranslation()
  const timeAgo = useTimeAgo()
  const { data, error, loading, retry } = useAsync(admin.verifications, [])
  const [done, setDone] = useState<number[]>([])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string>()
  const queue = (data ?? []).filter((r) => !done.includes(r.id))
  // The admin can pick anyone from the list. If nobody is picked, show the oldest request.
  const [selectedId, setSelectedId] = useState<number>()
  const current = queue.find((r) => r.id === selectedId) ?? queue[0]

  const select = (id: number) => {
    setSelectedId(id)
    setNote('') // the note belongs to the previous person
    setActionError(undefined)
    window.scrollTo({ top: 0, behavior: 'smooth' }) // on a phone the list is under the details
  }

  const decide = async (approve: boolean) => {
    if (!approve && !note.trim()) return setActionError(t('admin.reasonNeeded'))
    setBusy(true)
    setActionError(undefined)
    try {
      await admin.reviewVerification(current.id, approve, note.trim())
      setDone([...done, current.id])
      setNote('')
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (error) return <ErrorState onRetry={retry} />

  return (
    <AdminPage title={t('admin.todoUsers')}>
      {loading ? (
        <ReviewLoading page="users" />
      ) : !current ? (
        <EmptyQueue />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2.1fr_1fr] lg:items-start">
          <Card key={current.id} className="animate-rise space-y-[18px] p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar letter={current.fullName.charAt(0)} size={56} />
                <div className="min-w-0">
                  <h2 className="text-[19px] font-extrabold">{current.fullName}</h2>
                  <p dir="ltr" className="text-[13px] break-all text-[#5f5f5f] rtl:text-right">
                    {current.email} {current.phone && `· ${current.phone}`}
                  </p>
                  <p className="text-[13px] text-[#5f5f5f]">{t('admin.registered', { date: new Date(current.registeredAt).toLocaleDateString('en-GB') })}</p>
                </div>
              </div>
              <Pill tone="yellow">{t('admin.awaiting')}</Pill>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:gap-3.5">
              <DocPhoto url={current.idFrontUrl} label={t('admin.front')} />
              <DocPhoto url={current.idBackUrl} label={t('admin.backSide')} />
              <DocPhoto url={current.selfieUrl} label={t('admin.selfie')} />
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} aria-label={t('admin.note')} placeholder={t('admin.note')} className={adminInput} />
            <FormError message={actionError} />
            <div className="grid grid-cols-2 gap-2.5">
              <button className={cx(adminButton.green, 'min-h-[52px]')} disabled={busy} onClick={() => decide(true)}>
                {t('admin.approve')}
              </button>
              <button className={cx(adminButton.red, 'min-h-[52px]')} disabled={busy} onClick={() => decide(false)}>
                {t('admin.reject')}
              </button>
            </div>
          </Card>
          <Card className="space-y-2 p-4">
            <h2 className="mb-3 text-[17px] font-extrabold">
              {t('admin.queue')} ({queue.length})
            </h2>
            {queue.map((r) => (
              <PickButton key={r.id} on={r.id === current.id} disabled={busy} onClick={() => select(r.id)} className="flex items-center gap-3">
                <Avatar letter={r.fullName.charAt(0)} size={44} />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-extrabold">{r.fullName}</span>
                  <span className="block text-[13px] text-[#5f5f5f]">{timeAgo(r.submittedAt)}</span>
                </span>
              </PickButton>
            ))}
          </Card>
        </div>
      )}
    </AdminPage>
  )
}

// The server marks prices that are far below the expected price (may be a fake ad).
// If there is no expected price, we use the comparison with similar plates.
function isRiskyPrice(p: AdminListing) {
  const flags = p.riskFlags ?? []
  if (flags.includes('price_far_below_model') || flags.includes('price_below_estimate')) return true
  return !p.estimatedValue && flags.includes('price_far_below_market')
}

export function AdminListings() {
  const { t } = useTranslation()
  const { data, error, loading, retry } = useAsync(admin.listings, [])
  const [done, setDone] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<string>()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string>()
  const queue = (data ?? []).filter((p) => !done.includes(p.id))
  const plate = queue.find((p) => p.id === selectedId) ?? queue[0]

  const select = (id: string) => {
    setSelectedId(id)
    setReason('') // the reason belongs to the previous plate
    setActionError(undefined)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const decide = async (action: 'approve' | 'reject' | 'suspend') => {
    if (action !== 'approve' && !reason.trim()) return setActionError(t('admin.reasonNeeded'))
    setBusy(true)
    setActionError(undefined)
    try {
      await admin.reviewListing(plate.id, action, reason.trim())
      setDone([...done, plate.id])
      setReason('')
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (error) return <ErrorState onRetry={retry} />
  if (!plate)
    return (
      <AdminPage title={t('admin.approveListings')}>
        {loading ? <ReviewLoading page="listings" /> : <EmptyQueue />}
      </AdminPage>
    )

  const rows = [
    { label: t('auth.seller'), value: plate.sellerName },
    { label: t('admin.identity'), value: <Pill tone={plate.sellerVerified ? 'green' : 'yellow'}>{t(plate.sellerVerified ? 'details.verified' : 'details.unverified')}</Pill> },
    { label: t('details.price'), value: <Price value={plate.price} /> },
    ...(plate.estimatedValue ? [{ label: t('admin.expectedPrice'), value: <Price value={plate.estimatedValue} /> }] : []),
    ...(isRiskyPrice(plate) ? [{ label: t('admin.priceCheck'), value: <Pill tone="red">{t('admin.riskyPrice')}</Pill> }] : []),
    { label: t('details.category'), value: t(`category.${plate.category}`) },
    { label: t('details.governorate'), value: t(`governorate.${plate.governorate}`) },
    { label: t('listing.ownerName'), value: plate.ownerName },
    { label: t('more.nationalId'), value: <span dir="ltr">{plate.ownerNationalId}</span> },
    {
      label: t('admin.owner'),
      value: plate.ownershipDocUrl ? (
        <a href={plate.ownershipDocUrl} target="_blank" rel="noreferrer" className="text-[#765b26] underline hover:text-ink">
          {t('more.viewDoc')}
        </a>
      ) : (
        <span className="text-[#b3261e]">{t('more.noDoc')}</span>
      ),
    },
  ]

  return (
    <AdminPage title={t('admin.approveListings')}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2.1fr_1fr] lg:items-start">
        <div className="space-y-3.5">
          <Card key={plate.id} className="animate-rise grid grid-cols-1 gap-5 p-5 lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:p-6">
            <div className="mx-auto w-full max-w-[340px] lg:pt-3">
              <Plate code={plate.code} />
            </div>
            <InfoRows rows={rows} />
          </Card>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} aria-label={t('more.reasonPh')} placeholder={t('more.reasonPh')} className={adminInput} />
          <FormError message={actionError} />
          <div className="grid grid-cols-2 gap-2.5">
            <button className={cx(adminButton.green, 'min-h-[52px]')} disabled={busy} onClick={() => decide('approve')}>
              {t('admin.publish')}
            </button>
            <button className={cx(adminButton.red, 'min-h-[52px]')} disabled={busy} onClick={() => decide('reject')}>
              {t('admin.rejectListing')}
            </button>
          </div>
          <button className={cx(adminButton.plain, 'w-full')} disabled={busy} onClick={() => decide('suspend')}>
            {t('admin.suspend')}
          </button>
        </div>
        <Card className="space-y-2 p-4">
          <h2 className="mb-3 text-[17px] font-extrabold">
            {t('admin.awaiting')} ({queue.length})
          </h2>
          {queue.map((p) => (
            <PickButton key={p.id} on={p.id === plate.id} disabled={busy} onClick={() => select(p.id)} className="space-y-2">
              <Plate code={p.code} />
              <span className="flex items-center justify-between gap-2">
                <Price value={p.price} className="text-[15px] font-extrabold" />
                <span className="truncate text-[13px] text-[#5f5f5f]">{p.sellerName}</span>
              </span>
              {isRiskyPrice(p) && <Pill tone="red">{t('admin.riskyPrice')}</Pill>}
            </PickButton>
          ))}
        </Card>
      </div>
    </AdminPage>
  )
}

const reportStyle: Record<ReportStatus, { tone: PillTone; label: string }> = {
  new: { tone: 'red', label: 'sNew' },
  review: { tone: 'yellow', label: 'sReview' },
  closed: { tone: 'green', label: 'sClosed' },
}

export function AdminReports() {
  const { t } = useTranslation()
  const timeAgo = useTimeAgo()
  const [tab, setTab] = useState<'all' | 'active' | 'closed'>('all')
  const { data, error, retry } = useAsync(() => admin.reports('all'), [])
  const [changed, setChanged] = useState<Record<number, ReportStatus>>({})
  const [actionError, setActionError] = useState<string>()
  const [banning, setBanning] = useState<Report>() // the report whose user is about to be banned
  const [busy, setBusy] = useState(false)
  const reports = (data ?? []).map((r) => ({ ...r, status: changed[r.id] ?? r.status }))
  const counts = { all: reports.length, active: reports.filter((r) => r.status !== 'closed').length, closed: reports.filter((r) => r.status === 'closed').length }
  const tabLabels = { all: t('admin.tAll'), active: t('admin.tActive'), closed: t('admin.tClosed') }
  const visible = reports.filter((r) => tab === 'all' || (tab === 'closed' ? r.status === 'closed' : r.status !== 'closed'))

  const setStatus = async (id: number, status: ReportStatus, banUserId?: string | null) => {
    setActionError(undefined)
    setBusy(true)
    try {
      if (banUserId) await admin.banUser(banUserId, t(`reportReason.${reports.find((r) => r.id === id)?.reason ?? 'other'}`))
      await admin.updateReport(id, status)
      setChanged((prev) => ({ ...prev, [id]: status }))
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusy(false)
      setBanning(undefined)
    }
  }

  if (error) return <ErrorState onRetry={retry} />

  return (
    <AdminPage
      title={t('admin.reports')}
      right={
        <div className="flex flex-wrap gap-2">
          {(['all', 'active', 'closed'] as const).map((key) => (
            <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)} className={cx('press min-h-[44px] rounded-[12px] border px-4 text-[14px] font-semibold', tab === key ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-gold')}>
              {tabLabels[key]} {data && `(${counts[key]})`}
            </button>
          ))}
        </div>
      }
    >
      <FormError message={actionError} />
      <div className="space-y-3.5">
        {!data ? (
          <ReportsLoading />
        ) : visible.length === 0 ? (
          <EmptyQueue />
        ) : (
          visible.map((r) => {
            const style = reportStyle[r.status]
            return (
              <Card key={r.id} className="flex flex-wrap items-center gap-x-[18px] gap-y-3 px-5 py-[18px]">
                <span className={cx('grid size-[46px] shrink-0 place-items-center rounded-[14px]', toneClass(style.tone))}>
                  <Flag size={21} aria-hidden />
                </span>
                <div className="min-w-0 flex-1 basis-[220px]">
                  <h2 className="text-[16px] font-extrabold">
                    {t(`reportReason.${r.reason}`)}
                    {r.plateCode && (
                      <>
                        :{' '}
                        <Link to={`/plates/${r.plateId}`} dir="ltr" className="text-[#765b26] underline hover:text-ink">
                          {r.plateCode}
                        </Link>
                      </>
                    )}
                  </h2>
                  {r.details && <p className="mt-0.5 text-[14px] break-words">{r.details}</p>}
                  <p className="mt-0.5 text-[13px] text-[#5f5f5f]">
                    {t('admin.reporter', { name: r.reporterName ?? '—' })} · {timeAgo(r.createdAt)}
                  </p>
                </div>
                <Pill tone={style.tone}>{t(`admin.${style.label}`)}</Pill>
                {r.status !== 'closed' && (
                  <div className="flex flex-wrap gap-2">
                    {r.status === 'new' && (
                      <button disabled={busy} onClick={() => setStatus(r.id, 'review')} className={adminButton.black}>
                        {t('admin.investigate')}
                      </button>
                    )}
                    {r.reportedUserId && (
                      <button disabled={busy} onClick={() => setBanning(r)} className={adminButton.red}>
                        {t('admin.ban')}
                      </button>
                    )}
                    <button disabled={busy} onClick={() => setStatus(r.id, 'closed')} className={adminButton.plain}>
                      {t('admin.close')}
                    </button>
                  </div>
                )}
              </Card>
            )
          })
        )}
      </div>
      {banning && (
        <ConfirmDialog
          icon={Ban}
          title={t('admin.banTitle')}
          body={t('admin.banBody', { name: banning.reportedUserName ?? '' })}
          confirmLabel={t('admin.ban')}
          busy={busy}
          onConfirm={() => setStatus(banning.id, 'closed', banning.reportedUserId)}
          onCancel={() => setBanning(undefined)}
        />
      )}
    </AdminPage>
  )
}

// ---------------------------------------------------------------------------
// DVLD plates: numbers DVLD still sells. The DVLD account can't sign in, so admins manage them here.
// ---------------------------------------------------------------------------

/** Turns pasted Excel rows or a CSV file into plates: the plate number, then its price, on each line */
function parsePlateList(text: string) {
  const plates: { code: string; price: number }[] = []
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split(/[,\t;]/).map((c) => c.trim().replace(/^"|"$/g, ''))
    const at = cells.findIndex((c) => /^\d{1,2}-\d{1,5}$/.test(c))
    if (at < 0) continue // blank lines and header rows like "Plate, Price"
    const price = cells
      .slice(at + 1)
      .map((c) => Number(c.replace(/[^\d.]/g, '')))
      .find((n) => n >= 50)
    plates.push({ code: cells[at], price: price ?? Number.NaN })
  }
  return plates
}

type AddResult = { added: number; skipped: { code: string; reason: string }[] }

function AddResultBox({ result }: { result?: AddResult }) {
  const { t } = useTranslation()
  if (!result) return null
  return (
    <div className="animate-rise mt-3 rounded-[12px] bg-offwhite px-3 py-2.5 text-[12px]">
      <p className="font-bold">
        <span className="text-success">{t('dvldAdmin.resultAdded', { count: result.added })}</span>
        {result.skipped.length > 0 && <span className="text-warning"> · {t('dvldAdmin.resultSkipped', { count: result.skipped.length })}</span>}
      </p>
      {result.skipped.length > 0 && (
        <ul className="mt-1.5 max-h-[140px] space-y-0.5 overflow-y-auto text-muted">
          {result.skipped.map((s, i) => (
            <li key={i}>
              <span dir="ltr" className="font-semibold text-ink">{s.code || '—'}</span>: {s.reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function DvldRow({ plate, onChanged }: { plate: DvldPlate; onChanged: () => void }) {
  const { t } = useTranslation()
  const [price, setPrice] = useState(String(plate.price))
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(false) // the confirmation window is open
  const [error, setError] = useState<string>()
  const changed = Number(price) !== plate.price && Number(price) >= 50

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await action()
      onChanged()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
      setRemoving(false)
    }
  }

  return (
    <div className="border-t border-[#ececec] px-[18px] py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="w-[170px] shrink-0">
          <Plate code={plate.code} />
        </div>
        <p className="min-w-[70px] flex-1 text-[13px] text-[#5f5f5f]">{t(`category.${plate.category}`)}</p>
        <div className="flex items-center gap-2">
          <input
            dir="ltr"
            inputMode="numeric"
            aria-label={`${t('dvldAdmin.changePrice')} ${plate.code}`}
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
            className={cx(adminInput, '!h-11 !w-[104px] !px-3 font-bold rtl:text-right')}
          />
          <button disabled={!changed || busy} onClick={() => run(() => admin.updateDvldPrice(plate.id, Number(price)))} className={cx(adminButton.soft, '!px-4')}>
            {t('dvldAdmin.save')}
          </button>
          <button disabled={busy} onClick={() => setRemoving(true)} className={cx(adminButton.plain, '!px-4')}>
            {t('dvldAdmin.remove')}
          </button>
        </div>
      </div>
      {error && <p className="mt-2 text-[13px] text-[#b3261e]">{error}</p>}
      {removing && (
        <ConfirmDialog
          title={t('dvldAdmin.removeTitle', { code: plate.code })}
          body={t('dvldAdmin.removeBody')}
          confirmLabel={t('dvldAdmin.removeYes')}
          busy={busy}
          onConfirm={() => run(() => admin.removeDvldPlate(plate.id))}
          onCancel={() => setRemoving(false)}
        />
      )}
    </div>
  )
}

export function AdminDvld() {
  const { t } = useTranslation()
  // single plate
  const [code, setCode] = useState('')
  const [price, setPrice] = useState('')
  const [oneBusy, setOneBusy] = useState(false)
  const [oneResult, setOneResult] = useState<AddResult>()
  const [oneError, setOneError] = useState<string>()
  // a pasted / uploaded list
  const [text, setText] = useState('')
  const [listBusy, setListBusy] = useState(false)
  const [listResult, setListResult] = useState<AddResult>()
  const [listError, setListError] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)
  // the listed plates
  const [search, setSearch] = useState('')
  const [version, setVersion] = useState(0)
  const [pages, setPages] = useState(1)
  const reload = () => setVersion((v) => v + 1)
  const list = useAsync(async () => {
    const all = await Promise.all(Array.from({ length: pages }, (_, i) => admin.dvldPlates(search, i + 1)))
    return { items: all.flatMap((p) => p.items), total: all[0]?.total ?? 0 }
  }, [search, version, pages])

  const addOne = async (e: FormEvent) => {
    e.preventDefault()
    setOneBusy(true)
    setOneError(undefined)
    try {
      const result = await admin.addDvldPlates([{ code: code.trim(), price: Number(price) }])
      setOneResult(result)
      if (result.added) {
        setCode('')
        setPrice('')
        reload()
      }
    } catch (err) {
      setOneError(errorText(err))
    } finally {
      setOneBusy(false)
    }
  }

  const addList = async () => {
    const plates = parsePlateList(text)
    if (!plates.length) return setListError(t('dvldAdmin.nothingToAdd'))
    setListBusy(true)
    setListError(undefined)
    try {
      const result = await admin.addDvldPlates(plates)
      setListResult(result)
      if (result.added) {
        setText('')
        reload()
      }
    } catch (err) {
      setListError(errorText(err))
    } finally {
      setListBusy(false)
    }
  }

  const readFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) setText(await file.text())
    e.target.value = ''
  }

  return (
    <AdminPage title={t('dvldAdmin.title')}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.9fr_1fr] lg:items-start">
        <Card className="overflow-hidden">
          <div className="space-y-3.5 p-[18px]">
            {list.data ? <h2 className="text-[18px] font-extrabold">{t('dvldAdmin.listTitle', { count: list.data.total })}</h2> : <Skeleton className="h-[27px] w-44" />}
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPages(1)
              }}
              placeholder={t('dvldAdmin.searchPh')}
              aria-label={t('dvldAdmin.searchPh')}
              className={adminInput}
            />
          </div>
          {list.error ? (
            <ErrorState onRetry={list.retry} />
          ) : !list.data ? (
            <DvldRowsLoading />
          ) : list.data.items.length === 0 ? (
            <p className="p-8 text-center text-[#5f5f5f]">{t('dvldAdmin.empty')}</p>
          ) : (
            <>
              {list.data.items.map((p) => (
                <DvldRow key={`${p.id}-${p.price}`} plate={p} onChanged={reload} />
              ))}
              {list.data.items.length < list.data.total && (
                <div className="border-t border-[#ececec] p-4 text-center">
                  <button onClick={() => setPages((n) => n + 1)} className={adminButton.plain}>
                    {t('search.showMore')}
                  </button>
                </div>
              )}
            </>
          )}
        </Card>

        <div className="order-first space-y-4 lg:order-none">
          <Card className="p-5">
            <h2 className="text-[18px] font-extrabold">{t('dvldAdmin.addOne')}</h2>
            <form onSubmit={addOne} className="mt-4 space-y-3.5">
              <Field label={t('dvldAdmin.number')} dir="ltr" placeholder="31-1234" value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d-]/g, ''))} />
              <Field label={t('dvldAdmin.price')} dir="ltr" inputMode="numeric" placeholder="1000" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
              <Button type="submit" disabled={oneBusy || !code || !price}>
                {oneBusy ? t('common.loading') : t('dvldAdmin.add')}
              </Button>
              <FormError message={oneError} />
            </form>
            <AddResultBox result={oneResult} />
          </Card>

          <Card className="p-5">
            <h2 className="text-[18px] font-extrabold">{t('dvldAdmin.addMany')}</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#5f5f5f]">{t('dvldAdmin.manyHint')}</p>
            <textarea
              dir="ltr"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              aria-label={t('dvldAdmin.addMany')}
              placeholder={'31-1234, 1000\n44-25, 120000'}
              className={cx(adminInput, 'mt-3 !h-auto py-3 font-mono !text-[13px]')}
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button onClick={() => fileInput.current?.click()} className={cx(adminButton.plain, '!px-2')}>
                <FileUp size={17} aria-hidden /> {t('dvldAdmin.upload')}
              </button>
              <button onClick={addList} disabled={listBusy || !text.trim()} className={cx(adminButton.soft, '!px-2')}>
                {listBusy ? t('common.loading') : t('dvldAdmin.addList')}
              </button>
            </div>
            <input ref={fileInput} type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={readFile} />
            <div className="mt-2">
              <FormError message={listError} />
            </div>
            <AddResultBox result={listResult} />
          </Card>
        </div>
      </div>
    </AdminPage>
  )
}

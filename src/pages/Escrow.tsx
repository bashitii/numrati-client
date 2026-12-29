// Escrow payments ("Buy safely")
// The buyer pays through Numrati and the money is held. The seller gets it only after the plate
// is transferred at DVLD and an admin checks the new ownership document.
// Phase 1 (capstone): the payment is a simulation, no real money is charged.
import { CircleCheck, Clock, CreditCard, FileUp, Landmark, Loader2, Lock, ShieldCheck, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { adminButton, adminInput, AdminPage, InfoRows, PickButton, Pill } from '../components/AdminLayout'
import { CheckoutLoading, OrderLoading, PaymentsLoading, ReviewLoading } from '../components/Loading'
import { Plate as PlateArt } from '../components/Plate'
import { Badge, Button, Card, Chip, Container, cx, FileDrop, PageHeader, Price, Skeleton } from '../components/ui'
import { errorText, formatNumber, useAsync } from '../lib/hooks'
import { plateLink } from '../lib/plate'
import { admin, getMyPayments, getPayment, getPlate, payWithEscrow, uploadTransferDocument } from '../services/api'
import { useAuth } from '../store/auth'
import type { EscrowPayment, EscrowStatus } from '../types'
import { FormError } from './Auth'
import { ErrorState } from './ErrorPage'

// The buyer pays this fee on top of the price (same number as in the server)
const FEE_PERCENT = 0.5

const statusTone: Record<EscrowStatus, 'yellow' | 'blue' | 'green' | 'red'> = {
  held: 'yellow',
  under_review: 'blue',
  released: 'green',
  refunded: 'red',
}

export function EscrowBadge({ status }: { status: EscrowStatus }) {
  const { t } = useTranslation()
  return <Badge tone={statusTone[status]} className="!py-1.5 !text-[11px]">{t(`escrow.status.${status}`)}</Badge>
}

/** Whole days left before the automatic refund (never below 0) */
const daysLeft = (deadline: string) => Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000))
const shortDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—')

function Row({ label, children, strong }: { label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 py-2 text-[13px]', strong && 'text-[15px] font-bold')}>
      <span className={strong ? '' : 'text-muted'}>{label}</span>
      <span className="font-bold">{children}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /plates/:id/buy  Checkout
// ---------------------------------------------------------------------------
export function BuySafely() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data, loading, error, retry } = useAsync(() => getPlate(id), [id])
  const [method, setMethod] = useState<'card' | 'cliq'>('card')
  const [agree, setAgree] = useState(true)
  const [busy, setBusy] = useState(false)
  const [payError, setPayError] = useState<string>()

  if (!user) return <Navigate to="/login" state={{ from: `/plates/${id}/buy` }} replace />
  if (error) return <ErrorState onRetry={retry} />
  if (loading || !data) return <CheckoutLoading title={t('escrow.checkoutTitle')} />

  const { plate, seller } = data
  const fee = Math.round((plate.price * FEE_PERCENT) / 100)
  const total = plate.price + fee
  const pay = async () => {
    if (!agree) return setPayError(t('escrow.mustAgree'))
    setBusy(true)
    setPayError(undefined)
    try {
      const result = await payWithEscrow(plate.id, method)
      navigate(`/escrow/${result.id}`, { replace: true })
    } catch (err) {
      setPayError(errorText(err))
      setBusy(false)
    }
  }

  const steps = [t('escrow.step1', { price: formatNumber(total) }), t('escrow.step2'), t('escrow.step3')]

  return (
    <main className="pb-10">
      <PageHeader title={t('escrow.checkoutTitle')} back={plateLink(plate)} />
      <Container narrow className="stagger space-y-4 pt-4">
        <Card className="p-5">
          <p className="text-[12px] text-muted">{t('escrow.summary')}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="w-[150px] rounded-[14px] border border-line bg-offwhite p-3">
              <PlateArt code={plate.code} />
            </div>
            <p className="text-[13px] text-muted">{t('escrow.seller')}: <b className="text-ink">{seller.name}</b></p>
          </div>
          <div className="mt-3 border-t border-line pt-2">
            <Row label={t('escrow.agreedPrice')}><Price value={plate.price} /></Row>
            <Row label={t('escrow.fee', { percent: FEE_PERCENT })}>+ <Price value={fee} /></Row>
            <Row label={t('escrow.youPay')} strong><Price value={total} className="text-gold" /></Row>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[12px] text-muted">{t('escrow.method')}</p>
          <div className="mt-3 space-y-2">
            {(['card', 'cliq'] as const).map((m) => (
              <label key={m} className={cx('flex cursor-pointer items-center gap-3 rounded-[14px] border p-3.5 text-[14px] font-semibold', method === m ? 'border-gold bg-gold-tint/40' : 'border-line')}>
                <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} className="size-4 accent-[#c8a45c]" />
                {m === 'card' ? <CreditCard size={18} aria-hidden /> : <Landmark size={18} aria-hidden />}
                {t(`escrow.${m}`)}
              </label>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted">{t('escrow.demoNote')}</p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <ShieldCheck size={18} className="text-success" aria-hidden /> {t('escrow.howTitle')}
          </h2>
          <ol className="mt-3 space-y-2.5">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[13px] leading-relaxed">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success/12 text-[12px] font-bold text-success">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        <label className="flex items-start gap-2.5 px-1 text-[12px] leading-relaxed text-muted">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[#c8a45c]" />
          {t('escrow.terms')}
        </label>
        <FormError message={payError} />
        <Button onClick={pay} disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Lock size={18} aria-hidden />}
          {busy ? t('common.loading') : t('escrow.payButton', { price: formatNumber(total) })}
        </Button>
      </Container>
    </main>
  )
}

// ---------------------------------------------------------------------------
// /escrow/:id  Order status (buyer and seller), with the document upload
// ---------------------------------------------------------------------------
function Timeline({ payment }: { payment: EscrowPayment }) {
  const { t } = useTranslation()
  const order: EscrowStatus[] = ['held', 'under_review', 'released']
  const reached = payment.status === 'refunded' ? -1 : order.indexOf(payment.status)
  const steps = [
    { title: t('escrow.tl.paid'), date: shortDate(payment.paidAt), done: true },
    { title: t('escrow.tl.transfer'), date: '', done: reached >= 1, current: reached === 0 },
    { title: t('escrow.tl.review'), date: shortDate(payment.documentAt), done: reached >= 2, current: reached === 1 },
    { title: t('escrow.tl.released'), date: payment.status === 'released' ? shortDate(payment.closedAt) : '', done: reached >= 2 },
  ]
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className={cx('grid size-6 place-items-center rounded-full border-2', s.done ? 'border-success bg-success text-white' : s.current ? 'border-gold bg-white' : 'border-line bg-white')}>
              {s.done && <CircleCheck size={14} aria-hidden />}
            </span>
            {i < steps.length - 1 && <span className={cx('w-0.5 flex-1 min-h-6', s.done ? 'bg-success' : 'bg-line')} />}
          </div>
          <div className="pb-4">
            <p className={cx('text-[14px]', s.done || s.current ? 'font-bold' : 'text-muted')}>{s.title}</p>
            {s.current && <p className="text-[12px] text-gold">{t('escrow.youAreHere')}</p>}
            {s.date && s.date !== '—' && <p className="text-[11px] text-muted">{s.date}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function EscrowOrder() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { user } = useAuth()
  const [reload, setReload] = useState(0)
  const { data: payment, loading, error, retry } = useAsync(() => getPayment(id), [id, reload])
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploadError, setUploadError] = useState<string>()

  if (error) return <ErrorState onRetry={retry} />
  if (loading || !payment) return <OrderLoading />

  const isSeller = payment.sellerId === user?.id
  const other = isSeller ? payment.buyerName : payment.sellerName

  const send = async () => {
    if (!file) return setUploadError(t('escrow.chooseFile'))
    setBusy(true)
    setUploadError(undefined)
    try {
      await uploadTransferDocument(payment.id, file, note.trim())
      setReload((n) => n + 1)
    } catch (err) {
      setUploadError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  // The buyer sees everything he paid (with the fee), the seller sees the price he gets
  const shownAmount = payment.status !== 'refunded' && (isSeller || payment.status === 'released') ? payment.sellerAmount : payment.amount
  const done = payment.status === 'released' || payment.status === 'refunded'

  return (
    <main className="pb-10">
      <PageHeader title={isSeller ? t('escrow.saleTitle') : t('escrow.orderTitle')} back="/escrow" right={<EscrowBadge status={payment.status} />} />
      <Container narrow className="stagger space-y-4 pt-4">
        {/* Amount + what it means for this person */}
        <Card className="flex items-center gap-4 p-5">
          <span className={cx('grid size-12 shrink-0 place-items-center rounded-[14px]', payment.status === 'refunded' ? 'bg-danger/10 text-danger' : 'bg-success/12 text-success')}>
            {payment.status === 'refunded' ? <Undo2 size={22} aria-hidden /> : payment.status === 'released' ? <CircleCheck size={22} aria-hidden /> : <Lock size={22} aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-muted">{t(`escrow.amountLabel.${payment.status}`)}</p>
            <Price value={shownAmount} className="text-[24px] font-extrabold" />
          </div>
          {payment.status === 'held' && (
            <div className="text-end">
              <p className="text-[11px] text-muted">{t('escrow.deadline')}</p>
              <p className="text-[14px] font-bold text-warning">{t('escrow.daysLeft', { count: daysLeft(payment.deadlineAt) })}</p>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="w-[120px] rounded-[12px] border border-line bg-offwhite p-2">
              <PlateArt code={payment.plateCode} />
            </div>
            <p className="text-[12px] text-muted">{isSeller ? t('escrow.buyer') : t('escrow.seller')}: <b className="text-ink">{other}</b></p>
          </div>
          {payment.status === 'refunded' ? (
            <p className="rounded-[12px] bg-danger/8 p-3 text-[13px] leading-relaxed text-danger">
              {t(isSeller ? 'escrow.refundedSeller' : 'escrow.refundedBuyer')}
              {payment.adminNote && <span className="mt-1 block font-bold break-words">{t('more.reason', { reason: payment.adminNote })}</span>}
            </p>
          ) : (
            <Timeline payment={payment} />
          )}
        </Card>

        {isSeller && payment.status !== 'refunded' && (
          <Card className="p-5">
            <Row label={t('escrow.salePrice')}><Price value={payment.sellerAmount} /></Row>
            <Row label={t('escrow.sellerFee')}>{t('escrow.free')}</Row>
            <Row label={t('escrow.youReceive')} strong><Price value={payment.sellerAmount} className="text-success" /></Row>
          </Card>
        )}

        {!isSeller && payment.status !== 'refunded' && (
          <Card className="p-5">
            <Row label={t('escrow.agreedPrice')}><Price value={payment.sellerAmount} /></Row>
            <Row label={t('escrow.fee', { percent: FEE_PERCENT })}>+ <Price value={payment.fee} /></Row>
            <Row label={t('escrow.youPaid')} strong><Price value={payment.amount} className="text-gold" /></Row>
          </Card>
        )}

        {payment.status === 'held' && (
          <Card className="space-y-3 p-5">
            <h2 className="text-[15px] font-bold">{t('escrow.nextStep')}</h2>
            <p className="text-[13px] leading-relaxed text-muted">{t(isSeller ? 'escrow.nextSeller' : 'escrow.nextBuyer', { code: payment.plateCode })}</p>
            <FileDrop title={t('escrow.uploadTitle')} hint={t('escrow.uploadHint')} icon={FileUp} button={t('common.upload')} accept="image/*,application/pdf" onFile={setFile} />
            <label className="block text-[12px] font-semibold text-muted">
              {t('escrow.noteLabel')}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} className="mt-1 w-full resize-none rounded-[12px] border border-line bg-white p-3 text-[14px] font-normal text-ink outline-none transition focus:border-gold focus:shadow-[0_0_0_4px_rgb(200_169_107/0.15)]" />
            </label>
            <FormError message={uploadError} />
            <Button onClick={send} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <FileUp size={18} aria-hidden />}
              {busy ? t('common.loading') : t('escrow.submit')}
            </Button>
          </Card>
        )}

        {payment.status === 'under_review' && (
          <Card className="flex gap-3 p-5">
            <Clock size={22} className="shrink-0 text-sky-700" aria-hidden />
            <p className="text-[13px] leading-relaxed">{t('escrow.reviewing', { code: payment.plateCode })}</p>
          </Card>
        )}

        {done && (
          <Button variant="secondary" to="/home">
            {t('states.backHome')}
          </Button>
        )}
      </Container>
    </main>
  )
}

// ---------------------------------------------------------------------------
// /escrow  My payments (as buyer) and my sales (as seller)
// ---------------------------------------------------------------------------
export function MyPayments() {
  const { t } = useTranslation()
  const [as, setAs] = useState<'buyer' | 'seller'>('buyer')
  const { data, loading, error, retry } = useAsync(() => getMyPayments(as), [as])

  return (
    <main className="pb-10">
      <PageHeader title={t('escrow.myPayments')} back="/profile" />
      <Container narrow className="pt-4">
        <div className="mb-4 flex gap-2">
          <Chip active={as === 'buyer'} onClick={() => setAs('buyer')}>{t('escrow.asBuyer')}</Chip>
          <Chip active={as === 'seller'} onClick={() => setAs('seller')}>{t('escrow.asSeller')}</Chip>
        </div>
        {error ? (
          <ErrorState onRetry={retry} />
        ) : loading ? (
          <PaymentsLoading />
        ) : !data?.length ? (
          <Card className="p-10 text-center text-[14px] text-muted">{t('escrow.empty')}</Card>
        ) : (
          <div className="stagger space-y-2.5">
            {data.map((p) => (
              <Link key={p.id} to={`/escrow/${p.id}`} className="flex items-center gap-3 rounded-[16px] bg-white p-3.5 shadow-l1 transition hover:shadow-l2">
                <div className="w-[96px] shrink-0 rounded-[10px] border border-line bg-offwhite p-1.5">
                  <PlateArt code={p.plateCode} />
                </div>
                <div className="min-w-0 flex-1">
                  <Price value={as === 'buyer' ? p.amount : p.sellerAmount} className="text-[15px] font-bold" />
                  <p className="truncate text-[12px] text-muted">{as === 'buyer' ? p.sellerName : p.buyerName} · {shortDate(p.paidAt)}</p>
                </div>
                <EscrowBadge status={p.status} />
              </Link>
            ))}
          </div>
        )}
      </Container>
    </main>
  )
}

// ---------------------------------------------------------------------------
// /admin/escrow  Check documents, release or refund
// ---------------------------------------------------------------------------
/** Small picture of the new ownership document. A PDF can't be shown as a picture, so it gets an icon. */
function AdminDocument({ url }: { url: string }) {
  const { t } = useTranslation()
  const [broken, setBroken] = useState(false)
  return (
    <a href={url} target="_blank" rel="noreferrer" className="grid h-[150px] place-items-center overflow-hidden rounded-[14px] bg-[#ececec] text-[#666]">
      {broken ? <FileUp size={40} strokeWidth={1.6} aria-label={t('escrow.uploadTitle')} /> : <img src={url} alt={t('escrow.uploadTitle')} className="h-[150px] w-full object-cover" onError={() => setBroken(true)} />}
    </a>
  )
}

export function AdminEscrow() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<'open' | 'released' | 'refunded' | 'all'>('open')
  const [reload, setReload] = useState(0)
  const { data, loading, error, retry } = useAsync(() => admin.escrow(filter), [filter, reload])
  const [selectedId, setSelectedId] = useState<string>()
  const [checks, setChecks] = useState([false, false, false])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string>()

  if (error) return <ErrorState onRetry={retry} />
  const items = data?.items ?? []
  const selected = items.find((p) => p.id === selectedId) ?? items.find((p) => p.status === 'under_review') ?? items[0]

  const pick = (id: string) => {
    setSelectedId(id)
    setChecks([false, false, false])
    setNote('')
    setActionError(undefined)
  }

  const decide = async (decision: 'release' | 'refund') => {
    if (!selected) return
    if (decision === 'release' && checks.includes(false)) return setActionError(t('escrowAdmin.checkAll'))
    if (decision === 'refund' && !note.trim()) return setActionError(t('admin.reasonNeeded'))
    setBusy(true)
    setActionError(undefined)
    try {
      await admin.decideEscrow(selected.id, decision, note.trim())
      setSelectedId(undefined)
      setChecks([false, false, false])
      setNote('')
      setReload((n) => n + 1)
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const open = selected?.status === 'under_review' || selected?.status === 'held'
  const totals = data?.totals
  const stats = [
    { label: t('escrowAdmin.held'), value: `${formatNumber(totals?.heldAmount ?? 0)} JD` },
    { label: t('escrowAdmin.toReview'), value: formatNumber(totals?.toReview ?? 0) },
    { label: t('escrowAdmin.released'), value: formatNumber(totals?.releasedThisMonth ?? 0) },
    { label: t('escrowAdmin.refunded'), value: formatNumber(totals?.refundedThisMonth ?? 0) },
  ]
  const checkLabels = [t('escrowAdmin.check1', { code: selected?.plateCode ?? '' }), t('escrowAdmin.check2'), t('escrowAdmin.check3')]

  return (
    <AdminPage title={t('admin.nav.payments')}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="px-5 py-[18px]">
            {data ? <p dir="ltr" className="text-[22px] font-extrabold lg:text-[26px] rtl:text-right">{s.value}</p> : <Skeleton className="my-1 h-[25px] w-1/2 lg:h-[31px]" />}
            <p className="text-[13px] text-[#5f5f5f]">{s.label}</p>
          </Card>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto py-1">
        {(['open', 'released', 'refunded', 'all'] as const).map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f)
              setSelectedId(undefined)
            }}
            className={cx('press min-h-[44px] shrink-0 rounded-[12px] border px-4 text-[14px] font-semibold', filter === f ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-gold')}
          >
            {t(`escrowAdmin.filter.${f}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <ReviewLoading page="payments" />
      ) : !selected ? (
        <Card className="p-12 text-center text-[16px] font-bold">{t('escrowAdmin.empty')}</Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2.1fr_1fr] lg:items-start">
          <Card key={selected.id} className="animate-rise space-y-[18px] p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-[200px]">
                  <PlateArt code={selected.plateCode} />
                </div>
                <Price value={selected.amount} className="text-[22px] font-extrabold" />
              </div>
              <Pill tone={statusTone[selected.status]}>{t(`escrow.status.${selected.status}`)}</Pill>
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div>
                {selected.documentUrl ? (
                  <>
                    <AdminDocument key={selected.documentUrl} url={selected.documentUrl} />
                    <a href={selected.documentUrl} target="_blank" rel="noreferrer" className={cx(adminButton.plain, 'mt-2.5 w-full')}>
                      {t('escrowAdmin.openDoc')}
                    </a>
                  </>
                ) : (
                  <p className="grid h-[150px] place-items-center rounded-[14px] bg-[#ececec] p-4 text-center text-[14px] text-[#5f5f5f]">{t('escrowAdmin.noDoc')}</p>
                )}
                {selected.documentNote && <p className="mt-2.5 rounded-[12px] bg-offwhite p-3 text-[14px] break-words">“{selected.documentNote}”</p>}
              </div>
              <InfoRows
                rows={[
                  { label: t('escrow.buyer'), value: selected.buyerName },
                  { label: t('escrow.seller'), value: selected.sellerName },
                  { label: t('escrowAdmin.buyerPaid'), value: <Price value={selected.amount} /> },
                  { label: t('escrowAdmin.releaseAmount'), value: <Price value={selected.sellerAmount} /> },
                  { label: t('escrow.fee', { percent: FEE_PERCENT }), value: <Price value={selected.fee} /> },
                  ...(open ? [{ label: t('escrow.deadline'), value: shortDate(selected.deadlineAt) }] : []),
                ]}
              />
            </div>
            {selected.status === 'under_review' && (
              <fieldset>
                <legend className="text-[16px] font-extrabold">{t('escrowAdmin.checkTitle')}</legend>
                {checkLabels.map((label, i) => (
                  <label key={i} className="flex min-h-[44px] items-center gap-3 text-[14px] font-semibold">
                    <input type="checkbox" checked={checks[i]} onChange={(e) => setChecks(checks.map((c, j) => (j === i ? e.target.checked : c)))} className="size-5 shrink-0 accent-[#17683a]" />
                    {label}
                  </label>
                ))}
              </fieldset>
            )}
            {open ? (
              <>
                <input value={note} onChange={(e) => setNote(e.target.value)} aria-label={t('escrowAdmin.notePlaceholder')} placeholder={t('escrowAdmin.notePlaceholder')} maxLength={500} className={adminInput} />
                <FormError message={actionError} />
                <div className="flex gap-2.5">
                  {selected.status === 'under_review' && (
                    <button className={cx(adminButton.green, 'min-h-[52px] flex-1')} onClick={() => decide('release')} disabled={busy}>
                      {t('escrowAdmin.release')}
                    </button>
                  )}
                  <button className={cx(adminButton.red, 'min-h-[52px] flex-1')} onClick={() => decide('refund')} disabled={busy}>
                    {t('escrowAdmin.refund')}
                  </button>
                </div>
              </>
            ) : (
              selected.adminNote && <p className="text-[14px] text-[#5f5f5f]">{selected.adminNote}</p>
            )}
          </Card>
          <Card className="space-y-2 p-4">
            <h2 className="mb-3 text-[17px] font-extrabold">
              {t('escrowAdmin.orders')} ({items.length})
            </h2>
            {items.map((p) => (
              <PickButton key={p.id} on={p.id === selected.id} disabled={busy} onClick={() => pick(p.id)} className="space-y-2">
                <PlateArt code={p.plateCode} />
                <span className="flex items-center justify-between gap-2">
                  <Price value={p.amount} className="text-[15px] font-extrabold" />
                  <Pill tone={statusTone[p.status]}>{t(`escrow.status.${p.status}`)}</Pill>
                </span>
              </PickButton>
            ))}
          </Card>
        </div>
      )}
    </AdminPage>
  )
}

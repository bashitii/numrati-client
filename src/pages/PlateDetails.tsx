import { ArrowLeft, CalendarClock, CircleCheckBig, Home, Landmark, Loader2, Lock, MessageCircle, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams, Navigate } from 'react-router-dom'
import { HeartButton } from '../components/PlateCards'
import { Plate as PlateArt } from '../components/Plate'
import { Avatar, Button, Card, Container, Price, SkeletonCards } from '../components/ui'
import { errorText, formatNumber, useAsync } from '../lib/hooks'
import { plateLink } from '../lib/plate'
import { getPlate, getPlateReservation, requestPurchase, startConversation } from '../services/api'
import { useAuth } from '../store/auth'
import type { Plate } from '../types'
import { FormError } from './Auth'
import { ErrorState } from './ErrorPage'

/** DVLD plates have no seller: this explains how to buy the number directly at DVLD */
function DvldBuyBox({ plate }: { plate: Plate }) {
  const { t } = useTranslation()
  const steps = [t('ownership.step1'), t('ownership.step2', { code: plate.code, price: formatNumber(plate.price) }), t('ownership.step3')]
  return (
    <div id="dvld-buy" className="scroll-mt-24">
    <Card className="border border-sky-500/25 p-5">
      <h2 className="flex items-center gap-2 text-[16px] font-bold">
        <span className="grid size-9 place-items-center rounded-[12px] bg-sky-500/12 text-sky-700">
          <Landmark size={18} aria-hidden />
        </span>
        {t('ownership.howTitle')}
      </h2>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-[13px] leading-relaxed">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sky-500/12 text-[12px] font-bold text-sky-700">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-[12px] bg-offwhite px-3 py-2.5 text-[11px] text-muted">{t('ownership.note')}</p>
    </Card>
    </div>
  )
}

const PlateSkeleton = () => (
  <Container className="pt-8">
    <SkeletonCards count={2} />
  </Container>
)

/** Waits until we know who is signed in, so the plate is fetched once (with "saved" / "your listing" info) */
export function PlateDetails() {
  const { loading } = useAuth()
  return loading ? <PlateSkeleton /> : <PlateDetailsContent />
}

function PlateDetailsContent() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [sending, setSending] = useState(false)
  const [actionError, setActionError] = useState<string>()
  const { data, loading, error, retry } = useAsync(() => getPlate(id), [id, user?.id])
  // Is someone already paying for this plate through Numrati? (only checked for signed-in users)
  const { data: reservation } = useAsync(async () => (user && data ? getPlateReservation(data.plate.id) : null), [data?.plate.id, user?.id])

  // Links from chats and notifications use the id: show the plate number in the address bar instead
  useEffect(() => {
    if (data) window.history.replaceState(window.history.state, '', plateLink(data.plate))
  }, [data])

  if (error) return <ErrorState onRetry={retry} />
  if (loading) return <PlateSkeleton />
  if (!data)
    return (
      <div className="px-5 py-24 text-center">
        <p className="text-[16px] font-bold">{t('details.notFound')}</p>
        <Button to="/search" className="mx-auto mt-5 max-w-[240px]">
          {t('search.browseAll')}
        </Button>
      </div>
    )

  const { plate, seller, isOwner } = data
  const dvld = plate.ownership === 'dvld'
  const isAdmin = user?.role === 'admin' // admins only look: no buying, saving or messages
  const here = plateLink(plate)
  const facts = [
    { label: t('details.category'), value: t(`category.${plate.category}`) },
    { label: t('ownership.type'), value: t(`ownership.${plate.ownership}`) },
    { label: t('details.governorate'), value: t(`governorate.${plate.governorate}`) },
  ]

  // Guests sign in first and come back to this plate
  const needUser = () => {
    if (user) return false
    navigate('/login', { state: { from: here } })
    return true
  }

  const purchase = async () => {
    if (needUser()) return
    if (user!.verificationStatus !== 'verified') return setActionError(t('more.needVerify'))
    setSending(true)
    setActionError(undefined)
    try {
      const result = await requestPurchase(plate.id)
      navigate('/success', { state: { code: plate.code, price: result.offeredPrice, conversationId: result.conversationId } })
    } catch (err) {
      setActionError(errorText(err))
      setSending(false)
    }
  }

  const message = async () => {
    if (needUser()) return
    try {
      const { conversationId } = await startConversation(plate.id)
      navigate(`/chats/${conversationId}`)
    } catch (err) {
      setActionError(errorText(err))
    }
  }

  const unavailable = plate.status !== 'active'

  // "Buy safely": pay through Numrati, the money is held until the plate is transferred at DVLD
  const buySafely = () => {
    if (needUser()) return
    if (reservation?.mine && reservation.escrowId) return navigate(`/escrow/${reservation.escrowId}`)
    if (user!.verificationStatus !== 'verified') return setActionError(t('more.needVerify'))
    navigate(`${here}/buy`)
  }
  const reservedByOther = Boolean(reservation?.reserved && !reservation.mine)
  const outline = '!w-auto flex-1 basis-[200px] !border-white !bg-transparent'
  const heart = <HeartButton id={plate.id} size={22} className="!size-[54px] shrink-0 !rounded-[14px] border-[1.5px] border-white !text-white hover:!bg-white/10" />

  const actions = dvld ? (
    // No seller to message or send a request to: the plate is bought at DVLD
    <>
      <Button className="!w-auto flex-1 basis-[200px]" onClick={() => document.getElementById('dvld-buy')?.scrollIntoView({ behavior: 'smooth' })}>
        <Landmark size={18} aria-hidden /> {t('ownership.howShort')}
      </Button>
      {heart}
    </>
  ) : isOwner ? (
    <Button variant="ghostDark" to="/seller" className={outline}>
      {t('more.yourListing')} · {t(`listingStatus.${plate.status}`)}
    </Button>
  ) : unavailable ? (
    <>
      <span className="grid min-h-[54px] flex-1 basis-[200px] place-items-center rounded-[14px] bg-white/12 px-4 text-[15px] font-bold text-white/80">{t(`listingStatus.${plate.status}`)}</span>
      {heart}
    </>
  ) : (
    <>
      <Button className="!w-auto flex-1 basis-[200px]" onClick={buySafely} disabled={reservedByOther}>
        <Lock size={18} aria-hidden />
        {reservedByOther ? t('escrow.reserved') : reservation?.mine ? t('escrow.viewOrder') : t('escrow.buySafely')}
      </Button>
      <div className="flex flex-1 basis-[260px] gap-2.5">
        <Button variant="ghostDark" onClick={purchase} disabled={sending || Boolean(data.pendingRequestId)} className="!w-auto flex-1 !border-white !bg-transparent disabled:!border-white/30 disabled:!text-white/60">
          {sending && <Loader2 size={18} className="animate-spin" aria-hidden />}
          {data.pendingRequestId ? t('more.requestSent') : sending ? t('common.loading') : t('details.request')}
        </Button>
        {heart}
      </div>
    </>
  )

  return (
    <main className="pb-10">
      <section className="dark-top bg-night text-white">
        <Container className="flex flex-col items-center gap-6 pt-3.5 pb-12">
          <Link to={isAdmin ? '/admin/reports' : '/search'} className="inline-flex min-h-[44px] items-center gap-2 self-start text-[14px] font-bold hover:text-gold">
            <ArrowLeft size={18} className="rtl:-scale-x-100" aria-hidden /> {t(isAdmin ? 'admin.reports' : 'details.backToPlates')}
          </Link>
          <h1 className="sr-only">
            {t('details.title')} {plate.code}
          </h1>
          <div className="animate-rise w-full max-w-[640px] rounded-[20px] bg-gold p-1.5 lg:rounded-[28px] lg:p-[9px]">
            <PlateArt code={plate.code} />
          </div>
          <div className="text-center">
            {dvld && <p className="text-[14px] text-[#cfcfcf]">{t('ownership.officialPrice')}</p>}
            <Price value={plate.price} className="text-[38px] leading-tight font-extrabold lg:text-[48px]" />
            <p className="mt-1 flex flex-wrap justify-center gap-x-4 text-[14px] text-[#cfcfcf]">
              {/* For DVLD plates the price already is the official value */}
              {plate.marketValue && !dvld && (
                <span>
                  {t('details.market')}: <span dir="ltr">~{formatNumber(plate.marketValue)} JD</span>
                </span>
              )}
              <span>
                {formatNumber(plate.views)} {t('details.views')}
              </span>
            </p>
          </div>
          {!isAdmin && <div className="flex w-full max-w-[640px] flex-wrap gap-2.5">{actions}</div>}
          {actionError && (
            <div className="w-full max-w-[640px] space-y-2 rounded-[16px] bg-white p-3 text-ink">
              <FormError message={actionError} />
              {actionError === t('more.needVerify') && (
                <Button variant="secondary" to="/verify-id" className="!min-h-11 !text-[13px]">
                  <ShieldCheck size={16} aria-hidden /> {t('more.verifyNow')}
                </Button>
              )}
            </div>
          )}
          {!isAdmin && !dvld && !isOwner && !unavailable && <p className="text-center text-[14px] text-[#cfcfcf]">{t('details.moneyHeld')}</p>}
        </Container>
      </section>

      <Container className="space-y-7 pt-7">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-center">
          <Card className="flex items-center gap-3.5 px-[18px] py-4">
            {dvld ? (
              <span className="grid size-[50px] shrink-0 place-items-center rounded-full bg-sky-500/10 text-sky-700">
                <Landmark size={24} aria-hidden />
              </span>
            ) : (
              <Avatar letter={seller.name.charAt(0)} size={50} />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-extrabold">{seller.name}</p>
              {dvld ? (
                <p className="text-[13px] text-[#5f5f5f]">{t('ownership.dvldSeller')}</p>
              ) : (
                <p className="text-[13px] text-[#5f5f5f]">
                  {seller.verified && <span className="font-semibold text-[#1b7a3d]">{t('common.verifiedSeller')} · </span>}
                  {t('details.sales', { count: seller.sales })}
                </p>
              )}
            </div>
            {!isAdmin && !dvld && !isOwner && (!unavailable || data.conversationId) && (
              <button
                onClick={() => (data.conversationId ? navigate(`/chats/${data.conversationId}`) : message())}
                className="press min-h-[44px] shrink-0 rounded-[12px] bg-gold-tint px-5 text-[14px] font-bold text-[#765b26] hover:bg-gold hover:text-ink"
              >
                {t('details.message')}
              </button>
            )}
          </Card>
          <dl className="grid grid-cols-3 gap-3">
            {facts.map((fact) => (
              <div key={fact.label} className="rounded-[16px] bg-white px-3.5 py-4 lg:px-[18px]">
                <dt className="text-[13px] text-[#666666]">{fact.label}</dt>
                <dd className="mt-1 text-[15px] font-extrabold lg:text-[17px]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {dvld && <DvldBuyBox plate={plate} />}

        {data.similar.length > 0 && (
          <section>
            <h2 className="mb-3.5 text-[21px] font-extrabold">{t('estimate.similar')}</h2>
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
              {data.similar.map((p) => (
                <Link key={p.id} to={plateLink(p)} className="lift flex flex-col gap-3 rounded-[18px] border border-transparent bg-white p-3.5 shadow-l2 hover:border-gold/40">
                  <PlateArt code={p.code} />
                  <Price value={p.price} className="self-start text-[18px] font-extrabold" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  )
}

export function Success() {
  const { t } = useTranslation()
  const { state } = useLocation() as { state: (Pick<Plate, 'code' | 'price'> & { listing?: boolean; conversationId?: string }) | null }
  if (!state) return <Navigate to="/home" replace />

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-night px-5 py-10 text-center">
      <div className="relative">
        {[340, 280, 200].map((size) => (
          <span
            key={size}
            style={{ width: size, height: size, top: 60 - size / 2, insetInlineStart: 60 - size / 2 }}
            className="animate-pulse-ring absolute rounded-full border border-success/20"
          />
        ))}
        <div className="animate-pop relative grid size-[120px] place-items-center rounded-full border-2 border-success bg-success/10 text-success [animation-duration:0.7s]">
          <CircleCheckBig size={60} strokeWidth={1.8} aria-hidden />
        </div>
      </div>
      <h1 className="relative mt-8 text-[28px] font-extrabold text-white">{t('states.successTitle')}</h1>
      <p className="relative mt-4 max-w-[290px] text-[13px] leading-relaxed text-white/60">{state.listing ? t('listing.publishedBody') : t('states.successBody')}</p>
      <div className="relative mt-8 w-full max-w-[310px] rounded-[20px] border border-success/25 bg-white/5 p-5 text-start">
        <div className="flex justify-between">
          <div>
            <p className="text-[11px] text-muted">{t('states.plate')}</p>
            <p dir="ltr" className="mt-1 text-[22px] font-extrabold text-gold rtl:text-end">
              {state.code.replace('-', ' - ')}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">{state.listing ? t('listing.price') : t('states.negotiated')}</p>
            <Price value={state.price} className="mt-1 text-[20px] font-extrabold text-success" />
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
          <CalendarClock size={14} aria-hidden /> {t(state.listing ? 'listing.awaitingAdmin' : 'states.awaiting')}
        </p>
      </div>
      <div className="relative mt-6 w-full max-w-[350px] space-y-3">
        <Button variant="success" to="/home">
          <Home size={18} aria-hidden /> {t('states.backHome')}
        </Button>
        {state.listing ? (
          <Button variant="ghostDark" to="/seller" className="!border-white/20">
            {t('profile.myListings')}
          </Button>
        ) : (
          state.conversationId && (
            <Button variant="ghostDark" to={`/chats/${state.conversationId}`} className="!border-white/20">
              <MessageCircle size={18} aria-hidden /> {t('states.openChat')}
            </Button>
          )
        )}
      </div>
    </main>
  )
}

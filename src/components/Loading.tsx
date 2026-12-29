// What the user sees while a page is loading.
// Every shape here has the same layout as the real content, so the page doesn't jump when the data arrives.
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Container, cx, PageHeader, Skeleton } from './ui'

const list = (count: number) => Array.from({ length: count }, (_, i) => i)

/** Tells screen readers that this part is loading */
function LoadingArea({ className, children }: { className?: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div role="status" aria-label={t('common.loading')} className={className}>
      {children}
    </div>
  )
}

/** An empty Jordanian plate */
function PlateLoading() {
  return (
    <div className="plate" aria-hidden>
      <div className="plate-face gap-[6cqw]">
        <Skeleton className="h-[9cqw] w-[15cqw]" />
        <Skeleton className="h-[13cqw] flex-1" />
      </div>
    </div>
  )
}

// ---------- Plates ----------

/** Home page: the big dark card */
export function FeaturedLoading() {
  return (
    <LoadingArea className="flex items-stretch gap-3 rounded-[22px] border border-gold/50 bg-[radial-gradient(120%_140%_at_100%_0%,#3a2c10_0%,#1a1408_55%,#0f0c05_100%)] p-3.5 shadow-l4 lg:gap-8 lg:p-6">
      <div className="grid flex-[1.1] place-items-center rounded-[16px] bg-white p-[5%]">
        <div className="w-full max-w-[420px]">
          <PlateLoading />
        </div>
      </div>
      <div className="flex flex-1 flex-col items-start justify-center gap-2">
        <Skeleton dark className="h-7 w-20" />
        <Skeleton dark className="h-7 w-4/5 max-w-[220px] lg:h-11" />
        <Skeleton dark className="h-3 w-1/2 max-w-[120px]" />
        <Skeleton dark className="h-3 w-2/5 max-w-[100px]" />
      </div>
    </LoadingArea>
  )
}

/** The plate cards on the home, search and favorites pages */
export function PlateGridLoading({ count, page, className }: { count: number; page: 'home' | 'search' | 'favorites'; className: string }) {
  return (
    <LoadingArea className={cx('grid grid-cols-2 gap-3.5', className)}>
      {list(count).map((i) => (
        <Card key={i} className="border border-transparent p-3.5">
          <PlateLoading />
          <div className="mt-2.5 flex gap-1.5">
            <Skeleton className="h-6 w-2/5" />
            <Skeleton className="h-6 w-1/3" />
          </div>
          <div className="mt-1.5 flex h-9 items-center justify-between">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="size-6 !rounded-full" />
          </div>
          {page === 'home' && <Skeleton className="mt-2 h-3 w-full" />}
          {page === 'search' && <Skeleton className="h-[42px] !rounded-[12px]" />}
          {page === 'favorites' && (
            <>
              <Skeleton className="mt-1 mb-3 h-6 w-2/3" />
              <Skeleton className="h-11 !rounded-[12px]" />
            </>
          )}
        </Card>
      ))}
    </LoadingArea>
  )
}

/** Home page: the small rows under "Recently added" */
export function RecentLoading() {
  return (
    <LoadingArea className="grid gap-3 lg:grid-cols-2 lg:gap-x-5">
      {list(4).map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-[16px] border border-transparent bg-white p-3 shadow-l1">
          <div className="w-[116px] shrink-0 lg:w-[156px]">
            <PlateLoading />
          </div>
          <div className="flex-1 space-y-2">
            <Skeleton className="h-2.5 w-1/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </LoadingArea>
  )
}

/** Plate details: the dark top with the gold frame, then the seller and the facts */
export function PlateDetailsLoading() {
  return (
    <LoadingArea className="pb-10">
      <div className="dark-top bg-night">
        <Container className="flex flex-col items-center gap-6 pt-3.5 pb-12">
          <div className="flex h-11 items-center self-start">
            <Skeleton dark className="h-4 w-32" />
          </div>
          <div className="w-full max-w-[640px] rounded-[20px] bg-gold p-1.5 lg:rounded-[28px] lg:p-[9px]">
            <PlateLoading />
          </div>
          <div className="flex flex-col items-center gap-3">
            <Skeleton dark className="h-10 w-48 lg:h-12" />
            <Skeleton dark className="h-3.5 w-36" />
          </div>
          <div className="flex w-full max-w-[640px] flex-wrap gap-2.5">
            <Skeleton dark className="h-[54px] flex-1 basis-[200px] !rounded-[14px]" />
            <Skeleton dark className="h-[54px] flex-1 basis-[260px] !rounded-[14px]" />
          </div>
        </Container>
      </div>
      <Container className="pt-7">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-center">
          <Card className="flex items-center gap-3.5 px-[18px] py-4">
            <Skeleton className="size-[50px] shrink-0 !rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </Card>
          <div className="grid grid-cols-3 gap-3">
            {list(3).map((i) => (
              <div key={i} className="space-y-2.5 rounded-[16px] bg-white px-3.5 py-4 lg:px-[18px]">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </Container>
    </LoadingArea>
  )
}

/** Similar plates, after a price estimate */
export function SimilarLoading() {
  return (
    <LoadingArea className="grid gap-3 lg:grid-cols-2">
      {list(4).map((i) => (
        <Card key={i} className="flex items-center gap-3.5 p-3.5">
          <Skeleton className="h-[84px] w-[100px] shrink-0 !rounded-[16px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-2.5 w-1/3" />
          </div>
          <Skeleton className="h-9 w-16" />
        </Card>
      ))}
    </LoadingArea>
  )
}

// ---------- Messages and notifications ----------

/** Rows with a picture and text: the notifications page and the chats page */
export function RowsLoading({ round }: { round?: boolean }) {
  return (
    <LoadingArea className={cx('space-y-2', !round && 'lg:space-y-3')}>
      {list(5).map((i) => (
        <div key={i} className={cx('flex gap-3.5 bg-white lg:rounded-[16px]', round ? 'items-center px-4 py-3' : 'items-start px-5 py-5')}>
          <Skeleton className={cx('shrink-0', round ? 'size-12 !rounded-full' : 'size-11 !rounded-[14px]')} />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            {round && <Skeleton className="h-5 w-20" />}
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="h-2.5 w-10" />
        </div>
      ))}
    </LoadingArea>
  )
}

/** The list of people beside an open chat (big screens) */
export function ChatListLoading() {
  return (
    <LoadingArea>
      {list(5).map((i) => (
        <div key={i} className="flex items-center gap-3 p-2.5">
          <Skeleton className="size-[42px] shrink-0 !rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </LoadingArea>
  )
}

/** Message bubbles inside a chat */
export function MessagesLoading() {
  return (
    <LoadingArea className="space-y-4">
      <Skeleton className="h-10 w-1/2 !rounded-[20px]" />
      <Skeleton className="ms-auto h-10 w-2/5 !rounded-[20px]" />
      <Skeleton className="h-14 w-3/5 !rounded-[20px]" />
      <Skeleton className="ms-auto h-10 w-1/3 !rounded-[20px]" />
    </LoadingArea>
  )
}

// ---------- Seller ----------

/** My listings (seller page), and the smaller rows on the analytics page */
export function ListingsLoading({ small }: { small?: boolean }) {
  return (
    <LoadingArea className={small ? 'space-y-2.5' : 'grid gap-3 lg:grid-cols-2'}>
      {list(small ? 3 : 4).map((i) => (
        <Card key={i} className={cx('flex items-center', small ? 'gap-3.5 p-3' : 'gap-3 p-3.5')}>
          <Skeleton className={cx('shrink-0 !rounded-[16px]', small ? 'h-[50px] w-[76px]' : 'h-[56px] w-[84px]')} />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-2.5 w-1/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          {small ? (
            <Skeleton className="h-2 w-[34%]" />
          ) : (
            <div className="space-y-1.5">
              {list(3).map((n) => (
                <Skeleton key={n} className="h-8 w-20" />
              ))}
            </div>
          )}
        </Card>
      ))}
    </LoadingArea>
  )
}

/** The bars of the views chart */
export function ChartLoading() {
  return (
    <>
      {[45, 70, 55, 85, 60, 95, 75].map((height, i) => (
        <div key={i} className="flex h-full flex-1 flex-col justify-end">
          <div style={{ height: `${height}%` }}>
            <Skeleton className="h-full" />
          </div>
        </div>
      ))}
    </>
  )
}

// ---------- Buy safely ----------

const PriceRowsLoading = () => (
  <>
    {list(3).map((i) => (
      <div key={i} className="flex justify-between py-2.5">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3.5 w-1/5" />
      </div>
    ))}
  </>
)

/** Buy safely: the payment page */
export function CheckoutLoading({ title }: { title: string }) {
  return (
    <LoadingArea className="pb-10">
      <PageHeader title={title} />
      <Container narrow className="space-y-4 pt-4">
        <Card className="p-5">
          <Skeleton className="h-3 w-1/4" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="w-[150px] rounded-[14px] border border-line bg-offwhite p-3">
              <PlateLoading />
            </div>
            <Skeleton className="h-3.5 w-1/3" />
          </div>
          <div className="mt-3 border-t border-line pt-2">
            <PriceRowsLoading />
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <Skeleton className="mb-3 h-3 w-1/4" />
          <Skeleton className="h-[50px] !rounded-[14px]" />
          <Skeleton className="h-[50px] !rounded-[14px]" />
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-1/2" />
          {list(3).map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-6 shrink-0 !rounded-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          ))}
        </Card>
      </Container>
    </LoadingArea>
  )
}

/** Buy safely: the order page with the 4 steps */
export function OrderLoading() {
  return (
    <LoadingArea className="pb-10">
      <PageHeader title={<Skeleton className="h-5 w-32" />} back="/escrow" />
      <Container narrow className="space-y-4 pt-4">
        <Card className="flex items-center gap-4 p-5">
          <Skeleton className="size-12 shrink-0 !rounded-[14px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-7 w-1/2" />
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="w-[120px] rounded-[12px] border border-line bg-offwhite p-2">
              <PlateLoading />
            </div>
            <Skeleton className="h-3 w-1/3" />
          </div>
          {list(4).map((i) => (
            <div key={i} className="flex h-12 gap-3">
              <Skeleton className="size-6 shrink-0 !rounded-full" />
              <Skeleton className="mt-1 h-3.5 w-1/2" />
            </div>
          ))}
        </Card>
        <Card className="p-5">
          <PriceRowsLoading />
        </Card>
      </Container>
    </LoadingArea>
  )
}

/** My payments and my sales */
export function PaymentsLoading() {
  return (
    <LoadingArea className="space-y-2.5">
      {list(4).map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-[16px] bg-white p-3.5 shadow-l1">
          <div className="w-[96px] shrink-0 rounded-[10px] border border-line bg-offwhite p-1.5">
            <PlateLoading />
          </div>
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-7 w-20" />
        </div>
      ))}
    </LoadingArea>
  )
}

// ---------- Admin ----------

/** The label and value rows on the admin cards */
const InfoRowsLoading = ({ count }: { count: number }) => (
  <div>
    {list(count).map((i) => (
      <div key={i} className="flex h-[46px] items-center justify-between border-t border-[#ececec] first:border-0">
        <Skeleton className="h-3.5 w-1/4" />
        <Skeleton className="h-3.5 w-1/3" />
      </div>
    ))}
  </div>
)

const TwoButtonsLoading = () => (
  <div className="grid grid-cols-2 gap-2.5">
    <Skeleton className="h-[52px] !rounded-[13px]" />
    <Skeleton className="h-[52px] !rounded-[13px]" />
  </div>
)

/** Admin review pages: the open request on one side and the waiting list on the other */
export function ReviewLoading({ page }: { page: 'users' | 'listings' | 'payments' }) {
  return (
    <LoadingArea className="grid grid-cols-1 gap-5 lg:grid-cols-[2.1fr_1fr] lg:items-start">
      {page === 'users' && (
        <Card className="space-y-[18px] p-5 lg:p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="size-14 shrink-0 !rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:gap-3.5">
            {list(3).map((i) => (
              <Skeleton key={i} className="h-[110px] !rounded-[14px] lg:h-[150px]" />
            ))}
          </div>
          <Skeleton className="h-[50px] !rounded-[13px]" />
          <TwoButtonsLoading />
        </Card>
      )}
      {page === 'listings' && (
        <div className="space-y-3.5">
          <Card className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:p-6">
            <div className="mx-auto w-full max-w-[340px] lg:pt-3">
              <PlateLoading />
            </div>
            <InfoRowsLoading count={8} />
          </Card>
          <Skeleton className="h-[50px] !rounded-[13px]" />
          <TwoButtonsLoading />
        </div>
      )}
      {page === 'payments' && (
        <Card className="space-y-[18px] p-5 lg:p-6">
          <div className="flex items-center gap-3">
            <div className="w-[200px]">
              <PlateLoading />
            </div>
            <Skeleton className="h-6 w-28" />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Skeleton className="h-[150px] !rounded-[14px]" />
            <InfoRowsLoading count={6} />
          </div>
          <TwoButtonsLoading />
        </Card>
      )}
      <Card className="space-y-2 p-4">
        <Skeleton className="mb-3 h-5 w-1/2" />
        {list(3).map((i) => (
          <div key={i} className={cx('rounded-[14px] border-2 border-[#ececec] p-3', page === 'users' ? 'flex items-center gap-3' : 'space-y-2')}>
            {page === 'users' ? <Skeleton className="size-11 shrink-0 !rounded-full" /> : <PlateLoading />}
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </Card>
    </LoadingArea>
  )
}

/** Admin reports */
export function ReportsLoading() {
  return (
    <LoadingArea className="space-y-3.5">
      {list(4).map((i) => (
        <Card key={i} className="flex flex-wrap items-center gap-x-[18px] gap-y-3 px-5 py-[18px]">
          <Skeleton className="size-[46px] shrink-0 !rounded-[14px]" />
          <div className="flex-1 basis-[220px] space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-11 w-24 !rounded-[13px]" />
        </Card>
      ))}
    </LoadingArea>
  )
}

/** Admin home: the recent activity rows */
export function ActivityLoading() {
  return (
    <LoadingArea>
      <InfoRowsLoading count={5} />
    </LoadingArea>
  )
}

/** Admin DVLD plates: the rows with the price and the buttons */
export function DvldRowsLoading() {
  return (
    <LoadingArea>
      {list(6).map((i) => (
        <div key={i} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-[#ececec] px-[18px] py-3">
          <div className="w-[170px] shrink-0">
            <PlateLoading />
          </div>
          <div className="min-w-[70px] flex-1">
            <Skeleton className="h-3 w-14" />
          </div>
          <Skeleton className="h-11 w-[250px] max-w-full !rounded-[13px]" />
        </div>
      ))}
    </LoadingArea>
  )
}

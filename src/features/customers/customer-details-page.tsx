import { UserXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDirection } from '@/hooks/use-direction'
import { toAppError } from '@/lib/errors'
import { formatDate } from '@/lib/format'

import { CustomerActions } from './components/customer-actions'
import { CustomerOrdersCard } from './components/customer-orders-card'
import { CustomerProfileCard } from './components/customer-profile-card'
import { CustomerStats } from './components/customer-stats'
import { useCustomer } from './queries'

function DetailsSkeleton() {
  return (
    <div aria-hidden="true" data-testid="customer-skeleton" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-80 w-full xl:col-span-2" />
        <Skeleton className="h-60 w-full" />
      </div>
    </div>
  )
}

export function CustomerDetailsPage() {
  const { t } = useTranslation()
  const { language } = useDirection()
  const { id } = useParams()
  const customer = useCustomer(id)

  if (customer.isPending) {
    return (
      <>
        <span className="sr-only" role="status">
          {t('common.loading')}
        </span>
        <DetailsSkeleton />
      </>
    )
  }

  if (customer.isError) {
    if (toAppError(customer.error).kind === 'not-found') {
      return (
        <EmptyState
          icon={UserXIcon}
          title={t('customers.notFound.title')}
          description={t('customers.notFound.description')}
          action={
            <Button asChild variant="outline">
              <Link to="/customers">{t('common.backTo', { page: t('nav.customers') })}</Link>
            </Button>
          }
        />
      )
    }
    return <ErrorState error={customer.error} onRetry={() => void customer.refetch()} />
  }

  const data = customer.data

  return (
    <>
      <PageHeader
        title={data.full_name}
        description={t('customers.details.since', {
          date: formatDate(data.created_at, language),
        })}
        actions={<CustomerActions customer={data} />}
      />

      <div className="space-y-6">
        <CustomerStats {...data} />
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <CustomerOrdersCard customerId={data.id} />
          </div>
          <div>
            <CustomerProfileCard customer={data} />
          </div>
        </div>
      </div>
    </>
  )
}

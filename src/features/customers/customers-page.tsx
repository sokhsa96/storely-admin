import { SearchXIcon, UsersIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { useUrlState } from '@/hooks/use-url-state'

import type { CustomerListItem } from './api'
import { CustomerFilters } from './components/customer-filters'
import { useCustomerColumns } from './components/use-customer-columns'
import {
  CUSTOMER_LIST_DEFAULTS,
  readCustomerListState,
  toSortingState,
  toSortParam,
} from './list-params'
import { useCustomerCities, useCustomers } from './queries'

const getRowId = (customer: CustomerListItem) => customer.id

export function CustomersPage() {
  const { t } = useTranslation()
  const [urlState, setUrlState] = useUrlState(CUSTOMER_LIST_DEFAULTS)
  const params = readCustomerListState(urlState)
  const customers = useCustomers(params)
  const cities = useCustomerCities()
  const columns = useCustomerColumns()

  const count = customers.data?.count ?? 0
  const pageCount = Math.max(Math.ceil(count / params.pageSize), 1)

  // A stale shared link can leave the page past the end.
  useEffect(() => {
    if (customers.data && params.page > pageCount) setUrlState({ page: pageCount })
  }, [customers.data, params.page, pageCount, setUrlState])

  const hasFilters = Boolean(params.search || params.city)
  const clearFilters = () => setUrlState({ q: '', city: '' })
  // The search box keeps its own draft text. Clearing from outside it (the
  // empty state's button) remounts it so the draft resets too.
  const [filtersKey, setFiltersKey] = useState(0)
  const clearFromOutside = () => {
    clearFilters()
    setFiltersKey((key) => key + 1)
  }

  const emptyState = hasFilters ? (
    <EmptyState
      icon={SearchXIcon}
      title={t('customers.noMatches.title')}
      description={t('customers.noMatches.description')}
      className="border-0"
      action={
        <Button variant="outline" onClick={clearFromOutside}>
          <XIcon aria-hidden="true" />
          {t('common.clearFilters')}
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={UsersIcon}
      title={t('customers.empty.title')}
      description={t('customers.empty.description')}
      className="border-0"
    />
  )

  return (
    <>
      <PageHeader title={t('nav.customers')} description={t('pages.customers.description')} />

      <div className="space-y-4">
        <CustomerFilters
          key={filtersKey}
          search={params.search}
          city={params.city}
          cities={cities.data ?? []}
          onChange={setUrlState}
          onClear={clearFilters}
        />

        <DataTable
          label={t('nav.customers')}
          columns={columns}
          data={customers.data?.rows}
          rowCount={count}
          getRowId={getRowId}
          pagination={{ pageIndex: params.page - 1, pageSize: params.pageSize }}
          onPaginationChange={({ pageIndex, pageSize }) =>
            setUrlState({ page: pageIndex + 1, size: pageSize })
          }
          sorting={toSortingState(params.sort)}
          onSortingChange={(sorting) => setUrlState({ sort: toSortParam(sorting) })}
          isLoading={customers.isPending}
          isFetching={customers.isFetching}
          error={customers.error}
          onRetry={() => void customers.refetch()}
          emptyState={emptyState}
        />
      </div>
    </>
  )
}

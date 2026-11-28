import { ArrowRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import type { OrderDetail } from '../api'

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  )
}

export function CustomerCard({ customer }: { customer: OrderDetail['customer'] }) {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('orders.customer.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="space-y-3">
          <InfoRow label={t('orders.customer.name')}>{customer.full_name}</InfoRow>
          <InfoRow label={t('orders.customer.email')}>
            <a href={`mailto:${customer.email}`} className="hover:underline">
              <bdi>{customer.email}</bdi>
            </a>
          </InfoRow>
          <InfoRow label={t('orders.customer.phone')}>
            {customer.phone ? (
              <a href={`tel:${customer.phone}`} className="hover:underline" dir="ltr">
                {customer.phone}
              </a>
            ) : (
              '—'
            )}
          </InfoRow>
          <InfoRow label={t('orders.customer.city')}>{customer.city ?? '—'}</InfoRow>
        </dl>
        <Button asChild variant="outline" size="sm" className="print:hidden">
          <Link to={`/customers/${customer.id}`}>
            {t('orders.customer.view')}
            <ArrowRightIcon className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export function ShippingCard({
  order,
}: {
  order: Pick<OrderDetail, 'shipping_city' | 'shipping_address' | 'notes'>
}) {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('orders.shipping.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <InfoRow label={t('orders.shipping.city')}>{order.shipping_city ?? '—'}</InfoRow>
          <InfoRow label={t('orders.shipping.address')}>{order.shipping_address ?? '—'}</InfoRow>
          <InfoRow label={t('orders.shipping.notes')}>
            {order.notes ? (
              <span className="whitespace-pre-line">{order.notes}</span>
            ) : (
              <span className="text-muted-foreground">{t('orders.shipping.noNotes')}</span>
            )}
          </InfoRow>
        </dl>
      </CardContent>
    </Card>
  )
}

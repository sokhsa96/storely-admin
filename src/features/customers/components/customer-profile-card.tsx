import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import type { CustomerDetail } from '../api'

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  )
}

export function CustomerProfileCard({
  customer,
}: {
  customer: Pick<CustomerDetail, 'email' | 'phone' | 'city'>
}) {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('customers.profile.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <InfoRow label={t('customers.fields.email')}>
            <a href={`mailto:${customer.email}`} className="hover:underline">
              <bdi>{customer.email}</bdi>
            </a>
          </InfoRow>
          <InfoRow label={t('customers.fields.phone')}>
            {customer.phone ? (
              <a href={`tel:${customer.phone}`} className="hover:underline" dir="ltr">
                {customer.phone}
              </a>
            ) : (
              '—'
            )}
          </InfoRow>
          <InfoRow label={t('customers.fields.city')}>{customer.city ?? '—'}</InfoRow>
        </dl>
      </CardContent>
    </Card>
  )
}

import { ImageIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDirection } from '@/hooks/use-direction'
import { formatCurrency, formatNumber } from '@/lib/format'

import type { OrderDetail } from '../api'

interface OrderItemsCardProps {
  order: Pick<OrderDetail, 'items' | 'subtotal' | 'shipping_fee' | 'total'>
}

/** Order lines with the snapshot name and price, then subtotal, shipping and total. */
export function OrderItemsCard({ order }: OrderItemsCardProps) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const money = (value: number) => formatCurrency(value, language)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('orders.details.items')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table aria-label={t('orders.details.items')}>
          <TableHeader>
            <TableRow>
              <TableHead>
                <span className="sr-only">{t('products.columns.image')}</span>
              </TableHead>
              <TableHead>{t('orders.details.product')}</TableHead>
              <TableHead className="text-end">{t('orders.details.unitPrice')}</TableHead>
              <TableHead className="text-end">{t('orders.details.quantity')}</TableHead>
              <TableHead className="text-end">{t('orders.details.lineTotal')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.items.map((item) => {
              // Names are a snapshot from when the order was placed.
              const name = language === 'ar' ? item.product_name_ar : item.product_name_en
              return (
                <TableRow key={item.id}>
                  <TableCell className="w-14">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt=""
                        loading="lazy"
                        className="size-10 rounded-md border object-cover"
                      />
                    ) : (
                      <div className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                        <ImageIcon className="size-4" aria-hidden="true" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="min-w-40 font-medium">
                    <Link
                      to={`/products/${item.product_id}`}
                      className="hover:underline focus-visible:underline"
                    >
                      {name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-end tabular-nums">{money(item.unit_price)}</TableCell>
                  <TableCell className="text-end tabular-nums">
                    {formatNumber(item.quantity, language)}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">
                    {money(item.line_total ?? item.unit_price * item.quantity)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        <dl className="ms-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">{t('orders.details.subtotal')}</dt>
          <dd className="text-end tabular-nums">{money(order.subtotal)}</dd>
          <dt className="text-muted-foreground">{t('orders.details.shipping')}</dt>
          <dd className="text-end tabular-nums">
            {order.shipping_fee === 0
              ? t('orders.details.freeShipping')
              : money(order.shipping_fee)}
          </dd>
          <dt className="border-t pt-2 font-semibold">{t('orders.details.total')}</dt>
          <dd className="border-t pt-2 text-end font-semibold tabular-nums">
            {money(order.total)}
          </dd>
        </dl>
      </CardContent>
    </Card>
  )
}

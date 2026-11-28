import { useTranslation } from 'react-i18next'

import { DateRangePicker } from '@/components/shared/date-range-picker'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { RANGE_PRESETS, type OverviewUrlState, type ResolvedRange } from '../range'

interface RangePickerProps {
  range: ResolvedRange
  onChange: (patch: Partial<OverviewUrlState>) => void
}

/**
 * Presets in a select, plus a calendar for a custom range (PRD §6.3).
 * Picking dates switches to "custom"; picking a preset clears the dates.
 */
export function RangePicker({ range, onChange }: RangePickerProps) {
  const { t } = useTranslation()
  const isCustom = range.kind === 'custom'

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Select
        value={range.kind}
        onValueChange={(value) => {
          if (value !== 'custom') onChange({ range: value, from: '', to: '' })
        }}
      >
        <SelectTrigger className="sm:w-44" aria-label={t('overview.range.label')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RANGE_PRESETS.map((preset) => (
            <SelectItem key={preset} value={preset}>
              {t(`overview.range.${preset}`)}
            </SelectItem>
          ))}
          {/* Only listed while active, so the trigger can show it; dates are picked in the calendar. */}
          {isCustom && (
            <SelectItem value="custom" disabled>
              {t('overview.range.custom')}
            </SelectItem>
          )}
        </SelectContent>
      </Select>

      <DateRangePicker
        from={isCustom ? range.from : ''}
        to={isCustom ? range.to : ''}
        label={t('overview.range.customLabel')}
        className="sm:w-60"
        onChange={({ from, to }) =>
          onChange(from ? { range: 'custom', from, to } : { range: '30d', from: '', to: '' })
        }
      />
    </div>
  )
}

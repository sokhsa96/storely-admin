import { InfoIcon, UsersIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useCurrentProfile } from '@/features/auth/queries'
import { useDirection } from '@/hooks/use-direction'
import { formatDate } from '@/lib/format'

import type { TeamMember } from './api'
import { RoleAction } from './components/role-action'
import { useTeam } from './queries'

function TeamSkeleton() {
  return (
    <div aria-hidden="true" data-testid="team-skeleton" className="space-y-4 p-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ms-auto h-8 w-28" />
        </div>
      ))}
    </div>
  )
}

function TeamTable({ members, currentUserId }: { members: TeamMember[]; currentUserId?: string }) {
  const { t } = useTranslation()
  const { language } = useDirection()
  const adminCount = members.filter((member) => member.role === 'admin').length

  return (
    <Table aria-label={t('nav.team')}>
      <TableHeader>
        <TableRow>
          <TableHead>{t('team.columns.member')}</TableHead>
          <TableHead>{t('team.columns.role')}</TableHead>
          <TableHead>{t('team.columns.joined')}</TableHead>
          <TableHead>
            <span className="sr-only">{t('common.actions')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => {
          const isSelf = member.id === currentUserId
          return (
            <TableRow key={member.id}>
              <TableCell>
                <div className="flex min-w-52 items-center gap-3">
                  <UserAvatar user={member} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{member.full_name || member.email}</span>
                      {isSelf && <Badge variant="outline">{t('team.you')}</Badge>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      <bdi>{member.email}</bdi>
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={member.role === 'admin' ? 'default' : 'secondary'}>
                  {t(`roles.${member.role}`)}
                </Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {formatDate(member.created_at, language)}
              </TableCell>
              <TableCell className="text-end">
                <RoleAction
                  member={member}
                  isSelf={isSelf}
                  isLastAdmin={member.role === 'admin' && adminCount === 1}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

/** Admin only (the route is wrapped in RequireRole, and RLS backs it up). */
export function TeamPage() {
  const { t } = useTranslation()
  const team = useTeam()
  const { data: profile } = useCurrentProfile()

  return (
    <>
      <PageHeader title={t('nav.team')} description={t('pages.team.description')} />

      <div className="space-y-4">
        <div
          role="note"
          className="flex items-start gap-3 rounded-lg border bg-accent/40 p-4 text-sm"
        >
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t('team.addMembers.title')}</p>
            <p className="text-muted-foreground">{t('team.addMembers.description')}</p>
          </div>
        </div>

        <Card className="py-0">
          <CardContent className="px-0">
            {team.isPending ? (
              <>
                <span className="sr-only" role="status">
                  {t('common.loading')}
                </span>
                <TeamSkeleton />
              </>
            ) : team.isError ? (
              <ErrorState error={team.error} onRetry={() => void team.refetch()} className="m-4" />
            ) : team.data.length === 0 ? (
              <EmptyState icon={UsersIcon} title={t('team.empty')} className="m-4" />
            ) : (
              <TeamTable members={team.data} currentUserId={profile?.id} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

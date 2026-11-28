import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getInitials } from '@/lib/initials'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  user: { full_name: string; email: string; avatar_url: string | null }
  className?: string
}

/** Photo with an initials fallback. Decorative: the name is always shown next to it. */
export function UserAvatar({ user, className }: UserAvatarProps) {
  return (
    <Avatar aria-hidden="true" className={cn('size-8', className)}>
      {user.avatar_url && <AvatarImage src={user.avatar_url} alt="" />}
      <AvatarFallback>{getInitials(user.full_name, user.email)}</AvatarFallback>
    </Avatar>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import { listTeam, updateMemberRole } from './api'

export function useTeam() {
  return useQuery({ queryKey: queryKeys.team.list(), queryFn: listTeam })
}

export function useUpdateMemberRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateMemberRole,
    // Refetch on failure too: a "last admin" error may mean the list is stale.
    // The signed-in user's own profile is refetched as well, so demoting
    // yourself takes effect at once (the Team page closes, admin actions hide).
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.team.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.all }),
      ]),
  })
}

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/lib/query-keys'

import { changeAvatar, removeAvatar, updateOwnName } from './api'

/** Your name and photo appear in the header menu and on the Team page. */
function useInvalidateProfile() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.team.all }),
    ])
}

export function useUpdateOwnName() {
  const invalidate = useInvalidateProfile()
  return useMutation({ mutationFn: updateOwnName, onSuccess: invalidate })
}

export function useChangeAvatar() {
  const invalidate = useInvalidateProfile()
  return useMutation({ mutationFn: changeAvatar, onSuccess: invalidate })
}

export function useRemoveAvatar() {
  const invalidate = useInvalidateProfile()
  return useMutation({ mutationFn: removeAvatar, onSuccess: invalidate })
}
